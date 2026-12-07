import { BotonCta } from "./piezas";

/* La cabecera: el logo de ATV de las otras landings ("Aumenta tu valor") y el botón. */
export function Cabecera() {
  return (
    <header className="cab">
      <div className="env cab-env">
        <a className="cab-marca" href="#contenido" aria-label="ATV, Aumenta tu valor. Volver al inicio">
          <img src="/logo/aumenta-tu-valor-blanco.svg" alt="" width="79" height="26" />
        </a>
        <BotonCta donde="cabecera" variante="chico" corto />
      </div>
    </header>
  );
}
