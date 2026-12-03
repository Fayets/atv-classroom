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
// Mide el rojo del cerebro en lo que se ve en pantalla (sirve igual con WebGL o con el respaldo 2D): captura el lienzo
// sin las líneas de las fuentes y cuenta los píxeles rojos y su centro.
async function rojo(page: Page) {
  const png = await page
    .locator(".cerebro-ilustracion canvas")
    .screenshot({ style: ".cerebro-hilos { visibility: hidden !important; }" });
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const lienzo = document.createElement("canvas");
    lienzo.width = img.width;
    lienzo.height = img.height;
    const ctx = lienzo.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
    let n = 0,
      x = 0,
      y = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i] > 130 && data[i] > data[i + 1] * 1.7) {
        n++;
        x += (i / 4) % lienzo.width;
        y += Math.floor(i / 4 / lienzo.width);
      }
    return { n, x: x / n, y: y / n };
  }, png.toString("base64"));
}

test("hero sin eyebrow, oferta intacta y encabezado con marca oficial", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#inicio .hero-ficha")).toHaveCount(0);
  await expect(page.locator("#inicio")).not.toContainText("Powered by ATV");
  await expect(page.locator("h1")).toContainText("Te voy a dar un");
  // el rótulo "Juan IA" del encabezado ahora es el logo SVG (pedido del dueño, 03/12)
  const marca = page.locator("header .marca");
  await expect(marca).toHaveAccessibleName(/Juan IA/);
  await expect(marca.locator("img.marca-producto")).toHaveAttribute(
    "alt",
    "Juan IA",
  );
  await expect(marca.locator("img.marca-producto")).toBeVisible();
  await expect(marca).not.toContainText("Juan IA");
});

