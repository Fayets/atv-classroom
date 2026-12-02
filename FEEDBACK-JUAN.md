# Feedback de Juan → qué se hizo en la landing (trazabilidad)

Fuente: la grabación de la devolución de Juan, sus anotaciones en Miro y los 34 cuadros agrupados en
`D:\FEEDBACK-JUAN\Agrupadas` (grupo_001 … grupo_034). Implementado el **02/12/2026** en
`C:\Users\Bruno\Desktop\ATV-LANDING\web` (rama `atv-landing`, **sin commitear y sin publicar**).
Bitácora técnica completa: `D:\Landings - Copy\ATV\CONTEXTO.md` §R. Lo que falta de Juan y de Franco:
`MATERIALES-PENDIENTES-JUAN-IA.md` (esta misma carpeta).

**Cómo leer el estado**
- ✅ **Hecho y verificado**: implementado y revisado con capturas en PC y en celular (Edge headless, sin sonido).
- 🟡 **Hecho con ejemplo o marcador**: implementado y verificado, pero usa un ejemplo escrito o un marcador hasta que
  lleguen los materiales reales (está marcado en pantalla como "Ejemplo" o es neutro, nunca se presenta como real).
- ⏳ **Pendiente**: depende de una confirmación o de un material que no tenemos.

**Tipo de cada punto**: **[Pedido]** = lo pidió Juan explícitamente · **[Derivado]** = decisión de diseño que sale de su
devolución · **[A confirmar]** = dato comercial que tiene que confirmar Juan o Franco · **[Recomendación]** = sugerencia
nuestra, no pedida.

**Tamaños probados** (capturas): PC 1024×768, 1280×720, 1440×900, 1920×1080, 2560×1080 (ultrawide) · celular
320×568, 360×740, 375×667, 390×664 (iPhone con Safari), 390×844, 430×932 · tablet 768×1024 · celular acostado 844×390.
Además: sin WebGL (390 y 1440), movimiento reducido (390), teclado (1440).

**Estructura**: de **10 escenas / 14 estaciones** pasó a **4 escenas**: 01 Inicio (promesa + cerebro con sus tres
fuentes) · 02 Entregables (el Roadmap al centro y tres entregables alrededor) · 03 Preguntas frecuentes · 04 Tu Roadmap
(cierre con el botón). La escena de "autoridad y prueba" se fusionó con el inicio porque hoy no hay evidencia adicional
(casos, testimonios) que no esté ya en las tres fuentes.

---

| # | Tiempo | Lo que dijo Juan | Estado |
|---|---|---|---|
| 1 | 00:00–00:24 | Leverage no tiene que aparecer | ✅ |
| 2 | 00:10–00:24 | Lo que entra al cerebro tiene que comunicar valor | ✅ |
| 3 | 00:24–00:48 | "Contame tu negocio" no promete nada | ✅ |
| 4 | 00:52–01:20 | Tacha el título y escribe Roadmap y Entregables | ✅ (texto final a aprobar) |
| 5 | 01:24–01:40 | Rotar US$10K, 50K, 100K y 250K | ✅ (período a confirmar) |
| 6 | 01:40–02:09 | Demasiado texto en el inicio | ✅ |
| 7 | 02:01–02:25 | La landing tiene que funcionar para anuncios | ✅ |
| 8 | 02:26–02:36 | Tres rectángulos alrededor del cerebro | ✅ |
| 9 | 02:36–02:54 | Experiencia propia, conocimiento adquirido y resultados de clientes | 🟡 |
| 10 | 02:54–03:15 | La información del negocio entra al cerebro y sale algo valioso | ✅ |
| 11 | 03:15–03:36 | Probabilidad percibida y tiempo | 🟡 (10 minutos a confirmar) |
| 12 | 03:28–03:57 | Mostrar el plan personalizado real | 🟡 |
| 13 | 03:36–03:57 | Coordinar con Franco y sacar relleno del plan | ⏳ |
| 14 | 03:57–04:14 | "No solo es un plan" y entregables | ✅ |
| 15 | 04:14–04:34 | Guiones y scripts repiten el mismo beneficio | ✅ |
| 16 | 04:30–04:38 | "No empezás de cero…" no suma | ✅ |
| 17 | 04:38–04:54 | Materiales concretos alrededor del documento | 🟡 |
| 18 | 04:57–05:11 | Mostrar a las personas, no solo los nombres | 🟡 |
| 19 | 05:11–05:21 | El cerebro no se entiende y el texto no sirve | ✅ |
| 20 | 05:20–05:29 | Días buenos y días malos no tienen sentido | ✅ |
| 21 | 05:28–05:42 | El carrusel es complejo e ilegible | ✅ |
| 22 | 05:37–05:51 | Interfaz que no corresponde y mensaje repetido | ✅ |
| 23 | 05:50–06:00 | El ecosistema de Leverage no tiene que estar | ✅ |
| 24 | 05:56–06:04 | Lo de negocios reales se puede aclarar | 🟡 |
| 25 | 06:04–06:10 | El título de las preguntas no tiene sentido | ✅ |
| 26 | 06:09–06:20 | Las preguntas actuales son flojas | ✅ |
| 27 | 06:22–06:28 | Promesa incorrecta de acceso continuo | 🟡 (condiciones a confirmar) |
| 28 | 06:32–06:43 | Lo lindo no es prioridad: lo funcional sí | ✅ (con pendientes de publicación) |

