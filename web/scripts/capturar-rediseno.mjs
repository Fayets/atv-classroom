/* Capturas del rediseño completo (03/12/2026). Edge headless y sin audio (regla del dueño: nada de ventanas visibles).
   Uso, desde web/:  node scripts/capturar-rediseno.mjs --etapa antes|despues [--url http://localhost:5195]
                     [--tam 390x844,1440x900] [--solo-secciones]
   Guarda en auditoria/rediseno-completo/capturas/<etapa>/ una captura de página completa por tamaño y una por sección,
   y un registro con desbordes, imágenes rotas y errores de consola. */
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};
const etapa = arg("--etapa", "despues");
const url = arg("--url", "http://localhost:5195");
const soloSecciones = process.argv.includes("--solo-secciones");
const sinCompleta = process.argv.includes("--sin-completa");
const reducido = process.argv.includes("--reducido");
const TAMANOS = arg(
  "--tam",
  "320x568,360x740,375x667,390x844,390x664,430x932,768x1024,1024x768,1280x720,1440x900,1920x1080",
)
  .split(",")
  .map((t) => t.split("x").map(Number));
const salida = fileURLToPath(
  new URL(
    `../../auditoria/rediseno-completo/capturas/${etapa}/`,
    import.meta.url,
  ),
);
await mkdir(salida, { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--mute-audio",
    "--autoplay-policy=user-gesture-required",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const registro = [];
try {
  for (const [width, height] of TAMANOS) {
    const movil = width < 768;
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: movil,
      hasTouch: movil,
      reducedMotion: reducido ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    const errores = [];
    const fallos = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) fallos.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const tag = `${width}x${height}`;
    await page.screenshot({ path: `${salida}${tag}-pantalla.png` });
    // recorrer la página para disparar las revelaciones y la carga diferida
    const alto = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y < alto; y += Math.round(height * 0.6)) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(140);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(600);
    const secciones = await page.evaluate(() =>
      [
        ...document.querySelectorAll("main>section, .cinta-contenedor, footer"),
      ].map((s, i) => s.id || s.className.split(" ")[0] || `s${i}`),
    );
    for (const [i, nombre] of secciones.entries()) {
      const loc = page
        .locator("main>section, .cinta-contenedor, footer")
        .nth(i);
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      const caja = await loc.boundingBox();
      if (!caja || caja.height < 2) continue;
      // la captura de sección es lo que se ve en pantalla: el viewport alineado con el inicio de la sección
      await page.evaluate(
        (top) => scrollTo(0, top + scrollY - 0),
        (await loc.evaluate((e) => e.getBoundingClientRect().top)) - 0,
      );
      await page.waitForTimeout(700);
      await page.screenshot({
        path: `${salida}${tag}-${String(i).padStart(2, "0")}-${nombre}.png`,
      });
    }
    const datos = await page.evaluate(() => {
      const rotas = [...document.images]
        .filter(
          (i) =>
            i.complete &&
            i.naturalWidth === 0 &&
            i.getAttribute("loading") !== "lazy",
        )
        .map((i) => i.src);
      const anchos = [...document.querySelectorAll("body *")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.width > 0 &&
            (r.right > innerWidth + 1 || r.left < -1) &&
            getComputedStyle(e).position !== "fixed"
          );
        })
        .filter(
          (e) =>
            !e.closest(".cinta, [aria-hidden='true'] .marquesina, .marquesina"),
        )
        .slice(0, 8)
        .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`);
      return {
        desborde: document.documentElement.scrollWidth - innerWidth,
        rotas,
        fueraDelAncho: anchos,
        alto: document.documentElement.scrollHeight,
      };
    });
    if (!soloSecciones && !sinCompleta) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(400);
      await page.screenshot({
        path: `${salida}${tag}-completa.png`,
        fullPage: true,
      });
    }
    registro.push({ tamano: tag, ...datos, errores, fallos });
    console.log(
      tag,
      JSON.stringify({ ...datos, errores: errores.length, fallos }),
    );
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${salida}registro.json`, JSON.stringify(registro, null, 2));
