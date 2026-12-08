import type { CSSProperties } from "react";
import { PANTALLA_ROADMAP as R } from "@/contenido/copy";
import { Circuito } from "./Circuito";

/* 02 · Cómo funciona. Arriba, el circuito: tu negocio → Juan IA (alimentado por lo que compré, hice y di) → Roadmap +
   entregables (Circuito.tsx). Abajo, el Roadmap como un camino simple: 5 hitos, cuáles están hechos, cuál está en
   curso y la meta al final (pedido del dueño, 08/12: la pantalla de la app que había acá hacía ruido y no se entendía).
   En PC el camino es horizontal; en el celular, vertical. Al verse, la línea se llena hasta el hito en curso. */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const ESTADO = { ok: "Hecho", ahora: "En curso", luego: "Después" } as const;

const Tilde = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>;
const Bandera = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4h11l-2.5 4L17 12H6" /></svg>;

export function Demo() {
  const iActual = R.hitos.findIndex((h) => h.estado === "ahora");
  return (
    <section className="demo" aria-labelledby="demo-titulo">
      <div className="env">
        <h2 id="demo-titulo" className="oculto">Cómo funciona Juan IA</h2>
        <Circuito />

        <div className="camino revelar" data-anima style={v({ "--d": "0.1s", "--hasta": iActual, "--n": R.hitos.length })}>
          <p className="camino-rotulo">{R.rotulo}</p>
          <ol className="camino-pasos">
            {R.hitos.map((h, i) => (
              <li key={h.titulo} className={`camino-paso ${h.estado}`} aria-current={i === iActual ? "step" : undefined} style={v({ "--i": i })}>
                <span className="camino-punto">{h.estado === "ok" ? <Tilde /> : i + 1}</span>
                <span className="camino-tx"><b>{h.titulo}</b><small>{ESTADO[h.estado]}</small></span>
              </li>
            ))}
            <li className="camino-paso camino-meta" style={v({ "--i": R.hitos.length })}>
              <span className="camino-punto"><Bandera /></span>
              <span className="camino-tx"><b>{R.meta}</b><span className="camino-detalle">{R.metaDetalle}</span><small>Tu meta</small></span>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
