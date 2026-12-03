import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Exportación estática: las imágenes van con <img> (next/image sin optimizador no suma nada acá).
  { rules: { "@next/next/no-img-element": "off" } },
  globalIgnores([
    ".next/**",
    ".next-pruebas/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);
