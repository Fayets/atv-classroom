import { CIFRAS, PORTADAS, PREGUNTAS } from "@/contenido/juan";
import { Cerebro } from "./Cerebro";
import { CintaProceso } from "./CintaProceso";
import { RoadmapVisual } from "./RoadmapVisual";
import { Capitulo, Cta, Flecha, Isotipo, MarcaJ } from "./piezas";

export function Hero() {
  return (
    <section className="juan-hero" id="inicio" aria-labelledby="hero-titulo">
      <div className="env">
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
      <CintaProceso />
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
        <span className="libro-ejemplo">Ejemplo</span>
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
      className="seccion juan-final juan-final--editorial oscura"
      id="tu-roadmap"
      aria-labelledby="final-titulo"
    >
      <div className="env">
        <Capitulo numero="03">Tu Roadmap</Capitulo>
        <div className="roadmap-cierre">
          <div className="roadmap-cierre-copy">
            <h2 id="final-titulo">
              Tu Roadmap.
              <br />
              <span>Tus entregables.</span>
            </h2>
            <p>Personalizados para escalar tu negocio.</p>
            <Cta ubicacion="final" claro />
            <svg
              className="roadmap-trazo"
              viewBox="0 0 180 110"
              fill="none"
              aria-hidden="true"
            >
              <path d="M10 20c60 3 52 72 147 60M135 62l25 18-25 20" />
            </svg>
          </div>
          <RoadmapVisual />
        </div>
        <p className="sin-js">
          Para pedir tu Roadmap necesitás tener JavaScript activado en tu
          navegador.
        </p>
      </div>
    </section>
  );
}

export function Pie() {
  return (
    <footer className="pie">
      <div className="env">
        <a
          className="pie-logo"
          href="#inicio"
          aria-label="Aumenta tu valor, volver al inicio"
        >
          <img
            src="/logo/aumenta-tu-valor-negro.svg"
            alt="Aumenta tu valor"
            width={132}
            height={44}
            loading="lazy"
          />
        </a>
        <div className="pie-medio">
          <b>JUAN IA</b> · Hecho por el equipo de ATV · 2026
        </div>
        <nav aria-label="Pie">
          <a href="#tu-roadmap">Contacto</a>
          <a href="/terminos/">Términos y privacidad</a>
        </nav>
      </div>
    </footer>
  );
}
