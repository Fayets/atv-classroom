"use client";

import { useEffect, useRef, useState } from "react";
import { DIAGNOSTICO as D } from "@/contenido/entregables";

/* 04 · 01 · El diagnóstico como lo entrega Juan IA (Loom 09/12, 0:11–0:24), resumido: el titular del caso, el embudo
   de cuatro etapas con la tasa entre cada una y la nota de dónde se rompe. Cada etapa es un botón: al tocarla, la nota
   cuenta esa etapa. Arranca en la etapa rota, así se entiende sin tocar nada.
   Micro animaciones (una vez, al verse): las etapas caen de a una mientras sus números cuentan desde 0, después
   aparecen las tasas y la etapa rota titila. Sin JS o con movimiento reducido, todo quieto y con los números finales. */
const DURA = 1100;

function useCuenta(objetivo: number, activo: boolean, demora: number) {
  const [n, setN] = useState(objetivo);
  useEffect(() => {
    if (!activo) return;
    let cuadro = 0;
    const inicio = performance.now() + demora;
    const paso = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - inicio) / DURA));
      setN(Math.round(objetivo * (1 - Math.pow(1 - p, 3))));
      if (p < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [activo, objetivo, demora]);
  return n;
}

function Numero({ n, activo, i }: { n: number; activo: boolean; i: number }) {
  const v = useCuenta(n, activo, 100 + i * 130);
  return <b className="num"><span className="oculto">{n}</span><span aria-hidden="true">{v}</span></b>;
}

export function Diagnostico() {
  const [activa, setActiva] = useState(D.rota);
  const [cuenta, setCuenta] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const etapa = D.etapas.find((e) => e.id === activa) ?? D.etapas[0];
  const rota = D.etapas.findIndex((e) => e.id === D.rota);

  // los números cuentan una sola vez, cuando el embudo se ve casi entero (con movimiento reducido no)
  useEffect(() => {
    const el = raiz.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCuenta(true); io.disconnect(); } }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="dx" data-anima ref={raiz}>
      <p className="dx-caso">{D.caso}</p>
      <p className="dx-titulo">{D.titulo} <span>{D.foco}</span></p>

      <ol className="dx-embudo" aria-label="Embudo del caso: tocá una etapa para ver qué le pasa">
        {D.etapas.map((e, i) => (
          <li key={e.id} style={{ ["--i" as string]: i }}>
            <button
              type="button"
              className={`dx-etapa${i === rota ? " dx-etapa--rota" : ""}`}
              aria-pressed={activa === e.id}
              onClick={() => setActiva(e.id)}
            >
              <span className="dx-etapa-n">{e.nombre}</span>
              <Numero n={e.n} activo={cuenta} i={i} />
            </button>
            {i < D.tasas.length ? (
              <p className={`dx-tasa dx-tasa--${D.tasas[i].estado}`}>
                <span className="dx-tasa-n">{D.tasas[i].nombre}</span>
                <b className="num">{D.tasas[i].valor}</b>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <p className={`dx-nota${activa === D.rota ? " dx-nota--rota" : ""}`} aria-live="polite">
        <i aria-hidden="true" />
        <span key={activa}>{etapa.nota}</span>
      </p>
    </div>
  );
}
