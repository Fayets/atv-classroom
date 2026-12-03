import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "@/estilos/base.css";
import "@/estilos/escenario.css";
import "@/estilos/producto.css";
import "@/estilos/formulario.css";
import "@/estilos/capas.css";
import "@/estilos/legal.css";
import "@/estilos/scroll-stack.css";

export const metadata: Metadata = {
  title: "Juan IA — Tu Roadmap y entregables para escalar tu negocio",
  description: "Contale a Juan IA cómo está tu negocio y recibí un Roadmap personalizado y los entregables para llevarlo a la práctica. Powered by ATV.",
  icons: { icon: "/logo/icono-negro.svg" },
  openGraph: { title: "Juan IA · Tu Roadmap y entregables", description: "No solo es un plan. Son entregables: tu Roadmap y lo que necesitás para ejecutarlo.", locale: "es_AR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e0d0c", width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark" };

/* Antes de pintar: "js" activa el modo inmersivo (pantalla fija, sin scroll de página). El modo lectura (las mismas
   estaciones como una página normal) ya no se puede elegir: no hay "?lectura" ni "Ver todo como página" (pedido del
   dueño, 03/12). Solo queda si el navegador no corre JS: no se agrega nada y la página se ve como página. */
const ARRANQUE = `(function(){var h=document.documentElement;h.classList.add('js');var p=location.pathname;if(p==='/'||p==='/index.html')h.classList.add('inmersivo');})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  preload("/fonts/HelveticaNowDisplay-Medium.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  preload("/fonts/HelveticaNowDisplay-Regular.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="es-AR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ARRANQUE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
