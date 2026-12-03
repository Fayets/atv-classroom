import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const salida = fileURLToPath(
  new URL("../../auditoria/capturas/", import.meta.url),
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
      [480, 800],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1080],
      [844, 390],
      [1280, 600],
    ];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const resultados = [];
try {
  for (const [width, height] of tamanos) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const errores = [];
    const fallos = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) fallos.push({ url: r.url(), estado: r.status() });
    });
    await page.goto("http://localhost:5195", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(550);
    await page.screenshot({
      path: `${salida}b-${width}x${height}-primera-pantalla.png`,
    });
    const secciones = [];
    for (const id of ["inicio", "entregables", "preguntas", "tu-roadmap"]) {
      const sec = page.locator(`#${id}`);
      await sec.scrollIntoViewIfNeeded();
      await page.waitForTimeout(850);
      const datos = await sec.evaluate((el) => ({
        id: el.id,
        ancho: el.clientWidth,
        contenido: el.scrollWidth,
        alto: el.clientHeight,
      }));
      secciones.push(datos);
      if (rapido || width === 320 || width === 768 || width === 1440)
        await sec.screenshot({
          path: `${salida}b-${width}x${height}-${id}.png`,
        });
    }
    if (rapido || width === 320 || width === 768) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(200);
      await page.screenshot({
        path: `${salida}b-${width}x${height}-pagina.png`,
        fullPage: true,
      });
      for (const [nombre, selector, titulo] of [
        ["conocimiento", '[data-cta="nodo-propia"]', "El conocimiento"],
        ["visor", ".libro-enlace--roadmap", "Roadmap"],
        ["formulario", '[data-cta="inicio"]', "Armemos tu Roadmap"],
      ]) {
        await page.locator(selector).click();
        await page.getByRole("dialog").waitFor();
        await page
          .getByRole("dialog")
          .getByText(titulo, { exact: false })
          .first()
          .waitFor();
        await page.waitForTimeout(400);
        await page.screenshot({
          path: `${salida}b-${width}x${height}-${nombre}.png`,
        });
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Cerrar", exact: true })
          .click();
      }
    }
    const medidas = await page.evaluate(() => ({
      ancho: innerWidth,
      contenido: document.documentElement.scrollWidth,
      imagenesRotas: [...document.images]
        .filter((i) => i.complete && !i.naturalWidth)
        .map((i) => i.getAttribute("src")),
    }));
    const resultado = { width, height, ...medidas, secciones, errores, fallos };
    resultados.push(resultado);
    console.log(
      `${width}×${height}: desborde=${medidas.contenido > width}; errores=${errores.length}; imágenes rotas=${medidas.imagenesRotas.length}`,
    );
    await page.close();
  }
  await writeFile(
    `${salida}registro-${rapido ? "rapido" : "responsive"}.json`,
    JSON.stringify(resultados, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
