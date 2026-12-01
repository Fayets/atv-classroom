import type { NextConfig } from "next";

/* La landing se exporta estática (carpeta out/): se sube a cualquier hosting, igual que la versión anterior en sitio/.
   Sin servidor, las imágenes no pasan por el optimizador de Next: van tal cual desde public/. */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // Solo para `next dev`: deja que el celular de la red de casa (abriendo la IP de la compu) baje el JavaScript.
  // Sin esto, Next 16 lo bloquea (403) y la página se ve pero no funciona: menú, botones y demos quedan quietos.
  // El botoncito "N" de Next en modo desarrollo tapaba la esquina de la experiencia: apagado.
  devIndicators: false,
  allowedDevOrigins: ["192.168.0.234", "192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
