"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ESLABONES = [
  { r: "Primero", b: "Los mejores de cada industria", p: "Mentorías, programas y formaciones con los referentes de marketing, ventas, clientes y sistemas." },
  { r: "Después", b: "El equipo de ATV", p: "Lo probamos en nuestro negocio y en más de 225 negocios de distintos nichos." },
  { r: "Ahora", b: "Tus agentes", p: "Lo ejecutan para vos, todos los días, sin que tengas que aprenderlo." },
];

/* La cadena del conocimiento. En pantallas grandes queda fijada mientras el scroll la recorre: cada eslabón se
   enciende y el hilo rojo avanza hasta "Tus agentes". En el celular es una lista con el hilo que se dibuja. */
export function Cadena({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !raiz.current) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px) and (min-height: 620px)", () => {
        const eslabones = gsap.utils.toArray<HTMLElement>(".eslabon");
        const tl = gsap.timeline({ scrollTrigger: { trigger: ".cadena-escena", start: "top 96px", end: "+=140%", pin: true, scrub: 0.7, anticipatePin: 1 } });
        tl.fromTo(".cadena-hilo i", { scaleX: 0 }, { scaleX: 1, ease: "none", duration: 3 }, 0);
        eslabones.forEach((e, i) => {
          tl.fromTo(e, { opacity: 0.18, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, i * 1.05);
          tl.fromTo(e.querySelector(".punto"), { scale: 0.4, backgroundColor: "#b6b0a7" }, { scale: 1, backgroundColor: i === 2 ? "#ff2518" : "#242321", duration: 0.4 }, i * 1.05);
        });
      });
      mm.add("(max-width: 899px), (max-height: 619px)", () => {
        gsap.fromTo(".cadena-hilo i", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".cadena", start: "top 70%", end: "bottom 60%", scrub: true } });
      });
    }, raiz);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={raiz} className="cadena-escena">
      {children}
      <div className="cadena">
        <span className="cadena-hilo" aria-hidden="true"><i /></span>
        <ol>
        {ESLABONES.map((e, i) => (
          <li className={`eslabon ${i === 2 ? "fin" : ""}`} key={e.r}>
            <span className="punto" aria-hidden="true" />
            <span className="rotulo">{e.r}</span>
            <b>{e.b}</b>
            <p>{e.p}</p>
          </li>
        ))}
      </ol>
      </div>
    </div>
  );
}
