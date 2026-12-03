import { Capitulo, FxRotulo } from "@/components/ui/Capitulo";
import { Mano, Ventana, Telefono } from "@/components/ui/piezas";
import { Banda } from "@/components/movimiento/Banda";
import { Entra } from "@/components/movimiento/Entra";
import { Video } from "@/components/demos/Video";
import { Abanico } from "@/components/demos/Abanico";
import { MesaEdicion } from "@/components/demos/MesaEdicion";
import { Transcribe } from "@/components/demos/Transcribe";
import { Foto } from "@/components/ui/Foto";

const MIDE = [["Rótulos", "tipografía, tamaño y posición"], ["Tarjetas", "color, bordes y entrada"], ["Subtítulos", "palabras por línea y resaltado"], ["Movimientos", "zooms, cortes y ritmo"]];
const MEDIOS = [
  ["Cómo editás", "El ritmo de tus cortes, tus subtítulos y tus rótulos.", <svg key="a" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9.5v5l4.5-2.5z" /></svg>],
  ["Cómo hablás", "Tu tono, tus frases y las palabras que nunca usarías.", <svg key="b" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12.5h5" /></svg>],
  ["Cómo se ve tu marca", "Tus colores y tu letra, sacados de lo que ya publicás.", <svg key="c" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M3 17l5-4 4 3 3-2 6 4" /></svg>],
  ["Qué te funcionó", "Tus piezas que más rindieron, para repetir lo que vende.", <svg key="d" viewBox="0 0 24 24"><path d="M4 19V9M10 19V5M16 19v-7M21 19H3" /></svg>],
] as const;
const PASOS_LANDING = [
  ["Se la pedís", "Con tus palabras, en el chat: \"Armame la landing para la clase del jueves, con formulario y los botones a mi Calendly.\""],
  ["La diseña", "Con tu oferta, tus casos y tu voz."],
  ["Te la muestra", "En compu y en celular, antes de publicar."],
  ["Revisa si está lista", "Botones, formulario, píxel y velocidad."],
  ["Lee las métricas", "Y te dice qué cambiar, con el número."],
];
const QA = [["Se ve bien en celular", "Q/A"], ["Los 7 botones van a tu Calendly", "Q/A"], ["El formulario carga en el CRM", "Programador"], ["El píxel registra el evento Lead", "Programador"]];

/* 03 PRODUCCIÓN. La primera mitad pasa en la "sala de edición" (oscura): el kit, el video real, cómo lo edita, la
   transcripción y las piezas que se abren en abanico. Después vuelve al papel: tu estilo y las landings. */
export function Produccion() {
  return (
    <section className="produccion" id="produccion" aria-labelledby="produccion-titulo">
      <Banda className="sala oscura">
        <div className="env">
          <div className="oscura-capitulo">
            <Capitulo
              num="03"
              id="produccion-titulo"
              izq={<><b>03</b> · Producción</>}
              der="Video, diseño y landings"
              lineas={["Producción sin depender de un editor.", <em key="e">Ni de un diseñador.</em>]}
              lead="El video, la pieza gráfica, la miniatura y la landing salen del mismo equipo, con tu estilo, y revisados antes de llegar a vos."
            />
          </div>

          {/* 11 Edición con tu estilo */}
          <article className="fx" data-fx="11" id="video">
            <div className="fx-tx fx-ancho">
              <FxRotulo area="Producción" nombre="Edición de video" />
              <h3 className="d3" data-r="sube">Tus videos editados con tu estilo.</h3>
              <p className="texto" data-r="sube">Le pasás de 3 a 5 videos de referencia y tu equipo mide todo: los rótulos, las tarjetas, los subtítulos, los movimientos. Arma tu kit de edición una vez y lo usa igual en cada video. Se acabó que cada video salga distinto según quién lo editó.</p>
            </div>
            <Entra className="kit">
              <div className="kit-refs">
                <span className="rotulo">Tus referencias</span>
                <div className="refs">
                  {["/img/juan-edicion-poster.jpg", "/img/juan-trabajando.jpg", "/img/equipo-atv.jpg"].map((s) => <i key={s}><Foto src={s} alt="" sizes="64px" /></i>)}
                  <i className="mas">+2</i>
                </div>
                <small>De 3 a 5 videos tuyos o que te gusten</small>
              </div>
              <span className="kit-flecha" aria-hidden="true">→</span>
              <div className="kit-mide">
                <span className="rotulo">Lo que mide tu equipo</span>
                <ul>{MIDE.map(([b, s], i) => <li key={b} style={{ "--i": i } as React.CSSProperties}><b>{b}</b><span>{s}</span><i aria-hidden="true">✓</i></li>)}</ul>
              </div>
              <span className="kit-flecha" aria-hidden="true">→</span>
              <div className="kit-sale">
                <span className="rotulo">Tu kit de edición</span>
                <b>Se arma una vez.</b>
                <p>Se usa igual en cada video, lo edite quien lo edite.</p>
              </div>
            </Entra>
            <p className="rotulo video-pie" data-r="aparece">A la izquierda la edición de Leverage, a la derecha la que Juan publicó con su editor</p>
            <div className="video-fila">
              <p className="video-lado izq"><b>La edición de Leverage</b><i aria-hidden="true">→</i></p>
              <div data-r="mascara" className="video-marco"><Video /></div>
              <p className="video-lado der"><b>La que Juan publicó con su editor</b><i aria-hidden="true">←</i></p>
            </div>
            <MesaEdicion />
          </article>

          {/* 12 Transcripción + 13 Piezas: una sola mesa partida en dos, con lo visual arriba y el texto abajo */}
          <div className="par">
            <article className="par-lado" data-fx="12" data-r="sube">
              <div className="par-vista"><Transcribe /></div>
              <div className="fx-tx">
                <FxRotulo area="Producción" nombre="Transcripción" />
                <h3 className="d4">Todo lo que se dice, en texto.</h3>
                <p className="texto">Videos, audios, llamadas y reels transcriptos solos, con el minuto exacto de cada frase. Material para guiones, anuncios y contenido sin tener que escuchar todo de nuevo.</p>
              </div>
            </article>
            <article className="par-lado" data-fx="13" data-r="sube">
              <div className="par-vista">
                <Abanico />
              </div>
              <div className="fx-tx">
                <FxRotulo area="Producción" nombre="Piezas gráficas" />
                <h3 className="d4">Piezas gráficas listas para publicar.</h3>
                <p className="texto">Historias, carruseles, miniaturas y anuncios estáticos. Antes de entregarte nada, tu equipo las mira terminadas, como las va a ver tu audiencia, y las corrige.</p>
              </div>
            </article>
          </div>
        </div>
      </Banda>

      <div className="env">
        {/* 14 Tu estilo */}
        <article className="fx" data-fx="14">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Producción" nombre="Tu estilo" />
            <h3 className="d3" data-r="sube">Tu equipo arranca sabiendo cómo trabajás.</h3>
            <p className="texto" data-r="sube">Lee tu perfil y saca tu estilo solo: cómo editás tus reels, cómo hablás y cómo se ve tu marca. No le explicás nada. Desde la primera pieza, sale como si la hubieras hecho vos.</p>
          </div>
          <div className="medios">
            {MEDIOS.map(([b, p, ic]) => (
              <div className="medio" key={b} data-r="sube">
                <span className="ic" aria-hidden="true">{ic}</span>
                <b>{b}</b>
                <p>{p}</p>
              </div>
            ))}
            <div className="medio marca-tuya" data-r="sube">
              <span className="rotulo">Tu estilo</span>
              <div className="muestras" aria-hidden="true"><i style={{ background: "#F3F0E9" }} /><i style={{ background: "#242321" }} /><i style={{ background: "#FF2518" }} /></div>
              <p>Se carga una vez, en la instalación. Lo usa todo el equipo.</p>
            </div>
          </div>
        </article>

        {/* 15 Landings */}
        <article className="fx" data-fx="15" id="embudos">
          <div className="fx-tx fx-ancho">
            <FxRotulo area="Producción" nombre="Landings y embudos" />
            <h3 className="d3" data-r="sube">Landings listas para salir.</h3>
            <p className="texto" data-r="sube">Tu equipo las arma, las revisa en celular y en compu, y te las deja publicadas con un link.</p>
          </div>
          <div className="landing-grilla">
            <div className="landing-pasos" data-r="sube">
              <ol className="pasos-cortos">{PASOS_LANDING.map(([b, s]) => <li key={b}><b>{b}</b><span>{s}</span></li>)}</ol>
              <Entra className="qa" como="ul">
                {QA.map(([t, q], i) => <li key={t} style={{ "--i": i } as React.CSSProperties}><span className="ok" aria-hidden="true">✓</span><span>{t}</span><small>{q}</small></li>)}
              </Entra>
              <div className="metricas">
                <span className="rotulo">Métricas a los 3 días</span>
                <div className="metricas-nums">
                  <div><b data-contar="1240">1.240</b><span>visitas</span></div>
                  <div><b data-contar="186">186</b><span>registros</span></div>
                  <div><b data-contar="41">41</b><span>agendas</span></div>
                </div>
                <p>El Analista vio que el 70 % entra desde el celular y abandona en el paso 2. <em>Propuso acortar el formulario a 3 campos.</em></p>
              </div>
            </div>
            <div className="capturas" data-r="sube">
              <Ventana url={<>atvos.io/<b>diagnostico</b></>} className="captura-compu">
                <Foto src="/img/landing-diagnostico.jpg" alt="Landing de diagnóstico de ATV armada por Leverage, vista en computadora" width={1400} height={868} sizes="(max-width: 960px) 92vw, 56vw" />
              </Ventana>
              <div className="captura-cel" data-paralaje="-10">
                <Telefono ancho={230}>
                  <div className="desliza"><Foto src="/img/landing-celular.jpg" alt="La misma landing vista en celular" width={520} height={1066} sizes="(max-width: 600px) 42vw, 220px" /></div>
                </Telefono>
              </div>
              <Mano trazo="nada" className="capturas-mano">↑ la ves en compu y en celular antes de publicar</Mano>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
