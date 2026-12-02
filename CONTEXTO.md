# CONTEXTO · Landing Juan IA (rama `atv-landing`)

La bitácora técnica completa e histórica está en la compu de Bruno: `D:\Landings - Copy\ATV\CONTEXTO.md` (sección R).
Este archivo vive en el repo para que cualquiera que siga el proyecto (otra cuenta de Claude, otra compu) tenga lo
último sin depender de esa copia. **No reemplaza** a esa bitácora: suma la sección S.

---

## S · Refinamiento comercial, copy y conversión (02/12/2026)

**Encargo:** pulir la versión de 4 escenas (feedback de Juan del 02/12) para tráfico de anuncios, sin rediseñar.
Principio rector (de Juan): *la gente no lee, escanea*. Quien mire solo títulos grandes, cifras, palabras destacadas y
botones tiene que entender la oferta completa. Se sacó texto; no se sumaron escenas, efectos ni promesas.

**Respaldo:** tag `respaldo/antes-refinamiento-2026-12-02` (estado exacto antes de este trabajo, con las fotos de los
referentes ya puestas). Para volver: `git checkout respaldo/antes-refinamiento-2026-12-02 -- web/`.

### Qué se preservó
Las 4 escenas, la navegación espacial, el cerebro animado, la identidad oscura, la marca, las cifras que giran
(10K → 50K → 100K → 250K), los ejemplos de entregables y su visor, el acordeón de preguntas, el formulario de 5 pasos
con su lógica de segmentos (umbral US$5.000, A/B) y la medición (`medir.ts`, sin eventos nuevos ni cambiados).

### Cambios de copy (antes → ahora)

| Dónde | Antes | Ahora |
|---|---|---|
| 01 título | Una sola frase pareja: "Te voy a dar un Roadmap y entregables para escalar tu negocio a" | Tres niveles: "Te voy a dar un" (chico) · **"Roadmap y entregables"** (lo más grande y fuerte) · "para escalar tu negocio a" (chico) · la cifra en rojo |
| 01 tiempo | "En menos de 10 minutos." | "Tu Roadmap, en menos de 10 minutos." (el tiempo es de la entrega, no de la facturación) |
| 01 fuente 1 | "+US$3M · Experiencia propia" | "+US$3M · Generados con mi marca personal" (celular: "Con mi marca") |
| 01 proceso | "TU NEGOCIO — JUAN IA — ROADMAP Y ENTREGABLES" (rótulo chico, oculto en laptops bajas y celular) | Píldora legible con flechas: "Tu negocio → **Juan IA** → Roadmap + entregables"; visible también en laptops bajas y en celular (se oculta solo en celulares muy bajos, ≤620 px) |
| Panel conocimiento · título | "De dónde sale lo que sabe" | "El conocimiento detrás de Juan IA" |
| Panel · bloque 01 | "Generados con mi marca personal, que hoy factura más de US$220.000 al mes." | "Generados con mi marca personal, que hoy factura +US$220.000 al mes." |
| Panel · bloque 02 | Rótulo "Conocimiento de los mejores" + "Invertidos en aprender de referentes internacionales como …" + aclaración larga | Rótulo "Conocimiento adquirido" + "Invertidos en formación y conocimiento especializado." + aclaración chica (se mantiene porque es necesaria): "Formaciones de So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy Miner, compradas por ATV. Nombrarlos no implica que participen en Juan IA ni que lo respalden." |
| Panel · bloque 03 | Rótulo "Experiencia con clientes" + "…en más de 225 negocios de distintos nichos. Estrategias, resultados, errores y aprendizajes de negocios reales." | Rótulo "Resultados con clientes" + "Generados para clientes en más de 225 negocios." |
| Panel · cierre | "Todo ese conocimiento, en una inteligencia que arma tu Roadmap y los entregables para llevarlo a la práctica." | "Todo ese conocimiento, aplicado a tu negocio." + botón **"Quiero mi Roadmap"** (nuevo, abre el mismo formulario; `data-cta="panel-conocimiento"`) |
| 02 título | "No solo es un plan. Son entregables." en una línea pareja | "No solo es un plan." (chico, arriba) · **"Son entregables."** (grande, rojo) |
| 02 pie | "Son ejemplos escritos para esta página. Tu Roadmap y tus entregables se arman con lo que le contás a Juan IA sobre tu negocio." + botón "Quiero mi Roadmap" | "Tu Roadmap y entregables se adaptan a tu negocio." + botón "Quiero mi Roadmap y entregables" (corto: "Quiero mi Roadmap"). Que son ejemplos lo sigue diciendo el rótulo "Ejemplo" de cada hoja. |
| 02 botón de abajo (contextual) | "Abrir los ejemplos" (repetía los "Ver completo") | "Preguntas frecuentes" (lleva a la escena siguiente) |
| Visor · índice | Nombre + un párrafo por tipo (6 párrafos) | Solo número y nombre (navegador de documentos). La descripción sigue arriba de la hoja en el celular. |
| Visor · pie | "Son ejemplos escritos para esta página. Tu Roadmap y tus entregables se arman…" | "Ejemplos ilustrativos. Los tuyos se arman con tu negocio." |
| 03 preguntas | ¿Qué recibo exactamente? · ¿Voy a recibir un plan genérico generado por IA? · ¿Sirve para el nivel de facturación de mi negocio? · ¿Cuánto tarda en estar listo? · ¿Qué pasa después de recibir mi Roadmap? (con respuestas de 2–3 líneas) | ¿Qué voy a recibir? · ¿Es otro plan genérico de IA? · ¿Sirve para mi negocio? · ¿Cuánto tarda? · ¿Qué pasa después? — una línea por respuesta (texto en `Paneles.tsx`, `PREGUNTAS`) |
| 04 título | "Tu próximo nivel empieza con un Roadmap." | "Tu Roadmap. **Tus entregables.**" |
| 04 bajada | "Recibí tu estrategia personalizada y los entregables para llevarla a la práctica." | "Personalizados para escalar tu negocio." |
| Formulario · cabecera | "Empecemos por tu negocio." + "Contame dónde estás hoy y hacia dónde querés ir." | "Armemos tu Roadmap" |
| Formulario · ayudas | "Contame brevemente sobre tu negocio." (paso 1) · "¿Cuál es tu próximo objetivo?" (paso 3) · "Elegí lo que más se parezca a lo que te pasa." (paso 4) | Paso 1 y 3 sin ayuda (la pregunta y el ejemplo alcanzan) · paso 4: "Elegí la que más se parezca." · Paso 2 sin cambios ("Pensá en un mes normal.") |
| Formulario · repetidos | "Con esto, Juan IA analiza tu situación…" (debajo de la hoja) y "Juan IA analiza tu situación…" (último paso) | Borrados: la hoja que se completa ya muestra la personalización |

