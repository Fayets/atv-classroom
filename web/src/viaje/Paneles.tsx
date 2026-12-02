import { ROADMAP, entregable } from "@/contenido/muestras";
import { Flecha, MarcaJ } from "./piezas";

/* El contenido de cada estación del viaje (feedback de Juan, 02/12: 4 escenas, un solo producto: Juan IA).
   HTML semántico (se lee sin WebGL, sin JS y con lector de pantalla), pero NO son secciones apiladas: todas ocupan el
   mismo escenario a pantalla completa y la Experiencia las muestra según el progreso del viaje (--v de 0 a 1).
   - [data-zona]: el espacio donde va el objeto 3D de esa estación en esta pantalla (el motor lo encaja ahí). Así el
     cerebro nunca queda detrás del texto.
   - .nodo (inicio): las tres fuentes de conocimiento. De cada una sale su corriente hacia el cerebro (motor.ts).
   - Acciones (las resuelve la Experiencia): data-accion="formulario" | "panel:<id>[:<detalle>]" | "ir:<estación>". */

const Boton = ({ texto, ubicacion, corto }: { texto: string; ubicacion: string; corto?: string }) => (
  <button type="button" className="boton" data-accion="formulario" data-cta={ubicacion}>
    <span className="boton-tx">{corto ? <><span className="bt-largo">{texto}</span><span className="bt-corto">{corto}</span></> : texto}</span>
    <span className="boton-flecha"><Flecha /></span>
  </button>
);
const Rotulo = ({ n, children }: { n: string; children: React.ReactNode }) => (
  <p className="rotulo rotulo-est"><b>{n}</b><span aria-hidden="true">—</span>{children}</p>
);
const Zona = () => <div className="zona-3d" data-zona="" aria-hidden="true" />;

// la cifra que cambia: 10K → 50K → 100K → 250K. La primera se ve sin JS y con movimiento reducido.
const CIFRAS = ["10K", "50K", "100K", "250K"];

// referentes: fotos reales que pasó el dueño (2026-12-02), recortadas a 128 px en public/img/referentes/.
// Si falta una foto, se ven las iniciales (nunca retratos inventados).
const REFERENTES: { nombre: string; ini: string; foto?: string }[] = [
  { nombre: "So Wei Goh", ini: "SG", foto: "/img/referentes/sg.webp" },
  { nombre: "Jeremy Haynes", ini: "JH", foto: "/img/referentes/jh.webp" },
  { nombre: "Nik Setting", ini: "NS", foto: "/img/referentes/ns.webp" },
  { nombre: "Jeremy Miner", ini: "JM", foto: "/img/referentes/jm.webp" },
];

const PREGUNTAS: [string, string][] = [
  ["¿Qué recibo exactamente?", "Un Roadmap con las prioridades de tu negocio, en orden, y los entregables para empezar a ejecutarlo: por ejemplo, scripts de venta o de setting, la revisión de tu oferta o tu perfil optimizado. Qué entregables recibís depende de lo que tu negocio necesita trabajar primero."],
  ["¿Voy a recibir un plan genérico generado por IA?", "No. Juan IA parte de lo que le contás de tu negocio: qué vendés, cuánto facturás, cuál es tu meta y qué te está frenando. El Roadmap y los entregables se arman sobre eso, con el conocimiento de ATV."],
  ["¿Sirve para el nivel de facturación de mi negocio?", "El Roadmap se arma según tu facturación actual y la meta que querés alcanzar. No es lo mismo llegar a US$10K que a US$250K: las prioridades cambian según la etapa en la que estés."],
  ["¿Cuánto tarda en estar listo?", "Menos de 10 minutos."],
  ["¿Qué pasa después de recibir mi Roadmap?", "Después de recibir tu Roadmap y entregables, te indicaremos los próximos pasos disponibles según la situación de tu negocio."],
];

/* ---------- Escena 02: las piezas alrededor del Roadmap (todas son ejemplos y lo dicen) ---------- */
const Pieza = ({ id, nombre, clase, children }: { id: string; nombre: string; clase: string; children: React.ReactNode }) => (
  <article className={`pieza ${clase}`} aria-labelledby={`pz-${id}`}>
    <header className="pieza-cab">
      <h3 id={`pz-${id}`} className="pieza-nombre">{nombre}</h3>
      <span className="pieza-ej">Ejemplo</span>
    </header>
    <div className="pieza-cuerpo">{children}</div>
    <button type="button" className="pieza-ver" data-accion={`panel:entregables:${id}`} data-cta={`pieza-${id}`}>
      Ver completo<span className="vh">: {nombre}</span> <Flecha />
    </button>
  </article>
);

