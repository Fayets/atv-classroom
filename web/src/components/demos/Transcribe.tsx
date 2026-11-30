"use client";

import { useEffect, useRef, useState } from "react";
import { useReducido } from "@/components/movimiento/useCliente";

const FRASES: [string, string, boolean][] = [
  ["04:12", "Lo que más me frena es que todo depende de mí.", false],
  ["04:31", "Probé con un editor, pero cada video salía distinto.", false],
  ["07:05", "Si me garantizás que no tengo que estar encima, entro hoy.", true],
  ["11:48", "Hoy respondo los mensajes yo, a la noche, cuando puedo.", false],
];
const PASO = 3600; // ms por frase

/* La transcripción como un reproductor: una barra por frase (como las historias), con el minuto de cada una, y abajo
   la frase del momento. Pasa sola mientras está a la vista; la del gancho queda resaltada. Tocar una barra salta a esa
   frase. Con menos movimiento queda fija en el gancho. */
export function Transcribe() {
  const reducido = useReducido();
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(2);
  const [aVista, setAVista] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setAVista(e.isIntersecting), { threshold: 0.4 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (reducido || !aVista) return;
    const t = setTimeout(() => setI((n) => (n + 1) % FRASES.length), PASO);
    return () => clearTimeout(t);
  }, [reducido, aVista, i]);
  const corre = aVista && !reducido;
  return (
    <div className={`trans2 ${corre ? "corre" : ""}`} ref={ref} style={{ "--paso": `${PASO}ms` } as React.CSSProperties}>
      <div className="trans2-cab">
        <span className="onda" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} />)}</span>
        <span>llamada-de-venta.m4a</span>
        <span className="trans2-dur">38 min</span>
      </div>
      <div className="trans2-segs">
        {FRASES.map(([t, , hit], k) => (
          <button key={t} type="button" className={`trans2-seg ${hit ? "hit" : ""} ${k < i ? "pasado" : ""} ${k === i ? "on" : ""}`} onClick={() => setI(k)} aria-label={`Frase del minuto ${t}`} aria-pressed={k === i}>
            <i aria-hidden="true"><i /></i>
            <time>{t}</time>
          </button>
        ))}
      </div>
      <div className="trans2-frases" aria-live="polite">
        {FRASES.map(([t, f, hit], k) => (
          <p key={t} className={`${k === i ? "on" : ""} ${hit ? "hit" : ""}`} aria-hidden={k !== i}>
            <span>{f}</span>
            {hit && <em>→ gancho para anuncio</em>}
          </p>
        ))}
      </div>
    </div>
  );
}
