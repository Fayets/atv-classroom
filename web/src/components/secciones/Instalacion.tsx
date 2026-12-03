"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Titular, Flecha } from "@/components/ui/piezas";
import { useLanzamiento } from "@/components/movimiento/Lanzamiento";
import { LANZ } from "@/contenido/lanzamiento";
import { Foto } from "@/components/ui/Foto";
import { cuandoSeAcerque } from "@/components/movimiento/cerca";

gsap.registerPlugin(ScrollTrigger);

const PASOS = [
  ["Contanos de tu negocio", "Tu oferta, tu cliente y tus números."],
  ["Decinos a cuánto querés llegar", "De la meta sale el plan: cierres, llamadas, chats y gasto."],
  ["Mostranos cómo trabajás", "Tus canales, tu marca, tus landings, tus casos y tus videos."],
  ["Conectá tus herramientas", "Lo que conectás, lo autorizás vos."],
  ["Elegí tu primer equipo", "Y ese mismo día empieza a trabajar."],
];
const INTEGRA = ["Instagram", "Meta Ads", "YouTube", "Google Calendar", "Gmail", "Drive, Docs y Sheets", "Calendly", "Fathom", "Zoom", "Miro", "Notion", "Slack", "Stripe", "HubSpot", "Airtable", "Typeform", "WhatsApp", "Google Ads"];

/* CÓMO SE INSTALA. La línea de los cinco pasos se dibuja con el scroll; las tres tandas son talones de entrada. */
export function Instalacion() {
  const { tx } = useLanzamiento();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    // Se arma recién cuando la sección está por llegar a la pantalla (ver movimiento/cerca.ts)
    return cuandoSeAcerque(ref.current, () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(".inst-pasos .hilo i", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".inst-pasos", start: "top 75%", end: "bottom 55%", scrub: true } });
        gsap.utils.toArray<HTMLElement>(".inst-pasos li").forEach((li) => {
          ScrollTrigger.create({ trigger: li, start: "top 62%", onEnter: () => li.classList.add("hecho"), onLeaveBack: () => li.classList.remove("hecho") });
        });
      }, ref);
      return () => ctx.revert();
    });
  }, []);
  return (
    <section className="seccion instalacion" id="instalacion" aria-labelledby="inst-titulo" ref={ref}>
      <div className="env">
        <span className="rotulo inst-rotulo"><b>Cómo se instala</b> · Por tandas · la primera abre este jueves</span>
        <div className="inst-grilla">
          <div className="inst-texto">
            <Titular id="inst-titulo" className="d2" lineas={["Lo instalamos con vos.", <em key="e">Por eso entran pocos por vez.</em>]} />
            <p className="lead" data-r="sube">Conectamos tu Instagram, tu cuenta de Meta y tu calendario. Cargamos tu voz con tus reels, tus historias y tus llamadas. Elegís tu primer equipo y dejamos armado tu plan desde la meta. Cuando se llena la tanda, la siguiente espera.</p>
            <div className="inst-pasos">
              <span className="hilo" aria-hidden="true"><i /></span>
              <ol>
              {PASOS.map(([b, s], i) => (
                <li key={b}><span className="n" aria-hidden="true">{i + 1}</span><b>{b}</b><span>{s}</span></li>
              ))}
              </ol>
            </div>
            <div className="talones" id="tandas">
              <div className={`talon ${tx.t1.estado}`}>
                <span className="rotulo">Tanda 1 · Diciembre</span>
                <b>{tx.t1.titulo}</b>
                <span className="talon-barra"><i style={{ transform: `scaleX(${tx.t1.progreso})` }} /></span>
                <small>{tx.t1.sub}</small>
              </div>
              <div className={`talon ${tx.t2.estado}`}>
                <span className="rotulo">Tanda 2 · Enero</span>
                <b>{tx.t2.titulo}</b>
                <span className="talon-barra"><i /></span>
                <small>{tx.t2.sub}</small>
              </div>
              <div className="talon full">
                <span className="rotulo">Tanda 3 · Febrero</span>
                <b>Después</b>
                <span className="talon-barra"><i /></span>
                <small>Primero los de la lista de enero</small>
              </div>
            </div>
            <a className="boton rojo" href="#final" id="instCta"><span>{tx.instCta}</span><span className="flecha"><Flecha /></span></a>
            <span className="vh">Primera tanda: {LANZ.CUPOS.total} lugares.</span>
          </div>
          <figure className="inst-foto">
            <div className="marco" data-r="aparece"><Foto src="/img/juan-trabajando.jpg" alt="Juan trabajando de noche en la computadora, con la ciudad de fondo" width={940} height={1253} sizes="(max-width: 960px) 100vw, 46vw" /></div>
            <figcaption className="rotulo"><span>Juan · ATV</span><span>Lo que conectás, lo autorizás vos.</span></figcaption>
          </figure>
        </div>
      </div>
      <div className="integra" aria-label="Se conecta con">
        <span className="rotulo env">Se conecta con</span>
        <div className="marquesina" style={{ "--dur": "70s" } as React.CSSProperties}>
          {[0, 1].map((k) => (
            <p className="pista" key={k} aria-hidden={k === 1 ? true : undefined}>
              {INTEGRA.map((t) => <span key={t}>{t}</span>)}
              <span className="y">y tu propio software</span>
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
