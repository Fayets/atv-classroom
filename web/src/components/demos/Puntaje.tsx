"use client";

import { useEffect, useRef, useState } from "react";

/* El puntaje del lead cuenta hasta 87 con un anillo que se llena. */
export function Puntaje({ a = 87 }: { a?: number }) {
  const [n, setN] = useState(a);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cerca.disconnect(); setN(0); } }, { rootMargin: "0px 0px 60% 0px" });
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now();
      const paso = (t: number) => { const p = Math.min(1, (t - t0) / 1300); setN(Math.round(a * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(paso); };
      setTimeout(() => requestAnimationFrame(paso), 400);
    }, { threshold: 0.6 });
    if (ref.current) { cerca.observe(ref.current); o.observe(ref.current); }
    return () => { cerca.disconnect(); o.disconnect(); };
  }, [a]);
  const L = 2 * Math.PI * 26;
  return (
    <div className="puntaje" ref={ref}>
      <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" /><circle cx="32" cy="32" r="26" className="arco" style={{ strokeDasharray: L, strokeDashoffset: L * (1 - n / 100) }} /></svg>
      <b>{n}</b><small>de 100</small>
    </div>
  );
}
