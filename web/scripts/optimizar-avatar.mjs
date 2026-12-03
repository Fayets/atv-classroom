import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";
const ruta = new URL("../public/img/juan-avatar.webp", import.meta.url);
const original = await readFile(ruta);
const salida = await sharp(original)
  .resize(96, 96, { fit: "cover", withoutEnlargement: true })
  .webp({ quality: 85 })
  .toBuffer();
await writeFile(ruta, salida);
console.log(
  `Avatar optimizado: ${original.length} → ${salida.length} bytes. Se preserva la fotografía vigente de A.`,
);
