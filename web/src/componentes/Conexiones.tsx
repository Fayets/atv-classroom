"use client";

import { useEffect, useRef, useState } from "react";

/* Las líneas del diagrama de fuentes. Se calculan con las posiciones reales de los nodos (así funcionan en cualquier
   ancho): en PC las fuentes entran por la izquierda al centro y sale una línea a la derecha; en tablet todo baja en
   columna por un bus a la izquierda; en el celular (grilla de 2 × 2) bajan dos líneas que se juntan en Juan IA. Las líneas "fluyen" hacia Juan IA solo cuando el diagrama está en pantalla. */
type Linea = { d: string; salida?: boolean };

export function Conexiones() {
  const svg = useRef<SVGSVGElement>(null);
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [caja, setCaja] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = svg.current?.parentElement;
    if (!el) return;
    const calcular = () => {
      const b = el.getBoundingClientRect();
      const r = (n: Element) => { const x = n.getBoundingClientRect(); return { l: x.left - b.left, t: x.top - b.top, r: x.right - b.left, b: x.bottom - b.top, cx: (x.left + x.right) / 2 - b.left, cy: (x.top + x.bottom) / 2 - b.top }; };
      const fuentes = [...el.querySelectorAll("[data-nodo='fuente']")].map(r);
      const centro = el.querySelector("[data-nodo='centro'] .fu-app");
      const salida = el.querySelector("[data-nodo='salida']");
      if (!centro || !salida) return;
      const c = r(centro), s = r(salida);
      // en columna, la línea de salida arranca debajo del nombre "Juan IA" (si arrancara en el ícono, lo tacharía)
      const nombre = el.querySelector("[data-nodo='centro'] .fu-app-nombre");
      const yNombre = nombre ? r(nombre).b + 8 : c.b + 6;
      const horizontal = c.l > fuentes[0]?.r;
      const ls: Linea[] = [];
      if (horizontal) {
        fuentes.forEach((f, i) => {
          const y = c.cy + (i - (fuentes.length - 1) / 2) * 10;
          const x0 = f.r + 6, x1 = c.l - 8, m = (x0 + x1) / 2;
          ls.push({ d: `M${x0},${f.cy} C${m},${f.cy} ${m},${y} ${x1},${y}` });
        });
        ls.push({ d: `M${c.r + 8},${c.cy} L${s.l - 8},${c.cy}`, salida: true });
      } else if (new Set(fuentes.map((f) => Math.round(f.cx))).size > 1) {
        // celular: las fuentes en grilla de 2 columnas (la destacada a lo ancho, arriba). De abajo de cada columna baja
        // una línea y se juntan en Juan IA
        const fondo = Math.max(...fuentes.map((f) => f.b)) + 6;
        const yApp = c.t - 10;
        const medio = (fondo + yApp) / 2;
        const columnas = [...new Set(fuentes.map((f) => Math.round(f.cx)))];
        columnas.forEach((x) => ls.push({ d: `M${x},${fondo} C${x},${medio} ${c.cx},${medio} ${c.cx},${yApp}` }));
        ls.push({ d: `M${c.cx},${yNombre} L${c.cx},${s.t - 6}`, salida: true });
      } else {
        // tablet: un bus vertical a la izquierda que junta las fuentes y baja al centro
        const xBus = Math.max(10, fuentes[0].l - 12);
        fuentes.forEach((f) => ls.push({ d: `M${f.l - 2},${f.cy} L${xBus},${f.cy}` }));
        const ultimo = fuentes[fuentes.length - 1];
        ls.push({ d: `M${xBus},${fuentes[0].cy} L${xBus},${ultimo.cy + 24} Q${xBus},${c.cy} ${c.l - 8},${c.cy}` });
        ls.push({ d: `M${c.cx},${yNombre} L${c.cx},${s.t - 6}`, salida: true });
      }
      setCaja({ w: b.width, h: b.height });
      setLineas(ls);
    };
    calcular();
    const ro = new ResizeObserver(calcular);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => el.classList.toggle("fluye", e.isIntersecting));
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <svg ref={svg} className="fu-lineas" width={caja.w} height={caja.h} viewBox={`0 0 ${caja.w || 1} ${caja.h || 1}`} aria-hidden="true">
      {lineas.map((l, i) => (
        <g key={i} className={l.salida ? "fu-l fu-l--salida" : "fu-l"}>
          <path d={l.d} className="fu-l-base" />
          <path d={l.d} className="fu-l-flujo" />
        </g>
      ))}
    </svg>
  );
}
