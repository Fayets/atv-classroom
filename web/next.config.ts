import type { NextConfig } from "next";

/* La landing se exporta estática (carpeta out/): se sube a cualquier hosting, igual que la versión anterior en sitio/.
   Sin servidor, las imágenes no pasan por el optimizador de Next: van tal cual desde public/. */
const nextConfig: NextConfig = {
  output: "export",
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: { unoptimized: true },
  trailingSlash: true,
  devIndicators: false,
  // Solo para `next dev`: deja que el celular de la red de casa (abriendo la IP de la compu) baje el JavaScript.
  // Sin esto, Next 16 lo bloquea (403) y la página se ve pero no funciona: menú, botones y demos quedan quietos.
  allowedDevOrigins: ["192.168.0.234", "192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