---

## Detalle por punto

### 1 · 00:00–00:24 · Leverage no tiene que aparecer — [Pedido] ✅
- **Antes:** sello "Powered by ATV Leverage", escena 06 "Juan IA en acción" (la app de Leverage), escena 07
  (ecosistema de 4 áreas y 17 agentes), panel "Equipo", demo interactiva, términos y metadatos que nombraban Leverage.
- **Archivos:** `src/viaje/Paneles.tsx`, `Dialogos.tsx`, `estaciones.ts`, `Experiencia.tsx`, `escena/coreografia.ts`,
  `src/app/layout.tsx`, `src/app/terminos/page.tsx`, `src/estilos/capas.css`; borrados `src/viaje/Tarjetas.tsx`,
  `src/viaje/JuanApp.tsx`, `src/estilos/juanapp.css`.
- **Cambio:** Juan IA es el único producto. ATV queda como marca ("Juan IA · Powered by ATV"). Ni Leverage, ni
  Classroom, ni "17 agentes", ni ecosistema en la página, en los paneles, en los términos ni en los metadatos.
- **Verificación:** PC ✅ · celular ✅ (búsqueda en el código público y capturas de las 4 escenas).
- **Queda:** las imágenes `public/img/leverage-*.jpg` siguen en el repo sin usarse (nadie las enlaza). [Recomendación]
  borrarlas antes de publicar, con tu OK.

### 2 · 00:10–00:24 · Lo que entra al cerebro tiene que comunicar valor — [Pedido] ✅
- **Antes:** el cerebro estaba solo en el inicio; las tres fuentes aparecían recién en la escena 03.
- **Archivos:** `Paneles.tsx` (inicio), `escenario.css`, `Experiencia.tsx` (mide las tarjetas), `escena/motor.ts`
  (corrientes), `escena/coreografia.ts`.
- **Cambio:** las tres fuentes están en el inicio, alrededor del cerebro, y de cada una sale una corriente de partículas
  que entra al cerebro (de a una, con ritmo).
- **Verificación:** PC ✅ (1024, 1280, 1440, 1920, 2560×1080) · celular ✅ (320 a 430, 768, 844×390).

### 3 · 00:24–00:48 · "Contame tu negocio" no promete nada — [Pedido] ✅
- **Cambio:** se sacó el título viejo y su bajada. Ver punto 4.
- **Verificación:** PC ✅ · celular ✅.

### 4 · 00:52–01:20 · Roadmap y Entregables como promesa — [Pedido] ✅ · texto final [A confirmar]
- **Cambio:** "Te voy a dar un Roadmap y entregables para escalar tu negocio a **US$10K / 50K / 100K / 250K**. En menos de
  10 minutos." Botón: "Quiero mi Roadmap y entregables" (en pantallas angostas, "Quiero mi Roadmap"). Arriba a la
  derecha, siempre visible: "Quiero mi Roadmap".
