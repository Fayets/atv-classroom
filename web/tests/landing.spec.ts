import {
  test,
  expect,
  type Locator,
  type Page,
  type Route,
} from "@playwright/test";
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
/* El formulario vive solo en la sección "Tu Roadmap": todas las CTA llevan hasta ahí y en esta landing no se abre un
   modal (pedido del dueño, 03/12). Las pruebas trabajan dentro de la sección ("zona"). */
type Zona = Locator;
const enPagina = (page: Page): Zona => page.locator("#tu-roadmap .fp--pagina");
// como una persona: aprieta la CTA del inicio y llega a la sección, con la primera pregunta a la vista
async function abrir(page: Page) {
  await page.locator('[data-cta="inicio"]').click();
  const f = enPagina(page);
  await expect(f.getByLabel("¿Qué vendés?", { exact: true })).toBeInViewport();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  return f;
}
async function completarNegocio(
  page: Page,
  rango = "De 1k a menos de 5k USD",
  zona?: Zona,
) {
  const f = zona ?? (await abrir(page));
  await f
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Un programa de nutrición que vendo por llamada.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByLabel(rango, { exact: true }).check();
  await expect(
    f.getByLabel("¿A dónde querés llegar?", { exact: true }),
  ).toBeVisible();
  await f
    .getByLabel("¿A dónde querés llegar?", { exact: true })
    .fill("Llegar a 10 clientes nuevos.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByLabel("Convertir más ventas", { exact: true }).check();
  // las 5 preguntas de prueba (EMBUDO.pruebas): con el mouse, elegir una opción ya pasa a la siguiente
  for (const opcion of [
    "Redes sociales",
    "De 2 a 5 personas",
    "De 500 USD a 2k USD",
    "De 5 a 10 horas",
  ])
    await f.getByLabel(opcion, { exact: true }).check();
  await f
    .getByLabel("¿Qué querés resolver primero?", { exact: true })
    .fill("Ordenar el seguimiento de los clientes.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(f.locator('[name="nombre"]')).toBeVisible();
  return f;
}
async function contacto(f: Zona, telefono = "") {
  await f.getByLabel("Nombre", { exact: true }).fill("Prueba QA");
  await f.getByLabel("Email", { exact: true }).fill("prueba-qa@example.com");
  if (telefono) await f.locator('[name="whatsapp"]').fill(telefono);
  await f.getByRole("checkbox").check();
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
  // lo que oye un lector de pantalla: la frase completa con las cuatro cifras (la cifra que gira está oculta para él)
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Te voy a dar un Roadmap y entregables para escalar tu negocio a 10k, 50k, 100k o 250k USD",
  );
  // formato "10k USD" (pedido del dueño, 03/12): cada cifra con su USD
  await expect(page.locator(".gira-pista > span")).toHaveText([
    "10k USD",
    "50k USD",
    "100k USD",
    "250k USD",
    "10k USD",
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

test("las tres CTA principales llevan a la sección Tu Roadmap, sin modal, y registran una sola pulsación", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('[data-cta="final"]')).toHaveCount(0); // en la sección no hay CTA: ahí está el formulario
  for (const ubicacion of ["barra", "inicio", "entregables"]) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const cta = page.locator(`[data-cta="${ubicacion}"]`);
    // un enlace común: también funciona sin JavaScript
    await expect(cta).toHaveAttribute("href", "#tu-roadmap");
    await cta.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      enPagina(page).getByLabel("¿Qué vendés?", { exact: true }),
    ).toBeInViewport();
    // la sección queda justo debajo del nav
    await expect
      .poll(() =>
        page.evaluate(() =>
          Math.abs(
            Math.round(
              document.getElementById("tu-roadmap")!.getBoundingClientRect()
                .top -
                document.querySelector(".juan-nav")!.getBoundingClientRect()
                  .bottom,
            ),
          ),
        ),
      )
      .toBeLessThanOrEqual(1);
    expect(page.url()).toContain("#tu-roadmap");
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
  ]);
  expect(eventos.every((e) => e.alternativa === "b")).toBe(true);
});

