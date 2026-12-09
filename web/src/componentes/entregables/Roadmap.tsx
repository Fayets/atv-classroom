"use client";

import { useState } from "react";
import { PLAN, type Semana } from "@/contenido/entregables";
import { Tilde } from "../piezas";

/* 04 · 02 · El Roadmap como calendario (Loom 09/12, 0:24–0:48), resumido.
   - PC (más de 860 px): lo primero (bloque rojo), dos pestañas de semana, una tarjeta por día con sus tareas, "Durante
     la semana" y cómo sabés que funcionó. No se inventan días: la semana 2 del caso tiene solo el lunes.
   - Tablet chica y celular (≤ 860 px): sin detalles (pedido del dueño, 09/12: "que se sepa qué se va a entregar pero
     sin detalles"). Lo primero y una lista corta: un renglón por día de la semana 1 y uno para la semana 2. Las dos
     versiones están en el HTML y el CSS muestra una sola.
   Micro animación: al verse, las casillas se tildan de a una, de lunes a viernes (en PC también al cambiar de semana).
   Sin JS o con movimiento reducido se ven ya tildadas y quietas. */
export function Roadmap() {
  const [semana, setSemana] = useState(0);
  const s = PLAN.semanas[semana];
  const tarjetas = s.dias.length + (s.durante ? 1 : 0);
  // orden de cada tarea en la semana, para que se tilden de a una (ver entregables.css)
  const orden = s.dias.flatMap((d) => d.tareas);
  const [primera, segunda]: Semana[] = PLAN.semanas;

  return (
    <div className="rm" data-anima>
      <p className="rm-titulo">{PLAN.titulo}</p>

      <div className="rm-primero">
        <p className="rm-primero-r">{PLAN.primero.rotulo}</p>
        <p className="rm-primero-t">{PLAN.primero.titulo}</p>
      </div>

      {/* celular: un renglón por día, sin detalles */}
      <ol className="rm-lista" aria-label="Los 14 días, resumidos">
        {primera.dias.map((d, i) => (
          <li key={d.n} className="rm-fila" style={{ ["--i" as string]: i }}>
            <i className="rm-casilla" style={{ ["--k" as string]: i }} aria-hidden="true"><Tilde /></i>
            <span className="rm-fila-d num">{d.d} {d.n}</span>
            <span className="rm-fila-t">{d.corta}</span>
          </li>
        ))}
        <li className="rm-fila rm-fila--luego" style={{ ["--i" as string]: primera.dias.length }}>
          <i className="rm-casilla rm-casilla--vacia" aria-hidden="true" />
          <span className="rm-fila-d num">Sem. {segunda.n}</span>
          <span className="rm-fila-t">{segunda.corto}</span>
        </li>
      </ol>

      {/* PC: las dos semanas, día por día */}
      <div className="rm-semanas" role="tablist" aria-label="Semanas del Roadmap">
        {PLAN.semanas.map((x, i) => (
          <button key={x.n} type="button" role="tab" id={`rm-tab-${i}`} aria-controls="rm-panel" aria-selected={semana === i} className="rm-semana" onClick={() => setSemana(i)}>
            <span className="rm-semana-n">Semana {x.n}</span>
            <span className="rm-semana-f">{x.foco}</span>
          </button>
        ))}
      </div>

      <div className="rm-panel" id="rm-panel" role="tabpanel" aria-labelledby={`rm-tab-${semana}`}>
        <ol key={semana} className={`rm-dias rm-dias--${tarjetas}`}>
          {s.dias.map((d, i) => (
            <li key={d.n} className="rm-dia" style={{ ["--i" as string]: i }}>
              <p className="rm-dia-cab"><b>{d.d}</b><span className="num">Día {d.n}</span></p>
              <ul>{d.tareas.map((t) => (
                <li key={t}><i className="rm-casilla" style={{ ["--k" as string]: orden.indexOf(t) }} aria-hidden="true"><Tilde /></i>{t}</li>
              ))}</ul>
            </li>
          ))}
          {s.durante ? (
            <li className="rm-dia rm-durante" style={{ ["--i" as string]: s.dias.length }}>
              <p className="rm-dia-cab"><b>Durante la semana</b></p>
              <ul>{s.durante.map((t) => <li key={t}><i aria-hidden="true" />{t}</li>)}</ul>
            </li>
          ) : null}
        </ol>
      </div>

      <p className="rm-funciono"><span>{PLAN.funciono.rotulo}</span>{PLAN.funciono.texto}</p>
    </div>
  );
}
