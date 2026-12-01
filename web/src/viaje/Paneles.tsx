import { TESTIMONIOS } from "@/contenido/testimonios";
import { Carrusel } from "./Tarjetas";
import { JuanApp } from "./JuanApp";
import { Flecha, MarcaJ } from "./piezas";

/* El contenido de cada estación del viaje. HTML semántico (se lee sin WebGL, sin JS y con lector de pantalla), pero
   NO son secciones apiladas: todas ocupan el mismo escenario a pantalla completa y la Experiencia las muestra según
   el progreso del viaje (--v de 0 a 1).
   - [data-zona]: el espacio donde va el objeto 3D de esa estación en esta pantalla (el motor lo encaja ahí). En
     vertical casi todas lo usan; así el cerebro nunca queda detrás del texto.
   - [data-ancla]: etiquetas que en apaisado se ubican sobre su objeto 3D.
   - Acciones (las resuelve la Experiencia): data-accion="formulario" | "panel:<id>[:<detalle>]" | "ir:<estación>" |
     "carrusel:±1". */

const Boton = ({ texto, ubicacion }: { texto: string; ubicacion: string }) => (
  <button type="button" className="boton" data-accion="formulario" data-cta={ubicacion}>
    <span className="boton-tx">{texto}</span>
    <span className="boton-flecha"><Flecha /></span>
  </button>
);
const Rotulo = ({ n, children }: { n: string; children: React.ReactNode }) => (
  <p className="rotulo rotulo-est"><b>{n}</b><span aria-hidden="true">—</span>{children}</p>
);
const Zona = () => <div className="zona-3d" data-zona="" aria-hidden="true" />;

const AREAS = [
  { nombre: "Marketing", n: 10, desc: "Investiga, planifica, crea contenido y desarrolla campañas." },
  { nombre: "Ventas", n: 3, desc: "Califica leads, analiza conversaciones y mejora tus procesos comerciales." },
  { nombre: "Clientes", n: 1, desc: "Organiza el seguimiento y la experiencia de tus clientes." },
  { nombre: "Sistemas", n: 3, desc: "Desarrolla herramientas, automatizaciones y procesos." },
];
const PREGUNTAS = [
  ["¿Es otro plan genérico generado con IA?", "No. Juan IA utiliza el contexto de tu negocio para identificar prioridades y desarrollar entregables específicos."],
  ["¿Sirve para mi negocio?", "El análisis parte de lo que vendés, tu facturación, tus objetivos y tu situación actual."],
  ["¿Tengo que saber escribir prompts?", "No. Contale tu situación como se la contarías a un socio."],
  ["¿Qué pasa después de recibir mi plan?", "Podés seguir trabajando con Juan IA y descubrir las herramientas de Leverage que mejor se adapten a tu próxima etapa."],
];
const PARES = [["es el contenido", "los guiones"], ["son las ventas", "los scripts"], ["son las objeciones", "las respuestas"], ["es la estrategia", "el camino para resolverlo"]];