for (const [ancho, alto] of [
  [2560, 1080],
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [320, 568],
]) {
  test(`promesa de un solo tamaño, sin cortes y sin saltos al cambiar la cifra (${ancho}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const datos = await page.locator("h1").evaluate(async (h1) => {
      const tam = (s: string) =>
        [...h1.querySelectorAll<HTMLElement>(s)].map(
          (e) => getComputedStyle(e).fontSize,
        );
      const pista = h1.querySelector<HTMLElement>(".gira-pista")!;
      const anim = pista.getAnimations()[0];
      const columna = h1.parentElement!.getBoundingClientRect();
      const medir = () => {
        const r = h1.getBoundingClientRect();
        // ancho real del texto de cada renglón (sin contar el bloque)
        const anchos = [...h1.querySelectorAll(".hero-linea")].map((l) => {
          // ancho del texto visible del renglón (sin el texto oculto para lectores de pantalla)
          const andar = document.createTreeWalker(l, NodeFilter.SHOW_TEXT);
          let izq = Infinity,
            der = -Infinity;
          for (let n = andar.nextNode(); n; n = andar.nextNode()) {
            if (n.parentElement?.closest(".vh")) continue;
            const rango = document.createRange();
            rango.selectNodeContents(n);
            for (const c of rango.getClientRects()) {
              izq = Math.min(izq, c.left);
              der = Math.max(der, c.right);
            }
          }
          return der - izq;
        });
        return { alto: r.height, ancho: r.width, anchos };
      };
      const fotos = [];
      for (const t of [0, 4000, 8000, 12000]) {
        anim?.pause();
        if (anim) anim.currentTime = t;
        await new Promise((ok) => requestAnimationFrame(ok));
        fotos.push(medir());
      }
      return {
        tamanos: [
          ...new Set([
            ...tam(".hero-linea"),
            ...tam(".hero-producto"),
            ...tam(".hero-cifra"),
            ...tam(".gira-pista > span"),
          ]),
        ],
        fotos,
        columna: columna.width,
      };
    });
    expect(datos.tamanos).toHaveLength(1);
    // ningún renglón se sale de la columna
    for (const w of datos.fotos[0].anchos)
      expect(w).toBeLessThanOrEqual(datos.columna + 1);
    // cambiar la cifra no mueve nada
    for (const f of datos.fotos) {
      expect(f.alto).toBeCloseTo(datos.fotos[0].alto, 0);
      expect(f.ancho).toBeCloseTo(datos.fotos[0].ancho, 0);
      expect(f.anchos.at(-1)!).toBeCloseTo(datos.fotos[0].anchos.at(-1)!, 0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("biblioteca limpia: portadas accesibles, muestras intactas y CTA disponible", async ({
  page,
}) => {
  await page.goto("/");
  const biblioteca = page.locator("#entregables");
  await expect(biblioteca).not.toContainText(
    /ejemplos?|Los tuyos se arman con tu negocio/i,
  );
  await expect(biblioteca.locator(".libro-indice")).toHaveCount(4);
  await expect(biblioteca.locator(".entregables-pie > *")).toHaveCount(1);
  await biblioteca.locator(".libro-enlace--roadmap button").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".doc-etiquetas")).toContainText("14 días");
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  // la CTA lleva a la sección "Tu Roadmap" (sin modal)
  await biblioteca.locator('[data-cta="entregables"]').click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator("#tu-roadmap .fp--pagina").getByLabel("¿Qué vendés?", {
      exact: true,
    }),
  ).toBeInViewport();
});

for (const [ancho, alto] of [
  [1440, 900],
  [390, 844],
  [320, 568],
]) {
  test(`footer sin Contacto, equilibrado y con privacidad válida (${ancho}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    const pie = page.locator("footer.pie");
    // la firma como la marca del encabezado: ATV | ícono de Juan IA · Hecho por el equipo de ATV · 2026 (pedido del dueño)
    await expect(pie.locator(".pie-medio")).toContainText(
      "Hecho por el equipo de ATV · 2026",
    );
    await expect(pie.locator("img.pie-juan")).toHaveAttribute(
      "src",
      "/logo/juan-ia.svg",
    );
    await expect(pie.getByRole("img", { name: "Juan IA" })).toBeVisible();
    await expect(pie).not.toContainText(/Leverage|Classroom|Contacto/);
    await expect(pie.getByRole("link")).toHaveCount(2); // el logo (vuelve al inicio) y Términos y privacidad
    await expect(
      pie.getByRole("link", { name: "Términos y privacidad" }),
    ).toHaveAttribute("href", "/terminos/");
    const cajas = await pie.evaluate((p) => {
      const r = (s: string) => p.querySelector(s)!.getBoundingClientRect();
      const env = r(".env"),
        logo = r(".pie-logo img"),
        juan = r(".pie-juan"),
        medio = r(".pie-medio"),
        nav = r("nav");
      const choca = (a: DOMRect, b: DOMRect) =>
        a.right > b.left &&
        b.right > a.left &&
        a.bottom > b.top &&
        b.bottom > a.top;
      // los renglones del texto (solo los nodos de texto: la caja del "·" es más alta y empieza más arriba)
      const lineas = new Set<number>();
      const recorrido = document.createTreeWalker(
        p.querySelector(".pie-medio")!,
        NodeFilter.SHOW_TEXT,
      );
      for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
        const rango = document.createRange();
        rango.selectNodeContents(n);
        for (const c of rango.getClientRects())
          if (c.width > 0) lineas.add(Math.round(c.top + c.height / 2));
      }
      return {
        izq: logo.left - env.left,
        der: env.right - nav.right,
        ordenMarca: logo.right < juan.left,
        encimados:
          choca(logo, nav) ||
          choca(juan, nav) ||
          choca(medio, nav) ||
          choca(logo, juan),
        // en PC la firma sigue al ícono de Juan IA, en el mismo renglón
        mismaFila: Math.abs(
          juan.top + juan.height / 2 - (medio.top + medio.height / 2),
        ),
        renglonesFirma: lineas.size,
        renglonesEnlace: Math.round(
          nav.height /
            parseFloat(getComputedStyle(p.querySelector("nav a")!).lineHeight),
        ),
      };
    });
    expect(cajas.encimados).toBe(false);
    expect(cajas.ordenMarca).toBe(true);
    expect(cajas.renglonesEnlace).toBe(1);
    expect(cajas.renglonesFirma).toBe(1);
    expect(cajas.izq).toBeGreaterThanOrEqual(-1);
    expect(cajas.der).toBeGreaterThanOrEqual(-1);
    if (ancho > 700) expect(cajas.mismaFila).toBeLessThan(3);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("Tu Roadmap: sin carpeta ni botón al modal, el formulario ya está en la sección", async ({
  page,
}) => {
  await page.goto("/");
  const seccion = page.locator("#tu-roadmap");
  await expect(seccion.locator("h2")).toHaveText("Tu Roadmap.Tus entregables.");
  await expect(seccion.locator(".roadmap-conversion-cab > p")).toHaveText(
    "Personalizados para escalar tu negocio.",
  );
  await expect(
    seccion.locator(".roadmap-objeto, .roadmap-hoja, .roadmap-trazo"),
  ).toHaveCount(0);
  await expect(
    seccion.locator('[data-accion], [data-cta="final"]'),
  ).toHaveCount(0);
  const fp = seccion.locator(".fp--pagina");
  await expect(fp).toBeVisible();
  await expect(fp.getByRole("button", { name: "Cerrar" })).toHaveCount(0);
  await expect(fp.locator("form")).toHaveAccessibleName("Armemos tu Roadmap");
  await expect(fp.getByText("Paso 1 de 10")).toBeVisible();
  await expect(fp.getByLabel("¿Qué vendés?", { exact: true })).toBeVisible();
  // en la PC: preguntas a la izquierda y la hoja viva a la derecha, a la misma altura
  const [charla, mesa] = await Promise.all([
    fp.locator(".fp-charla").boundingBox(),
    fp.locator(".fp-mesa").boundingBox(),
  ]);
  expect(mesa!.x).toBeGreaterThanOrEqual(charla!.x + charla!.width - 1);
  expect(Math.abs(mesa!.y - charla!.y)).toBeLessThan(2);
  // cargar la página no mueve el foco ni abre nada
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(() => !!document.activeElement?.closest(".fp")),
  ).toBe(false);
});

test("cinta: cuatro secuencias por pista, velocidad constante y bucle continuo", async ({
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
    const huecos = secuencias
      .slice(1)
      .map(
        (s, i) =>
          s.querySelector("span")!.getBoundingClientRect().left -
          secuencias[i]
            .querySelector("span:last-child")!
            .getBoundingClientRect().right,
      );
    // el hueco entre la última secuencia de una pista y la primera de la otra (la "costura" del bucle)
    const costura =
      pistas[1].querySelector("span")!.getBoundingClientRect().left -
      secuencias
        .at(-1)!
        .querySelector("span:last-child")!
        .getBoundingClientRect().right;
    return {
      repeticiones: secuencias.length,
      // las dos pistas son el mismo marcado (sin contar el brillo, que cada secuencia lleva en su style)
      iguales: (() => {
        const limpio = (p: HTMLElement) => {
          const c = p.cloneNode(true) as HTMLElement;
          c.querySelectorAll("[style]").forEach((n) =>
            n.removeAttribute("style"),
          );
          return c.innerHTML;
        };
        return limpio(pistas[0]) === limpio(pistas[1]);
      })(),
      velocidad: a[0].tx - b[0].tx,
      salto: Math.hypot(fin[1].x - inicio[0].x, fin[1].y - inicio[0].y),
      huecos,
      costura,
      pistaCubre: pistas[0].offsetWidth >= e.clientWidth,
      inclinada: getComputedStyle(e.closest(".cinta")!).transform !== "none",
    };
  });
  expect(datos.repeticiones).toBe(4);
  expect(datos.iguales).toBe(true);
  expect(datos.velocidad).toBeCloseTo(36, 0);
  expect(datos.salto).toBeLessThan(0.5);
  expect(Math.min(...datos.huecos)).toBeGreaterThan(70);
  // todas las separaciones iguales, también en la costura: no hay huecos ni saltos
  for (const h of [...datos.huecos, datos.costura])
    expect(Math.abs(h - datos.huecos[0])).toBeLessThan(1);
  expect(datos.pistaCubre).toBe(true);
  expect(datos.inclinada).toBe(false);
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
    // la señal recorre la línea hasta el tronco (~550 ms) y la onda llena la región (~700 ms más)
    await page.waitForTimeout(1500);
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
  // sin el brillo de la cinta y sin la pila de entregables (queda el carrusel)
  await page.waitForTimeout(300);
  expect(
    await page
      .locator(".cinta-secuencia")
      .first()
      .evaluate((e) => e.style.getPropertyValue("--tn")),
  ).toBe("");
  expect(
    await page
      .locator(".libro-enlace")
      .first()
      .evaluate((e) => getComputedStyle(e).position),
  ).toBe("relative");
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
      await page.waitForTimeout(1500); // línea + onda, como en PC
      expect((await rojo(page)).n).toBeGreaterThan(200);
    }
  });
});