function Setting() {
  const d = entregable("setting").doc;
  return (
    <>
      <p className="pieza-rot">Primer contacto</p>
      <ul className="chat-mini">
        <li className="de-vos">{d.secciones[0].lineas[0]}</li>
        <li className="de-el escribiendo" aria-hidden="true"><i /><i /><i /></li>
        <li className="de-vos">{d.secciones[1].lineas[0]}</li>
      </ul>
      <p className="pieza-rot pieza-rot--obj">Objeción · «Lo voy a pensar»</p>
      <p className="pieza-tx pieza-obj">{d.secciones[2].lineas[0]}</p>
    </>
  );
}

function Oferta() {
  const d = entregable("oferta").doc;
  return (
    <>
      <div className="antes">
        <p className="pieza-rot">Hoy se entiende</p>
        <p className="pieza-tx">{d.secciones[0].lineas[0]}</p>
      </div>
      <span className="flecha-oferta" aria-hidden="true"><Flecha abajo /></span>
      <div className="despues">
        <p className="pieza-rot">Propuesta</p>
        <ol>{d.secciones[1].lineas.map((l) => <li key={l}>{l}</li>)}</ol>
      </div>
    </>
  );
}

function Perfil() {
  return (
    <div className="perfil">
      <div className="perfil-cab">
        <span className="perfil-avatar" aria-hidden="true">TU</span>
        <p className="perfil-nombre"><b>Tu marca</b><span>Tu nicho · Lo que lográs</span></p>
      </div>
      <p className="perfil-bio">Ayudo a <mark>[tu cliente ideal]</mark> a <mark>[resultado concreto]</mark> en <mark>[tiempo]</mark>, sin <mark>[lo que más teme]</mark>.</p>
      <p className="perfil-bio perfil-llamado">Escribime «QUIERO» y te cuento cómo trabajamos.</p>
      <ul className="perfil-destacados" aria-label="Destacados">
        {["Empezá acá", "Casos", "Cómo trabajo", "Preguntas"].map((x) => <li key={x}><i aria-hidden="true" />{x}</li>)}
      </ul>
    </div>
  );
}

