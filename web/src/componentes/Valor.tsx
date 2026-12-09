import { Balanza } from "./Balanza";
import { BotonCta } from "./piezas";

/* 07 · Valor (lenguaje de la referencia 4, la balanza), sin precios ni garantías ni tiempos.
   Tu negocio → Juan IA → tus entregables (diagnóstico, Roadmap y cuadernos, los de la sección 04): lo que das en un
   platillo, lo que recibís en el otro y Juan IA es el punto de apoyo. La balanza se mueve con cada entregable que cae (ver Balanza.tsx). */
export function Valor() {
  return (
    <section className="seccion seccion--clara valor" aria-labelledby="valor-titulo">
      <div className="env">
        <h2 className="titulo revelar" id="valor-titulo">Lo que das.<span className="tenue"> Lo que recibís.</span></h2>
        <Balanza />
        <div className="cta-fila revelar"><BotonCta donde="valor" variante="oscuro" /></div>
      </div>
    </section>
  );
}
