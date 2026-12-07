"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Entregables en el celular: la pila de LANDING-02 (pedido del dueño, 07/12). Al bajar, cada módulo se queda pegado
   debajo de la cabecera, un poco más abajo que el anterior; el que llega lo tapa y el de atrás se achica y se oscurece
   de a poco. Al subir se desarma en el mismo orden. La página sigue scrolleando normal (no se secuestra el dedo).
   Este componente solo hace la cuenta (cuánto tapa cada módulo al de atrás) y escribe --pila-escala y --pila-oscuro;
   lo pegado lo arma el CSS. Solo en el celular (≤ 720 px), con JS y sin movimiento reducido; si no, quedan los módulos
   uno debajo del otro. */
const CONSULTA = "(max-width: 720px) and (prefers-reduced-motion: no-preference)";
const ASOMA = 14; // px que asoma cada módulo de atrás (tiene que coincidir con el CSS)
const ESCALA = 0.045;
const ESCALA_MIN = 0.85;
const OSCURO = 0.16;
const JUSTO = 12;

export function PilaModulos({ children, total }: { children: ReactNode; total: number }) {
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
    const limpiar = () => {
      if (!escrito.size) return;
      escrito.clear();
      for (const t of el.children) if (t instanceof HTMLElement) { t.style.removeProperty("--pila-escala"); t.style.removeProperty("--pila-oscuro"); }
    };
    // El fundido de abajo va solo donde la maqueta no entra entera o queda a menos de JUSTO px del borde (si entra con
    // aire, el fundido le lavaría el borde de abajo). Se mide con el alto de la maqueta y el relleno de arriba, no con
    // su posición, para que centrarla cuando entra no cambie la cuenta.
    const vistas = [...el.querySelectorAll<HTMLElement>(".modulo-vista")];
    const cortes = () => {
      for (const v of vistas) {
        const m = v.firstElementChild;
        const corta = consulta.matches && m instanceof HTMLElement && m.offsetHeight + (parseFloat(getComputedStyle(v).paddingTop) || 0) > v.clientHeight - JUSTO;
        v.parentElement?.classList.toggle("modulo--corta", corta);
      }
    };
    let cuadro = 0;
    let cerca = false;
    const medir = () => {
      cuadro = 0;
      if (!consulta.matches) return limpiar();
      const tarjetas = [...el.children].filter((t): t is HTMLElement => t instanceof HTMLElement);
      const n = tarjetas.length;
      if (n < 2) return;
      const arriba = parseFloat(getComputedStyle(tarjetas[0]).top) || 0; // dónde se pega el primero (lo dice el CSS)
      const altos = tarjetas.map((t) => t.offsetHeight);
      const tops = tarjetas.map((t) => t.getBoundingClientRect().top);
      const hondo = tarjetas.map(() => 0);
      for (let j = 1; j < n; j++) {
        // el anterior ya está pegado: este empieza a taparlo cuando su borde de arriba pasa el de abajo de aquel, y lo
        // termina de tapar al pegarse ASOMA px más abajo
        const fija = arriba + (j - 1) * ASOMA;
        const tramo = Math.max(1, altos[j - 1] - ASOMA);
        const tapa = Math.min(1, Math.max(0, (fija + altos[j - 1] - tops[j]) / tramo));
        for (let i = 0; i < j; i++) hondo[i] += tapa;
      }
      tarjetas.forEach((t, i) => {
        poner(t, i, "--pila-escala", Math.max(ESCALA_MIN, 1 - hondo[i] * ESCALA).toFixed(4));
        poner(t, i, "--pila-oscuro", (1 - Math.pow(1 - OSCURO, hondo[i])).toFixed(3));
      });
    };
    const pedir = () => { if (!cuadro && (cerca || !consulta.matches)) cuadro = requestAnimationFrame(medir); };
    const io = new IntersectionObserver(([e]) => { cerca = e.isIntersecting; pedir(); }, { rootMargin: "50% 0px" });
    io.observe(el);
    const ro = new ResizeObserver(pedir);
    ro.observe(el);
    const rc = new ResizeObserver(cortes);
    for (const v of vistas) { rc.observe(v); if (v.firstElementChild) rc.observe(v.firstElementChild); }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    consulta.addEventListener("change", pedir);
    consulta.addEventListener("change", cortes);
    return () => {
      cancelAnimationFrame(cuadro);
      io.disconnect();
      ro.disconnect();
      rc.disconnect();
      removeEventListener("scroll", pedir);
      removeEventListener("resize", pedir);
      consulta.removeEventListener("change", pedir);
      consulta.removeEventListener("change", cortes);
    };
  }, []);

  return <ol ref={raiz} className="modulos" style={{ ["--n" as string]: total }}>{children}</ol>;
}
