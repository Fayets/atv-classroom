"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCliente, useReducido } from "@/components/movimiento/useCliente";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

const ANCHO = 1280; // la pantalla se dibuja a este ancho y se escala al lugar disponible (en el celular se ve igual)
const PEDIDOS = ["Armame la semana de contenido para empujar la clase del jueves", "¿Qué anuncio está quemado?", "Editame el video de ayer con mi estilo", "Mostrame qué le funciona a mi competencia", "Calificá los DMs de hoy"];
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

const IC: Record<string, string> = {
  tablero: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  bandeja: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5",
  equipo: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3 3 0 0 1 0 6M18 14.5c2 .6 3.3 2.6 3.5 5.5",
  roadmap: "M5 6h9a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h11M5 6a1.5 1.5 0 1 0 0 .01M19 18a1.5 1.5 0 1 0 0 .01",
  ventas: "M4 4h16v16H4zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16.5 7.5h.01",
  contenido: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  juan: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5",
  classroom: "M2 9l10-5 10 5-10 5zM6 11.5V16c2 2 10 2 12 0v-4.5",
  biblioteca: "M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z",
  tickets: "M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM9 7v12",
  rutinas: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  uso: "M4 18a8 8 0 1 1 16 0M12 18l4-6",
  decisiones: "M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z",
  actividad: "M3 12h4l3-8 4 16 3-8h4",
  config: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.6H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10.4 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};
const Ic = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[n]} /></svg>;
const MENU: [string, [string, string, number?][]][] = [
  ["Tu equipo", [["tablero", "Tablero"], ["bandeja", "Bandeja", 11], ["equipo", "Equipo"], ["roadmap", "Roadmap"]]],
  ["Ventas", [["ventas", "Ventas"], ["contenido", "Contenido"]]],
  ["Herramientas", [["juan", "Juan IA"], ["classroom", "Classroom"], ["biblioteca", "Biblioteca"]]],
  ["Gestión", [["tickets", "Tickets"], ["rutinas", "Rutinas"], ["uso", "Uso"], ["decisiones", "Decisiones"], ["actividad", "Actividad"], ["config", "Configuración"]]],
];
const OK = [
  { ini: "S", t: "Publicar un mensaje", tipo: "Quiere hacer esto", app: "ig", quien: "Sofía · hace 4 h" },
  { ini: "M", t: "Mandar un mail", tipo: "Quiere hacer esto", app: "gm", quien: "Martín · hace 4 h" },
  { ini: "V", t: "Plan de anuncios para diciembre", tipo: "Pide tu OK", quien: "Valentina · hace 4 h" },
  { ini: "C", t: "Secuencias de historias con casos", tipo: "Entrega para revisar", quien: "Camila · hace 5 h" },
  { ini: "B", t: "Guiones de reels de la semana", tipo: "Entrega para revisar", quien: "Bruno · hace 5 h" },
];

function saludo() {
  const d = new Date(), h = d.getHours();
  const s = h < 6 || h >= 20 ? "Buenas noches" : h < 13 ? "Buen día" : "Buenas tardes";
  const f = d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  return `${s}. ${f.charAt(0).toUpperCase()}${f.slice(1)}`;
}

/* La recreación del Tablero de Leverage (datos de ejemplo), con todo desplegado: lo que espera tu OK, la métrica
   propuesta, lo que está en curso, lo entregado y lo programado. Llega inclinada, como la tapa de una compu, y se
   endereza hacia vos mientras bajás. Adentro, alguien le escribe al Asistente y, cada tanto, aprueba el primer OK. */
