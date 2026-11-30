import { Capitulo, FxRotulo } from "@/components/ui/Capitulo";
import { Mano, Ventana } from "@/components/ui/piezas";
import { Entra } from "@/components/movimiento/Entra";
import { Toasts } from "@/components/demos/Toasts";
import { Bandeja } from "@/components/demos/Bandeja";
import { Puntaje } from "@/components/demos/Puntaje";
import { Automatizacion } from "@/components/demos/Automatizacion";
import { Foto } from "@/components/ui/Foto";

const CONV = [
  { n: 34, suf: " %", t: "de los chats se vuelven conversación", p: 0.34, s: "277 de 826" },
  { n: 15, suf: " %", t: "de las conversaciones llegan al pitch", p: 0.15, s: "42 de 277" },
  { n: 52, suf: " %", t: "de los pitches reciben el link de agenda", p: 0.52, s: "22 de 42", r: true },
  { n: 695, suf: "", t: "chats vinieron de historias", p: 0.84, s: "84 % del total" },
];
const ATR = [
  { k: "Historia", b: "Caso real con la palabra MARKETING", c: "240", p: 1, q: "31", gana: true },
  { k: "Automatización", b: "Comentario \"CLASE\" en el reel", c: "133", p: 0.45, q: "14" },
  { k: "Anuncio", b: "Estático · Qué hace cada pieza", c: "98", p: 0.29, q: "9" },
  { k: "Reel", b: "El más visto del mes", c: "410", p: 0.03, q: "1", bajo: true },
];
const CRM = [
  { c: "#6b4f3a", w: "64%", src: "Historia · MARKETING", st: "Agendado", k: "a" },
  { c: "#2f3b4d", w: "48%", src: "Anuncio · Estático 1", st: "Contactado", k: "c" },
  { c: "#5d6b5a", w: "72%", src: "Automatización · CLASE", st: "Cliente", k: "v" },
  { c: "#7a5f55", w: "56%", src: "Historia · MARKETING", st: "Contactado", k: "c" },
  { c: "#3b4552", w: "40%", src: "Reel · El error al lanzar", st: "Nuevo", k: "" },
];

/* 05 VENTAS. Cada DM tratado como una venta: la bandeja viva con el reporte real, el lead calificado, de dónde vino
   cada calificado, la automatización que se arma en una frase y el CRM que te dice qué deja plata. */