Las instrucciones de copy anteriores para estos textos (sección R de la bitácora y `FEEDBACK-JUAN.md`, puntos 4, 11, 14,
19, 26 y 27) **quedan reemplazadas** por esta tabla en lo que se contradigan.

### Cambios visuales
- `web/src/estilos/escenario.css`, bloque final "Refinamiento comercial": jerarquía del título del inicio
  (`.hero-l1`, `.hero-oferta`, `.hero-cifra` a 1.5em para que la oferta no quede detrás de la cifra), píldora del
  proceso con flechas, título de la escena 02 en dos niveles, columna del botón de la escena 02 centrada con la frase
  más grande (antes colgaba al fondo con un hueco arriba).
- `web/src/estilos/capas.css`, bloque final: panel del conocimiento con la foto apaisada y baja (antes un retrato alto
  que empujaba todo) y el cierre con botón; índice del visor compacto.
- Sin degradés, sombras, partículas ni animaciones nuevas (la flecha del proceso reusa la luz que ya existía).

### Archivos tocados
`web/src/viaje/Paneles.tsx`, `web/src/viaje/Dialogos.tsx`, `web/src/viaje/Formulario.tsx`,
`web/src/viaje/estaciones.ts`, `web/src/estilos/escenario.css`, `web/src/estilos/capas.css`, este archivo.

### Pruebas hechas (02/12, Chrome headless en esta compu, sin GPU)
- `npx tsc --noEmit`, `npx eslint src` y `npx next build`: sin errores.
- Capturas PC 1440×900 y 1280×720, celular 390×844: las 4 escenas, el panel del conocimiento, el visor y el
  formulario. Sin textos encimados ni cortados; "Roadmap y entregables" entra en un renglón en PC y en celular.
- Recorrido del formulario de punta a punta abriéndolo desde el botón nuevo del panel: los 5 pasos avanzan y la hoja
  de la derecha se completa con las respuestas.
- No probado acá: tablet, celulares de 320 px, celular acostado, sin WebGL y movimiento reducido (sí estaban probados
  en la versión anterior; este cambio no toca esas reglas salvo la píldora del proceso, oculta en ≤620 px de alto).

### Afirmaciones que siguen A CONFIRMAR antes de publicar (no se inventó nada nuevo)
1. **"En menos de 10 minutos"** (inicio y pregunta 4): confirmar con Franco que la entrega es consistente en ese tiempo.
2. **Período de las cifras US$10K–250K**: ¿por mes? Hoy no dice "/mes" a propósito.
3. **+US$3M, +US$220.000/mes, +US$285K, +US$20M y +225 negocios**: respaldo de cada cifra.
4. **"¿Sirve para mi negocio?"**: la respuesta asume que el Roadmap sirve para cualquier facturación (el formulario
   acepta todos los rangos). Si hay negocios que no califican, ajustar.
5. **"¿Qué pasa después?"**: sigue prudente ("Te indicamos los próximos pasos disponibles según la situación de tu
   negocio") porque las condiciones por tipo de lead no están documentadas. No promete acceso continuo a Juan IA ni a
   Juan; no nombra Leverage ni Classroom.
6. **Fotos de los referentes** (`public/img/referentes/`): las pasó el dueño el 02/12; confirmar que ATV puede usarlas
   y el orden (SG, JH, NS, JM = el orden en que llegaron).

### Lo que queda (limitaciones)
- El signo de pregunta de partículas de la escena 03 sigue grande; achicarlo es del motor 3D (`escena/`), no se tocó.
- El formulario sigue sin enviar (`NEXT_PUBLIC_PLAN_ENDPOINT` vacío) y sin píxel/Analytics: igual que antes.
- No se publicó nada. Publicar necesita la autorización explícita del dueño.