export function TableroVivo() {
  const escena = useRef<HTMLDivElement>(null);
  const pantalla = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [alto, setAlto] = useState<number | undefined>(undefined);
  const [ask, setAsk] = useState("");
  const [aprobado, setAprobado] = useState<"" | "si" | "fuera" | "vuelve">("");
  const reducido = useReducido();
  const hola = useCliente(saludo, "Tu equipo, hoy");

  // Escala: la pantalla mide siempre ANCHO px y se achica al ancho disponible.
  useEffect(() => {
    const e = escena.current, p = pantalla.current;
    if (!e || !p) return;
    const ro = new ResizeObserver(() => { const s = Math.min(1, e.clientWidth / ANCHO); setEscala(s); setAlto(p.offsetHeight * s); });
    ro.observe(e); ro.observe(p);
    return () => ro.disconnect();
  }, []);

  // Pedido que se escribe solo + aprobación del primer OK
  useEffect(() => {
    if (reducido || !escena.current) return;
    let vivo = false, corriendo = false, k = 0;
    const escribir = async () => {
      if (corriendo) return;
      corriendo = true;
      while (vivo) {
        const t = PEDIDOS[k++ % PEDIDOS.length];
        for (let i = 1; i <= t.length && vivo; i++) { setAsk(t.slice(0, i)); await espera(34); }
        await espera(1400);
        if (k % 2 === 1 && vivo) {
          setAprobado("si"); await espera(800);
          setAprobado("fuera"); await espera(2600);
          setAprobado("vuelve"); await espera(700);
          setAprobado("");
        }
        setAsk(""); await espera(500);
      }
      corriendo = false;
    };
    const o = new IntersectionObserver(([e]) => { vivo = e.isIntersecting; if (vivo) escribir(); }, { threshold: 0.2 });
    o.observe(escena.current);
    return () => { o.disconnect(); vivo = false; };
  }, [reducido]);

  // Se endereza con el scroll (en todas las pantallas)
  useEffect(() => {
    if (reducido || !escena.current) return;
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(escena.current, () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(".tablero-3d", { rotateX: 34, yPercent: 4, scale: 0.92 }, { rotateX: 0, yPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: escena.current, start: "top 95%", end: "top 18%", scrub: 0.6 } });
      }, escena);
      return () => ctx.revert();
    });
  }, [reducido]);

  const okN = aprobado === "fuera" ? 4 : 5;
  return (
    <div className="tablero-escena" ref={escena}>
      <div className="tablero-3d">
        <div className="tablero-marco" style={{ height: alto }}>
          <div className="lv" ref={pantalla} style={{ width: ANCHO, transform: `scale(${escala})` }} role="img" aria-label="Recreación del Tablero de Leverage con datos de ejemplo">
            <aside className="lv-lado" aria-hidden="true">
              <div className="lv-marca"><span className="lv-logo"><img src="/icono.svg" alt="" width="20" height="20" /></span><b>Leverage</b></div>
              <div className="lv-cuenta"><span>P</span><div><b>Principal</b><small>Tu empresa</small></div></div>
              {MENU.map(([g, items]) => (
                <div className="lv-grupo" key={g}>
                  <small>{g}</small>
                  {items.map(([ic, n, b]) => (
                    <span key={n} className={`lv-item ${ic === "tablero" ? "on" : ""}`}><Ic n={ic} />{n}{b ? <i>{b}</i> : null}</span>
                  ))}
                </div>
              ))}
            </aside>
            <div className="lv-principal" aria-hidden="true">
              <div className="lv-arriba">
                <span className="lv-migas">Tu equipo <i>›</i> <b>Tablero</b></span>
                <span className="lv-piloto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 12l20-8-6 18-4-8z" /></svg>Piloto · aprueba lo interno <i /></span>
                <span className="lv-yo">TU</span>
              </div>
              <div className="lv-hoja">
                <div className="lv-cab">
                  <div><h4>Tablero</h4><p>{hola}</p></div>
                  <div className="lv-seg"><span className="on">Hoy</span><span>Programados</span><span>Historial</span></div>
                </div>
                <div className="lv-pedir">
                  <b>¿Qué necesitás hoy?</b>
                  <div className="lv-caja">
                    <span className="lv-quien"><i>A</i>Asistente<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg></span>
                    <span className="lv-tx">{ask || <em>Pedí algo: armame el reporte de la semana para mañana…</em>}{ask && <i className="cursor" />}</span>
                    <span className="lv-enviar">↑</span>
                  </div>
                </div>
                <div className="lv-dos">
                  <section>
                    <div className="lv-titulo"><b>Esperan tu OK</b><i className="r">{okN}</i><span>Ir a la Bandeja ›</span></div>
                    {OK.map((x, i) => (
                      <div className={`lv-ok ${i === 0 ? aprobado : ""}`} key={x.t}>
                        <span className="av">{x.ini}</span>
                        <div><b>{x.t}</b><small>{x.app === "ig" && <span className="app ig" />}{x.app === "gm" && <span className="app gm">M</span>}<em>{x.tipo}</em> {x.quien}</small></div>
                        <span className="bts"><span>Ver</span><span className="p">{i === 0 && aprobado === "si" ? "Aprobado ✓" : "Aprobar"}</span></span>
                      </div>
                    ))}
                  </section>
                  <section>
                    <div className="lv-titulo"><b>Métricas propuestas</b><i>1</i></div>
                    <div className="lv-metrica">
                      <div className="meta"><small>Meta</small><b>25</b></div>
                      <div><b>Llamadas agendadas por semana</b><p>La propone Martín · se mide: contar agendas de Calendly de los últimos 7 días</p><span className="bts"><span className="p">Sumar la métrica</span><span>Descartar</span></span></div>
                    </div>
                  </section>
                </div>
                <div className="lv-tres">
                  <section>
                    <div className="lv-titulo"><b>En curso</b><i>3</i></div>
                    {[["E", "Editor 1", "Subtitulando el reel del lunes"], ["S", "Setter", "Calificando 14 DMs nuevos"], ["G", "Guionista", "Escribiendo las historias del martes"]].map(([a, b, c]) => (
                      <div className="lv-curso" key={b}><span className="av">{a}</span><div><b>{b}</b><small>{c}</small><span className="barra-curso"><i /></span></div></div>
                    ))}
                  </section>
                  <section>
                    <div className="lv-titulo"><b>Entregado hoy</b><i>4</i></div>
                    {[["Informe de anuncios de 72 h", "Trafficker · 09:02"], ["3 miniaturas para el video", "Director Creativo · 08:40"], ["Reporte diario en #ceo", "Director de Marketing · 08:00"], ["Contexto de la llamada de las 15 h", "Closer · 07:45"]].map(([b, s]) => (
                      <div className="lv-linea hecho" key={b}><b>{b}</b><small>{s}</small></div>
                    ))}
                  </section>
                  <section>
                    <div className="lv-titulo"><b>Programado</b><i>4</i></div>
                    {[["Revisión de anuncios", "Marketing · Mañana 10:00"], ["Reporte para Ventas", "Marketing · Vie 10:00"], ["Calendario de la semana", "Marketing · Sáb 10:00"], ["Guiones de YouTube y reels", "Marketing · Lun 09:00"]].map(([b, s]) => (
                      <div className="lv-linea" key={b}><b>{b}</b><small>{s}</small></div>
                    ))}
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
