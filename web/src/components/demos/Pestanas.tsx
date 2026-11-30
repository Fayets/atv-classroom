"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/* Pestañas que se pasan solas mientras están a la vista (cada 3,8 s), hasta que alguien toca una.
   Las usan la memoria por cliente y los guiones. */
export function Pestanas({ nombres, paneles, etiqueta, className = "" }: { nombres: string[]; paneles: ReactNode[]; etiqueta: string; className?: string }) {
  const [i, setI] = useState(0);
  const manual = useRef(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setInterval> | null = null;
    const o = new IntersectionObserver(([e]) => {
      if (manual.current) return;
      if (e.isIntersecting && !t) t = setInterval(() => setI((n) => (n + 1) % nombres.length), 3800);
      else if (!e.isIntersecting && t) { clearInterval(t); t = null; }
    });
    if (caja.current) o.observe(caja.current);
    return () => { o.disconnect(); if (t) clearInterval(t); };
  }, [nombres.length]);
  const elegir = (n: number) => { manual.current = true; setI(n); };
  return (
    <div className={`pestanas ${className}`} ref={caja}>
      <div className="pestanas-tabs" role="tablist" aria-label={etiqueta}>
        {nombres.map((n, k) => (
          <button key={n} type="button" role="tab" aria-selected={i === k} className={i === k ? "on" : ""} onClick={() => elegir(k)}>{n}</button>
        ))}
      </div>
      <div className="pestanas-panel" role="tabpanel" key={i}>{paneles[i]}</div>
    </div>
  );
}