- **Archivos:** `Paneles.tsx`, `Experiencia.tsx`, `layout.tsx` (título y descripción para buscadores y redes).
- **Verificación:** PC ✅ · celular ✅ (ningún título ni botón partido).
- **Aprobación pendiente:** Juan aprueba el texto final.

### 5 · 01:24–01:40 · Rotar US$10K, 50K, 100K y 250K — [Pedido] ✅ · período [A confirmar]
- **Cambio:** la cifra gira en vertical dentro de una ventana con máscara (10 s el ciclo). No mueve el resto del texto.
  Sin JavaScript se ve la primera cifra; con "movimiento reducido" queda fija en US$10K; los lectores de pantalla leen
  las cuatro.
- **Archivos:** `Paneles.tsx` (`CIFRAS`), `escenario.css` (`.gira`, `@keyframes gira`).
- **Verificación:** PC ✅ · celular ✅ · movimiento reducido ✅.
- **A confirmar:** ¿es facturación por mes? Hoy **no** dice "/mes" ni "por año" para no afirmar algo no confirmado.

### 6 · 01:40–02:09 · Demasiado texto en el inicio — [Pedido] ✅
- **Cambio:** el inicio quedó en: sello, promesa, cifra, tiempo, botón y las tres fuentes. Se sacaron el párrafo
  explicativo y las líneas que competían con la promesa.
- **Verificación:** PC ✅ · celular ✅.

### 7 · 02:01–02:25 · Tiene que funcionar para anuncios — [Derivado] ✅
- **Cambio:** la oferta se entiende sin moverse del inicio; botón al formulario en el inicio, en la barra (siempre), en
  la escena 02, en el visor de entregables y en el cierre. 4 escenas en vez de 10. En celular, el orden es: marca,
  promesa, cifra, tiempo, botón y, abajo, el cerebro con sus fuentes. Sin WebGL se ve una imagen del cerebro (no queda
  el hueco vacío).
- **Verificación:** PC ✅ · celular ✅ · sin WebGL ✅.

### 8 · 02:26–02:36 · Tres rectángulos alrededor del cerebro — [Pedido] ✅
- **Cambio:** como en el Miro: arriba la experiencia propia, a la derecha el conocimiento adquirido, abajo a la
  izquierda los resultados de clientes. En celular: experiencia arriba, cerebro al medio, las otras dos abajo; en
  celulares bajos y acostado, las tres en columna al lado del cerebro (así el cerebro entra entero).
- **Verificación:** PC ✅ · celular ✅.

### 9 · 02:36–02:54 · Experiencia propia, conocimiento adquirido, resultados de clientes — [Pedido] 🟡
- **Cambio:** +US$3M "Experiencia propia" (con la cara de Juan) · +US$285K "Invertidos en conocimiento" (So Wei Goh,
  Jeremy Haynes, Nik Setting, Jeremy Miner) · +US$20M "Generados para clientes · +225 negocios". Cada tarjeta abre el
  panel "De dónde sale lo que sabe", que aclara que nombrar a los referentes no implica que participen ni respalden.
- **Marcadores en uso:** la cara de Juan es un recorte de una foto que ya estaba en el proyecto
  (`public/img/juan-avatar.webp`); los referentes van con **iniciales** porque no hay fotos autorizadas.
- **Falta:** respaldo de las cuatro cifras, fotos autorizadas (ver materiales).
- **Verificación:** PC ✅ · celular ✅.

### 10 · 02:54–03:15 · Entra la información del negocio y sale algo valioso — [Derivado] ✅
- **Cambio:** las corrientes van de las fuentes al cerebro; debajo, en PC, una línea "Tu negocio — Juan IA — Roadmap y
  entregables" con una luz que la recorre. La escena 02 muestra la salida (el Roadmap y los entregables).
