# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ajustes.spec.ts >> cinta: tres secuencias espaciadas, velocidad constante y bucle continuo
- Location: tests\ajustes.spec.ts:124:1

# Error details

```
Error: expect(received).toBeCloseTo(expected, precision)

Expected: 42
Received: 84

Expected precision:    0
Expected difference: < 0.5
Received difference:   42
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Ir al contenido" [ref=e2] [cursor=pointer]:
    - /url: "#contenido"
  - banner [ref=e3]:
    - generic [ref=e4]:
      - link "Juan IA, volver al inicio" [ref=e5] [cursor=pointer]:
        - /url: "#inicio"
        - img "Aumenta tu valor" [ref=e6]
        - generic [ref=e8]: Juan IA
      - navigation "Secciones" [ref=e10]:
        - link "Juan IA" [ref=e11] [cursor=pointer]:
          - /url: "#inicio"
        - link "Entregables" [ref=e12] [cursor=pointer]:
          - /url: "#entregables"
        - link "Preguntas frecuentes" [ref=e13] [cursor=pointer]:
          - /url: "#preguntas"
      - button "Quiero mi Roadmap" [ref=e15] [cursor=pointer]
  - main [ref=e20]:
    - region "Te voy a dar un Roadmap y entregables para escalar tu negocio a US$10K, US$50K, US$100K o US$250K" [ref=e21]:
      - generic [ref=e23]:
        - generic [ref=e24]:
          - heading "Te voy a dar un Roadmap y entregables para escalar tu negocio a US$10K, US$50K, US$100K o US$250K" [level=1] [ref=e25]:
            - generic [ref=e26]: Te voy a dar un
            - generic [ref=e27]: Roadmap yentregables
            - generic [ref=e28]: para escalar tu negocio a
            - generic [ref=e29]:
              - generic [ref=e30]: US$10K, US$50K, US$100K o US$250K
              - generic [aria-hidden] [ref=e31]:
                - generic [ref=e32]: US$
                - generic [ref=e34]:
                  - generic [ref=e35]: 10K
                  - generic [ref=e36]: 50K
                  - generic [ref=e37]: 100K
                  - generic [ref=e38]: 250K
                  - generic [ref=e39]: 10K
          - generic [ref=e40]:
            - button "Quiero mi Roadmap y entregables" [ref=e41] [cursor=pointer]
            - link "Ver los entregables" [ref=e46] [cursor=pointer]:
              - /url: "#entregables"
        - generic [ref=e49]:
          - paragraph [ref=e50]:
            - generic [ref=e51]: El conocimiento detrás de Juan IA
            - generic [aria-hidden] [ref=e52]: ↙
          - generic [aria-hidden] [ref=e53]:
            - generic [ref=e57]: +
            - generic [ref=e58]: +
          - generic [ref=e59]:
            - button "01 +US$3M Generados con mi marca personal" [ref=e60] [cursor=pointer]:
              - generic [ref=e61]: "01"
              - generic [ref=e63]:
                - generic [ref=e64]: +US$3M
                - generic [ref=e65]: Generados con mi marca personal
            - button "02 +US$285K Invertidos en conocimiento" [ref=e68] [cursor=pointer]:
              - generic [ref=e69]: "02"
              - generic [ref=e71]:
                - generic [ref=e72]: +US$285K
                - generic [ref=e73]: Invertidos en conocimiento
            - button "03 Captura de una reunión virtual +US$20M Generados para clientes · +225 negocios" [ref=e76] [cursor=pointer]:
              - generic [ref=e77]: "03"
              - img "Captura de una reunión virtual" [ref=e79]
              - generic [ref=e80]:
                - generic [ref=e81]: +US$20M
                - generic [ref=e82]: Generados para clientes · +225 negocios
      - img "Tu negocio → Juan IA → Roadmap" [ref=e86]:
        - generic [aria-hidden] [ref=e87]:
          - generic [ref=e88]:
            - generic [ref=e89]:
              - generic [ref=e90]: Tu negocio
              - generic [ref=e94]: Juan IA
              - generic [ref=e98]: Roadmap
            - generic [ref=e99]:
              - generic [ref=e100]: Tu negocio
              - generic [ref=e104]: Juan IA
              - generic [ref=e108]: Roadmap
            - generic [ref=e109]:
              - generic [ref=e110]: Tu negocio
              - generic [ref=e114]: Juan IA
              - generic [ref=e118]: Roadmap
          - generic [ref=e119]:
            - generic [ref=e120]:
              - generic [ref=e121]: Tu negocio
              - generic [ref=e125]: Juan IA
              - generic [ref=e129]: Roadmap
            - generic [ref=e130]:
              - generic [ref=e131]: Tu negocio
              - generic [ref=e135]: Juan IA
              - generic [ref=e139]: Roadmap
            - generic [ref=e140]:
              - generic [ref=e141]: Tu negocio
              - generic [ref=e145]: Juan IA
              - generic [ref=e149]: Roadmap
    - region "No solo es un plan. Son entregables." [ref=e150]:
      - generic [ref=e151]:
        - generic [ref=e152]:
          - generic [ref=e153]:
            - paragraph [ref=e154]:
              - generic [ref=e155]: "01"
              - generic [ref=e156]: Entregables
              - generic [aria-hidden] [ref=e157]: ↗
            - heading "No solo es un plan. Son entregables." [level=2] [ref=e158]:
              - generic [ref=e159]: No solo es un plan.
              - emphasis [ref=e160]: Son entregables.
          - paragraph [ref=e161]: Tu Roadmap y entregablesse adaptan a tu negocio.
        - generic [ref=e165]:
          - generic [aria-hidden] [ref=e166]: 01—04
          - generic [ref=e167]:
            - article [ref=e168]:
              - generic [aria-hidden] [ref=e169]:
                - generic [ref=e171]:
                  - generic [ref=e172]: ATV — Aumenta tu valor
                  - generic [ref=e173]: Entregable
                - generic [ref=e174]:
                  - generic [ref=e175]: Juan IA
                  - generic [ref=e177]:
                    - generic [ref=e178]: Tu
                    - generic [ref=e179]: Roadmap
              - button "01 Tu Roadmap Ejemplo" [ref=e184] [cursor=pointer]:
                - generic [ref=e185]: 01 Tu Roadmap
                - generic [ref=e186]: Ejemplo
            - article [ref=e187]:
              - generic [aria-hidden] [ref=e188]:
                - generic [ref=e190]:
                  - generic [ref=e191]: ATV — Aumenta tu valor
                  - generic [ref=e192]: Entregable
                - generic [ref=e193]:
                  - generic [ref=e194]: Sales
                  - generic [ref=e195]:
                    - generic [ref=e196]: Script de
                    - generic [ref=e197]: setting
                - generic [ref=e199]: Por Juan IAPara tu negocio
              - button "02 Script de setting Ejemplo" [ref=e204] [cursor=pointer]:
                - generic [ref=e205]: 02 Script de setting
                - generic [ref=e206]: Ejemplo
            - article [ref=e207]:
              - generic [aria-hidden] [ref=e208]:
                - generic [ref=e210]:
                  - generic [ref=e211]: ATV — Aumenta tu valor
                  - generic [ref=e212]: Entregable
                - generic [ref=e213]:
                  - generic [ref=e214]: Advantage
                  - generic [ref=e215]: Oferta
                - generic [ref=e218]: Por Juan IAPara tu negocio
              - button "03 Oferta Ejemplo" [ref=e223] [cursor=pointer]:
                - generic [ref=e224]: 03 Oferta
                - generic [ref=e225]: Ejemplo
            - article [ref=e226]:
              - generic [aria-hidden] [ref=e227]:
                - generic [ref=e229]:
                  - generic [ref=e230]: ATV — Aumenta tu valor
                  - generic [ref=e231]: Entregable
                - generic [ref=e232]:
                  - generic [ref=e233]: Marketing
                  - generic [ref=e234]:
                    - generic [ref=e235]: Perfil
                    - generic [ref=e236]: optimizado
                - generic [ref=e238]: Por Juan IAPara tu negocio
              - button "04 Perfil optimizado Ejemplo" [ref=e243] [cursor=pointer]:
                - generic [ref=e244]: 04 Perfil optimizado
                - generic [ref=e245]: Ejemplo
        - button "Quiero mi Roadmap y entregables" [ref=e247] [cursor=pointer]
    - region "Preguntas frecuentes." [ref=e252]:
      - generic [ref=e253]:
        - generic [ref=e254]:
          - paragraph [ref=e255]:
            - generic [ref=e256]: "02"
            - generic [ref=e257]: Preguntas
            - generic [aria-hidden] [ref=e258]: ↗
          - heading [level=2] [ref=e259]:
            - text: Preguntas
            - emphasis [ref=e260]: frecuentes.
        - generic [ref=e261]:
          - group [ref=e262]:
            - generic "¿Qué voy a recibir?" [ref=e263] [cursor=pointer]:
              - generic [aria-hidden] [ref=e264]: "01"
          - group [ref=e267]:
            - generic "¿Es otro plan genérico de IA?" [ref=e268] [cursor=pointer]:
              - generic [aria-hidden] [ref=e269]: "02"
          - group [ref=e272]:
            - generic "¿Sirve para mi negocio?" [ref=e273] [cursor=pointer]:
              - generic [aria-hidden] [ref=e274]: "03"
          - group [ref=e277]:
            - generic "¿Qué pasa después?" [ref=e278] [cursor=pointer]:
              - generic [aria-hidden] [ref=e279]: "04"
    - region "Tu Roadmap. Tus entregables." [ref=e282]:
      - generic [ref=e283]:
        - paragraph [ref=e284]:
          - generic [ref=e285]: "03"
          - generic [ref=e286]: Tu Roadmap
          - generic [aria-hidden] [ref=e287]: ↗
        - generic [ref=e288]:
          - generic [ref=e289]:
            - heading "Tu Roadmap. Tus entregables." [level=2] [ref=e290]: Tu Roadmap.Tus entregables.
            - paragraph [ref=e291]: Personalizados para escalar tu negocio.
            - button "Quiero mi Roadmap y entregables" [ref=e292] [cursor=pointer]
          - figure "Tu Roadmap Ejemplo ilustrativo" [ref=e299]:
            - generic [aria-hidden] [ref=e300]:
              - generic [ref=e301]: Juan IA
              - generic [ref=e303]:
                - generic [ref=e304]:
                  - generic [ref=e305]: Juan IA
                  - generic [ref=e307]: Ejemplo
                - generic [ref=e308]:
                  - generic [ref=e309]: Tu Roadmap
                  - generic [ref=e310]: 14 días
                - generic [ref=e311]:
                  - generic [ref=e312]:
                    - generic [ref=e313]: "01"
                    - generic [ref=e314]:
                      - generic [ref=e315]: Semana 1
                      - generic [ref=e316]: Recuperar las 18 llamadas vacías
                      - generic [ref=e317]:
                        - generic [ref=e318]:
                          - generic [ref=e319]: ✓
                          - text: Lun
                        - generic [ref=e320]:
                          - generic [ref=e321]: ✓
                          - text: Mar
                        - generic [ref=e322]: Jue
                  - generic [ref=e324]:
                    - generic [ref=e325]: "02"
                    - generic [ref=e326]:
                      - generic [ref=e327]: Semana 2
                      - generic [ref=e328]: Cerrar a los 9 sin decisión
                      - generic [ref=e329]:
                        - generic [ref=e330]: Lun
                        - generic [ref=e332]: Mié
                        - generic [ref=e334]: Vie
                - generic [ref=e336]:
                  - generic [ref=e337]: 2 palancas
                  - generic [ref=e338]: Roadmap + entregables
            - button "Tu Roadmap Ejemplo ilustrativo" [ref=e340] [cursor=pointer]:
              - generic [ref=e341]:
                - text: Tu Roadmap
                - generic [ref=e342]: Ejemplo ilustrativo
  - contentinfo [ref=e345]:
    - generic [ref=e346]:
      - link "Aumenta tu valor, volver al inicio" [ref=e347] [cursor=pointer]:
        - /url: "#inicio"
        - img "Aumenta tu valor" [ref=e348]
      - generic [ref=e349]: JUAN IA · Hecho por el equipo de ATV · 2026
      - navigation "Pie" [ref=e350]:
        - link "Contacto" [ref=e351] [cursor=pointer]:
          - /url: "#tu-roadmap"
        - link "Términos y privacidad" [ref=e352] [cursor=pointer]:
          - /url: /terminos/
  - alert [ref=e353]
```

