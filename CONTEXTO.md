# CONTEXTO · ATV LANDING 03 · Juan IA

Landing nueva, desde cero, para que la gente pida su **Roadmap y entregables** a Juan IA.
Se actualiza al cerrar cada fase. Última actualización: **07/12/2026**.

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
| Todo el texto de la página | `web/src/contenido/copy.ts` |
| Preguntas del formulario (cuántas son) | `web/src/contenido/formulario.ts` |
| Rangos, segmentos A/B, endpoint, contrato del POST | `web/src/contenido/embudo.ts` |
| Reseñas (capturas) | `web/src/contenido/resenas.ts` + `web/public/resenas/` |
| Iceberg 3D | `web/src/iceberg/` (escena, forma, controlador, sección) |
| Eventos de medición | `web/src/lib/medir.ts` |
| Términos y privacidad | `web/src/app/terminos/page.tsx` |
| Estilos | `web/src/estilos/` (`base`, `secciones`, `demo`, `formulario`, `iceberg`, `legal`) |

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
- **Lo que das / Lo que recibís:** una balanza con íconos (uno por pregunta de un lado; Roadmap, Script de setting,
  Oferta y Perfil optimizado del otro). Al entrar en pantalla los entregables caen de a uno y la balanza se va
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
