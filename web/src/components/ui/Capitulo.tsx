import type { ReactNode } from "react";
import { Titular } from "./piezas";

/* Apertura de capítulo: el numeral enorme y calado, el tema en monoespaciada y el titular por renglones. */
export function Capitulo({ num, izq, der, lineas, lead, id }: { num: string; izq: ReactNode; der: ReactNode; lineas: ReactNode[]; lead: ReactNode; id: string }) {
  return (
    <header className="capitulo">
      <span className="num" aria-hidden="true">{num}</span>
      <div className="cab">
        <span className="rotulo"><span>{izq}</span><span>{der}</span></span>
        <Titular id={id} className="d2" lineas={lineas} />
        <p className="lead" data-r="sube">{lead}</p>
      </div>
    </header>
  );
}

/* Rótulo de una función: "Equipo · Tu equipo a medida". */
export function FxRotulo({ area, nombre }: { area: string; nombre: string }) {
  return <span className="rotulo"><b>{area}</b> · {nombre}</span>;
}