export function Paneles() {
  return (
    <>
      {/* 01 · Inicio: la promesa, la cifra que cambia, el tiempo y el botón. Al costado (abajo en el celular), el
          cerebro con sus tres fuentes de conocimiento entrando. */}
      <section className="est est--inicio" data-est="0" id="e-inicio" aria-labelledby="t-inicio">
        <div className="est-texto">
          <p className="sello"><MarcaJ /><span className="rotulo"><b>Juan IA</b> · Powered by ATV</span></p>
          <h1 id="t-inicio" className="t-hero" tabIndex={-1}>
            <span className="hero-l1">Te voy a dar un Roadmap y entregables para escalar tu negocio a</span>
            <span className="hero-cifra">
              <span className="vh"> US$10K, US$50K, US$100K o US$250K</span>
              <span className="gira" aria-hidden="true">
                <span className="gira-mon">US$</span>
                <span className="gira-ventana">
                  <span className="gira-medida">{CIFRAS.map((c) => <span key={c}>{c}</span>)}</span>
                  <span className="gira-pista">{[...CIFRAS, CIFRAS[0]].map((c, i) => <span key={i}>{c}</span>)}</span>
                </span>
              </span>
            </span>
          </h1>
          <p className="hero-tiempo">En menos de 10 minutos.</p>
          <div className="cta-fila">
            <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="inicio" />
          </div>
        </div>

        <div className="hero-mapa">
          <ul className="nodos" aria-label="De dónde sale lo que sabe Juan IA">
            <li className="nodo-zona" aria-hidden="true"><Zona /></li>
            <li className="nodo nodo--yo">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-propia">
                <span className="nodo-marca nodo-foto" aria-hidden="true"><img src="/img/juan-avatar.webp" alt="" width={96} height={96} decoding="async" /></span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+<span className="mon">US$</span>3M</span>
                  <span className="nodo-tx">Experiencia propia</span>
                </span>
              </button>
            </li>
            <li className="nodo nodo--dinero">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-referentes">
                <span className="nodo-marca nodo-caras" aria-hidden="true">
                  {REFERENTES.map((r) => <i key={r.ini} title={r.nombre}>{r.foto ? <img src={r.foto} alt="" width={64} height={64} decoding="async" loading="lazy" /> : r.ini}</i>)}
                </span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+<span className="mon">US$</span>285K</span>
                  <span className="nodo-tx"><span className="tx-l">Invertidos en conocimiento</span><span className="tx-c">En conocimiento</span></span>
                  <span className="nodo-nombres">{REFERENTES.map((r) => r.nombre).join(" · ")}</span>
                </span>
              </button>
            </li>
            <li className="nodo nodo--clientes">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-clientes">
                <span className="nodo-marca nodo-icono" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" /><circle cx="16.5" cy="9.5" r="2.4" /><path d="M15.2 14.4c.4-.1.9-.2 1.3-.2 2.2 0 3.9 1.5 4.4 4" /></svg>
                </span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+<span className="mon">US$</span>20M</span>
                  <span className="nodo-tx"><span className="tx-l">Generados para clientes<span className="nodo-mas"> · +225 negocios</span></span><span className="tx-c">Para clientes</span></span>
                </span>
              </button>
            </li>
          </ul>
          <p className="hero-proceso"><span>Tu negocio</span><i aria-hidden="true" /><span>Juan IA</span><i aria-hidden="true" /><b>Roadmap y entregables</b></p>
        </div>
      </section>

      {/* 02 · Entregables: el Roadmap al centro y tres entregables alrededor (en el celular, uno debajo del otro) */}
      <section className="est est--entregables" data-est="1" id="e-entregables" aria-labelledby="t-entregables">
        <div className="est-texto">
          <Rotulo n="02">Entregables</Rotulo>
          <h2 id="t-entregables" className="t-est" tabIndex={-1}>
            <span>No solo es un plan.</span>{" "}
            <span className="rojo">Son entregables.</span>
          </h2>
        </div>
        <div className="mesa" data-libre="">
          <article className="roadmap" aria-labelledby="rm-titulo">
            <header className="roadmap-cab">
              <span className="roadmap-marca"><MarcaJ /> Juan IA</span>
              <span className="pieza-ej">Ejemplo</span>
            </header>
            <h3 id="rm-titulo" className="roadmap-titulo">{ROADMAP.titulo}<span>{ROADMAP.horizonte}</span></h3>
            <p className="roadmap-diag"><b>Diagnóstico</b>{ROADMAP.diagnostico}</p>
            <ol className="roadmap-etapas">
              {ROADMAP.etapas.map((e, i) => (
                <li key={e.titulo} style={{ ["--i" as string]: i }}>
                  <span className="etapa-n" aria-hidden="true">{i + 1}</span>
                  <div className="etapa-cuerpo">
                    <p className="etapa-cab"><b>{e.titulo}</b><span>{e.cuando}</span></p>
                    <p className="etapa-tarea">{e.tarea}</p>
                    <p className="etapa-ent"><span className="vh">Entregable: </span>{e.entregable}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" className="pieza-ver" data-accion="panel:entregables:roadmap" data-cta="pieza-roadmap">
              Ver completo<span className="vh">: Roadmap</span> <Flecha />
            </button>
          </article>
          <Pieza id="setting" nombre="Script de setting" clase="pieza--setting"><Setting /></Pieza>
          <Pieza id="oferta" nombre="Oferta" clase="pieza--oferta"><Oferta /></Pieza>
          <Pieza id="perfil" nombre="Perfil optimizado" clase="pieza--perfil"><Perfil /></Pieza>
          <div className="mesa-pie">
            <p>Son ejemplos escritos para esta página. <span className="medio">Tu Roadmap y tus entregables se arman con lo que le contás a Juan IA sobre tu negocio.</span></p>
            <Boton texto="Quiero mi Roadmap" ubicacion="entregables" />
          </div>
        </div>
      </section>

      {/* 03 · Preguntas frecuentes: la respuesta se abre al tocar (una por vez, acordeón nativo) */}
      <section className="est est--preguntas" data-est="2" id="e-preguntas" aria-labelledby="t-preguntas">
        <Zona />
        <div className="est-texto">
          <Rotulo n="03">Preguntas</Rotulo>
          <h2 id="t-preguntas" className="t-est" tabIndex={-1}>Preguntas frecuentes</h2>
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

      {/* 04 · Tu Roadmap: el cerebro completo en el centro y una sola invitación */}
      <section className="est est--plan" data-est="3" id="e-tu-roadmap" aria-labelledby="t-plan">
        <h2 id="t-plan" className="t-final" tabIndex={-1}>Tu próximo nivel empieza <span>con un Roadmap.</span></h2>
        <Zona />
        <div className="plan-cta">
          <p className="plan-sub">Recibí tu estrategia personalizada y los entregables para llevarla a la práctica.</p>
          <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="final" />
          <noscript><p className="nota">Para pedir tu Roadmap necesitás tener JavaScript activado en tu navegador.</p></noscript>
        </div>
      </section>
    </>
  );
}
