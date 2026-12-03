import ts from "typescript";
import { readFile, writeFile } from "node:fs/promises";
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
const codigo = compilar(
  await readFile(new URL("cerebro.ts", ruta), "utf8"),
).replace('"./ruido"', JSON.stringify(ruido));
const { generarCerebro } = await import(modulo(codigo));
const { forma, semilla, capa, n } = generarCerebro(3300, 0);
const grupos = ["", "", "", ""];
for (let i = 0; i < n; i++) {
  const yaw = 0.94,
    z = -forma[i * 3] * Math.sin(yaw) + forma[i * 3 + 2] * Math.cos(yaw);
  const x =
    300 +
    (forma[i * 3] * Math.cos(yaw) + forma[i * 3 + 2] * Math.sin(yaw)) * 182;
  const y =
    197 - (forma[i * 3 + 1] * Math.cos(0.12) - z * Math.sin(0.12)) * 182;
  const g = semilla[i] > 0.92 ? 3 : capa[i] ? 0 : z < -0.25 ? 1 : 2;
  const r = (g === 3 ? 0.95 : 0.55 + (z + 1.4) * 0.16).toFixed(1);
  grupos[g] += `M${x.toFixed(1)} ${y.toFixed(1)}h${r}v${r}h-${r}z`;
}
const colores = ["#bab5ac", "#8b8780", "#53504a", "#c0392b"];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420"><title>Cerebro de Juan IA, geometría original adaptada sobre papel</title>${grupos.map((d, i) => `<path fill="${colores[i]}" d="${d}"/>`).join("")}</svg>`;
await writeFile(
  new URL("../public/img/cerebro-papel.svg", import.meta.url),
  svg,
);
console.log(
  `Cerebro estático: ${n} puntos; ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB sin comprimir.`,
);