test("cifras de las fuentes: formato 'k/M USD', mismo tamaño y dentro de su columna", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [1920, 1440, 1366, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const datos = await page.evaluate(() =>
      [...document.querySelectorAll(".fuente")].map((el) => {
        const b = el.querySelector(".fuente-dato > b")!;
        const rango = document.createRange();
        rango.selectNodeContents(b);
        const texto = rango.getBoundingClientRect();
        const columna = el.getBoundingClientRect();
        return {
          texto: b.textContent,
          tam: getComputedStyle(b).fontSize,
          izq: texto.left - columna.left,
          der: columna.right - texto.right,
        };
      }),
    );
    expect(datos.map((d) => d.texto)).toEqual([
      "+3MUSD",
      "+285kUSD",
      "+20MUSD",
    ]);
    expect(new Set(datos.map((d) => d.tam)).size).toBe(1);
    for (const d of datos) {
      expect(d.izq, `${width}: ${d.texto}`).toBeGreaterThanOrEqual(0);
      expect(d.der, `${width}: ${d.texto}`).toBeGreaterThanOrEqual(2);
    }
  }
});

test("nota de entregables: la flecha termina justo arriba de una hoja, sin tapar el título ni el Roadmap", async ({
  page,
}) => {
  await page.goto("/");
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator(".biblioteca").scrollIntoViewIfNeeded();
    await page.evaluate(() =>
      document
        .querySelectorAll("[data-revelar]")
        .forEach((e) => e.classList.add("revelado")),
    );
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const nota = document.querySelector(".entregables .mano")!;
      const camino = nota.querySelector("path")!;
      const punta = new DOMPoint(20, 72).matrixTransform(
        camino.getScreenCTM()!,
      );
      const texto = nota.querySelector("span")!.getBoundingClientRect();
      const hojas = [
        ...document.querySelectorAll(".biblioteca-libros .libro"),
      ].map((h) => h.getBoundingClientRect());
      const titulo = document
        .querySelector("#entregables-titulo")!
        .getBoundingClientRect();
      // la de más arriba en la pila (la última) que queda debajo de la punta
      const hoja = [...hojas.slice(1)]
        .reverse()
        .find((h) => punta.x >= h.left && punta.x <= h.right);
      return {
        distancia: hoja ? hoja.top - punta.y : null,
        textoArriba: texto.top - titulo.bottom,
        separacionRoadmap: texto.left - hojas[0].right,
        textoDer: innerWidth - texto.right,
      };
    });
    expect(r.distancia, `${width}`).not.toBeNull();
    expect(r.distancia!, `${width}`).toBeGreaterThanOrEqual(4);
    expect(r.distancia!, `${width}`).toBeLessThanOrEqual(30);
    expect(r.textoArriba, `${width}`).toBeGreaterThan(16);
    expect(r.separacionRoadmap, `${width}`).toBeGreaterThan(24);
    expect(r.textoDer, `${width}`).toBeGreaterThan(16);
  }
});

