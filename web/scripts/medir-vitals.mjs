/* Core Web Vitals de laboratorio (rediseño completo, 03/12/2026). Edge headless y sin audio.
   Uso, desde web/:  node scripts/medir-vitals.mjs --etapa antes|despues [--url http://localhost:5195] [--vueltas 3]
   Mide en PC (1440×900, sin limitar) y en celular (390×844, CPU ×4, 1,6 Mbps, 100 ms), con caché vacía en cada vuelta:
   FCP, LCP, CLS (todo el recorrido, bajando hasta el final), TBT aproximado (tareas largas − 50 ms) e INP aproximado
   (la interacción más lenta entre: tocar una fuente del cerebro, abrir una pregunta y elegir una respuesta del formulario).
   Son mediciones de laboratorio en esta PC: no son datos de campo. Guarda en auditoria/rediseno-completo/vitals-<etapa>.json */
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const arg = (n, d) => {
  const i = process.argv.indexOf(n);
  return i < 0 ? d : process.argv[i + 1];
};
const etapa = arg("--etapa", "despues");
const url = arg("--url", "http://localhost:5195");
const vueltas = Number(arg("--vueltas", "3"));
const dir = fileURLToPath(
  new URL("../../auditoria/rediseno-completo/", import.meta.url),
);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--mute-audio",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const mediana = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const salida = { url, fecha: new Date().toISOString(), perfiles: {} };
try {
  for (const movil of [false, true]) {
    const filas = [];
    for (let v = 0; v < vueltas; v++) {
      const context = await browser.newContext({
        viewport: movil
          ? { width: 390, height: 844 }
          : { width: 1440, height: 900 },
        deviceScaleFactor: movil ? 2 : 1,
        isMobile: movil,
        hasTouch: movil,
      });
      const page = await context.newPage();
      const errores = [];
      page.on("pageerror", (e) => errores.push(e.message));
      if (movil) {
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 100,
          downloadThroughput: 200000,
          uploadThroughput: 93750,
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      await page.addInitScript(() => {
        const q = (window.__qa = {
          lcp: 0,
          lcpEl: "",
          cls: 0,
          tbt: 0,
          inp: 0,
          eventos: [],
        });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) {
            q.lcp = e.startTime;
            q.lcpEl = e.element
              ? e.element.tagName + "." + e.element.className
              : e.url || "";
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) q.cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) q.tbt += Math.max(0, e.duration - 50);
        }).observe({ type: "longtask", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (e.interactionId) {
              q.inp = Math.max(q.inp, e.duration);
              q.eventos.push([e.name, Math.round(e.duration)]);
            }
        }).observe({ type: "event", buffered: true, durationThreshold: 16 });
      });
      const t0 = Date.now();
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(movil ? 4500 : 2500);
      const fcp = await page.evaluate(
        () =>
          performance.getEntriesByName("first-contentful-paint")[0]
            ?.startTime ?? null,
      );
      const lcpCarga = await page.evaluate(() => window.__qa.lcp);
      // interacción 1: una fuente del cerebro (si existe)
      const fuente = page.locator('[data-cta="nodo-referentes"]').first();
      if (await fuente.count()) {
        await fuente.dispatchEvent("pointerdown");
        await page.waitForTimeout(400);
      }
      // bajar hasta el final, de a pantallas (el CLS cuenta todo el recorrido)
      const alto = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      for (let y = 0; y < alto; y += 500) {
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(movil ? 220 : 120);
      }
      // interacción 2: abrir una pregunta
      const pregunta = page.locator(".faq summary, #preguntas summary").first();
      if (await pregunta.count()) {
        await pregunta.click();
        await page.waitForTimeout(300);
      }
      // interacción 3: escribir en el formulario de Tu Roadmap y avanzar
      const area = page.locator("#tu-roadmap textarea").first();
      if (await area.count()) {
        await area.scrollIntoViewIfNeeded();
        await area.fill("Consultoría para negocios, medición local.");
        await page.locator("#tu-roadmap button[type=submit]").first().click();
        await page.waitForTimeout(600);
      }
      const qa = await page.evaluate(() => window.__qa);
      const bytes = await page.evaluate(() =>
        performance.getEntriesByType("resource").reduce(
          (a, r) => {
            a.total += r.transferSize;
            if (/\.js/.test(r.name)) a.js += r.transferSize;
            return a;
          },
          { total: 0, js: 0 },
        ),
      );
      filas.push({
        fcp: Math.round(fcp ?? 0),
        lcp: Math.round(lcpCarga),
        lcpElemento: qa.lcpEl,
        cls: Number(qa.cls.toFixed(4)),
        tbt: Math.round(qa.tbt),
        inp: Math.round(qa.inp),
        eventos: qa.eventos.slice(-6),
        transferidos: bytes,
        errores,
        duracion: Date.now() - t0,
      });
      await context.close();
    }
    const clave = movil ? "celular-390x844-cpu4-1.6mbps" : "pc-1440x900";
    salida.perfiles[clave] = {
      vueltas: filas,
      mediana: Object.fromEntries(
        ["fcp", "lcp", "cls", "tbt", "inp"].map((k) => [
          k,
          mediana(filas.map((f) => f[k])),
        ]),
      ),
    };
    console.log(
      clave,
      JSON.stringify(salida.perfiles[clave].mediana),
      filas.map((f) => f.lcpElemento),
    );
  }
} finally {
  await browser.close();
}
await writeFile(`${dir}vitals-${etapa}.json`, JSON.stringify(salida, null, 2));
