"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ENTREGABLES } from "@/contenido/muestras";
import { TESTIMONIOS } from "@/contenido/testimonios";
import { Foto } from "./Foto";
import { Hoja } from "./Hoja";
import { medir } from "./medir";
import { Flecha } from "./piezas";

/* Lo que abren los controles contextuales. Se muestran en una capa enfocada (Experiencia → Capa) que no mueve el
   viaje: al cerrar, seguís exactamente donde estabas. Todo el contenido esencial también está en las estaciones;
   esto es para inspeccionar en detalle. Las muestras están marcadas como "Muestra" / "Ejemplo". */

export type IdPanel = "conocimiento" | "entregables" | "testimonios";
export const TITULOS: Record<IdPanel, string> = {
  conocimiento: "El conocimiento detrás de Juan IA",
  entregables: "Tu Roadmap y tus entregables",
  testimonios: "Quienes ya usan el método",
};

export function ContenidoPanel({ id, detalle }: { id: IdPanel; detalle?: string }) {
  if (id === "conocimiento") return <Conocimiento />;
  if (id === "entregables") return <Entregables inicial={detalle} />;
  return <Testimonios />;
}

/* El conocimiento detrás de Juan IA (refinamiento 02/12): tres bloques que se leen de un vistazo (rótulo, cifra grande,
   una frase). La aclaración sobre los referentes queda, chica, porque es necesaria. Cierra con el botón al formulario. */
const REFERENTES_PANEL = "So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy Miner";
function Conocimiento() {
  return (
    <div className="pn-cuerpo pn-fuentes">
      <figure className="pn-foto">
        <Foto src="/img/juan-trabajando.jpg" alt="Juan trabajando de noche frente a sus pantallas" sizes="(max-width: 700px) 90vw, 520px" width={940} height={1253} />
      </figure>
      <div className="pn-fuente">
        <p className="rotulo"><b>01</b> Experiencia propia</p>
        <p className="cifra">+<span className="mon">US$</span>3.000.000</p>
        <p>Generados con mi marca personal, que hoy factura +US$220.000 al mes.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>02</b> Conocimiento adquirido</p>
        <p className="cifra">+<span className="mon">US$</span>285.000</p>
        <p>Invertidos en formación y conocimiento especializado.</p>
        <p className="pn-aclara">Formaciones de {REFERENTES_PANEL}, compradas por ATV. Nombrarlos no implica que participen en Juan IA ni que lo respalden.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>03</b> Resultados con clientes</p>
        <p className="cifra">+<span className="mon">US$</span>20.000.000</p>
        <p>Generados para clientes en más de 225 negocios.</p>
      </div>
      <div className="pn-cierre">
        <p>Todo ese conocimiento, aplicado a tu negocio.</p>
        <button type="button" className="boton" data-accion="formulario" data-cta="panel-conocimiento">
          <span className="boton-tx">Quiero mi Roadmap</span><span className="boton-flecha"><Flecha /></span>
        </button>
      </div>
    </div>
  );
}

/* El visor de entregables: a la izquierda el índice (los 5, con su descripción) y a la derecha la hoja grande sobre la
   mesa, con "anterior / siguiente". Al cambiar, la hoja entra desde el lado hacia el que vas. En el celular, el índice
   queda como pestañas arriba y la invitación al plan al final. */
