import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const salida = fileURLToPath(
  new URL("../../auditoria/ajustes-visuales/capturas/", import.meta.url),
);
await mkdir(salida, { recursive: true });
const navegador = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [nombre, url] of [
    ["b", "http://localhost:5195"],
    ["referencia", "http://localhost:5193"],
  ]) {
    if (process.argv.includes("--solo-referencia") && nombre === "b") continue;
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const pagina = await navegador.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
      });
      await pagina.goto(url, { waitUntil: "networkidle" });
      await pagina.evaluate(() => document.fonts.ready);
      await pagina.screenshot({
        path: `${salida}${nombre}-antes-${width}-inicio.png`,
      });
      if (nombre === "b")
        for (const [parte, selector] of [
          ["conocimiento", ".conocimiento-visual"],
          ["entregables", "#entregables"],
          ["roadmap", "#tu-roadmap"],
        ]) {
          await pagina.locator(selector).scrollIntoViewIfNeeded();
          await pagina.waitForTimeout(800);
          await pagina.locator(selector).screenshot({
            path: `${salida}${nombre}-antes-${width}-${parte}.png`,
          });
        }
      else {
        await pagina.evaluate(() => {
          const cinta = document.querySelector(".cinta");
          if (window.__lenis)
            window.__lenis.scrollTo(cinta, { immediate: true, offset: -150 });
          else cinta.scrollIntoView({ block: "center" });
        });
        await pagina.waitForTimeout(500);
        const clip = await pagina.locator(".cinta").evaluate((e) => {
          const r = e.getBoundingClientRect();
          return {
            x: 0,
            y: Math.max(0, r.top - 6),
            width: document.documentElement.clientWidth,
            height: r.height + 12,
          };
        });
        await pagina.screenshot({
          path: `${salida}${nombre}-antes-${width}-cinta.png`,
          clip,
        });
      }
      await pagina.locator("footer").scrollIntoViewIfNeeded();
      await pagina.waitForTimeout(800);
      await pagina
        .locator("footer")
        .screenshot({ path: `${salida}${nombre}-antes-${width}-pie.png` });
      await pagina.close();
    }
  }
  console.log(
    process.argv.includes("--solo-referencia")
      ? "Capturas de la referencia guardadas; capturas previas de B preservadas."
      : "Capturas previas de B y de la referencia guardadas.",
  );
} finally {
  await navegador.close();
}
