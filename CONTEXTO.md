# CONTEXTO · ATV LANDING 03 · Juan IA

Landing nueva, desde cero, para que la gente pida su **Roadmap y entregables** a Juan IA.
Se actualiza al cerrar cada fase. Última actualización: **09/12/2026**.

- Carpeta: `C:\Users\Bruno\Desktop\ATV LANDING 03` (la web está en `web\`).
- Copy y lógica: `D:\Landings - Copy\ATV\ATV Landings Utilizadas\ATV-LANDING-01` (solo lectura, no se tocó).
- Referencia visual: Jeremy AI (captura, PDF de 11 páginas y `referencia landing 1-4.jpeg`). Se toma el lenguaje,
  no el contenido. Detalle en `PLAN-DISENO.md`.
- Lo que falta conseguir para publicar: `MATERIALES-PENDIENTES.md`.
- **Nada publicado ni desplegado.** Git: rama **`landing-v3`** en `https://github.com/Fayets/atv-classroom` (el mismo
  repo que las otras landings, cada una en su rama). Esta carpeta es su propio git, solo con `landing-v3` (sin `master`).
  No se sube `material-sin-usar` (no es parte de la landing) ni lo que genera el build (`node_modules`, `.next`, `out`).

---

## Cómo levantarla

```powershell
cd "C:\Users\Bruno\Desktop\ATV LANDING 03\web"
npm install          # solo la primera vez
npm run dev          # desarrollo: http://localhost:5203
```

Versión final (la que se mide):

```powershell
npm run build                      # genera web\out (sitio estático)
node herramientas/servir.mjs 5204  # http://localhost:5204, con gzip como un hosting real
```

Revisión: `npm run typecheck`, `npm run lint`. Capturas sin abrir ventanas: `node herramientas/capturas.mjs plan.json`
(Edge sin ventana y silenciado, por CDP).

Formulario: sin `NEXT_PUBLIC_PLAN_ENDPOINT` se ve y funciona igual, pero **no envía nada** (solo lo avisa en la
consola). No publicar sin conectar el servicio.

---

## Estructura

| Pieza | Archivo |
|---|---|
| Página y orden de secciones | `web/src/app/page.tsx` |
| Todo el texto de la página | `web/src/contenido/copy.ts` (menos la sección 04) |
| Sección 04 Entregables: el caso del Loom (diagnóstico, Roadmap, cuadernos y sus textos) | `web/src/contenido/entregables.ts` |
| Sección 04: componentes | `web/src/componentes/Entregables.tsx` + `web/src/componentes/entregables/` (`Pila`, `Diagnostico`, `Roadmap`, `Cuadernos`) |
| Preguntas del formulario (cuántas son) | `web/src/contenido/formulario.ts` |
| Rangos, segmentos A/B, endpoint, contrato del POST | `web/src/contenido/embudo.ts` |
| Reseñas (capturas) | `web/src/contenido/resenas.ts` + `web/public/resenas/` |
| Iceberg 3D | `web/src/iceberg/` (escena, forma, controlador, sección) |
| Eventos de medición | `web/src/lib/medir.ts` |
| Términos y privacidad | `web/src/app/terminos/page.tsx` |
| Estilos | `web/src/estilos/` (`base`, `secciones`, `entregables`, `demo`, `formulario`, `iceberg`, `legal`) |

Orden de la página: Cabecera → Hero → Demo (Roadmap) → Formulario → Entregables → Fuentes → Iceberg → Valor
(balanza) → Reseñas → Preguntas → Cierre + pie (por detrás).

---

## Fases

### 01 · Auditoría
- La carpeta estaba vacía: no hubo nada que respaldar.
- Se leyó LANDING-01 (feedback de Juan, contexto, paneles, diálogos, formulario, embudo, muestras, medición, términos).
- Reseñas: `C:\Users\Bruno\Desktop\Reseñas JuanIA` (5 capturas de WhatsApp de la beta). Se copiaron y se taparon
  teléfonos y fotos de perfil (`npm run resenas`). Los originales no se tocaron.
- Llamadas (`03 Llamadas (Juan, equipo y clientes)`): tienen caras y nombres de clientes en llamadas privadas.
  **No se usan.**

### 02 · Plan
- `PLAN-DISENO.md`: qué se toma de la referencia, por qué es distinta de LANDING-01/02, mapa de secciones, sistema de
  diseño, iceberg y formulario.

### 03 · Construcción
- Next.js 16 con exportación estática, React 19 y Three.js (solo para el iceberg, cargado cuando la sección se acerca).
- Página de scroll normal, sin secuestrar la rueda ni el dedo. Todos los botones llevan al único formulario.
- Iceberg 3D con recorrido automático, elección por clic o toque, botón de pausa, versión propia en celular y
  respaldo en SVG sin WebGL.
- Formulario con la lógica de LANDING-01: 5 preguntas, validaciones, segmento A/B por facturación, WhatsApp
  obligatorio solo en B, consentimiento, guardado en la sesión (sin datos de contacto), UTM y contrato del POST.

### 04 · Cambios del dueño (07/12/2026)
- **Sin aclaraciones ni carteles de "ejemplo" en la landing.** Se sacaron "El iceberg es una metáfora…", "Formaciones
  de So Wei Goh… Nombrarlos no implica…", el rótulo "Ejemplo" del Roadmap y de los entregables, y el descargo del pie.
  Lo legal (que lo mostrado es ilustrativo, que nombrar referentes no implica respaldo) queda **solo en Términos**.
- **Sin tiempo de entrega.** Se sacó "Al terminar, lo recibís en menos de 10 minutos" y todo lo que hablaba de cuánto
  tarda (también la pregunta frecuente "¿Cuánto tarda?"), porque no se sabe cuánto lleva entregar el Roadmap.
- **Logo:** el de "Aumenta tu valor" que se usa en las otras landings, solo, sin "Juan IA" al lado (cabecera, pie y
  términos).
- **Hero:** sin "Juan IA · Hecho por el equipo de ATV". La cifra gira como un **dado** (cada valor es una cara de un
  prisma que gira hacia arriba). Arranca en la cifra más ancha para que no salte nada al cargar.
