import { test, expect, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

type Evento = {
  event: string;
  alternativa: string;
  prueba?: boolean;
  segmento?: string;
  [clave: string]: unknown;
};
type Ventana = Window & { eventos: Evento[]; dataLayer: Evento[] };
const ENDPOINT = "http://127.0.0.1:5198/roadmap";
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "Content-Type",
  "access-control-allow-methods": "POST, OPTIONS",
};

async function capturarEventos(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Ventana;
    w.eventos = [];
    w.dataLayer = [];
    window.addEventListener("atv:medicion", (e) =>
      w.eventos.push((e as CustomEvent).detail),
    );
  });
}
async function abrir(page: Page) {
  await page.locator('[data-cta="inicio"]').click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
}
async function completarNegocio(page: Page, rango = "De US$1.000 a US$4.999") {
  await abrir(page);
  await page
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Un programa de nutrición que vendo por llamada.");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByLabel(rango, { exact: true }).check();
  await expect(
    page.getByLabel("¿A dónde querés llegar?", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("¿A dónde querés llegar?", { exact: true })
    .fill("Llegar a 10 clientes nuevos.");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByLabel("Convertir más ventas", { exact: true }).check();
  await expect(page.locator("#f-nombre")).toBeVisible();
}
async function contacto(page: Page, telefono = "") {
  await page.getByLabel("Nombre", { exact: true }).fill("Prueba QA");
  await page.getByLabel("Email", { exact: true }).fill("prueba-qa@example.com");
  if (telefono) await page.locator("#f-whatsapp").fill(telefono);
  await page.getByRole("checkbox").check();
}
async function simular(page: Page, responder: (route: Route) => Promise<void>) {
  await page.route(ENDPOINT, async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    await responder(route);
  });
}
async function cerrar(page: Page) {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cerrar", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await capturarEventos(page);
});

test("copy vigente, cuatro FAQ cerradas y ausencia de los productos retirados", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText(
    /Te voy a dar unRoadmap yentregablespara escalar tu negocio a/,
  );
  await expect(page.locator(".gira-pista > span")).toHaveText([
    "10K",
    "50K",
    "100K",
    "250K",
    "10K",
  ]);
  await expect(page.locator(".faq details")).toHaveCount(4);
  await expect(page.locator(".faq details[open]")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(
    /Leverage|Classroom|17 agentes|menos de 10 minutos|reservar mi lugar/i,
  );
  await expect(page).toHaveTitle(
    "Juan IA — Tu Roadmap y entregables para escalar tu negocio",
  );
});

test("las cuatro CTA principales abren el mismo formulario y registran una sola pulsación", async ({
  page,
}) => {
  await page.goto("/");
  for (const ubicacion of ["barra", "inicio", "entregables", "final"]) {
    await page.locator(`[data-cta="${ubicacion}"]`).click();
    await expect(page.getByRole("dialog")).toHaveAccessibleName(
      "Armemos tu Roadmap",
    );
    await cerrar(page);
  }
  const eventos = await page.evaluate(() =>
    (window as unknown as Ventana).eventos.filter(
      (e) => e.event === "atv_cta_clic",
    ),
  );
  expect(eventos.map((e) => e.ubicacion)).toEqual([
    "barra",
    "inicio",
    "entregables",
    "final",
  ]);
  expect(eventos.every((e) => e.alternativa === "b")).toBe(true);
});

