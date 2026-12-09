"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* 04 · La pila de LANDING-02, ahora a pantalla completa y en todos los tamaños (pedido del dueño, 09/12): cada
   entregable es un panel a todo el ancho que se queda pegado debajo de la cabecera, ASOMA px más abajo que el
   anterior. El que llega lo tapa, y el de atrás se achica y se oscurece de a poco. La página sigue con su scroll de
   siempre (sticky, sin secuestrar la rueda ni el dedo).
   Es la misma cuenta de LANDING-02 (PilaEntregables), con un agregado: si un panel es más alto que la pantalla (pasa
   en el celular), primero se recorre entero y recién se pega cuando su borde de abajo llega al de la pantalla. Por eso
   el `top` de cada panel lo escribe este componente (--pila-top), y el panel se achica desde la parte que se ve
   (--pila-origen). Con el teclado, si el foco cae en un panel tapado, la página sube lo justo para destaparlo. Solo con JS y sin movimiento reducido: si no, los paneles quedan uno debajo del otro. */
const CONSULTA = "(prefers-reduced-motion: no-preference)";
const CABECERA = 68;
const ASOMA = 14;
const ESCALA = 0.05;
const ESCALA_MIN = 0.86;
const OSCURO = 0.32;

export function Pila({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const consulta = matchMedia(CONSULTA);
    const escrito = new Map<string, string>();
    const poner = (nodo: HTMLElement, i: number, clave: string, valor: string) => {
      if (escrito.get(`${clave}@${i}`) === valor) return;
      escrito.set(`${clave}@${i}`, valor);
      nodo.style.setProperty(clave, valor);
    };
    const CLAVES = ["--pila-top", "--pila-origen", "--pila-escala", "--pila-oscuro", "--pila-hondo"];
    const limpiar = () => {
      if (!escrito.size) return;
      escrito.clear();
      for (const t of el.children) if (t instanceof HTMLElement) for (const c of CLAVES) t.style.removeProperty(c);
    };

    let cuadro = 0;
    let cerca = false;
    const medir = () => {
      cuadro = 0;
      if (!consulta.matches) return limpiar();
      const paneles = [...el.children].filter((t): t is HTMLElement => t instanceof HTMLElement);
      const n = paneles.length;
      const alto = window.innerHeight;
      const altos = paneles.map((p) => p.offsetHeight);
      // dónde se pega cada uno: debajo de la cabecera y del escalón del anterior, o más arriba si no entra entero
      const fijas = altos.map((h, i) => Math.min(CABECERA + i * ASOMA, alto - h));
      // el borde de arriba sin la escala que ya tiene puesta (se achica desde --pila-origen)
      const tops = paneles.map((p, i) => {
        const e = parseFloat(escrito.get(`--pila-escala@${i}`) ?? "1");
        const o = parseFloat(escrito.get(`--pila-origen@${i}`) ?? "0");
        return p.getBoundingClientRect().top - o * (1 - e);
      });
      const hondo = paneles.map(() => 0);
      for (let j = 1; j < n; j++) {
        // el anterior ya está pegado: este empieza a taparlo cuando su borde de arriba pasa el de abajo de aquel (o el
        // de la pantalla) y lo termina de tapar al pegarse en su lugar (o al llegar a la cabecera, si es más alto)
        const desde = Math.min(fijas[j - 1] + altos[j - 1], alto);
        const tramo = Math.max(1, desde - Math.max(fijas[j], CABECERA));
        const tapa = Math.min(1, Math.max(0, (desde - tops[j]) / tramo));
        for (let i = 0; i < j; i++) hondo[i] += tapa;
      }
      paneles.forEach((p, i) => {
        poner(p, i, "--pila-top", `${Math.round(fijas[i])}px`);
        poner(p, i, "--pila-origen", `${Math.round(Math.max(0, CABECERA - fijas[i]))}px`);
        poner(p, i, "--pila-escala", Math.max(ESCALA_MIN, 1 - hondo[i] * ESCALA).toFixed(4));
        poner(p, i, "--pila-oscuro", (1 - Math.pow(1 - OSCURO, hondo[i])).toFixed(3));
        // cuánto lo tapa el siguiente (0 a 1): el CSS lo usa para redondear de a poco las esquinas del primero
        poner(p, i, "--pila-hondo", Math.min(1, hondo[i]).toFixed(3));
      });
    };
    // con el teclado: si el foco cae en un panel tapado por el siguiente, se sube la página lo justo para destaparlo
    const alFoco = (e: FocusEvent) => {
      if (!consulta.matches || !(e.target instanceof HTMLElement)) return;
      const paneles = [...el.children];
      const i = paneles.findIndex((p) => p.contains(e.target as Node));
      const siguiente = paneles[i + 1];
      if (i < 0 || !siguiente) return;
      const tapa = e.target.getBoundingClientRect().bottom - siguiente.getBoundingClientRect().top;
      if (tapa > 0) window.scrollBy({ top: -(tapa + 24), behavior: "instant" });
    };
    el.addEventListener("focusin", alFoco);
    const pedir = () => { if (!cuadro && (cerca || !consulta.matches)) cuadro = requestAnimationFrame(medir); };
    const io = new IntersectionObserver(([e]) => { cerca = e.isIntersecting; pedir(); }, { rootMargin: "50% 0px" });
    io.observe(el);
    // si cambia el alto de un panel (otra semana, otro cuaderno, "Leer entero"), se vuelve a medir
    const ro = new ResizeObserver(pedir);
    ro.observe(el);
    for (const p of el.children) ro.observe(p);
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    consulta.addEventListener("change", pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      el.removeEventListener("focusin", alFoco);
      io.disconnect();
      ro.disconnect();
      removeEventListener("scroll", pedir);
      removeEventListener("resize", pedir);
      consulta.removeEventListener("change", pedir);
    };
  }, []);

  return <ol ref={raiz} className="en-pila">{children}</ol>;
}
