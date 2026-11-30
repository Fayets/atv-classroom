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

/* La entrada del hero: el titular sube por renglones (Coreografia), la foto se abre como una persiana, el sello cae
   como si lo estamparan. Al bajar, el sello gira con el scroll y la foto se hunde apenas. */
export function HeroCoreografia() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 });
      // La foto ya no tiene marco: aparece fundiéndose con el papel mientras se acomoda (sin recorte de forma).
      tl.fromTo(".hero-foto .marco", { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "power2.out" }, 0.05)
        .fromTo(".hero-foto .marco img", { scale: 1.16 }, { scale: 1, duration: 2.4 }, 0.05)
        .fromTo(".hero .sello", { scale: 2.2, rotate: -40, opacity: 0 }, { scale: 1, rotate: -12, opacity: 1, duration: 0.9, ease: "back.out(1.6)" }, 1.15)
        .fromTo([".hero-lead", ".hero-ctas"], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08 }, 0.55)
        .fromTo(".hero-meta", { opacity: 0 }, { opacity: 1, duration: 1 }, 0.2);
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
