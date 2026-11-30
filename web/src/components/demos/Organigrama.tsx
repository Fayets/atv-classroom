"use client";

import { useState } from "react";

const PUESTOS = ["Diseñador", "Community manager", "Copywriter de emails", "Productor de podcast", "Asistente de lanzamientos", "Investigador de mercado", "Editor para el cliente B", "Analista de retención"];

const AREAS = [
  { n: "Marketing", c: "10 agentes", p: [["Director de Marketing", 1], ["Director Creativo", 1], ["Head of Content"], ["Editor", 0, "×3"], ["Trafficker"], ["Analista"], ["Estratega"], ["Guionista"]] },
  { n: "Ventas", c: "3 agentes", p: [["Director de Ventas", 1], ["Closer"], ["Setter"]] },
  { n: "Clientes", c: "1 agente", p: [["CSM"]] },
  { n: "Sistemas", c: "3 agentes", p: [["Director de Sistemas", 1], ["Q/A Tester"], ["Programador"]] },
] as const;

/* El organigrama con el que arrancás. "Crear un puesto" suma puestos a medida (como en la landing anterior). */
export function Organigrama() {
  const [nuevos, setNuevos] = useState<string[]>([]);
  const crear = () => setNuevos((l) => (l.length >= PUESTOS.length ? l : [...l, PUESTOS[l.length]]));
  return (
    <div className="org" data-r="sube">
      <div className="org-arriba">
        <span className="nodo vos">Vos<small>la última palabra</small></span>
        <span className="org-hilo" aria-hidden="true" />
        <span className="nodo">Asistente<small>reparte el trabajo</small></span>
        <span className="org-hilo" aria-hidden="true" />
        <span className="nodo juan">Juan IA<small>el método de ATV</small></span>
      </div>
      <div className="org-areas">
        {AREAS.map((a) => (
          <div className="area" key={a.n}>
            <div className="area-cab"><b>{a.n}</b><span>{a.c}</span></div>
            <ul>
              {a.p.map((p) => (
                <li key={p[0]} className={p[1] ? "dir" : ""}>{p[0]}{p[2] ? <i> {p[2]}</i> : null}</li>
              ))}
            </ul>
          </div>
        ))}
        <div className="area nueva">
          <div className="area-cab"><b>Tus puestos</b><span>{nuevos.length ? `${nuevos.length} creados` : "a medida"}</span></div>
          <ul aria-live="polite">
            {nuevos.map((p) => <li key={p} className="recien">{p}</li>)}
          </ul>
          <button type="button" onClick={crear} disabled={nuevos.length >= PUESTOS.length}>+ Crear un puesto</button>
        </div>
      </div>
      <p className="org-pie"><span className="rotulo">El equipo con el que arrancás · probá crear un puesto</span><span className="mano">y si mañana necesitás otro, lo creás.</span></p>
    </div>
  );
}
