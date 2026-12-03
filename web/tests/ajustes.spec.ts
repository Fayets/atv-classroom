import { test, expect, type Page } from "@playwright/test";

const REGIONES = [0, 2, 1];
async function abrirCerebro(page: Page) {
  await page.goto("/");
  await page.locator(".cerebro-ilustracion").scrollIntoViewIfNeeded();
  await expect(page.locator(".cerebro-ilustracion canvas")).toHaveClass(
    "cerebro-listo",
  );
}
async function estado(page: Page, indice: number) {
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-fuente-activa",
    String(indice),
    { timeout: 13000 },
  );
  await expect(
    page.locator('.fuentes-indice button[data-activa="true"]'),
  ).toHaveCount(1);
  await expect(
    page.locator(".fuentes-indice button[aria-current]"),
  ).toHaveAttribute(
    "data-cta",
    ["nodo-propia", "nodo-referentes", "nodo-clientes"][indice],
  );
  await expect(page.locator(".cerebro-ilustracion canvas")).toHaveAttribute(
    "data-region",
    String(REGIONES[indice]),
  );
}
async function rojo(page: Page) {
  return page
    .locator(".cerebro-ilustracion canvas")
    .evaluate((elemento: HTMLCanvasElement) => {
      const ctx = elemento.getContext("2d")!;
      const { data } = ctx.getImageData(0, 0, elemento.width, elemento.height);
      let n = 0,
        x = 0,
        y = 0;
      for (let i = 0; i < data.length; i += 4)
        if (data[i] > 130 && data[i] > data[i + 1] * 1.7 && data[i + 3] > 100) {
          n++;
          x += (i / 4) % elemento.width;
          y += Math.floor(i / 4 / elemento.width);
        }
      return { n, x: x / n, y: y / n };
    });
}

test("hero sin eyebrow, oferta intacta y encabezado con marca oficial", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#inicio .hero-ficha")).toHaveCount(0);
  await expect(page.locator("#inicio")).not.toContainText("Powered by ATV");
  await expect(page.locator("h1")).toContainText("Te voy a dar un");
  await expect(page.locator("header .marca")).toContainText("Juan IA");
});

test("biblioteca limpia: portadas accesibles, muestras intactas y CTA disponible", async ({
  page,
}) => {
  await page.goto("/");
  const biblioteca = page.locator("#entregables");
  await expect(biblioteca).not.toContainText(
    /Explorar los ejemplos|Ver ejemplos?|Ejemplos ilustrativos\.|Los tuyos se arman con tu negocio/,
  );
  await expect(biblioteca.locator(".libro-indice")).toHaveCount(4);
  await expect(biblioteca.locator(".libro-ejemplo")).toHaveCount(4);
  await expect(biblioteca.locator(".entregables-pie > *")).toHaveCount(1);
  await biblioteca.locator(".libro-enlace--roadmap button").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".doc-etiquetas")).toContainText("14 días");
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await biblioteca.locator('[data-cta="entregables"]').click();
  await expect(page.getByRole("dialog")).toHaveAccessibleName(
    "Armemos tu Roadmap",
  );
});

test("footer de referencia con JUAN IA, contacto y privacidad válidos", async ({
  page,
}) => {
  await page.goto("/");
  const pie = page.locator("footer.pie");
  await expect(pie.locator(".pie-medio")).toHaveText(
    "JUAN IA · Hecho por el equipo de ATV · 2026",
  );
  await expect(pie.locator(".pie-medio b")).toHaveText("JUAN IA");
  await expect(pie).not.toContainText(/Leverage|Classroom/);
  await expect(
    pie.getByRole("link", { name: "Contacto", exact: true }),
  ).toHaveAttribute("href", "#tu-roadmap");
  await expect(
    pie.getByRole("link", { name: "Términos y privacidad" }),
  ).toHaveAttribute("href", "/terminos/");
});

