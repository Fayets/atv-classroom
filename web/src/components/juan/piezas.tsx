import type { ReactNode } from "react";

export const Flecha = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
export const MarcaJ = () => (
  <img
    className="marca-j"
    src="/logo/juan-ia.svg"
    alt=""
    aria-hidden="true"
    width={28}
    height={28}
    decoding="async"
  />
);
export const Cerrar = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d="m6 6 12 12M6 18 18 6" />
  </svg>
);

export function Cta({
  ubicacion,
  corto = false,
  claro = false,
}: {
  ubicacion: string;
  corto?: boolean;
  claro?: boolean;
}) {
  // todas las CTA llevan a la sección "Tu Roadmap", donde está el formulario: en esta landing no se abre un modal
  // (pedido del dueño, 03/12). Es un enlace común, así que funciona también sin JavaScript; si se aprieta dentro de un
  // panel abierto, Experiencia cierra el panel antes de bajar.
  return (
    <a
      href="#tu-roadmap"
      className={`boton${claro ? " claro" : ""}`}
      data-accion="roadmap"
      data-cta={ubicacion}
      aria-label={ubicacion === "barra" ? "Quiero mi Roadmap" : undefined}
    >
      <span>
        {ubicacion === "barra" ? (
          <>
            <span className="cta-barra-largo">Quiero mi Roadmap</span>
            <span className="cta-barra-corto">Mi Roadmap</span>
          </>
        ) : corto ? (
          "Quiero mi Roadmap"
        ) : (
          <>
            <span className="cta-largo">Quiero mi Roadmap y entregables</span>
            <span className="cta-corto">Quiero mi Roadmap</span>
          </>
        )}
      </span>
      <span className="flecha">
        <Flecha />
      </span>
    </a>
  );
}
export function Capitulo({
  numero,
  children,
}: {
  numero: string;
  children: ReactNode;
}) {
  return (
    <p className="rotulo cap-rotulo">
      <span>{numero}</span>
      <span>{children}</span>
      <span aria-hidden="true">↗</span>
    </p>
  );
}
export const Isotipo = () => (
  <svg viewBox="0 0 205 281" fill="currentColor" aria-hidden="true">
    <path d="M0 71 80 0h105l-55 59-61 44v117L9 281H0ZM191 0h14v211l-78 70H15l60-59 61-39V61Z" />
  </svg>
);
