import { BotonCta, IsoAtv } from "./piezas";

/* 10 · Cierre y pie, juntos en una sola capa que queda DETRÁS de la página: al llegar al final, la sección de preguntas
   sube y deja ver el cierre, que aparece desde abajo (position: sticky; bottom: 0, con la página por encima).
   Comportamiento.tsx lo activa solo si el cierre entra entero en la pantalla; si no entra (celulares bajos), queda en
   el flujo normal. De fondo, un piso de cuadrícula en perspectiva que avanza despacio (el camino hacia adelante) y
   un grano fino en toda la capa (pedido del dueño, 07/12: que no quede negro liso). Sin descargo en el pie (pedido del dueño, 07/12): lo legal está en /terminos. */
export function Cierre() {
  return (
    <div className="cierre-capa">
      <section className="cierre" aria-labelledby="cierre-titulo">
        <div className="cierre-piso" aria-hidden="true"><i /></div>
        <div className="cierre-luz" aria-hidden="true" />
        <div className="env cierre-env">
          <IsoAtv className="cierre-iso" />
          <h2 className="titulo" id="cierre-titulo">Tu Roadmap.<span className="rojo"> Tus entregables.</span></h2>
          <p className="bajada">Personalizados para escalar tu negocio.</p>
          <div className="cta-fila"><BotonCta donde="cierre" /></div>
        </div>
      </section>
      <footer className="pie">
        <div className="env pie-fila">
          <a className="pie-marca" href="#contenido" aria-label="ATV, Aumenta tu valor. Volver al inicio">
            <img src="/logo/aumenta-tu-valor-blanco.svg" alt="" width="73" height="24" loading="lazy" />
          </a>
          <p className="pie-firma"><img src="/logo/juan-ia.svg" alt="" width="18" height="18" loading="lazy" /><b>Juan IA</b><span>Hecho por el equipo de ATV</span></p>
          <nav className="pie-enlaces" aria-label="Legales">
            <a href="/terminos/">Términos</a>
            <a href="/terminos/#privacidad">Privacidad</a>
            <span>© 2026</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