test("nav del celular: solo la flecha (22 px, centrada) con 44 px para tocar; hero sin 'Ver los entregables'", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#inicio")).not.toContainText(
    "Ver los entregables",
  );
  await expect(page.locator("#inicio .hero-acciones > *")).toHaveCount(1);
  for (const width of [979, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const cta = page.locator('[data-cta="barra"]');
    await expect(cta).toHaveAccessibleName("Quiero mi Roadmap");
    await expect(cta).toHaveAttribute("href", "#tu-roadmap");
    const m = await cta.evaluate((a) => {
      const r = a.getBoundingClientRect();
      const f = a.querySelector(".flecha")!.getBoundingClientRect();
      const s = a.querySelector(".flecha svg")!.getBoundingClientRect();
      const textos = [...a.querySelectorAll("span > span")].filter(
        (e) => (e as HTMLElement).offsetWidth > 0,
      ).length;
      return {
        ancho: r.width,
        alto: r.height,
        flecha: [f.width, f.height],
        desvio: [
          Math.abs(f.left + f.width / 2 - (r.left + r.width / 2)),
          Math.abs(f.top + f.height / 2 - (r.top + r.height / 2)),
          Math.abs(s.left + s.width / 2 - (f.left + f.width / 2)),
          Math.abs(s.top + s.height / 2 - (f.top + f.height / 2)),
        ],
        textos,
      };
    });
    expect(m.ancho, `${width}`).toBeGreaterThanOrEqual(44);
    expect(m.alto, `${width}`).toBeGreaterThanOrEqual(44);
    expect(m.flecha, `${width}`).toEqual([22, 22]);
    for (const d of m.desvio) expect(d, `${width}`).toBeLessThanOrEqual(1);
    expect(m.textos, `${width}`).toBe(0);
  }
});