test("las tres fuentes abren autoridad vigente, fotos y atribución; su CTA abre el formulario", async ({
  page,
}) => {
  await page.goto("/");
  for (const selector of ["nodo-propia", "nodo-referentes", "nodo-clientes"]) {
    await page.locator(`[data-cta="${selector}"]`).click();
    await expect(page.getByRole("dialog")).toContainText("+US$220.000 al mes");
    await expect(page.getByRole("dialog")).toContainText("más de 225 negocios");
    await expect(page.getByRole("dialog")).toContainText(
      "Nombrarlos no implica que participen en Juan IA ni que lo respalden.",
    );
    await expect(page.locator(".referentes-panel img")).toHaveCount(4);
    for (const [nombre, foto, instagram] of [
      ["So Wei Goh", "sg", "https://www.instagram.com/sooweigoh/?hl=es"],
      ["Jeremy Haynes", "jm", "https://www.instagram.com/jeremy"],
      ["Nik Setting", "ns", "https://www.instagram.com/niksetting/?hl=es"],
      ["Jeremy Miner", "jh", "https://www.instagram.com/jeremyleeminer/?hl=es"],
    ]) {
      const perfil = page.locator(".referentes-panel").getByRole("link", {
        name: `${nombre} en Instagram (se abre en otra pestaña)`,
        exact: true,
      });
      await expect(perfil).toHaveAttribute("href", instagram);
      await expect(perfil).toHaveAttribute("target", "_blank");
      await expect(perfil.locator("img")).toHaveAttribute(
        "src",
        `/img/referentes/${foto}.webp`,
      );
      await expect(perfil.locator("figcaption")).toHaveText(nombre);
    }
    await cerrar(page);
  }
  await page.locator('[data-cta="nodo-propia"]').click();
  await page.locator('[data-cta="panel-conocimiento"]').click();
  await expect(page.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
  await cerrar(page);
  await expect(page.locator('[data-cta="nodo-propia"]')).toBeFocused();
});

test("cuatro portadas, seis documentos, selección, flechas y CTA del visor", async ({
  page,
}) => {
  await page.goto("/");
  for (const [id, nombre] of [
    ["roadmap", "Roadmap"],
    ["setting", "Script de setting"],
    ["oferta", "Oferta"],
    ["perfil", "Perfil optimizado"],
  ]) {
    await page.locator(`.libro-enlace--${id}`).click();
    await expect(
      page.locator(".visor-indice button[aria-current]"),
    ).toContainText(nombre);
    await expect(page.locator(".documento-cab")).toContainText(
      "Ejemplo ilustrativo",
    );
    await cerrar(page);
  }
  await page.locator(".libro-enlace--roadmap").click();
  await expect(page.locator(".doc-embudo")).toContainText("90");
  await expect(page.locator(".doc-semana")).toHaveCount(2);
  const nombres = [
    "Roadmap",
    "Script de setting",
    "Oferta",
    "Perfil optimizado",
    "Contenido",
    "Publicidad",
  ];
  for (const nombre of nombres) {
    await page
      .getByRole("navigation", { name: "Categorías de entregables" })
      .getByRole("button", { name: new RegExp(nombre) })
      .click();
    await expect(
      page.locator(".visor-indice button[aria-current]"),
    ).toContainText(nombre);
    await expect(page.locator(".documento > h2")).toBeVisible();
  }
  await page.getByRole("button", { name: "Ejemplo siguiente" }).click();
  await expect(
    page.locator(".visor-indice button[aria-current]"),
  ).toContainText("Roadmap");
  await page.keyboard.press("ArrowRight");
  await expect(
    page.locator(".visor-indice button[aria-current]"),
  ).toContainText("Script de setting");
  await page.getByRole("button", { name: "Ejemplo anterior" }).click();
  await expect(
    page.locator(".visor-indice button[aria-current]"),
  ).toContainText("Roadmap");
  await page.locator('[data-cta="visor-entregables"]').click();
  await expect(page.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
});

test("FAQ nativo: abre una respuesta por vez y mantiene el seguimiento prudente", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("¿Qué voy a recibir?", { exact: true }).click();
  await expect(page.locator(".faq details[open]")).toHaveCount(1);
  await page.getByText("¿Qué pasa después?", { exact: true }).click();
  await expect(page.locator(".faq details[open]")).toHaveCount(1);
  await expect(page.locator(".faq details[open]")).toContainText(
    "Te indicamos los próximos pasos disponibles según la situación de tu negocio.",
  );
});

test("validación de todos los pasos, teclado y vuelta sin perder respuestas", async ({
  page,
}) => {
  await page.goto("/");
  await abrir(page);
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByText("Contame en pocas palabras qué vendés."),
  ).toBeVisible();
  await page
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Asesorías para negocios.");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByText(
      "Elegí el rango más cercano a tu facturación de un mes normal.",
    ),
  ).toBeVisible();
  await page.getByLabel("De US$1.000 a US$4.999", { exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("radiogroup")).toBeVisible();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByText(
      "Contame cuál es tu próximo objetivo, aunque sea en una frase.",
    ),
  ).toBeVisible();
  await page
    .getByLabel("¿A dónde querés llegar?", { exact: true })
    .fill("Conseguir más clientes.");
  await page.getByRole("button", { name: "Atrás", exact: true }).click();
  await expect(
    page.getByLabel("De US$1.000 a US$4.999", { exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByLabel("¿A dónde querés llegar?", { exact: true }),
  ).toHaveValue("Conseguir más clientes.");
  await expect(page.locator(".fp-hoja")).toContainText(
    "Asesorías para negocios.",
  );
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByText("Elegí la opción que más se parezca a lo que te pasa."),
  ).toBeVisible();
});

