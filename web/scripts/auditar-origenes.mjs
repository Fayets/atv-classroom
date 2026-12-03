import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, relative, join } from "node:path";
import { fileURLToPath } from "node:url";

const destino = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const opcionEtapa = process.argv.indexOf("--etapa");
const etapa = opcionEtapa >= 0 ? process.argv[opcionEtapa + 1] : "";
if (etapa && !/^[a-z0-9-]+$/.test(etapa))
  throw new Error("Nombre de etapa inválido.");
const salida = join(destino, "auditoria", etapa || "");
const ignorados = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  "dist",
  "build",
  ".turbo",
  ".vscode",
]);
async function inventario(raiz) {
  const archivos = {};
  async function visitar(dir) {
    for (const entrada of await readdir(dir, { withFileTypes: true })) {
      if (
        ignorados.has(entrada.name) ||
        entrada.name.startsWith(".env") ||
        entrada.name.endsWith(".tsbuildinfo")
      )
        continue;
      const ruta = join(dir, entrada.name);
      if (entrada.isDirectory()) await visitar(ruta);
      else if (entrada.isFile())
        archivos[relative(raiz, ruta).replaceAll("\\", "/")] = createHash(
          "sha256",
        )
          .update(await readFile(ruta))
          .digest("hex");
    }
  }
  await visitar(raiz);
  return archivos;
}
await mkdir(salida, { recursive: true });
const verificaciones = [];
for (const [nombre, carpeta] of [
  ["a", "ATV-LANDING"],
  ["referencia", "ATV-LANDING 01"],
]) {
  const raiz = resolve(destino, "..", carpeta);
  const actual = await inventario(raiz);
  const registro = join(salida, `integridad-${nombre}.json`);
  if (process.argv.includes("--verificar")) {
    const antes = JSON.parse(await readFile(registro, "utf8"));
    const diferencias = [
      ...new Set([...Object.keys(antes.archivos), ...Object.keys(actual)]),
    ].filter((p) => antes.archivos[p] !== actual[p]);
    console.log(
      `${carpeta}: ${Object.keys(actual).length} archivos; ${diferencias.length} diferencias.`,
    );
    verificaciones.push({
      proyecto: carpeta,
      archivos: Object.keys(actual).length,
      diferencias,
    });
    if (diferencias.length) {
      console.log(diferencias);
      process.exitCode = 1;
    }
  } else {
    await writeFile(
      registro,
      JSON.stringify(
        {
          raiz,
          creadoEn: new Date().toISOString(),
          exclusiones: [...ignorados, ".env*", "*.tsbuildinfo"],
          archivos: actual,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(
      `${carpeta}: línea de base de ${Object.keys(actual).length} archivos.`,
    );
  }
}
if (process.argv.includes("--verificar"))
  await writeFile(
    join(salida, "verificacion-integridad.json"),
    JSON.stringify(
      { fecha: new Date().toISOString(), verificaciones },
      null,
      2,
    ) + "\n",
  );
