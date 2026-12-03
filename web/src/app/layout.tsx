import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "@/estilos/base.css";
import "@/estilos/landing.css";
import "@/estilos/dialogos.css";
import "@/estilos/formulario.css";

export const metadata: Metadata = {
  title: "Juan IA — Tu Roadmap y entregables para escalar tu negocio",
  description:
    "Contale a Juan IA cómo está tu negocio y recibí un Roadmap personalizado y los entregables para llevarlo a la práctica. Powered by ATV.",
  icons: { icon: "/logo/icono-negro.svg" },
  openGraph: {
    title: "Juan IA · Tu Roadmap y entregables",
    description:
      "No solo es un plan. Son entregables: tu Roadmap y lo que necesitás para ejecutarlo.",
    locale: "es_AR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F3F0E9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/* El contenido comercial se entrega en HTML y no depende de una animación de entrada. */

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Las dos fuentes del texto (ya recortadas a los caracteres que se usan): se piden primero, una sola vez cada una.
  // La manuscrita y la de los numerales no se precargan: no compiten con lo que se ve primero.
  preload("/fonts/HelveticaNowDisplay-Medium.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "",
  });
  preload("/fonts/HelveticaNowDisplay-Regular.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "",
  });
  return (
    <html lang="es-AR" suppressHydrationWarning>
      <body>
        {/* Marca la página como "con JavaScript" antes de pintar: el formulario de Tu Roadmap solo se muestra si puede
            funcionar (sin JavaScript queda el aviso de siempre). */}
        <script
          dangerouslySetInnerHTML={{
            __html: 'document.documentElement.classList.add("js")',
          }}
        />
        {children}
      </body>
    </html>
  );
}
