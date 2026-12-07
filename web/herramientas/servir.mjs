/* Servidor estático mínimo para probar la exportación (carpeta out/) sin descargar nada.
   Uso: node herramientas/servir.mjs [puerto]   (por defecto 5204)
   Comprime con gzip el texto (HTML, JS, CSS, SVG), como lo hace cualquier hosting, para medir con pesos reales. */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const RAIZ = fileURLToPath(new URL("../out/", import.meta.url));
const PUERTO = Number(process.argv[2] || 5204);
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain", ".ico": "image/x-icon" };

createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let archivo = normalize(join(RAIZ, ruta));
    if (!archivo.startsWith(normalize(RAIZ))) { res.writeHead(403).end(); return; }
    const s = await stat(archivo).catch(() => null);
    if (s?.isDirectory()) archivo = join(archivo, "index.html");
    const datos = await readFile(archivo);
    const larga = /\/_next\/static\//.test(ruta) || /\.(woff2|webp)$/.test(ruta);
    const tipo = TIPOS[extname(archivo)] ?? "application/octet-stream";
    const cabeceras = { "Content-Type": tipo, "Cache-Control": larga ? "public, max-age=31536000, immutable" : "no-cache", Vary: "Accept-Encoding" };
    if (/text|javascript|json|svg/.test(tipo) && /gzip/.test(req.headers["accept-encoding"] ?? "")) {
      res.writeHead(200, { ...cabeceras, "Content-Encoding": "gzip" }).end(gzipSync(datos));
      return;
    }
    res.writeHead(200, cabeceras);
    res.end(datos);
  } catch {
    const nf = await readFile(join(RAIZ, "404.html")).catch(() => "No encontrado");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(nf);
  }
}).listen(PUERTO, "localhost", () => console.log(`Sirviendo out/ en http://localhost:${PUERTO}`));
