import { TOTAL_PREGUNTAS } from "@/contenido/formulario";
import { Formulario } from "./Formulario";

/* 03 · El formulario, temprano y embebido (como la postulación de la referencia). Es el destino de TODOS los botones. */
export function SeccionFormulario() {
  return (
    <section className="seccion seccion--noche sec-form" id="roadmap" aria-labelledby="form-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="form-titulo">Armemos tu Roadmap.<span className="tenue"> Son {TOTAL_PREGUNTAS} preguntas.</span></h2>
        <div className="sec-form-tarjeta revelar" style={{ ["--d" as string]: "0.08s" }}>
          <Formulario />
        </div>
      </div>
    </section>
  );
}