test("las tres fuentes abren autoridad vigente, fotos y atribución; su CTA cierra el panel y lleva a Tu Roadmap", async ({
  page,
}) => {
  await page.goto("/");
  for (const selector of ["nodo-propia", "nodo-referentes", "nodo-clientes"]) {
    await page.locator(`[data-cta="${selector}"]`).click();
    await expect(page.getByRole("dialog")).toContainText("+220k USD al mes");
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
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    enPagina(page).getByLabel("¿Qué vendés?", { exact: true }),
  ).toBeInViewport();
  // el foco sigue desde el título de la sección (no vuelve a la fuente que abrió el panel)
  await expect(page.locator("#final-titulo")).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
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
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    enPagina(page).getByLabel("¿Qué vendés?", { exact: true }),
  ).toBeInViewport();
  await expect(page.locator("#final-titulo")).toBeFocused();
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
  const f = await abrir(page);
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByText("Contame en pocas palabras qué vendés."),
  ).toBeVisible();
  await f
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Asesorías para negocios.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByText(
      "Elegí el rango más cercano a tu facturación de un mes normal.",
    ),
  ).toBeVisible();
  await f.getByLabel("De 1k a menos de 5k USD", { exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(f.getByRole("radiogroup")).toBeVisible();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByText(
      "Contame cuál es tu próximo objetivo, aunque sea en una frase.",
    ),
  ).toBeVisible();
  await f
    .getByLabel("¿A dónde querés llegar?", { exact: true })
    .fill("Conseguir más clientes.");
  await f.getByRole("button", { name: "Atrás", exact: true }).click();
  await expect(
    f.getByLabel("De 1k a menos de 5k USD", { exact: true }),
  ).toBeChecked();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByLabel("¿A dónde querés llegar?", { exact: true }),
  ).toHaveValue("Conseguir más clientes.");
  await expect(f.locator(".fp-hoja")).toContainText("Asesorías para negocios.");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByText("Elegí la opción que más se parezca a lo que te pasa."),
  ).toBeVisible();
  // las preguntas de prueba también se validan (con teclado, elegir no pasa solo)
  await f.getByLabel("Conseguir clientes", { exact: true }).focus();
  await page.keyboard.press("Space");
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(f.getByText("Paso 5 de 10")).toBeVisible();
  await f.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    f.getByText("Elegí la opción que más se acerque."),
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
  const f = await completarNegocio(page);
  await contacto(f);
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("status")).toContainText("Listo, Prueba.");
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
  await expect(f.getByRole("link", { name: "Ver mi Roadmap" })).toHaveAttribute(
    "href",
    "https://example.com/roadmap-prueba",
  );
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

test("segmento B: exige WhatsApp desde 5k USD y conserva su seguimiento aprobado", async ({
  page,
}) => {
  let carga: Record<string, unknown> = {};
  await simular(page, async (route) => {
    carga = route.request().postDataJSON();
    await route.fulfill({ status: 204, headers: cors });
  });
  await page.goto("/");
  const f = await completarNegocio(page, "De 5k a 10k USD");
  await contacto(f);
  await f.locator('button[type="submit"]').click();
  await expect(
    f.getByText(
      "Escribí tu WhatsApp con el código de país, por ejemplo +54 9 11 2345 6789.",
    ),
  ).toBeVisible();
  await f.locator('[name="whatsapp"]').fill("+54 9 11 0000 0000");
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("status")).toContainText(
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
  const f = await completarNegocio(page);
  await f.locator('[name="nombre"]').fill("X");
  await f.locator('[name="email"]').fill("correo-invalido");
  await f.locator('[name="whatsapp"]').fill("123");
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".form-error")).toHaveCount(4);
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
  const f = await completarNegocio(page);
  await contacto(f);
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("alert")).toContainText(
    "No pudimos enviar tus respuestas",
  );
  await expect(f.locator('[name="email"]')).toHaveValue(
    "prueba-qa@example.com",
  );
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("status")).toContainText("Listo, Prueba.");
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
  const f = await completarNegocio(page);
  await contacto(f);
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  await f.locator('[name="email"]').press("Enter");
  await expect(f.getByRole("alert")).toBeVisible();
  expect(envios).toBe(1);
  await expect(f.locator('[name="nombre"]')).toHaveValue("Prueba QA");
});

