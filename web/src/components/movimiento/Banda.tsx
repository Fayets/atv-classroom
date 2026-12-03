"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

/* Una franja a todo el ancho que llega como una hoja angosta y se abre hasta los bordes mientras entra en
   pantalla. Marca los cambios de clima del relato: la noche del piloto, la sala de edición, el costo de esperar. */
export function Banda({ children, className = "", id, etiqueta }: { children: ReactNode; className?: string; id?: string; etiqueta?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    const el = ref.current;
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(el, () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { clipPath: "inset(0% 6% 0% 6% round 40px)" },
          { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 25%", scrub: true } },
        );
      }, el);
      return () => ctx.revert();
    });
  }, []);
  return (
    <div ref={ref} className={`banda ${className}`} id={id} aria-label={etiqueta} role={etiqueta ? "region" : undefined}>
      {children}
    </div>
  );
}
