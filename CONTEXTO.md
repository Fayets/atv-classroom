# Juan IA · Alternativa B

**Estado vigente, 03/12/2026:** rediseño visual completo (cerebro en WebGL, cinta, entregables en capas, FAQ editorial, "Tu Roadmap" como sesión con Juan IA, panel del conocimiento, logo de Juan IA en el nav y el pie, nav "Inicio · Entregables · Preguntas frecuentes · Roadmap"), más la [segunda vuelta de pedidos del dueño](#segunda-vuelta-de-pedidos-del-dueño-0312): cifras en formato "285k USD", nav del celular solo con la flecha, hero sin "Ver los entregables", pie nuevo y nota de Entregables con la flecha sobre los documentos; y la [tercera vuelta](#tercera-vuelta-0312-sin-modal-y-sin-la-hoja-en-el-celular): todas las CTA llevan a la sección "Tu Roadmap" (no se abre ningún modal del formulario) y en el celular no está la hoja del Roadmap; y la [cuarta vuelta](#cuarta-vuelta-0312-la-cinta-con-el-efecto-de-a-la-pila-de-entregables-y-10-preguntas-de-prueba): la cinta con el efecto de la landing A sincronizado con el corrimiento, Entregables en pila en el celular y el formulario con 10 preguntas, todas marcadas como de prueba; y la [quinta vuelta](#quinta-vuelta-0312-la-hoja-del-roadmap-de-a-5-renglones-y-el-botón-del-nav-en-el-celular): la hoja del Roadmap de a 5 renglones por hoja y el botón de la flecha del nav del celular con marco. **Subido a la rama `landing-02`** de `Fayets/atv-classroom` (03/12). Export local en `http://localhost:5195`. Ver [Rediseño completo](#rediseño-completo--03122026). Lo de "glass rojo" de más abajo quedó reemplazado. El contexto y las evidencias de las entregas anteriores se conservan a continuación como historial.

## Rediseño completo · 03/12/2026

Respaldo antes de empezar: tag `respaldo/antes-rediseno-completo-2026-12-03` (= `fbc8719`; foto de todo el árbol de trabajo, incluidos los cambios sin commit de "Tu Roadmap integrado"). No se cambió de rama ni se tocó el índice. **Sin commit, push ni deploy.**

### Dirección de arte

**Una lámina de anatomía impresa, unida por un hilo rojo.** El cerebro es un grabado de puntos en tinta carbón sobre el papel hueso (no una esfera de partículas ni un wireframe); el rojo ATV es la señal que viaja: de la fuente activa al tronco del cerebro, del tronco a la región que alimenta, de "Tu negocio" al Roadmap en la cinta, y en la hoja del Roadmap, de una respuesta a la siguiente.

Principios:
- **Papel y tinta.** Hueso/marfil y carbón/noche, Helvetica Now, rótulos monoespaciados. Nada de vidrio, brillos ni degradados de relleno; la profundidad sale de la luz del cerebro, de las sombras de los documentos y del paso de papel a noche.
- **El rojo, solo para lo que importa**: la fuente activa, el Roadmap, el sello de los botones, el hilo del formulario.
- **Asimetría a propósito**: hero 5,5/6,5; entregables en cascada con el Roadmap adelante; FAQ 4/8 con el título fijo; "Tu Roadmap" 7/5; panel del conocimiento en zigzag.
- **Un solo lenguaje de movimiento**: `--t-1` 180 ms, `--t-2` 450 ms, `--t-3` 900 ms, curvas `--curva` (entrar) y `--curva-sale` (salir). Nada se mueve todo el tiempo salvo el ciclo del cerebro y la cinta. Sin secuestro del scroll. Con movimiento reducido todo queda quieto.
- **El celular se diseñó aparte** (tráfico pago): fuentes en un riel vertical, entregables en un carrusel con imán, el formulario solo (sin la hoja del Roadmap, desde la tercera vuelta), CTA del nav solo con el sello.

### Qué cambió, sección por sección

- **Nav**: subrayado rojo de la sección actual; CTA con cuerpo carbón y sello rojo con la flecha; en el celular, la CTA es solo el sello (en la segunda vuelta: sello rojo de 22 px con un área para tocar de 44 px; su nombre accesible no cambia) y el menú numerado. **Pedidos del dueño durante el trabajo:** el rótulo "Juan IA" junto al logo de ATV pasó a ser el ícono SVG de Juan IA (`/logo/juan-ia.svg`, `alt="Juan IA"`, 30 px en PC y 26 px en el celular; también a 320 px, donde antes se ocultaba), y los enlaces pasaron a "Inicio · Entregables · Preguntas frecuentes · Roadmap" (el menú del celular usa la misma lista).
- **Hero**: la promesa, la CTA y la animación de la cifra quedaron idénticas (mismo marcado y mismas reglas de la cifra, sin saltos; en la segunda vuelta la cifra pasó a "10k USD → 50k USD → 100k USD → 250k USD" y se sacó "Ver los entregables"). Fondo con luz radial sobre el papel de toda la página (`/marca/papel.webp`, ya existente; el hero no carga una textura propia porque contaba como LCP y llegaba tarde en el celular). El trazo rojo bajo "Roadmap y entregables" se dibuja una vez al cargar. En el celular acostado la promesa se mide por el alto, para que la CTA entre en la primera pantalla.
- **Cerebro** (`cerebroGL.ts`, `cerebro2D.ts`, `cicloCerebro.ts`, `geometria/`): WebGL propio, sin librerías. 9.000 puntos en PC y 4.200 en el celular (6.000 y 3.000 en equipos modestos), leídos de una forma precalculada (`public/cerebro/forma.bin`, ~57 KB comprimido) en lugar de generarse en el navegador. Sombreado de grabado (luz arriba a la izquierda, borde y profundidad), sinapsis entre vecinos de la misma región y tractos desde el tronco con pulsos. Cámara compartida por WebGL, 2D, lámina SVG y líneas. Respiración lenta de la cámara y, con mouse, un paralaje leve. Cadena de respaldo: WebGL → Canvas 2D → lámina SVG fija (`data-animacion="respaldo"`). Se pausa fuera de pantalla y con la pestaña oculta; con movimiento reducido o ahorro de datos queda quieto.
- **Las tres fuentes**: un índice bajo el cerebro con las mismas cifras y textos. Las tres líneas convergen en el tronco (no se cruzan); al activarse una fuente, la señal recorre su línea (~550 ms) y recién ahí la onda entra al cerebro y tiñe su región. Mismos tiempos (3.600 ms por fuente, 8.000 ms después de elegir una), mismo mapeo de regiones, mismos `data-cta`, sin depender del hover. Estado activo: regla roja que se dibuja, nodo rojo, cifra roja y avatar a color.
- **Cinta** (en la cuarta vuelta suma el efecto de la landing A, ver abajo): banda carbón recta. "Tu negocio" (apagado) → flecha punteada → Juan IA → flecha llena → "Roadmap" (subrayado rojo); entre secuencias, el isotipo de ATV en rojo (`public/logo/isotipo-atv.svg`, nuevo, sacado del logo existente). Misma mecánica: 4 secuencias, 36 px/s, bucle sin costura, sin desborde. Con movimiento reducido, una sola secuencia quieta y centrada.
- **Entregables**: los cuatro documentos en capas, el Roadmap adelante y más grande, los demás levemente inclinados y escalonados con sus títulos legibles; al pasar, el documento sube. En el celular, carrusel con imán (el Roadmap primero; desde la cuarta vuelta, una pila que se arma al bajar) y, como antes, sin la nota manuscrita (ahorra bajar su tipografía, ~214 KB). Menos aire entre Entregables y Preguntas, que comparten el papel. Sin "Explorar los ejemplos", sin "Ver ejemplos", sin el párrafo retirado. La marca de material ilustrativo sigue en el visor. Las portadas no se tocaron: el diseño recibe las reales cuando estén.
- **Preguntas frecuentes**: mismas cuatro preguntas y respuestas. Grilla 4/8 con el título fijo a la izquierda; preguntas grandes en renglones (no cajas), cruz que pasa a un menos rojo.
- **Tu Roadmap**: la noche. A la izquierda, la conversación: una pregunta por vez, grande, "Paso N de 5" con cinco marcas (desde la cuarta vuelta, "Paso N de 10"); opciones como renglones con un marcador que gira a rombo rojo. A la derecha, la hoja del Roadmap que se arma con las respuestas reales, unida por el hilo rojo, que avanza **solo** con respuestas válidas; al final, el sello "Recibido". En el celular, la conversación va de borde a borde (la hoja era una franja de ≤ 132 px arriba; en la tercera vuelta se sacó). Hasta la tercera vuelta, las CTA abrían un modal con el mismo componente; ahora llevan a esta sección.
- **Panel "El conocimiento detrás de Juan IA"** (se abre desde las fuentes): un dossier. Retrato de Juan (la foto real, en su proporción) junto al título; las tres cifras a lo ancho y alternadas; los referentes con su aclaración intacta; las seis capturas de llamadas como hoja de contactos (una grande y cinco chicas); el cierre sobre la noche con la CTA.
- **Pie**: el ícono SVG de Juan IA (`alt="Juan IA"`) · Hecho por el equipo de ATV · 2026, y "Términos y privacidad". Sin "Contactos" ni navegación nueva (pedido del dueño: el logo en lugar del texto "JUAN IA"). Rehecho en la segunda vuelta (abajo).

### Segunda vuelta de pedidos del dueño (03/12)

- **Cifras en formato "k USD" en todas las pantallas** (como la landing A): "+US$285.000" pasó a **"+285k USD"**, y lo mismo con todo lo que tenía ese formato:
  - la promesa del hero gira "10k USD → 50k USD → 100k USD → 250k USD" (nombre accesible "…a 10k, 50k, 100k o 250k USD");
  - las fuentes del cerebro y el panel del conocimiento dicen "+3M USD", "+285k USD" y "+20M USD" ("USD" chico al lado de la cifra);
  - el texto del panel dice "+220k USD al mes", con un espacio que no corta: "+220k" y "USD" nunca quedan en renglones distintos;
  - los rangos del formulario ("¿Cuánto facturás por mes?") son "Menos de 1k USD", "De 1k a menos de 5k USD", "De 5k a 10k USD", "Más de 10k a 50k USD" y "Más de 50k USD". El envío manda el identificador del rango, no el texto: la segmentación (A por debajo de 5k USD, B desde 5k USD) y el contrato no cambiaron. "De 1k a menos de 5k USD" conserva la frontera exacta que antes marcaba "US$4.999".
- **Cifras de las fuentes dentro del margen**: con el formato nuevo, "+285k USD" y "+20M USD" se pasaban del margen derecho en PC (hasta 33 px a 1024). Ahora las tres cifras tienen el mismo tamaño, que se ajusta al ancho de su columna (`container-type` en `.fuente`, `min(clamp(28px, 2.6vw, 42px), (100cqi − 72px) / 3.32)`). La miniatura de la llamada de clientes pasó de 76 a 56 px de ancho en PC, siempre en 16:9; en el celular no cambió. A 1440 la cifra no cambió (37 px); a 1024 baja a 23 px.
- **Nav del celular**: sin "Quiero mi Roadmap"; solo el botón con la flecha. Se ve como un sello rojo de 22 px (la mitad de los 44 px de antes) con la flecha centrada. El área que se puede tocar sigue siendo de 44 × 44 px y el nombre accesible no cambió. Aplica en todos los anchos donde aparece el menú (≤ 979 px).
- **Hero sin "Ver los entregables"**: queda solo la CTA principal.
- **Pie** (según el dibujo del dueño): logo de ATV | ícono de Juan IA · Hecho por el equipo de ATV · 2026, y "Términos y privacidad" a la derecha, en una sola fila en PC. En el celular, la marca y "Términos y privacidad" van arriba, y debajo de un filete la firma "Hecho por el equipo de ATV · 2026" (sin el "·" del comienzo). Probado a 1920, 1440, 768, 390 y 320: nada encimado, pegado al borde ni partido en dos renglones.
- **La nota manuscrita de Entregables** ("Tu Roadmap y entregables se adaptan a tu negocio.") estaba junto al título y su flecha terminaba en el aire, a 170–275 px de los documentos. Ahora la nota está escrita "sobre la mesa", en el hueco que dejan arriba los tres entregables (el Roadmap es más alto), y su flecha baja hasta la hoja "Oferta". La altura del hueco se calcula con el ancho de la mesa (`container-type` en `.biblioteca`; 16,2cqi = diferencia de alto entre las hojas). Así la punta termina 12–14 px arriba de la hoja en cualquier ancho, de 700 a 1920 px. En el celular sigue oculta, como antes.
- Pruebas nuevas en `tests/ajustes.spec.ts`:
  - las tres cifras con formato "k/M USD", el mismo tamaño y dentro de su columna, en 8 anchos;
  - la punta de la flecha de la nota a 4–30 px arriba de una hoja, sin tapar el título ni el Roadmap, en 5 tamaños.

  Además, `tests/landing.spec.ts` usa los textos nuevos de los rangos.

### Tercera vuelta (03/12): sin modal y sin la hoja en el celular

- **Todas las CTA llevan a la sección "Tu Roadmap"**: "Quiero mi Roadmap" del nav, "Quiero mi Roadmap y entregables" del hero y de Entregables, y las CTA del panel del conocimiento y del visor. En esta landing **no se abre un modal del formulario**.
  - La CTA es un enlace común a `#tu-roadmap` (`piezas.tsx`), así que funciona también sin JavaScript. Baja con el scroll suave de la página, o sin movimiento si se pidió menos movimiento.
  - La sección queda justo debajo del nav (`scroll-margin-top: -16px`), sin la franja de papel de la sección anterior. Vale también para el enlace "Roadmap" del nav.
  - Dentro del panel del conocimiento o del visor, la CTA cierra el panel, baja a la sección y deja el foco en su título (`#final-titulo`, `tabIndex -1`), así el teclado y el lector de pantalla siguen desde ahí. No vuelve a la fuente que abrió el panel (`Experiencia.tsx`).
  - El clic sigue registrando `cta_clic` con su ubicación. `form_inicio` ahora siempre llega con `ubicacion: "pagina"`.
  - El panel del conocimiento y el visor de entregables **siguen abriéndose como paneles**: no son el formulario y el pedido no los nombraba. Si también tienen que dejar de ser paneles, es otro cambio.
  - `Formulario.tsx` conserva su modo `"capa"` y el CSS del modal sin uso, documentados en el código, por si se quiere volver.
- **Sin la hoja del Roadmap en el celular**: la franja de arriba del formulario ("Juan IA · 0 de 5 respuestas", los cinco puntos y el renglón actual) no se muestra en anchos de hasta 699 px. La pregunta va primero y sola; el avance lo dicen "Paso N de 5" y sus cinco marcas. En PC y tablet la hoja sigue a la derecha. Se borraron las reglas de la franja y el `<li class="fp-hilo">`, que solo servía para ella.
- **Pruebas adaptadas**:
  - Las CTA comprueban que son enlaces a `#tu-roadmap`, que no se abre ningún diálogo, que la primera pregunta queda a la vista y que la sección queda pegada al nav.
  - Las CTA de los paneles cierran el panel, ponen el foco en el título y liberan el scroll.
  - "Volver a apretar una CTA" lleva al formulario en el paso donde quedó.
  - "Un solo envío": apretar otra CTA mientras sale no abre nada ni repite el envío.
  - En el celular, la hoja está oculta y la pregunta va a todo el ancho.
  - El confinamiento del foco y el Escape se prueban ahora con el panel del conocimiento.
  - Se sacó la revisión de Axe "formulario" en modal: el formulario de la página entra en la de "landing".
  - Nueva prueba del nav del celular (flecha de 22 px centrada, 44 px para tocar, sin texto, enlace a `#tu-roadmap`) y del hero sin "Ver los entregables".

### Cuarta vuelta (03/12): la cinta con el efecto de A, la pila de Entregables y 10 preguntas de prueba

- **La cinta "Tu negocio → Juan IA → Roadmap" con el efecto de la landing A** (`CintaProceso.tsx`, `landing.css`): "Tu negocio" se enciende en blanco, una luz recorre la flecha punteada, se enciende "Juan IA" (con su ícono), otra luz recorre la flecha llena y "Roadmap" brilla en rojo (`#ff6a55`, como en A).
  - En A va por tiempo (un ciclo de 4,2 s). Acá el avance sale de **la posición** de cada secuencia en la banda: queda sincronizado con el corrimiento (si la cinta se pausa, el efecto se queda donde está).
  - Lo hace **solo la secuencia que cruza el medio**: su centro recorre una ventana de un ancho de secuencia, centrada en la cinta. En PC es el conjunto del medio y los de los costados quedan como estaban; en el celular, donde una secuencia ocupa casi toda la pantalla, el efecto se da mientras la cruza. Nunca brillan dos a la vez; entre una y la siguiente hay un instante de reposo.
  - Con la velocidad de siempre (36 px/s), una secuencia tarda ~14 s en cruzar en 1440 px y ~11 s en el celular: el efecto es lento y acompaña el paso. Si se quiere más vivo, hay que subir la velocidad de la cinta (`VELOCIDAD`), no el efecto.
  - Un solo `requestAnimationFrame` lee las posiciones y escribe variables CSS por secuencia (solo si cambiaron), solo con la cinta a la vista y la pestaña visible. Sin JS o con movimiento reducido no hay brillo.
- **Entregables en el celular: la pila de la landing A** (`PilaEntregables.tsx`, nuevo; `landing.css`). En lugar del carrusel, los cuatro documentos se apilan al bajar: cada uno se queda pegado debajo del nav, 14 px más abajo que el anterior; el que llega lo tapa y los de atrás se achican y se oscurecen de a poco. Es la misma cuenta del ScrollStack de A (`itemStackDistance` 14, `itemScale` 0,04, `baseScale` 0,84); el oscurecido baja de 0,28 a 0,2 porque acá el fondo es papel claro.
  - Diferencias con A, a propósito: A arma la pila dentro de una escena fija; acá la página scrollea normal (sticky de CSS, sin secuestrar el scroll). La pila se pega debajo del nav y no centrada (centrada dejaba un hueco vacío arriba), y los escalones se mantienen cuando la pila terminada se va con la página.
  - En la pila, cada documento va apaisado (el nombre a la izquierda, el dibujo a la derecha) con su rótulo adentro, como las portadas de A. Tocar cualquiera sigue abriendo el visor.
  - Solo hasta 699 px y sin movimiento reducido; si no, queda el carrusel. PC y tablet, sin cambios.
- **Tu Roadmap con 10 preguntas** (`embudo.ts`, `Formulario.tsx`, `formularioEstado.ts`, `formulario.css`): las 4 del negocio, **5 nuevas de prueba** y el contacto. "Paso N de 10", diez marcas que se reparten el ancho (entran a 320 px) y la hoja con 10 renglones.
  - Las nuevas: "¿Cómo te llegan los clientes?", "¿Cuántos son en tu equipo?", "¿Cuánto cuesta lo que vendés?", "¿Cuántas horas por semana tenés?" (con opciones) y "¿Qué querés resolver primero?" (texto). Viven en `EMBUDO.pruebas`; se validan como las otras, se guardan en la sesión (el contacto no) y van en el envío dentro de `preguntasPrueba` (contrato actualizado en `embudo.ts`).
  - **Aviso visible** debajo de "Armemos tu Roadmap": "Preguntas de prueba. Las definitivas las escribe el equipo de ATV." Es pedido expreso del dueño ("todas las preguntas son de prueba, las preguntas las ponen ellos") y la **única excepción** a "nada de carteles de prueba en pantalla". Se saca cuando ATV defina sus preguntas.
  - La segmentación (umbral 5k USD) no cambió. Con 10 renglones la hoja mide ~780 px en PC: entra entera en 1440×900 debajo del nav; en pantallas más bajas se termina de ver al bajar. En el celular sigue sin la hoja.
  - Las preguntas se acortaron para que en PC entren en un renglón; si alguna se parte, se reparte en dos renglones parejos (`text-wrap: balance`).
- **Pruebas**: el recorrido completa los 10 pasos; "Paso 3 de 10", "9 de 10 respuestas", 10 renglones, el aviso y `preguntasPrueba` en el envío, y la validación de una pregunta de prueba. Nuevas: la cinta (1440 y 390 px) recorre una secuencia entera con la animación en pausa y comprueba que brilla una sola, la del medio, y en orden; la pila (390×844) queda escalonada cada 14 px debajo del nav, con los de atrás más chicos y oscuros, sin desborde, y el de adelante abre el visor; con movimiento reducido no hay brillo ni pila.

### Quinta vuelta (03/12): la hoja del Roadmap de a 5 renglones y el botón del nav en el celular

- **La hoja del Roadmap va de a 5 renglones** (pedido del dueño: "solo entran 5 por hoja"; con 6 preguntas serían 5 + 1, con 20, cuatro hojas de 5). Con las 10 preguntas actuales son **2 hojas** (`Formulario.tsx`, `formulario.css`):
  - Al frente va la hoja de la pregunta actual: pasos 1–5 → "Hoja 1 de 2", pasos 6–10 → "Hoja 2 de 2"; al terminar, la última, con el sello.
  - Abajo de la hoja, "‹ Hoja 1 de 2 ›": las flechas dejan mirar la otra hoja sin cambiar de pregunta (se apagan en los extremos). Al responder o al cambiar de pregunta vuelve al frente la hoja de esa pregunta, así siempre se ve cómo se anota la respuesta. "Cambiar" en un renglón lleva a esa pregunta y a su hoja.
  - Detrás asoma la hoja siguiente (un papel apenas girado), solo cuando hay más de una. Las dos hojas miden lo mismo (los renglones tienen un alto mínimo), así no salta nada al pasar de hoja.
  - Todo sale de `POR_HOJA = 5` y de la lista de renglones: si cambia la cantidad de preguntas, las hojas se recalculan solas. En el celular la hoja sigue oculta.
  - Prueba nueva: `tests/hojas.spec.ts`. Capturas en `auditoria/hojas-de-a-5/` (1440, 1280, 1024 y 390).
  - Lo mismo se hizo en la landing A (`ATV-LANDING`, en su modal): con sus 5 preguntas queda una sola hoja y se ve igual que antes; se probó forzando hojas de a 2.
- **Botón de la flecha del nav en el celular** (captura del dueño): el sello rojo de 22 px flotaba suelto al lado de la hamburguesa, que sí tiene marco. Ahora tiene el mismo marco de 44 × 44 px y las mismas esquinas que la hamburguesa, con el sello rojo de 22 px centrado adentro y 8 px entre los dos (antes 4). Sin cambios de tamaño ni de nombre accesible. Probado a 390, 320 y 768 (`landing.css`).

### Decisiones a revisar con el dueño

- **Se sacó el "glass rojo"** de la fuente activa: el brief pide evitar vidrio y brillos. Lo reemplaza la regla roja, el nodo, la cifra roja y el avatar a color.
- **Sin carteles de "modo de prueba" en pantalla** (regla del dueño; única excepción, pedida por él en la cuarta vuelta: el aviso "Preguntas de prueba" del formulario): se quitaron la nota del formulario y el texto "Tus respuestas no se enviaron". Sin endpoint, el formulario llega a la confirmación pero **no envía nada**: avisa en la consola y registra `form_envio_prueba`, nunca `form_envio_ok`. No publicar así.
- **Orden de secciones conservado** (Preguntas antes de Tu Roadmap). El brief nombraba la continuidad "Roadmap → FAQ", pero también pedía no cambiar el orden: se respetó el orden.

### Lo que se conservó

Copy aprobado, promesa y animación de cifras, orden y estructura de secciones, paleta e identidad, las tres fuentes con sus cifras exactas, entregables y visor, experiencia del Roadmap con el quiz integrado (`formularioEstado.ts`; desde la tercera vuelta, sin modal), FAQ, embudo, calificación (umbral 5k USD; en la segunda vuelta cambiaron solo los textos de los rangos, no la lógica), validación, envío, eventos, UTM, consentimiento y el pie sin "Contactos". No se volvió a Leverage ni Classroom. No se agregaron promesas, productos ni secciones.

### Archivos

- **Nuevos**: `web/src/estilos/landing.css` (reemplaza a `juan.css` y `ajustes.css`), `web/src/components/juan/cerebroGL.ts`, `cerebro2D.ts`, `geometria/camara.ts`, `geometria/datosCerebro.ts`, `web/public/cerebro/forma.bin`, `web/public/logo/isotipo-atv.svg`, `web/scripts/capturar-rediseno.mjs`, `medir-vitals.mjs`, `vistazo.mjs`.
- **Reescritos**: `Cerebro.tsx`, `cicloCerebro.ts`, `Secciones.tsx`, `formulario.css`, la parte del panel del conocimiento en `dialogos.css`, `scripts/generar-cerebro.mjs`, `public/img/cerebro-papel.svg` (regenerado).
- **Tocados**: `Cabecera.tsx`, `CintaProceso.tsx`, `Formulario.tsx` (solo marcado y clases: hilo, nodos, marcas; la lógica, la validación y el envío no cambiaron), `Conocimiento.tsx` (solo estructura), `app/layout.tsx`, `tests/ajustes.spec.ts`, `tests/landing.spec.ts`, `playwright.config.ts` (Edge headless con `--mute-audio`; evidencias en `auditoria/rediseno-completo/pruebas/`), `LEEME.md`.
- **Borrados**: `web/src/estilos/juan.css`, `web/src/estilos/ajustes.css`.
- **Recursos reutilizados** (ninguno generado ni reemplazado): `juan-trabajando` (y sus variantes), `juan-avatar.webp`, `referentes/*.webp`, `v/llamada-*.webp`, `clientes-llamada.webp`, `portadas/*`, `logo/*.svg` (incluido `juan-ia.svg`, ya presente), `marca/papel.webp`, las fuentes tipográficas.

### Pruebas y verificación

- `npm run typecheck`, `npm run lint`, `prettier --check` y `npm run build` (export de `/` y `/terminos/`): aprobados.
- `npm test` (Playwright, ahora en **Edge headless con `--mute-audio`** y WebGL por software): **50 de 50 aprobadas** en la corrida final ([salida](auditoria/rediseno-completo/pruebas-salida.txt), [resultado](auditoria/rediseno-completo/pruebas/resultado.json)). Pruebas adaptadas al rediseño, sin bajar exigencias: el rojo del cerebro se mide sobre lo que se ve en pantalla (sirve con WebGL o 2D) y 1,5 s después de cambiar de fuente (lo que tarda la señal en recorrer la línea y la onda en llenar la región); el modo sin envío ahora exige que **no** haya cartel en pantalla, 0 envíos y un solo `atv_form_envio_prueba`; el pie y el nav comprueban el logo SVG con `alt="Juan IA"`. En corridas intermedias fallaron, y se corrigieron en la página: la miniatura de clientes a 320 px (perdía el 16:9) y el contraste del "Paso N de 5" (Axe). Dos fallas sueltas de una corrida en la que en paralelo se sacaban capturas pasaron solas (4 de 4) y en la corrida limpia.
- `npm run integridad`: `ATV-LANDING 01` sin diferencias. `ATV-LANDING` muestra 9 diferencias contra su manifiesto viejo, que son su commit `1849c61` (02:54, anterior a este trabajo); su carpeta está limpia salvo `captura-llamadas` (sin subir a propósito). Nada de esta tarea escribió en las otras landings.
- Capturas (Edge headless, sin audio) de página completa, primera pantalla y cada sección en **14 tamaños**: 320×568, 360×740, 375×667, 390×844, 390×664, 430×932, 768×1024, 1024×768, 1024×1366, 844×390, 1280×720, 1366×768, 1440×900 y 1920×1080, más movimiento reducido en 390×844 y 1440×900: `auditoria/rediseno-completo/capturas/despues/` y `despues-reducido/`. Las de antes, en `capturas/antes/`. Detalle (panel del conocimiento, hoja del Roadmap con dos respuestas, nav en 7 anchos y menú del celular): `capturas/despues-detalle/`. En ningún tamaño hay desborde horizontal de la página, imágenes rotas ni errores de consola; en el celular, lo único más ancho que la pantalla es el carrusel de entregables, que se desliza a propósito. Ningún rótulo pegado al borde (se corrigió el de la lámina a 320 px).
- Revisión de director creativo sobre las capturas: se ajustaron el aire entre secciones, la promesa en celular acostado, el rótulo de la lámina a 320 px, la miniatura de clientes, el espaciado del pie y la hoja de contactos del panel en el celular.

### Velocidad (laboratorio, antes y después)

`node scripts/medir-vitals.mjs`, export servido en 5195, mediana de 3 vueltas. Celular: 390×844 con CPU ×4 y red de 1,6 Mbps / 100 ms. Datos en `auditoria/rediseno-completo/vitals-antes.json` y `vitals-despues.json`.

| | FCP | LCP | CLS | TBT | INP aprox. | Transferido |
|---|---|---|---|---|---|---|
| PC antes | 208 ms | 208 ms | 0 | 4 ms | 32 ms | 623 KB |
| PC después | 176 ms | 176 ms | 0 | 0 ms | 40 ms | 690 KB |
| Celular antes | 1.748 ms | 1.748 ms | 0 | 1.006 ms | 104 ms | 369 KB |
| Celular después | 1.528 ms | 1.528 ms | 0 | 746 ms | 104 ms | 437 KB |

En el celular, el cálculo del cerebro ya no se hace en el navegador (forma precalculada) y baja el bloqueo del hilo principal (TBT −26 %) y la primera pintura (−13 %); a cambio se baja `forma.bin` (~57 KB comprimido). En PC las diferencias están dentro del ruido. El LCP sigue siendo la lámina SVG del cerebro, que aparece antes de que arranque el WebGL (texto y CTA se ven desde el primer cuadro). Son mediciones de laboratorio en esta PC: no reemplazan datos de usuarios reales.

### Lo que no se pudo probar

- **Ningún dispositivo físico**: ni celulares ni tablets reales, ni Safari (iPhone/Mac) ni Firefox. Todo se vio en Edge headless (Chromium). El WebGL de las pruebas es por software (SwiftShader): la fluidez real en un celular de gama media/baja hay que mirarla en uno de verdad.
- Lectores de pantalla reales: solo Axe automático y revisión de nombres accesibles.
- El envío real: sin `NEXT_PUBLIC_PLAN_ENDPOINT` no se envía nada (el 5198 de las pruebas es un servicio simulado).
- Las mediciones de velocidad son de laboratorio (máquina local, CPU y red simuladas), no de usuarios reales.

### Recursos reales que faltan

- **Los entregables reales** (Roadmap, Script de setting, Oferta, Perfil optimizado): las portadas y el visor siguen mostrando material ilustrativo, marcado como tal. El diseño en capas los recibe sin cambios de maquetación.
- Una foto de Juan en mejor resolución para el panel (la actual llega a 940 px de ancho; alcanza, pero en pantallas 2× queda justa).
- Capturas de llamadas en más resolución (las de 480 px se ven bien en la hoja de contactos, apenas blandas en la grande).
- El servicio de formulario conectado, píxeles y analítica aprobados.

Trabajo realizado el 3 de diciembre de 2026. **Estado: alternativa B implementada, exportada y verificada localmente. No publicada.** La dirección visual se tomó de `ATV-LANDING 01`, según la aclaración de Bruno; el resultado vive en `ATV-LANDING 0`. **Al cierre se detectaron dos cambios concurrentes en A, documentados en `auditoria/CAMBIOS-CONCURRENTES-A.md`; ninguna escritura de esta tarea se dirigió a A.**

## Ubicaciones y autorización

- Fuente comercial A: `C:\Users\Bruno\Desktop\ATV-LANDING`. Solo lectura. Tiene modificaciones del dueño sin commit: se preservan.
- Referencia visual: `C:\Users\Bruno\Desktop\ATV-LANDING 01`, aclarada por Bruno en esta conversación porque la carpeta `ATV-LANDING 0` estaba vacía. Solo lectura.
- Destino de TODOS los cambios: `C:\Users\Bruno\Desktop\ATV-LANDING 0`.
- No se autoriza publicación, campañas, envíos a servicios reales ni modificación de los dos orígenes.

## Respaldo

Repositorio independiente creado en el destino, sin copiar el historial de los orígenes.
Tags: `respaldo/destino-vacio-2026-12-03` y `respaldo/diseno-referencia-2026-12-03`.
El segundo conserva el código y los recursos del diseño de referencia, sin dependencias instaladas, cachés, builds ni credenciales.
Los manifiestos SHA-256 de `auditoria/` permiten comprobar la integridad de ambos orígenes.

## Fuente de verdad vigente

Se usa el código de trabajo actual de A, por encima de documentos anteriores y commits. Su `COPY-JUAN-IA.md` está explícitamente obsoleto.

- Promesa exacta: «Te voy a dar un Roadmap y entregables para escalar tu negocio a»; US$10K → US$50K → US$100K → US$250K. Sin período de facturación agregado.
- El plazo de entrega fue retirado por confirmación del dueño: no se reincorpora.
- Fuentes: +US$3M con la marca personal (+US$220.000 al mes en el panel), +US$285K invertidos en formación y +US$20M generados para clientes en +225 negocios.
- Se conserva la atribución de las formaciones de So Wei Goh, Jeremy Haynes, Nik Setting y Jeremy Miner y la aclaración de que no participan ni respaldan el producto.
- Cuatro FAQ actuales, todas cerradas al cargar. «¿Qué pasa después?» mantiene la respuesta prudente del código.
- Cierre: «Tu Roadmap. Tus entregables.» / «Personalizados para escalar tu negocio.»
- CTA principal: «Quiero mi Roadmap y entregables»; variante breve: «Quiero mi Roadmap».

## Diferencia detectada entre el brief y A

La versión ACTUAL de A cambió su galería por cuatro portadas (Roadmap, Script de setting, Oferta, Perfil optimizado), con pila al desplazar en móvil. Su visor anterior ya no está accesible en `Dialogos.tsx`. `contenido/muestras.ts` conserva seis ejemplos ilustrativos, usados también por el motor visual. B conserva las portadas actuales y pone a disposición esos materiales mediante un visor, porque el brief pide expresamente selección, expansión y navegación. Cada documento y el pie de la biblioteca los identifican como ilustrativos; no son resultados de clientes.

## Dirección visual

La referencia usa scroll vertical, papel hueso, carbón, rojo ATV, Helvetica Now Display, numerales Hoosegow, notas Biro y rótulos monoespaciados. Se mantiene su composición editorial, encabezado tradicional, capítulos y cierre oscuro. A utiliza cuatro escenas inmersivas sobre fondo oscuro y Three.js; esa arquitectura no se copia.

## Conversión e integraciones

Se migraron las cinco preguntas de A, los rangos y segmentos A/B (umbral US$5.000), WhatsApp obligatorio solo en el segmento B, consentimiento, validación, avance/retroceso, persistencia de respuestas comerciales, hoja dinámica, estados y contrato del POST.
`NEXT_PUBLIC_PLAN_ENDPOINT` está sin configurar; no se copiaron `.env`. El modo de prueba es visible antes de confirmar y en el resultado: no afirma recepción real. No se conectó el antiguo endpoint de otro producto.
No hay IDs de píxeles, Analytics o GTM aprobados. Se preservan eventos anónimos y UTM.

## Verificación realizada

Se auditó A y la referencia en código y en Chrome, y se conservaron capturas de ambos antes de implementar. Después se recorrieron las secciones y diálogos de B. El navegador integrado falló antes de ejecutar código (metadatos `sandboxPolicy` ausentes); se completó la verificación con Chrome instalado y Playwright local.

- `npm test`: **23 de 23 pruebas aprobadas**. Incluye CTA, fuentes, seis documentos, FAQ, validación de los cinco pasos, teclado, segmentos A/B, WhatsApp condicional, consentimiento, POST, UTM, HTTP 500, error de red, reintento y bloqueo de doble envío.
- La recuperación de respuestas se corrigió para que el montaje doble de desarrollo no sobreescriba lo guardado. El contacto sigue sin almacenarse en la sesión.
- Cierre por Escape y por fondo, foco confinado y regreso al botón de apertura: comprobados.
- Sin JavaScript: oferta, cerebro estático, entregables, navegación y FAQ disponibles; aviso de que el formulario requiere JavaScript.
- Movimiento reducido: cifra inicial fija y efectos detenidos.
- Giro numérico normal: ciclo visible US$10K → US$50K → US$100K → US$250K observado sobre el export, sin adelantar ni modificar la animación. Registro en `auditoria/animacion-cifras.json`.
- Axe: landing, conocimiento, visor y formulario sin infracciones automáticas WCAG A/AA detectadas. No equivale a una certificación ni a pruebas con usuarios de lectores de pantalla.
- Matriz final de **14 tamaños**: 320×568, 360×740, 375×667, 390×844, 430×932, 480×800, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080, 2560×1080, 844×390 y 1280×600. Sin desbordes horizontales de página, imágenes rotas ni errores de consola registrados.
- `npm run build`: export estático de `/` y `/terminos/` generado correctamente, con chequeo TypeScript incluido. `npm run typecheck` y `npm run lint`: aprobados.
- Integridad SHA-256 inicial e intermedia: A **314 archivos, 0 diferencias**; referencia **319 archivos, 0 diferencias**. En el último control, A presenta dos cambios concurrentes de las 01:05 de Argentina en `Paneles.tsx` y `escenario.css`, relativos a la ubicación/animación de la píldora del proceso. Se revisaron: no alteran el copy ni la calificación comercial migrados. La referencia mantiene cero diferencias. Se conserva el manifiesto inicial sin reemplazarlo; `npm run integridad` informa código 1 por esa diferencia externa a las escrituras de esta tarea. Ver `auditoria/CAMBIOS-CONCURRENTES-A.md`.
- Se excluyen del control dependencias, cachés, Git, builds y configuración local/secreta. No se ejecutó un build ni se instaló nada en los orígenes; sus servidores ya existentes se usaron para leer y capturar.
- Los envíos de QA se interceptaron en el navegador hacia una URL local, sin leads reales. El export sin endpoint también se recorre como demostración explícita.

Evidencias: `auditoria/pruebas/resultado.json`, `auditoria/capturas/registro-responsive.json`, `auditoria/verificacion-integridad.json` y `auditoria/rendimiento-produccion.json`.

## Pendientes heredados

Endpoint y destinos comerciales; materiales reales autorizados para reemplazar las muestras; confirmar el formulario productivo de 20 preguntas frente al de 5 de la landing; decisión comercial exacta para US$5.000; datos societarios y revisión del texto legal; texto final de seguimiento de ATV. No impiden presentar una alternativa local con limitaciones explícitas.

## Arquitectura final

La app está en `web/`. Conserva Next.js 16.2.11, React/React DOM 19.2.4 y export estático. No requiere archivos externos al destino.

| Archivo o carpeta | Responsabilidad |
|---|---|
| `src/app/page.tsx` | Orden de las cuatro secciones y pie. HTML comercial servido desde el inicio. |
| `src/app/layout.tsx` | Metadatos exclusivos de Juan IA, idioma `es-AR`, estilos y precarga de las dos Helvetica. |
| `src/components/juan/Secciones.tsx` | Hero, biblioteca con las cuatro portadas, FAQ nativo, cierre y footer. |
| `src/components/juan/Cabecera.tsx` | Navegación tradicional, estado de sección y menú móvil. |
| `src/components/juan/Cerebro.tsx` | Proyección Canvas de la geometría de A, tres fuentes interactivas y respaldo SVG. |
| `src/components/juan/geometria/` | `cerebro.ts` y `ruido.ts`, extraídos de A y contenidos íntegramente en B. |
| `src/components/juan/Experiencia.tsx` | Acciones compartidas, carga diferida, diálogos nativos, bloqueo de fondo y recuperación de foco. |
| `src/components/juan/Conocimiento.tsx` | Drawer: las tres categorías, cifras, fotografía de Juan, referentes y seis capturas actuales de llamadas del cerebro de A. |
| `src/components/juan/Visor.tsx` | Seis categorías, documento, Roadmap con embudo/semanas/libros, anterior/siguiente, flechas de teclado y CTA. |
| `src/components/juan/Formulario.tsx` | Flujo de cinco pasos de A; misma validación, calificación y contrato. Estética adaptada y modo de prueba explícito. |
| `src/components/juan/medir.ts` | Eventos anónimos y atribución de sesión. |
| `src/contenido/juan.ts` | Copy, FAQ, referentes y portadas. Primer lugar para cambiar texto comercial autorizado. |
| `src/contenido/muestras.ts` | Seis muestras originales de A. Reemplazar aquí cuando lleguen materiales reales. |
| `src/contenido/embudo.ts` | Rangos, segmentos, configuración del endpoint y mensajes de confirmación. |
| `src/components/ui/Foto.tsx` | Componente de la referencia con `picture` AVIF/WebP; variantes necesarias en `contenido/imagenes.ts`. |
| `src/estilos/base.css` | Tokens, fuentes, papel, tipografía y botón del diseño de referencia. |
| `src/estilos/juan.css` | Composición de cada sección y breakpoints. |
| `src/estilos/dialogos.css` y `formulario.css` | Drawer, visor y formulario, adaptados por tamaño de pantalla. |
| `src/app/terminos/page.tsx` | Texto legal vigente de A, presentado con la identidad clara de B. |

Se retiraron los componentes de las aplicaciones anteriores, demostraciones de dashboards, lanzamiento, reservas, lista de espera y navegación obsoleta. También se retiraron GSAP y Lenis: las revelaciones conservan las curvas de referencia con CSS e IntersectionObserver y el scroll es nativo.

## Recursos y rendimiento

Recursos compartidos copiados dentro de B: marca ATV, icono de Juan IA, las cuatro fuentes locales y textura de papel. De A se migraron su avatar vigente, los cuatro retratos de referentes, cuatro ilustraciones de portadas, seis miniaturas de llamadas y los textos y algoritmos necesarios. La fotografía de Juan y sus variantes coinciden con la referencia y se usan en el drawer.

El avatar se optimizó a 96×96 WebP: 151.837 → 2.554 bytes. Los documentos y formularios cargan módulos separados al abrirse; el cerebro carga su geometría después del contenido principal. No se incluye Three.js ni su atlas de capturas de otros productos. Las seis capturas de llamadas se conservan en el panel, sin presentarlas como testimonios nuevos.

El cerebro detiene el bucle fuera de pantalla y con la pestaña oculta. En móvil, ahorro de datos o movimiento reducido se dibuja una vista estática. El SVG de respaldo se genera con `npm run cerebro` usando el mismo algoritmo local, sin herramientas de generación de imágenes.

Recursos anteriores sin uso: `auditoria/recursos-referencia/`, fuera de `public` y del export. El video de 15,18 MB y las capturas de otras aplicaciones no se sirven en B. Se conservan por recuperabilidad junto al tag inicial.

El export final contiene aproximadamente 2,17 MB en 85 archivos. Todos los módulos JavaScript suman 682.904 bytes sin comprimir / 207.555 gzip; no se descargan todos al inicio. CSS: 48.039 bytes / 10.859 gzip. JavaScript observado en la carga inicial: 146.942 bytes gzip. Mediciones exactas y condiciones en `auditoria/rendimiento-produccion.json`.

En la comprobación final del export, móvil con CPU ×4, 1,6 Mbps y latencia 100 ms: FCP 1.444 ms, LCP 1.716 ms, CLS 0. Escritorio local: FCP/LCP 1.732 ms, CLS 0. Son mediciones sintéticas de esta computadora, no datos de campo ni una comparación de conversión con A.

Sobre el export final también se recorrieron los cinco pasos y su confirmación de prueba en escritorio y móvil: cero solicitudes POST. Se abrió el visor, se navegó entre documentos y se fue y volvió de términos y privacidad. No se registraron errores de consola ni recursos fallidos. Hay capturas del paso de contacto con el prefijo `b-produccion-contacto-`.

## Atribución y envío: contrato y decisiones

Se conserva el POST JSON de A:

```text
origen: landing-juan-ia
version: 1
negocio, facturacion: { rango, segmento }, objetivo, freno
nombre, email, whatsapp, consentimiento
utm: { source, medium, campaign, content, term }
pagina, enviadoEn
```

2xx confirma recepción; otros estados o fallo de red muestran error y conservan respuestas. Un `planUrl` HTTPS opcional muestra el botón para ver el Roadmap. Hay AbortController con límite de 15 segundos; el escenario de timeout completo no se midió por separado. Se comprobaron los errores HTTP y de red.

Los eventos siguen usando el prefijo `atv_`, `window.dataLayer` si ya existe y el evento DOM `atv:medicion`. Se agregó `alternativa: "b"` para distinguir diseños. No se envía información de contacto ni lo escrito sobre el negocio a esa medición.

**Diferencia deliberada:** sin endpoint se emite `atv_form_envio_prueba`, no `atv_form_envio_ok`. La pantalla y el sello dicen prueba y no recepción real. Con un servicio configurado se mantiene `atv_form_envio_ok` con `prueba:false`. Documentado también en la comparativa: no contar simulaciones como conversiones al conectar medición.

## Uso, pruebas y despliegue

`LEEME.md` contiene los comandos. Desarrollo y vista del export usan 5195, sin interferir con A (5191) o la referencia (5193). `npm start` sirve `out/` con el servidor local de `scripts/servir.mjs`, compresión gzip y validación de rutas; no depende de un servidor Next ni descarga otro paquete. No abre una ventana externa.

`npm test` crea un servidor aislado en 5197 con `.next-pruebas` y un endpoint local 5198 interceptado por Playwright. El servidor 5195 sin endpoint debe estar disponible para dos de los casos. El test usa Chrome instalado; para otra computadora instalar Chrome o adaptar el canal de Playwright. Los servidores de pruebas se cierran al terminar.

Herramientas de QA: Playwright, Axe, Prettier y Sharp son dependencias de desarrollo. No se cargan en el navegador del visitante. `npm run integridad` vuelve a comparar los orígenes con los manifiestos iniciales, sin modificarlos.

Para producción: configurar `NEXT_PUBLIC_PLAN_ENDPOINT` **antes del build**, validar CORS y el contrato con el backend aprobado, confirmar los textos de entrega, completar los pendientes legales/comerciales y definir los IDs de medición reales. Esa variable expone una URL pública: no incluir secretos. Las rutas de recursos actuales parten de `/`; si se aloja bajo una subcarpeta, configurar y verificar el base path antes de compilar.

Se entrega `web/out/` como artefacto generado, excluido de Git y reproducible. No publicar `auditoria/`, dependencias, fuentes de código o archivos locales como si fueran el sitio. No se desplegó, no se crearon campañas y no se conectaron sistemas productivos.

## Límites de la verificación

Pruebas en Chrome de Windows, con tamaños y eventos táctiles emulados. No se probaron teléfonos físicos, Safari, Firefox ni lectores de pantalla reales. Las revisiones automáticas y las capturas no sustituyen esas comprobaciones. No hay materiales reales nuevos ni endpoint productivo con el que validar entrega efectiva de un Roadmap. Esas limitaciones no se marcaron como resueltas.

La [comparativa](COMPARATIVA-LANDINGS.md) enlaza las capturas antes/después y detalla lo que distingue ambos diseños sin atribuir mejores conversiones a ninguno.

## Ajustes visuales y miniatura de clientes · 03/12/2026

Esta actualización continúa la alternativa B; mantiene oferta, formulario, muestras y arquitectura. Todas las escrituras se hicieron en `ATV-LANDING 0`. El checkpoint anterior es el tag `respaldo/antes-ajustes-visuales-2026-12-03`, sobre `fc679a4`. Se leyeron ambos proyectos y se conservaron capturas previas en `auditoria/ajustes-visuales/capturas/`.

Punto de entrega de esta actualización: tag Git `entrega/ajustes-visuales-2026-12-03`.

### Seis correcciones implementadas

1. **Cinta infinita.** Se reutilizó la estructura real `.cinta > .marquesina > .pista` de `01/web/src/components/secciones/Hero.tsx` y sus reglas de `hero.css` / `base.css`: fondo carbón, inclinación −1,4°, escala horizontal 1,08, espaciado, texto y separadores rojos. Dos pistas idénticas repiten «Tu negocio · Juan IA · Roadmap» con movimiento lineal. La duración se calcula por longitud a 50 px/s; cada pista cubre el ancho disponible y la segunda ocupa el lugar de la primera sin hueco. No hay controles ni pausa al pasar el puntero. Se pausa fuera de pantalla o con pestaña oculta. Movimiento reducido muestra una única secuencia estática y legible.
2. **Biblioteca simplificada.** Se retiraron el párrafo «Ejemplos ilustrativos. Los tuyos se arman con tu negocio.», «Explorar los ejemplos» y «Ver ejemplo» de las cuatro portadas. Quedan título, índice y etiqueta discreta «Ejemplo». La portada completa continúa abriendo el visor con un botón accesible por teclado. Se reequilibraron los pies y se conserva la CTA principal. `contenido/muestras.ts` y las cuatro ilustraciones no cambiaron.
3. **Footer de 01.** Se tomó el footer de `01/web/src/components/secciones/Pie.tsx`, con las medidas de `.pie` en `cierre.css`: logo, columnas, tipografía, espaciado y distribución móvil. La línea central dice «JUAN IA · Hecho por el equipo de ATV · 2026», con énfasis en JUAN IA. Contacto lleva al cierre de conversión; «Términos y privacidad» conserva `/terminos/`. No se migraron enlaces de productos anteriores.
4. **Cierre Tu Roadmap.** Se recompuso solamente `#tu-roadmap`: mensaje y CTA a la izquierda, una presentación de hojas superpuestas a la derecha. El extracto usa directamente el Roadmap existente: horizonte, dos semanas, focos, días y casillas; no inventa etapas ni resultados. La etiqueta «Ejemplo» y el pie «Ejemplo ilustrativo» explicitan su carácter de muestra. Toda la pieza abre el visor. En móvil el orden es título, bajada, documento y CTA; se omiten las microcasillas y se adapta el ancho del papel para mantener legibles los focos. El mensaje comercial permanece igual.
5. **Cerebro automático.** Se conservan geometría, proyección, órbitas, cruces, movimiento, profundidad, colores y radios del efecto original. El ciclo activa marca personal → formación → clientes, con el mapeo original de regiones `[0, 2, 1]`. Lista y dibujo comparten un controlador. Funciona también en móvil sin hover.
6. **Hero sin eyebrow.** Se eliminó completa la fila de identificación, incluido su rótulo duplicado y adorno. Se ajustó el espacio superior de la composición; la marca oficial del encabezado continúa presente.

### Miniatura solicitada para «03 — Resultados con clientes»

Se reemplazó únicamente el icono circular de la tercera fuente, junto a +US$20M, por la imagen que indicó Bruno:

`C:\Users\Bruno\Desktop\ATV-LANDING\web\public\captura-llamadas\2026-11-16 Meet (Juan) - min 30.jpg`

El original se leyó sin modificarlo. Se generó `web/public/img/clientes-llamada.webp`, de **240×135 px / 6.996 bytes**, conservando íntegramente el encuadre 1280×720 de origen, sin recorte. Se muestra como rectángulo 16:9 con radio de 6 px y `object-fit: contain`: ancho de 76 px en escritorio/tablet, 72 px en móvil y 64 px en pantallas de hasta 400 px. Se adaptó exclusivamente la grilla y el texto de esta tercera fila cuando hace falta. La reunión permanece reconocible y sin deformación.

Los retratos, estructura de contenido y recursos de las otras dos fuentes permanecen iguales. El texto de la tercera, las acciones del drawer y la selección automática/manual conservan su comportamiento. Las capturas enfocadas en [320 px](auditoria/ajustes-visuales/capturas/clientes-320.png), [390 px](auditoria/ajustes-visuales/capturas/clientes-390.png), [tablet](auditoria/ajustes-visuales/capturas/clientes-768.png) y [escritorio](auditoria/ajustes-visuales/capturas/clientes-1440.png) muestran el resultado real.

### Control del cerebro y rendimiento

`cicloCerebro.ts` es la única fuente de estado y tiempo. Un `requestAnimationFrame` acumula tiempo visible y dibuja a un máximo aproximado de 20 fps. Cada fuente dura **3.600 ms**; el mismo cambio de índice publica el estado de la lista y la región objetivo de las partículas. Se interpola el color y radio originales durante **450 ms**. No hay intervalos independientes para lista y cerebro.

El foco de teclado o pointerdown permite seleccionar una fuente; el ciclo continúa con la siguiente tras **8.000 ms de tiempo visible**. El click/tap mantiene la apertura del panel. Hover no modifica el controlador, evitando dos fuentes activas en conflicto.

`IntersectionObserver` pausa cuando el dibujo sale de pantalla; `visibilitychange` detiene el trabajo con la pestaña oculta. Se conserva el tiempo acumulado sin saltar fuentes al volver. El desmontaje cancela RAF/carga pendiente y desconecta observadores y listeners. Con movimiento reducido o ahorro de datos queda una vista estática seleccionable. El respaldo SVG sigue disponible si no carga la geometría o no hay Canvas.

Para reducir trabajo se recorren las partículas una sola vez por cuadro y se agrupan en nueve trazados según región y profundidad. Se mantienen 6.500 puntos en escritorio y 3.300 en móvil. No se añadieron dependencias de producción.

Esta sección reemplaza la decisión de la entrega inicial que dejaba el cerebro estático en móvil: ahora el móvil reproduce el ciclo completo salvo preferencia de movimiento reducido o ahorro de datos.

### Archivos de la actualización

| Archivo | Cambio |
|---|---|
| `web/src/components/juan/Secciones.tsx` | Hero, biblioteca, cierre y footer solicitados. |
| `web/src/components/juan/CintaProceso.tsx` | Adaptación de las dos pistas de 01, velocidad y pausas. |
| `web/src/components/juan/RoadmapVisual.tsx` | Extracto visual del material ya existente y apertura del visor. |
| `web/src/components/juan/Cerebro.tsx` | Conexión del índice al controlador y miniatura de la tercera fuente. |
| `web/src/components/juan/cicloCerebro.ts` | Ciclo único, dibujo, selección manual, pausa y limpieza. |
| `web/public/img/clientes-llamada.webp` | Versión local optimizada de la imagen indicada por Bruno. |
| `web/src/estilos/ajustes.css` | Composición responsive de los elementos solicitados. |
| `web/src/estilos/juan.css` | Retiro del fondo de hover para evitar conflicto con la selección automática. |
| `web/src/app/layout.tsx` | Importación de los estilos puntuales. |
| `web/tests/ajustes.spec.ts` | Doce comprobaciones de las correcciones y la miniatura. |
| `web/playwright.config.ts` | Evidencias de esta etapa en una carpeta propia. |
| `web/scripts/capturar-ajustes-antes.mjs`, `revisar-ajustes.mjs` | Capturas y matriz visual. |
| `web/scripts/auditar-origenes.mjs`, `medir-produccion.mjs` | Opción `--etapa` para conservar los registros históricos. |
| `web/package.json` | Comandos `qa:ajustes` e `integridad:ajustes`. |

Se verificó con Git que no hay diferencias respecto al checkpoint en los materiales de muestra, contrato comercial, formulario, ilustraciones de portadas, avatar de Juan ni retratos de referentes.

### Verificación de esta versión

- **35/35 pruebas aprobadas**, sin omitidas ni inestables: las 23 anteriores y 12 nuevas. [Resultado](auditoria/ajustes-visuales/pruebas/resultado.json).
- Se observaron las tres regiones reales del Canvas y su coincidencia con la fila activa, retorno al principio, independencia del hover, selección por teclado y reanudación. El caso táctil reproduce el ciclo en móvil sin intervención. Capturas `cerebro-1440-fuente-1/2/3.png` y `cerebro-390-fuente-1/2/3.png`.
- Pausa fuera de pantalla y reanudación comprobadas con el contador de cuadros. El evento de pestaña oculta se probó emulando `document.hidden` y `visibilitychange`; no es una prueba de cambio de pestaña del sistema operativo. Movimiento reducido conserva cerebro estático y cinta legible.
- La prueba de la cinta comprueba igualdad de pistas, cobertura, velocidad de 50 px/s y coincidencia geométrica del fin/inicio con diferencia menor de 0,5 px.
- Miniatura verificada en 1440, 768, 390 y 320 px: carga correcta, relación 16:9, imagen completa, texto y otras dos fuentes conservados. También se comprobó que su centro está visible y sin otra capa por delante. [Registro](auditoria/ajustes-visuales/miniatura-clientes.json).
- **13 tamaños del export**: 320×568, 360×740, 375×667, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080, 844×390, 1280×600 y 2560×1080. Sin desborde horizontal de página, errores de consola, recursos fallidos ni imágenes rotas. [Registro responsive](auditoria/ajustes-visuales/capturas/registro-responsive.json).
- Capturas de los componentes modificados en escritorio y móvil revisadas, además de 320 px y tablet. Se corrigió el ancho de los numerales del documento para impedir superposición con el texto. En viewports bajos, las capturas completas de elementos más altos pueden incluir el encabezado sticky o zonas fuera del viewport; las capturas de la tarjeta individual corroboran su visualización real.
- `npm run build`, `npm run typecheck`, `npm run lint` y `npm run format:check`: aprobados. Export de `/` y `/terminos/` actualizado; `npm start` sirve esta versión en 5195.
- Formulario del export recorrido hasta confirmación de prueba en escritorio y móvil, sin solicitudes POST. Visor, navegación entre documentos, cierre, términos y vuelta al inicio comprobados sobre el export. Las pruebas con endpoint siguen interceptadas localmente; no se enviaron leads.
- Integridad de referencia: **319 archivos, cero diferencias**. En A se detectaron **cinco diferencias concurrentes** contra la línea de base de esta etapa (314 → 315 archivos). Se mantienen ambos manifiestos iniciales y los de esta etapa sin reemplazarlos. `npm run integridad:ajustes` informa código 1 por esas diferencias externas; ninguna escritura de este trabajo se dirigió a A. [Registro detallado](auditoria/ajustes-visuales/CAMBIOS-CONCURRENTES-A.md).

**Medición del export actualizado:** 86 archivos / 2.195.762 bytes; JavaScript total 685.017 bytes / 208.359 gzip; CSS 58.084 bytes / 12.656 gzip. JavaScript inicial observado: 147.746 bytes comprimidos, aumento de 804 bytes frente a la medición inicial. Escritorio local: FCP/LCP 1.368 ms, CLS 0. Móvil con CPU ×4, 1,6 Mbps y 100 ms: FCP 1.420 ms, LCP 1.696 ms, CLS 0. Es una ejecución de laboratorio por perfil, sin datos de campo; no demuestra diferencias de conversión. [Medición y condiciones](auditoria/ajustes-visuales/rendimiento-produccion.json).

### Evidencias y límites vigentes

Las capturas anteriores y posteriores están separadas en `auditoria/ajustes-visuales/capturas/`. Los prefijos `b-antes-` y `referencia-antes-` conservan la situación inicial; `despues-` registra los componentes actuales; `clientes-` muestra la tarjeta solicitada. Se preservaron los resultados de la entrega inicial en `auditoria/`.

Las comprobaciones se hicieron en Chrome de Windows, con tamaños y tacto emulados. Continúan pendientes la revisión en dispositivos físicos, Safari/Firefox y lectores de pantalla reales. El navegador integrado siguió sin estar disponible por el error de metadatos `sandboxPolicy`; se usó Chrome local con Playwright.

No se desplegó. No se configuraron endpoint, píxeles ni integraciones productivas. Los materiales siguen siendo ilustrativos y los pendientes comerciales/legales anteriores siguen abiertos. La nueva miniatura autorizada no altera el contenido del panel ni agrega resultados o testimonios.

## Cinta, glass rojo y referentes · 03/12/2026

Ajustes solicitados después de revisar las tres capturas de la entrega anterior. Se trabajó exclusivamente en `ATV-LANDING 0`. Checkpoint previo: `respaldo/antes-cinta-glass-referentes-2026-12-03`, sobre `b98385c`. Punto de entrega: `entrega/cinta-glass-referentes-2026-12-03`.

### Cambios

- **Tres secuencias en movimiento constante.** Según la última aclaración de Bruno, cada vuelta contiene tres repeticiones de «Tu negocio → Juan IA → Roadmap». La banda conserva el fondo carbón, inclinación, tipografía y flechas rojas. Cada grupo se centra dentro de una celda de al menos 480 px, con una distancia entre grupos muy superior a la separación interna entre sus pasos. Se usa una segunda pista idéntica para cerrar el bucle sin saltos; esa copia técnica no agrega otras tres secuencias simultáneas en pantalla. La velocidad es lineal, de 42 px/s en coordenadas CSS, con duración calculada según el ancho. No hay controles ni pausa al pasar el puntero. Se conserva la pausa fuera de pantalla y con pestaña oculta. En móvil los grupos se desplazan con texto legible y espacio entre ellos; no se comprimen tres grupos dentro del ancho del teléfono. Con movimiento reducido queda una sola secuencia fija, completa y centrada, sin inclinación.
- **Glass rojo.** El fondo blanco de la fila activa se reemplazó por vidrio rojo translúcido, con degradado, desenfoque de 10 px, saturación, borde fino y un reflejo superior. La capa decorativa interpola su opacidad en 450 ms, deja el texto y las fotos nítidos y no intercepta clicks. Se mantiene el mismo estado activo y el mismo controlador del cerebro, sus tiempos, partículas, selección manual y pausa.
- **Referentes centrados y enlazados.** Cada foto queda centrada sobre su nombre. Un enlace común contiene ambos elementos, con foco de teclado visible y apertura en otra pestaña mediante `noopener noreferrer`. Se corrigió el cruce de los retratos de Jeremy Haynes y Jeremy Miner indicado por Bruno, conservando los archivos de imagen originales. El índice pequeño del hero usa la misma asociación compartida. Se mantienen los nombres y la aclaración de atribución; no se presenta a los referentes como participantes ni avalistas del producto. Hasta 360 px, la grilla usa dos columnas para que los nombres sigan siendo legibles.

| Referente | Foto local asociada | Destino indicado por Bruno |
|---|---|---|
| So Wei Goh | `sg.webp` | `https://www.instagram.com/sooweigoh/?hl=es` |
| Jeremy Haynes | `jm.webp` | `https://www.instagram.com/jeremy` |
| Nik Setting | `ns.webp` | `https://www.instagram.com/niksetting/?hl=es` |
| Jeremy Miner | `jh.webp` | `https://www.instagram.com/jeremyleeminer/?hl=es` |

Los identificadores de archivo heredados `jh` / `jm` estaban cruzados según la corrección del usuario; se corrigió la asociación de datos, sin renombrar ni alterar los retratos.

### Archivos y comprobación

Archivos del producto: `web/src/components/juan/CintaProceso.tsx`, `Conocimiento.tsx`, `web/src/contenido/juan.ts`, `web/src/estilos/ajustes.css` y `dialogos.css`. No se cambió el motor de partículas, la miniatura de clientes, el formulario, los documentos ni las demás secciones.

Se adaptaron las comprobaciones existentes de cinta y movimiento reducido al nuevo comportamiento, y se incorporaron las asociaciones de fotos y enlaces a la prueba existente del panel. `web/playwright.config.ts` conserva las evidencias de esta etapa en `auditoria/cinta-glass-referentes/pruebas/`, sin sobrescribir las de entregas anteriores.

`web/scripts/capturar-cinta-referentes.mjs` captura las tres modificaciones y registra centros de imagen/nombre, carga, destinos y errores en 320×568, 390×844, 768×1024, 1440×900 y 1920×1080. Se ejecuta con `node scripts/capturar-cinta-referentes.mjs` desde `web/`, usando el export de 5195. Acepta `--url` para revisar una instancia de desarrollo.

Las capturas y su registro están en `auditoria/cinta-glass-referentes/capturas/`. La apertura de los ocho destinos (foto y nombre de cada uno de los cuatro perfiles) se verifica interceptando la navegación hacia Instagram en el navegador de QA. Los enlaces son exactamente los suministrados por Bruno; no se depende de una sesión ni se inicia sesión en Instagram para probarlos.

**Resultados de esta entrega:**

- Cinco tamaños del export revisados: **320×568, 390×844, 768×1024, 1440×900 y 1920×1080**. Sin errores de consola ni desbordes de página o panel. Las fotos cargan y sus centros coinciden con los de sus nombres con una diferencia máxima inferior a 0,01 px. Ocho aperturas de enlace comprobadas. [Registro y capturas](auditoria/cinta-glass-referentes/capturas/registro.json).
- Suite de **35 casos** ejecutada: 34 aprobados en la ejecución completa, incluidos ciclo del cerebro en escritorio/móvil, enlaces, formulario, teclado y cuatro análisis automáticos de accesibilidad sin infracciones detectadas. La comprobación nueva de velocidad de la cinta tomó inicialmente una muestra antes del tramo activo por el adelanto inicial de la animación (`animation-delay: -2s`). Se corrigió la medición para comparar dos instantes activos separados por un segundo; se repitió únicamente ese caso y quedó aprobado. Se conservan [la ejecución completa](auditoria/cinta-glass-referentes/pruebas/resultado-suite.json) y [la comprobación corregida de la cinta](auditoria/cinta-glass-referentes/pruebas/resultado.json). No quedan casos pendientes de aprobación.
- La prueba final de la cinta verifica tres secuencias por vuelta, pistas iguales, **42 px/s**, distancia entre grupos mayor de 100 px y diferencia geométrica menor de 0,5 px al cerrar el bucle. Movimiento reducido mantiene una sola secuencia estática y legible.
- `npm run build`, `npm run typecheck`, `npm run lint` y `npm run format:check`: aprobados. El export actualizado se sirve en **5195**. Se cerró la instancia temporal de desarrollo de 5196.
- Verificación con Git contra el checkpoint: motor del cerebro, formulario, muestras e imágenes originales sin cambios. Los únicos cambios de asociación de retratos están en los datos compartidos de referentes.

El navegador integrado sigue fallando con los metadatos `sandboxPolicy`, por lo que la revisión se realizó con Chrome local y Playwright. Se mantienen los límites de dispositivos y navegadores ya documentados. No se desplegó ni se modificaron los proyectos A y 01 desde esta tarea.

## Entregables sin etiquetas debajo de las tarjetas · 03/12/2026

Por indicación de Bruno, se retiró «Ejemplo» del pie de las cuatro portadas de `#entregables`. Quedan el índice y el título, con el espacio ajustado automáticamente al eliminar la etiqueta. Se conservaron las portadas, sus botones accesibles, el visor y la CTA.

Archivos: `web/src/components/juan/Secciones.tsx`, `web/src/estilos/ajustes.css` y la comprobación existente de biblioteca en `web/tests/ajustes.spec.ts`. Se eliminaron los estilos sin uso de `.libro-ejemplo`. El contenido del visor sigue identificando los materiales ilustrativos.

Verificación: build estático y TypeScript aprobados; prueba específica de biblioteca aprobada, incluida la ausencia de «ejemplo(s)», las cuatro tarjetas, apertura por teclado del visor y acceso al formulario. Export local de 5195 actualizado. Se conservaron los informes anteriores y solo se modificó B.

## Tu Roadmap con el formulario integrado, cinta, pie y promesa · 03/12/2026

Pedido de Bruno («JUAN IA — Roadmap Conversion Section & Targeted Visual Refinements»). Se trabajó solo en `ATV-LANDING 0`, rama **`landing-02`** (creada desde `master`, `cc2338e`). Checkpoint previo: tag **`respaldo/antes-roadmap-integrado-2026-12-03`** (sobre `cc2338e`). Sin commit ni push todavía: se espera el OK de Bruno, y cuando lo dé se sube **solo** `landing-02`. No se desplegó nada.

### Qué cambió

1. **«Tu Roadmap» ahora ES el formulario.** Se retiraron la carpeta/hoja del Roadmap de ejemplo (`RoadmapVisual`), su trazo decorativo, la leyenda que abría el visor y el botón «Quiero mi Roadmap y entregables» de la sección. En su lugar, debajo del título de siempre («Tu Roadmap. / Tus entregables.» + «Personalizados para escalar tu negocio.»), queda el mismo formulario del modal ya abierto y usable, apoyado como una hoja clara sobre la noche: en PC, preguntas a la izquierda y la hoja viva («El Roadmap de tu negocio», que se escribe con cada respuesta) a la derecha; en el celular, la hoja va de borde a borde, con la franja compacta de la vista previa arriba (estado + renglón actual, máx. 132 px) y la pregunta, los campos y los botones a todo el ancho. Sin botón de cerrar, sin fondo, sin posición flotante ni scroll propio. No se agregó texto nuevo.
2. **Pie sin «Contacto».** Queda el logo (vuelve al inicio), la firma «JUAN IA · Hecho por el equipo de ATV · 2026» y «Términos y privacidad». En PC, tres columnas equilibradas con la firma centrada; en el celular, logo y enlace en una fila y la firma debajo, separada por una línea.
3. **Cinta del proceso rehecha.** Banda recta (sin inclinación) de carbón, de borde a borde, con filete fino arriba y abajo. «Tu negocio» apagado → flecha fina roja → logo de Juan IA + «Juan IA» → flecha → «Roadmap» en blanco; un punto discreto separa una secuencia de la siguiente y los extremos se funden con la banda (máscara de degradado). Cuatro secuencias por pista, cada una de al menos ¼ del ancho: la pista siempre cubre la cinta, en cualquier pantalla. Dos pistas idénticas que avanzan su propio ancho: bucle sin saltos ni huecos. Velocidad lineal de **36 px/s** (antes 42), calculada con el ancho real. Pausa fuera de pantalla y con la pestaña oculta. Con movimiento reducido: una sola secuencia quieta y centrada. Mismo mensaje y mismo nombre accesible («Tu negocio → Juan IA → Roadmap»).
4. **Promesa del hero en un solo tamaño.** «Te voy a dar un / **Roadmap y entregables** / para escalar tu negocio / a **US$10K…**», todo al mismo tamaño, cifra incluida (también «US$»). El énfasis va por peso (500) y color (carbón para la oferta con su trazo rojo, rojo para la cifra; el resto en carbón suave). El tamaño sale del ancho de la columna (`container-type` + `cqi`), así ningún renglón se parte ni se sale, de 320 px a 2560 px (25 px en 320, 31 px en 390, 58 px en 1440, 71 px en 2560; tope 86 px). La cifra sigue girando y su ventana mide lo mismo que el valor más ancho: el renglón no se mueve. Se mantuvieron los valores y el formato que ya tenía B (US$10K/50K/100K/250K); no se tocó la promesa comercial.

### Arquitectura del formulario compartido

- `web/src/components/juan/formularioEstado.ts` (nuevo): el estado único del formulario (respuestas, paso, errores, envío y resultado) en una tienda de módulo leída con `useSyncExternalStore`. Lo comparten el formulario de la página y el del modal: lo que se responde en uno aparece en el otro, en los dos sentidos, y el resultado final también. Restaura la sesión una sola vez por página (solo negocio, facturación, objetivo y freno; nunca nombre, email ni WhatsApp), escucha el abandono una sola vez y tiene el **candado de envío** para toda la página (`tomarEnvio`/`liberarEnvio`): mientras sale un envío, ninguno de los dos puede mandar otro.
- `Formulario.tsx`: una sola implementación con `lugar="pagina" | "capa"`. Mismas preguntas, pasos, validaciones, segmentación A/B (umbral US$5.000), WhatsApp obligatorio solo para B, consentimiento, hoja dinámica, contrato del POST, tiempo de espera de 15 s, estados de error, de prueba y de confirmación. Diferencias por lugar: en la página no hay botón de cerrar, no se mueve el foco al cargar y, al cambiar de paso, si la pregunta quedó fuera de la vista se acerca sola (suave, o instantáneo con movimiento reducido); en el modal todo sigue como antes. Los ids del de la página llevan prefijo `pg-` para que no choquen cuando el modal está abierto encima.
- Medición: `form_inicio` se registra una sola vez por visita y ahora indica dónde empezó (`ubicacion: "pagina" | "capa"`). `form_envio_ok`/`form_envio_prueba` siguen siendo de una sola vez. Nunca se mandan datos personales.
- Las demás CTA («Quiero mi Roadmap» de la barra, del hero, de entregables, de los paneles y del visor) siguen abriendo el modal, que abre en el paso donde quedó la página.
- Sin JavaScript: `layout.tsx` marca la página con la clase `js` antes de pintar (script en línea); sin ella, el formulario de la sección se oculta (no podría enviar) y queda el aviso de siempre.

### Archivos

Nuevos: `web/src/components/juan/formularioEstado.ts`. Borrado: `web/src/components/juan/RoadmapVisual.tsx`. Tocados: `Formulario.tsx`, `Secciones.tsx` (hero, Tu Roadmap y pie), `CintaProceso.tsx`, `medir.ts` (comentario de eventos), `web/src/app/layout.tsx`, `web/src/estilos/juan.css` (promesa), `web/src/estilos/ajustes.css` (cinta, pie y Tu Roadmap; se quitaron los estilos de `roadmap-cierre`/`roadmap-objeto` que ya no se usan), `web/tests/ajustes.spec.ts`, `web/tests/landing.spec.ts` y `web/playwright.config.ts` (evidencias de esta etapa en `auditoria/roadmap-integrado/pruebas/`).

### Verificación

- `npm run build`, `npm run typecheck`, `npm run lint` y `npm run format:check`: aprobados. Export de **5195** rehecho con estos cambios; **5196** (en vivo, para el celular) vuelto a levantar.
- Suite de Playwright (Chrome headless): **50 de 50 aprobadas** ([salida](auditoria/roadmap-integrado/pruebas-salida.txt), [resultado](auditoria/roadmap-integrado/pruebas/resultado.json)). En la primera pasada fallaron 10, todas por la prueba o el entorno y no por la página: dos mediciones nuevas mal planteadas (el ancho del renglón contaba el texto oculto para lectores de pantalla; el título se comparaba con la cifra animada, que está oculta para lectores) y 5195 caído/con el export viejo. Se corrigieron y se repitió todo.
- Casos nuevos: promesa de un solo tamaño sin cortes ni saltos al cambiar la cifra (2560, 1440, 1024, 768, 390 y 320 px); pie sin «Contacto», equilibrado y sin desbordes (1440, 390, 320); Tu Roadmap sin carpeta ni botón al modal, con el formulario visible y la hoja a la derecha; formulario completo desde la página sin abrir el modal (contrato del POST, UTM, un solo `form_inicio` con `ubicacion: "pagina"`, un solo `form_envio_ok`); avance compartido página ↔ modal en los dos sentidos y sin ids repetidos; **un solo envío** aunque se intente de nuevo desde el modal mientras sale el de la página; sin JavaScript la sección no muestra el formulario; celular 390×844, 390×664 y 320×568 (vista previa ≤132 px arriba, campos a todo el ancho, texto de 16 px para que el iPhone no haga zoom, botones de 44 px o más, la pregunta nueva queda a la vista, sin desborde); cinta con cuatro secuencias, 36 px/s, separaciones iguales también en la costura del bucle, pista que cubre todo el ancho y sin inclinación.
- Se adaptaron las pruebas existentes: las del modal ahora trabajan dentro del diálogo (la página tiene otro formulario igual), «las tres CTA principales» (la de Tu Roadmap ya no existe) y el título se compara por su nombre accesible.
- Capturas headless (Edge con `--mute-audio`) en 320×568, 390×844, 390×664, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080 y 2560×1080: `auditoria/roadmap-integrado/capturas/` (hero, cinta, Tu Roadmap, formulario, pie; cinta con movimiento reducido; paso 2 en PC). Algunas de formulario en 320/390×844/768/1920/2560 son anteriores al ajuste de altura mínima (el panel de PC pasó de 720 a 620 px de alto mínimo); el resto del contenido es el vigente.

### Pendiente y límites

- No se probó en un celular ni un iPhone reales (teclado en pantalla, Safari), ni en Firefox/Safari de escritorio ni con lector de pantalla real.
- Sigue sin servicio de formulario conectado (`NEXT_PUBLIC_PLAN_ENDPOINT` vacío): se ve como si funcionara pero no envía. No publicar sin conectarlo.
- Sin commit ni push: cuando Bruno lo pida, solo a `landing-02` (el repo de `ATV-LANDING 0` todavía no tiene remoto: hay que agregar `https://github.com/Fayets/atv-classroom` y subir únicamente esa rama).