test("la sesión conserva el negocio y la campaña, sin guardar el contacto", async ({
  page,
}) => {
  await page.goto("/?utm_source=qa");
  const f = await completarNegocio(page);
  await contacto(f);
  const guardado = await page.evaluate(() => ({
    negocio: sessionStorage.getItem("atv-plan-v1"),
    utm: sessionStorage.getItem("atv-utm"),
  }));
  expect(guardado.negocio).toContain("Un programa de nutrición");
  expect(guardado.negocio).toContain("Redes sociales");
  expect(guardado.negocio).not.toMatch(
    /prueba-qa@example|Prueba QA|whatsapp|acepto/,
  );
  await page.reload();
  await page.locator('[data-cta="inicio"]').click();
  await expect(f.locator('[name="nombre"]')).toBeVisible();
  await expect(f.locator('[name="nombre"]')).toHaveValue("");
  await expect(f.locator('[name="email"]')).toHaveValue("");
  // la hoja va de a 5 renglones: el contacto está en la segunda y el negocio en la primera
  await expect(f.locator(".fp-hoja")).toContainText("Ordenar el seguimiento");
  await f.getByRole("button", { name: "Hoja anterior" }).click();
  await expect(f.locator(".fp-hoja")).toContainText("Un programa de nutrición");
  expect(JSON.parse(guardado.utm!)).toMatchObject({ source: "qa" });
});

