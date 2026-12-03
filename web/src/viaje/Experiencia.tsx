"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { crearViaje, type Viaje } from "./control";
import { CAPITULOS, ESCENAS, ESTACIONES, N, PRIMERA_DE_CAP, indiceDe, type Accion } from "./estaciones";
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
   - Modo lectura: solo sin JS (las mismas estaciones como una página normal). Ya no se puede elegir: se sacaron
     "?lectura" y los enlaces "Ver todo el contenido como página" (pedido del dueño, 03/12). */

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
    // un enlace interno (#entregables, #tu-roadmap…) lleva a su estación sin recargar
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
      el, k: Number(el.dataset.est), hasta: Number(el.dataset.hasta ?? el.dataset.est), lado: 0,
    }));
    // zonas: dónde tiene que entrar el objeto 3D de cada estación según el layout actual. Una zona escondida (mide 0)
    // también se manda: así el motor sabe que en esa pantalla el objeto no entra y no lo dibuja detrás del texto.
    const medirZonas = () => {
      if (!motor.current) return;
      const z = new Map<number, { x: number; y: number; w: number; h: number }>();
      paneles.forEach(({ el, k }) => {
        const zona = el.querySelector<HTMLElement>("[data-zona]");
        if (!zona) return;
        const r = zona.getBoundingClientRect();
        z.set(k, { x: r.left, y: r.top, w: r.width, h: r.height });
      });
      motor.current.zonas(z);
    };
    const previo = new Float32Array(N).fill(-1);
    // inicio: las tres fuentes (Experiencia propia, referentes, clientes). De cada tarjeta sale su corriente al cerebro.
    const EST_FUENTES = indiceDe("inicio");
    const nodos = [...(escenario.current?.querySelectorAll<HTMLElement>(".est--inicio .nodo-btn") ?? [])];
    const rectFuentes: ({ x: number; y: number; w: number; h: number } | null)[] = [null, null, null];
    let conFuentes = false;

    const dom = (p: number) => {
      for (const panel of paneles) {
        const { el, k, hasta } = panel;
        const d = p < k ? k - p : p > hasta ? p - hasta : 0;
        const vis = 1 - suave((d - 0.08) / 0.26);
        // las listas con scroll propio (la pila de entregables) se acomodan cuando la escena deja de verse: si quedó
        // arriba del viaje vuelven al principio, si quedó abajo, al final. Así, al volver bajando se arranca de cero y
        // al volver subiendo se sigue desde el final (antes quedaban donde se habían dejado, p. ej. ya apiladas).
        const lado = vis >= 0.003 ? 0 : p < k ? -1 : 1;
        if (lado !== panel.lado) {
          panel.lado = lado;
          if (lado) for (const s of el.querySelectorAll<HTMLElement>("[data-libre]")) s.scrollTop = lado < 0 ? 0 : s.scrollHeight;
        }
        if (Math.abs(vis - previo[k]) > 0.002) {
          previo[k] = vis;
          el.style.setProperty("--v", vis.toFixed(3));
          el.style.setProperty("--dir", p < k ? "1" : "-1");
          el.style.visibility = vis < 0.003 ? "hidden" : "visible";
        }
        el.classList.toggle("activa", d < 0.12);
      }
      // indicador del riel: capítulo continuo
      const { k, t } = tramo(p, N);
      const c = ESTACIONES[k].cap + (ESTACIONES[Math.min(N - 1, k + 1)].cap - ESTACIONES[k].cap) * t;
      riel.current?.style.setProperty("--c", c.toFixed(3));
      raiz.style.setProperty("--viaje", (p / (N - 1)).toFixed(4));
      // las corrientes del inicio salen de las tarjetas de las fuentes (las que se ven: en pantallas muy bajas se esconden)
      const m = motor.current;
      if (m && lista.current && previo[EST_FUENTES] > 0.003) {
        nodos.forEach((el, i) => { const r = el.getBoundingClientRect(); rectFuentes[i] = r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; });
        m.fuentesHTML(rectFuentes);
        conFuentes = true;
      } else if (m && conFuentes) { m.fuentesHTML([null, null, null]); conFuentes = false; } // lejos del inicio, sin tarjetas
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

    // al cambiar el tamaño: las zonas 3D se vuelven a medir
    const remedir = () => { medirZonas(); };
    const ro = new ResizeObserver(remedir);
    if (escenario.current) ro.observe(escenario.current);
    addEventListener("resize", remedir);
    document.fonts?.ready.then(remedir);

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
          fallo: () => { lista.current = false; setEscena("sin"); motor.current?.destruir(); motor.current = null; },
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
            {/* en "Tu Roadmap" la invitación ya está en la escena: el botón de la barra se esconde (sin mover nada) */}
            <button type="button" className={`boton boton--chico barra-cta${estacion === N - 1 ? " barra-cta--oculto" : ""}`} data-accion="formulario" data-cta="barra" aria-label="Quiero mi Roadmap" aria-hidden={estacion === N - 1 || undefined} tabIndex={estacion === N - 1 ? -1 : undefined}>
              <span className="boton-tx"><span className="bt-largo">Quiero mi Roadmap</span><span className="bt-corto">Mi Roadmap</span></span><span className="boton-flecha"><Flecha /></span>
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
            {capa.tipo === "panel" && <ContenidoPanel id={capa.id} />}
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
                    <span className="boton-tx"><span className="bt-largo">Quiero mi Roadmap y entregables</span><span className="bt-corto">Quiero mi Roadmap</span></span><span className="boton-flecha"><Flecha /></span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