// La cinta con el efecto de la landing A (pedido del dueño, 03/12): "Tu negocio" se enciende, luz por la flecha, "Juan IA",
// otra luz y "Roadmap" en rojo. El avance sale de la posición: se recorre una secuencia entera de corrimiento con las
// animaciones en pausa y en cada punto se mira qué brilla.
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`cinta (${width}px): el efecto acompaña el corrimiento y solo lo hace la secuencia que cruza el medio`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page
      .locator(".cinta-contenedor")
      .evaluate((e) =>
        e.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await expect(page.locator(".cinta-contenedor")).toHaveAttribute(
      "data-pausada",
      "false",
    );
    const muestras = await page.locator(".marquesina").evaluate(async (e) => {
      const banda = e.closest(".cinta-contenedor")!.getBoundingClientRect();
      const pistas = [...e.querySelectorAll<HTMLElement>(".cinta-pista")];
      const animaciones = pistas.map((p) => p.getAnimations()[0]);
      const secuencias = [
        ...e.querySelectorAll<HTMLElement>(".cinta-secuencia"),
      ];
      const periodo = (secuencias[0].offsetWidth / 36) * 1000;
      const cuadro = () =>
        new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        );
      const salida = [];
      for (let n = 0; n < 30; n++) {
        animaciones.forEach((a) => {
          a.pause();
          a.currentTime = 3000 + (n * periodo) / 30;
        });
        await cuadro();
        salida.push(
          secuencias.map((s) => {
            const r = s.getBoundingClientRect();
            const v = (k: string) =>
              parseFloat(s.style.getPropertyValue(k) || "0");
            const k = Math.min(0.5, Math.max(0.08, r.width / banda.width / 2));
            const u = (r.left + r.width / 2 - banda.left) / banda.width;
            return {
              p: (0.5 + k - u) / (2 * k),
              tn: v("--tn"),
              f1: v("--f1o"),
              jia: v("--jia"),
              f2: v("--f2o"),
              rm: v("--rm"),
            };
          }),
        );
      }
      return salida;
    });
    const brilla = (m: (typeof muestras)[number][number]) =>
      Math.max(m.tn, m.f1, m.jia, m.f2, m.rm) > 0.001;
    const maximo = { tn: 0, f1: 0, jia: 0, f2: 0, rm: 0 };
    for (const muestra of muestras) {
      const encendidas = muestra.filter(brilla);
      // nunca dos a la vez, y solo la que está cruzando el medio
      expect(encendidas.length).toBeLessThanOrEqual(1);
      for (const m of encendidas) {
        expect(m.p).toBeGreaterThan(0);
        expect(m.p).toBeLessThan(1);
        // en orden: primero tu negocio, al final el Roadmap
        if (m.tn > 0.75) expect(m.rm).toBe(0);
        if (m.tn > 0.75) expect(m.p).toBeLessThan(0.34);
        if (m.rm > 0.75) expect(m.tn).toBe(0);
        if (m.rm > 0.75) expect(m.p).toBeGreaterThan(0.62);
        for (const k of Object.keys(maximo) as (keyof typeof maximo)[])
          maximo[k] = Math.max(maximo[k], m[k]);
      }
    }
    // en un recorrido se ven los cinco tiempos
    for (const v of Object.values(maximo)) expect(v).toBeGreaterThan(0.75);
  });
}

