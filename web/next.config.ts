import type { NextConfig } from "next";

/* La landing se exporta estática (carpeta out/): se sube a cualquier hosting, igual que la versión anterior en sitio/.
   Sin servidor, las imágenes no pasan por el optimizador de Next: van tal cual desde public/. */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
