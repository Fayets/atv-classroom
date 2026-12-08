"use client";

import { useEffect } from "react";
import { guardarUtm, medir } from "@/lib/medir";
import { rastrearSecciones, rastrearVisita } from "@/lib/rastro";

/* Comportamiento común de la página (una sola vez, sin re-renderizar nada):
   - guarda los UTM de la visita para mandarlos con el formulario;
   - hace aparecer los bloques .revelar cuando entran en pantalla (sin JS se ven igual);
   - todos los botones [data-cta] llevan al mismo formulario: miden el clic, bajan hasta él y ponen el foco en la
     pregunta actual (no hay modal ni otro formulario: no se puede enviar dos veces);
   - la cabecera se vuelve sólida al bajar y, mientras el formulario ocupa el medio de la pantalla, esconde su botón
     (ya estás en el formulario; el lugar del botón queda, así la cabecera no se mueve);
   - el cierre queda detrás de la página (aparece desde abajo) solo si entra entero en la pantalla, y su piso se mueve
     solo mientras se ve. */
export function Comportamiento() {
  useEffect(() => {
    guardarUtm();
    rastrearVisita();
    const soltarSecciones = rastrearSecciones();

    const vistos = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { e.target.classList.add("visto"); vistos.unobserve(e.target); }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    document.querySelectorAll(".revelar").forEach((el) => vistos.observe(el));

    // maquetas de los entregables: su micro animación arranca cuando se ve casi la mitad (no apenas asoma la tarjeta)
    const animas = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { e.target.classList.add("anima"); animas.unobserve(e.target); }
    }, { threshold: 0.45 });
    document.querySelectorAll("[data-anima]").forEach((el) => animas.observe(el));

    const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alClic = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest<HTMLAnchorElement>("a[data-cta]");
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      const destino = document.getElementById("roadmap");
      if (!destino) return;
      ev.preventDefault();
      medir("cta_clic", { ubicacion: a.dataset.cta });
      destino.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
      window.setTimeout(() => destino.querySelector<HTMLElement>(".form-preg")?.focus({ preventScroll: true }), reducido ? 0 : 650);
    };
    document.addEventListener("click", alClic);

    const cab = document.querySelector(".cab");
    const alBajar = () => cab?.classList.toggle("cab--solida", window.scrollY > 40);
    alBajar();
    addEventListener("scroll", alBajar, { passive: true });
    const form = document.getElementById("roadmap");
    const enForm = new IntersectionObserver(([e]) => cab?.classList.toggle("cab--en-form", e.isIntersecting), { rootMargin: "-40% 0px -40% 0px" });
    if (form) enForm.observe(form);

    const capa = document.querySelector<HTMLElement>(".cierre-capa");
    const medirCierre = () => { if (capa) capa.classList.toggle("cierre-capa--detras", capa.offsetHeight <= window.innerHeight + 1); };
    const ro = new ResizeObserver(medirCierre);
    if (capa) ro.observe(capa);
    addEventListener("resize", medirCierre, { passive: true });
    const cierreVisto = new IntersectionObserver(([e]) => capa?.classList.toggle("cierre-capa--vista", e.isIntersecting));
    if (capa) cierreVisto.observe(capa);

    return () => { soltarSecciones(); vistos.disconnect(); animas.disconnect(); enForm.disconnect(); ro.disconnect(); cierreVisto.disconnect(); document.removeEventListener("click", alClic); removeEventListener("scroll", alBajar); removeEventListener("resize", medirCierre); };
  }, []);
  return null;
}
