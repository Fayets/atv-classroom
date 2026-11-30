import type { CSSProperties, ElementType, ReactNode } from "react";

/* Flecha de los botones (dibujada, no un carácter: queda igual en todos los sistemas). */
export const Flecha = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

export function Boton({ href = "#final", children, variante = "", id, className = "" }: { href?: string; children: ReactNode; variante?: "" | "rojo" | "claro" | "chico" | "rojo chico" | "claro chico"; id?: string; className?: string }) {
  return (
    <a className={`boton ${variante} ${className}`} href={href} id={id}>
      <span>{children}</span>
      <span className="flecha"><Flecha /></span>
    </a>
  );
}

/* Titular partido en renglones: cada renglón sube desde atrás de su máscara (Coreografia, data-r="linea").
   Los renglones los decide el diseño, no el navegador: así el corte de cada frase es intencional. */
export function Titular({ como: Como = "h2", className = "", lineas, d, id }: { como?: ElementType; className?: string; lineas: ReactNode[]; d?: number; id?: string }) {
  return (
    <Como className={`linea-mask ${className}`} data-r="linea" data-d={d} id={id}>
      {lineas.map((l, i) => (
        <span key={i}>
          <span>{l}</span>
        </span>
      ))}
    </Como>
  );
}

/* Rótulo técnico, en monoespaciada. */
export function Rotulo({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <span className={`rotulo ${className}`} style={style}>{children}</span>;
}

/* Nota a mano con un trazo que se dibuja debajo (subrayado o flecha). */
export function Mano({ children, trazo = "subraya", className = "", d }: { children: ReactNode; trazo?: "subraya" | "flecha" | "nada"; className?: string; d?: number }) {
  return (
    <p className={`mano nota-mano ${className}`}>
      {children}
      {trazo !== "nada" && (
        <svg className={`trazo trazo-${trazo}`} viewBox="0 0 220 30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" data-dibujar="" data-d={d}>
          {trazo === "subraya" ? <path d="M4 18c38-8 86-11 128-8s58 6 84 2" /> : <path d="M6 6c30 18 70 22 112 14M104 10l16 10-14 9" />}
        </svg>
      )}
    </p>
  );
}

/* Sello de aprobación: el motivo de la landing. Su texto es la frase del hero ("Vos aprobás lo que sale"). */
export function Sello({ texto = "OK", className = "", style, uid = "sello" }: { texto?: string; className?: string; style?: CSSProperties; uid?: string }) {
  return (
    <span className={`sello ${className}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <defs>
          <path id={`${uid}-circ`} d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
        </defs>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <text fontSize="11" letterSpacing="3.2" fill="currentColor" fontFamily="var(--mono)">
          <textPath href={`#${uid}-circ`}>VOS APROBÁS LO QUE SALE · ATV · </textPath>
        </text>
        <text x="60" y="70" textAnchor="middle" fontSize="26" fill="currentColor" fontFamily="var(--caracter)">{texto}</text>
      </svg>
    </span>
  );
}

/* Ventana de la app (Leverage) para las recreaciones de pantallas. */
export function Ventana({ url, vivo, nota, children, className = "" }: { url: ReactNode; vivo?: string; nota?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`ventana ${className}`}>
      <div className="ventana-barra">
        <span className="puntos" aria-hidden="true"><i /><i /><i /></span>
        <span className="url">{url}</span>
        {vivo ? <span className="en-vivo"><span className="vivo" />{vivo}</span> : nota ? <span className="en-vivo">{nota}</span> : <span />}
      </div>
      {children}
    </div>
  );
}

/* Marco de teléfono para las demos de Instagram. */
export function Telefono({ ancho = 330, etiqueta, children, className = "" }: { ancho?: number; etiqueta?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`tel ${className}`} style={{ "--w": `${ancho}px` } as CSSProperties} role={etiqueta ? "img" : undefined} aria-label={etiqueta}>
      <div className="tel-pantalla">
        <div className="tel-barra" aria-hidden="true">
          <span>9:41</span>
          <span className="tel-isla" />
          <span className="tel-iconos"><i /><i /><i /></span>
        </div>
        <div className="tel-cuerpo">{children}</div>
        <span className="tel-home" aria-hidden="true" />
      </div>
    </div>
  );
}
