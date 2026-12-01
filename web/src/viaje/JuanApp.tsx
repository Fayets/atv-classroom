import { MarcaJ } from "./piezas";

/* Escena 06 · Juan IA como es de verdad, adentro de Leverage (referencia: ATV-LEVERAGE/ui, vista "Juan IA" y las
   capturas reales de escritorio y celular). Dos composiciones distintas, no una achicada:
   - Escritorio: la app con su barra lateral (Tu equipo / Ventas / Herramientas › Juan IA), la ruta arriba, el sello
     "Juan IA · Asesor del método ATV", la charla y la caja para escribir con la pestaña roja.
   - Celular: la versión móvil oscura (menú, logo de Leverage, bandeja, avatar) con la misma charla.
   La charla se reproduce cuando la persona llega a la escena (CSS, ~3 s, sin tipeo largo): mensaje → "Juan está
   pensando" → respuesta → diagnóstico, estrategia y entregables. Es un EJEMPLO escrito de antemano y lo dice. */

const LogoLeverage = () => (
  <svg className="lv-iso" viewBox="0 0 832 1088" aria-hidden="true"><path fill="currentColor" d="M324 0L745 0L272 427L272 897L64 1088L0 1088L0 296Z" /><path fill="currentColor" d="M805 0L832 0L832 854L569 1088L135 1088L545 726L545 238Z" /></svg>
);

const MENSAJE = "Tengo conversaciones con potenciales clientes, pero cuando les presento mi oferta me dicen que lo van a pensar.";
const RESPUESTA = "Antes de generar más demanda, trabajemos en cómo estás convirtiendo las conversaciones que ya tenés.";
const ENTREGABLES = ["Script de calificación comercial", "Respuestas a las principales objeciones", "Secuencia de seguimiento", "Plan para mejorar tu proceso de ventas"];
const ESTADOS = ["Diagnóstico realizado.", "Estrategia desarrollada.", "Entregables listos."];

function Charla() {
  return (
    <div className="lv-charla">
      <p className="jyo paso" style={{ ["--t" as string]: "0.25s" }}><span className="vh">Vos: </span>«{MENSAJE}»</p>
      <p className="jpensando paso paso--fugaz" style={{ ["--t" as string]: "0.8s" }} aria-hidden="true">Juan está pensando…</p>
      <div className="jel paso" style={{ ["--t" as string]: "1.7s" }}>
        <p><span className="vh">Juan IA: </span>«{RESPUESTA}»</p>
        <ul className="estados">
          {ESTADOS.map((e, i) => <li key={e} className="paso" style={{ ["--t" as string]: `${2.1 + i * 0.3}s` }}>{e}</li>)}
        </ul>
        <p className="jel-rot paso" style={{ ["--t" as string]: "3s" }}>Tus entregables</p>
        <ul className="archivos-mini">
          {ENTREGABLES.map((e, i) => <li key={e} className="paso" style={{ ["--t" as string]: `${3.1 + i * 0.12}s` }}>{e}</li>)}
        </ul>
      </div>
    </div>
  );
}

const Caja = ({ corta = false }: { corta?: boolean }) => (
  <div className="jx-caja" aria-hidden="true">
    <span>{corta ? "Escribile a Juan IA…" : "Escribile a Juan IA: qué está trabado o qué querés decidir…"}</span>
    <span className="jx-pie"><i className="jx-mas" />{!corta && <i className="jx-chip">Mirada: Para vos</i>}<i className="jx-enviar" /></span>
  </div>
);

export function JuanApp() {
  return (
    <figure className="lv-marco" data-libre="">
      <figcaption className="vh">Ejemplo de una conversación con Juan IA dentro de Leverage (escrita de antemano, no es una respuesta en vivo).</figcaption>

      {/* Escritorio */}
      <div className="lv lv--pc">
        <aside className="lv-lado" aria-hidden="true">
          <p className="lv-logo"><LogoLeverage /><span><b>Leverage</b><small>Tu negocio</small></span></p>
          <p className="lv-grupo">Tu equipo</p>
          <ul><li>Tablero</li><li>Bandeja <i>3</i></li><li>Equipo</li><li>Roadmap</li></ul>
          <p className="lv-grupo">Ventas</p>
          <ul><li>Ventas</li><li>Contenido</li></ul>
          <p className="lv-grupo">Herramientas</p>
          <ul><li className="activo">Juan IA</li><li>Classroom</li><li>Biblioteca</li></ul>
        </aside>
        <div className="lv-main">
          <div className="lv-top" aria-hidden="true"><span>Herramientas <i>›</i> <b>Juan IA</b></span><span className="lv-ejemplo">Ejemplo</span></div>
          <p className="jx-sello" aria-hidden="true"><MarcaJ /> Juan IA · Asesor del método ATV</p>
          <Charla />
          <Caja />
        </div>
      </div>

      {/* Celular */}
      <div className="lv lv--movil">
        <div className="lvm-top" aria-hidden="true">
          <i className="lvm-menu"><b /><b /><b /></i>
          <span className="lvm-logo"><LogoLeverage /> Leverage</span>
          <span className="lvm-der"><i className="lvm-bandeja">3</i><i className="lvm-avatar">TU</i></span>
        </div>
        <p className="jx-sello" aria-hidden="true"><MarcaJ clara /> Juan IA <span className="lv-ejemplo">Ejemplo</span></p>
        <Charla />
        <Caja corta />
      </div>
    </figure>
  );
}
