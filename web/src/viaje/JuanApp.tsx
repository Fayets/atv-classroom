import { MarcaJ } from "./piezas";

/* Escena 06 · Juan IA como se ve HOY adentro de Leverage (referencia: ATV-LEVERAGE/ui, vista "Juan IA", rediseño del
   01/12: ds-juan.css → "Juan IA v3" y "Juan trabajando v2"). Dos composiciones distintas, no una achicada:
   - Escritorio: la barra lateral con los íconos en azulejo rojo, la ruta arriba, y la charla: barra de vidrio flotante,
     tu mensaje en burbuja de tinta, la tarjeta "Juan IA · trabajando" (escena por etapa, brillo en el texto, el tiempo y
     los pasos tildados) y la respuesta en tarjeta con su firma, la lista numerada y "Copiar"; abajo, la caja de vidrio.
   - Celular: la versión móvil oscura con la misma charla.
   La charla se reproduce cuando la persona llega a la escena (CSS, ~3,5 s): mensaje → Juan trabajando → respuesta →
   entregables. Es un EJEMPLO escrito de antemano y lo dice. Clases propias (lvj-*): la demo "Probá cómo funciona" usa
   las viejas (.jyo, .jel…) y no se toca. */

const LogoLeverage = () => (
  <svg className="lv-iso" viewBox="0 0 832 1088" aria-hidden="true"><path fill="currentColor" d="M324 0L745 0L272 427L272 897L64 1088L0 1088L0 296Z" /><path fill="currentColor" d="M805 0L832 0L832 854L569 1088L135 1088L545 726L545 238Z" /></svg>
);

// los íconos de la barra lateral (Lucide, ISC), como en la app
const IC: Record<string, React.ReactNode> = {
  tablero: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
  bandeja: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>,
  equipo: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  roadmap: <><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></>,
  ventas: <><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>,
  contenido: <><path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11" /><rect x="2" y="6" width="14" height="12" rx="2" /></>,
  juan: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
  classroom: <><path d="M22 10 12 5 2 10l10 5 10-5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>,
  biblioteca: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>,
};
const Item = ({ ic, texto, n, activo = false }: { ic: string; texto: string; n?: number; activo?: boolean }) => (
  <li className={activo ? "activo" : undefined}>
    <span className="lvj-azulejo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{IC[ic]}</svg></span>
    <span className="lvj-item">{texto}</span>
    {n ? <i>{n}</i> : null}
  </li>
);

const MENSAJE = "Tengo conversaciones con potenciales clientes, pero cuando les presento mi oferta me dicen que lo van a pensar.";
const ESTADOS = ["Diagnóstico realizado", "Estrategia desarrollada", "Entregables listos"];
const ENTREGABLES = ["Script de calificación comercial", "Respuestas a las principales objeciones", "Secuencia de seguimiento", "Plan para mejorar tu proceso de ventas"];

const Tilde = () => <svg className="lvj-tilde" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;