- **Flujo** "Tu negocio → Juan IA → Roadmap + entregables": la luz que recorre las flechas, como en LANDING-01.
- **Tu Roadmap:** la pantalla del Roadmap tal como se ve en Leverage (hitos arriba, el hito en curso con sus tramos y
  tareas, punto de encuentro, entregas, quiénes trabajan), sin el menú de la izquierda (en la fase 08 se redujo a lo
  que vende). Contenido de relleno
  ("Escalar el coaching a 10 clientes nuevos por mes") sin marcarlo como ejemplo. Nada de la pantalla es un botón de
  verdad.
- **Lo que das / Lo que recibís:** una balanza con íconos (uno por pregunta de un lado; del otro, los entregables:
  desde la fase 15, diagnóstico, Roadmap y cuadernos). Al entrar en pantalla los entregables caen de a uno y la balanza se va
  inclinando hacia lo que recibís, con un pequeño rebote. Se repite cada vez que vuelve a entrar.
- **Formulario:** "Son 5 preguntas" y todo lo que cuenta preguntas ("Paso 2 de 5", "5 respuestas", la balanza) sale de
  `formulario.ts`. La hoja del costado va de a 5 renglones, como en LANDING-02: si se agregan preguntas aparecen más
  hojas.
- **Reseñas:** sin nombres debajo de las capturas, sin la bajada "Mensajes reales…". En la columna del medio, debajo
  de Carlos Berrios, una tarjeta con capturas desenfocadas que suben despacio (da la idea de que hay más reseñas; no se
  puede abrir ni tocar). En celular va al final.
  **Corte:** la sección termina apenas debajo de la columna más alta (Vincent y Nick) y la tarjeta borrosa sigue de
  largo: el borde de la sección la corta y parece que continúa por debajo de "Respuestas directas". En celular queda
  cortada a poco más de la mitad.
- **Cierre y pie juntos, por detrás:** el cierre ("Tu Roadmap. Tus entregables.") y el pie quedan detrás de la página;
  al bajar, la sección de preguntas se levanta (borde redondeado y sombra) y aparecen por debajo. Si en una pantalla
  muy baja no entran enteros, se ven de forma normal (sin quedar fijos) para que no se corte nada.
- **Pie:** logo · "Juan IA | Hecho por el equipo de ATV" · Términos · Privacidad · © 2026. En celular, centrado en
  tres renglones.
- **Imágenes sin usar fuera del sitio:** las portadas de libros/programas, dos fotos de Juan trabajando y una copia
  grande de la foto del equipo estaban en `public` sin usarse (se publicaban igual). Se movieron a
  `material-sin-usar\img` (no se borró nada).