# Test source

```ts
  76  |   await biblioteca.locator('[data-cta="entregables"]').click();
  77  |   await expect(page.getByRole("dialog")).toHaveAccessibleName(
  78  |     "Armemos tu Roadmap",
  79  |   );
  80  | });
  81  |
  82  | test("footer de referencia con JUAN IA, contacto y privacidad válidos", async ({
  83  |   page,
  84  | }) => {
  85  |   await page.goto("/");
  86  |   const pie = page.locator("footer.pie");
  87  |   await expect(pie.locator(".pie-medio")).toHaveText(
  88  |     "JUAN IA · Hecho por el equipo de ATV · 2026",
  89  |   );
  90  |   await expect(pie.locator(".pie-medio b")).toHaveText("JUAN IA");
  91  |   await expect(pie).not.toContainText(/Leverage|Classroom/);
  92  |   await expect(
  93  |     pie.getByRole("link", { name: "Contacto", exact: true }),
  94  |   ).toHaveAttribute("href", "#tu-roadmap");
  95  |   await expect(
  96  |     pie.getByRole("link", { name: "Términos y privacidad" }),
  97  |   ).toHaveAttribute("href", "/terminos/");
  98  | });
  99  |
  100 | test("Tu Roadmap: composición y materiales vigentes, apertura del visor y conversión", async ({
  101 |   page,
  102 | }) => {
  103 |   await page.goto("/");
  104 |   const seccion = page.locator("#tu-roadmap");
  105 |   await expect(seccion.locator("h2")).toHaveText("Tu Roadmap.Tus entregables.");
  106 |   await expect(seccion.locator(".roadmap-cierre-copy > p")).toHaveText(
  107 |     "Personalizados para escalar tu negocio.",
  108 |   );
  109 |   await expect(seccion.locator(".roadmap-hoja")).toContainText("14 días");
  110 |   await expect(seccion.locator(".roadmap-semana")).toHaveCount(2);
  111 |   await expect(seccion.locator(".roadmap-hoja")).toContainText(
  112 |     "Recuperar las 18 llamadas vacías",
  113 |   );
  114 |   await seccion.locator("figcaption button").click();
  115 |   await expect(page.getByRole("dialog")).toBeVisible();
  116 |   await expect(page.locator(".doc-semana")).toHaveCount(2);
  117 |   await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  118 |   await seccion.locator('[data-cta="final"]').click();
  119 |   await expect(page.getByRole("dialog")).toHaveAccessibleName(
  120 |     "Armemos tu Roadmap",
  121 |   );
  122 | });
  123 |
  124 | test("cinta: tres secuencias espaciadas, velocidad constante y bucle continuo", async ({
  125 |   page,
  126 | }) => {
  127 |   await page.goto("/");
  128 |   await expect(page.locator(".cinta")).toHaveAccessibleName(
  129 |     "Tu negocio → Juan IA → Roadmap",
  130 |   );
  131 |   await expect(page.locator(".cinta button,.cinta a")).toHaveCount(0);
  132 |   await page
  133 |     .locator(".cinta-contenedor")
  134 |     .evaluate((e) =>
  135 |       e.scrollIntoView({ block: "center", behavior: "instant" }),
  136 |     );
  137 |   await expect(page.locator(".cinta-contenedor")).toHaveAttribute(
  138 |     "data-pausada",
  139 |     "false",
  140 |   );
  141 |   const datos = await page.locator(".marquesina").evaluate((e) => {
  142 |     const pistas = [...e.querySelectorAll<HTMLElement>(".cinta-pista")];
  143 |     const animaciones = pistas.map((p) => p.getAnimations()[0]);
  144 |     const duracion = Number(animaciones[0].effect!.getTiming().duration);
  145 |     const retraso = Number(animaciones[0].effect!.getTiming().delay);
  146 |     const llevar = (tiempo: number) => {
  147 |       animaciones.forEach((a) => {
  148 |         a.pause();
  149 |         a.currentTime = retraso + tiempo;
  150 |       });
  151 |       return pistas.map((p) => ({
  152 |         x: p.getBoundingClientRect().x,
  153 |         y: p.getBoundingClientRect().y,
  154 |         tx: new DOMMatrixReadOnly(getComputedStyle(p).transform).m41,
  155 |       }));
  156 |     };
  157 |     const a = llevar(1000),
  158 |       b = llevar(2000),
  159 |       fin = llevar(duracion - 0.01),
  160 |       inicio = llevar(0);
  161 |     const secuencias = [...pistas[0].querySelectorAll(".cinta-secuencia")];
  162 |     const hueco =
  163 |       secuencias[1].querySelector("span")!.getBoundingClientRect().left -
  164 |       secuencias[0].querySelector("span:last-child")!.getBoundingClientRect()
  165 |         .right;
  166 |     return {
  167 |       repeticiones: secuencias.length,
  168 |       iguales: pistas[0].innerHTML === pistas[1].innerHTML,
  169 |       velocidad: a[0].tx - b[0].tx,
  170 |       salto: Math.hypot(fin[1].x - inicio[0].x, fin[1].y - inicio[0].y),
  171 |       hueco,
  172 |     };
  173 |   });
  174 |   expect(datos.repeticiones).toBe(3);
  175 |   expect(datos.iguales).toBe(true);
> 176 |   expect(datos.velocidad).toBeCloseTo(42, 0);
      |                           ^ Error: expect(received).toBeCloseTo(expected, precision)
  177 |   expect(datos.salto).toBeLessThan(0.5);
  178 |   expect(datos.hueco).toBeGreaterThan(100);
  179 |   expect(
  180 |     await page.evaluate(
  181 |       () => document.documentElement.scrollWidth <= innerWidth,
  182 |     ),
  183 |   ).toBe(true);
  184 | });
  185 |
  186 | test("cerebro automático: las tres regiones originales y la lista avanzan juntas sin hover", async ({
  187 |   page,
  188 | }) => {
  189 |   await abrirCerebro(page);
  190 |   const colores = [];
  191 |   for (const i of [0, 1, 2]) {
  192 |     await estado(page, i);
  193 |     if (i === 1) {
  194 |       await page.locator('[data-cta="nodo-propia"]').hover();
  195 |       await estado(page, 1);
  196 |     }
  197 |     await page.waitForTimeout(600);
  198 |     colores.push(await rojo(page));
  199 |   }
  200 |   await estado(page, 0);
  201 |   expect(colores.every((c) => c.n > 400)).toBe(true);
  202 |   expect(colores[0].x).toBeGreaterThan(colores[1].x + 20);
  203 |   expect(colores[2].y).toBeLessThan(colores[1].y - 15);
  204 | });
  205 |
  206 | test("cerebro: pausa fuera de pantalla, conserva el estado y retoma al volver", async ({
  207 |   page,
  208 | }) => {
  209 |   await abrirCerebro(page);
  210 |   await estado(page, 0);
  211 |   await page.locator("#tu-roadmap").scrollIntoViewIfNeeded();
  212 |   await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
  213 |     "data-animacion",
  214 |     "pausada",
  215 |   );
  216 |   const antes = await page.locator("canvas").getAttribute("data-cuadros");
  217 |   await page.waitForTimeout(4100);
  218 |   await expect(page.locator("canvas")).toHaveAttribute("data-cuadros", antes!);
  219 |   await page.locator(".cerebro-ilustracion").scrollIntoViewIfNeeded();
  220 |   await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
  221 |     "data-animacion",
  222 |     "activa",
  223 |   );
  224 |   await expect
  225 |     .poll(
  226 |       async () =>
  227 |         Number(await page.locator("canvas").getAttribute("data-cuadros")) >
  228 |         Number(antes),
  229 |     )
  230 |     .toBe(true);
  231 | });
  232 |
  233 | test("cerebro: responde al evento de pestaña oculta sin dejar animaciones en marcha", async ({
  234 |   page,
  235 | }) => {
  236 |   await abrirCerebro(page);
  237 |   await page.evaluate(() => {
  238 |     Object.defineProperty(document, "hidden", {
  239 |       configurable: true,
  240 |       get: () => true,
  241 |     });
  242 |     document.dispatchEvent(new Event("visibilitychange"));
  243 |   });
  244 |   await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
  245 |     "data-animacion",
  246 |     "pausada",
  247 |   );
  248 |   const antes = await page.locator("canvas").getAttribute("data-cuadros");
  249 |   await page.waitForTimeout(500);
  250 |   await expect(page.locator("canvas")).toHaveAttribute("data-cuadros", antes!);
  251 |   await page.evaluate(() => {
  252 |     Reflect.deleteProperty(document, "hidden");
  253 |     document.dispatchEvent(new Event("visibilitychange"));
  254 |   });
  255 |   await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
  256 |     "data-animacion",
  257 |     "activa",
  258 |   );
  259 | });
  260 |
  261 | test("selección manual por teclado conserva el efecto y luego reanuda el ciclo", async ({
  262 |   page,
  263 | }) => {
  264 |   await abrirCerebro(page);
  265 |   await page.locator('[data-cta="nodo-clientes"]').focus();
  266 |   await estado(page, 2);
  267 |   await page.waitForTimeout(4000);
  268 |   await estado(page, 2);
  269 |   await expect(page.locator(".conocimiento-visual")).toHaveAttribute(
  270 |     "data-fuente-activa",
  271 |     "0",
  272 |     { timeout: 6000 },
  273 |   );
  274 | });
  275 |
  276 | test("movimiento reducido: cinta legible y cerebro estático con todas las fuentes accesibles", async ({
```