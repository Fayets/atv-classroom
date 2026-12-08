import type { Metadata } from "next";
import Link from "next/link";
import "@/estilos/legal.css";

export const metadata: Metadata = {
  title: "Términos y privacidad — Juan IA",
  description: "Términos de uso del formulario de Juan IA y cómo se usan los datos que nos dejás.",
  robots: { index: false },
};

const ACTUALIZADO = "7 de diciembre de 2026";

/* Términos y privacidad del formulario de Juan IA. TEXTO BASE, PENDIENTE DE REVISIÓN LEGAL: falta la razón social,
   el domicilio, la jurisdicción y un correo de contacto de ATV (no están en ningún material del proyecto, no se
   inventan). Tiene que revisarlo quien lleve lo legal de ATV antes de publicar. */
const TERMINOS: [string, string[]][] = [
  ["Quiénes somos", [
    "Juan IA es una inteligencia artificial del equipo de ATV (Aumenta tu valor).",
    "Al completar el formulario de esta página aceptás estos términos. Si no estás de acuerdo con alguno, no lo completes.",
  ]],
  ["Qué pedís con el formulario", [
    "El formulario pide un Roadmap personalizado y entregables para tu negocio a partir de lo que nos contás. No es una compra ni genera ningún cobro.",
    "Después de recibir tu información podemos indicarte, según la situación de tu negocio, los próximos pasos disponibles con ATV. Siempre vas a ver las condiciones antes de decidir, y no estás obligado a contratar nada.",
  ]],
  ["Lo que mostramos en esta página", [
    "El Roadmap y los entregables que se ven en la página son ejemplos escritos para mostrar el formato y el nivel de detalle. No son el trabajo de un cliente ni respuestas en vivo de Juan IA.",
    "Las cifras citadas son resultados de ATV y de sus clientes. Los resultados de un negocio dependen de muchos factores (la oferta, el mercado, la ejecución): no son una garantía de que vaya a pasarte lo mismo.",
    "Los referentes nombrados son autores de programas y formaciones que compró el equipo de ATV. Nombrarlos no implica que participen en Juan IA ni que lo respalden.",
  ]],
  ["Propiedad", [
    "El método, los textos y el diseño de Juan IA y de esta página son de ATV. Lo que Juan IA genera para tu negocio es para que lo uses en tu negocio.",
  ]],
  ["Cambios", [
    "Podemos actualizar estos términos. La versión vigente es la publicada en esta página, con su fecha de última actualización.",
  ]],
];

const PRIVACIDAD: [string, string[]][] = [
  ["Qué datos pedimos", [
    "Lo que nos contás de tu negocio (qué vendés, tu facturación y tus números de ventas, tu equipo, tu meta y lo que ya probaste), tu nombre y tu WhatsApp. También guardamos de qué campaña llegaste (los parámetros UTM del enlace), sin datos personales.",
    "No pedimos datos sensibles ni bancarios. No hace falta que nos cuentes nada que no quieras.",
  ]],
  ["Para qué los usamos", [
    "Para preparar tu Roadmap y tus entregables, enviártelos y contactarte sobre él por WhatsApp, y para entender qué tipo de negocios nos escriben.",
    "No vendemos ni cedemos tus datos. No los compartimos con plataformas de publicidad.",
  ]],
  ["En tu navegador", [
    "Mientras completás el formulario, las respuestas sobre tu negocio quedan guardadas en tu navegador, para que puedas seguir después si cerrás la página. Al enviarlo se borran de ahí y queda solo una marca (tu primer nombre y la fecha) para no pedírtelo de nuevo. Tu WhatsApp no se guarda en el navegador.",
    "La página mide de forma anónima de dónde llegaste (la campaña o el sitio anterior), si entrás desde el celular o la compu, qué secciones ves y en qué paso del formulario se queda la gente. Para eso guarda en tu navegador un número al azar, sin tu nombre, tu WhatsApp ni lo que escribiste.",
  ]],
  ["Tus derechos", [
    "Podés pedirnos ver, corregir o borrar tus datos en cualquier momento, respondiendo el mensaje que te enviemos.",
  ]],
];

function Lista({ puntos, desde = 0 }: { puntos: [string, string[]][]; desde?: number }) {
  return (
    <ol className="legal-lista">
      {puntos.map(([t, ps], i) => (
        <li key={t}>
          <h3><span>{String(desde + i + 1).padStart(2, "0")}</span>{t}</h3>
          {ps.map((p) => <p key={p}>{p}</p>)}
        </li>
      ))}
    </ol>
  );
}

export default function Terminos() {
  return (
    <main className="legal claro">
      <header className="legal-nav">
        <div className="env">
          <Link className="legal-marca" href="/" aria-label="ATV, Aumenta tu valor. Volver a la página principal">
            <img className="legal-atv" src="/logo/aumenta-tu-valor-negro.svg" alt="" width="79" height="26" />
          </Link>
          <Link className="enlace" href="/">← Volver</Link>
        </div>
      </header>
      <div className="env legal-cuerpo">
        <div className="legal-cab">
          <p className="rotulo legal-meta"><b>Juan IA · ATV</b><span className="legal-meta-sep"> · </span><span className="legal-meta-fecha">Última actualización: {ACTUALIZADO}</span></p>
          <h1 className="legal-titulo">Términos y privacidad</h1>
        </div>
        <section aria-labelledby="terminos">
          <h2 id="terminos" className="legal-h2">Términos</h2>
          <Lista puntos={TERMINOS} />
        </section>
        <section aria-labelledby="privacidad">
          <h2 id="privacidad" className="legal-h2">Privacidad</h2>
          <Lista puntos={PRIVACIDAD} desde={TERMINOS.length} />
        </section>
      </div>
    </main>
  );
}
