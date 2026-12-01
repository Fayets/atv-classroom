"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { crearViaje, type Viaje } from "./control";
import { CAPITULOS, ENTREGABLES_DESDE, ENTREGABLES_N, ESCENAS, ESTACIONES, N, PRIMERA_DE_CAP, indiceDe, type Accion } from "./estaciones";
import { suave, tramo } from "./escena/coreografia";
import type { Calidad, Motor } from "./escena/motor";
import { ContenidoPanel, TITULOS, type IdPanel } from "./Dialogos";
import { Formulario } from "./Formulario";
import { guardarUtm, medir } from "./medir";
import { Flecha, Icono, MarcaJ } from "./piezas";

/* La Experiencia: el escenario a pantalla completa. La página no scrollea; un solo requestAnimationFrame:
     viaje.paso(dt)  →  motor.cuadro(dt, p)  →  HTML (visibilidad de cada estación, anclas, riel)
   - Las estaciones (children, HTML del servidor) están todas en el mismo escenario; se ven según su distancia a p.
   - Riel de capítulos (izquierda), "Explorar" (arriba a la derecha), botón contextual (abajo), progreso.
   - Capas enfocadas (paneles y formulario): congelan el viaje, atrapan el foco, Escape cierra y se vuelve al mismo
     lugar.
   - Modo lectura (?lectura, o sin JS): las mismas estaciones como una página normal, para quien no puede o no quiere
     usar la experiencia inmersiva. */

type Capa = { tipo: "panel"; id: IdPanel; detalle?: string } | { tipo: "formulario" } | { tipo: "explorar" } | null;

function elegirCalidad(): Calidad | null {
  const forzada = new URLSearchParams(location.search).get("calidad");
  if (forzada === "alto" || forzada === "medio" || forzada === "bajo") return forzada;
  if (forzada === "no") return null;
  const prueba = document.createElement("canvas");
  const gl = (prueba.getContext("webgl2") || prueba.getContext("webgl")) as WebGLRenderingContext | null;
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const memoria = nav.deviceMemory ?? 8, nucleos = nav.hardwareConcurrency ?? 8;
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return "bajo";
  if (nav.connection?.saveData || memoria <= 2 || nucleos <= 2) return "bajo";
  const tactil = matchMedia("(pointer: coarse)").matches;
  if (tactil || innerWidth < 900) return memoria <= 4 || nucleos <= 4 ? "bajo" : "medio";
  return "alto";
}

