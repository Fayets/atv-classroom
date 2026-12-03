import { Flecha, MarcaJ } from "./piezas";
import { MesaEntregables } from "./MesaEntregables";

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
// tu negocio → Juan IA → Roadmap + entregables (en PC debajo del cerebro; en el celular, debajo de la promesa)
const Proceso = ({ clase }: { clase: string }) => (
  <p className={`hero-proceso ${clase}`}><span>Tu negocio</span><i aria-hidden="true" /><span className="hp-juan">Juan IA</span><i aria-hidden="true" /><b>Roadmap + entregables</b></p>
);

// la cifra que cambia: 10K → 50K → 100K → 250K. La primera se ve sin JS y con movimiento reducido.
// cada cifra lleva su "USD": así el espacio entre el número y "USD" es siempre el mismo (antes la ventana medía lo que
// la cifra más ancha y con "10k" o "50k" quedaba un hueco antes de "USD")
const CIFRAS = ["10k USD", "50k USD", "100k USD", "250k USD"];

// referentes: fotos reales que pasó el dueño (2026-12-02), recortadas a 128 px en public/img/referentes/.
// Si falta una foto, se ven las iniciales (nunca retratos inventados).
const REFERENTES: { nombre: string; ini: string; foto?: string }[] = [
  { nombre: "So Wei Goh", ini: "SG", foto: "/img/referentes/sg.webp" },
  { nombre: "Jeremy Haynes", ini: "JH", foto: "/img/referentes/jh.webp" },
  { nombre: "Nik Setting", ini: "NS", foto: "/img/referentes/ns.webp" },
  { nombre: "Jeremy Miner", ini: "JM", foto: "/img/referentes/jm.webp" },
];

// Preguntas frecuentes (refinamiento comercial 02/12): una objeción por pregunta, respuestas de una línea.
// Sin el tiempo de entrega (decisión del dueño, 02/12: es cierto, pero no hace falta decirlo). El paso siguiente lo completa ATV.
const PREGUNTAS: [string, string][] = [
  ["¿Qué voy a recibir?", "Un Roadmap personalizado y los entregables que tu negocio necesita para avanzar."],
  ["¿Es otro plan genérico de IA?", "No. Juan IA analiza tu negocio, su situación actual y tus objetivos para armar materiales adaptados a vos."],
  ["¿Sirve para mi negocio?", "Tu Roadmap se adapta a lo que vendés, a cuánto facturás hoy y al objetivo que querés alcanzar."],
  ["¿Qué pasa después?", "Te indicamos los próximos pasos disponibles según la situación de tu negocio."],
];

/* ---------- Escena 02: las portadas de los entregables (pedido del dueño, 02/12) ----------
   Como las portadas de los módulos del Classroom: cada entregable lleva la portada de la rama a la que pertenece (el
   mismo dibujo, recortado de esa portada) con su nombre encima. El Roadmap no tiene rama propia: su dibujo es nuevo, en
   el mismo trazo. No se explica el contenido (la idea es dar misterio), así que no hay "Ver completo" ni datos de ejemplo. */
type DatosPortada = { id: string; titulo: string[]; rama: string; dibujo: string; ancho: number; alto: number; logo?: "instagram" | "juan"; sinFirma?: boolean };
// sinFirma: el Roadmap no lleva "Por Juan IA · Para tu negocio" (pedido del dueño, 02/12); solo el isotipo
const PORTADAS: DatosPortada[] = [
  { id: "roadmap", titulo: ["Tu", "Roadmap"], rama: "Juan IA", dibujo: "/img/portadas/roadmap.svg", ancho: 540, alto: 330, logo: "juan", sinFirma: true },
  { id: "setting", titulo: ["Script de", "setting"], rama: "Sales", dibujo: "/img/portadas/sales.webp", ancho: 510, alto: 370 },
  { id: "oferta", titulo: ["Oferta"], rama: "Advantage", dibujo: "/img/portadas/advantage.webp", ancho: 540, alto: 295 },
  { id: "perfil", titulo: ["Perfil", "optimizado"], rama: "Marketing", dibujo: "/img/portadas/marketing.webp", ancho: 540, alto: 290, logo: "instagram" },
];

