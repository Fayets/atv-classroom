"use client";
import { REFERENTES } from "@/contenido/juan";
import { Foto } from "@/components/ui/Foto";
import { Cerrar, Cta } from "./piezas";

export function Conocimiento({ alCerrar }: { alCerrar: () => void }) {
  return (
    <div className="conocimiento-panel">
      <header className="capa-cab">
        <p className="rotulo">Juan IA · Conocimiento</p>
        <button
          type="button"
          className="capa-cerrar"
          onClick={alCerrar}
          aria-label="Cerrar"
        >
          <Cerrar />
        </button>
      </header>
      <div className="conocimiento-cuerpo">
        <div className="conocimiento-apertura">
          <h2 id="capa-titulo">
            El conocimiento
            <br />
            detrás de Juan IA
          </h2>
          <figure className="conocimiento-foto">
            <Foto
              src="/img/juan-trabajando.jpg"
              alt="Juan trabajando de noche frente a sus pantallas"
              width={940}
              height={1253}
              sizes="(max-width: 560px) 100vw, 300px"
            />
          </figure>
        </div>
        <section className="fuente-detalle">
          <p className="rotulo">
            <b>01</b> Experiencia propia
          </p>
          <h3>
            +3M<span>USD</span>
          </h3>
          {/* espacio que no corta: "+220k" y "USD" nunca quedan en renglones distintos */}
          <p>
            Generados con mi marca personal, que hoy factura +220k&nbsp;USD al
            mes.
          </p>
        </section>
        <section className="fuente-detalle fuente-detalle--derecha">
          <p className="rotulo">
            <b>02</b> Conocimiento adquirido
          </p>
          <h3>
            +285k<span>USD</span>
          </h3>
          <p>Invertidos en formación y conocimiento especializado.</p>
          <div className="referentes-panel">
            {REFERENTES.map((r) => (
              <a
                key={r.nombre}
                href={r.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${r.nombre} en Instagram (se abre en otra pestaña)`}
              >
                <figure>
                  <img
                    src={`/img/referentes/${r.foto}.webp`}
                    alt=""
                    width={64}
                    height={64}
                    decoding="async"
                    loading="lazy"
                  />
                  <figcaption>{r.nombre}</figcaption>
                </figure>
              </a>
            ))}
          </div>
          <p className="fuente-aclara">
            Formaciones de So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy
            Miner, compradas por ATV. Nombrarlos no implica que participen en
            Juan IA ni que lo respalden.
          </p>
        </section>
        <section className="fuente-detalle">
          <p className="rotulo">
            <b>03</b> Resultados con clientes
          </p>
          <h3>
            +20M<span>USD</span>
          </h3>
          <p>Generados para clientes en más de 225 negocios.</p>
        </section>
        <div
          className="llamadas-panel"
          aria-label="Capturas de llamadas de trabajo del equipo de ATV"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <img
              key={n}
              src={`/img/v/llamada-${n}-480.webp`}
              alt={`Captura de una llamada de trabajo, imagen ${n}`}
              width={480}
              height={270}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <div className="conocimiento-cierre">
          <p>
            Todo ese conocimiento,
            <br />
            aplicado a tu negocio.
          </p>
          <Cta ubicacion="panel-conocimiento" corto />
        </div>
      </div>
    </div>
  );
}
