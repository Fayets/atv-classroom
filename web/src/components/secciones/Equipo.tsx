import { Capitulo, FxRotulo } from "@/components/ui/Capitulo";
import { Mano } from "@/components/ui/piezas";
import { Organigrama } from "@/components/demos/Organigrama";
import { Cadena } from "@/components/demos/Cadena";
import { Piloto } from "@/components/demos/Piloto";
import { Pestanas } from "@/components/demos/Pestanas";
import { JuanIA } from "@/components/demos/JuanIA";
import { Banda } from "@/components/movimiento/Banda";

const MENTORES = [
  ["Marketing", "Juan", "Tus agentes de marketing aprendieron de él: calendario, guiones, anuncios y dirección creativa."],
  ["Ventas", "Lucas y Nick", "Tus agentes de ventas aprendieron de ellos: setting, calificación, llamadas y objeciones."],
  ["Clientes", "Juampi", "Tu CSM aprendió de él: onboarding, seguimiento y casos de éxito."],
  ["Sistemas", "Franco", "Tus agentes de sistemas aprendieron de él: automatizaciones, tableros y desarrollo."],
];

const MEMORIA = [
  { c: "Le corregiste", q: "\"Los subtítulos más grandes y sin emojis.\"", r: [["D-12", "Subtítulos grandes, sin emojis"], ["D-08", "Nunca arrancar un reel con \"Hola\""], ["D-03", "Tono directo, tutea"]] },
  { c: "Le corregiste", q: "\"No prometas plazos en los anuncios.\"", r: [["D-21", "Sin plazos ni promesas de plata en anuncios"], ["D-14", "Paleta verde y crema, tipografía serif"], ["D-05", "Trata de usted"]] },
  { c: "Le corregiste", q: "\"Las historias, máximo 5 por secuencia.\"", r: [["D-09", "Secuencias de 5 historias como máximo"], ["D-06", "Siempre cerrar con la palabra clave"], ["D-02", "Humor sí, sarcasmo no"]] },
];

/* 01 EQUIPO. El capítulo más largo: quién es el equipo (organigrama), de dónde sabe lo que sabe (la cadena, fijada
   en pantalla), qué hace cuando no estás (la noche del piloto) y cómo recuerda (memoria y Juan IA). */
export function Equipo() {
  return (
    <section className="seccion equipo" id="equipo" aria-labelledby="equipo-titulo">
      <div className="env">
        <Capitulo
          num="01"
          id="equipo-titulo"
          izq={<><b>01</b> · El equipo</>}
          der="A tu medida · 24/7"
          lineas={["Armé un equipo de growth", "que trabaja 24/7.", <em key="e">Y ahora es tuyo.</em>]}
          lead="No es un chat al que le pedís cosas. Es una oficina: directores que reparten el trabajo, agentes que lo hacen, rutinas que corren solas y una bandeja donde vos aprobás."
        />

        {/* 01 Armás tu equipo */}
        <article className="fx fx-org" data-fx="01">
          <div className="fx-tx">
            <FxRotulo area="Equipo" nombre="Tu equipo a medida" />
            <h3 className="d3" data-r="sube">Armás tu equipo como quieras.</h3>
            <p className="texto" data-r="sube">No te doy un equipo fijo. Creás los puestos que tu negocio necesita: un director de marketing, un editor, un setter o un puesto que todavía no existe. Cada director arma su área y suma agentes a su equipo cuando el trabajo lo pide. Uno por cliente, uno por área, los que necesites.</p>
          </div>
          <Organigrama />
        </article>
      </div>

      {/* 02 Aprendieron de: la cadena fijada */}
      <article className="fx fx-cadena" data-fx="02">
        <div className="env">
          <Cadena>
            <div className="fx-tx cadena-tx">
              <FxRotulo area="Equipo" nombre="El método adentro" />
              <h3 className="d3">Mi equipo aprendió de los mejores de cada industria. <em>Tus agentes aprendieron de mi equipo.</em></h3>
              <p className="texto">Compramos mentorías, programas y formaciones con los referentes de cada área. Lo que funcionó lo convertimos en los procesos con los que escalé mi negocio a +$200k por mes y con los que mis clientes movieron millones de dólares. Todo ese conocimiento ahora está adentro de cada agente.</p>
            </div>
          </Cadena>
          <ul className="mentores">
            {MENTORES.map(([a, n, p]) => (
              <li key={n} data-r="sube">
                <span className="rotulo">{a}</span>
                <b>{n}</b>
                <p>{p}</p>
              </li>
            ))}
          </ul>
        </div>
      </article>

      {/* 03 Piloto automático: la noche */}
      <Banda className="noche oscura" etiqueta="Piloto automático">
        <article className="fx fx-piloto" data-fx="03">
          <div className="env">
            <span className="noche-hora" aria-hidden="true" data-paralaje="14">03:14</span>
            <div className="piloto-grilla">
              <div className="fx-tx">
                <FxRotulo area="Equipo" nombre="Piloto automático" />
                <h3 className="d2" data-r="sube">Tu equipo trabaja aunque vos no estés.</h3>
                <p className="texto" data-r="sube">Prendés el piloto automático, dejás la compu y te vas. Los agentes siguen avanzando sin esperar tu OK. Vos elegís hasta dónde: solo el trabajo interno, o también lo que publica, gasta o le escribe a alguien. Cuando volvés, está todo listo para revisar.</p>
                <Mano className="piloto-mano">tu tiempo deja de ser <span className="rojo">el techo de tu negocio.</span></Mano>
              </div>
              <div data-r="sube"><Piloto /></div>
            </div>
          </div>
        </article>
      </Banda>

      <div className="env">
        {/* 04 Memoria + 05 Juan IA */}
        <div className="duo duo-memoria">
          <article className="fx-panel" data-fx="04" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Equipo" nombre="Memoria por cliente" />
              <h3 className="d3">Aprenden de cada corrección, cliente por cliente.</h3>
              <p className="texto">Lo que le corregís a un agente, lo recuerda para siempre. Cada cliente tiene su propio equipo y su propia memoria: su estilo, su tono, lo que le gusta y lo que no. Si manejás 10 clientes, tenés 10 equipos que ya saben cómo trabaja cada uno.</p>
            </div>
            <div className="memo">
              <Pestanas
                etiqueta="Clientes"
                nombres={["Cliente A", "Cliente B", "Cliente C"]}
                paneles={MEMORIA.map((m) => (
                  <div className="memo-c" key={m.q}>
                    <p className="memo-corr"><span>{m.c}</span>{m.q}</p>
                    <ul>{m.r.map(([k, t]) => <li key={k}><b>{k}</b>{t}</li>)}</ul>
                  </div>
                ))}
              />
              <span className="memo-mas rotulo">+7 más</span>
            </div>
          </article>

          <article className="fx-panel juan" data-fx="05" data-r="sube">
            <div className="fx-tx">
              <FxRotulo area="Equipo" nombre="Juan IA" />
              <h3 className="d3">Juan IA adentro.</h3>
              <p className="texto">Todo lo que sé yo y todo lo que aprendimos en ATV, con lo que funcionó en más de +225 negocios de distintos nichos.</p>
            </div>
            <JuanIA />
          </article>
        </div>
      </div>
    </section>
  );
}
