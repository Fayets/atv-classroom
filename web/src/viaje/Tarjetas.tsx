import { ENTREGABLES } from "@/contenido/muestras";
import { Flecha } from "./piezas";

/* Escena 05 · el carrusel de entregables. Cada tarjeta muestra el entregable con su propia forma (no un ícono y un
   nombre): historias y gancho de Reel, una conversación de setting, ángulos y guion de anuncio, la oferta antes y
   después, y el diagnóstico de números con el plan. Todo sale de las muestras (contenido/muestras.ts): son ejemplos
   escritos para la página y lo dicen ("Muestra"). El riel se mueve con el viaje (la Experiencia lo traslada). */

const E = Object.fromEntries(ENTREGABLES.map((e) => [e.id, e]));

function VistaContenido() {
  const d = E.contenido.doc;
  return (
    <div className="vista vista--contenido">
      <div className="tel-mini" aria-hidden="true">
        <ol className="historias-mini">
          {d.historias!.map((h, i) => (
            <li key={h.tipo} style={{ ["--i" as string]: i }}><span>{h.tipo}</span><b>{h.texto}</b></li>
          ))}
        </ol>
      </div>
      <div className="vista-doc">
        <p className="vista-rot">Reel · Gancho 0–3 s</p>
        <p className="vista-cita">{d.secciones[0].lineas[0]}</p>
        <p className="vista-rot">Cierre</p>
        <p className="vista-tx">{d.secciones[2].lineas[0]}</p>
      </div>
    </div>
  );
}

function VistaVentas() {
  const d = E.ventas.doc;
  return (
    <div className="vista vista--ventas">
      <p className="vista-rot">Script de setting · Primer contacto</p>
      <ul className="chat-mini">
        <li className="de-vos">{d.secciones[0].lineas[0]}</li>
        <li className="de-el escribiendo" aria-hidden="true"><i /><i /><i /></li>
        <li className="de-vos">{d.secciones[1].lineas[0]}</li>
      </ul>
      <p className="vista-rot">Objeción · «Lo voy a pensar»</p>
      <p className="vista-tx">{d.secciones[2].lineas[0]}</p>
    </div>
  );
}

function VistaPublicidad() {
  const d = E.publicidad.doc;
  return (
    <div className="vista vista--publicidad">
      <ol className="angulos">
        {d.secciones.slice(0, 3).map((s, i) => (
          <li key={s.rotulo}><span>Ángulo {i + 1}</span><b>{s.rotulo.split("· ")[1]}</b><i>{s.lineas[0]}</i></li>
        ))}
      </ol>
      <p className="vista-rot">Guion · 20 s</p>
      <ol className="linea-tiempo">
        {d.secciones[3].lineas.map((l) => { const [t, tx] = l.split(" · "); return <li key={l}><b>{t}</b>{tx}</li>; })}
      </ol>
    </div>
  );
}

function VistaOferta() {
  const d = E.oferta.doc;
  return (
    <div className="vista vista--oferta">
      <div className="antes">
        <p className="vista-rot">Lo que hoy se entiende</p>
        <p className="vista-tx">{d.secciones[0].lineas[0]}</p>
      </div>
      <span className="flecha-oferta" aria-hidden="true"><Flecha abajo /></span>
      <div className="despues">
        <p className="vista-rot">Propuesta</p>
        <ol>{d.secciones[1].lineas.map((l) => <li key={l}>{l}</li>)}</ol>
      </div>
    </div>
  );
}

function VistaCrecimiento() {
  const d = E.crecimiento.doc;
  const max = Number(d.metricas![0][1]);
  return (
    <div className="vista vista--crecimiento">
      <ol className="embudo-mini" aria-label="Embudo del último mes (muestra)">
        {d.metricas!.map(([n, v, alerta]) => (
          <li key={n} className={alerta ? "alerta" : undefined} style={{ ["--v" as string]: Number(v) / max }}><span>{n}</span><b>{v}</b><i aria-hidden="true" /></li>
        ))}
      </ol>
      <p className="vista-rot">Cuello de botella</p>
      <p className="vista-tx">El problema no es la demanda: es lo que pasa entre agendar y cerrar.</p>
      <ol className="semanas">{d.secciones[1].lineas.map((l) => { const [s, tx] = l.split(" · "); return <li key={l}><b>{s}</b>{tx}</li>; })}</ol>
    </div>
  );
}

const VISTAS: Record<string, () => React.ReactNode> = {
  contenido: VistaContenido, ventas: VistaVentas, publicidad: VistaPublicidad, oferta: VistaOferta, crecimiento: VistaCrecimiento,
};

export function Carrusel() {
  return (
    <div className="carrusel" data-carrusel="" role="group" aria-roledescription="carrusel" aria-label="Tus entregables">
      <div className="carrusel-pista" data-pista="">
        {ENTREGABLES.map((e, i) => {
          const Vista = VISTAS[e.id];
          return (
            <article key={e.id} className="tarjeta" data-tarjeta="" aria-roledescription="entregable" aria-label={`${i + 1} de ${ENTREGABLES.length}: ${e.nombre}`} style={{ ["--i" as string]: i }}>
              <div className="tarjeta-vista">
                <Vista />
              </div>
              <div className="tarjeta-info">
                <p className="tarjeta-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</p>
                <div>
                  <h3 className="tarjeta-nombre">{e.nombre}<span className="tarjeta-muestra"><span className="vh">, </span>Muestra</span></h3>
                  <p className="tarjeta-desc">{e.descripcion}</p>
                </div>
                <button type="button" className="tarjeta-ver" data-accion={`panel:entregables:${e.id}`} data-cta={`tarjeta-${e.id}`}>
                  Ver completo <Flecha />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="carrusel-control">
        <button type="button" className="carrusel-flecha" data-accion="carrusel:-1" aria-label="Entregable anterior"><Flecha /></button>
        <p className="carrusel-cuenta" aria-hidden="true"><b data-contador="">01</b> / {String(ENTREGABLES.length).padStart(2, "0")}</p>
        <span className="carrusel-barra" data-barra="" aria-hidden="true"><i /></span>
        <button type="button" className="carrusel-flecha" data-accion="carrusel:1" aria-label="Entregable siguiente"><Flecha /></button>
      </div>
    </div>
  );
}
