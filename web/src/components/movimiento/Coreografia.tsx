"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { cuandoSeAcerque } from "./cerca";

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
      // Lenis ya respeta el scroll-padding-top del html. Al llegar se corrige por si alguna sección cambió de alto en el
      // camino (las que estaban lejos se arman recién cuando se acercan).
      if (lenis) lenis.scrollTo(destino as HTMLElement, { duration: 1.4, onComplete: () => lenis?.scrollTo(destino as HTMLElement, { duration: 0.35 }) });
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

    // ---- Revelados al entrar en pantalla ----
    // Antes: un ScrollTrigger por elemento (cientos), que miden la página en cada recálculo. Ahora: UN solo
    // IntersectionObserver que agrega la clase .r-in, y la animación la hace CSS (base.css) con las mismas curvas,
    // tiempos y encadenado. No mide nada en el scroll y deja que el navegador no arme lo que está lejos de la pantalla.
    const fmts = new Map<HTMLElement, (n: number) => string>();
    document.querySelectorAll<HTMLElement>("[data-contar]").forEach((el) => {
      const dec = Number(el.dataset.dec || 0), pre = el.dataset.pre || "", suf = el.dataset.suf || "";
      const fmt = (n: number) => pre + n.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      fmts.set(el, fmt);
      el.textContent = fmt(0);
    });
    // pathLength="1": el trazo mide "1" para el navegador, así no hace falta medir su largo real (getTotalLength
    // obligaba a armar en plena carga las secciones diferidas donde están los trazos). Se dibuja igual.
    document.querySelectorAll<SVGPathElement>("[data-dibujar] path").forEach((p) => {
      p.setAttribute("pathLength", "1");
      p.style.strokeDasharray = "1";
      p.style.strokeDashoffset = "1";
    });
    const contar = (el: HTMLElement) => {
      const fin = Number(el.dataset.contar), fmt = fmts.get(el)!, t0 = performance.now();
      const paso = (t: number) => {
        const p = Math.min(1, (t - t0) / 1800);
        el.textContent = fmt(fin * (1 - Math.pow(1 - p, 3))); // power3.out
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    const DURA: Record<string, number> = { linea: 1.6, sube: 1, aparece: 1.2, mascara: 1.9 };
    const revelar = (el: HTMLElement, demora: number) => {
      el.style.setProperty("--rd", demora.toFixed(3) + "s");
      el.classList.add("r-in");
      // Al terminar se suelta la transición, para no pisar las transiciones propias del elemento (hover, etc.)
      setTimeout(() => el.classList.add("r-fin"), (demora + (DURA[el.dataset.r || ""] || 1.3)) * 1000 + 100);
    };
    const io = new IntersectionObserver((entradas) => {
      // Lo que entra junto se encadena en orden de lectura (como el batch de antes)
      const listas = entradas.filter((e) => e.isIntersecting || (e.boundingClientRect.height > 0 && e.boundingClientRect.bottom < 0))
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      let kSube = 0, kAparece = 0;
      for (const e of listas) {
        const el = e.target as HTMLElement;
        io.unobserve(el);
        const d = Number(el.dataset.d || 0);
        if (el.hasAttribute("data-contar")) contar(el);
        if (el.hasAttribute("data-dibujar")) {
          el.style.setProperty("--rd", Number(el.dataset.d || 0.2).toFixed(3) + "s");
          el.querySelectorAll<SVGPathElement>("path").forEach((p) => (p.style.strokeDashoffset = "0"));
        }
        const r = el.dataset.r;
        if (r === "sube") revelar(el, d + kSube++ * 0.09);
        else if (r === "aparece") revelar(el, d + kAparece++ * 0.08);
        else if (r === "linea" || r === "mascara") revelar(el, d);
      }
    }, { rootMargin: "0px 0px -10% 0px" });
    // Los elementos de cada bloque de la página se empiezan a observar recién cuando ese bloque está por llegar
    // (cerca.ts): observar cientos de elementos de secciones todavía diferidas obligaba al navegador a armarlas en
    // plena carga. El titular del hero entra con CSS puro desde el primer pintado (hero.css): no se observa.
    const observarEn = (raiz: Element) => raiz.querySelectorAll<HTMLElement>("[data-r], [data-contar], [data-dibujar]").forEach((el) => {
      if (el.dataset.r === "linea" && el.closest(".hero")) return;
      io.observe(el);
    });
    const bloques = document.querySelectorAll("main > :not(#equipo), #equipo > *, body > footer");
    const soltarBloques = [...bloques].map((b) => cuandoSeAcerque(b, () => observarEn(b)));

    const ctx = gsap.context(() => {
      // Paralaje sutil (solo con mouse: en el teléfono distrae y gasta batería)
      const mm = gsap.matchMedia();
      // Numeral de capítulo (01, 02…): arranca arriba, a la altura del rótulo, y baja con el scroll hasta su lugar
      // al pie del titular. Solo cuando número y texto van lado a lado.
      // Cada efecto atado al scroll se arma recién cuando su elemento está por llegar (cerca.ts): crearlos todos al
      // cargar obligaba al navegador a armar de golpe todas las secciones diferidas para medirlas.
      const deshacer = (tw: gsap.core.Tween) => () => { tw.scrollTrigger?.kill(); tw.revert(); };
      mm.add("(min-width: 861px)", () => {
        const l = gsap.utils.toArray<HTMLElement>(".capitulo").map((cap) => cuandoSeAcerque(cap, () => {
          const num = cap.querySelector<HTMLElement>(".num");
          if (!num) return;
          return deshacer(gsap.fromTo(num, { y: () => -(cap.querySelector<HTMLElement>(".cab")!.offsetHeight - num.offsetHeight) }, { y: 0, ease: "none", immediateRender: true, scrollTrigger: { trigger: cap, start: "top 80%", end: "bottom 55%", scrub: 0.6, invalidateOnRefresh: true } }));
        }));
        return () => l.forEach((f) => f());
      });
      // Teléfonos inclinados: entran con una perspectiva sutil (mirando hacia el contenido de al lado) y se van
      // enderezando con el scroll, sin quedar del todo planos. Menos ángulo en tablet y casi nada en el celular, para
      // que la pantalla se lea y el giro no lo saque de su columna.
      const inclinar = (f: number) => {
        const l = gsap.utils.toArray<HTMLElement>("[data-inclinar]").map((t) => cuandoSeAcerque(t, () => {
          const s = t.dataset.inclinar === "izq" ? 1 : -1;
          return deshacer(gsap.fromTo(t,
            { rotateY: s * 16 * f, rotateX: 7 * f, rotateZ: -s * 3 * f, transformPerspective: 1600 },
            { rotateY: s * 5 * f, rotateX: 2 * f, rotateZ: -s * 1.2 * f, ease: "none", scrollTrigger: { trigger: t, start: "top bottom", end: "center 45%", scrub: 0.8 } }));
        }));
        return () => l.forEach((x) => x());
      };
      mm.add("(min-width: 1000px)", () => inclinar(1));
      mm.add("(min-width: 761px) and (max-width: 999px)", () => inclinar(0.6));
      mm.add("(max-width: 760px)", () => inclinar(0.3));
      mm.add("(pointer: fine) and (min-width: 900px)", () => {
        const l = gsap.utils.toArray<HTMLElement>("[data-paralaje]").map((el) => cuandoSeAcerque(el.parentElement, () =>
          deshacer(gsap.fromTo(el, { yPercent: -Number(el.dataset.paralaje) }, { yPercent: Number(el.dataset.paralaje), ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }))));
        return () => l.forEach((x) => x());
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
      io.disconnect();
      soltarBloques.forEach((f) => f());
      if (espera) clearTimeout(espera);
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, []);
  return null;
}
