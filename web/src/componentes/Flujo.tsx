"use client";

import { useEffect, useRef } from "react";
import { FLUJO } from "@/contenido/copy";

/* "Tu negocio → Juan IA → Roadmap + entregables" con UNA sola luz que lo recorre de punta a punta (pedido del dueño,
   07/12, en la línea de LANDING-02): arranca en "Tu negocio", corre por la primera flecha, al cruzar "Juan IA" la
   palabra se enciende, sigue por la segunda flecha y "Roadmap + entregables" se enciende en rojo. Cada palabra queda
   encendida un momento después de que la luz pasa. Velocidad constante (la misma en celular y en PC) y una pausa al
   final antes de volver a empezar.
   La luz se mide sobre las posiciones reales de cada paso, así que sirve en cualquier ancho. Solo corre cuando se ve y
   con la pestaña visible. Sin JS o con movimiento reducido no hay luz: "Juan IA" y el final quedan encendidos. */
const VELOCIDAD = 170; // px por segundo
const PAUSA = 1.1; // segundos sin luz al terminar
const APAGA = 70; // px que tarda una palabra en apagarse después de que la luz la deja

export function Flujo() {
  const raiz = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const pasos = [...el.querySelectorAll<HTMLElement>(".flujo-paso")];
    let tramos: { a: number; b: number }[] = [];
    let visible = false;
    let cuadro = 0;
    let inicio = 0;

    const medir = () => {
      const b = el.getBoundingClientRect();
      tramos = pasos.map((p) => { const r = p.getBoundingClientRect(); return { a: r.left - b.left, b: r.right - b.left }; });
    };
    const apagar = () => {
      el.classList.remove("flujo--luz");
      pasos.forEach((p) => p.style.removeProperty("--b"));
    };
    const pintar = (t: number) => {
      cuadro = 0;
      if (!visible || document.hidden || quieto.matches || !tramos.length) return;
      if (!inicio) inicio = t;
      const x0 = tramos[0].a;
      const largo = tramos[tramos.length - 1].b - x0;
      const vuelta = largo / VELOCIDAD + PAUSA;
      const s = ((t - inicio) / 1000) % vuelta;
      const x = x0 + s * VELOCIDAD;
      const enCamino = x <= x0 + largo;
      // cada paso: encendido mientras la luz lo cruza; después se apaga de a poco (en la pausa se apaga todo)
      let sobrePalabra = false;
      tramos.forEach((tr, i) => {
        let b = 0;
        if (enCamino && x >= tr.a - 6 && x <= tr.b + 6) { b = 1; sobrePalabra = true; }
        else if (x > tr.b) b = Math.max(0, 1 - (x - tr.b) / (enCamino ? APAGA : APAGA * 0.6));
        pasos[i].style.setProperty("--b", b.toFixed(3));
      });
      el.style.setProperty("--x", `${x.toFixed(1)}px`);
      el.style.setProperty("--luz", enCamino && !sobrePalabra ? "1" : "0");
      cuadro = requestAnimationFrame(pintar);
    };
    const seguir = () => {
      if (quieto.matches) { cancelAnimationFrame(cuadro); cuadro = 0; apagar(); return; }
      el.classList.add("flujo--luz");
      if (!cuadro && visible && !document.hidden) cuadro = requestAnimationFrame(pintar);
    };

    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); });
    io.observe(el);
    document.addEventListener("visibilitychange", seguir);
    quieto.addEventListener("change", seguir);
    return () => {
      cancelAnimationFrame(cuadro);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", seguir);
      quieto.removeEventListener("change", seguir);
    };
  }, []);

  return (
    <ol ref={raiz} className="flujo revelar" aria-label="Cómo funciona">
      {FLUJO.map((f, i) => (
        <li key={f} className={i === 1 ? "flujo-juan" : i === FLUJO.length - 1 ? "flujo-fin" : undefined}>
          {i > 0 ? <span className="flujo-flecha" aria-hidden="true" /> : null}
          <span className="flujo-paso"><span className="flujo-n" aria-hidden="true">{i + 1}</span>{f}</span>
        </li>
      ))}
    </ol>
  );
}
