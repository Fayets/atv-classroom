import { Capitulo, FxRotulo } from "@/components/ui/Capitulo";
import { Mano, Ventana } from "@/components/ui/piezas";
import { Entra } from "@/components/movimiento/Entra";
import { Calendario } from "@/components/demos/Calendario";
import { Pestanas } from "@/components/demos/Pestanas";
import { Packaging } from "@/components/demos/Packaging";

const RADAR = [
  { src: "yt", n: "YouTube", t: "Dejé de publicar todos los días y vendí más", c: "Cuenta de 38 mil suscriptores", v: "412 mil", p: 1, x: "11,4×" },
  { src: "ig", n: "Reel", t: "El mensaje que le mando al que pregunta el precio", c: "Cuenta de 12 mil seguidores", v: "890 mil", p: 0.78, x: "8,9×" },
  { src: "yt", n: "YouTube", t: "Cómo armé mi oferta en una tarde", c: "Cuenta de 9 mil suscriptores", v: "96 mil", p: 0.55, x: "6,2×" },
  { src: "ig", n: "Reel", t: "3 señales de que tu closer no es el problema", c: "Cuenta de 54 mil seguidores", v: "1,2 M", p: 0.4, x: "4,6×" },
];
const INVESTIGA = [
  ["A", "Referentes de tu nicho", "Quién marca el tema hoy y con qué piezas."],
  ["B", "Perfiles de tu competencia", "Qué publican, cada cuánto y qué les rinde."],
  ["C", "Historias y destacadas", "Cómo venden por historias, paso a paso."],
  ["D", "Temas que suben en Google", "Lo que tu mercado empezó a buscar este mes."],
  ["E", "Referencias visuales", "Cómo se ve lo que funciona, para tu diseñador."],
];
const GUIONES: [string, string][][] = [
  [["Gancho", "Publicaba todos los días y no vendía nada. Cambié una sola cosa."], ["Desarrollo", "El problema no era la frecuencia. Era que ninguna pieza empujaba la oferta."], ["Llamado", "Comentá \"MARKETING\" y te paso la clase."]],
  [["Título", "Cómo genero demanda con 3 reels y 1 video por mes"], ["Intro · 0:00", "La promesa, la prueba y por qué quedarte hasta el final."], ["Bloques", "4 partes con su ejemplo y el corte para el reel."]],
  [["Problema", "Lo que hoy le cuesta plata a tu cliente ideal."], ["Mecanismo", "Por qué tu método funciona donde lo otro falló."], ["Oferta", "Qué incluye, para quién es y el paso siguiente."]],
  [["Historia 1", "La pregunta que abre. Con encuesta."], ["Historias 2 a 5", "El caso real, con números."], ["Historia 6", "La palabra clave que dispara la automatización."]],
  [["Apertura", "El resultado prometido y la agenda de la clase."], ["Contenido", "3 ideas, cada una con su demostración."], ["Cierre", "La transición a la oferta y las objeciones."]],
];

/* 02 CONTENIDO. De la idea al guion: el radar encuentra lo que ya funcionó, la investigación abre el mercado en
   cinco letras, el calendario se arma solo y los guiones salen listos para grabar. */