test("segmento A: WhatsApp opcional, contrato del POST y UTM conservadas", async ({
  page,
}) => {
  let carga: Record<string, unknown> = {};
  await simular(page, async (route) => {
    carga = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      headers: cors,
      json: { planUrl: "https://example.com/roadmap-prueba" },
    });
  });
  await page.goto(
    "/?utm_source=qa&utm_medium=prueba&utm_campaign=alternativa-b&utm_content=hero&utm_term=nutricion",
  );
  await completarNegocio(page);
  await contacto(page);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("status")).toContainText("Listo, Prueba.");
  expect(carga).toMatchObject({
    origen: "landing-juan-ia",
    version: 1,
    facturacion: { rango: "1k-5k", segmento: "A" },
    whatsapp: "",
    consentimiento: true,
    utm: {
      source: "qa",
      medium: "prueba",
      campaign: "alternativa-b",
      content: "hero",
      term: "nutricion",
    },
  });
  await expect(
    page.getByRole("link", { name: "Ver mi Roadmap" }),
  ).toHaveAttribute("href", "https://example.com/roadmap-prueba");
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(eventos.filter((e) => e.event === "atv_form_envio_ok")).toEqual([
    expect.objectContaining({ segmento: "A", prueba: false, alternativa: "b" }),
  ]);
  expect(JSON.stringify(eventos)).not.toMatch(
    /prueba-qa@example|Prueba QA|Un programa de nutrición/,
  );
});

test("segmento B: exige WhatsApp desde US$5.000 y conserva su seguimiento aprobado", async ({
  page,
}) => {
  let carga: Record<string, unknown> = {};
  await simular(page, async (route) => {
    carga = route.request().postDataJSON();
    await route.fulfill({ status: 204, headers: cors });
  });
  await page.goto("/");
  await completarNegocio(page, "De US$5.000 a US$10.000");
  await contacto(page);
  await page.locator('button[type="submit"]').click();
  await expect(
    page.getByText(
      "Escribí tu WhatsApp con el código de país, por ejemplo +54 9 11 2345 6789.",
    ),
  ).toBeVisible();
  await page.locator("#f-whatsapp").fill("+54 9 11 0000 0000");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("status")).toContainText(
    "el equipo de ATV te va a escribir por WhatsApp o por email",
  );
  expect(carga.facturacion).toEqual({ rango: "5k-10k", segmento: "B" });
});

test("contacto: nombre, email, teléfono y consentimiento se validan antes de enviar", async ({
  page,
}) => {
  let envios = 0;
  await simular(page, async (route) => {
    envios++;
    await route.fulfill({ status: 200, headers: cors });
  });
  await page.goto("/");
  await completarNegocio(page);
  await page.locator("#f-nombre").fill("X");
  await page.locator("#f-email").fill("correo-invalido");
  await page.locator("#f-whatsapp").fill("123");
  await page.locator('button[type="submit"]').click();
  await expect(page.locator(".form-error")).toHaveCount(4);
  expect(envios).toBe(0);
});

test("error HTTP y reintento: conserva respuestas y emite una sola conversión real", async ({
  page,
}) => {
  let intentos = 0;
  await simular(page, async (route) => {
    intentos++;
    await route.fulfill({
      status: intentos === 1 ? 500 : 200,
      headers: cors,
      json: {},
    });
  });
  await page.goto("/");
  await completarNegocio(page);
  await contacto(page);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "No pudimos enviar tus respuestas",
  );
  await expect(page.locator("#f-email")).toHaveValue("prueba-qa@example.com");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("status")).toContainText("Listo, Prueba.");
  expect(intentos).toBe(2);
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(
    eventos.filter((e) => e.event === "atv_form_envio_error"),
  ).toHaveLength(1);
  expect(eventos.filter((e) => e.event === "atv_form_envio_ok")).toHaveLength(
    1,
  );
});

test("error de red y doble envío: conserva la entrada y bloquea solicitudes simultáneas", async ({
  page,
}) => {
  let envios = 0;
  await simular(page, async (route) => {
    envios++;
    await new Promise((r) => setTimeout(r, 700));
    await route.abort("failed");
  });
  await page.goto("/");
  await completarNegocio(page);
  await contacto(page);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  await page.locator("#f-email").press("Enter");
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  expect(envios).toBe(1);
  await expect(page.locator("#f-nombre")).toHaveValue("Prueba QA");
});

test("la sesión conserva el negocio y la campaña, sin guardar el contacto", async ({
  page,
}) => {
  await page.goto("/?utm_source=qa");
  await completarNegocio(page);
  await contacto(page);
  const guardado = await page.evaluate(() => ({
    negocio: sessionStorage.getItem("atv-plan-v1"),
    utm: sessionStorage.getItem("atv-utm"),
  }));
  expect(guardado.negocio).toContain("Un programa de nutrición");
  expect(guardado.negocio).not.toMatch(
    /prueba-qa@example|Prueba QA|whatsapp|acepto/,
  );
  await cerrar(page);
  await page.reload();
  await page.locator('[data-cta="inicio"]').click();
  await expect(page.locator("#f-nombre")).toBeVisible();
  await expect(page.locator("#f-nombre")).toHaveValue("");
  await expect(page.locator("#f-email")).toHaveValue("");
  await expect(page.locator(".fp-hoja")).toContainText(
    "Un programa de nutrición",
  );
  expect(JSON.parse(guardado.utm!)).toMatchObject({ source: "qa" });
});

