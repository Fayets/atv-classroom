import { ROADMAP } from "@/contenido/muestras";
import { Flecha, MarcaJ } from "./piezas";

/* Extracto visual del mismo material que ya abre el visor. No agrega etapas ni modifica la muestra. */
export function RoadmapVisual() {
  return (
    <figure className="roadmap-objeto">
      <div className="roadmap-laminas" aria-hidden="true">
        <div className="roadmap-hoja-atras">
          <span>Juan IA</span>
          <img
            src="/img/portadas/roadmap.svg"
            alt=""
            width={540}
            height={330}
            loading="lazy"
          />
        </div>
        <div className="roadmap-hoja">
          <div className="roadmap-hoja-cab">
            <span>
              <MarcaJ />
              Juan IA
            </span>
            <span>Ejemplo</span>
          </div>
          <div className="roadmap-hoja-titulo">
            <span>{ROADMAP.titulo}</span>
            <b>{ROADMAP.horizonte}</b>
          </div>
          <div className="roadmap-calendario">
            {ROADMAP.semanas.map((s) => (
              <div className="roadmap-semana" key={s.n}>
                <span className="roadmap-semana-num">0{s.n}</span>
                <div>
                  <small>Semana {s.n}</small>
                  <b>{s.foco}</b>
                  <div className="roadmap-casillas">
                    {s.tareas.map((t) => (
                      <span key={t.dia}>
                        <i className={t.hecho ? "hecha" : ""}>
                          {t.hecho ? "✓" : ""}
                        </i>
                        {t.dia}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="roadmap-hoja-pie">
            <span>{ROADMAP.palancas}</span>
            <span>Roadmap + entregables</span>
          </div>
        </div>
      </div>
      <figcaption>
        <button
          type="button"
          data-accion="entregable:roadmap"
          aria-haspopup="dialog"
        >
          <span>
            Tu Roadmap <small>Ejemplo ilustrativo</small>
          </span>
          <Flecha />
        </button>
      </figcaption>
    </figure>
  );
}
