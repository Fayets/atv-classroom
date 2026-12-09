import { PREGUNTAS } from "@/contenido/copy";
import { BotonCta } from "./piezas";

/* 09 · Preguntas frecuentes: renglones finos con "+", <details> nativo (accesible y sin JS). Respuestas cortas, con los
   entregables de la sección 04 (diagnóstico, Roadmap y cuadernos) desde el 09/12. */
export function Preguntas() {
  return (
    <section className="seccion seccion--clara preguntas" aria-labelledby="preguntas-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="preguntas-titulo">Respuestas directas,<span className="tenue"> antes de empezar.</span></h2>
        <div className="faq revelar">
          {PREGUNTAS.map(([p, r]) => (
            <details key={p} className="faq-item">
              <summary><span>{p}</span><span className="faq-mas" aria-hidden="true" /></summary>
              <p>{r}</p>
            </details>
          ))}
        </div>
        <div className="cta-fila revelar"><BotonCta donde="preguntas" variante="oscuro" /></div>
      </div>
    </section>
  );
}
