# CONTEXTO · Landing Juan IA (rama `landing-01`, antes `atv-landing`)

La bitácora técnica completa e histórica está en la compu de Bruno: `D:\Landings - Copy\ATV\CONTEXTO.md` (sección R).
Este archivo vive en el repo para que cualquiera que siga el proyecto (otra cuenta de Claude, otra compu) tenga lo
último sin depender de esa copia. **No reemplaza** a esa bitácora: suma la sección S.

---

## S.3 · La hoja del formulario de a 5 renglones (03/12/2026)

Pedido del dueño: la hoja del costado del formulario (donde se van anotando las respuestas) muestra **como mucho 5
renglones**; con más preguntas hay más hojas (6 → 5 + 1, 20 → 4 de 5), con "‹ Hoja N de M ›" abajo. Al frente va la hoja
de la pregunta actual. Con las 5 preguntas de hoy hay una sola hoja y **se ve igual que antes**. Código: `POR_HOJA` en
`web/src/viaje/Formulario.tsx` y `.fp-pila` / `.fp-hojas` en `web/src/estilos/formulario.css`. Detalle y pruebas:
`D:Landings - CopyATVCONTEXTO.md` §R.19.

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
| 01 tiempo | "En menos de 10 minutos." | Sacado (ver confirmaciones, punto 1) |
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

### Confirmaciones del dueño (02/12, después del refinamiento)
1. **Tiempo de entrega:** es cierto, pero **no se muestra**. Se sacó "Tu Roadmap, en menos de 10 minutos." del inicio, la
   pregunta "¿Cuánto tarda?" (quedan 4 preguntas) y "en menos de 10 minutos" de la descripción para buscadores
   (`web/src/app/layout.tsx`).
2. **Cifras US$10K–250K:** no son por mes. No se agrega período ni aclaración.
3. **+US$3M, +US$220.000/mes, +US$285K, +US$20M y +225 negocios:** respaldo confirmado.
4. **"¿Sirve para mi negocio?":** queda como está.
5. **"¿Qué pasa después?":** queda la respuesta prudente; el texto final lo ponen ellos (ATV).
6. **Fotos de los referentes:** se pueden usar.

### Lo que queda (limitaciones)
- El signo de pregunta de partículas de la escena 03 sigue grande; achicarlo es del motor 3D (`escena/`), no se tocó.
- El formulario sigue sin enviar (`NEXT_PUBLIC_PLAN_ENDPOINT` vacío) y sin píxel/Analytics: igual que antes.
- No se publicó nada. Publicar necesita la autorización explícita del dueño.

### S.2 · El Roadmap de ejemplo con la forma del real (02/12, después del Loom de Franco)
- **Por qué:** en el Loom, Franco muestra cómo recibe el cliente su Roadmap (un link): arriba el **embudo con los números
  que cargó**, el diagnóstico, el plan **por calendario, semana a semana, como checklist** (dura lo que tarda mover las
  palancas: 1 palanca 7 días, 2 → 14, 3 → 21; nunca más de 60) y abajo los **entregables personalizados** (las piezas del
  Classroom adaptadas), que se ven como libros. Según el audio, eso es lo que Juan quería mostrar en la landing.
- **Cambio:** el Roadmap de ejemplo de la escena 02 (y su hoja en el visor) pasó de "Próximos 90 días · 4 etapas" a
  "Tu Roadmap · 14 días · 2 palancas": embudo (90 conversaciones → 36 agendadas → 18 hechas, −18 vacías → 9 cierres,
  −9 sin cierre), diagnóstico, Semana 1 "Recuperar las 18 llamadas vacías" y Semana 2 "Cerrar a los 9 sin decisión" con
  tildes, y el estante "Tus entregables" (Agenda en el chat, Recordatorios de llamada, Rescate de no-shows, Seguimiento
  post-llamada). Sigue marcado "Ejemplo"; los números son inventados y coherentes con el Loom.
- **Archivos:** `web/src/contenido/muestras.ts` (`ROADMAP`, `docRoadmap`), `web/src/viaje/Paneles.tsx` (tarjeta),
  `web/src/estilos/escenario.css` (bloque "el Roadmap con la forma del real").
- **Pruebas:** tsc, eslint y `next build` sin errores; capturas en PC 1440×900 y celular 390×844 (en el celular el embudo
  y los libros van de a dos).
- **Pendiente:** las tapas reales de los libros (están en el Classroom, cuenta de cliente; no se usó esa cuenta). El
  formulario real tiene 20 preguntas y el de la landing 5: no se tocó, a definir con Franco.
