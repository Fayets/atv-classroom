"use client";

import { useEffect, useRef, useState } from "react";
import { Flecha } from "@/components/ui/piezas";
import { useReducido } from "@/components/movimiento/useCliente";
import { Foto } from "@/components/ui/Foto";

type Pieza = { tipo: string; tx: string; clase?: string; img?: string; pos?: string; anillos?: number; extra?: string };
const SEMANA: { d: string; n: string; hoy?: boolean; p: Pieza[] }[] = [
  { d: "Lun", n: "17", hoy: true, p: [{ tipo: "Reel", extra: "↑ 2,1× tu mediana", tx: "El error que comete el 90 % al lanzar", clase: "reel", img: "/img/juan-trabajando.jpg", pos: "50% 40%" }, { tipo: "Historias · 6", tx: "Encuesta: ¿ya tenés oferta?", anillos: 6 }] },
  { d: "Mar", n: "18", p: [{ tipo: "Historias · 8", tx: "Caso real con números y CTA \"MARKETING\"", anillos: 8 }, { tipo: "Anuncio · en pausa", tx: "Versión pauta del reel del lunes", clase: "ad", img: "/img/estatico-1-notas.jpg" }] },
  { d: "Mié", n: "19", p: [{ tipo: "Reel · ángulo nuevo", tx: "3 cosas que hice antes de facturar 10k", clase: "reel", img: "/img/equipo-atv.jpg", pos: "50% 55%" }, { tipo: "Historias · 5", tx: "Detrás de escena de una llamada", anillos: 5 }] },
  { d: "Jue", n: "20", p: [{ tipo: "En vivo · 19 h", tx: "Clase: armar la oferta de entrada", clase: "vivo-it", extra: "Faltan 3 días · recordatorios armados" }, { tipo: "Historias · 10", tx: "Cuenta regresiva y recordatorios", anillos: 10 }] },
  { d: "Vie", n: "21", p: [{ tipo: "Reel · recorte de la clase", tx: "El minuto que más se repitió", clase: "reel", img: "/img/juan-edicion-poster.jpg", pos: "30% 50%" }, { tipo: "Historias · 6", tx: "Preguntas de la clase con CTA", anillos: 6 }] },
  { d: "Sáb", n: "22", p: [{ tipo: "Historias · 4", tx: "Testimonio de un alumno", anillos: 4 }] },
  { d: "Dom", n: "23", p: [{ tipo: "Reel · resumen", tx: "Lo que aprendí esta semana", clase: "reel", img: "/img/juan-trabajando.jpg", pos: "50% 75%" }] },
];
const TOTAL = SEMANA.reduce((t, d) => t + d.p.length, 0);
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* El Director de Marketing arma la semana pieza por pieza; al terminar, la semana espera tu OK. */
export function Calendario() {
  const reducido = useReducido();
  const [nAnim, setN] = useState(0);
  const [listaAnim, setLista] = useState(false);
  const n = reducido ? TOTAL : nAnim, lista = reducido || listaAnim;
  const [aprobada, setAprobada] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reducido) return;
    let vivo = true;
    const o = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      for (let k = 1; k <= TOTAL && vivo; k++) { setN(k); await espera(260); }
      await espera(300);
      if (vivo) setLista(true);
    }, { threshold: 0.25 });
    if (caja.current) o.observe(caja.current);
    return () => { vivo = false; o.disconnect(); };
  }, [reducido]);
  let idx = 0;
  return (
    <div className="calendario" ref={caja}>
      <div className={`cal-cab ${lista ? "lista" : ""}`}>
        <div className="cal-quien"><span className="ini">D</span><div><b>Director de Marketing</b><span>{lista ? <>Semana lista · <b>esperando tu OK</b></> : "armando la semana…"}</span></div></div>
        <div className="cal-prog"><span><b>{n}</b> de 12 piezas</span><div className="barra"><i style={{ transform: `scaleX(${n / TOTAL})` }} /></div></div>
        <button className={`boton chico ${aprobada ? "aprobada" : ""}`} type="button" onClick={() => setAprobada(true)} disabled={!lista} aria-live="polite">
          <span>{aprobada ? "Semana aprobada ✓" : "Aprobar la semana"}</span>
          {!aprobada && <span className="flecha"><Flecha /></span>}
        </button>
      </div>
      <div className="cal" role="table" aria-label="Calendario de contenido de ejemplo">
        {SEMANA.map((d) => (
          <div className={`dia ${d.hoy ? "hoy" : ""}`} key={d.d} role="row">
            <div className="dia-cab" role="rowheader"><b>{d.d}</b> {d.n}{d.hoy && <span className="hoyb">Hoy</span>}</div>
            {d.p.map((p) => {
              const visible = idx++ < n;
              return (
                <div className={`pieza ${p.clase ?? ""} ${visible ? "on" : ""}`} key={p.tx} role="cell">
                  {p.img && <Foto src={p.img} alt="" sizes="(max-width: 700px) 60vw, 180px" style={{ objectPosition: p.pos }} />}
                  <div>
                    <small>{p.clase === "vivo-it" && <span className="vivo" />}{p.tipo}{p.clase === "reel" && p.extra ? <> · <span className="sube">{p.extra}</span></> : null}</small>
                    {p.tx}
                    {p.anillos ? <span className="anillos" aria-hidden="true">{Array.from({ length: p.anillos }, (_, i) => <i key={i} />)}</span> : null}
                    {p.clase === "vivo-it" && p.extra ? <span className="falta">{p.extra}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="cal-ley"><span>Reels con guion</span><span className="h">Secuencias de historias</span><span className="a">Anuncio en pausa hasta tu OK</span><span className="v">En vivo</span></div>
    </div>
  );
}
