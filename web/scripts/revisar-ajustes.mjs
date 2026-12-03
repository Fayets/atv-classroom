import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const salida = fileURLToPath(
  new URL("../../auditoria/ajustes-visuales/capturas/", import.meta.url),
);
await mkdir(salida, { recursive: true });
const rapido = process.argv.includes("--rapido");
const tamanos = rapido
  ? [
      [1440, 900],
      [390, 844],
    ]
  : [
      [320, 568],
      [360, 740],
      [375, 667],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [844, 390],
      [1280, 600],
      [2560, 1080],
    ];
const navegador = await chromium.launch({ channel: "chrome", headless: true });
const resultados = [];
try {
  for (const [width, height] of tamanos) {
    const pagina = await navegador.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const errores = [],
      fallos = [];
    pagina.on("pageerror", (e) => errores.push(e.message));
    pagina.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    pagina.on("response", (r) => {
      if (r.status() >= 400) fallos.push({ url: r.url(), estado: r.status() });
    });
    await pagina.goto("http://localhost:5195", { waitUntil: "networkidle" });
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForTimeout(800);
    await pagina.screenshot({
      path: `${salida}despues-${width}x${height}-hero.png`,
    });
    const partes = [];
    for (const [nombre, selector] of [
      ["conocimiento", ".conocimiento-visual"],
      ["cinta", ".cinta-contenedor"],
      ["entregables", "#entregables"],
      ["roadmap", "#tu-roadmap"],
      ["pie", "footer"],
    ]) {
      const el = pagina.locator(selector);
      await el.scrollIntoViewIfNeeded();
      await pagina.waitForTimeout(800);
      partes.push(
        await el.evaluate((e) => ({
          nombre: e.className,
          ancho: e.clientWidth,
          contenido: e.scrollWidth,
          alto: e.clientHeight,
        })),
      );
      if (rapido || [320, 768, 1440].includes(width))
        await el.screenshot({
          path: `${salida}despues-${width}x${height}-${nombre}.png`,
        });
    }
    if (rapido) {
      await pagina.locator(".cerebro-ilustracion").scrollIntoViewIfNeeded();
      for (const [indice, region] of [
        [0, 0],
        [1, 2],
        [2, 1],
      ]) {
        await expect(pagina.locator(".conocimiento-visual")).toHaveAttribute(
          "data-fuente-activa",
          String(indice),
          { timeout: 14000 },
        );
        await expect(
          pagina.locator(".cerebro-ilustracion canvas"),
        ).toHaveAttribute("data-region", String(region));
        await pagina.waitForTimeout(600);
        await pagina.locator(".conocimiento-visual").screenshot({
          path: `${salida}cerebro-${width}-fuente-${indice + 1}.png`,
        });
      }
      await pagina.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await pagina.waitForTimeout(200);
      await pagina.screenshot({
        path: `${salida}despues-${width}x${height}-pagina.png`,
        fullPage: true,
      });
    }
    const paginaDatos = await pagina.evaluate(() => ({
      ancho: innerWidth,
      contenido: document.documentElement.scrollWidth,
      imagenesRotas: [...document.images]
        .filter((i) => i.complete && !i.naturalWidth)
        .map((i) => i.getAttribute("src")),
    }));
    resultados.push({ width, height, ...paginaDatos, partes, errores, fallos });
    console.log(
      `${width}×${height}: desborde=${paginaDatos.contenido > width}; errores=${errores.length}; imágenes rotas=${paginaDatos.imagenesRotas.length}`,
    );
    await pagina.close();
  }
  await writeFile(
    `${salida}registro-${rapido ? "rapido" : "responsive"}.json`,
    JSON.stringify(resultados, null, 2) + "\n",
  );
} finally {
  await navegador.close();
}
