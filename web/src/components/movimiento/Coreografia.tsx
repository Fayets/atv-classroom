"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/* La coreografía común de la landing. Cada sección marca lo suyo con data-* y acá se le da movimiento:
   - data-r="linea"   titulares partidos en renglones (<span><span>): cada renglón sube desde atrás de su máscara.
   - data-r="sube"    bloques que suben y aparecen. data-d="0.1" encadena dentro de un grupo.
   - data-r="aparece" solo se funde (para lo que no conviene mover: tablas, formularios).
   - data-r="mascara" imágenes que se descubren de abajo hacia arriba, con la foto acomodándose adentro.
   - data-paralaje="-12" desplazamiento sutil atado al scroll (en % de su alto). Solo en pantallas con mouse.
   - data-contar="17" números que cuentan hasta su valor al entrar (respeta prefijo y sufijo del texto).
   - data-dibujar      trazos SVG que se dibujan (subrayados y flechas "a mano").
   Lo que tiene coreografía propia (el Tablero que se endereza, la noche del piloto, la cadena fijada…) vive en su
   componente. Si se pidió menos movimiento, no se monta nada y todo queda quieto y visible. */
export function Coreografia() {
  useEffect(() => {
    const html = document.documentElement;
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (window as unknown as { __movOk?: boolean }).__movOk = true;
    if (reducir) {
      html.classList.remove("mov");
      return;
    }

    // Scroll con inercia solo con mouse o trackpad: en el teléfono el dedo manda (frenarlo se siente roto).
    let lenis: Lenis | null = null;
    const conRaton = matchMedia("(pointer: fine)").matches;
    const tick = (t: number) => lenis?.raf(t * 1000);
    if (conRaton) {
      lenis = new Lenis({ duration: 1.15, wheelMultiplier: 0.9, easing: (t) => 1 - Math.pow(1 - t, 3.2) });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    }
    // Los enlaces internos (#final, #equipo…) bajan con la misma inercia y dejan lugar para la barra de arriba.
    const anclas = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || a.getAttribute("href") === "#") return;
      const destino = document.querySelector(a.getAttribute("href")!);
      if (!destino) return;
      e.preventDefault();
      history.replaceState(null, "", a.getAttribute("href"));
      if (lenis) lenis.scrollTo(destino as HTMLElement, { duration: 1.4 }); // Lenis ya respeta el scroll-padding-top del html
      else {
        // Scroll nativo (teléfono): al terminar se corrige lo que hayan movido las imágenes que cargaron en el camino.
        const ir = (suave: boolean) => scrollTo({ top: (destino as HTMLElement).getBoundingClientRect().top + scrollY - 84, behavior: suave ? "smooth" : "auto" });
        ir(true);
        addEventListener("scrollend", () => ir(false), { once: true });
      }
      // Para teclado y lectores de pantalla: el foco va con el destino.
      (destino as HTMLElement).setAttribute("tabindex", "-1");
      (destino as HTMLElement).focus({ preventScroll: true });
    };
    document.addEventListener("click", anclas);

    const ctx = gsap.context(() => {
      // Renglones de titulares
      gsap.utils.toArray<HTMLElement>('[data-r="linea"]').forEach((el) => {
        const renglones = el.querySelectorAll(":scope > span > span");
        gsap.fromTo(
          renglones,
          { yPercent: 105, y: 0 },
          { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.085, delay: Number(el.dataset.d || 0), scrollTrigger: { trigger: el, start: "top 88%", once: true } },
        );
      });

      // Bloques que suben, en tandas para que los vecinos entren encadenados
      ScrollTrigger.batch('[data-r="sube"]', {
        start: "top 90%",
        once: true,
        onEnter: (els) =>
          gsap.fromTo(els, { y: 42, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", stagger: 0.09, delay: Number((els[0] as HTMLElement).dataset.d || 0) }),
      });
      ScrollTrigger.batch('[data-r="aparece"]', {
        start: "top 92%",
        once: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power2.out", stagger: 0.08 }),
      });

      // Imágenes con máscara
      gsap.utils.toArray<HTMLElement>('[data-r="mascara"]').forEach((el) => {
        const img = el.querySelector("img, video");
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        tl.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.35, ease: "expo.inOut" });
        if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 0.1);
      });

      // Contadores
      gsap.utils.toArray<HTMLElement>("[data-contar]").forEach((el) => {
        const fin = Number(el.dataset.contar);
        const dec = Number(el.dataset.dec || 0);
        const pre = el.dataset.pre || "", suf = el.dataset.suf || "";
        const fmt = (n: number) => pre + n.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
        const o = { v: 0 };
        el.textContent = fmt(0);
        gsap.to(o, { v: fin, duration: 1.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true }, onUpdate: () => (el.textContent = fmt(o.v)) });
      });

      // Trazos a mano
      gsap.utils.toArray<SVGPathElement>("[data-dibujar] path").forEach((p) => {
        const largo = p.getTotalLength();
        gsap.set(p, { strokeDasharray: largo, strokeDashoffset: largo });
        gsap.to(p, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", delay: Number((p.closest("[data-dibujar]") as HTMLElement)?.dataset.d || 0.2), scrollTrigger: { trigger: p.closest("[data-dibujar]")!, start: "top 88%", once: true } });
      });

      // Paralaje sutil (solo con mouse: en el teléfono distrae y gasta batería)
      const mm = gsap.matchMedia();
      // Numeral de capítulo (01, 02…): arranca arriba, a la altura del rótulo, y baja con el scroll hasta su lugar
      // al pie del titular. Solo cuando número y texto van lado a lado.
      mm.add("(min-width: 861px)", () => {
        gsap.utils.toArray<HTMLElement>(".capitulo").forEach((cap) => {
          const num = cap.querySelector<HTMLElement>(".num");
          if (!num) return;
          gsap.fromTo(num, { y: () => -(cap.querySelector<HTMLElement>(".cab")!.offsetHeight - num.offsetHeight) }, { y: 0, ease: "none", immediateRender: true, scrollTrigger: { trigger: cap, start: "top 80%", end: "bottom 55%", scrub: 0.6, invalidateOnRefresh: true } });
        });
      });
      // Teléfonos inclinados: entran con una perspectiva sutil (mirando hacia el contenido de al lado) y se van
      // enderezando con el scroll, sin quedar del todo planos. Menos ángulo en tablet y casi nada en el celular, para
      // que la pantalla se lea y el giro no lo saque de su columna.
      const inclinar = (f: number) => gsap.utils.toArray<HTMLElement>("[data-inclinar]").forEach((t) => {
        const s = t.dataset.inclinar === "izq" ? 1 : -1;
        gsap.fromTo(t,
          { rotateY: s * 16 * f, rotateX: 7 * f, rotateZ: -s * 3 * f, transformPerspective: 1600 },
          { rotateY: s * 5 * f, rotateX: 2 * f, rotateZ: -s * 1.2 * f, ease: "none", scrollTrigger: { trigger: t, start: "top bottom", end: "center 45%", scrub: 0.8 } });
      });
      mm.add("(min-width: 1000px)", () => inclinar(1));
      mm.add("(min-width: 761px) and (max-width: 999px)", () => inclinar(0.6));
      mm.add("(max-width: 760px)", () => inclinar(0.3));
      mm.add("(pointer: fine) and (min-width: 900px)", () => {
        gsap.utils.toArray<HTMLElement>("[data-paralaje]").forEach((el) => {
          gsap.fromTo(el, { yPercent: -Number(el.dataset.paralaje) }, { yPercent: Number(el.dataset.paralaje), ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });
    });

    // Las fuentes y las imágenes cambian alturas: se recalculan los disparadores cuando terminan de cargar.
    const recalcular = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(recalcular);
    addEventListener("load", recalcular);
    // Si la página cambia de alto después de armar los disparadores (el Tablero se escala al ancho del teléfono, una
    // imagen termina de cargar), se recalculan: si no, todo lo de más abajo se revelaría tarde, ya pasado.
    let altoAnterior = document.body.scrollHeight;
    let espera: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(() => {
      if (espera) clearTimeout(espera);
      espera = setTimeout(() => {
        if (Math.abs(document.body.scrollHeight - altoAnterior) > 4) { ScrollTrigger.refresh(); altoAnterior = document.body.scrollHeight; }
      }, 200);
    });
    ro.observe(document.body);

    return () => {
      ctx.revert();
      document.removeEventListener("click", anclas);
      removeEventListener("load", recalcular);
      ro.disconnect();
      if (espera) clearTimeout(espera);
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, []);
  return null;
}