// El isotipo "Ø" de ATV (Brand System): dos piezas en L inclinadas, del color del texto.
const Isotipo = () => (
  <svg className="pt-iso" viewBox="0 0 205 281" fill="currentColor" aria-hidden="true">
    <path d="M0 71 L80 0 L185 0 L130 59 L69 103 L69 220 L9 281 L0 281 Z" />
    <path d="M191 0 L205 0 L205 211 L127 281 L15 281 L75 222 L136 183 L136 61 Z" />
  </svg>
);

// El ícono de Instagram (la cámara sobre el degradé de la marca), dibujado acá para no depender de archivos de afuera.
const LogoInstagram = () => (
  <svg className="pt-logo pt-logo--ig" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="ig-degrade" cx="0.28" cy="1.05" r="1.25">
        <stop offset="0" stopColor="#feda75" />
        <stop offset="0.28" stopColor="#fa7e1e" />
        <stop offset="0.52" stopColor="#d62976" />
        <stop offset="0.76" stopColor="#962fbf" />
        <stop offset="1" stopColor="#4f5bd5" />
      </radialGradient>
    </defs>
    <rect width="64" height="64" rx="15" fill="url(#ig-degrade)" />
    <rect x="13" y="13" width="38" height="38" rx="11" fill="none" stroke="#fff" strokeWidth="4.4" />
    <circle cx="32" cy="32" r="9" fill="none" stroke="#fff" strokeWidth="4.4" />
    <circle cx="43.4" cy="20.6" r="2.8" fill="#fff" />
  </svg>
);

function Portada({ p }: { p: DatosPortada }) {
  return (
    <article className={`portada portada--${p.id}`} aria-label={`${p.titulo.join(" ")}. Entregable de ${p.rama}`}>
      <div className="pt-in">
        <p className="pt-cab" aria-hidden="true"><span>ATV — Aumenta tu valor</span><span>Entregable</span></p>
        <div className="pt-texto">
          <span className="pt-rama">{p.logo === "juan" && <img className="pt-rama-logo" src="/logo/juan-ia.svg" alt="" width={20} height={20} decoding="async" />}{p.rama}</span>
          <h3 className="pt-titulo">{p.titulo.map((l) => <span key={l}>{l}</span>)}</h3>
        </div>
        <div className="pt-dibujo" aria-hidden="true">
          <img src={p.dibujo} alt="" width={p.ancho} height={p.alto} decoding="async" loading="lazy" />
          {p.logo === "instagram" && <LogoInstagram />}
        </div>
        <p className="pt-pie" aria-hidden="true">{p.sinFirma ? <span /> : <span>Por <b>Juan IA</b><br />Para tu negocio</span>}<Isotipo /></p>
      </div>
    </article>
  );
}

