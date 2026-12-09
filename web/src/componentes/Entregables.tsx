import { SECCION_ENTREGABLES as S } from "@/contenido/entregables";
import { BotonCta } from "./piezas";
import { Pila } from "./entregables/Pila";
import { Diagnostico } from "./entregables/Diagnostico";
import { Roadmap } from "./entregables/Roadmap";
import { Cuadernos } from "./entregables/Cuadernos";

/* 04 · "No solo es un plan. Son entregables." Lo que Juan IA entrega de verdad según el Loom del producto (09/12), en el
   orden del producto: diagnóstico → Roadmap → cuadernos. Cada entregable es un panel a pantalla completa y a todo el
   ancho que se apila al bajar (Pila.tsx, el efecto de LANDING-02). Poco texto: un título y una línea por panel; el
   producto vende (pedido del dueño, 09/12: "menos texto y ruido visual"). Los datos del caso están en
   contenido/entregables.ts. El tablero interno del equipo NO se muestra: no es parte de lo que recibe el cliente. */
const PANELES = [
  { id: "dx", parte: S.partes.diagnostico, Vista: Diagnostico },
  { id: "rm", parte: S.partes.roadmap, Vista: Roadmap },
  { id: "cd", parte: S.partes.cuadernos, Vista: Cuadernos },
] as const;

export function Entregables() {
  return (
    <section className="seccion seccion--clara entregables" aria-labelledby="entregables-titulo">
      <div className="env">
        <h2 className="titulo titulo--dos revelar" id="entregables-titulo">
          <span className="titulo-chico">{S.chico}</span>
          <span className="rojo">{S.rojo}</span>
        </h2>
        <p className="bajada revelar">{S.bajada}</p>
      </div>

      <Pila>
        {PANELES.map(({ id, parte, Vista }, i) => (
          <li key={id} className={`en-panel en-panel--${id}`} style={{ ["--i" as string]: i }} aria-labelledby={`en-h-${id}`}>
            <div className={`env en-parte en-parte--${id}`}>
              <div className="en-tx" data-anima>
                <p className="en-n"><span className="num">{parte.n}</span>{parte.rotulo}</p>
                <h3 className="en-h" id={`en-h-${id}`}>{parte.titulo}</h3>
                <p className="en-p">{parte.texto}</p>
              </div>
              <div className="en-vista"><Vista /></div>
            </div>
          </li>
        ))}
      </Pila>

      <div className="env cta-fila revelar"><BotonCta donde="entregables" variante="oscuro" /></div>
    </section>
  );
}
