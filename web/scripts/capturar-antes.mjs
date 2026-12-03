import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const salida = fileURLToPath(
  new URL("../../auditoria/capturas/", import.meta.url),
);
await mkdir(salida, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const registro = [];
  for (const [id, url] of [
    ["a", "http://localhost:5191"],
    ["referencia", "http://localhost:5193"],
  ]) {
    for (const [nombre, width, height] of [
      ["escritorio", 1440, 900],
      ["movil", 390, 844],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
      });
      await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${salida}${id}-antes-${nombre}.png` });
      registro.push({
        proyecto: id,
        url,
        viewport: { width, height },
        titulo: await page.title(),
        navegacion: await page
          .locator("nav")
          .innerText()
          .catch(() => ""),
        imagenesRotas: await page
          .locator("img")
          .evaluateAll((imgs) =>
            imgs
              .filter((i) => i.complete && !i.naturalWidth)
              .map((i) => i.getAttribute("src")),
          ),
      });
      await page.close();
    }
  }
  await writeFile(
    `${salida}registro-antes.json`,
    JSON.stringify(registro, null, 2) + "\n",
  );
  console.log(JSON.stringify(registro, null, 2));
} finally {
  await browser.close();
}