- **Nota:** en laptops bajas (≤800 px de alto) y en celular esa línea se oculta para que no se encime; ahí la relación
  la cuentan las corrientes y el paso a la escena 02.
- **Verificación:** PC ✅ · celular ✅.

### 11 · 03:15–03:36 · Probabilidad percibida y tiempo — [Pedido] 🟡 · [A confirmar]
- **Cambio:** "En menos de 10 minutos." debajo de la cifra; la autoridad va en las tres fuentes.
- **A confirmar (Franco):** que la experiencia completa se entregue de forma consistente en menos de 10 minutos.
- **Verificación:** PC ✅ · celular ✅.

### 12 · 03:28–03:57 · Mostrar el plan personalizado real — [Pedido] 🟡
- **Antes:** un documento genérico de partículas.
- **Cambio:** al centro de la escena 02, un Roadmap con diagnóstico, 4 etapas con plazos y el entregable de cada etapa;
  "Ver completo" lo abre en el visor. **Es un ejemplo escrito** (marcado "Ejemplo" en cada hoja) hasta que Franco
  mande uno real anonimizado.
- **Archivos:** `src/contenido/muestras.ts` (`ROADMAP`, `ENTREGABLES`), `Paneles.tsx`, `Dialogos.tsx`, `escenario.css`.
- **Verificación:** PC ✅ · celular ✅.
- **Bloquea publicar:** sí, como evidencia real del producto (ver materiales B1).

### 13 · 03:36–03:57 · Coordinar con Franco y sacar relleno — [A confirmar] ⏳
- Pedido en `MATERIALES-PENDIENTES-JUAN-IA.md` (B1–B2): un Roadmap real y su versión concisa.

### 14 · 03:57–04:14 · "No solo es un plan" y entregables — [Pedido] ✅
- **Cambio:** título de la escena 02: "No solo es un plan. **Son entregables.**"
- **Verificación:** PC ✅ · celular ✅.

### 15 · 04:14–04:34 · Guiones y scripts repiten lo mismo — [Derivado] ✅
- **Antes:** cuatro bloques "Si tu problema es… / te doy…" muy parecidos entre sí.
- **Cambio:** se sacaron. En su lugar, tres entregables distintos de verdad: Script de setting, Oferta y Perfil
  optimizado (cada uno con su contenido de ejemplo y "Ver completo").
- **Verificación:** PC ✅ · celular ✅.

### 16 · 04:30–04:38 · "No empezás de cero…" no suma — [Pedido] ✅
- **Cambio:** borrado. **Verificación:** PC ✅ · celular ✅.

### 17 · 04:38–04:54 · Materiales concretos alrededor del documento — [Pedido] 🟡
- **Cambio:** en PC, el Roadmap al centro y el Script de setting, la Oferta y el Perfil optimizado alrededor; en
  celular, uno debajo del otro (se recorren con el dedo adentro de la escena). En pantallas altas las hojas no se
  estiran de más.
- **Falta:** entregables reales de Franco (B3–B9). **Verificación:** PC ✅ · celular ✅.

### 18 · 04:57–05:11 · Mostrar a las personas, no solo los nombres — [Pedido] 🟡
- **Cambio:** la tarjeta del conocimiento muestra cuatro círculos (hoy con iniciales) y los nombres en PC.
- **No se usó:** ninguna foto generada ni bajada de internet sin autorización.
- **Falta:** fotos autorizadas de los cuatro referentes (A7–A8). Cuando lleguen, van en los mismos círculos.
- **Verificación:** PC ✅ · celular ✅ (en celular, solo los círculos).

### 19 · 05:11–05:21 · El cerebro no se entiende y el texto no sirve — [Derivado] ✅
- **Cambio:** la escena del conocimiento se fusionó con el inicio (el cerebro más grande y con las fuentes a la vista);
  se reescribió el panel "De dónde sale lo que sabe" (experiencia propia, conocimiento de los mejores, experiencia con
  clientes en más de 225 negocios).
- **Verificación:** PC ✅ · celular ✅.