export function Experiencia({ children }: { children: ReactNode }) {
  const [estacion, setEstacion] = useState(0);
  const [capa, setCapa] = useState<Capa>(null);
  const [escena, setEscena] = useState<"poster" | "lista" | "sin">("poster");
  const viaje = useRef<Viaje | null>(null);
  const motor = useRef<Motor | null>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const riel = useRef<HTMLElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const abridor = useRef<HTMLElement | null>(null);
  const focoDespues = useRef(false);
  const lista = useRef(false);

  const abrir = useCallback((c: Exclude<Capa, null>) => {
    abridor.current = document.activeElement as HTMLElement | null;
    setCapa(c);
    if (c.tipo === "panel") medir("panel_abrir", { panel: c.id });
    if (c.tipo === "explorar") medir("explorar_abrir");
  }, []);
  const cerrar = useCallback(() => {
    setCapa(null);
    requestAnimationFrame(() => abridor.current?.focus?.({ preventScroll: true }));
  }, []);
  const irA = useCallback((i: number, foco = false) => {
    focoDespues.current = foco;
    viaje.current?.ir(i);
    if (!viaje.current) document.getElementById(`e-${ESTACIONES[i].id}`)?.scrollIntoView({ behavior: "smooth" });
  }, []);
  const hacer = useCallback((a: Accion) => {
    if (a.tipo === "siguiente") viaje.current?.siguiente();
    else if (a.tipo === "ir") irA(indiceDe(a.estacion), true);
    else if (a.tipo === "formulario") abrir({ tipo: "formulario" });
    else abrir({ tipo: "panel", id: a.panel, detalle: a.detalle });
  }, [abrir, irA]);

  // ---- viaje, bucle y escena ----
  useEffect(() => {
    const raiz = document.documentElement;
    guardarUtm();
    (window as Window & { __movOk?: boolean }).__movOk = true;
    const lectura = raiz.classList.contains("lectura");
    if (lectura) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desdeHash = location.hash.slice(1);
    const inicio = desdeHash ? indiceDe(desdeHash) : 0;
    const v = crearViaje(N, { inicio, quieto });
    viaje.current = v;
    queueMicrotask(() => setEstacion(inicio));
    // un enlace interno (#leverage, #tu-plan…) lleva a su estación sin recargar
    const alHash = () => { const id = location.hash.slice(1); if (id) v.ir(indiceDe(id)); };
    addEventListener("hashchange", alHash);
    const vistas = new Set<number>();
    const quitar = v.alCambiar((e) => {
      setEstacion(e);
      const id = ESTACIONES[e].id;
      history.replaceState(null, "", e === 0 ? location.pathname + location.search : `#${id}`);
      if (!vistas.has(e)) { vistas.add(e); medir("estacion_ver", { estacion: id }); }
    });

    const paneles = [...(escenario.current?.querySelectorAll<HTMLElement>("[data-est]") ?? [])].map((el) => ({
      el, k: Number(el.dataset.est), hasta: Number(el.dataset.hasta ?? el.dataset.est),
    }));
    // carrusel de entregables: riel, tarjetas, contador y barra
    const carrusel = escenario.current?.querySelector<HTMLElement>("[data-carrusel]") ?? null;
    const pista = carrusel?.querySelector<HTMLElement>("[data-pista]") ?? null;
    const tarjetas = [...(carrusel?.querySelectorAll<HTMLElement>("[data-tarjeta]") ?? [])];
    const contador = carrusel?.querySelector<HTMLElement>("[data-contador]") ?? null;
    const barraC = carrusel?.querySelector<HTMLElement>("[data-barra]") ?? null;
    let medidaC = { paso: 0, ancho: 0, x0: 0, vista: 0 };
    const medirCarrusel = () => {
      if (!pista || tarjetas.length < 2 || !carrusel) return;
      medidaC = { paso: tarjetas[1].offsetLeft - tarjetas[0].offsetLeft, ancho: tarjetas[0].offsetWidth, x0: tarjetas[0].offsetLeft, vista: carrusel.clientWidth };
    };
    let cPrevio = -1;
    const moverCarrusel = (p: number) => {
      if (!pista || !medidaC.paso) return;
      const c = Math.max(0, Math.min(ENTREGABLES_N - 1, p - ENTREGABLES_DESDE));
      if (Math.abs(c - cPrevio) < 0.0005) return;
      cPrevio = c;
      const x = medidaC.vista / 2 - (medidaC.x0 + c * medidaC.paso + medidaC.ancho / 2);
      pista.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      tarjetas.forEach((t, i) => {
        const d = Math.min(1, Math.abs(c - i));
        t.style.setProperty("--cerca", (1 - d).toFixed(3));
        t.toggleAttribute("data-actual", d < 0.5);
        t.inert = d >= 0.5;
      });
      const n = Math.min(ENTREGABLES_N, Math.round(c) + 1);
      if (contador && contador.textContent !== String(n).padStart(2, "0")) contador.textContent = String(n).padStart(2, "0");
      barraC?.style.setProperty("--avance", (c / (ENTREGABLES_N - 1)).toFixed(3));
    };
    // zonas: dónde tiene que entrar el objeto 3D de cada estación según el layout actual
    const medirZonas = () => {
      if (!motor.current) return;
      const z = new Map<number, { x: number; y: number; w: number; h: number }>();
      paneles.forEach(({ el, k }) => {
        const zona = el.querySelector<HTMLElement>("[data-zona]");
        if (!zona) return;
        const r = zona.getBoundingClientRect();
        if (r.width > 0) z.set(k, { x: r.left, y: r.top, w: r.width, h: r.height });
      });
      motor.current.zonas(z);
    };
    const anclados = [...(escenario.current?.querySelectorAll<HTMLElement>("[data-ancla]") ?? [])].map((el) => ({
      el, nombre: el.dataset.ancla!, lado: el.dataset.lado ?? "abajo", sep: Number(el.dataset.sep ?? 18), vertical: el.dataset.vertical !== undefined, zona: el.closest<HTMLElement>("[data-est]")?.querySelector<HTMLElement>(".zona-3d") ?? null, texto: el.closest<HTMLElement>("[data-est]")?.querySelector<HTMLElement>(".est-texto") ?? null, tl: 0, tr: 0, tt: 0, tb: 0, est: Number(el.closest<HTMLElement>("[data-est]")?.dataset.est), w: 0, h: 0,
    }));
    // el bloque de texto de la estación es un techo: una etiqueta que lo cruza en horizontal no sube más allá
    const medirAnclas = () => anclados.forEach((a) => {
      a.w = a.el.offsetWidth; a.h = a.el.offsetHeight;
      if (a.texto) { a.tl = a.texto.offsetLeft; a.tr = a.texto.offsetLeft + a.texto.offsetWidth; a.tt = a.texto.offsetTop; a.tb = a.texto.offsetTop + a.texto.offsetHeight; }
    });
    const previo = new Float32Array(N).fill(-1);
    let anclasVivas = false, anclasV = false, noCabeV = false;
    const EST_CONOCIMIENTO = indiceDe("conocimiento");
    const filasFuentes = [...(escenario.current?.querySelectorAll<HTMLElement>(".est--conocimiento .fuente") ?? [])];
    const rectFuentes: ({ x: number; y: number; w: number; h: number } | null)[] = [null, null, null];

    const dom = (p: number) => {
      for (const { el, k, hasta } of paneles) {
        const d = p < k ? k - p : p > hasta ? p - hasta : 0;
        const vis = 1 - suave((d - 0.08) / 0.26);
        if (Math.abs(vis - previo[k]) > 0.002) {
          previo[k] = vis;
          el.style.setProperty("--v", vis.toFixed(3));
          el.style.setProperty("--dir", p < k ? "1" : "-1");
          el.style.visibility = vis < 0.003 ? "hidden" : "visible";
        }
        el.classList.toggle("activa", d < 0.12);
      }
      moverCarrusel(p);
      // indicador del riel: capítulo continuo
      const { k, t } = tramo(p, N);
      const c = ESTACIONES[k].cap + (ESTACIONES[Math.min(N - 1, k + 1)].cap - ESTACIONES[k].cap) * t;
      riel.current?.style.setProperty("--c", c.toFixed(3));
      raiz.style.setProperty("--viaje", (p / (N - 1)).toFixed(4));
      // etiquetas ancladas a la escena (solo apaisado y con la escena activa)
      const m = motor.current;
      const vivas = !!m && lista.current && !m.retrato();
      if (vivas !== anclasVivas) {
        anclasVivas = vivas; raiz.classList.toggle("anclas-vivas", vivas);
        if (vivas) medirAnclas(); else anclados.forEach((a) => { a.el.style.transform = ""; });
      }
      if (vivas && m) {
        const W = innerWidth, H = innerHeight;
        for (const a of anclados) {
          if (previo[a.est] <= 0.003) continue;
          const pt = m.anclas.get(a.nombre);
          if (!pt) continue;
          let x = Math.max(84, Math.min(W - a.w - 24, pt.x - a.w / 2));
          const y0 = a.lado === "arriba" ? pt.y - a.h - a.sep : pt.y + a.sep;
          if (a.nombre.startsWith("area") && a.texto && x < a.tr + 16 && x + a.w > a.tl && y0 < a.tb && y0 + a.h > a.tt) x = Math.min(W - a.w - 24, a.tr + 16);
          const techo = a.texto && x < a.tr && x + a.w > a.tl ? a.tb + 14 : 80;
          const y = Math.max(techo, Math.min(H - a.h - 90, y0));
          a.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          if (a.nombre.startsWith("fuente")) rectFuentes[Number(a.nombre.slice(6))] = { x, y, w: a.w, h: a.h };
        }
        m.fuentesHTML(rectFuentes);
      }
      // vertical: solo las etiquetas marcadas (las áreas de Leverage) van ancladas, adentro de la zona 3D de su estación
      const vivasV = !!m && lista.current && m.retrato() && !noCabeV;
      if (vivasV !== anclasV) {
        anclasV = vivasV; raiz.classList.toggle("anclas-v", vivasV);
        if (vivasV) medirAnclas(); else anclados.forEach((a) => { if (a.vertical) a.el.style.transform = ""; });
        medirZonas(); // la lista de áreas entra o sale del flujo: la zona 3D cambia de alto
      }
      if (vivasV && m) {
        const W = innerWidth;
        for (const a of anclados) {
          if (!a.vertical || previo[a.est] <= 0.003 || !a.zona) continue;
          const pt = m.anclas.get(a.nombre);
          if (!pt) continue;
          const z = a.zona.getBoundingClientRect();
          if (z.height < 250 || z.width < 300) { noCabeV = true; break; } // se decide con la lista ya fuera (la zona en su máximo)
          const x = Math.max(14, Math.min(W - a.w - 14, pt.x - a.w / 2));
          const y0 = a.lado === "arriba" ? pt.y - a.h - 10 : pt.y + 10;
          const y = Math.max(z.top, Math.min(z.bottom - a.h, y0));
          a.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }
      }
      if (m && lista.current && m.retrato() && previo[EST_CONOCIMIENTO] > 0.003) {
        // vertical: las filas de cifras, donde llegan las corrientes
        filasFuentes.forEach((el, i) => { const r = el.getBoundingClientRect(); rectFuentes[i] = { x: r.left, y: r.top, w: r.width, h: r.height }; });
        m.fuentesHTML(rectFuentes);
      }
    };

    let raf = 0, ultimo = performance.now();
    const bucle = (ahora: number) => {
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.1, (ahora - ultimo) / 1000);
      ultimo = ahora;
      v.paso(dt);
      motor.current?.cuadro(dt, v.p);
      dom(v.p);
      if (focoDespues.current && Math.abs(v.p - v.objetivo) < 0.02) {
        focoDespues.current = false;
        document.querySelector<HTMLElement>(`#e-${ESTACIONES[Math.round(v.objetivo)].id} [tabindex="-1"]`)?.focus({ preventScroll: true });
      }
    };
    raf = requestAnimationFrame(bucle);

    // al cambiar el tamaño: zonas 3D, carrusel y anclas se vuelven a medir
    const remedir = () => { medirZonas(); medirCarrusel(); cPrevio = -1; noCabeV = false; if (anclasVivas || anclasV) medirAnclas(); };
    const ro = new ResizeObserver(remedir);
    if (escenario.current) ro.observe(escenario.current);
    addEventListener("resize", remedir);
    document.fonts?.ready.then(remedir);
    medirCarrusel();

    // ---- motor 3D: después de la carga y con el navegador libre ----
    let cancelado = false;
    const arrancar = async () => {
      const calidad = elegirCalidad();
      if (!calidad) { setEscena("sin"); return; }
      try {
        const { crearMotor } = await import("./escena/motor");
        if (cancelado || !lienzo.current) return;
        motor.current = crearMotor(lienzo.current, calidad, {
          quieto,
          listo: () => { lista.current = true; setEscena("lista"); raiz.dataset.escena = calidad; medirZonas(); },
          fallo: () => { lista.current = false; setEscena("sin"); motor.current?.destruir(); motor.current = null; raiz.classList.remove("anclas-vivas"); },
        });
      } catch { setEscena("sin"); }
    };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const programar = () => (ric ? ric(() => void arrancar(), { timeout: 1200 }) : setTimeout(() => void arrancar(), 200));
    if (document.readyState === "complete") programar(); else addEventListener("load", programar, { once: true });

    return () => {
      cancelado = true;
      cancelAnimationFrame(raf);
      quitar(); v.destruir(); viaje.current = null; removeEventListener("hashchange", alHash);
      ro.disconnect(); removeEventListener("resize", remedir); removeEventListener("load", programar);
      motor.current?.destruir(); motor.current = null;
    };
  }, []);

  // el estado "lista" lo necesita el bucle para decidir las anclas: lo reflejamos en la raíz
  useEffect(() => { document.documentElement.classList.toggle("escena-lista", escena === "lista"); }, [escena]);

  // ---- acciones desde el HTML (botones de las estaciones y de la barra) ----
  useEffect(() => {
    const clic = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-accion], [data-cta]");
      if (!el) return;
      if (el.dataset.cta) medir("cta_clic", { ubicacion: el.dataset.cta });
      const a = el.dataset.accion;
      if (!a) return;
      e.preventDefault();
      if (a === "formulario") abrir({ tipo: "formulario" });
      else if (a.startsWith("panel:")) { const [, id, detalle] = a.split(":"); abrir({ tipo: "panel", id: id as IdPanel, detalle }); }
      else if (a.startsWith("ir:")) irA(Number(a.slice(3)), true);
      else if (a.startsWith("carrusel:")) {
        const v = viaje.current;
        if (v) v.ir(Math.max(ENTREGABLES_DESDE, Math.min(ENTREGABLES_DESDE + ENTREGABLES_N - 1, Math.round(v.objetivo) + Number(a.slice(9)))));
      }
    };
    document.addEventListener("click", clic);
    return () => document.removeEventListener("click", clic);
  }, [abrir, irA]);

  // ---- capa abierta: congelar el viaje, atrapar el foco, Escape ----
  useEffect(() => {
    viaje.current?.bloquear(!!capa);
    if (!capa) return;
    const c = caja.current;
    requestAnimationFrame(() => {
      if (capa.tipo === "formulario") return; // el formulario enfoca su pregunta
      c?.querySelector<HTMLElement>("[data-foco-inicial], button, a, [tabindex='0']")?.focus({ preventScroll: true });
    });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); cerrar(); return; }
      if (e.key !== "Tab" || !c) return;
      const f = [...c.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const pri = f[0], ult = f[f.length - 1];
      if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [capa, cerrar]);

  const est = ESTACIONES[estacion];
  const capActual = est.cap;
  const abierta = !!capa;

  return (
    <>
      <div className={`escena escena--${escena}`} aria-hidden="true">
        <div className="escena-poster" />
        <canvas ref={lienzo} className="escena-lienzo" />
        <div className="escena-velo" />
      </div>

      <div className="ui" inert={abierta || undefined}>
        <a className="saltar" href="?lectura">Ver todo el contenido como página</a>
        <header className="barra">
          <Link className="barra-marca" href="/" aria-label="Juan IA, volver al inicio" onClick={(e) => { if (viaje.current) { e.preventDefault(); irA(0, true); } }}>
            <img src="/logo/aumenta-tu-valor-blanco.svg" alt="Aumenta tu valor" width="72" height="24" />
            <span className="barra-sep" aria-hidden="true" />
            <span className="barra-producto"><MarcaJ /></span>
          </Link>
          <div className="barra-acciones">
            <button type="button" className="explorar" onClick={() => abrir({ tipo: "explorar" })} aria-haspopup="dialog" aria-label="Menú">
              <span className="explorar-ico" aria-hidden="true"><i /><i /><i /></span>
            </button>
            {/* en "Tu plan" la invitación ya está en la escena: el botón de la barra se esconde (sin mover nada) */}
            <button type="button" className={`boton boton--chico barra-cta${estacion === N - 1 ? " barra-cta--oculto" : ""}`} data-accion="formulario" data-cta="barra" aria-hidden={estacion === N - 1 || undefined} tabIndex={estacion === N - 1 ? -1 : undefined}>
              <span className="boton-tx"><span className="bt-largo">Quiero mi plan</span><span className="bt-corto">Mi plan</span></span><span className="boton-flecha"><Flecha /></span>
            </button>
          </div>
        </header>

        <nav className="riel" ref={riel} aria-label="Capítulos">
          <ol>
            {CAPITULOS.map((c, i) => (
              <li key={c.id}>
                <button type="button" aria-current={capActual === i ? "step" : undefined} onClick={() => irA(PRIMERA_DE_CAP[i], true)}>
                  <Icono nombre={c.icono} />
                  <span className="riel-nombre">{c.nombre}</span>
                </button>
              </li>
            ))}
          </ol>
          <span className="riel-indicador" aria-hidden="true" />
        </nav>

        <main className="escenario" ref={escenario} id="contenido">
          {children}
        </main>

        <div className="pie-ui">
          {est.accion ? (
            <button type="button" className="contextual" key={est.id} onClick={() => est.accion && hacer(est.accion.hacer)} data-cta={`contextual-${est.id}`}>
              <span className="contextual-punto" aria-hidden="true"><Flecha /></span>
              <span>{est.accion.texto}</span>
            </button>
          ) : <span className="contextual-vacio" />}
          {/* en PC, en todas las estaciones menos la última (no hay más abajo); en vertical, solo en las dos primeras (CSS) */}
          <p className={`pista${estacion > 1 ? " pista--solo-pc" : ""}`} aria-hidden={estacion >= N - 1 || undefined}><span className="pista-tx">Deslizá<span className="vh"> o usá la rueda para recorrer</span></span><span className="pista-palo" aria-hidden="true"><i /><i /></span></p>
          <div className="progreso">
            <a className="pie-legal" href="/terminos/">Términos y privacidad</a>
            <p aria-live="polite"><span className="vh">Escena </span><b>{String(est.escena).padStart(2, "0")}</b><span aria-hidden="true"> / </span><span className="vh"> de </span>{ESCENAS}<span className="vh">: {est.titulo}</span></p>
            <span className="progreso-linea" aria-hidden="true"><i /></span>
          </div>
        </div>
      </div>

      {capa && (
        <div className={`capa capa--${capa.tipo}${capa.tipo === "panel" ? ` capa--p-${capa.id}` : ""}`} role="dialog" aria-modal="true" aria-labelledby={capa.tipo === "formulario" ? "form-titulo" : "capa-titulo"}>
          <div className="capa-fondo" onClick={cerrar} />
          <div className="capa-caja" ref={caja} data-libre="" data-libre-total="">
            {capa.tipo !== "formulario" && (
              <header className="capa-cab">
                <h2 id="capa-titulo" className="capa-titulo">{capa.tipo === "explorar" ? "Menú" : TITULOS[capa.id]}</h2>
                <button type="button" className="capa-cerrar" onClick={cerrar} aria-label="Cerrar"><i /><i /></button>
              </header>
            )}
            {/* el formulario trae su propio encabezado (con el cierre) y la hoja de Juan IA */}
            {capa.tipo === "formulario" && <Formulario alCerrar={cerrar} />}
            {capa.tipo === "panel" && <ContenidoPanel id={capa.id} detalle={capa.detalle} />}
            {capa.tipo === "explorar" && (
              <div className="pn-cuerpo">
                <ol className="mapa">
                  {CAPITULOS.map((c, i) => (
                    <li key={c.id}>
                      <button type="button" aria-current={capActual === i ? "step" : undefined} onClick={() => { setCapa(null); irA(PRIMERA_DE_CAP[i], true); }}>
                        <span className="mapa-ico"><Icono nombre={c.icono} /></span>
                        <span className="mapa-n">{String(i + 1).padStart(2, "0")}</span>
                        <span className="mapa-nombre">{c.nombre}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="mapa-pie">
                  <button type="button" className="boton" onClick={() => setCapa({ tipo: "formulario" })} data-cta="explorar">
                    <span className="boton-tx">Quiero mi plan personalizado</span><span className="boton-flecha"><Flecha /></span>
                  </button>
                  <a className="enlace" href="?lectura">Ver todo el contenido como página</a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
