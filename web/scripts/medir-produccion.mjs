import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile, readdir, stat, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";
const posicionEtapa = process.argv.indexOf("--etapa");
const etapa = posicionEtapa < 0 ? "" : process.argv[posicionEtapa + 1];
if (posicionEtapa >= 0 && (!etapa || !/^[a-z0-9-]+$/.test(etapa)))
  throw new Error(
    "La etapa debe contener solo letras minúsculas, números y guiones.",
  );
const auditoria = join(
  fileURLToPath(new URL("../../auditoria/", import.meta.url)),
  etapa,
);
await mkdir(join(auditoria, "capturas"), { recursive: true });
const salida = fileURLToPath(new URL("../out/", import.meta.url));
const browser = await chromium.launch({ channel: "chrome", headless: true });
const resultados = [];
try {
  for (const movil of [false, true]) {
    const context = await browser.newContext({
      viewport: movil
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      isMobile: movil,
      hasTouch: movil,
    });
    const page = await context.newPage();
    const errores = [];
    const fallos = [];
    const envios = [];
    page.on("request", (r) => {
      if (r.method() === "POST") envios.push(r.url());
    });
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errores.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) fallos.push({ url: r.url(), estado: r.status() });
    });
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
      window.__qa = { lcp: 0, cls: 0, tareas: [] };
      new PerformanceObserver((lista) => {
        for (const e of lista.getEntries()) window.__qa.lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((lista) => {
        for (const e of lista.getEntries())
          if (!e.hadRecentInput) window.__qa.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((lista) => {
        for (const e of lista.getEntries()) window.__qa.tareas.push(e.duration);
      }).observe({ type: "longtask", buffered: true });
    });
    await page.goto("http://localhost:5200", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const carga = await page.evaluate(() => ({
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      ...window.__qa,
      recursos: performance.getEntriesByType("resource").map((r) => ({
        url: new URL(r.name).pathname,
        tipo: r.initiatorType,
        transferidos: r.transferSize,
        comprimidos: r.encodedBodySize,
        originales: r.decodedBodySize,
      })),
      ancho: innerWidth,
      contenido: document.documentElement.scrollWidth,
    }));
    await page.screenshot({
      path: join(
        auditoria,
        "capturas",
        `b-produccion-${movil ? "movil" : "escritorio"}.png`,
      ),
    });
    await page.locator('[data-cta="inicio"]').click();
    await page.getByLabel("¿Qué vendés?", { exact: true }).waitFor();
    const ultima = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((r) => new URL(r.name).pathname),
    );
    await page
      .getByLabel("¿Qué vendés?", { exact: true })
      .fill("Consultoría, prueba local sin envío.");
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await page.getByLabel("De US$1.000 a US$4.999", { exact: true }).check();
    await page.getByLabel("¿A dónde querés llegar?", { exact: true }).waitFor();
    await page
      .getByLabel("¿A dónde querés llegar?", { exact: true })
      .fill("Revisar el recorrido del formulario.");
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await page.getByLabel("Crear contenido", { exact: true }).check();
    await page.locator("#f-nombre").waitFor();
    await page.locator("#f-nombre").fill("Prueba local");
    await page.locator("#f-email").fill("qa@example.com");
    await page.getByRole("checkbox").check();
    await page.screenshot({
      path: join(
        auditoria,
        "capturas",
        `b-produccion-contacto-${movil ? "movil" : "escritorio"}.png`,
      ),
    });
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole("status")).toContainText(
      "Tus respuestas no se enviaron.",
    );
    expect(envios).toHaveLength(0);
    await page
      .getByRole("button", { name: "Seguir recorriendo", exact: true })
      .click();
    await page.locator(".libro-enlace--roadmap").click();
    await page.locator(".documento").waitFor();
    await page.getByRole("button", { name: "Ejemplo siguiente" }).click();
    await page.getByRole("button", { name: "Cerrar", exact: true }).click();
    await page.getByRole("link", { name: "Términos y privacidad" }).click();
    await page.locator("#privacidad").waitFor();
    await page.getByRole("link", { name: "← Volver", exact: true }).click();
    await expect(page.locator("h1")).toContainText("Roadmap y");
    resultados.push({
      perfil: movil
        ? "Móvil: CPU ×4, 1,6 Mbps, latencia 100 ms"
        : "Escritorio: conexión local sin limitación",
      mediciones: carga,
      cargaDiferidaFormulario: ultima.filter(
        (r) => !carga.recursos.some((e) => e.url === r),
      ),
      demostracionSinEnvio: envios.length === 0,
      errores,
      fallos,
    });
    await context.close();
  }
  const tamanos = {
    archivos: 0,
    total: 0,
    js: 0,
    jsGzip: 0,
    css: 0,
    cssGzip: 0,
  };
  async function sumar(dir) {
    for (const f of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) await sumar(p);
      else {
        const s = await stat(p);
        tamanos.archivos++;
        tamanos.total += s.size;
        const ext = extname(p);
        if (ext === ".js" || ext === ".css") {
          const clave = ext === ".js" ? "js" : "css";
          tamanos[clave] += s.size;
          tamanos[clave + "Gzip"] += gzipSync(await readFile(p)).length;
        }
      }
    }
  }
  await sumar(salida);
  await mkdir(auditoria, { recursive: true });
  const informe = {
    fecha: new Date().toISOString(),
    nota: "Mediciones de laboratorio de una ejecución por perfil, en Chrome de esta computadora. No son datos de usuarios reales ni predicen conversión.",
    tamanos,
    resultados,
  };
  await writeFile(
    join(auditoria, "rendimiento-produccion.json"),
    JSON.stringify(informe, null, 2) + "\n",
  );
  console.log(
    JSON.stringify(
      {
        tamanos,
        perfiles: resultados.map((r) => ({
          perfil: r.perfil,
          fcpMs: r.mediciones.fcp,
          lcpMs: r.mediciones.lcp,
          cls: r.mediciones.cls,
          jsInicial: r.mediciones.recursos
            .filter((x) => x.tipo === "script")
            .reduce((s, r) => s + r.comprimidos, 0),
          transferenciaRecursos: r.mediciones.recursos.reduce(
            (s, r) => s + r.transferidos,
            0,
          ),
          errores: r.errores,
          fallos: r.fallos,
        })),
      },
      null,
      2,
    ),
  );
  if (
    resultados.some(
      (r) => r.errores.length || r.fallos.length || !r.demostracionSinEnvio,
    )
  )
    process.exitCode = 1;
} finally {
  await browser.close();
}
