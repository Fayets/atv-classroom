"use client";

import { TESTIMONIOS } from "@/contenido/testimonios";
import { Foto } from "./Foto";
import { Flecha } from "./piezas";

/* Lo que abren los controles contextuales. Se muestran en una capa enfocada (Experiencia → Capa) que no mueve el
   viaje: al cerrar, seguís exactamente donde estabas. Todo el contenido esencial también está en las estaciones;
   esto es para inspeccionar en detalle. Las muestras están marcadas como "Muestra" / "Ejemplo". */

export type IdPanel = "conocimiento" | "testimonios";
export const TITULOS: Record<IdPanel, string> = {
  conocimiento: "El conocimiento detrás de Juan IA",
  testimonios: "Quienes ya usan el método",
};

export function ContenidoPanel({ id }: { id: IdPanel }) {
  if (id === "conocimiento") return <Conocimiento />;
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
        <p className="cifra">+3M{" "}<span className="mon mon--usd">USD</span></p>
        <p>Generados con mi marca personal, que hoy factura +220k USD al mes.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>02</b> Conocimiento adquirido</p>
        <p className="cifra">+285k{" "}<span className="mon mon--usd">USD</span></p>
        <p>Invertidos en formación y conocimiento especializado.</p>
        <p className="pn-aclara">Formaciones de {REFERENTES_PANEL}, compradas por ATV. Nombrarlos no implica que participen en Juan IA ni que lo respalden.</p>
      </div>
      <div className="pn-fuente">
        <p className="rotulo"><b>03</b> Resultados con clientes</p>
        <p className="cifra">+20M{" "}<span className="mon mon--usd">USD</span></p>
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