export function Paneles() {
  return (
    <>
      {/* 01 · Inicio */}
      <section className="est est--inicio" data-est="0" id="e-inicio" aria-labelledby="t-inicio">
        <Zona />
        <div className="est-texto">
          <p className="sello"><MarcaJ /><span className="rotulo"><b>Juan IA</b> · Powered by ATV</span></p>
          <h1 id="t-inicio" className="t-hero" tabIndex={-1}>
            <span className="hero-l1">Contame tu negocio.</span>
            <span className="hero-l2">Te devuelvo lo que necesitás para escalarlo.</span>
          </h1>
          <p className="lead">Juan IA identifica qué está frenando tu crecimiento, desarrolla un plan personalizado y crea los entregables que necesitás para empezar a ejecutarlo.</p>
          <p className="nota">No más consejos genéricos. No más estrategias que terminan guardadas en un PDF.</p>
          <div className="cta-fila">
            <Boton texto="Quiero mi plan personalizado" ubicacion="inicio" />
            <p className="apoyo">Adaptado a tu negocio, tus números y tu próxima meta.</p>
          </div>
        </div>
      </section>

      {/* 02 · La diferencia: cada problema se convierte en un entregable */}
      <section className="est est--diferencia" data-est="1" id="e-diferencia" aria-labelledby="t-diferencia">
        <Zona />
        <div className="est-texto">
          <Rotulo n="02">La diferencia</Rotulo>
          <h2 id="t-diferencia" className="t-est" tabIndex={-1}>
            <span>Un plan te dice qué hacer.</span>
            <span className="rojo">Juan IA te lo entrega hecho.</span>
          </h2>
          <ol className="pares">
            {PARES.map(([si, rec], i) => (
              <li key={si} style={{ ["--i" as string]: i }}>
                <span className="par-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span className="par-si">Si tu problema {si},</span>
                <span className="par-rec">recibís <b>{rec}</b>.</span>
              </li>
            ))}
          </ol>
          <p className="cierre">No empezás de cero. <span className="rojo">Empezás con el trabajo avanzado.</span></p>
        </div>
      </section>

      {/* 03 · El conocimiento: el título arriba, el cerebro y sus fuentes abajo */}
      <section className="est est--conocimiento" data-est="2" id="e-conocimiento" aria-labelledby="t-conocimiento">
        <div className="est-texto">
          <Rotulo n="03">El conocimiento</Rotulo>
          <h2 id="t-conocimiento" className="t-est" tabIndex={-1}>
            <span>No es una IA que sabe de todo.</span>
            <span className="medio">Es una IA diseñada para escalar negocios.</span>
          </h2>
          <p className="sub">Tres fuentes de conocimiento. <span className="rojo">Una inteligencia especializada.</span></p>
        </div>
        <Zona />
        <ul className="fuentes">
          <li className="fuente ancla" data-ancla="fuente0" data-lado="arriba" data-sep="96">
            <p className="rotulo"><b>01</b> Experiencia propia</p>
            <p className="cifra">+<span className="mon">US$</span>3.000.000</p>
            <p className="fuente-tx">Generados con mi marca personal, que hoy factura más de US$220.000 al mes.</p>
          </li>
          <li className="fuente ancla" data-ancla="fuente1" data-lado="abajo" data-sep="40">
            <p className="rotulo"><b>02</b> Experiencia con clientes</p>
            <p className="cifra">+<span className="mon">US$</span>20.000.000</p>
            <p className="fuente-tx">Generados para clientes. Años de estrategias, resultados, errores y aprendizajes aplicados a negocios reales.</p>
          </li>
          <li className="fuente ancla" data-ancla="fuente2" data-lado="arriba" data-sep="40">
            <p className="rotulo"><b>03</b> Conocimiento de los mejores</p>
            <p className="cifra">+<span className="mon">US$</span>285.000</p>
            <p className="fuente-tx">Invertidos en aprender de referentes internacionales como So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy Miner.</p>
          </li>
        </ul>
      </section>

      {/* 04 · Adentro de la inteligencia: lo que sabe se ve (documentos, pantallas y fotos adentro del cerebro) */}
      <section className="est est--sistematizado" data-est="3" id="e-sistematizado" aria-labelledby="t-sistematizado">
        <div className="est-texto">
          <h2 id="t-sistematizado" className="t-sub" tabIndex={-1}>Todo ese conocimiento, sistematizado en una inteligencia diseñada para entender, administrar y hacer crecer tu negocio.</h2>
          <p className="firma">Años de experiencia. <span className="rojo">Una conversación de distancia.</span></p>
        </div>
      </section>

      {/* 05 · Entregables: carrusel horizontal sincronizado con el viaje (5 estaciones) */}
      <section className="est est--entregables" data-est="4" data-hasta="8" id="e-entregables" aria-labelledby="t-entregables">
        <div className="est-texto">
          <Rotulo n="05">Entregables</Rotulo>
          <h2 id="t-entregables" className="t-est" tabIndex={-1}>Tu problema. Tu estrategia. <span className="rojo">Tus entregables.</span></h2>
        </div>
        <Carrusel />
        <p className="cierre est-pie">No recibís todo esto porque sí. <span className="medio">Recibís exactamente lo que tu negocio necesita trabajar primero.</span></p>
      </section>

      {/* 06 · Juan IA en acción: el producto real, escritorio y celular */}
      <section className="est est--juan" data-est="9" id="e-juan-ia" aria-labelledby="t-juan">
        <div className="est-texto">
          <Rotulo n="06">Juan IA en acción</Rotulo>
          <h2 id="t-juan" className="t-est" tabIndex={-1}>De un problema a una solución <span className="medio">lista para ejecutar.</span></h2>
          <p className="cierre">Así se ve pasar de saber qué hacer a <span className="rojo">tener con qué hacerlo.</span></p>
        </div>
        <JuanApp />
      </section>

      {/* 07 · Leverage */}
      <section className="est est--leverage" data-est="10" id="e-leverage" aria-labelledby="t-leverage">
        <Zona />
        <div className="est-texto">
          <Rotulo n="07">Leverage</Rotulo>
          <h2 id="t-leverage" className="t-est" tabIndex={-1}>Juan IA es el cerebro. <span className="medio">Leverage, el equipo que ejecuta.</span></h2>
          <p className="lead">Detrás de Juan IA existe un ecosistema de <b>17 agentes</b> especializados en cuatro áreas de tu negocio.</p>
          <p className="sub-chico">Un equipo conectado que trabaja bajo una misma estrategia.</p>
          <p className="control">Vos marcás la dirección. Tu equipo avanza. <span className="rojo">Vos mantenés el control.</span></p>
          <p className="nota">Tu negocio no necesita depender de cada hora de tu tiempo.</p>
        </div>
        <ul className="areas">
          {AREAS.map((a, i) => (
            <li key={a.nombre} className="area ancla" data-ancla={`area${i}`} data-lado={i < 2 ? "arriba" : "abajo"} data-sep={i === 0 ? 64 : 34} data-vertical="" style={{ ["--i" as string]: i }}>
              <p className="area-cab"><b>{a.nombre}</b><span>{a.n} {a.n === 1 ? "agente" : "agentes"}</span></p>
              <p className="area-desc">{a.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 08 · Resultados: el texto y el gráfico juntos; el gráfico crece al llegar */}
      <section className="est est--resultados" data-est="11" id="e-resultados" aria-labelledby="t-resultados">
        <div className="est-texto">
          <Rotulo n="08">Resultados</Rotulo>
          <h2 id="t-resultados" className="t-est" tabIndex={-1}>El conocimiento viene <span>de negocios reales.</span></h2>
          <p className="lead">Estrategias desarrolladas, probadas y perfeccionadas en <b>más de 225 negocios</b> de distintos nichos.</p>
          {TESTIMONIOS.length > 0 && (
            <button type="button" className="enlace-accion" data-accion="panel:testimonios">Conocé la experiencia de quienes ya utilizan nuestro método.</button>
          )}
        </div>
        <Zona />
        <p className="cifra-ancla ancla" data-ancla="grafico" data-lado="arriba" aria-hidden="true"><span>+225</span> negocios</p>
      </section>

      {/* 09 · Preguntas: solo las preguntas; la respuesta se abre al tocar (una por vez, acordeón nativo) */}
      <section className="est est--preguntas" data-est="12" id="e-preguntas" aria-labelledby="t-preguntas">
        <Zona />
        <div className="est-texto">
          <Rotulo n="09">Preguntas</Rotulo>
          <h2 id="t-preguntas" className="t-est" tabIndex={-1}>No necesitás saber <span>de inteligencia artificial.</span></h2>
        </div>
        <div className="faq" data-libre="">
          {PREGUNTAS.map(([p, r], i) => (
            <details key={p} name="faq">
              <summary><span className="faq-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><span className="faq-q">{p}</span><span className="faq-mas" aria-hidden="true" /></summary>
              <div className="faq-r"><p>{r}</p></div>
            </details>
          ))}
        </div>
      </section>

      {/* 10 · Tu plan: la pregunta arriba, el cerebro completo en el centro, la invitación abajo */}
      <section className="est est--plan" data-est="13" id="e-tu-plan" aria-labelledby="t-plan">
        <h2 id="t-plan" className="t-final" tabIndex={-1}>¿Qué está frenando <span>tu negocio hoy?</span></h2>
        <Zona />
        <div className="plan-pie">
          <div className="plan-quizas">
            <p className="q1">Quizás no necesites <span className="tachado">más contenido</span>, <span className="tachado">más anuncios</span> ni <span className="tachado">más horas de trabajo</span>.</p>
            <p className="q2">Quizás necesites resolver <span className="rojo">el problema correcto.</span></p>
          </div>
          <div className="plan-cta">
            <p className="dejale">Dejale a Juan IA conocer tu negocio.</p>
            <Boton texto="Quiero descubrirlo" ubicacion="final" />
            <noscript><p className="nota">Para pedir tu plan necesitás tener JavaScript activado en tu navegador.</p></noscript>
          </div>
        </div>
        <p className="lema">Tu negocio. Tu estrategia. <span className="rojo">Tu próximo nivel.</span></p>
      </section>
    </>
  );
}
