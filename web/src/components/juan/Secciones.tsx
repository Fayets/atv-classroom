import { CIFRAS, PORTADAS, PREGUNTAS } from "@/contenido/juan";
import { Cerebro } from "./Cerebro";
import { Capitulo, Cta, Flecha, Isotipo, MarcaJ } from "./piezas";

export function Hero() {
  return (
    <section className="juan-hero" id="inicio" aria-labelledby="hero-titulo">
      <div className="env">
        <div className="hero-ficha rotulo">
          <span>
            <i className="vivo" /> <b>Juan IA</b> · Powered by ATV
          </span>
          <span>Roadmap + entregables</span>
        </div>
        <div className="juan-hero-grilla">
          <div className="juan-promesa">
            <h1 id="hero-titulo">
              <span className="hero-intro">Te voy a dar un</span>
              <span className="hero-producto">
                Roadmap y<br />
                entregables
                <span className="trazo-oferta" aria-hidden="true">
                  <svg viewBox="0 0 400 18" fill="none">
                    <path d="M3 12C90 1 210 3 276 8s86 5 120-2" />
                  </svg>
                </span>
              </span>
              <span className="hero-intro hero-para">
                para escalar tu negocio a
              </span>
              <span className="hero-cifra">
                <span className="vh">US$10K, US$50K, US$100K o US$250K</span>
                <span className="gira" aria-hidden="true">
                  <span className="gira-mon">US$</span>
                  <span className="gira-ventana">
                    <span className="gira-medida">250K</span>
                    <span className="gira-pista">
                      {[...CIFRAS, CIFRAS[0]].map((c, i) => (
                        <span key={i}>{c}</span>
                      ))}
                    </span>
                  </span>
                </span>
              </span>
            </h1>
            <div className="hero-acciones">
              <Cta ubicacion="inicio" />
              <a className="hero-enlace" href="#entregables">
                Ver los entregables <Flecha />
              </a>
            </div>
          </div>
          <Cerebro />
        </div>
      </div>
      <div className="proceso-banda">
        <div className="env proceso">
          <span>Tu negocio</span>
          <i aria-hidden="true">
            <Flecha />
          </i>
          <span className="proceso-juan">
            <MarcaJ />
            Juan IA
          </span>
          <i aria-hidden="true">
            <Flecha />
          </i>
          <span>
            Roadmap <span className="proceso-mas">+</span> entregables
          </span>
        </div>
      </div>
    </section>
  );
}