test("Tu Roadmap: composición y materiales vigentes, apertura del visor y conversión", async ({
  page,
}) => {
  await page.goto("/");
  const seccion = page.locator("#tu-roadmap");
  await expect(seccion.locator("h2")).toHaveText("Tu Roadmap.Tus entregables.");
  await expect(seccion.locator(".roadmap-cierre-copy > p")).toHaveText(
    "Personalizados para escalar tu negocio.",
  );
  await expect(seccion.locator(".roadmap-hoja")).toContainText("14 días");
  await expect(seccion.locator(".roadmap-semana")).toHaveCount(2);
  await expect(seccion.locator(".roadmap-hoja")).toContainText(
    "Recuperar las 18 llamadas vacías",
  );
  await seccion.locator("figcaption button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".doc-semana")).toHaveCount(2);
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await seccion.locator('[data-cta="final"]').click();
  await expect(page.getByRole("dialog")).toHaveAccessibleName(
    "Armemos tu Roadmap",
  );
});

test("cinta: tres secuencias espaciadas, velocidad constante y bucle continuo", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".cinta")).toHaveAccessibleName(
    "Tu negocio → Juan IA → Roadmap",
  );
  await expect(page.locator(".cinta button,.cinta a")).toHaveCount(0);
  await page
    .locator(".cinta-contenedor")
    .evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await expect(page.locator(".cinta-contenedor")).toHaveAttribute(
    "data-pausada",
    "false",
  );
  const datos = await page.locator(".marquesina").evaluate((e) => {
    const pistas = [...e.querySelectorAll<HTMLElement>(".cinta-pista")];
    const animaciones = pistas.map((p) => p.getAnimations()[0]);
    const duracion = Number(animaciones[0].effect!.getTiming().duration);
    const retraso = Number(animaciones[0].effect!.getTiming().delay);
    const llevar = (tiempo: number) => {
      animaciones.forEach((a) => {
        a.pause();
        a.currentTime = retraso + tiempo;
      });
      return pistas.map((p) => ({
        x: p.getBoundingClientRect().x,
        y: p.getBoundingClientRect().y,
        tx: new DOMMatrixReadOnly(getComputedStyle(p).transform).m41,
      }));
    };
    const a = llevar(3000),
      b = llevar(4000),
      fin = llevar(duracion - 0.01),
      inicio = llevar(0);
    const secuencias = [...pistas[0].querySelectorAll(".cinta-secuencia")];
    const hueco =
      secuencias[1].querySelector("span")!.getBoundingClientRect().left -
      secuencias[0].querySelector("span:last-child")!.getBoundingClientRect()
        .right;
    return {
      repeticiones: secuencias.length,
      iguales: pistas[0].innerHTML === pistas[1].innerHTML,
      velocidad: a[0].tx - b[0].tx,
      salto: Math.hypot(fin[1].x - inicio[0].x, fin[1].y - inicio[0].y),
      hueco,
    };
  });
  expect(datos.repeticiones).toBe(3);
  expect(datos.iguales).toBe(true);
  expect(datos.velocidad).toBeCloseTo(42, 0);
  expect(datos.salto).toBeLessThan(0.5);
  expect(datos.hueco).toBeGreaterThan(100);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("cerebro automático: las tres regiones originales y la lista avanzan juntas sin hover", async ({
  page,
}) => {
  await abrirCerebro(page);
  const colores = [];
  for (const i of [0, 1, 2]) {
    await estado(page, i);
    if (i === 1) {
      await page.locator('[data-cta="nodo-propia"]').hover();
      await estado(page, 1);
    }
    await page.waitForTimeout(600);
    colores.push(await rojo(page));
  }
  await estado(page, 0);
  expect(colores.every((c) => c.n > 400)).toBe(true);
  expect(colores[0].x).toBeGreaterThan(colores[1].x + 20);
  expect(colores[2].y).toBeLessThan(colores[1].y - 15);
});

test("cerebro: pausa fuera de pantalla, conserva el estado y retoma al volver", async ({
  page,
}) => {
  await abrirCerebro(page);
  await estado(page, 0);
  await page.locator("#tu-roadmap").scrollIntoViewIfNeeded();
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-animacion",
    "pausada",
  );
  const antes = await page.locator("canvas").getAttribute("data-cuadros");
  await page.waitForTimeout(4100);
  await expect(page.locator("canvas")).toHaveAttribute("data-cuadros", antes!);
  await page.locator(".cerebro-ilustracion").scrollIntoViewIfNeeded();
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-animacion",
    "activa",
  );
  await expect
    .poll(
      async () =>
        Number(await page.locator("canvas").getAttribute("data-cuadros")) >
        Number(antes),
    )
    .toBe(true);
});

test("cerebro: responde al evento de pestaña oculta sin dejar animaciones en marcha", async ({
  page,
}) => {
  await abrirCerebro(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-animacion",
    "pausada",
  );
  const antes = await page.locator("canvas").getAttribute("data-cuadros");
  await page.waitForTimeout(500);
  await expect(page.locator("canvas")).toHaveAttribute("data-cuadros", antes!);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-animacion",
    "activa",
  );
});

test("selección manual por teclado conserva el efecto y luego reanuda el ciclo", async ({
  page,
}) => {
  await abrirCerebro(page);
  await page.locator('[data-cta="nodo-clientes"]').focus();
  await estado(page, 2);
  await page.waitForTimeout(4000);
  await estado(page, 2);
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-fuente-activa",
    "0",
    { timeout: 6000 },
  );
});

test("movimiento reducido: cinta legible y cerebro estático con todas las fuentes accesibles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirCerebro(page);
  await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
    "data-animacion",
    "estatica",
  );
  const antes = await page.locator("canvas").getAttribute("data-cuadros");
  await page.waitForTimeout(700);
  await expect(page.locator("canvas")).toHaveAttribute("data-cuadros", antes!);
  await page.locator(".cinta").scrollIntoViewIfNeeded();
  await expect(page.locator(".cinta")).toHaveCSS("transform", "none");
  const visibles = await page
    .locator(".cinta-secuencia")
    .evaluateAll((es) => es.filter((e) => e.getClientRects().length).length);
  expect(visibles).toBe(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("miniatura de clientes: imagen completa 16:9 y tarjetas restantes sin cambios", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const tarjeta = page.locator('[data-cta="nodo-clientes"]');
    await tarjeta.scrollIntoViewIfNeeded();
    const imagen = tarjeta.locator(".fuente-avatar--clientes img");
    await expect(imagen).toHaveAttribute("src", "/img/clientes-llamada.webp");
    await expect(imagen).toHaveCSS("object-fit", "contain");
    await expect
      .poll(() => imagen.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBe(240);
    const rect = await imagen.boundingBox();
    expect(rect!.width / rect!.height).toBeCloseTo(16 / 9, 2);
    await expect(tarjeta).toContainText(
      "Generados para clientes · +225 negocios",
    );
    await expect(page.locator('[data-cta="nodo-propia"] img')).toHaveAttribute(
      "src",
      "/img/juan-avatar.webp",
    );
    await expect(page.locator('[data-cta="nodo-referentes"] img')).toHaveCount(
      4,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test.describe("ciclo en móvil", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test("activación automática de las tres fuentes y sus partículas, sin interacción táctil", async ({
    page,
  }) => {
    await abrirCerebro(page);
    for (const i of [0, 1, 2]) {
      await estado(page, i);
      await page.waitForTimeout(500);
      expect((await rojo(page)).n).toBeGreaterThan(200);
    }
  });
});
