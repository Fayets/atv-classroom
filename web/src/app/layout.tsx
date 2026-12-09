import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "@/estilos/base.css";
import "@/estilos/secciones.css";
import "@/estilos/entregables.css";
import "@/estilos/demo.css";
import "@/estilos/formulario.css";
import "@/estilos/iceberg.css";

export const metadata: Metadata = {
  title: "Juan IA — Tu Roadmap y entregables para escalar tu negocio",
  description: "Contale a Juan IA cómo está tu negocio y recibí un Roadmap personalizado y los entregables para llevarlo a la práctica. Hecho por el equipo de ATV.",
  icons: { icon: "/logo/icono-negro.svg" },
  openGraph: { title: "Juan IA · Tu Roadmap y entregables", description: "No solo es un plan. Son entregables: tu Roadmap y lo que necesitás para ejecutarlo.", locale: "es_AR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e0d0c", width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark light" };

// Antes de pintar: marca que hay JS (activa las entradas suaves; sin JS todo se ve quieto y completo).
const ARRANQUE = "document.documentElement.classList.add('js')";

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
