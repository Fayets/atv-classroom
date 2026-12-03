"use client";

import { useEffect, useRef, useState } from "react";
import { Flecha } from "./piezas";

/* Adaptación del bloque .cinta > .marquesina > .pista de 01/Hero.tsx.
   Conserva las dos pistas idénticas, la inclinación, los separadores y el movimiento lineal.
   La duración se calcula por distancia para mantener 50 px/s aunque cambien fuente o ancho. */
export function CintaProceso() {
  const raiz = useRef<HTMLDivElement>(null);
  const [repeticiones, setRepeticiones] = useState(14);

  useEffect(() => {
    const el = raiz.current;
    const pista = el?.querySelector<HTMLElement>(".pista");
    const secuencia = pista?.querySelector<HTMLElement>(".cinta-secuencia");
    if (!el || !pista || !secuencia) return;
    let visible = false;
    const pausar = () => {
      el.dataset.pausada = String(!visible || document.hidden);
    };
    const medir = () => {
      const necesarias =
        Math.ceil((el.clientWidth * 1.08) / secuencia.offsetWidth) + 2;
      if (Number.isFinite(necesarias))
        setRepeticiones((n) => Math.max(n, necesarias));
      el.style.setProperty("--dur", `${pista.scrollWidth / 50}s`);
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    ro.observe(pista);
    const io = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      pausar();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", pausar);
    medir();
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", pausar);
    };
  }, []);

  return (
    <div className="cinta-contenedor" ref={raiz}>
      <div
        className="cinta"
        role="img"
        aria-label="Tu negocio · Juan IA · Roadmap"
      >
        <div className="marquesina" aria-hidden="true">
          {[0, 1].map((k) => (
            <div className="pista" key={k}>
              {Array.from({ length: repeticiones }, (_, i) => (
                <span className="cinta-secuencia" key={i}>
                  Tu negocio <i className="cinta-punto">·</i> Juan IA{" "}
                  <i className="cinta-punto">·</i> Roadmap{" "}
                  <i className="cinta-flecha">
                    <Flecha />
                  </i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