export function Ventas() {
  return (
    <section className="seccion ventas" id="ventas" aria-labelledby="ventas-titulo">
      <div className="env">
        <Capitulo
          num="05"
          id="ventas-titulo"
          izq={<><b>05</b> · Ventas</>}
          der="DMs, leads y CRM"
          lineas={["Ventas: cada DM tratado", <em key="e">como una venta.</em>]}
          lead="La bandeja ordenada por paso del embudo, cada lead calificado solo y cada contacto guardado con la pieza que lo trajo. Dejás de mirar likes y empezás a mirar ventas."
        />

        {/* 20 DMs */}
        <article className="fx" data-fx="20" id="chats">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Ventas" nombre="Bandeja de DMs" />
            <h3 className="d3" data-r="sube">Tus DMs, ordenados.</h3>
            <p className="texto" data-r="sube">La bandeja de Instagram ordenada por paso del embudo, con el reporte de cómo vienen las conversaciones. Esto es el Instagram de ATV en la primera mitad de noviembre: 826 chats, 277 conversaciones, 42 pitches y 22 links de agenda.</p>
          </div>
          <div className="dms">
            <figure className="dms-tel" data-r="sube">
              <Bandeja />
            </figure>
            <div className="dms-rep" data-r="sube">
              <div className="rep">
                <Ventana url={<><b>Leverage</b> · Ventas · Reporte</>}>
                  <Foto sizes="(max-width: 960px) 92vw, 60vw" src="/img/leverage-ventas-reporte.jpg" alt="Reporte de Ventas en Leverage con datos de ejemplo: embudo de chats a cierres, con tasa de conversación, pitch rate, links enviados, show rate y close rate" width={1800} height={1125} />
                </Ventana>
                <Toasts className="rep-toasts" inicio={1} cada={3000} max={2} />
              </div>
              <Entra className="conv">
                {CONV.map((k) => (
                  <div className={`k ${k.r ? "r" : ""}`} key={k.t}>
                    <b data-contar={k.n} data-suf={k.suf}>{k.n}{k.suf}</b>
                    <span>{k.t}</span>
                    <div className="barra"><i style={{ "--p": k.p } as React.CSSProperties} /></div>
                    <small>{k.s}</small>
                  </div>
                ))}
              </Entra>
            </div>
          </div>
        </article>

        {/* 21 Calificación + 22 Atribución */}
        <div className="duo al-reves">
          <article className="fx-panel" data-fx="21" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Ventas" nombre="Calificación de leads" />
              <h3 className="d3">Cada lead calificado solo.</h3>
              <p className="texto">Tu equipo lee el perfil de cada persona que te escribe y lo que te dijo, la puntúa y te separa a los calificados. Tu setter deja de perder tiempo con gente que no va a comprar.</p>
            </div>
            <div className="lead-c">
              <div className="lc-arriba"><span className="av" aria-hidden="true" /><div><span className="nm" aria-hidden="true" /><small>Te escribió por la historia de hoy</small></div><Puntaje /></div>
              <ul>
                <li><i aria-hidden="true">✓</i><span><b>Perfil:</b> tiene un programa y lo vende hace 2 años</span></li>
                <li><i aria-hidden="true">✓</i><span><b>Lo que dijo:</b> &quot;Unos 4k, quiero llegar a 10k&quot;</span></li>
                <li><i aria-hidden="true">✓</i><span><b>Señal:</b> preguntó cómo se trabaja, no cuánto sale</span></li>
              </ul>
              <div className="lc-pie"><span className="marca-estado rojo">Calificado</span><span>Pasa directo a tu setter, con el resumen.</span></div>
            </div>
          </article>
          <article className="fx-panel" data-fx="22" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Ventas" nombre="Atribución" />
              <h3 className="d3">Sabés qué contenido te trae a los que compran.</h3>
              <p className="texto">Qué historia, qué automatización o qué anuncio trajo gente calificada. En la mayoría de los negocios esa información muere en el chat. Acá vuelve a marketing para hacer más de lo que vende.</p>
            </div>
            <Entra className="atr">
              <div className="atr-fila cab rotulo"><span>Qué lo trajo</span><span>Chats</span><span>Calificados</span></div>
              {ATR.map((a, i) => (
                <div className={`atr-fila ${a.gana ? "gana" : ""} ${a.bajo ? "bajo" : ""}`} key={a.b} style={{ "--i": i } as React.CSSProperties}>
                  <div><small>{a.k}</small><b>{a.b}</b></div>
                  <span>{a.c}</span>
                  <div className="q"><i style={{ "--p": a.p } as React.CSSProperties} /><b>{a.q}</b></div>
                </div>
              ))}
              <p className="atr-nota">El reel más visto trajo 410 chats y 1 calificado. <em>La historia trajo 31.</em> Eso es lo que vuelve a marketing.</p>
            </Entra>
          </article>
        </div>

        {/* 23 Automatizaciones */}
        <article className="fx" data-fx="23" id="automatizaciones">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Ventas" nombre="Automatizaciones de Instagram" />
            <h3 className="d3" data-r="sube">Automatizaciones de Instagram en una frase.</h3>
            <p className="texto" data-r="sube">Basta de flujos difíciles en ManyChat. Le decís a tu equipo qué querés que pase cuando alguien comenta una palabra en tu historia o tu reel, y te la arma completa, lista para prender.</p>
          </div>
          <div data-r="aparece"><Automatizacion /></div>
        </article>

        {/* 24 CRM */}
        <article className="fx dos" data-fx="24">
          <div className="fx-tx">
            <FxRotulo area="Ventas" nombre="CRM" />
            <h3 className="d3" data-r="sube">Sabés qué te deja plata.</h3>
            <p className="texto" data-r="sube">Cada contacto queda en tu CRM con la pieza o la campaña que lo trajo. Dejás de mirar likes y empezás a mirar ventas.</p>
            <Mano>los likes no pagan las cuentas.</Mano>
          </div>
          <Entra className="crm hoja">
            <div className="crm-fila cab rotulo"><span>Contacto</span><span>Lo trajo</span><span>Paso</span></div>
            {CRM.map((c, i) => (
              <div className="crm-fila" key={i} style={{ "--i": i } as React.CSSProperties}>
                <span className="quien"><i style={{ "--c": c.c } as React.CSSProperties} /><em style={{ width: c.w }} /></span>
                <span className="src">{c.src}</span>
                <span className={`paso ${c.k}`}>{c.st}</span>
              </div>
            ))}
          </Entra>
        </article>
      </div>
    </section>
  );
}