function Charla() {
  return (
    <div className="lvj-hilo">
      <p className="lvj-yo paso" style={{ ["--t" as string]: "0.25s" }}><span className="vh">Vos: </span>{MENSAJE}</p>

      {/* Juan trabajando: la tarjeta de vidrio con la escena de la etapa (lee el SOP), el brillo y los pasos tildados */}
      <div className="lvj-proc lvj-fugaz" style={{ ["--t" as string]: "0.85s" }} aria-hidden="true">
        <p className="lvj-proc__cab"><MarcaJ /><b>Juan IA</b><span className="lvj-hace">Leyendo</span><span className="lvj-reloj">3 s</span></p>
        <div className="lvj-proc__cuerpo">
          <span className="lvj-escena"><span className="lvj-hoja"><i /><i /><i /><i /></span><i className="lvj-scan" /></span>
          <span className="lvj-proc__txt"><span className="lvj-brilla">Revisando los números de tu negocio…</span><span className="lvj-hecho"><Tilde />Leyendo el SOP que corresponde</span></span>
        </div>
      </div>

      {/* La respuesta: una tarjeta con la firma de Juan, lo que consultó, el texto y "Copiar" */}
      <article className="lvj-resp lvj-crece" style={{ ["--t" as string]: "2.2s" }}>
        <p className="lvj-resp__cab"><MarcaJ /><b>Juan IA</b><span className="lvj-acc">3 acciones</span></p>
        <p className="lvj-txt"><span className="vh">Juan IA: </span>Antes de generar más demanda, trabajemos en <b>cómo convertís las conversaciones</b> que ya tenés.</p>
        <ol className="lvj-pasos">
          {ESTADOS.map((e, i) => <li key={e} className="paso" style={{ ["--t" as string]: `${2.55 + i * 0.22}s` }}>{e}</li>)}
        </ol>
        <p className="lvj-rot paso" style={{ ["--t" as string]: "3.2s" }}>Tus entregables</p>
        <ul className="lvj-archivos">
          {ENTREGABLES.map((e, i) => <li key={e} className="paso" style={{ ["--t" as string]: `${3.3 + i * 0.12}s` }}>{e}</li>)}
        </ul>
        <p className="lvj-pie paso" style={{ ["--t" as string]: "3.8s" }} aria-hidden="true"><i className="lvj-copiar" />Copiar</p>
      </article>
    </div>
  );
}

const Caja = ({ corta = false }: { corta?: boolean }) => (
  <div className="lvj-caja" aria-hidden="true">
    <span>Seguí la charla…</span>
    <span className="lvj-caja__pie"><i className="lvj-mas" />{!corta && <i className="lvj-chip">General</i>}<svg className="lvj-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4" /></svg><i className="lvj-enviar" /></span>
  </div>
);

const Barra = () => (
  <div className="lvj-barra" aria-hidden="true">
    <span className="lvj-volver">‹ <span>Inicio</span></span>
    <span className="lvj-barra__t"><b>Tengo conversaciones con potenciales clientes…</b><small>General · 2 mensajes</small></span>
    <i className="lvj-hist" />
  </div>
);

export function JuanApp() {
  return (
    <figure className="lv-marco lvj" data-libre="">
      <figcaption className="vh">Ejemplo de una conversación con Juan IA dentro de Leverage (escrita de antemano, no es una respuesta en vivo).</figcaption>

      {/* Escritorio */}
      <div className="lv lv--pc">
        <aside className="lv-lado" aria-hidden="true">
          <p className="lv-logo"><LogoLeverage /><span><b>Leverage</b><small>Tu negocio</small></span></p>
          <p className="lv-grupo">Tu equipo</p>
          <ul><Item ic="tablero" texto="Tablero" /><Item ic="bandeja" texto="Bandeja" n={3} /><Item ic="equipo" texto="Equipo" /><Item ic="roadmap" texto="Roadmap" /></ul>
          <p className="lv-grupo">Ventas</p>
          <ul><Item ic="ventas" texto="Ventas" /><Item ic="contenido" texto="Contenido" /></ul>
          <p className="lv-grupo">Herramientas</p>
          <ul><Item ic="juan" texto="Juan IA" activo /><Item ic="classroom" texto="Classroom" /><Item ic="biblioteca" texto="Biblioteca" /></ul>
        </aside>
        <div className="lv-main lvj-main">
          <div className="lv-top" aria-hidden="true"><span>Herramientas <i>›</i> <b>Juan IA</b></span><span className="lv-ejemplo">Ejemplo</span></div>
          <div className="lvj-charla">
            <Barra />
            <Charla />
            <Caja />
          </div>
        </div>
      </div>

      {/* Celular */}
      <div className="lv lv--movil">
        <div className="lvm-top" aria-hidden="true">
          <i className="lvm-menu"><b /><b /><b /></i>
          <span className="lvm-logo"><LogoLeverage /> Leverage</span>
          <span className="lvm-der"><span className="lv-ejemplo">Ejemplo</span><i className="lvm-avatar">TU</i></span>
        </div>
        <div className="lvj-charla">
          <Barra />
          <Charla />
          <Caja corta />
        </div>
      </div>
    </figure>
  );
}