export function Paneles() {
  return (
    <>
      {/* 01 · Inicio: la promesa, la cifra que cambia, el tiempo y el botón. Al costado (abajo en el celular), el
          cerebro con sus tres fuentes de conocimiento entrando. */}
      <section className="est est--inicio" data-est="0" id="e-inicio" aria-labelledby="t-inicio">
        <div className="est-texto">
          {/* En PC la píldora del proceso va acá, en el lugar del sello (pedido del dueño, 03/12); el sello queda para el
              modo lectura y sin JS. En el celular no se ve ninguno de los dos acá (la píldora va debajo de la promesa). */}
          <p className="sello"><MarcaJ /><span className="rotulo"><b>Juan IA</b> · Powered by ATV</span></p>
          <Proceso clase="hero-proceso--pc" />
          {/* la promesa como una frase normal, toda del mismo tamaño (pedido del superior del dueño, 03/12); la cifra
              sigue girando, en rojo, con su "USD" ("250k USD") */}
          <h1 id="t-inicio" className="t-hero t-promesa" tabIndex={-1}>
            Te voy a dar un Roadmap y entregables para escalar tu negocio a{" "}
            <span className="hero-cifra">
              <span className="vh">10k, 50k, 100k o 250k USD</span>
              <span className="gira" aria-hidden="true">
                <span className="gira-ventana">
                  <span className="gira-medida">{CIFRAS.map((c) => <span key={c}>{c}</span>)}</span>
                  <span className="gira-pista">{[...CIFRAS, CIFRAS[0]].map((c, i) => <span key={i}>{c}</span>)}</span>
                </span>
              </span>
            </span>
          </h1>
          {/* En PC el botón va acá, debajo de la promesa. En el celular parado (pedido del dueño, 02/12) se cambian de
              lugar: acá va "Tu negocio → Juan IA → …" y el botón baja al final, debajo del cerebro. Cada uno existe dos
              veces y el CSS muestra solo el que corresponde (el otro queda con display: none, fuera del lector). */}
          <div className="cta-fila cta-fila--pc">
            <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="inicio" />
          </div>
          <Proceso clase="hero-proceso--movil" />
        </div>

        <div className="hero-mapa">
          <ul className="nodos" aria-label="El conocimiento detrás de Juan IA">
            <li className="nodo-zona" aria-hidden="true"><Zona /></li>
            <li className="nodo nodo--yo">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-propia">
                <span className="nodo-marca nodo-foto" aria-hidden="true"><img src="/img/juan-avatar.webp" alt="" width={96} height={96} decoding="async" /></span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+3M{" "}<span className="mon mon--usd">USD</span></span>
                  <span className="nodo-tx"><span className="tx-l">Generados con mi marca personal</span><span className="tx-c">Con mi marca</span></span>
                </span>
              </button>
            </li>
            <li className="nodo nodo--dinero">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-referentes">
                <span className="nodo-marca nodo-caras" aria-hidden="true">
                  {REFERENTES.map((r) => <i key={r.ini} title={r.nombre}>{r.foto ? <img src={r.foto} alt="" width={64} height={64} decoding="async" loading="lazy" /> : r.ini}</i>)}
                </span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+285k{" "}<span className="mon mon--usd">USD</span></span>
                  <span className="nodo-tx"><span className="tx-l">Invertidos en conocimiento</span><span className="tx-c">En conocimiento</span></span>
                  <span className="nodo-nombres">{REFERENTES.map((r) => r.nombre).join(" · ")}</span>
                </span>
              </button>
            </li>
            <li className="nodo nodo--clientes">
              <button type="button" className="nodo-btn" data-accion="panel:conocimiento" data-cta="nodo-clientes">
                {/* una llamada real con clientes (miniatura chica: los nombres no se leen; el original queda en
                    public/captura-llamadas, que no se sube) */}
                <span className="nodo-marca nodo-llamada" aria-hidden="true">
                  <img src="/img/llamada-clientes.webp" alt="" width={240} height={102} loading="eager" decoding="async" />
                </span>
                <span className="nodo-datos">
                  <span className="nodo-cifra">+20M{" "}<span className="mon mon--usd">USD</span></span>
                  <span className="nodo-tx"><span className="tx-l">Generados para clientes<span className="nodo-mas"> · +225 negocios</span></span><span className="tx-c">Para clientes</span></span>
                </span>
              </button>
            </li>
          </ul>
          <div className="cta-fila cta-fila--movil">
            <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="inicio" />
          </div>
        </div>
      </section>

      {/* 02 · Entregables: la portada del Roadmap al centro y tres portadas de entregables alrededor (en el celular, una debajo de la otra) */}
      <section className="est est--entregables" data-est="1" id="e-entregables" aria-labelledby="t-entregables">
        <div className="est-texto">
          <Rotulo n="02">Entregables</Rotulo>
          <h2 id="t-entregables" className="t-est" tabIndex={-1}>
            <span className="t-est-previo">No solo es un plan.</span>{" "}
            <span className="rojo">Son entregables.</span>
          </h2>
        </div>
        {/* en el celular parado, las portadas se apilan al scrollear (MesaEntregables → ScrollStack) */}
        <MesaEntregables
          portadas={PORTADAS.map((p) => <Portada key={p.id} p={p} />)}
          pie={
            <div className="mesa-pie">
              <p>Tu Roadmap y entregables se adaptan a tu negocio.</p>
              <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="entregables" />
            </div>
          }
        />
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
        <h2 id="t-plan" className="t-final" tabIndex={-1}>Tu Roadmap. <span>Tus entregables.</span></h2>
        <Zona />
        <div className="plan-cta">
          <p className="plan-sub">Personalizados para escalar tu negocio.</p>
          <Boton texto="Quiero mi Roadmap y entregables" corto="Quiero mi Roadmap" ubicacion="final" />
          <noscript><p className="nota">Para pedir tu Roadmap necesitás tener JavaScript activado en tu navegador.</p></noscript>
        </div>
      </section>
    </>
  );
}
