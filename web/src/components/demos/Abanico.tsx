"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Foto } from "@/components/ui/Foto";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

const PIEZAS = [
  ["/img/estatico-1-notas.jpg", "Anuncio estático con notas a mano"],
  ["/img/estatico-2-historia.jpg", "Historia con caso real"],
  ["/img/estatico-3-pregunta.jpg", "Anuncio estático con una pregunta"],
];

/* Las tres piezas reales llegan apiladas y se abren en abanico con el scroll, como sobre una mesa de revisión. */
export function Abanico() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(ref.current, () => {
      const ctx = gsap.context(() => {
        const figs = gsap.utils.toArray<HTMLElement>("figure");
        gsap.fromTo(figs, { xPercent: (i) => (1 - i) * 100, rotate: (i) => (i - 1) * 2, y: (i) => i * 8 }, { xPercent: 0, rotate: (i) => (i - 1) * 4, y: 0, ease: "power2.out", scrollTrigger: { trigger: ref.current, start: "top 85%", end: "center 55%", scrub: 0.6 } });
      }, ref);
      return () => ctx.revert();
    });
  }, []);
  return (
    <div className="abanico" ref={ref}>
      {PIEZAS.map(([src, alt]) => (
        <figure key={src}>
          <Foto src={src} alt={alt} width={700} height={700} sizes="(max-width: 900px) 40vw, 176px" />
          <figcaption><i aria-hidden="true">✓</i>Revisada</figcaption>
        </figure>
      ))}
    </div>
  );
}
