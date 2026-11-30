"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLanzamiento } from "@/components/movimiento/Lanzamiento";
import { Flecha } from "@/components/ui/piezas";

gsap.registerPlugin(ScrollTrigger);

export function HeroMeta() {
  const { tx } = useLanzamiento();
  return <span>{tx.heroMeta}</span>;
}

export function HeroCta() {
  const { tx } = useLanzamiento();
  return (
    <a className="boton" href="#final" id="heroCta">
      <span>{tx.heroCta}</span>
      <span className="flecha"><Flecha /></span>
    </a>
  );
}

/* El hero, al bajar: el sello gira con el scroll, la foto se hunde apenas y el "24/7" de fondo se corre.
   La ENTRADA (titular por renglones, foto que se funde, sello que cae, texto y botones) ya no la hace este JS: es CSS
   puro en hero.css y arranca con el primer pintado, sin esperar a que baje y corra el JavaScript (en un celular lento
   eso eran segundos con el hero vacío). */
export function HeroCoreografia() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        gsap.to(".hero .sello", { rotate: 160, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
        gsap.to(".hero-foto .marco img", { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        gsap.to(".hero-fantasma", { xPercent: -14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      });
    });
    return () => ctx.revert();
  }, []);
  return null;
}