export function Contenido() {
  return (
    <section className="seccion contenido" id="contenido" aria-labelledby="contenido-titulo">
      <div className="env">
        <Capitulo
          num="02"
          id="contenido-titulo"
          izq={<><b>02</b> · Contenido</>}
          der="De la idea al guion"
          lineas={["Contenido que trae clientes.", <em key="e">No solo vistas.</em>]}
          lead="Dejás de publicar lo que se te ocurre. Tu equipo investiga qué ya funcionó en tu nicho, arma el calendario para empujar tu oferta y te deja los guiones listos para grabar."
        />

        {/* 06 Radar */}
        <article className="fx dos" data-fx="06">
          <div className="fx-tx">
            <FxRotulo area="Contenido" nombre="Radar" />
            <h3 className="d3" data-r="sube">Sabés qué funciona antes de grabar.</h3>
            <p className="texto" data-r="sube">El radar busca en YouTube e Instagram los videos de tu nicho que hicieron varias veces más de lo normal en su cuenta. No arrancás de una idea que te gusta: arrancás de lo que ya demostró que funciona.</p>
            <Mano>la idea no se inventa. se encuentra.</Mano>
          </div>
          <div data-r="sube">
            <Ventana url={<><b>Leverage</b> · Radar · tu nicho</>} vivo="Buscando">
              <Entra className="radar">
                <div className="radar-cab rotulo"><span>Video</span><span>Vistas</span><span>Contra lo normal de esa cuenta</span></div>
                {RADAR.map((r, i) => (
                  <div className="radar-fila" key={r.t} style={{ "--i": i } as React.CSSProperties}>
                    <span className={`src ${r.src}`}>{r.n}</span>
                    <div className="ti"><b>{r.t}</b><small>{r.c}</small></div>
                    <span className="vw">{r.v}</span>
                    <div className="mx"><i style={{ "--p": r.p } as React.CSSProperties} /><b>{r.x}</b></div>
                  </div>
                ))}
                <div className="radar-pie"><span>Tu equipo te propone el ángulo y el gancho a partir de estos.</span></div>
              </Entra>
            </Ventana>
          </div>
        </article>

        {/* 07 Investigación */}
        <article className="fx" data-fx="07">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Contenido" nombre="Investigación de mercado" />
            <h3 className="d3" data-r="sube">Investigás el mercado sin contratar otra herramienta.</h3>
            <p className="texto" data-r="sube">Los referentes de tu nicho, los perfiles de tu competencia, sus historias y destacadas, qué temas suben en Google y referencias visuales. Todo desde el mismo lugar.</p>
          </div>
          <ol className="letras">
            {INVESTIGA.map(([l, b, p]) => (
              <li key={l} data-r="sube">
                <span className="letra" aria-hidden="true">{l}</span>
                <b>{b}</b>
                <p>{p}</p>
              </li>
            ))}
          </ol>
        </article>

        {/* 08 Calendario */}
        <article className="fx" data-fx="08">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Contenido" nombre="Calendario de contenido" />
            <h3 className="d3" data-r="sube">Tu calendario de contenido, armado.</h3>
            <p className="texto" data-r="sube">Qué publicar cada semana para empujar tu oferta. Mi marca hoy genera demanda con 3 reels y 1 video de YouTube por mes. No necesitás publicar todos los días: necesitás publicar lo correcto.</p>
          </div>
          <div data-r="aparece"><Calendario /></div>
        </article>

        {/* 09 Guiones + 10 Packaging */}
        <div className="duo al-reves">
          <article className="fx-panel" data-fx="09" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Contenido" nombre="Guiones" />
              <h3 className="d3">Guiones listos para grabar.</h3>
              <p className="texto">Reels, YouTube, VSL, webinars, secuencias de historias, ganchos y llamados a la acción. Con los mismos procesos que usamos en ATV.</p>
            </div>
            <div className="guion">
              <Pestanas
                etiqueta="Formatos de guion"
                nombres={["Reel", "YouTube", "VSL", "Historias", "Webinar"]}
                paneles={GUIONES.map((g, i) => (
                  <div className="guion-doc" key={i}>
                    {g.map(([k, t]) => <p key={k}><span>{k}</span>{t}</p>)}
                  </div>
                ))}
              />
            </div>
          </article>

          <article className="fx-panel" data-fx="10" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Contenido" nombre="Packaging de YouTube" />
              <h3 className="d3">Packaging que se gana el clic.</h3>
              <p className="texto">Tu equipo te arma el título y 3 miniaturas para probar cuál gana.</p>
            </div>
            <Packaging />
          </article>
        </div>
      </div>
    </section>
  );
}