### 20 · 05:20–05:29 · Días buenos y días malos — [Pedido] ✅
- **Cambio:** se eliminó la escena "adentro del cerebro" y los íconos "Días buenos / Días malos" (ahora: Estrategias,
  Procesos, Errores, Aprendizajes, Experiencia, Decisiones). Archivo: `escena/saber.ts`.
- **Verificación:** PC ✅ · celular ✅.

### 21 · 05:28–05:42 · El carrusel es complejo — [Pedido] ✅
- **Cambio:** carrusel eliminado; lo tangible quedó concentrado en la escena 02 y en el visor ("Ver completo").
- **Verificación:** PC ✅ · celular ✅.

### 22 · 05:37–05:51 · Interfaz que no corresponde y mensaje repetido — [Pedido] ✅
- **Cambio:** eliminada la escena "Juan IA en acción" (interfaz de Leverage) y la demo.
- **Verificación:** PC ✅ · celular ✅.

### 23 · 05:50–06:00 · El ecosistema no tiene que estar — [Pedido] ✅
- **Cambio:** eliminada la escena del ecosistema (red de áreas y agentes) y su panel.
- **Verificación:** PC ✅ · celular ✅.

### 24 · 05:56–06:04 · Lo de negocios reales se puede aclarar — [Derivado] 🟡
- **Ojo:** Juan no pidió borrarla explícitamente. Se sacó el gráfico de barras (no mostraba datos reales) y el
  "+225 negocios" pasó a la tarjeta de resultados de clientes del inicio y al panel del conocimiento.
- **Falta:** confirmar la cifra (A6). Si llegan casos o testimonios reales, se puede sumar una escena corta de prueba.
- **Verificación:** PC ✅ · celular ✅.

### 25 · 06:04–06:10 · El título de las preguntas — [Pedido] ✅
- **Cambio:** "Preguntas frecuentes". **Verificación:** PC ✅ · celular ✅.

### 26 · 06:09–06:20 · Preguntas flojas — [Pedido] ✅
- **Cambio:** cinco preguntas nuevas: ¿Qué recibo exactamente? · ¿Voy a recibir un plan genérico generado por IA? ·
  ¿Sirve para el nivel de facturación de mi negocio? · ¿Cuánto tarda en estar listo? · ¿Qué pasa después de recibir mi
  Roadmap?
- **Verificación:** PC ✅ · celular ✅ (se abren con clic, teclado y toque).

### 27 · 06:22–06:28 · Promesa incorrecta de acceso continuo — [Pedido] 🟡 · [A confirmar]
- **Cambio:** se sacó "Podés seguir trabajando con Juan IA…". Respuesta prudente: "Después de recibir tu Roadmap y
  entregables, te indicaremos los próximos pasos disponibles según la situación de tu negocio." Los términos dicen lo
  mismo.
- **A confirmar (Juan):** condiciones de calificación, si es gratis o pago y qué pasa después del Roadmap.
- **Verificación:** PC ✅ · celular ✅.

### 28 · 06:32–06:43 · Funcional antes que lindo — [Pedido] ✅ (con pendientes de publicación)
- **Hecho:** 4 escenas; navegación (riel, menú, botón contextual, teclado, hash) actualizada a las 4; el embudo y el
  formulario se mantienen (umbral US$5.000, segmentos A/B, sin condiciones nuevas); textos del formulario y de los
  mensajes con "Roadmap"; la medición (`medir.ts`) sigue igual. Build, tipos y lint sin errores.
- **No se puede publicar todavía:** el formulario **no envía** (falta `NEXT_PUBLIC_PLAN_ENDPOINT`), no hay píxel de Meta
  ni Analytics instalados (los eventos quedan listos en `dataLayer`), y faltan los materiales reales.

---

## Recomendaciones (no pedidas)
- Borrar `public/img/leverage-*.jpg` del repo antes de publicar (no se usan).
- Cuando lleguen 1–2 casos reales con autorización, sumar una escena corta de prueba entre la 02 y las preguntas.
- Conectar el píxel de Meta con dos eventos distintos: clic en el botón (`cta_clic`) y envío exitoso
  (`form_envio_ok`, el único que cuenta como conversión).
