import { Formulario } from "./Formulario";

/* 03 · El formulario, temprano y embebido (como la postulación de la referencia). Es el destino de TODOS los botones.
   El título no dice cuántas preguntas son (pedido del dueño, 08/12: "20 preguntas suena a mucho"): dice que el
   Roadmap llega en 1 minuto, con los entregables. */
export function SeccionFormulario() {
  return (
    <section className="seccion seccion--noche sec-form" id="roadmap" aria-labelledby="form-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="form-titulo">Armemos tu Roadmap.<span className="tenue"> Te lo envío en 1 minuto.</span></h2>
        <p className="sec-form-extra revelar" style={{ ["--d" as string]: "0.05s" }}>+ Entregables para ejecutar <b>YA</b></p>
        <div className="sec-form-tarjeta revelar" style={{ ["--d" as string]: "0.08s" }}>
          <Formulario />
        </div>
      </div>
    </section>
  );
}
