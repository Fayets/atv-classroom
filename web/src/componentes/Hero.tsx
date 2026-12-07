import { CIFRAS } from "@/contenido/copy";
import { CifraRotativa } from "./CifraRotativa";
import { BotonCta } from "./piezas";

/* 01 · Hero. La promesa aprobada en cuatro renglones, todos del mismo tamaño (pedido 07/12): "Te voy a dar un" ·
   "Roadmap y entregables" (destacado: blanco y más grueso) · "para escalar tu negocio a" · la cifra en rojo, que gira
   como un dado. Sin sello ni tiempo de entrega (pedido del dueño, 07/12). */
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <div className="hero-luz" aria-hidden="true" />
      <div className="env hero-env">
        <h1 className="hero-titulo" id="hero-titulo">
          <span className="hero-l1">Te voy a dar un</span>
          <span className="hero-oferta">Roadmap y entregables</span>
          <span className="hero-l1">para escalar tu negocio a</span>
          <CifraRotativa cifras={CIFRAS} />
        </h1>
        <div className="hero-cta">
          <BotonCta donde="hero" />
        </div>
      </div>
    </section>
  );
}
