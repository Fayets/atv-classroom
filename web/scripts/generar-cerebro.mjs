/* Genera, con el mismo algoritmo local del cerebro (sin herramientas de imágenes):
   1. public/cerebro/forma.bin: las partículas ya calculadas (así el celular no gasta tiempo armándolas al cargar).
      Formato: Int16 x,y,z (×1/12000) de n puntos, después Uint8 por punto: región | capa << 2. n = 9000.
      Los primeros puntos son una muestra pareja del total: el celular usa solo una parte.
   2. public/img/cerebro-papel.svg: la lámina quieta (lo primero que se ve, y el respaldo sin JavaScript o sin WebGL).
      Usa la misma cámara y la misma luz que el dibujo WebGL, así el paso de una a otro no se nota.
   Uso: npm run cerebro */
import ts from "typescript";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const ruta = new URL("../src/components/juan/geometria/", import.meta.url);
const compilar = (codigo) =>
  ts.transpileModule(codigo, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
const modulo = (codigo) =>
  "data:text/javascript;base64," + Buffer.from(codigo).toString("base64");
const ruido = modulo(
  compilar(await readFile(new URL("ruido.ts", ruta), "utf8")),
);
const { generarCerebro } = await import(
  modulo(
    compilar(await readFile(new URL("cerebro.ts", ruta), "utf8")).replace(
      '"./ruido"',
      JSON.stringify(ruido),
    ),
  )
);
const { proyectar, SEMIEJES, LUZ } = await import(
  modulo(compilar(await readFile(new URL("camara.ts", ruta), "utf8")))
);

const N = 9000;
const { forma, region, capa, n } = generarCerebro(N, 0);
const pos = new Int16Array(n * 3);
for (let i = 0; i < n * 3; i++)
  pos[i] = Math.max(-32767, Math.min(32767, Math.round(forma[i] * 12000)));
const info = new Uint8Array(n);
for (let i = 0; i < n; i++) info[i] = region[i] | (capa[i] << 2);
await mkdir(new URL("../public/cerebro/", import.meta.url), {
  recursive: true,
});
const bin = Buffer.concat([Buffer.from(pos.buffer), Buffer.from(info.buffer)]);
await writeFile(new URL("../public/cerebro/forma.bin", import.meta.url), bin);

// ---- la lámina quieta: 600×420, tinta según la luz (misma fórmula que el sombreador) ----
const ANCHO = 600,
  ALTO = 420,
  CANT = 3600;
const cy = Math.cos(0.94),
  sy = Math.sin(0.94),
  cp = Math.cos(0.14),
  sp = Math.sin(0.14);
const grupos = new Map();
for (let i = 0; i < CANT; i++) {
  const x = forma[i * 3],
    y = forma[i * 3 + 1],
    z = forma[i * 3 + 2];
  const p = proyectar(x, y, z, ANCHO, ALTO);
  let nx = x / SEMIEJES[0] ** 2,
    ny = y / SEMIEJES[1] ** 2,
    nz = z / SEMIEJES[2] ** 2;
  const nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl;
  ny /= nl;
  nz /= nl;
  const vx = nx * cy + nz * sy,
    vz1 = -nx * sy + nz * cy;
  const vy = ny * cp - vz1 * sp,
    vz = ny * sp + vz1 * cp;
  const lambert = Math.max(0, vx * LUZ[0] + vy * LUZ[1] + vz * LUZ[2]);
  const borde = 1 - Math.abs(vz);
  const prof = Math.min(1, Math.max(0, (p.z + 1.4) / 2.8));
  let tinta =
    (0.42 + 0.5 * (1 - lambert) + 0.3 * borde * borde) * (0.55 + 0.45 * prof);
  if (capa[i]) tinta *= 0.4;
  const tono = Math.max(0, Math.min(5, Math.floor(tinta * 6.5)));
  const r = (0.55 + 0.5 * prof + 0.3 * (1 - lambert)) * 1.05;
  grupos.set(
    tono,
    (grupos.get(tono) ?? "") +
      `M${(p.x - r / 2).toFixed(1)} ${(p.y - r / 2).toFixed(1)}h${r.toFixed(1)}v${r.toFixed(1)}h-${r.toFixed(1)}z`,
  );
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" width="${ANCHO}" height="${ALTO}"><title>Cerebro de Juan IA, lámina en tinta sobre papel</title>${[
  ...grupos,
]
  .sort((a, b) => a[0] - b[0])
  .map(
    ([t, d]) =>
      `<path fill="#242321" fill-opacity="${((t + 0.7) / 6.6).toFixed(2)}" d="${d}"/>`,
  )
  .join("")}</svg>`;
await writeFile(
  new URL("../public/img/cerebro-papel.svg", import.meta.url),
  svg,
);
console.log(
  `forma.bin: ${n} puntos, ${bin.length} bytes · cerebro-papel.svg: ${CANT} puntos, ${(svg.length / 1024).toFixed(1)} KB`,
);
