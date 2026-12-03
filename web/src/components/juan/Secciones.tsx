import { CIFRAS, PORTADAS, PREGUNTAS } from "@/contenido/juan";
import { Cerebro } from "./Cerebro";
import { CintaProceso } from "./CintaProceso";
import { Formulario } from "./Formulario";
import { PilaEntregables } from "./PilaEntregables";
import { Capitulo, Cta, Flecha, Isotipo, MarcaJ } from "./piezas";

/* Dirección de arte (rediseño 03/12/2026): "la lámina viva". La página es un atlas impreso en papel hueso; el cerebro,
   su lámina central, dibujado en tinta. Un hilo rojo recorre todo: las líneas que llevan cada fuente al cerebro, las
   flechas de la cinta, el documento destacado de los entregables y el avance de Tu Roadmap. Ver CONTEXTO.md. */

export function Hero() {
  return (
    <section className="juan-hero" id="inicio" aria-labelledby="hero-titulo">
      <div className="env juan-hero-grilla">
        <div className="juan-promesa">
          <h1 id="hero-titulo" className="hero-promesa">
            <span className="hero-linea hero-intro">Te voy a dar un</span>{" "}
            <span className="hero-linea hero-producto">
              Roadmap y entregables
              <span className="trazo-oferta" aria-hidden="true">
                <svg viewBox="0 0 400 18" fill="none">
                  <path d="M3 12C90 1 210 3 276 8s86 5 120-2" />
                </svg>
              </span>
            </span>{" "}
            <span className="hero-linea hero-intro">
              para escalar tu negocio
            </span>{" "}
            <span className="hero-linea hero-intro">
              a{" "}
              <span className="hero-cifra">
                <span className="vh">10k, 50k, 100k o 250k USD</span>
                <span className="gira" aria-hidden="true">
                  <span className="gira-ventana">
                    <span className="gira-medida">250k USD</span>
                    <span className="gira-pista">
                      {[...CIFRAS, CIFRAS[0]].map((c, i) => (
                        <span key={i}>{c}</span>
                      ))}
                    </span>
                  </span>
                </span>
              </span>
            </span>
          </h1>
          <div className="hero-acciones">
            <Cta ubicacion="inicio" />
          </div>
        </div>
        <Cerebro />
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
    <article
      className={`libro-enlace libro-enlace--${p.id}`}
      style={{ "--i": indice } as React.CSSProperties}
    >
      <span className={`libro libro--${p.id}`} aria-hidden="true">
        <span className="libro-pliegue" />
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
      {/* el botón cubre todo el documento (::after): tocar la portada o su rótulo abre el visor */}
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
        <Flecha />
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
          <Capitulo numero="01">Entregables</Capitulo>
          <h2 id="entregables-titulo">
            <span>No solo es un plan.</span>
            <em>Son entregables.</em>
          </h2>
        </div>
        <div className="biblioteca" data-revelar="">
          {/* la nota va escrita sobre la mesa, encima de los entregables, y su flecha termina justo arriba de ellos */}
          <p className="mano">
            <span>
              Tu Roadmap y entregables
              <br />
              se adaptan a tu negocio.
            </span>
            <svg viewBox="0 0 70 80" fill="none" aria-hidden="true">
              <path d="M52 4c10 22 4 46-32 68m11.9-1.2L20 72l5-10.9" />
            </svg>
          </p>
          {/* en el celular, una pila que se arma al scrollear (ver PilaEntregables) */}
          <PilaEntregables>
            {PORTADAS.map((p, i) => (
              <Portada key={p.id} p={p} indice={i} />
            ))}
          </PilaEntregables>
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
          <h2 id="faq-titulo">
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
        <div className="roadmap-conversion">
          <header className="roadmap-conversion-cab">
            {/* tabIndex -1: recibe el foco cuando una CTA de un panel trae a la persona hasta acá */}
            <h2 id="final-titulo" tabIndex={-1}>
              Tu Roadmap.
              <br />
              <span>Tus entregables.</span>
            </h2>
            <p>Personalizados para escalar tu negocio.</p>
          </header>
          <div className="roadmap-formulario">
            <Formulario lugar="pagina" />
          </div>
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
      {/* la firma, como la marca del encabezado: ATV | Juan IA · Hecho por el equipo de ATV · 2026 (pedido del dueño) */}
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
        <span className="pie-sep" aria-hidden="true" />
        <img
          className="pie-juan"
          src="/logo/juan-ia.svg"
          alt="Juan IA"
          width={30}
          height={30}
          loading="lazy"
        />
        <p className="pie-medio">
          <span className="pie-punto" aria-hidden="true">
            ·
          </span>
          Hecho por el equipo de ATV · 2026
        </p>
        <nav aria-label="Pie">
          <a href="/terminos/">Términos y privacidad</a>
        </nav>
      </div>
    </footer>
  );
}
