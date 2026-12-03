"use client";

import { useEffect, useRef, useState } from "react";

const TX = [
  <><b>Apagado.</b> El equipo prepara todo y cada cosa espera tu OK.</>,
  <><b>Lo interno.</b> Entregas, guiones y reportes avanzan solos. Lo que publica, gasta o le escribe a alguien te sigue esperando.</>,
  <><b>Todo.</b> El equipo avanza sin esperarte. Cuando volvés, está todo listo para revisar.</>,
];
const TAREAS = [
  { t: "i", b: "Guiones del lunes", s: "Trabajo interno · Guionista" },
  { t: "i", b: "Calendario de la semana", s: "Trabajo interno · Estratega" },
  { t: "i", b: "Reporte para Ventas", s: "Trabajo interno · Analista" },
  { t: "e", b: "Publicar la landing nueva", s: "Publica · Programador" },
  { t: "e", b: "Prender la campaña", s: "Gasta plata · Trafficker" },
  { t: "e", b: "Responderle a un cliente", s: "Le escribe a alguien · CSM" },
];

/* Piloto automático: tres niveles. El reloj de la madrugada avanza mientras el equipo trabaja. */
export function Piloto() {
  const [modo, setModo] = useState(1);
  const [min, setMin] = useState(3 * 60 + 14);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setInterval> | null = null;
    const o = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !t) t = setInterval(() => setMin((m) => (m + 1) % 1440), 2500);
      else if (!e.isIntersecting && t) { clearInterval(t); t = null; }
    });
    if (caja.current) o.observe(caja.current);
    return () => { o.disconnect(); if (t) clearInterval(t); };
  }, []);
  const hora = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  return (
    <div className="piloto" ref={caja} data-modo={modo}>
      <div className="piloto-arriba">
        <span className="rotulo"><span className="vivo" /> Piloto automático</span>
        <span className="piloto-reloj"><b>{hora}</b> · vos dormís</span>
      </div>
      <div className="piloto-seg" role="group" aria-label="Hasta dónde avanza el equipo sin tu OK">
        {["Apagado", "Lo interno", "Todo"].map((n, i) => (
          <button key={n} type="button" aria-pressed={modo === i} className={modo === i ? "on" : ""} onClick={() => setModo(i)}>{n}</button>
        ))}
        <span className="piloto-marca" style={{ transform: `translateX(${modo * 100}%)` }} aria-hidden="true" />
      </div>
      <ul className="piloto-lista">
        {TAREAS.map((x, i) => {
          const auto = modo === 2 || (modo === 1 && x.t === "i");
          return (
            <li key={x.b} className={auto ? "auto" : ""} style={{ transitionDelay: `${i * 70}ms` }}>
              <span>{x.b}<small>{x.s}</small></span>
              <em>{auto ? "✓ Avanzó solo" : "Espera tu OK"}</em>
            </li>
          );
        })}
      </ul>
      <p className="piloto-pie" aria-live="polite">{TX[modo]}</p>
    </div>
  );
}