### 05 · Segunda vuelta del dueño (07/12/2026)
- **Fuentes, "Tu negocio":** el número de respuestas y la frase ("Lo que vendés, cuánto facturás, a dónde querés
  llegar y qué te frena") salen de `formulario.ts` (cada pregunta tiene su `renglon` y su `resumen`): si cambian las
  preguntas, cambian solos. El ícono nuevo es una hojita de respuestas con tildes rojas y el número de preguntas.
- **Fuentes en el celular (≤ 700 px):** sin la tarjeta de afuera, las cuatro fuentes en una grilla de 2 × 2 con rótulos
  cortos (Experiencia, Conocimiento, Resultados, Tu negocio); debajo, dos líneas que se juntan en Juan IA y de ahí a lo
  que recibís. En tablet queda la columna con la línea a la izquierda.
- **Flujo** "Tu negocio → Juan IA → Roadmap + entregables": una sola luz lo recorre de punta a punta, como en
  LANDING-02. Al cruzar cada palabra la enciende (blanco; el número en rojo) y la palabra se apaga de a poco; el final
  se enciende en rojo. Pausa de un segundo y vuelve a empezar. Con movimiento reducido no corre: quedan encendidos
  "Juan IA" y el final (`Flujo.tsx`).
- **"Quiénes trabajan":** "Vos" tiene un ícono de perfil (cabeza y hombros) en vez del círculo negro.
- **Formulario en celular y tablet (≤ 880 px):** una pregunta por vez, sin la hoja con todas las preguntas. Se vuelve
  con "Atrás".
- **Entregables en el celular (≤ 720 px):** se apilan al bajar, como en LANDING-02 (`PilaModulos.tsx`): cada módulo se
  pega debajo de la cabecera 14 px más abajo que el anterior, el que llega lo tapa y el de atrás se achica y se
  oscurece; al subir se desarma. Todos miden lo mismo y entran enteros en la pantalla (si la maqueta no entra, se corta
  abajo con un fundido). Con movimiento reducido quedan uno debajo del otro.
- **Reseñas en celular y tablet (≤ 899 px):** una fila que se desliza de costado, con imán en cada captura, marcos
  iguales y puntitos abajo (el activo en rojo; tocarlo lleva a esa captura). La tarjeta borrosa va al final. En PC
  siguen las tres columnas con el corte.
- **Iceberg en el celular:** sin 01, 02, 03. Los marcadores del hielo son puntos y las pestañas son puntitos (el activo
  se alarga en rojo).
- **Cabecera:** se sacó "Ir al formulario" (no aparece nunca). Mientras el formulario está en el medio de la pantalla,
  el botón "Quiero mi Roadmap" se esconde (su lugar queda: la cabecera no se mueve).
- **Detalle:** en 320–374 px la maqueta del Roadmap muestra "14 días" sin "· 2 palancas" (se encimaba con el título).
- **"Vos" centrado:** el ícono de perfil quedaba corrido; ahora está centrado en su círculo.

### 06 · Perfil real de Juan (07/12/2026)
- **Módulo 04 "Perfil optimizado":** en vez del perfil inventado ("tu_negocio", bio de antes y después, destacados)
  muestra el perfil de Instagram de Juan con los datos públicos de la captura que mandó el dueño: `juanxcarrizo` con
  el sello azul de verificado, "Juan Carrizo", 17 publicaciones · 72,6 mil seguidores · 157 seguidos, la bio tal cual
  ("escale más de 120 growth y creadores de contenido / a $20k-$100k-$400k/mes. / lista de espera ↓"), el enlace
  `leverage.atvos.io/lista-de-espera` y los botones Seguir y Mensaje (dibujados: no se tocan). La foto es la misma de
  "Experiencia propia" en Fuentes. Los datos están en `PERFIL` (`copy.ts`); si cambian en Instagram, se cambian ahí.
- **Lo que se dejó afuera:** la línea "… y 4 más siguen este perfil" de la captura (muestra cuentas de quien la sacó).
  No se escribió "(captura)" en la página: se tomó como "usá la info de la captura" (regla de no poner aclaraciones).
- **Foto de Juan liviana:** la original pesaba 150 KB (1080 px) para mostrarse a 56 px. Ahora se usa
  `img/juan-avatar-176.webp` (5 KB) en Fuentes y en el perfil; la grande se movió a `material-sin-usar\img`.
- **Pila del celular:** el fundido de abajo ahora aparece solo en los módulos cuya maqueta no entra entera o queda a
  menos de 12 px del borde (lo mide `PilaModulos.tsx`). El perfil va un poco más apretado en el celular y entra entero
  en 390×844 y 390×664; en 320×568 se corta con el fundido, igual que los demás módulos.

### 07 · Iceberg más ágil y fondo del cierre (07/12/2026)
- **Iceberg:** pasa de una capa a la otra cada 2,8 s (antes 4,6 s); si la persona elige una a mano, sigue solo a los
  6 s (antes 9 s). El brillo de la capa, el trazo del conector y el texto cambian más rápido (`controlador.ts`,
  `escena.ts`, `iceberg.css`).
- **Cierre ("Tu Roadmap. Tus entregables."):** ya no es negro liso. Tiene un grano fino en todo el cierre y el pie, y
  abajo un piso de cuadrícula en perspectiva (el camino hacia adelante) que se pierde hacia el horizonte y los
  costados, teñido por la luz roja. El piso avanza una baldosa cada 5 s, solo mientras el cierre se ve y sin
  movimiento reducido (con movimiento reducido queda quieto). En el celular y en pantallas bajas el piso es más bajo
  para no meterse detrás de la bajada.

### 08 · Roadmap más corto y línea de Fuentes (07/12/2026)
- **Pedido del dueño:** la pantalla del Roadmap, justo debajo del hero, tenía demasiada información y ruido visual; la
  gente se podía ir antes de llegar a lo que vende. En el celular, todavía más corta.
- **Lo que queda en PC:** el proyecto con su meta y el avance (52 % y la tira de hitos), los 5 hitos en fila (más bajos:
  número, estado y nombre), y el hito en curso con 3 tareas (quién la hizo y el archivo en una línea chica; la que
  espera tu OK, marcada) al lado del punto de encuentro ("Falta tu OK en 1 tarea" y el botón dibujado). Se sacaron
  "Tus proyectos", la fecha, la descripción del hito, los tramos 3a/3b, "Agregar tarea", "Cierra cuando", las fichas
  de archivo con Ver/lápiz, "Entregas" y "Quiénes trabajan". Alto de la ventana: 1098 → 568 px.
- **Celular:** además, sin la meta, sin el punto de encuentro, sin quién hizo cada tarea y sin repetir "Hito 3 de 5 ·
  En curso · Script de setting" (lo dice la tarjeta del hito justo arriba). Alto: ~1450 → 416 px (445 en 320).
- **Tablet:** el punto de encuentro queda abajo en una franja (texto a la izquierda, botón a la derecha).
- **Datos:** el hito en curso ahora tiene 3 tareas (las que se ven), así que el avance pasó de 48 % a 52 %.
  Las tareas tienen textos más cortos.
- **Detalle corregido:** el título "Script de setting" tenía el margen que el navegador le pone a los h4 (dejaba
  huecos grandes arriba y abajo).
- **Fuentes en celular y tablet:** la línea que baja de Juan IA a "Recibís" arranca debajo del nombre "Juan IA" (antes
  salía del ícono y tachaba el nombre).

### 09 · Reseñas que no se abren en el celular (07/12/2026)
- En la fila deslizable de reseñas (celular y tablet, ≤ 899 px) las capturas ya no se abren grandes al tocarlas: no
  son botones (tampoco con el teclado) y el toque pasa de largo, así deslizar no abre una por error. Los puntitos y el
  deslizamiento siguen igual. En PC (tres columnas) se siguen abriendo grandes como antes.

### 10 · Subida a GitHub (07/12/2026)
- Pedido del dueño: subir esta landing a una rama nueva, **`landing-v3`**, en `Fayets/atv-classroom`. Primer commit de
  la carpeta (git nuevo, rama `landing-v3` desde el principio; no hay `master` local). Solo se pusheó `landing-v3`:
  `master`, `landing-01`, `landing-02` y las demás ramas no se tocaron.
- **Reseñas:** las 5 capturas de WhatsApp (teléfonos y fotos tapados, con nombre y apellido) **se suben con el OK
  explícito del dueño** (07/12), aunque la regla general es no subir archivos con datos de personas y la autorización
  de cada persona sigue pendiente en `MATERIALES-PENDIENTES.md`.
- No se sube: `material-sin-usar` (fotos y portadas que no usa la página; queda en esta PC) ni `node_modules`,
  `.next`, `out` y `*.tsbuildinfo`.

### 11 · Cambios del 07/12 a la tarde y del 08/12 (Laureano, en `landing-v3`)
Se bajaron del repo el 09/12 (commits `fac00b0`, `65bd220` y `b74104f`). Este resumen sale de los mensajes de esos
commits:
- **Hero:** los cuatro renglones de la promesa del mismo tamaño. Cifras US$50K / US$100K / US$250K.
- **Sección 02:** se sacó `Flujo.tsx`. Ahora es un circuito (`Circuito.tsx`): tu negocio → Juan IA → Roadmap + entregables, con
  "Lo que invertí / Lo que generé / Lo que di" y un camino de 5 pasos hacia la meta.
- **Formulario:** "Te lo envío en 1 minuto" y el avance en %.
- **Fuentes:** Conocimiento destacado con los 4 referentes, Resultados con caras de clientes que rotan
  (`CarasQueRotan.tsx`) y "Recibís" como una carpeta con los archivos (Miro, Google Docs, Google Sheets; desde la fase 15, los tres entregables
  de la sección 04). En el celular,
  "Tu negocio" va a lo ancho.
- **Reseñas:** 13 capturas, fotos de perfil a la vista y 4 testimonios en video que se abren en un pop-up.
- **Cierre:** sin título, sin botón y sin la cuadrícula.
- **Entregables:** micro animaciones y 7 módulos (con calendario, script de reels y análisis). Todo eso se reemplazó en la
  fase 12.
- Hay otra rama, **`landing-v3-roadmaps`** (Franco). Tiene todo lo de arriba más el formulario real de 20 preguntas, la
  medición para el panel y `juan-ia.atvos.io`. **No se toca:** el dueño eligió trabajar en `landing-v3`, porque esos
  cambios tienen que aprobarse aparte.

### 12 · Entregables reales, según el Loom del producto (09/12/2026)
**Pedido de Juan y Franco:** dejar de mostrar entregables supuestos y mostrar lo que Juan IA entrega de verdad, tomado
del Loom del producto.
- **Referencia:** el Loom del producto que mandaron Juan y Franco con el pedido del 09/12 (1:21; el link no se sube al repo). Los fotogramas están en
  `D:\FEEDBACK-JUAN-02`: `Fotogramas\captura_0001–0161.jpg`, uno cada 0,5 s, y `Agrupadas\grupo_001–027.jpg`, de 6 en 6.
  Qué hay en cada tramo:
  - 0:00–0:01: el cuestionario.
  - 0:02–0:11: el tablero interno.
  - 0:11–0:24: el diagnóstico.
  - 0:24–0:48: el Roadmap.
  - 0:48–1:13: los cuadernos. Se abren el 04 (0:57), el 06 (1:01–1:05) y el 05 (1:09).
- **Lo que recibe el cliente** (el link le llega por WhatsApp o email):
  1. **Diagnóstico:** un titular del caso, tres cifras, el embudo de 4 etapas con la tasa entre cada una y dónde se
     rompe.
  2. **Roadmap:** lo primero que hay que hacer (bloque rojo), 2 semanas con un foco cada una, una tarjeta por día con
     sus tareas, "Durante la semana" y "Cómo sabés que funcionó".
  3. **Cuadernos:** 7 cuadernos de cartón con goma, número y etiqueta. Al abrir uno se ven dos hojas con el material
     escrito para ese negocio y el botón "Copiar el cuaderno".
- **Lo que NO se muestra:** el tablero interno de Roadmaps (visitas, formularios, borradores, enviados, aperturas,
  ventas, el menú de Leverage y el uso de Claude). Es del equipo, no del cliente. Tampoco se muestran links de
  seguimiento, URLs privadas ni el nombre del cliente de la demo.
- **Estructura nueva** (`Entregables.tsx`): el título y la bajada de siempre ("No solo es un plan. **Son
  entregables.**"), con la bajada nueva "Tu negocio, analizado. Tu Roadmap, desarrollado. Tus recursos, listos para
  usar.". Después vienen tres partes, en el orden del producto, y el mismo botón de siempre al formulario:
  - **01 · "Sabé qué está frenando tu negocio."** Texto a la izquierda, pantalla a la derecha (`Diagnostico.tsx`).
  - **02 · "Tené claro qué hacer cada día."** Pantalla a la izquierda, texto a la derecha (`Roadmap.tsx`).
  - **03 · "Recibí el trabajo avanzado."** + "Escritos para tu negocio. Listos para usar." A lo ancho: título a la
    izquierda, bajada a la derecha y los cuadernos debajo (`Cuadernos.tsx`).
- **Decisiones de diseño:**
  - Diagnóstico y Roadmap van como pantallas oscuras (como el producto) sobre el hueso de la sección. Los cuadernos van
    directo sobre la sección, sin tarjeta.
  - **Embudo:** cuatro trapecios bordó (con `clip-path`). La etapa rota (Shows) va en rojo y titila dos veces al entrar.
    Las tasas van a la derecha, entre etapa y etapa, con un punto de color (verde bien, rojo mal, amarillo después) y "lo
    sano". Cada etapa es un botón que cambia la nota de abajo. Arranca en la rota, así se entiende sin tocar nada.
  - **Calendario:**
    - PC (más de 860 px): dos pestañas de semana y los días en 5 columnas. La semana 2 tiene solo el lunes en el Loom,
      así que va el lunes y al lado "Durante la semana". **No se inventaron días.**
    - Tablet chica y celular: las tarjetas se deslizan de costado con imán (scroll nativo) y hay una fila de días
      arriba. Tocar un día lleva a su tarjeta, y el día marcado sigue al deslizamiento.
  - **Cuadernos:**
    - Tapas en CSS puro: cartón kraft o negro con grano (ruido SVG en línea), el lomo marcado a la izquierda, el bloque
      de hojas y la contratapa asomando (el grosor), la goma (roja, negra o kraft, como en el Loom), el número en mono y
      la etiqueta blanca.
    - Los que se abren en el Loom (04, 05 y 06) van de frente y son botones. Los otros cuatro (01, 02, 03 y 07) van
      acostados en una pila, con el título en el lomo: se ve que el caso trae 7 sin inventar el texto de los que no se
      vieron. Si un cuaderno recibe `paginas` en `entregables.ts`, pasa solo a la fila de los que se abren.
    - El 04 arranca abierto. Al abrir otro, la hoja derecha se da vuelta desde el lomo.
    - "Copiar el cuaderno" copia de verdad el texto del cuaderno (con un respaldo si el navegador no deja usar el
      portapapeles), cambia a "Copiado" durante 2 s y lo avisa al lector de pantalla.
  - **Sin carteles de "ejemplo"** (regla del dueño, 07/12). Para que se entienda que son los números de un caso y no
    una promesa, el diagnóstico dice arriba "Plan de una clínica estética · 14 días", como el "Plan de Martín · 14
    días" del Loom. La cifra "+US$ 6.000 por mes" lleva su supuesto al lado: "si el show sube a 65 %, con el mismo
    cierre y ticket, sin más anuncios".
- **Contenido usado** (en `web/src/contenido/entregables.ts`):
  - Textos del Loom tal cual, salvo el nombre del cliente de la demo, que se cambió por "[tu nombre]" o "tu audio".
  - El título del cuaderno 05 queda "Guion del audio que llega apenas se agenda".
  - Se acortaron el texto del bloque rojo y la tarea del pago al setter.
  - Los subtítulos de los cuadernos son los del Loom, un poco más prolijos.
  - Lo que falta validar está en `MATERIALES-PENDIENTES.md`, puntos 12 y 13.
- **Archivos:**
  - Nuevos: `contenido/entregables.ts`, `componentes/entregables/Diagnostico.tsx`, `Roadmap.tsx`, `Cuadernos.tsx` y
    `estilos/entregables.css` (importado en `app/layout.tsx`).
  - Reescrito: `componentes/Entregables.tsx`.
  - Borrado: `componentes/PilaModulos.tsx` (la pila del celular de los módulos viejos).
  - `copy.ts`: se sacaron los datos de las maquetas viejas (`ROADMAP`, `CALENDARIO`, `REELS`, `ANALISIS`, `SCRIPT`,
    `OFERTA` y `PERFIL`, el Instagram de Juan de la fase 06). Siguen en git, commit `b74104f`. `ENTREGABLES` queda,
    porque lo usa la carpeta de Fuentes.
  - `secciones.css`: se sacaron los estilos de los módulos y maquetas viejos.
- **Celular (pedido explícito: "mobile es la experiencia principal"):**
  - El embudo es más angosto, con las tasas en una columna de 104 px (94 px en 320) y los números a 18 px.
  - La etapa rota y la nota se ven sin tocar nada.
  - Las pestañas de semana muestran solo "Semana 1 / 2" y el foco va abajo. La fila de días tiene botones de 48 px de
    alto y las tarjetas del 84 % del ancho, con texto a 14 px.
  - Hay 3 tapas por fila, sin subtítulo en la etiqueta. En 320 las tapas son más altas para que la etiqueta no tape el
    número.
  - El cuaderno abierto va en una sola columna, a 15 px, recortado a 430 px con un fundido y "Leer el cuaderno
    entero".
  - Todo lo que se toca mide 44 px o más, nada depende del hover y no hay desborde horizontal.
- **Movimiento y velocidad:**
  - Todo se anima una sola vez, al entrar en pantalla (`data-anima`, la misma utilidad de antes):
    - las etapas caen de a una;
    - después aparecen las tasas y la nota;
    - las tarjetas de días entran en fila.
  - Con movimiento reducido o sin JS, todo se ve quieto y en su estado final.
  - No se agregaron dependencias ni imágenes. Las texturas son SVG en línea de menos de 1 KB, y los componentes nuevos
    son livianos y sin 3D.

### 13 · Entregables: menos texto, micro animaciones y pila a pantalla completa (09/12/2026)
**Pedido del dueño:** "que no le metamos tanto texto y ruido visual a esa sección, que sea más cosas visuales y texto
algo resumido (tampoco tanto)", "alguna micro animación a alguno de los entregables" y que cada entregable, al bajar,
tenga "el efecto de stack que teníamos en la landing 02, pero en toda la pantalla, todo el ancho".
- **Menos texto y adorno** (todo en `contenido/entregables.ts`):
  - Diagnóstico: se sacaron las tres cifras de arriba (incluida "+US$ 6.000 por mes") y el "lo sano" debajo de cada
    tasa. Quedan el caso, el titular, el embudo con sus tasas y una nota corta por etapa.
  - Roadmap: el bloque rojo queda solo con el rótulo y el título. Las tareas y "Durante la semana" van en una frase
    corta cada una (se sacó "Escuchás las llamadas" como ítem aparte: quedó "Escuchás 4 llamadas que no cerraron").
  - Cuadernos: las tapas llevan solo el título (sin el subtítulo) y las hojas abiertas van recortadas a lo esencial.
  - Cada panel tiene un rótulo ("01 — Diagnóstico"), un título y **una** línea.
- **La pila** (`componentes/entregables/Pila.tsx`, la cuenta de `PilaEntregables` de LANDING-02):
  - Cada entregable es un panel a todo el ancho de la sección y con el alto de la pantalla (menos la cabecera). Se
    pega debajo de la cabecera, 14 px más abajo que el anterior. El que llega lo tapa con sus esquinas redondeadas y
    el de atrás se achica (hasta 90 %) y se oscurece de a poco. La página scrollea normal: no se secuestra la rueda ni
    el dedo.
  - Fondos: diagnóstico en hueso oscuro, Roadmap en grafito (oscuro) y cuadernos en blanco, para que se note cada capa.
  - Agregado sobre LANDING-02: si un panel es más alto que la pantalla (celular, celular acostado, cuadernos en PC),
    primero se recorre entero y recién se pega cuando su borde de abajo llega al de la pantalla. Por eso el `top` de
    cada panel lo calcula `Pila.tsx`.
  - Con el teclado: si el foco cae en un panel tapado, la página sube lo justo para destaparlo.
  - En todos los tamaños. Con movimiento reducido o sin JS los paneles van uno debajo del otro, sin pegarse.
- **Micro animaciones** (una vez, al verse; con movimiento reducido o sin JS, quietas y en su estado final):
  - Diagnóstico: los números del embudo cuentan desde 0 mientras caen las etapas (el lector de pantalla lee el número
    final); después aparecen las tasas y Shows titila.
  - Roadmap: las tareas se tildan de a una, de lunes a viernes (también al pasar a la semana 2).
  - Cuadernos: al abrir uno, la goma se suelta hacia el canto con un pequeño rebote.

### 14 · Entregables en el celular, sin detalles (09/12/2026)
**Pedido del dueño** (con una captura del Roadmap en el celular): "queda mal cómo está el Roadmap en mobile", "se ve
todo muy cargado", "que se entienda y se sepa qué se va a entregar, pero sin detalles".
- **Roadmap en tablet chica y celular (≤ 860 px):** fuera las pestañas de semana, la fila de días, las tarjetas que se
  deslizaban (se cortaban a la derecha) y "Cómo sabés que funcionó". Queda el bloque rojo de lo primero y una lista
  corta: un renglón por día de la semana 1, con su casilla que se tilda al verse ("Reactivar a los 18", "Seguir a los
  9", "Grabar el audio", "Secuencia activa", "Planilla de agendas"), y un renglón punteado y sin tildar para la semana 2
  ("Medir y ajustar"). Los textos cortos están en `entregables.ts` (`corta` en cada día, `corto` en la semana 2) y
  son de un renglón hasta en 320 px. En PC sigue el calendario con pestañas y tarjetas.
  - Se sacó el código del carrusel (la fila de días, el imán y el seguimiento del deslizamiento): ya no hace falta.
- **Cuadernos en el celular:** los 4 de la pila van solo como lomos con su número (el título queda para el lector de
  pantalla), y el cuaderno abierto se ve hasta 250 px con "Leer el cuaderno entero" (antes 430).
- **Resultado:** la sección baja de unos 3340 a unos 3100 px en 390, y en 390 el Roadmap entra entero en la pantalla,
  así que ahora se pega en la pila como el diagnóstico.
- **Sin corte al principio** (pedido del dueño, con captura: "no me gusta que se corte así, ni en mobile ni en PC, que no
  se note desde un principio"): el panel del diagnóstico ahora es del mismo hueso que la sección, sin sombra y sin
  esquinas redondeadas, y su contenido va arriba, cerca del título. Las esquinas se redondean de a poco recién cuando
  lo empieza a tapar el Roadmap (`Pila.tsx` escribe `--pila-hondo`, de 0 a 1). Los paneles que llegan después sí
  muestran su borde: es el efecto de la pila. Menos espacio entre la bajada y el primer panel.
  - Probado: al principio, en 1920, 1440, 1024 y 390, borde 0 y sin sombra; a medio tapar, borde a la mitad; tapado,
    borde entero. La regresión de los 13 anchos sigue limpia.
- **Entradas al verse cada entregable** (pedido del dueño: "micro animaciones al cargar su sección a cada entregable").
  Una vez, cuando se ve casi la mitad de cada pieza (`data-anima`, la misma utilidad de antes, ahora también en el texto
  de cada panel, en la mesa de cuadernos y en el cuaderno abierto). Se suman a las que ya estaban (embudo que cae y
  cuenta, casillas que se tildan, goma que se suelta):
  - **Texto de cada panel:** el rótulo, su rayita que se estira, el título y la línea suben de a uno.
  - **Diagnóstico y Roadmap:** la pantalla sube y se asienta (de 98 % a 100 %). En el diagnóstico, "Llenar las llamadas
    que ya pagás" se pinta de izquierda a derecha. En el Roadmap, el bloque rojo entra de costado, después las
    pestañas (PC) y al final "Cómo sabés que funcionó".
  - **Cuadernos:** las tres tapas caen sobre la mesa de a una, con un rebotecito; los lomos se apilan desde la
    derecha; el cuaderno abierto sube y su hoja se da vuelta.
  - Se mueven con `translate`, `scale` y `rotate` sueltos (no con `transform`), para no pisar la inclinación de las
    tapas y los lomos. Con movimiento reducido o sin JS, nada se mueve y todo se ve.
  - Probado: fotos de cada panel con las animaciones congeladas en 0,12 s, 0,38 s, 0,7 s y 2,5 s (1440 y 390); en
    movimiento reducido no corre ninguna animación y no queda nada transparente ni corrido; la regresión de los 13
    anchos sigue limpia con las animaciones terminadas. Ojo para próximas pruebas: en Edge sin ventana el reloj de las
    animaciones avanza solo al sacar una foto, así que para medir el estado final hay que terminarlas
    (`animation.finish()`) o congelarlas en un tiempo.
- **Cuadernos con menos texto** (pedido del dueño, con captura de las tapas, los lomos y la hoja abierta: "estaría
  bueno resumir eso, es mucho texto"):
  - Cada cuaderno tiene un nombre corto (`corto` en `entregables.ts`) para la etiqueta de la tapa y el lomo:
    "Agendar en el chat", "Audio al agendar", "Hasta la llamada", "Reactivación", "Seguimiento", "Calificación" y
    "Planilla de agendas". El título largo queda arriba del cuaderno abierto y en lo que lee el lector de pantalla
    ("Abrir el cuaderno 04: …"). Se sacó `para`, que ya no se usaba.
  - Las hojas abiertas dicen solo la frase clave de cada paso. El 06 quedó en 4 pasos (al agendar, día anterior, 1
    hora antes, a los 5 minutos). "Copiar el cuaderno" copia lo mismo que se ve.
  - Etiquetas de las tapas más grandes (13 a 15,5 px en PC, 11 px en el celular) y en renglones parejos; los lomos en
    un renglón.
  - En el celular el cuaderno abierto se recorta a 340 px, pero con el texto corto los tres entran enteros y ya no
    aparece "Leer el cuaderno entero" (queda por si se agrega un cuaderno largo).
  - Probado: en 12 tamaños ningún nombre se sale de su tapa o lomo; abrir el 05, el 06 y el 04 muestra el texto
    corto; copiar pasa a "Copiado"; la regresión de los 13 anchos sigue limpia.
- **Tapas sin etiqueta blanca** (pedido del dueño, con captura: "a estas palabras las mostraría de otra forma, no sobre
  un fondo blanco cuadrado, dejarlo más bonito"): el nombre va estampado en el cartón, en tinta marrón con un filo de
  luz abajo (como hundido), con una línea fina arriba y un ícono de trazo según el cuaderno (`icono` en
  `entregables.ts`: globo de chat en el 04, onda de audio en el 05, tres pasos unidos en el 06). En tapas negras la
  tinta es clara. Más grande que antes: 15 a 20 px en PC, 12,5 px en el celular (11,5 en 320).
  - Probado: en 12 tamaños el nombre no se sale de la tapa ni tapa el número; regresión de los 13 anchos limpia.

### 15 · Fuentes y la balanza con los entregables nuevos (09/12/2026)
Pedido del dueño: "alineá Fuentes y la balanza con los entregables nuevos". Hasta ahora nombraban los 7 entregables de
antes (Roadmap, Script de setting, Oferta, Perfil, Calendario, Script de reels, Análisis); la sección 04 muestra tres.
- **Una sola lista:** `RECIBIS` en `contenido/entregables.ts` (diagnóstico, Roadmap, cuadernos, con una frase corta
  cada uno). La usan la carpeta y la balanza; si cambian los entregables, se cambia ahí. Se sacó `ENTREGABLES` de
  `copy.ts` (ya no lo usaba nadie).
- **"Tu carpeta" (05 Fuentes):** tres filas en vez de siete. Ya no van los logos de Miro, Docs y Sheets (decían dónde se
  recibía cada archivo, y eso ya no aplica): cada fila lleva un dibujito con los colores de su sección (embudo crema con
  la etapa rota en rojo, calendario con el bloque rojo, cuaderno de cartón con goma) y una frase: "Dónde se frena tu
  negocio", "Qué hacer cada día", "Guiones y mensajes listos". El pie dice "Todo listo para usar" (antes "7 archivos
  listos"). La animación es la misma: la carpeta se abre, caen de a uno y se tildan.
- **La balanza (07 Valor):** caen tres bloques: diagnóstico (oscuro), Roadmap (rojo) y cuadernos (cartón, letra oscura).
  Con los tres se inclina igual que antes (7°). El platillo dice "Tus entregables" (antes "Roadmap y entregables", que
  repetía el bloque del Roadmap). Ya no hace falta un nombre corto en el celular: los tres entran enteros en 320.
- Sin "14 días" ni "7 cuadernos": son del caso de demostración y falta que Juan los confirme (pendientes, punto 12).
- Probado: regresión de los 13 anchos limpia; en 12 anchos (320 a 1920) ningún texto de la carpeta ni de la balanza se
  sale ni se parte en dos renglones; con movimiento reducido la balanza aparece cargada e inclinada y la carpeta entera.

### 16 · Preguntas frecuentes y el hueco de los cuadernos en el celular (09/12/2026)
Pedido del dueño: "alineá también las preguntas frecuentes con los entregables nuevos" y "solucioná el espacio que queda
en mobile en esta sección" (con captura: debajo de los lomos, un hueco blanco hasta el botón).
- **Preguntas frecuentes** (`PREGUNTAS` en `copy.ts`): de 4 a 5, con diagnóstico, Roadmap y cuadernos. "¿Qué voy a
  recibir?" nombra los tres; nueva "¿Qué son los cuadernos?" ("Guiones y mensajes ya escritos para tu negocio, listos
  para copiar y usar"); "¿Es otro plan genérico?" usa lo de la sección 04 (lee tus números, marca qué resolver primero,
  escribe los guiones); "¿Sirve para mi negocio?" y "¿Qué pasa después?" hablan de los tres. Sin "14 días" ni
  "7 cuadernos".
- **El hueco no era espacio vacío: era el cuaderno abierto, invisible.** `Comportamiento` le suma la clase `anima` al
  verlo (eso lo hace aparecer); al tocar otra tapa, React reescribía el `className` del cuaderno (por
  `cd-abierto--recortado` / `--entero`) y se la borraba, y como el observador ya lo había soltado, quedaba en
  opacidad 0 para siempre, ocupando su alto. Arreglo: la clase queda fija (`cd-abierto`) y los estados van en
  `data-recortado` / `data-entero`. Regla para lo que venga: **un elemento con `data-anima` o `revelar` no puede
  tener un `className` que cambie con el estado** (hoy no hay otro).
- **Otro detalle del mismo cuaderno:** el alto se medía con `scrollHeight` justo cuando la hoja gira al cambiar de
  cuaderno; el giro lo agrandaba y un cuaderno que entraba entero quedaba "recortado": el fundido tapaba el último
  mensaje ("Si no confirma") y aparecía "Leer el cuaderno entero" sin hacer falta. Ahora se mide con
  `offsetTop + offsetHeight` de las hojas (sin transformaciones). Con los textos resumidos, los tres entran enteros.
- Probado: en 12 anchos, pasando 04 → 05 → 06 → 04 → 05 → 06 → 04, el cuaderno queda visible y solo se marca
  recortado si de verdad no entra; debajo del cuaderno queda el margen del panel (~60 px) y el botón. Copiar sigue
  andando ("Copiado"); las 5 preguntas abren sin salirse en 320, 390 y 1440; regresión de los 13 anchos limpia.

---

## Pruebas de la fase 13 (09/12/2026)
Edge sin ventana y silenciado, sobre la versión final (`web/out`).
- **Regresión de la sección** (desborde, renglones partidos, piezas fuera, etiquetas que tapan el número, tasas
  encimadas, botones de menos de 44 px): ninguno en 320×568, 360, 375×667, 390×844, 393, 414, 430, 844×390, 768, 1024,
  1280, 1440 y 1920.
- **La pila, en 6 puntos del scroll** (diagnóstico pegado, Roadmap a medio tapar, Roadmap pegado, cuadernos entrando,
  cuadernos arriba y la pila yéndose) en 1440×900, 1920×1080, 1280×720, 1024×768, 768×1024, 390×844, 375×667, 320×568
  y 844×390: cada panel se pega donde debe, el de atrás llega a 90 % y 0,54 de oscuro, y no hay desborde horizontal.
- **Interacciones:** los números terminan en 172/30/12/3; las 7 casillas de la semana 1 quedan tildadas; tocar una
  etapa cambia la nota; los días y la semana 2 andan igual que antes; abrir el 05 suelta su goma; "Leer el cuaderno
  entero" sigue andando.
- **Foco tapado:** con el Roadmap pegado encima del diagnóstico, enfocar "Cierres" sube la página y el botón queda a
  la vista (en Edge sin ventana el foco no dispara el evento solo, así que se probó disparándolo a mano).
- **Movimiento reducido:** paneles sin pegarse ni achicarse, números finales y casillas tildadas desde el principio.
- **No se pudo probar:** teléfonos reales (sobre todo Safari en iPhone, por `position: sticky` con la barra de
  direcciones que se esconde) ni el teclado real.
- **Después de la fase 14:** la regresión de los 13 anchos sigue limpia (también los renglones de la lista nueva, que
  no se parten en ningún ancho); la pila se volvió a probar en 390, 320, 768 y 1440; en el celular se ven la lista y no
  las pestañas ni "Cómo sabés que funcionó", y las 5 casillas terminan tildadas; en PC "Semana 2" sigue andando; con
  movimiento reducido las casillas se ven tildadas desde el principio.

---

## Pruebas de la fase 12 (09/12/2026)
Edge sin ventana y silenciado, sobre la versión final (`web/out`).
- **Desborde horizontal, renglones partidos (botones, rótulos, cifras, días, números), piezas fuera de la pantalla,
  etiquetas que tapan el número, tasas encimadas y botones de menos de 44 px:** ninguno en 320×568, 360, 375×667,
  390×844, 393, 414, 430, 844×390 (celular acostado), 768, 1024, 1280, 1440 y 1920. Se corrigió el rótulo del caso,
  que en 320 y 360 se partía, y la etiqueta del 05, que en 320 tapaba el número.
- **Toda la página** (la regresión de 10 anchos de antes): sin desborde ni renglones partidos.
- **Interacciones** (celular 390):
  - tocar una etapa cambia la nota y la marca;
  - tocar un día desliza hasta su tarjeta, y al deslizar a mano el día marcado sigue a la tarjeta;
  - "Semana 2" muestra Lun 8 y "Durante la semana";
  - tocar el 06 lo abre (y deja de estar marcado el 04);
  - "Copiar el cuaderno" pasa a "Copiado" y vuelve a los 2 s;
  - "Leer el cuaderno entero" pasa de 430 a 1024 px y desaparece;
  - el botón "Quiero mi Roadmap" de la sección baja al formulario y pone el foco en la pregunta.
- **Capturas revisadas:** 1440, 1024, 768, 390 y 320 (diagnóstico, otra etapa elegida, semanas 1 y 2, cuadernos 04,
  05 y 06 abiertos, recorte y "Leer entero").
- **Movimiento reducido:** todo visible (nada con opacidad menor a 1) y sin animación de hojas.
- **Sin errores en la consola.**
- **No se pudo probar:**
  - Teléfonos reales (iPhone/Safari, Android/Chrome): el deslizamiento con el dedo, el imán y el portapapeles en
    Safari se probaron emulando.
  - Medir de nuevo LCP, CLS e INP: la sección está debajo del primer pantallazo y no suma imágenes ni librerías, pero
    conviene medirla en un teléfono real.

---

## Pruebas (07/12/2026, después de la segunda vuelta)

Edge sin ventana y silenciado, sobre la versión final (`web/out`).

- **Desborde horizontal:** ninguno en 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 y 1920.
- **Títulos, botones y rótulos en un solo renglón:** sí en los 10 anchos (se corrigió el encabezado de tramo
  "3a Apertura y calificación" en 320).
- **Capturas revisadas:** 1440×900, 1280×720, 1024×768, 390×844, 390×664 y 320×568 (hero, Roadmap, formulario,
  balanza antes y después de cargar, reseñas, cierre). Segunda vuelta: luz del flujo en varios momentos, fuentes en
  PC, 390 y 320, "Vos", formulario sin la hoja, la pila en 390×844, 390×664 y 320×568 (escalones parejos de 14 px al
  irse), iceberg con puntos, reseñas deslizables (los puntitos siguen el deslizamiento) y la cabecera sin botón en el
  formulario.
- **Formulario de punta a punta:** botón del hero → foco en la pregunta; errores con cada campo vacío o mal; segmento
  B con WhatsApp obligatorio; segmento A con WhatsApp opcional; recarga a mitad de camino → vuelve donde estaba; UTM
  guardadas; eventos `cta_clic`, `form_inicio`, `form_paso`, `form_envio_ok`. Sin endpoint no sale ningún envío.
- **También pasan:** iceberg (recorrido, elección, pausa), galería de reseñas (abre y cierra), movimiento reducido
  (todo quieto y visible, sin luz en el flujo y sin pila) y términos. Antes se probó también sin WebGL (iceberg en SVG).

### Velocidad
Versión final servida con gzip, caché vacía, varias vueltas por caso (`medir.mjs`, Edge sin ventana, con GPU).

| Caso | LCP (aparece lo principal) | CLS (saltos) | INP (respuesta al tocar) | Peso inicial | Peso tras recorrer todo |
|---|---|---|---|---|---|
| Celular 390×844, 4G lenta, CPU ×4 | 1,7 s (primera vuelta en frío: 2,7 – 2,8 s) | 0 | 168 ms | 315 KB | 741 KB |
| PC 1440×900, banda ancha | 0,43 – 0,48 s | 0 | 32 ms | 315 KB | 751 KB |

- Umbrales de Google para "bueno": LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms. PC entra siempre. En celular entra salvo la
  primera vuelta con el navegador recién abierto (ahí el LCP es igual a la primera pintura: es el arranque en frío, no
  algo que pinte tarde). Antes de la segunda vuelta esa primera vuelta daba 2,1 s: conviene medir en un teléfono real.
- En celular lo principal es la cifra del dado; en PC, "Roadmap y entregables".
- Three.js (≈133 KB) se baja recién cuando el iceberg se acerca: no pesa en la carga inicial.
- Las interacciones medidas: botón del hero, "Siguiente" del formulario, capa del iceberg, pregunta frecuente y
  abrir/cerrar una reseña.

### Lo que no se pudo probar
- Teléfonos y navegadores reales (iPhone/Safari, Android/Chrome, Firefox): todo se probó con Edge emulando tamaños.
- Envío real del formulario y eventos en una herramienta de medición: no hay servicio ni píxel conectados.
- Lectores de pantalla reales (se revisaron etiquetas y foco, no se escuchó con NVDA ni VoiceOver).

---

## Reglas que siguen vigentes
- Trabajar solo en esta carpeta. LANDING-01 y las otras landings son solo lectura.
- No inventar datos reales (WhatsApp, links de pago, credenciales, testimonios, resultados).
- No publicar el formulario sin endpoint. No mandar leads de prueba a sistemas reales.
- Sin aclaraciones, carteles de "ejemplo" ni tiempo de entrega en la landing (dueño, 07/12).
- Nada pegado a los bordes, encimado ni partido en dos renglones. Probar en 1440×900, 1280×720, 1024×768, 390×844,
  390×664 y 320×568, y decir siempre qué no se pudo probar.
- Nada de "modo de prueba" en pantalla: los avisos van a la consola y a este archivo.
- Sin deploy, commit ni push sin autorización explícita del dueño.
