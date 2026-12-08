/* Copias públicas de las reseñas reales de Juan IA, con los datos privados tapados.
   - Origen (NO se toca, NO se sube): C:\Users\Bruno\Desktop\Reseñas JuanIA (capturas de WhatsApp de usuarios de la beta).
   - Destino: web/public/resenas/<id>-<ancho>.webp
   - Se tapan con un bloque sólido (no con desenfoque, que a veces se puede revertir) los números de teléfono. Las
     fotos de perfil quedan a la vista (pedido del dueño, 08/12: "No tapes la foto de perfil"); la de Lorena sigue
     tapada porque su captura original no está en esta compu. Los nombres quedan, el texto queda sin editar.
   - Las coordenadas están en píxeles de la imagen original. Si cambian las capturas, revisar las cajas.
   Uso: npm run resenas */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGEN = "C:/Users/Bruno/Desktop/Reseñas JuanIA";
// las que mandó el dueño el 08/12 (copias de las capturas originales, fuera del repo)
const ORIGEN_2 = "C:/Users/Usuario/Desktop/Clientes - Laureano/Synous AI/Juan/Reseñas JuanIA";
// con SOLO=id1,id2 se procesan solo esas (las de un origen que no está en esta compu se saltean)
const SOLO = process.env.SOLO?.split(",");
const DESTINO = fileURLToPath(new URL("../public/resenas/", import.meta.url));
mkdirSync(DESTINO, { recursive: true });

const GRIS = "#3a3c3c"; // sobre burbuja entrante (gris oscuro)
const VERDE = "#285443"; // sobre burbuja saliente (verde oscuro)
const AVATAR = "#45484a";

const tel = (x, y, w, h, color = GRIS) => ({ tipo: "rect", x, y, w, h, color });
const cara = (cx, cy, r) => ({ tipo: "circ", cx, cy, r, color: AVATAR });

const RESENAS = [
  { id: "lorena", archivo: "WhatsApp Image 2026-12-01 at 11.13.10 AM.jpeg", tapar: [tel(780, 36, 335, 54), cara(65, 412, 46), tel(908, 543, 335, 58, VERDE)] },
  { id: "vincent-nick", origen: ORIGEN_2, archivo: "vincent-nick.jpg", tapar: [tel(548, 27, 242, 36)] },
  { id: "ana", origen: ORIGEN_2, archivo: "ana.jpg", tapar: [tel(628, 36, 242, 38)] },
  { id: "carlos", origen: ORIGEN_2, archivo: "carlos.jpg", tapar: [] },
  { id: "laura", origen: ORIGEN_2, archivo: "laura.jpg", tapar: [tel(758, 54, 345, 54), tel(898, 996, 345, 56, VERDE)] },
  // 08/12: sin teléfonos a la vista
  { id: "carlos-semana", origen: ORIGEN_2, archivo: "carlos-semana.jpg", tapar: [] },
  { id: "evergreen", origen: ORIGEN_2, archivo: "evergreen.jpg", tapar: [] },
  { id: "reels-sop", origen: ORIGEN_2, archivo: "reels-sop.jpg", tapar: [] },
  { id: "historias", origen: ORIGEN_2, archivo: "historias.jpg", tapar: [] },
  { id: "criterio", origen: ORIGEN_2, archivo: "criterio.jpg", tapar: [] },
  { id: "fascinante", origen: ORIGEN_2, archivo: "fascinante.jpg", tapar: [] },
  { id: "sops", origen: ORIGEN_2, archivo: "sops.jpg", tapar: [] },
  { id: "diez", origen: ORIGEN_2, archivo: "diez.jpg", tapar: [] },
];
const ANCHOS = [480, 900];

for (const r of RESENAS) {
  if (SOLO && !SOLO.includes(r.id)) continue;
  const img = sharp(join(r.origen ?? ORIGEN, r.archivo));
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