test("Escape, fondo y confinamiento del foco en el diálogo", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('[data-cta="nodo-propia"]').click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".capa-cargando")).toHaveCount(0);
  await expect(page.locator('[data-cta="panel-conocimiento"]')).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('[data-cta="nodo-propia"]')).toBeFocused();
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
  const f = await completarNegocio(page);
  await contacto(f);
  // sin carteles de "modo de prueba" en pantalla (regla del dueño): el aviso va a la consola
  await expect(f.getByRole("note")).toHaveCount(0);
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("status")).toContainText("Listo,");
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
  const f = await abrir(page);
  await expect(f.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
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

// el formulario está en la página (sin modal): lo cubre la revisión de "landing"
for (const [nombre, selector] of [
  ["landing", ""],
  ["conocimiento", '[data-cta="nodo-propia"]'],
  ["visor", ".libro-enlace--roadmap"],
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

test("Tu Roadmap: el formulario de la página se completa sin abrir el modal", async ({
  page,
}) => {
  let carga: Record<string, unknown> = {};
  await simular(page, async (route) => {
    carga = route.request().postDataJSON();
    await route.fulfill({ status: 200, headers: cors, json: {} });
  });
  await page.goto("/?utm_source=qa");
  const f = enPagina(page);
  await f.scrollIntoViewIfNeeded();
  await completarNegocio(page, "De 1k a menos de 5k USD", f);
  await expect(f.locator(".fp-hoja")).toContainText("9 de 10 respuestas");
  // 10 renglones, de a 5 por hoja: al frente la del paso actual (el contacto, en la segunda)
  await expect(f.locator(".fp-hoja")).toContainText("Hoja 2 de 2");
  await expect(f.locator(".fp-hoja .fp-renglon")).toHaveCount(5);
  await f.getByRole("button", { name: "Hoja anterior" }).click();
  await expect(f.locator(".fp-hoja")).toContainText("Hoja 1 de 2");
  await expect(f.locator(".fp-hoja")).toContainText("Un programa de nutrición");
  await expect(f.locator(".fp-hoja .fp-renglon")).toHaveCount(5);
  // todas las preguntas son de prueba y la página lo dice (pedido expreso del dueño, 03/12)
  await expect(f.locator(".form-prueba")).toHaveText(
    "Preguntas de prueba. Las definitivas las escribe el equipo de ATV.",
  );
  await contacto(f);
  await f.locator('button[type="submit"]').click();
  await expect(f.getByRole("status")).toContainText("Listo, Prueba.");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(carga).toMatchObject({
    origen: "landing-juan-ia",
    version: 1,
    facturacion: { rango: "1k-5k", segmento: "A" },
    preguntasPrueba: {
      canal: "Redes sociales",
      equipo: "De 2 a 5 personas",
      precio: "De 500 USD a 2k USD",
      horas: "De 5 a 10 horas",
      prioridad: "Ordenar el seguimiento de los clientes.",
    },
    utm: { source: "qa" },
  });
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(eventos.filter((e) => e.event === "atv_form_inicio")).toEqual([
    expect.objectContaining({ ubicacion: "pagina" }),
  ]);
  expect(eventos.filter((e) => e.event === "atv_form_envio_ok")).toHaveLength(
    1,
  );
});

test("volver a apretar una CTA lleva al formulario donde quedó, sin abrir otro", async ({
  page,
}) => {
  await page.goto("/");
  const p = enPagina(page);
  await p
    .getByLabel("¿Qué vendés?", { exact: true })
    .fill("Mentorías para dentistas.");
  await p.getByRole("button", { name: "Siguiente", exact: true }).click();
  await p.getByLabel("De 5k a 10k USD", { exact: true }).check();
  await expect(p.getByText("Paso 3 de 10")).toBeVisible();
  // desde arriba, la CTA lleva al mismo formulario, en el mismo paso
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.locator('[data-cta="barra"]').click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(p.getByText("Paso 3 de 10")).toBeInViewport();
  await expect(p.locator(".fp-hoja")).toContainText(
    "Mentorías para dentistas.",
  );
  await expect(p.locator(".fp-hoja")).toContainText("De 5k a 10k USD");
  await expect(page.locator(".fp")).toHaveCount(1);
  const repetidos = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  expect(repetidos).toEqual([]);
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(eventos.filter((e) => e.event === "atv_form_inicio")).toHaveLength(1);
});

test("un solo envío: apretar otra CTA mientras sale no abre nada ni repite el envío", async ({
  page,
}) => {
  let envios = 0;
  await simular(page, async (route) => {
    envios++;
    await new Promise((r) => setTimeout(r, 3000));
    await route.fulfill({ status: 200, headers: cors, json: {} });
  });
  await page.goto("/");
  const p = enPagina(page);
  await completarNegocio(page, "De 1k a menos de 5k USD", p);
  await contacto(p);
  await p.locator('button[type="submit"]').click();
  await expect(p.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  // mientras sale, se aprieta la CTA del nav y se intenta de nuevo con Enter
  await page.locator('[data-cta="barra"]').click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(p.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  await p.locator('[name="email"]').press("Enter");
  await expect(p.getByRole("status")).toContainText("Listo, Prueba.");
  expect(envios).toBe(1);
  const eventos = await page.evaluate(
    () => (window as unknown as Ventana).eventos,
  );
  expect(eventos.filter((e) => e.event === "atv_form_envio_ok")).toHaveLength(
    1,
  );
});

test("sin JavaScript, la sección no muestra un formulario que no puede enviar", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://localhost:5195");
  await expect(page.locator("#tu-roadmap h2")).toBeVisible();
  await expect(page.locator("#tu-roadmap .roadmap-formulario")).toBeHidden();
  await expect(page.locator("#tu-roadmap .sin-js")).toBeVisible();
  await context.close();
});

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
    const f = await completarNegocio(page, "Más de 10k a 50k USD");
    await contacto(f, "+54 9 11 0000 0000");
    await f.locator('button[type="submit"]').click();
    await expect(f.getByRole("status")).toContainText("Listo, Prueba.");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
  for (const [ancho, alto] of [
    [390, 844],
    [390, 664],
    [320, 568],
  ]) {
    test(`Tu Roadmap en el celular (${ancho}×${alto}): sin la hoja, la pregunta a todo el ancho y botones cómodos`, async ({
      page,
    }) => {
      await simular(page, async (route) => {
        await route.fulfill({ status: 200, headers: cors, json: {} });
      });
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto("/");
      const f = enPagina(page);
      await f.scrollIntoViewIfNeeded();
      // sin la hoja del Roadmap en el celular (pedido del dueño, 03/12)
      await expect(f.locator(".fp-mesa")).toBeHidden();
      const [charla, texto, siguiente] = await Promise.all([
        f.locator(".fp-charla").boundingBox(),
        f.locator("textarea").evaluate((t) => getComputedStyle(t).fontSize),
        f.getByRole("button", { name: "Siguiente", exact: true }).boundingBox(),
      ]);
      // la pregunta y los campos, a todo el ancho
      expect(charla!.width).toBeGreaterThanOrEqual(ancho - 1);
      expect(parseFloat(texto)).toBeGreaterThanOrEqual(16); // sin zoom automático en iPhone
      expect(siguiente!.height).toBeGreaterThanOrEqual(44);
      await completarNegocio(page, "De 1k a menos de 5k USD", f);
      // al cambiar de paso, la pregunta nueva queda a la vista
      await expect(f.locator(".form-preg")).toBeInViewport();
      const atras = await f
        .getByRole("button", { name: "Atrás", exact: true })
        .boundingBox();
      expect(atras!.height).toBeGreaterThanOrEqual(44);
      await contacto(f);
      await f.locator('button[type="submit"]').scrollIntoViewIfNeeded();
      await f.locator('button[type="submit"]').click();
      await expect(f.getByRole("status")).toContainText("Listo, Prueba.");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
  test("contacto usable en 320 px con poca altura", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/");
    const f = await completarNegocio(page);
    await contacto(f);
    const rect = await f.locator('button[type="submit"]').boundingBox();
    expect(rect).not.toBeNull();
    await f.locator('button[type="submit"]').scrollIntoViewIfNeeded();
    await expect(f.locator('button[type="submit"]')).toBeInViewport();
    expect(await f.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  });
});
