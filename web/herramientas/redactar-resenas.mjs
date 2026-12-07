/* Copias públicas de las reseñas reales de Juan IA, con los datos privados tapados.
   - Origen (NO se toca, NO se sube): C:\Users\Bruno\Desktop\Reseñas JuanIA (capturas de WhatsApp de usuarios de la beta).
   - Destino: web/public/resenas/<id>-<ancho>.webp
   - Se tapan con un bloque sólido (no con desenfoque, que a veces se puede revertir): números de teléfono y fotos de
     perfil. Los nombres quedan, el texto queda sin editar.
   - Las coordenadas están en píxeles de la imagen original. Si cambian las capturas, revisar las cajas.
   Uso: npm run resenas */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGEN = "C:/Users/Bruno/Desktop/Reseñas JuanIA";
const DESTINO = fileURLToPath(new URL("../public/resenas/", import.meta.url));
mkdirSync(DESTINO, { recursive: true });

const GRIS = "#3a3c3c"; // sobre burbuja entrante (gris oscuro)
const VERDE = "#285443"; // sobre burbuja saliente (verde oscuro)
const AVATAR = "#45484a";

const tel = (x, y, w, h, color = GRIS) => ({ tipo: "rect", x, y, w, h, color });
const cara = (cx, cy, r) => ({ tipo: "circ", cx, cy, r, color: AVATAR });

const RESENAS = [
  { id: "lorena", archivo: "WhatsApp Image 2026-12-01 at 11.13.10 AM.jpeg", tapar: [tel(780, 36, 335, 54), cara(65, 412, 46), tel(908, 543, 335, 58, VERDE)] },
  { id: "vincent-nick", archivo: "WhatsApp Image 2026-12-01 at 11.13.11 AM (1).jpeg", tapar: [tel(548, 27, 242, 36), cara(48, 170, 33), cara(48, 325, 33)] },
  { id: "ana", archivo: "WhatsApp Image 2026-12-01 at 11.13.11 AM.jpeg", tapar: [tel(628, 36, 242, 38), cara(48, 318, 33), cara(48, 622, 33)] },
  { id: "carlos", archivo: "WhatsApp Image 2026-12-07 at 9.20.21 AM.jpeg", tapar: [cara(278, 100, 64)] },
  { id: "laura", archivo: "WhatsApp Image 2026-12-07 at 9.20.22 AM.jpeg", tapar: [tel(758, 54, 345, 54), cara(66, 800, 46), tel(898, 996, 345, 56, VERDE)] },
];
const ANCHOS = [480, 900];

for (const r of RESENAS) {
  const img = sharp(join(ORIGEN, r.archivo));
  const { width, height } = await img.metadata();
  const formas = r.tapar.map((t) => t.tipo === "rect"
    ? `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${Math.round(t.h / 2)}" fill="${t.color}"/>`
    : `<circle cx="${t.cx}" cy="${t.cy}" r="${t.r}" fill="${t.color}"/>`).join("");
  const capa = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${formas}</svg>`);
  const tapada = await img.composite([{ input: capa }]).png().toBuffer();
  for (const ancho of ANCHOS) {
    const w = Math.min(ancho, width);
    await sharp(tapada).resize({ width: w }).webp({ quality: 82 }).toFile(join(DESTINO, `${r.id}-${ancho}.webp`));
  }
  console.log(r.id, width, height, "→", ANCHOS.join(", "));
}
