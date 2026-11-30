import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "@/estilos/base.css";
import "@/estilos/piezas.css";
import "@/estilos/hero.css";
import "@/estilos/secciones.css";
import "@/estilos/tablero.css";
import "@/estilos/producto.css";
import "@/estilos/contenido.css";
import "@/estilos/produccion.css";
import "@/estilos/anuncios.css";
import "@/estilos/ventas.css";
import "@/estilos/dms.css";
import "@/estilos/cierre.css";
import "@/estilos/todo.css";
import "@/estilos/visto.css";

export const metadata: Metadata = {
  title: "ATV Leverage — Un equipo de growth que trabaja 24/7",
  description: "17 agentes de IA en 4 áreas, entrenados con el método de ATV. Investigan, escriben, editan, pautan y califican tus leads. Vos aprobás lo que sale.",
  icons: { icon: "/logo/icono-negro.svg" },
};

export const viewport: Viewport = { themeColor: "#F3F0E9", width: "device-width", initialScale: 1, viewportFit: "cover" };

/* Antes de pintar: si hay JS y no se pidió menos movimiento, html.mov deja lo animable en su estado de partida.
   Si la coreografía no llega a arrancar en 4 s, se saca y todo queda visible (nunca contenido escondido). */
const ARRANQUE = `(function(){var h=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('mov');setTimeout(function(){if(!window.__movOk)h.classList.remove('mov')},4000)})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Las dos fuentes del texto (ya recortadas a los caracteres que se usan): se piden primero, una sola vez cada una.
  // La manuscrita y la de los numerales no se precargan: no compiten con lo que se ve primero.
  preload("/fonts/HelveticaNowDisplay-Medium.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  preload("/fonts/HelveticaNowDisplay-Regular.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ARRANQUE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