// Entregables en el celular: la pila de la landing A (pedido del dueño, 03/12). Al bajar, cada documento queda pegado
// debajo del nav, 14 px más abajo que el anterior; los de atrás se achican y se oscurecen.
test("entregables en el celular: pila al scrollear, escalonada, sin desbordar y con el visor a mano", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const libros = page.locator(".biblioteca-libros > .libro-enlace");
  await expect(libros).toHaveCount(4);
  expect(
    await libros.first().evaluate((e) => getComputedStyle(e).position),
  ).toBe("sticky");
  await page
    .locator(".biblioteca")
    .evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" }));
  // los documentos entran con una animación (suben 28 px): se mide cuando terminó
  await expect(page.locator(".biblioteca")).toHaveClass(/revelado/);
  await libros.evaluateAll((es) =>
    Promise.all(es.flatMap((e) => e.getAnimations()).map((a) => a.finished)),
  );
  // baja de a poco hasta que el último documento se pega
  const pila = await page.evaluate(async () => {
    const es = [
      ...document.querySelectorAll<HTMLElement>(
        ".biblioteca-libros > .libro-enlace",
      ),
    ];
    const pegado = (e: HTMLElement) => parseFloat(getComputedStyle(e).top);
    const cuadro = () =>
      new Promise((ok) =>
        requestAnimationFrame(() => requestAnimationFrame(ok)),
      );
    for (let i = 0; i < 200; i++) {
      if (es[3].getBoundingClientRect().top <= pegado(es[3]) + 0.5) break;
      scrollBy({ top: 12, behavior: "instant" });
      await cuadro();
    }
    await cuadro();
    const nav =
      document.querySelector(".nav")?.getBoundingClientRect().bottom ?? 0;
    return {
      nav,
      tops: es.map((e) => e.getBoundingClientRect().top),
      escalas: es.map((e) =>
        parseFloat(e.style.getPropertyValue("--pila-escala") || "1"),
      ),
      oscuros: es.map((e) =>
        parseFloat(e.style.getPropertyValue("--pila-oscuro") || "0"),
      ),
      desborda: document.documentElement.scrollWidth > innerWidth,
    };
  });
  // escalonada: el primero debajo del nav (sin tocarlo) y cada uno 14 px más abajo
  expect(pila.tops[0]).toBeGreaterThan(pila.nav + 8);
  for (let i = 1; i < 4; i++)
    expect(Math.abs(pila.tops[i] - pila.tops[i - 1] - 14)).toBeLessThanOrEqual(
      1,
    );
  // los de atrás, más chicos y más oscuros; el de adelante, entero
  for (let i = 1; i < 4; i++) {
    expect(pila.escalas[i]).toBeGreaterThan(pila.escalas[i - 1]);
    expect(pila.oscuros[i]).toBeLessThan(pila.oscuros[i - 1]);
  }
  expect(pila.escalas[3]).toBe(1);
  expect(pila.oscuros[3]).toBe(0);
  expect(pila.escalas[0]).toBeGreaterThanOrEqual(0.84);
  expect(pila.desborda).toBe(false);
  // el de adelante abre su ejemplo
  await libros.nth(3).locator(".libro-indice").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
