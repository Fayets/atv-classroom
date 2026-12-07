"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CAPAS, REFERENTES } from "@/contenido/copy";
import { medir } from "@/lib/medir";
import { ControladorIceberg } from "./controlador";
import { ANCLAS_Y, ANGULO_ANCLA, BANDAS, CIMA, FONDO, contorno, inclinacion, radio } from "./forma";
import type { Escena, Punto } from "./escena";

/* 06 · El iceberg. Todo lo que se lee (rótulos, cifras, textos) es HTML y está desde el principio: la escena 3D es la
   imagen, se carga sola cuando la sección se acerca y nunca bloquea la lectura. Hasta que carga (o si no hay WebGL)
   se ve el mismo iceberg dibujado en SVG, que responde al mismo controlador.
   PC: iceberg a la izquierda, rótulos a la derecha con conectores. Celular: iceberg centrado con marcadores numerados
   y la tarjeta de la capa debajo (sin hover). */

const MOVIL = "(max-width: 899px)";
const VACIO: Punto[] = [];

export function SeccionIceberg() {
  const ctrl = useMemo(() => new ControladorIceberg(CAPAS.length), []);
  const estado = useSyncExternalStore(ctrl.suscribir, ctrl.leer, ctrl.leer);
  // Con "reducir movimiento" el recorrido no arranca solo: se elige a mano o con "Seguir el recorrido".
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) ctrl.pausar(true); }, [ctrl]);
  const seccion = useRef<HTMLElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const dibujo = useRef<SVGSVGElement>(null);
  const conectores = useRef<(SVGPathElement | null)[]>([]);
  const marcadores = useRef<(HTMLButtonElement | null)[]>([]);
  const puntosRotulos = useRef<(HTMLSpanElement | null)[]>([]);
  const escena = useRef<Escena | null>(null);
  const [modo, setModo] = useState<"svg" | "3d">("svg");
  const [movil, setMovil] = useState(false);
  const [medidas, setMedidas] = useState({ w: 0, h: 0 });
  const ultimosPuntos = useRef<Punto[]>(VACIO);

  // ---- conectores: del ancla de cada capa al rótulo (PC) o al borde, hacia la tarjeta (celular) ----
  const trazar = useCallback((anclas: Punto[]) => {
    ultimosPuntos.current = anclas;
    const caja = escenario.current?.getBoundingClientRect();
    if (!caja) return;
    const esMovil = matchMedia(MOVIL).matches;
    anclas.forEach((a, i) => {
      const m = marcadores.current[i];
      if (m) { m.style.transform = `translate(${a.x}px, ${a.y}px)`; m.style.opacity = "1"; }
      const p = conectores.current[i];
      if (!p) return;
      if (esMovil) {
        const xb = caja.width - 14;
        p.setAttribute("d", `M${a.x + 12},${a.y} L${xb - 10},${a.y} Q${xb},${a.y} ${xb},${a.y + 10} L${xb},${caja.height}`);
        return;
      }
      const dot = puntosRotulos.current[i]?.getBoundingClientRect();
      if (!dot) return;
      const lx = dot.left - caja.left + dot.width / 2, ly = dot.top - caja.top + dot.height / 2;
      const kx = a.x + Math.max(40, (lx - a.x) * 0.45);
      p.setAttribute("d", `M${a.x},${a.y} L${kx},${a.y} L${kx + Math.min(36, Math.abs(ly - a.y) * 0.4)},${ly} L${lx},${ly}`);
    });
  }, []);

  // anclas del SVG de respaldo (mismas alturas que en 3D)
  const anclasSvg = useCallback(() => {
    const svg = dibujo.current, caja = escenario.current?.getBoundingClientRect();
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm || !caja) return;
    const pts = ANCLAS_Y.map((y) => {
      const pt = svg.createSVGPoint();
      pt.x = radio(y, ANGULO_ANCLA) * Math.cos(ANGULO_ANCLA) * 1.02 + inclinacion(y);
      pt.y = -y;
      const s = pt.matrixTransform(ctm);
      return { x: s.x - caja.left, y: s.y - caja.top };
    });
    trazar(pts);
  }, [trazar]);

  // ---- tamaño del escenario ----
  useEffect(() => {
    const el = escenario.current;
    if (!el) return;
    const mq = matchMedia(MOVIL);
    const medirTodo = () => {
      const b = el.getBoundingClientRect();
      setMovil(mq.matches);
      setMedidas({ w: b.width, h: b.height });
      escena.current?.medir(b.width, b.height, mq.matches);
    };
    medirTodo();
    const ro = new ResizeObserver(medirTodo);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { if (modo === "svg") anclasSvg(); }, [modo, medidas, anclasSvg, estado.activa]);

  // ---- carga diferida de la escena 3D + pausa fuera de pantalla ----
  useEffect(() => {
    const sec = seccion.current, canvas = lienzo.current;
    if (!sec || !canvas) return;
    const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelado = false;
    let enPantalla = false;

    const cargar = async () => {
      const test = document.createElement("canvas");
      const gl = test.getContext("webgl2") || test.getContext("webgl");
      if (!gl) { console.info("[ATV] Sin WebGL: el iceberg se muestra en SVG."); return; }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      try {
        const { crearEscena } = await import("./escena");
        if (cancelado) return;
        const e = crearEscena({
          canvas, reducido,
          alElegir: (c) => { ctrl.elegir(c, true); medir("iceberg_capa", { capa: CAPAS[c].id, via: "iceberg" }); },
          alProyectar: trazar,
          alListo: () => setModo("3d"),
          alFallar: () => { setModo("svg"); escena.current = null; },
        });
        if (!e) { console.info("[ATV] No se pudo iniciar WebGL: el iceberg se muestra en SVG."); return; }
        escena.current = e;
        const b = escenario.current!.getBoundingClientRect();
        e.medir(b.width, b.height, matchMedia(MOVIL).matches);
        e.activar(ctrl.leer().activa);
        e.setVisible(enPantalla);
      } catch (err) {
        console.warn("[ATV] El iceberg 3D no cargó; queda el dibujo SVG.", err);
      }
    };

    const cerca = new IntersectionObserver(([en]) => { if (en.isIntersecting) { cerca.disconnect(); void cargar(); } }, { rootMargin: "900px 0px" });
    cerca.observe(sec);
    const vis = new IntersectionObserver(([en]) => {
      enPantalla = en.isIntersecting;
      ctrl.setVisible(enPantalla);
      escena.current?.setVisible(enPantalla);
    }, { threshold: 0.12 });
    vis.observe(escenario.current!);

    return () => {
      cancelado = true;
      cerca.disconnect(); vis.disconnect();
      escena.current?.destruir(); escena.current = null;
      ctrl.destruir();
    };
  }, [ctrl, trazar]);

  useEffect(() => { escena.current?.activar(estado.activa); }, [estado.activa]);

  const elegir = (i: number) => { ctrl.elegir(i, true); medir("iceberg_capa", { capa: CAPAS[i].id, via: "rotulo" }); };
  const activa = estado.activa;

  // ---- el SVG de respaldo (mismo encuadre que la cámara) ----
  const forma = useMemo(() => contorno(72).map(([x, y]) => `${x.toFixed(3)},${(-y).toFixed(3)}`).join(" "), []);
  const vbAlto = CIMA - FONDO + 1.5;
  const vbAncho = medidas.h > 0 ? (vbAlto * medidas.w) / medidas.h : vbAlto;
  const vbX = movil ? -vbAncho / 2 : -vbAncho * 0.29;
  const vbY = -(CIMA + 0.62);

  return (
    <section ref={seccion} className={`seccion seccion--noche iceberg iceberg--${modo}`} aria-labelledby="iceberg-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="iceberg-titulo">Lo que ves es la punta.<span className="tenue"> Juan IA trabaja con lo que hay abajo.</span></h2>
      </div>

      <div ref={escenario} className="ib-escenario" data-activa={activa}>
        <div className="ib-lienzo" aria-hidden="true">
          <svg ref={dibujo} className="ib-svg" viewBox={`${vbX} ${vbY} ${vbAncho} ${vbAlto}`} preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="ib-hielo" x1="0" y1={-CIMA} x2="0" y2={-FONDO} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#eef2f5" />
                <stop offset={CIMA / (CIMA - FONDO)} stopColor="#c9d3db" />
                <stop offset={CIMA / (CIMA - FONDO) + 0.005} stopColor="#5e7080" />
                <stop offset="1" stopColor="#141c23" />
              </linearGradient>
              <linearGradient id="ib-agua" x1="0" y1="0" x2="0" y2={-FONDO + 1} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#141b21" />
                <stop offset="1" stopColor="#0b0d0f" />
              </linearGradient>
              <clipPath id="ib-recorte"><polygon points={forma} /></clipPath>
            </defs>
            <rect x={vbX} y="0" width={vbAncho} height={vbAlto} fill="url(#ib-agua)" />
            <polygon points={forma} fill="url(#ib-hielo)" />
            <g clipPath="url(#ib-recorte)">
              {BANDAS.map(([a, b], i) => (
                <rect key={i} className={`ib-svg-banda${activa === i ? " activa" : ""}`} x={vbX} width={vbAncho} y={-Math.min(b, CIMA + 0.1)} height={Math.min(b, CIMA + 0.1) - Math.max(a, FONDO - 0.1)} />
              ))}
              {[BANDAS[1][0], BANDAS[2][0]].map((y) => <line key={y} x1={vbX} x2={vbX + vbAncho} y1={-y} y2={-y} className="ib-svg-estrato" />)}
            </g>
            <line x1={vbX} x2={vbX + vbAncho} y1="0" y2="0" className="ib-svg-agua" />
          </svg>
          <canvas ref={lienzo} className="ib-canvas" />
        </div>

        <svg className="ib-conectores" width={medidas.w} height={medidas.h} aria-hidden="true">
          {CAPAS.map((c, i) => (
            <g key={c.id} className={`ib-con${activa === i ? " activa" : ""}`}>
              <path ref={(el) => { conectores.current[i] = el; }} pathLength={1} />
            </g>
          ))}
        </svg>

        {/* celular: marcadores sobre el hielo (puntos, sin números: pedido del dueño, 07/12) */}
        <div className="ib-marcadores">
          {CAPAS.map((c, i) => (
            <button key={c.id} ref={(el) => { marcadores.current[i] = el; }} type="button" className={`ib-marca${activa === i ? " activa" : ""}`} onClick={() => elegir(i)} aria-label={`${c.rotulo}: ${c.cifra ? `${c.cifra} ${c.moneda}` : c.titulo}`} aria-pressed={activa === i} tabIndex={movil ? 0 : -1}>
            </button>
          ))}
        </div>

        {/* PC: los rótulos a la derecha (todos visibles; la capa activa se enciende) */}
        <ol className="ib-rotulos" aria-label="Capas del iceberg">
          {CAPAS.map((c, i) => (
            <li key={c.id} className={`ib-rotulo${activa === i ? " activa" : ""}${i === 0 ? " ib-rotulo--punta" : ""}`}>
              <button type="button" onClick={() => elegir(i)} aria-pressed={activa === i} tabIndex={movil ? -1 : 0}>
                <span className="ib-punto" ref={(el) => { puntosRotulos.current[i] = el; }} aria-hidden="true" />
                <span className="ib-rotulo-cab"><span className="ib-n">{c.n}</span>{c.rotulo}</span>
                {c.cifra ? <span className="ib-cifra num">{c.cifra}<span className="mon">{c.moneda}</span></span> : <span className="ib-cifra ib-cifra--tx">{c.titulo}</span>}
                <span className="ib-texto">{c.cifra ? <><b>{c.titulo}.</b> {c.texto}</> : c.texto}</span>
                {c.id === "conocimiento" ? <span className="ib-caras">{REFERENTES.map((r) => <img key={r.nombre} src={r.foto} alt="" width="26" height="26" loading="lazy" />)}</span> : null}
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* celular: la tarjeta de la capa activa (todas ocupan la misma celda: cambiar no mueve la página) */}
      <div className="env ib-tarjeta-env">
        <div className="ib-pestanas" role="group" aria-label="Elegir capa">
          {CAPAS.map((c, i) => (
            <button key={c.id} type="button" className={activa === i ? "activa" : undefined} onClick={() => elegir(i)} aria-pressed={activa === i} aria-label={c.rotulo} tabIndex={movil ? 0 : -1} />
          ))}
        </div>
        <div className="ib-tarjetas" aria-live="polite">
          {CAPAS.map((c, i) => (
            <div key={c.id} className={`ib-tarjeta${activa === i ? " activa" : ""}`} aria-hidden={activa !== i}>
              <p className="rotulo">{c.rotulo}</p>
              {c.cifra ? <p className="ib-cifra num">{c.cifra}<span className="mon">{c.moneda}</span></p> : <p className="ib-cifra ib-cifra--tx">{c.titulo}</p>}
              <p className="ib-texto">{c.cifra ? <><b>{c.titulo}.</b> {c.texto}</> : c.texto}</p>
              {c.id === "conocimiento" ? <span className="ib-caras">{REFERENTES.map((r) => <img key={r.nombre} src={r.foto} alt="" width="26" height="26" loading="lazy" />)}</span> : null}
            </div>
          ))}
        </div>
      </div>

      <div className="env ib-pie">
        <button type="button" className="ib-pausa" onClick={() => ctrl.pausar(!estado.pausado)} aria-pressed={estado.pausado}>
          {estado.pausado ? <><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>Seguir el recorrido</> : <><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5h2v9H5zM9 3.5h2v9H9z" fill="currentColor" /></svg>Pausar el recorrido</>}
        </button>
      </div>
    </section>
  );
}
