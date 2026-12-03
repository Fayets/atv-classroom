"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/* Suma la clase "in" la primera vez que el bloque entra en pantalla. Las animaciones de cada demo (barras que se
   llenan, sellos, filas) se escriben en CSS a partir de esa clase. Sin JS, o con menos movimiento, queda "in". */
export function Entra({ children, como: Como = "div", className = "", umbral = 0.3, style, id }: { children: ReactNode; como?: ElementType; className?: string; umbral?: number; style?: CSSProperties; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.classList.add("in"); return; }
    el.classList.add("por-entrar");
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); o.disconnect(); } }, { threshold: umbral });
    o.observe(el);
    return () => o.disconnect();
  }, [umbral]);
  return <Como ref={ref} className={className} style={style} id={id}>{children}</Como>;
}
