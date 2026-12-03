import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Términos y condiciones — ATV Leverage",
  description: "Términos y condiciones de la reserva de lugar y del uso de ATV Leverage.",
};

const ACTUALIZADO = "30 de noviembre de 2026";

/* Términos y condiciones. Texto base escrito para la landing: tiene que revisarlo quien lleve lo legal de ATV antes
   de publicarse (razón social, domicilio, jurisdicción y un correo de contacto, que no están en ningún material). */
const PUNTOS: [string, string[]][] = [
  ["Quiénes somos", [
    "ATV Leverage es un servicio del equipo de ATV (Aumenta tu valor). Estos términos explican cómo funciona la reserva de lugar que hacés desde esta página y las reglas básicas de uso del servicio.",
    "Al completar el formulario o usar Leverage, aceptás estos términos. Si no estás de acuerdo con alguno, no completes el formulario.",
  ]],
  ["Qué es Leverage", [
    "Leverage es un equipo de agentes de inteligencia artificial que trabajan sobre tu negocio: investigan, escriben, editan, arman campañas, califican conversaciones y te entregan el trabajo para que lo revises.",
    "Todo lo que gasta plata, publica o le escribe a alguien queda esperando tu aprobación, salvo que vos actives el piloto automático y elijas hasta dónde avanza el equipo sin tu OK.",
  ]],
  ["Reserva de lugar y tandas", [
    "El formulario de esta página reserva un lugar en una tanda de instalación o te anota en la lista de espera de la tanda siguiente. No es una compra ni genera ningún cobro.",
    "Los lugares de cada tanda son limitados. Te escribimos por WhatsApp para darte el acceso; si no confirmás dentro de las 24 horas, el lugar pasa a la persona siguiente.",
    "La lista de espera se ordena según el momento en que te anotaste. Las fechas de apertura y la cantidad de lugares pueden cambiar; si cambian, lo avisamos en esta página.",
  ]],
  ["Tus datos", [
    "En el formulario te pedimos nombre, usuario de Instagram y WhatsApp. Los usamos solo para contactarte por tu lugar y por la instalación de Leverage.",
    "No vendemos ni cedemos tus datos a terceros. Podés pedirnos que los corrijamos o los borremos en cualquier momento, respondiendo el mensaje que te enviemos.",
    "Cuando conectás herramientas a Leverage (por ejemplo Instagram, Meta Ads, Google o tu calendario), lo hacés con tu autorización y podés quitarla cuando quieras. Las claves que cargás se usan sin mostrarse a los agentes.",
  ]],
  ["Tu responsabilidad", [
    "Vos decidís qué se publica, qué se gasta y a quién se le escribe. Sos responsable del contenido que aprobás y del uso de las cuentas que conectás.",
    "Las plataformas que se conectan (Meta, Instagram, YouTube, Google, Stripe y otras) tienen sus propias reglas. Usar Leverage no te exime de cumplirlas.",
  ]],
  ["Lo que mostramos en esta página", [
    "Las pantallas y demostraciones de la página de Leverage usan datos de ejemplo, con nombres tapados o inventados, para mostrar cómo se ve cada función. Los números de ATV que se citan en el texto son de nuestro propio negocio.",
    "Los resultados de un negocio dependen de muchos factores (la oferta, el mercado, la ejecución). Mostrar lo que nos funcionó a nosotros no es una garantía de que vaya a pasarte lo mismo.",
  ]],
  ["Propiedad", [
    "El método, los procesos, los textos y el diseño de Leverage y de esta página son de ATV. El contenido que generás con tu equipo para tu negocio es tuyo.",
  ]],
  ["Cambios", [
    "Podemos actualizar estos términos. La versión vigente es la que está publicada en esta página, con su fecha de última actualización.",
  ]],
];

export default function Terminos() {
  return (
    <main className="legal">
      <header className="legal-nav">
        <div className="env">
          <Link className="marca" href="/" aria-label="ATV Leverage, volver a la página principal">
            <img src="/logo/aumenta-tu-valor-negro.svg" alt="Aumenta tu valor" width="108" height="36" />
            <span className="sep" aria-hidden="true" />
            <span>Leverage</span>
          </Link>
          <Link className="enlace" href="/">← Volver</Link>
        </div>
      </header>
      <div className="env legal-cuerpo">
        <div className="legal-cab">
          <span className="rotulo"><b>ATV Leverage</b> · Última actualización: {ACTUALIZADO}</span>
          <h1 className="d2">Términos y condiciones</h1>
        </div>
        <ol className="legal-lista">
          {PUNTOS.map(([t, ps], i) => (
            <li key={t}>
              <h2><span>{String(i + 1).padStart(2, "0")}</span>{t}</h2>
              {ps.map((p) => <p key={p}>{p}</p>)}
            </li>
          ))}
        </ol>
        <p className="legal-pie">Si tenés dudas sobre estos términos, respondé el mensaje de WhatsApp que te enviamos al reservar y te contestamos.</p>
      </div>
    </main>
  );
}