function Portada({
  p,
  indice,
}: {
  p: (typeof PORTADAS)[number];
  indice: number;
}) {
  return (
    <article className={`libro-enlace libro-enlace--${p.id}`}>
      <span className={`libro libro--${p.id}`} aria-hidden="true">
        <span className="libro-pliegue" aria-hidden="true" />
        <span className="libro-cab rotulo">
          <span>ATV — Aumenta tu valor</span>
          <span>Entregable</span>
        </span>
        <span className="libro-texto">
          <span className="libro-rama">
            {p.id === "roadmap" && <MarcaJ />}
            {p.rama}
          </span>
          <span className="libro-titulo">
            {p.titulo.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        </span>
        <span className="libro-dibujo">
          <img
            src={`/img/portadas/${p.dibujo}`}
            alt=""
            width={p.ancho}
            height={p.alto}
            decoding="async"
            loading="lazy"
          />
        </span>
        <span className="libro-pie">
          <span>
            {p.id === "roadmap" ? (
              ""
            ) : (
              <>
                Por <b>Juan IA</b>
                <br />
                Para tu negocio
              </>
            )}
          </span>
          <Isotipo />
        </span>
      </span>
      <button
        type="button"
        className="libro-indice"
        data-accion={`entregable:${p.id}`}
        aria-haspopup="dialog"
      >
        <span id={`libro-${p.id}-nombre`}>
          <b>{String(indice + 1).padStart(2, "0")}</b>{" "}
          {p.id === "roadmap" ? "Tu Roadmap" : p.titulo.join(" ")}
        </span>
        <span className="libro-abrir">
          <span id={`libro-${p.id}-accion`}>Ver ejemplo</span>
          <Flecha />
        </span>
      </button>
    </article>
  );
}

export function Entregables() {
  return (
    <section
      className="seccion entregables"
      id="entregables"
      aria-labelledby="entregables-titulo"
    >
      <div className="env">
        <div className="entregables-cab" data-revelar="">
          <div>
            <Capitulo numero="01">Entregables</Capitulo>
            <h2 id="entregables-titulo">
              <span>No solo es un plan.</span>
              <em>Son entregables.</em>
            </h2>
          </div>
          <p className="mano">
            Tu Roadmap y entregables
            <br />
            se adaptan a tu negocio.
            <svg viewBox="0 0 160 48" fill="none" aria-hidden="true">
              <path d="M5 8c48 36 94 26 147 6m-18-6 20 5-12 17" />
            </svg>
          </p>
        </div>
        <div className="biblioteca" data-revelar="">
          <span className="biblioteca-num" aria-hidden="true">
            01—04
          </span>
          <div className="biblioteca-libros">
            {PORTADAS.map((p, i) => (
              <Portada key={p.id} p={p} indice={i} />
            ))}
          </div>
        </div>
        <div className="entregables-pie">
          <p>
            Ejemplos ilustrativos.
            <br />
            <span>Los tuyos se arman con tu negocio.</span>
          </p>
          <button
            className="enlace"
            type="button"
            data-accion="entregable:roadmap"
          >
            Explorar los ejemplos <Flecha />
          </button>
          <Cta ubicacion="entregables" />
        </div>
      </div>
    </section>
  );
}

export function Preguntas() {
  return (
    <section
      className="seccion preguntas"
      id="preguntas"
      aria-labelledby="faq-titulo"
    >
      <div className="env faq-grilla">
        <div className="faq-fijo" data-revelar="">
          <Capitulo numero="02">Preguntas</Capitulo>
          <h2 id="faq-titulo" className="d2">
            Preguntas
            <br />
            <em>frecuentes.</em>
          </h2>
        </div>
        <div className="faq" data-revelar="">
          {PREGUNTAS.map(([q, a], i) => (
            <details key={q} name="faq">
              <summary>
                <span className="faq-n" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="faq-q">{q}</span>
                <span className="faq-mas" aria-hidden="true" />
              </summary>
              <div className="faq-respuesta">
                <p>{a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Final() {
  return (
    <section
      className="seccion juan-final oscura"
      id="tu-roadmap"
      aria-labelledby="final-titulo"
    >
      <div className="env">
        <Capitulo numero="03">Tu Roadmap</Capitulo>
        <div className="final-composicion">
          <h2 id="final-titulo">
            Tu Roadmap.
            <br />
            <span>Tus entregables.</span>
          </h2>
          <div className="final-accion">
            <svg
              className="final-flecha"
              viewBox="0 0 180 110"
              fill="none"
              aria-hidden="true"
            >
              <path d="M10 20c60 3 52 72 147 60M135 62l25 18-25 20" />
            </svg>
            <p>
              Personalizados para
              <br />
              escalar tu negocio.
            </p>
            <Cta ubicacion="final" claro />
          </div>
        </div>
        <p className="sin-js">
          Para pedir tu Roadmap necesitás tener JavaScript activado en tu
          navegador.
        </p>
        <div className="final-firma">
          <span>
            <MarcaJ />
            Juan IA
          </span>
          <span>Powered by ATV</span>
        </div>
      </div>
    </section>
  );
}

export function Pie() {
  return (
    <footer className="juan-pie">
      <div className="env">
        <a href="#inicio" aria-label="Aumenta tu valor, volver al inicio">
          <img
            src="/logo/aumenta-tu-valor-negro.svg"
            alt="Aumenta tu valor"
            width={86}
            height={30}
            loading="lazy"
          />
        </a>
        <span>Juan IA · ATV</span>
        <a href="/terminos/">
          Términos y privacidad <span aria-hidden="true">↗</span>
        </a>
      </div>
    </footer>
  );
}
