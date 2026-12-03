// Vista local del export estático; no publica ni necesita descargar otro servidor.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
const raiz = resolve(fileURLToPath(new URL("../out/", import.meta.url)));
const indicePuerto = process.argv.indexOf("--puerto");
const puerto = Number(
  indicePuerto >= 0 ? process.argv[indicePuerto + 1] : process.env.PORT || 5195,
);
const tipos = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};
try {
  await stat(resolve(raiz, "index.html"));
} catch {
  throw new Error("Falta out/index.html. Ejecutá npm run build primero.");
}
const servidor = createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    let archivo = resolve(raiz, "." + ruta);
    if (archivo !== raiz && !archivo.startsWith(raiz + sep)) {
      res.writeHead(403).end();
      return;
    }
    let datos;
    try {
      datos = await stat(archivo);
    } catch {
      res
        .writeHead(404, { "Content-Type": "text/plain; charset=utf-8" })
        .end("Página no encontrada.");
      return;
    }
    if (datos.isDirectory()) archivo = resolve(archivo, "index.html");
    const tipo = tipos[extname(archivo)] || "application/octet-stream";
    const gzip =
      /gzip/.test(req.headers["accept-encoding"] || "") &&
      /text|json|svg/.test(tipo);
    res.setHeader("Content-Type", tipo);
    res.setHeader(
      "Cache-Control",
      ruta.includes("/_next/static/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (gzip) {
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
    }
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    if (gzip) await pipeline(createReadStream(archivo), createGzip(), res);
    else await pipeline(createReadStream(archivo), res);
  } catch (err) {
    if (!res.headersSent) res.writeHead(500).end("No se pudo abrir la página.");
    else if (err.code !== "ERR_STREAM_PREMATURE_CLOSE") res.destroy();
  }
});
servidor.listen(puerto, "0.0.0.0", () =>
  console.log(`Juan IA · Vista local: http://localhost:${puerto}`),
);