test("Escape, fondo y confinamiento del foco en el diálogo", async ({
  page,
}) => {
  await page.goto("/");
  await abrir(page);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('[data-cta="inicio"]')).toBeFocused();
  await page.locator(".libro-enlace--roadmap").click();
  await page.mouse.click(8, 8);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("el modo de presentación no envía y no registra éxito de backend", async ({
  page,
}) => {
  let solicitudes = 0;
  page.on("request", (r) => {
    if (r.method() === "POST") solicitudes++;
  });
  await page.goto("http://localhost:5195");
  await completarNegocio(page);
  await contacto(page);
  await expect(page.getByRole("note")).toContainText(
    "el envío todavía no está habilitado",
  );
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("status")).toContainText(
    "Tus respuestas no se enviaron.",
  );
  expect(solicitudes).toBe(0);
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(eventos.filter((e) => e.event === "atv_form_envio_ok")).toHaveLength(
    0,
  );
  expect(
    eventos.filter((e) => e.event === "atv_form_envio_prueba"),
  ).toHaveLength(1);
});

test("sin JavaScript: promesa, conocimiento, FAQ, entregables y cerebro de respaldo", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://localhost:5195");
  await expect(page.locator("h1")).toContainText("Roadmap y");
  await expect(page.locator(".cerebro-estatico")).toBeVisible();
  await page.getByText("¿Qué pasa después?", { exact: true }).click();
  await expect(page.locator(".faq details[open]")).toContainText(
    "Te indicamos los próximos pasos",
  );
  await expect(page.locator(".sin-js")).toContainText(
    "necesitás tener JavaScript",
  );
  await context.close();
});

test("movimiento reducido: cifra inicial fija, libros quietos y contenido disponible", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".gira-pista")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".libro--roadmap")).toHaveCSS("transform", "none");
  await expect(page.locator(".gira-pista")).toHaveCSS("transform", "none");
  await abrir(page);
  await expect(page.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
});

test("términos y privacidad migrados, enlaces internos válidos y sin recursos fallidos", async ({
  page,
}) => {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto("/");
  const rotos = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((a) => a.getAttribute("href")!)
        .filter((h) => h.length > 1 && !document.getElementById(h.slice(1))),
    );
  expect(rotos).toEqual([]);
  await page.getByRole("link", { name: "Términos y privacidad" }).click();
  await expect(page.locator("h1")).toHaveText("Términos y privacidad");
  await expect(page.locator("#privacidad")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(
    /Leverage|Classroom|17 agentes/,
  );
  expect(errores).toEqual([]);
});

for (const [nombre, selector] of [
  ["landing", ""],
  ["conocimiento", '[data-cta="nodo-propia"]'],
  ["visor", ".libro-enlace--roadmap"],
  ["formulario", '[data-cta="inicio"]'],
]) {
  test(`accesibilidad automática WCAG A/AA: ${nombre}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    if (selector) {
      await page.locator(selector).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.locator(".capa-cargando")).toHaveCount(0);
    }
    const resultado = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      resultado.violations.map((v) => ({
        id: v.id,
        impacto: v.impact,
        nodos: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  });
}

test.describe("celular", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test("menú, navegación, visor y solicitud con segmento B", async ({
    page,
  }) => {
    await simular(page, async (route) => {
      await route.fulfill({ status: 200, headers: cors, json: {} });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir el menú" }).click();
    await expect(page.locator("#nav-menu")).toBeVisible();
    await page.locator('#nav-menu a[href="#entregables"]').click();
    await expect(page.locator("#nav-menu")).toBeHidden();
    await page.locator(".libro-enlace--roadmap").click();
    await page.getByRole("button", { name: "Ejemplo siguiente" }).click();
    await expect(
      page.locator(".visor-indice button[aria-current]"),
    ).toContainText("Script de setting");
    await cerrar(page);
    await completarNegocio(page, "Más de US$10.000 a US$50.000");
    await contacto(page, "+54 9 11 0000 0000");
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole("status")).toContainText("Listo, Prueba.");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
  test("contacto usable en 320 px con poca altura", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/");
    await completarNegocio(page);
    await contacto(page);
    const rect = await page.locator('button[type="submit"]').boundingBox();
    expect(rect).not.toBeNull();
    await page.locator('button[type="submit"]').scrollIntoViewIfNeeded();
    await expect(page.locator('button[type="submit"]')).toBeInViewport();
    expect(
      await page
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  });
});
