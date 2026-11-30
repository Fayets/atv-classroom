"use client";

import { useState } from "react";

const R: Record<string, string> = {
  "¿Cuál es la limitación que frena más este negocio?": "Antes de tocar nada, miremos dónde se corta la cadena: chats, conversaciones, pitches, agendas y cierres. Ahí está la primera grieta, y por ahí arrancamos.",
  "¿Por dónde arrancamos esta semana?": "Por lo que ya te funcionó. Miro tus piezas que más conversaciones calificadas trajeron y armamos la semana con eso: 90 % de lo probado, 10 % de ideas nuevas.",
  "Haceme la ingeniería inversa de la meta": "Decime cuánto querés facturar y tu ticket. De ahí saco cuántos cierres hacen falta, cuántas llamadas, cuántas agendas, cuántos chats y cuánto hay que invertir.",
};
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* Juan IA: tocás una pregunta sugerida y responde escribiendo (como en la landing anterior). */
export function JuanIA() {
  const [q, setQ] = useState("¿Cuál es la limitación que frena más este negocio?");
  const [sug, setSug] = useState(["¿Por dónde arrancamos esta semana?", "Haceme la ingeniería inversa de la meta"]);
  const [a, setA] = useState(R[q]);
  const [ocupado, setOcupado] = useState(false);
  const preguntar = async (n: number) => {
    if (ocupado) return;
    setOcupado(true);
    const nueva = sug[n];
    setSug((s) => s.map((x, k) => (k === n ? q : x)));
    setQ(nueva);
    const t = R[nueva];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setA(t); setOcupado(false); return; }
    setA(""); await espera(800);
    for (let i = 2; i <= t.length; i += 2) { setA(t.slice(0, i)); await espera(14); }
    setA(t); setOcupado(false);
  };
  return (
    <div className="jia">
      <div className="jia-cab"><b>¿En qué te ayudo hoy?</b><span className="jia-chips" aria-hidden="true"><span className="on">Para vos</span><span>Oferta</span><span>Contenido</span><span>Ventas</span><span>Métricas</span></span></div>
      <p className="jia-q">{q}</p>
      <div className="jia-a" aria-live="polite"><span className="ini" aria-hidden="true">J</span><p>{a || <span className="tres" aria-label="Escribiendo"><i /><i /><i /></span>}</p></div>
      <div className="jia-sug">{sug.map((s, n) => <button type="button" key={s} onClick={() => preguntar(n)}>{s}</button>)}</div>
    </div>
  );
}
