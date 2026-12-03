"use client";

import { useEffect, useRef } from "react";
import { Flecha } from "./piezas";

// Tres secuencias por vuelta. La segunda pista permite cerrar el bucle sin saltos.
export function CintaProceso() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current;
    const pista = el?.querySelector<HTMLElement>(".cinta-pista");
    if (!el || !pista) return;
    let visible = false;
    const pausar = () => {
      el.dataset.pausada = String(!visible || document.hidden);
    };
    const medir = () =>
      el.style.setProperty("--dur", `${pista.offsetWidth / 42}s`);
    const ro = new ResizeObserver(medir);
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
        aria-label="Tu negocio → Juan IA → Roadmap"
      >
        <div className="marquesina" aria-hidden="true">
          {[0, 1].map((pista) => (
            <div className="cinta-pista" key={pista}>
              {[0, 1, 2].map((n) => (
                <div className="cinta-secuencia" key={n}>
                  <span>Tu negocio</span>
                  <i className="cinta-flecha">
                    <Flecha />
                  </i>
                  <span>Juan IA</span>
                  <i className="cinta-flecha">
                    <Flecha />
                  </i>
                  <span>Roadmap</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
