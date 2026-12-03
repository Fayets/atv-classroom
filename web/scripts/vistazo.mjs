/* Vistazo rápido durante el trabajo (Edge headless, sin audio): captura de una sección en uno o más tamaños.
   node scripts/vistazo.mjs --url http://localhost:5196 --tam 1440x900,390x844 --sel "#inicio" [--espera 2500]
   [--alto-completo] [--reducido]. Guarda en D:/Landings - Copy/ATV/.pruebas-tmp-landing0/ver/ (fuera del repo). */
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};
const url = arg("--url", "http://localhost:5196");
const sel = arg("--sel", "#inicio");
const espera = Number(arg("--espera", "2500"));
const nombre = arg("--nombre", sel.replace(/[^a-z0-9]+/gi, ""));
const salida = "D:/Landings - Copy/ATV/.pruebas-tmp-landing0/ver/";
await mkdir(salida, { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--mute-audio",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
for (const t of arg("--tam", "1440x900").split(",")) {
  const [width, height] = t.split("x").map(Number);
  const movil = width < 768;
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: movil,
    hasTouch: movil,
    reducedMotion: process.argv.includes("--reducido")
      ? "reduce"
      : "no-preference",
  });
  const page = await ctx.newPage();
  const log = [];
  page.on(
    "console",
    (m) =>
      (m.type() === "error" || m.type() === "warning") && log.push(m.text()),
  );
  page.on("pageerror", (e) => log.push("PAGEERROR " + e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    const top =
      el.getBoundingClientRect().top + scrollY - (s === "#inicio" ? 999 : 64);
    scrollTo(0, Math.max(0, top));
  }, sel);
  await page.waitForTimeout(espera);
  const info = await page.evaluate(() => {
    const f = document.querySelector(".conocimiento-visual");
    return {
      dibujo: f?.dataset.dibujo,
      animacion: f?.dataset.animacion,
      activa: f?.dataset.fuenteActiva,
      desborde: document.documentElement.scrollWidth - innerWidth,
    };
  });
  if (process.argv.includes("--alto-completo"))
    await loc.screenshot({ path: `${salida}${nombre}-${t}.png` });
  else await page.screenshot({ path: `${salida}${nombre}-${t}.png` });
  console.log(t, JSON.stringify(info), log.slice(0, 6).join(" | "));
  await ctx.close();
}
await browser.close();
