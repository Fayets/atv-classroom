import { CTA } from "@/contenido/copy";

export function Flecha() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Tilde() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* El isotipo de ATV (dos piezas). */
export function IsoAtv({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 205 281" aria-hidden="true">
      <path d="M0 71 L80 0 L185 0 L130 59 L69 103 L69 220 L9 281 L0 281 Z" fill="currentColor" />
      <path d="M191 0 L205 0 L205 211 L127 281 L15 281 L75 222 L136 183 L136 61 Z" fill="currentColor" />
    </svg>
  );
}

/* Todos los botones de la página llevan al mismo formulario (#roadmap). `donde` = ubicación para la medición. */
export function BotonCta({ donde, variante, corto = false, texto }: { donde: string; variante?: "oscuro" | "chico"; corto?: boolean; texto?: string }) {
  const clase = `boton${variante ? ` boton--${variante}` : ""}`;
  return (
    <a className={clase} href="#roadmap" data-cta={donde}>
      <span className="boton-tx">
        {texto ?? (corto ? CTA.corto : <><span className="tx-largo">{CTA.largo}</span><span className="tx-corto">{CTA.corto}</span></>)}
      </span>
      <span className="boton-flecha"><Flecha /></span>
    </a>
  );
}

export function Titulo({ fuerte, tenue, rojo, como = "h2", id }: { fuerte: string; tenue?: string; rojo?: string; como?: "h1" | "h2"; id?: string }) {
  const T = como;
  return (
    <T className="titulo revelar" id={id}>
      {fuerte}
      {tenue ? <span className="tenue"> {tenue}</span> : null}
      {rojo ? <span className="rojo" style={{ display: "block" }}> {rojo}</span> : null}
    </T>
  );
}
