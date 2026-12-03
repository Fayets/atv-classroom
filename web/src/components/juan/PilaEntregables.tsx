"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Entregables en el celular: la pila de la landing A (pedido del dueño, 03/12). Allá es el ScrollStack de React Bits
   dentro de una escena fija; acá la página scrollea normal, así que cada documento se queda pegado (sticky, en el CSS)
   un poco más abajo que el anterior, el que llega lo tapa y el de atrás se achica y se oscurece de a poco. Este
   componente hace la cuenta de A (cuánto tapa cada documento al de atrás) con el scroll de la página y escribe
   --pila-escala y --pila-oscuro en cada uno. La pila se arma debajo del nav (no centrada como en A: acá la página
   sigue de largo y arriba quedaría un hueco vacío). En la página clara el oscurecido es un poco más suave que en A.
   Solo en el celular (≤ 699 px) y sin movimiento reducido: ahí el CSS arma la pila. En PC, con movimiento reducido o
   sin JS quedan las capas de siempre (el servidor arma lo mismo en los dos casos). */
const CONSULTA =
  "(max-width: 699px) and (prefers-reduced-motion: no-preference)";
// los ajustes de A (MesaEntregables): itemStackDistance, itemScale, baseScale; dimAmount era 0.28 sobre fondo oscuro
const ASOMA = 14;
const ESCALA = 0.04;
const ESCALA_MIN = 0.84;
const OSCURO = 0.2;

export function PilaEntregables({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const consulta = matchMedia(CONSULTA);
    const escrito = new Map<string, string>();
    const poner = (nodo: HTMLElement, clave: string, valor: string) => {
      if (escrito.get(clave) === valor) return;
      escrito.set(clave, valor);
      nodo.style.setProperty(clave.split("@")[0], valor);
    };
    const limpiar = () => {
      if (!escrito.size) return;
      escrito.clear();
      for (const t of el.children)
        if (t instanceof HTMLElement) {
          t.style.removeProperty("--pila-escala");
          t.style.removeProperty("--pila-oscuro");
        }
    };
    let cuadro = 0;
    let cerca = false;
    const medir = () => {
      cuadro = 0;
      if (!consulta.matches) return limpiar();
      const tarjetas = [...el.children].filter(
        (t): t is HTMLElement => t instanceof HTMLElement,
      );
      const n = tarjetas.length;
      if (n < 2) return;
      // dónde se pega el primero: lo dice el CSS (debajo del nav)
      const arriba = parseFloat(getComputedStyle(tarjetas[0]).top) || 0;
      const altos = tarjetas.map((t) => t.offsetHeight);
      const tops = tarjetas.map((t) => t.getBoundingClientRect().top);
      const hondo = tarjetas.map(() => 0);
      for (let j = 1; j < n; j++) {
        // la anterior ya está pegada en su lugar: esta empieza a taparla cuando su borde de arriba pasa el de abajo de
        // aquella, y la termina de tapar al pegarse ASOMA px más abajo
        const fija = arriba + (j - 1) * ASOMA;
        const tramo = Math.max(1, altos[j - 1] - ASOMA);
        const tapa = Math.min(
          1,
          Math.max(0, (fija + altos[j - 1] - tops[j]) / tramo),
        );
        for (let i = 0; i < j; i++) hondo[i] += tapa;
      }
      tarjetas.forEach((t, i) => {
        const escala = Math.max(ESCALA_MIN, 1 - hondo[i] * ESCALA);
        const oscuro = 1 - Math.pow(1 - OSCURO, hondo[i]);
        poner(t, `--pila-escala@${i}`, escala.toFixed(4));
        poner(t, `--pila-oscuro@${i}`, oscuro.toFixed(3));
      });
    };
    const pedir = () => {
      if (!cuadro && (cerca || !consulta.matches))
        cuadro = requestAnimationFrame(medir);
    };
    const io = new IntersectionObserver(
      ([entrada]) => {
        cerca = entrada.isIntersecting;
        pedir();
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(pedir);
    ro.observe(el);
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    consulta.addEventListener("change", pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      io.disconnect();
      ro.disconnect();
      removeEventListener("scroll", pedir);
      removeEventListener("resize", pedir);
      consulta.removeEventListener("change", pedir);
    };
  }, []);
  return (
    <div className="biblioteca-libros" ref={raiz}>
      {children}
    </div>
  );
}
