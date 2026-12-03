import { Titular, Mano, Sello } from "@/components/ui/piezas";
import { Toasts } from "@/components/demos/Toasts";
import { HeroMeta, HeroCta, HeroCoreografia } from "./HeroVivo";
import { Foto } from "@/components/ui/Foto";
import { preload } from "react-dom";
import { VARIANTES } from "@/contenido/imagenes";

const PEDIDOS = [
  "Buscame qué videos de mi nicho la rompieron este mes",
  "Armame la semana de contenido para empujar la clase del jueves",
  "Editame este video con mi estilo",
  "¿Qué anuncio está quemado?",
  "Mostrame qué le funciona a mi competencia",
  "Calificá los DMs de hoy",
  "Armá la landing y dejámela publicada",
  "Cuando comenten CLASE, mandales el link",
];

/* HERO. Composición editorial: el titular enorme a la izquierda y la foto del equipo fundida con el fondo a la
   derecha (en el celular, arriba de todo), con el sello de aprobación estampado encima y la nota a mano del equipo.
   Atrás, "24/7" gigante y calado se corre con el scroll. Abajo, la cinta de pedidos cruza la página. */
export function Hero() {
  // La foto del hero es lo más grande de la primera pantalla (LCP): se pide en AVIF y del ancho justo, con prioridad
  // alta, apenas llega el HTML (sin esperar a que el navegador lea el <picture>).
  preload("/img/v/equipo-atv-940.avif", { as: "image", type: "image/avif", fetchPriority: "high", imageSrcSet: VARIANTES["equipo-atv"].map((a) => `/img/v/equipo-atv-${a}.avif ${a}w`).join(", "), imageSizes: "(max-width: 860px) 100vw, 46vw" });
  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <HeroCoreografia />
      <div className="env">
        <div className="hero-meta rotulo">
          <span><span className="vivo" /> <b>ATV Leverage</b> · El equipo de IA de ATV</span>
          <HeroMeta />
        </div>

        <div className="hero-grilla">
          <div className="hero-texto">
            <Titular
              como="h1"
              id="hero-titulo"
              className="d1"
              d={0.1}
              lineas={["Armé un equipo", "de growth que", "trabaja 24/7.", <em key="e" className="hero-tuyo">Y ahora es tuyo.<svg viewBox="0 0 420 26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true" data-dibujar="" data-d="1.2"><path d="M6 17c64-9 150-13 230-9s118 7 176 1" /></svg></em>]}
            />
            <p className="lead hero-lead">17 agentes de IA en 4 áreas: marketing, ventas, clientes y sistemas. Cada uno aprendió de la persona de mi equipo que hace ese trabajo. Investigan, escriben, editan, pautan y califican tus leads. Vos aprobás lo que sale.</p>
            <div className="hero-ctas">
              <HeroCta />
              <a className="enlace" href="#equipo">Ver todo lo que hace</a>
            </div>
          </div>

          <div className="hero-foto">
            <div className="marco">
              <Foto src="/img/equipo-atv.jpg" alt="Franco, Lucas y Juan, el equipo de ATV, frente al ventanal de la oficina" width={940} height={1253} sizes="(max-width: 860px) 100vw, 46vw" prioridad />
            </div>
            <Toasts className="hero-toasts" inicio={0} cada={3400} max={1} />
            <Sello uid="sello-hero" />
            <Mano trazo="subraya" className="hero-nota" d={1.6}>los agentes aprendieron de nosotros. ahora trabajan para vos.</Mano>
          </div>
        </div>
      </div>

      <span className="hero-fantasma" aria-hidden="true">24/7</span>

      <div className="cinta" aria-label="Pedidos que le hacés al equipo">
        <div className="marquesina" style={{ "--dur": "60s" } as React.CSSProperties}>
          {[0, 1].map((k) => (
            <div className="pista" key={k} aria-hidden={k === 1 ? true : undefined}>
              {PEDIDOS.map((p) => (
                <span key={p}><i aria-hidden="true">→</i>{p}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
