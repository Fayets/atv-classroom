"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/* Teléfono (marco de iPhone). La pantalla se diseña a un ancho fijo (`ancho`) y, si el lugar disponible es menor, se
   achica entera con una escala (--k): marco e interfaz conservan exactamente su proporción, en vez de apretar el
   contenido. `inclinar` ("izq" o "der", según de qué lado de la composición está) le da una perspectiva sutil que se
   endereza con el scroll; la anima la Coreografía y se reduce en pantallas chicas. */
export function Telefono({ ancho = 330, etiqueta, inclinar, children, className = "" }: { ancho?: number; etiqueta?: string; inclinar?: "izq" | "der"; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => el.style.setProperty("--k", Math.min(1, el.clientWidth / ancho).toFixed(4));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ancho]);
  return (
    <div ref={ref} className={`tel ${className}`} data-inclinar={inclinar} style={{ "--w": `${ancho}px` } as CSSProperties} role={etiqueta ? "img" : undefined} aria-label={etiqueta}>
      <div className="tel-pantalla">
        <div className="tel-barra" aria-hidden="true">
          <span>9:41</span>
          <span className="tel-isla" />
          <span className="tel-iconos"><i /><i /><i /></span>
        </div>
        <div className="tel-cuerpo">{children}</div>
        <span className="tel-home" aria-hidden="true" />
      </div>
    </div>
  );
}