function Entregables({ inicial }: { inicial?: string }) {
  const n = ENTREGABLES.length;
  const [activo, setActivo] = useState(() => Math.max(0, ENTREGABLES.findIndex((e) => e.id === inicial)));
  const [dir, setDir] = useState(0);
  const [filtro, setFiltro] = useState(false); // en una columna, los tipos viven en un desplegable "Filtros"
  const pestanas = useRef<(HTMLButtonElement | null)[]>([]);
  const raiz = useRef<HTMLDivElement>(null);
  const elegir = (i: number, foco = false) => {
    const j = (i + n) % n;
    if (j === activo) return;
    setDir(i > activo ? 1 : -1);
    setActivo(j);
    if (foco) pestanas.current[j]?.focus();
    // la hoja nueva se lee desde arriba
    const caja = raiz.current?.closest<HTMLElement>("[data-libre]");
    if (caja && caja.scrollTop > 0) caja.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    medir("entregable_ver", { categoria: ENTREGABLES[j].id });
  };
  const teclas = (e: KeyboardEvent) => {
    const mapa: Record<string, number> = { ArrowRight: activo + 1, ArrowDown: activo + 1, ArrowLeft: activo - 1, ArrowUp: activo - 1, Home: 0, End: n - 1 };
    if (!(e.key in mapa)) return;
    e.preventDefault(); elegir(mapa[e.key], true);
  };
  const e = ENTREGABLES[activo], ant = ENTREGABLES[(activo - 1 + n) % n], sig = ENTREGABLES[(activo + 1) % n];
  return (
    <div className="ev" ref={raiz}>
      <div className="ev-filtrar">
        <p className="ev-actual"><span className="ev-n">{String(activo + 1).padStart(2, "0")}</span>{e.nombre}</p>
        <button type="button" className={`ev-filtros${filtro ? " is-on" : ""}`} onClick={() => setFiltro((f) => !f)} aria-expanded={filtro} aria-controls="ev-filtro" aria-label="Elegir el tipo de entregable" title="Elegir el tipo de entregable">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        </button>
        <div id="ev-filtro" className={`ev-filtro${filtro ? " is-abierto" : ""}`} role="group" aria-label="Tipos de entregable">
          <p className="ev-filtro-titulo">Ver entregable</p>
          {ENTREGABLES.map((x, i) => (
            <button key={x.id} id={`pf-${x.id}`} type="button" className={i === activo ? "is-on" : undefined} aria-pressed={i === activo} onClick={() => { elegir(i); setFiltro(false); }}>
              {x.nombre}
            </button>
          ))}
        </div>
      </div>
      <div className="ev-col">
        <div className="ev-indice" role="tablist" aria-label="Tipos de entregable" aria-orientation="vertical" onKeyDown={teclas}>
          {ENTREGABLES.map((x, i) => (
            <button key={x.id} ref={(b) => { pestanas.current[i] = b; }} type="button" role="tab" id={`pt-${x.id}`} className="ev-pestana" aria-selected={i === activo} aria-controls={i === activo ? `pp-${x.id}` : undefined} tabIndex={i === activo ? 0 : -1} onClick={() => elegir(i)}>
              <span className="ev-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="ev-nombre">{x.nombre}</span>
            </button>
          ))}
        </div>
        <div className="ev-pie">
          <p>Ejemplos ilustrativos. Los tuyos se arman con tu negocio.</p>
          <button type="button" className="boton" data-accion="formulario" data-cta="visor-entregables">
            <span className="boton-tx">Quiero mi Roadmap</span><span className="boton-flecha"><Flecha /></span>
          </button>
        </div>
      </div>
      <div className="ev-mesa">
        <div key={e.id} role="tabpanel" id={`pp-${e.id}`} aria-labelledby={`pt-${e.id}`} className="ev-hoja" style={{ ["--dir" as string]: dir }}>
          <p className="ev-intro">{e.descripcion}</p>
          <Hoja doc={e.doc} id={`ph-${e.id}`} />
        </div>
        <nav className="ev-pasar" aria-label="Pasar de entregable">
          <button type="button" className="ev-ir" onClick={() => elegir(activo - 1)} aria-label={`Anterior: ${ant.nombre}`}>
            <Flecha /><span>{ant.nombre}</span>
          </button>
          <p className="ev-cuenta" aria-hidden="true"><b>{String(activo + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</p>
          <button type="button" className="ev-ir ev-ir--sig" onClick={() => elegir(activo + 1)} aria-label={`Siguiente: ${sig.nombre}`}>
            <span>{sig.nombre}</span><Flecha />
          </button>
        </nav>
      </div>
    </div>
  );
}

const ORIGEN = { "consultoria-atv": "Cliente de la consultoría de ATV", "juan-ia": "Usa Juan IA" } as const;
function Testimonios() {
  return (
    <div className="pn-cuerpo">
      <ul className="pn-testimonios">
        {TESTIMONIOS.map((t) => (
          <li key={t.nombre}>
            <p className="rotulo">{ORIGEN[t.origen]}</p>
            <blockquote><p>«{t.cita}»</p></blockquote>
            <dl><div><dt>Llegó con</dt><dd>{t.problema}</dd></div><div><dt>Qué se hizo</dt><dd>{t.trabajo}</dd></div><div><dt>Resultado</dt><dd>{t.resultado}</dd></div></dl>
            <p className="pn-quien"><b>{t.nombre}</b> · {t.negocio}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
