import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const salida = fileURLToPath(
  new URL("../../auditoria/cinta-glass-referentes/capturas/", import.meta.url),
);
const opcion = process.argv.indexOf("--url");
const url = opcion < 0 ? "http://localhost:5195" : process.argv[opcion + 1];
await mkdir(salida, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const resultados = [];
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [1920, 1080],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    // Se comprueba el destino del enlace sin cargar perfiles ni enviar tráfico a Instagram.
    await context.route("https://www.instagram.com/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Destino interceptado para QA</title>",
      }),
    );
    const page = await context.newPage();
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".cinta-contenedor").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(
      page.locator(".cinta-pista").first().locator(".cinta-secuencia"),
    ).toHaveCount(3);
    await page
      .locator(".cinta-contenedor")
      .screenshot({ path: `${salida}cinta-${width}.png` });

    await page.locator(".cerebro-ilustracion").scrollIntoViewIfNeeded();
    await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
      "data-fuente-activa",
      "0",
      { timeout: 14000 },
    );
    await page.waitForTimeout(600);
    await page
      .locator(".fuentes-indice")
      .screenshot({ path: `${salida}glass-${width}.png` });
    const glass = await page
      .locator('[data-cta="nodo-propia"]')
      .evaluate((e) => {
        const s = getComputedStyle(e, "::before");
        return {
          fondo: s.backgroundImage,
          desenfoque: s.backdropFilter,
          opacidad: s.opacity,
        };
      });
    await page.locator('[data-cta="nodo-referentes"]').click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.locator(".referentes-panel").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page
      .locator(".referentes-panel")
      .screenshot({ path: `${salida}referentes-${width}.png` });
    const referentes = await page
      .locator(".referentes-panel a")
      .evaluateAll((enlaces) =>
        enlaces.map((a) => {
          const img = a.querySelector("img"),
            nombre = a.querySelector("figcaption");
          const i = img.getBoundingClientRect(),
            n = nombre.getBoundingClientRect();
          return {
            nombre: nombre.textContent,
            foto: img.getAttribute("src"),
            instagram: a.href,
            diferenciaCentros: Math.abs(i.x + i.width / 2 - n.x - n.width / 2),
            carga: img.complete && img.naturalWidth > 0,
          };
        }),
      );
    expect(referentes).toHaveLength(4);
    expect(referentes.every((r) => r.carga && r.diferenciaCentros < 1)).toBe(
      true,
    );
    const destinos = [];
    if (width === 1440) {
      for (const enlace of await page.locator(".referentes-panel a").all()) {
        for (const selector of ["img", "figcaption"]) {
          const [popup] = await Promise.all([
            page.waitForEvent("popup"),
            enlace.locator(selector).click(),
          ]);
          await popup.waitForLoadState("domcontentloaded");
          expect(popup.url()).toBe(await enlace.getAttribute("href"));
          destinos.push({ elemento: selector, url: popup.url() });
          await popup.close();
        }
      }
    }
    const desborde = await page.evaluate(
      () =>
        document.documentElement.scrollWidth > innerWidth ||
        document.querySelector(".conocimiento-cuerpo").scrollWidth >
          document.querySelector(".conocimiento-cuerpo").clientWidth,
    );
    expect(desborde).toBe(false);
    expect(errores).toEqual([]);
    resultados.push({
      width,
      height,
      glass,
      referentes,
      destinos,
      desborde,
      errores,
    });
    console.log(
      `${width} x ${height}: tres secuencias espaciadas, glass y referentes correctos.`,
    );
    await context.close();
  }
  await writeFile(
    `${salida}registro.json`,
    JSON.stringify(resultados, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
