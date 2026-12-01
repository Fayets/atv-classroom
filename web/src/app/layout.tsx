import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "@/estilos/base.css";
import "@/estilos/escenario.css";
import "@/estilos/producto.css";
import "@/estilos/juanapp.css";
import "@/estilos/formulario.css";
import "@/estilos/capas.css";
import "@/estilos/legal.css";

export const metadata: Metadata = {
  title: "Juan IA — Contame tu negocio. Te devuelvo lo que necesitás para escalarlo.",
  description: "Juan IA identifica qué está frenando tu crecimiento, desarrolla un plan personalizado y crea los entregables que necesitás para empezar a ejecutarlo. Powered by ATV Leverage.",
  icons: { icon: "/logo/icono-negro.svg" },
  openGraph: { title: "Juan IA · Powered by ATV Leverage", description: "Un plan te dice qué hacer. Juan IA te lo entrega hecho.", locale: "es_AR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e0d0c", width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark" };

/* Antes de pintar: "js" activa el modo inmersivo (pantalla fija, sin scroll de página). "?lectura" (o haber elegido
   "Ver todo como página") lo cambia por el modo lectura: las mismas estaciones como una página normal y accesible.
   Sin JS no se agrega nada y la página queda en modo lectura. */
const ARRANQUE = `(function(){var h=document.documentElement;h.classList.add('js');var p=location.pathname;if(/[?&]lectura/.test(location.search))h.classList.add('lectura');else if(p==='/'||p==='/index.html')h.classList.add('inmersivo');})();`;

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
