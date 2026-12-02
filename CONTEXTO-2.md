# CONTEXTO.md — Traspaso del proyecto ATV (Classroom + Leverage)

> Documento de traspaso consolidado. Escrito el **2026-11-27** para seguir el trabajo desde otra cuenta de Claude
> sin perder contexto. Reemplaza como punto de entrada a los dos CONTEXTO anteriores, que **siguen en su lugar**
> (`ATV-CLASSROOM/.claude/CONTEXTO.md` y `ATV-LEVERAGE/CONTEXTO.md`) y están copiados literalmente en
> `CONTEXTO.backup.md` (esta misma carpeta). Si algo de acá choca con esos archivos, manda el código; si algo no se
> pudo verificar, está marcado con **⚠ sin verificar**.
>
> Este documento no contiene contraseñas, tokens ni claves: solo nombres de variables de entorno.

---

## T. Tanda 01/12 — Juan IA (logo oficial e indicador) y Máquina de trabajo del Roadmap · LEER PRIMERO

Pedido: integrar el logo oficial de Juan IA, un indicador de "Juan pensando" que muestre lo que de verdad hace, y una
"máquina" 3D dentro del Roadmap que represente la actividad real de la app. Estado de cada parte abajo
(✅ hecho y probado · 🟡 hecho sin probar del todo · ⬜ pendiente).

**Referencia AgenticFactory3D:** el pedido decía que venía su código adjunto, pero **no llegó** (solo el prompt y 3
capturas). La máquina es **propia**, escrita de cero con Three.js r181 (MIT, copiado de `ATV-LANDING/web/node_modules/three`
a `ui/vendor/three/` con su `LICENSE`), siguiendo las ideas descritas (estaciones, cintas, engranajes, paquetes, selección,
cámaras, vista interna, por áreas, seguir una tarea, pausa). No hay código de terceros que atribuir salvo Three.js.

### T.1 Logo oficial de Juan IA ✅
- Archivo: `ui/juan-ia.svg` = copia exacta de `ATV-LANDING/web/public/logo/juan-ia.svg` (el del escritorio
  `Juan IA - icono app.svg` es la misma figura con margen y sombra de ícono de app; se usó el de la landing porque llena
  su cuadrado y se ve nítido chico). Se usa como `<img>` (no se toca su geometría ni chocan sus ids).
- `juanLogo()` y `JUAN_MARCA` en `ui/app/02-chats-juan-roadmap.js`: reemplazan la "J" en la cabecera del inicio de Juan
  y en cada respuesta. Estilos al final de `ui/ds-juan.css` (`.jx-logo`). El ícono de Juan IA en la barra lateral no se
  cambió (es de navegación, como los demás).

### T.2 Indicador "Juan pensando" ✅
- `juanProcesando(chat, pasos, enviando)` en `02-chats-juan-roadmap.js`, estilos `.jx-proc*` en `ds-juan.css`.
  El logo con un aro rojo que gira (`@property --jx-giro`), una luz que lo cruza y un leve respiro; al lado, la etapa.
- **Las etapas son las que informa el servicio**, no una secuencia fija: antes de que el servidor confirme →
  "Recibiendo tu consulta…"; sin pasos → "Preparando la respuesta…"; con pasos (`state.juanPasos[chat]`) → el último,
  con su ícono por tipo (`leer` documento, `buscar` medidor, `editar` lápiz, `herramienta`, `comando`). Con 2 o más pasos,
  puntitos que despliegan la lista. Sin streaming (el servicio devuelve la respuesta entera). Sin razonamiento inventado.
- Error: si el envío falla, "No se pudo completar la respuesta" + **Reintentar** (vuelve a mandar el mismo texto).
  Frenar: el mock corta los pasos que faltaban y deja "Respuesta detenida.".
- `enviarAJuan` ahora muestra tu mensaje al toque (`juanEnviando`) mientras el servidor lo recibe.
- El aro no se reinicia al repintar: en `11-pintar.js` sus animaciones se atan al reloj de la página.
- `prefers-reduced-motion`: aro quieto, sin luz ni respiro.
- **Mock** (`mock/equipo.mjs`, `juanPost` / `juanFrenar`; se sacó el viejo de `server.mjs` y `general.mjs`): pregunta
  simple → sin pasos, responde a 1,4 s; pregunta del negocio → pasos de a uno (leer SOP, revisar números) y, si pide un
  plan, "Armando la propuesta de plan" y deja **un pedido `origen: 'juan'` para aprobar en la Bandeja**; al aprobarlo, el
  Asistente lo reparte con el área (cadena completa visible en la máquina). Al reiniciar el server no quedan charlas trabadas.
- Probado (Edge headless silenciado): 1440×900 claro (pregunta de negocio con plan: etapa "Revisando los números de tu
  negocio…", respuesta y plan pendiente) y 390×844 oscuro (pregunta simple: solo "Preparando la respuesta…"). Sin errores
  de consola ni scroll del documento.
- ⚠ El server real: hay que confirmar que `state.juanPasos[chat]` llega de a uno mientras piensa (la interfaz ya lo lee así).

### T.3 Máquina de trabajo (Roadmap) 🟡 hecha y probada en el mock (falta la app real)
- **Entrada**: botón "Máquina" (ícono propio de dos engranajes; giran solo si alguien trabaja o Juan piensa) en la
  cabecera de **Tus proyectos**, al lado de "Nuevo proyecto", y arriba de cada proyecto, al lado de "‹ Tus proyectos".
  `maquinaBoton()`. En el celular queda solo el ícono (44 px). Migas: Roadmap › Máquina de trabajo.
- **Es otra vista del Roadmap** (`rmMaquina` en `02-m-maquina.js`; `roadmapHtml` la devuelve si está prendida). "‹ Roadmap"
  vuelve con el proyecto y el hito que tenías elegidos. Tocar Roadmap en la barra la cierra.
- **Archivos nuevos**: `ui/app/02-m-maquina.js` (traduce el estado a estaciones y paquetes, la cáscara HTML, el detalle,
  la lista y los clics), `ui/maquina/escena.js` (la escena Three.js, módulo ES que se importa recién al abrirla),
  `ui/ds-maquina.css`, `ui/vendor/three/` (`three.module.min.js`, `three.core.min.js`, `addons/controls/OrbitControls.js`,
  `LICENSE`) y un `importmap` en `ui/index.html` (`"three"` → `/ui/vendor/three/three.module.min.js`). Ninguno pesa en las
  otras pantallas: Three.js (~740 KB) baja solo al abrir la máquina.
- **De dónde salen los datos** (`maquinaModelo()`): nada inventado, todo de `state`.
  | Estación | Qué la activa | Paquetes |
  |---|---|---|
  | Juan IA (núcleo con anillos y su logo arriba) | una charla con `esperando` | una por consulta en curso |
  | Asistente (distribuidor con brazo que apunta al área) | el Asistente `busy`; el brazo apunta a la última orden que dio | si él trabaja |
  | Un área por departamento real (prensa y engranajes) | algún agente `busy` | uno por agente `busy` (trabaja) o `queued` (en fila); `cambios` vuelve acá "con cambios" |
  | Tu OK (barrera roja) | `pending()` + `proposed()` | uno por pedido o métrica esperando: **quedan detenidos** hasta que decidas en la app |
  | Entregas (bandeja) | — | lo aprobado hoy (incluye lo que aprobó el piloto); rechazado/descartado queda gris en Tu OK |
  | Roadmap (torre de anillos, uno por hito) | — | anillos llenos = hitos aprobados del primer proyecto en marcha; la barra = % de tareas hechas |
- **Movimiento** = cambio real de estado entre un `/state` y el siguiente (el mismo id cambia de estación): un pedido que
  aprobás viaja por la cinta del control a Entregas y la barrera se levanta; un plan de Juan aparece viajando de Juan al
  control; un agente al que el Asistente le acaba de dar una orden (<5 min) llega desde el Asistente. Al abrir no se
  repite nada viejo: se muestra el estado actual. Sin trabajo, la máquina queda quieta y la cabecera lo dice.
- **Controles**: vista General / Interna (sin las carcasas de vidrio) / Por áreas (estaciones separadas, sin cintas);
  cámara General / De costado / Desde arriba; "Seguir una tarea" (elige un paquete real y la cámara lo sigue); Pausar (solo
  el dibujo: **no frena al equipo**); "Ver como lista" (la misma máquina en HTML: teclado, lector de pantalla y respaldo si
  no hay WebGL o se pierde el contexto). Arrastrar gira, rueda/pellizco acerca.
- **Detalle** (clic o toque en una estación o paquete): lo que hay ahí con las acciones de siempre de la app — Revisar y
  decidir (`data-ver-pedido`), Abrir conversación (`data-agent`), Ver entregable (`data-file`), Ver en Juan IA, abrir un
  proyecto del Roadmap, Ir a la Bandeja. No hay botones que solo muestren un cartel.
- **Rendimiento**: un solo bucle, se frena con la pestaña oculta o la máquina fuera de pantalla; al cerrar se liberan
  geometrías, materiales, texturas, controles y el contexto WebGL (probado: abrir y cerrar 4 veces deja 1 canvas). Las
  pantallas de las estaciones se redibujan solo cuando cambia lo que muestran. Sombras solo en PC. (La nitidez se rehízo
  en T.4: antialias siempre y densidad real de pantalla.) En vertical la máquina se gira para leerse de arriba abajo.
  `prefers-reduced-motion`: sin giros ni viajes (los paquetes aparecen en su lugar) y cámara sin animar.
- **Repintados**: la cáscara HTML no depende del estado (así `renderBody` no la rehace); lo que cambia se escribe en sus
  partes desde `maquinaActualizar()`, llamada al final de `loadState`. Si igual se repinta (cambio de tema), el canvas se
  re-monta en el lienzo nuevo (`escena.montar`) y los observadores lo siguen (había un bug de pantalla vacía: arreglado).
- **Probado** (Edge headless silenciado, mock): 1440×900 claro y oscuro, 1280×720 oscuro con vista Interna, 390×844 y
  320×568 celular (sin desborde horizontal ni scroll del documento), detalle de "Tu OK" y de "Ventas", aprobar un pedido →
  el paquete pasa a Entregas, volver al Roadmap con el contexto, abrir/cerrar repetido. Sin errores de consola.
- **No probado**: la app real de Electron (importmap y `import()` deberían andar: Chromium ≥ 89), 1024×768 y 2560×1440 en 3D
  (la lista sí a 1024), gestos táctiles reales (pellizco), "Por áreas" a fondo, recargar en medio de un trabajo y volver a abrir.
- ⚠ **AgenticFactory3D**: no llegó el código; la máquina es propia. Si aparece, no hace falta reemplazarla.
- Pendiente posible: limitar más la cantidad de cintas que se cruzan cuando haya muchas áreas.

### T.5 Tablero al 80 % y Juan IA v3 🟡 a medio probar (01/12, cortado por límite de uso)
- **Tablero**: el mapa del equipo arranca al 80 % y centrado al cargar, al volver al Tablero desde otra sección, al salir
  de pantalla completa y con "Encuadrar" (`MV_ZOOM_INICIAL`, `mv.centrar`, `mvTrasPintar` en `01-b-mapa-vivo.js`; la
  marca la pone `go()` en `11-pintar.js`). En el celular (mapa quieto) sigue al 96 %. Probado en 1440: 80 %, centrado (0/0 px),
  al volver y al recargar.
- **Juan IA inicio**: saludo arriba a la izquierda, historial arriba a la derecha, sugerencias en tarjetas de a dos justo
  encima de la caja y la caja siempre abajo (`.jx-cab`, `.jx-medio`, `.jx-abajo`); la "Mirada" abre hacia arriba.
- **Juan IA charla**: barra de arriba y caja de vidrio flotando sobre el hilo; respuestas de Juan en tarjeta con firma,
  "N acciones", listas numeradas con cuadritos de tinta y botón Copiar (`data-copy`); tus mensajes en burbuja de tinta;
  "Juan pensando" como píldora de vidrio. Estilos: bloque "Juan IA v3" al final de `ds-juan.css`.
- **Sugerencias solo en el inicio** (pedido del dueño): una vez que mandás tu primer mensaje no aparecen más (se sacó el
  "Seguí con" del pie de la charla, JS y CSS).
- **Máquina: abre siempre "De costado"** (pedido del dueño): `maq.camara` arranca y se reinicia en `"lateral"` al abrirla;
  la escena recibe `vista` y vuelve a esa vista al rearmarse o girar la pantalla (`vistaBase` en `escena.js`).
- ⚠ Estos dos últimos cambios **no se probaron**: el disco C: se llenó (0 MB libres) y el navegador headless no tiene
  dónde escribir. Solo se revisó la sintaxis.
- **Probado**: 1440×900 claro (inicio, pensando, respuesta). **Falta revisar**: capturas en oscuro, 1280/1024, celular
  390/320, riel de conversaciones abierto, y anotar las fuentes en DISENO.md (UXPin, Smashing, Cloudscape, Siemens iX,
  Telerik, LogRocket/Frontend Masters sobre vidrio). Nada commiteado.

### T.13 Tablero más limpio ✅ probado en el mock (01/12)
Pedido del dueño (con captura): sacar del Tablero la frase con nombres ("Sofía está trabajando"), "Por áreas",
"Desde arriba" y "Ver como lista". La barra queda: Nombres · General/Interna · Vista general/De costado · Seguir una
tarea · Pausa · Pantalla completa. `maqLinea` se borró. La vista de lista sigue existiendo solo como respaldo automático si
el navegador no tiene 3D o se pierde el contexto (con su aviso y "Reintentar"); ya no hay botón para pedirla. Los modos
"areas" y la cámara "arriba" siguen en `escena.js` pero no se ofrecen. Probado en 1440×900 y 390×844: sin scroll; la escena
ganó ~13 px.

### T.12 Bandeja: una sola tarjeta para aprobar cada pedido ✅ probado en el mock (01/12)
Pedido del dueño (con captura): al pedirle algo a un agente salían **dos tarjetas iguales para aprobar**.
- Causa: cuando un agente deja algo esperando tu OK, además del **pedido** (`state.requests`) manda a #ceo un **reporte
  "Te necesito"** sobre ese mismo pedido (`story.pedido`). La charla del agente en la Bandeja (`eventosDe` en
  `03-bandeja.js`) mostraba las dos cosas: la tarjeta del pedido y la del reporte (`okCard`, con su propio "Aprobar").
- Arreglo: `reporteRepetido(p)` (un reporte con `story.pedido` de un pedido de ese mismo agente). En la charla del agente,
  en la lista de chats (no suma como "sin leer") y en la lista de la Bandeja fuera de "canales" queda **solo la tarjeta del
  pedido**, que es la completa (Aprobar, Responder, Rechazar y la nota). En #ceo el reporte sigue (ahí no se ve el pedido).
- Probado: charla de Valentina con "Plan: Hazme un resumen de la semana" → 1 sola tarjeta y 1 solo "Aprobar" para ese
  pedido. Vale igual para la app real si el servidor manda pedido + reporte.

### T.11 Guía "Cómo leer la máquina" v2 y pantalla completa 🟡 probado en el mock (01/12)
Pedido del dueño: "que el Tablero explique mejor esa información, y que se pueda poner en pantalla completa la máquina".
- **Guía** (`maqLeyendaHtml` en `02-m-maquina.js`, estilos "guía v2" en `ds-maquina.css`): una tarjeta con cabecera
  ("El trabajo va de izquierda a derecha…") y dos columnas. **Las estaciones**, armadas con las estaciones reales del
  modelo y con el mismo ícono y color que en la máquina (Juan IA, Asistente, las áreas con un chip por área, Tu OK,
  Entregas, Roadmap) y una frase de qué es y cómo se lee cada una (`MAQ_QUE_ES`); pasar el mouse por una la marca en la
  máquina (aro y cartel: `escena.resaltar(id)`) y tocarla cierra la guía y vuela hasta ella. **Los agentes**, con caritas
  como las de las figuras (ojos cálidos, rojos, grises o apagados). **Lo que se mueve** (luces de las cintas, tarjeta roja,
  hoja, esfera de luz). Al pie, qué son los números de arriba y cómo usarla. Se desplaza por dentro si no entra; en el
  celular va en una columna y termina antes de la barra de controles.
- **Pantalla completa**: botón al final de la barra de controles (ícono propio de esquinas, distinto del de "Vista
  general"). La máquina, con su cabecera y los contadores, ocupa toda la ventana (`.maq.pantalla-completa`) y además se pide
  pantalla completa al navegador (`requestFullscreen` del documento: si no lo deja, igual queda la ventana entera). Se sale
  con "Salir" (arriba a la derecha), con el mismo botón o con Esc; salir del Tablero también sale. Detalle: `.main` arma su
  propia capa (`isolation`, ds-vivo.css) y dejaba la máquina debajo de la barra lateral: en pantalla completa sube con
  `html.maq-pantalla .main { z-index: 500 }`.
- **Probado** (headless): 1440×900 claro (guía, hover de Tu OK), 1440×900 oscuro (pantalla completa, Salir, Esc), 390×844
  (guía que no tapa la barra, pantalla completa). La pantalla completa "de verdad" del navegador no se puede probar
  headless (necesita un clic real): se probó la de la ventana.

### T.10 Carteles de la máquina: sin saltos y plegables 🟡 probado en el mock (01/12)
Pedido del dueño (con capturas): "estas cosas se mueven medias bugueadas, arreglalo, que se puedan desplegar si quiero y
que al apretar un botón salga la info de qué es cada cosa".
- **Los saltos** (`acomodarCarteles` en `escena.js`): los íconos flotan subiendo y bajando, y como contaban como
  ocupados en su posición del momento, cambiaba qué chocaba y los carteles saltaban de lugar varias veces por segundo.
  Ahora: los íconos cuentan en su lugar fijo (sin el vaivén); un cartel **se queda donde estaba mientras le sirva**
  (`lugarIdx`) y solo se mueve si ahí choca; y en su lugar de siempre no se corre por su propio ícono. Probado: dos
  capturas con 2,5 s de diferencia dan los carteles en el mismo lugar.
- **Plegados por defecto**: los carteles de las estaciones no se ven (quedan los íconos y la máquina limpia). El botón
  **"Nombres"** (primero en la barra de controles, así en el celular está siempre a la vista) los despliega todos; se
  recuerda en este navegador (`maq-nombres`). Al **pasar el mouse** por una estación o al **tocarla/elegirla** aparece su
  cartel (con el aro gris de hover); el globito de texto quedó para agentes y tareas. "Cómo leerla" lo explica.
- API nueva: `escena.carteles(si)`; opción `carteles` en `crearMaquina`.
- Probado: 1440×900 oscuro (plegados, desplegados, estabilidad), 1440×900 claro (hover sobre Tu OK), 390×844 (plegados y
  desplegados con "Nombres"). Sin scroll ni errores.

### T.9 Tablero sin scroll 🟡 probado en el mock (01/12)
Pedido del dueño: "que no haya scroll en el Tablero".
- El Tablero pasó a ser una **pantalla fija** como la Bandeja (`dsModo` en `00-z-ds.js`: "tablero" en la lista `fija`):
  la página no se desplaza y la máquina llena exactamente lo que queda (`ds-maquina.css` → "Tablero sin scroll": #body y
  `.tb3` en columna flex; la escena con `min-height: 0`).
- **PC**: "¿Qué necesitás hoy?" en la misma fila que el buscador (≥1100 px); "Cómo leerla" abajo a la derecha (≥1200 px;
  arriba a la izquierda tapaba el cartel de Juan IA). Como ya no hay página que desplazar, **la rueda acerca directo** y en
  el celular **el dedo mueve la cámara** sin el botón "Mover" (`crearMaquina` acepta `conScroll`/`tactil` por si algún día
  vuelve a estar en una página que se desplaza).
- **Celular**: sin la fecha; el título "¿Qué necesitás hoy?" pasa a ser el texto de la caja ("¿Qué necesitás?" en ≤370 px)
  y la caja va en una fila (la cara de a quién, el texto, micrófono y enviar); la máquina sin la frase con nombres. En
  celulares bajitos (≤700 px de alto) tampoco el saludo ni el título de la máquina (quedan los contadores) y "Cómo leerla"
  queda solo con el ícono. La lista de "a quién le escribís" se abre encima de la máquina.
- **Probado** (sin scroll del documento ni de la caja en las seis): 1440×900 (escena 534 px), 1280×720 (354), 1024×768
  (349), 390×844 (478), 390×664 (339), 320×568 (211).
- **No probado**: el teclado del celular abierto (la app fija mide el área visible, como en la Bandeja), Electron.
- **Cabecera sin saludo** (pedido del dueño, con captura): se sacó "Buenas noches, Franco." y la fecha y la empresa
  ("Martes, 1 de diciembre · Escala Digital") pasaron a la derecha, en la fila del título, antes del botón de Info y la
  cápsula. Si no entran: hasta 1240 px se va la empresa y hasta 1080 px la fecha (nunca en dos renglones); en el celular
  no se muestran. La escena ganó ~20 px. Probado en 1440 (oscuro), 1280, 1024 y 390: sin scroll.

### T.8 El Tablero ES la máquina + pulido a detalle 🟡 probado en el mock (01/12)
Pedido del dueño: "cambiar el diseño del Tablero por el de la Máquina, sacar la Máquina del Roadmap; en el Tablero solo
ese diseño + el buscador ¿Qué necesitás hoy?", y después "mejorar muchísimo, a detalle, el diseño de la máquina".
- **Tablero** (`tableroHtml` en `01-paneles-y-tablero.js`): cabecera de siempre (saludo, Info sobre entregas y la
  cápsula Hoy/Programados/Historial, que se dejaron para no perder esas vistas), el buscador "¿Qué necesitás hoy?" y la
  máquina (`maquinaHtml()`), que llena lo que queda de la pantalla. Se sacaron el "En vivo" con cifras, el mapa del equipo
  (`01-b-mapa-vivo.js` queda sin usar) y las listas "Esperan tu OK" y "Métricas propuestas": lo que espera tu OK se ve y
  se decide en la estación Tu OK (detalle → Revisar y decidir) y en la Bandeja.
- **Roadmap**: sin botón "Máquina" ni vista de máquina (`rmMaquina` y `maquinaBoton` borrados; migas y reseteos limpios).
- **Cabecera de la máquina**: "EN VIVO · Tu equipo, trabajando", una frase con nombres ("Valentina y Sofía están
  trabajando · Juan IA está analizando", `maqLinea`) y los contadores: "esperan tu OK" lleva a la Bandeja y "entregas hoy"
  a Info sobre entregas. Bug arreglado: la frase no se actualizaba al rearmar la vista (caché de `setHtml` con texto inicial).
- **En una página que se desplaza**: la rueda mueve la página; la cámara se acerca con Ctrl + rueda (aviso "Para acercar
  o alejar: Ctrl + rueda", como en los mapas). En el celular el dedo desplaza la página (`touch-action: pan-y`) y la cámara
  se mueve recién con el botón "Mover" (`maq.explorar`, `escena.explorar()`); tocar una estación anda siempre.
- **Al entrar al Tablero**: vista "De costado", nada elegido, y la primera vez una toma de presentación desde arriba.
- **Pulido de la escena** (`escena.js`): zona pintada en el piso bajo cada estación (las áreas en su color); sombras de
  contacto bajo cada figura (y bajo las estaciones en el celular); cintas con dos barandas y patas; pulsos como cápsulas de
  luz orientadas hacia donde van; paquetes con forma según qué son (tarjeta roja parada = espera tu OK, esfera = consulta a
  Juan, hoja = entregado, cubito = tarea de un agente); Tu OK con una pantalla con el número que espera y casilleros
  pintados para la fila; Entregas con un pizarrón con las entregas del día; bandera roja arriba de la torre del Roadmap;
  escritorios con teclado y una franja del color del área; aro gris al pasar el mouse por una estación (rojo si está
  elegida); la placa de un área brilla suave mientras alguien trabaja; sin movimiento dibuja a 30 cuadros por segundo.
- **"Cómo leerla"**: botón arriba a la izquierda de la escena con una guía corta (estados de las figuras, luces de las
  cintas, tarjeta roja, hoja). Se recuerda abierta o cerrada.
- **Probado** (headless, carpeta temporal en D: porque C: está lleno): 1440×900 claro (Tablero entero, guía abierta, Tu OK
  de cerca), 1440×900 oscuro (Ventas de cerca), 390×844 (página que se desplaza, "Mover", todos los carteles). Sin errores.
- **No probado**: 1280×720 y 1024×768 del Tablero nuevo (la escena tiene un mínimo de 420 px: la página baja un poco),
  320 px, el gesto real de Ctrl + rueda y del pellizco, la app de Electron.

### T.7 Máquina: un ícono por estación 🟡 probado en el mock (01/12)
Pedido del dueño: "un ícono identificador a cada estación, ej. a Marketing, arriba de la mesa".
- **Qué ícono**: los mismos del Tablero (`VV_IC`): Marketing megáfono, Ventas globo de charla, Contenido claqueta, Ops y
  Sistemas chip, Asistente chispas; y de la app: Tu OK mano, Entregas tilde, Roadmap ruta. Juan no lleva (ya tiene su
  logo flotando). `maqIcono()` en `02-m-maquina.js` toma el trazo (Lucide, `IV_SVG` o el sprite de index.html).
- **Cómo se ve** (`texturaIcono` en `escena.js`): un azulejo como los de la app (degradé claro arriba y oscuro abajo,
  filo de luz y sombra) con el trazo en blanco; color del área (el del Tablero) o el rojo de los íconos (`--ic-rojo`).
  Flota con un vaivén leve; tocarlo elige la estación.
- **Dónde**: en un área, sobre la esquina de adelante a la derecha de su mesa (arriba de los engranajes). Flotando en el
  fondo quedaba, desde la cámara, sobre el área de atrás. En las demás, entre la estación y su cartel (el cartel sube).
  Los carteles esquivan los íconos (en PC). En el celular las demás estaciones lo llevan sobre su propio cuerpo y los
  carteles no se mueven: si no, alguno se ocultaba.
- **Probado** (headless, carpeta temporal en D:): 1280×720 claro "De costado", 1440×900 oscuro General y de cerca, 390×844.
- Además en esta tanda: la máquina **abre siempre "De costado"** y Juan IA **no muestra sugerencias** una vez que mandaste
  tu primer mensaje (ver T.5), probados también acá.

### T.6 Juan trabajando v2: animaciones por etapa 🟡 probado en el mock (01/12)
Pedido del dueño: animaciones "que tengan que ver con el tema y que cambien a medida que avanza la respuesta".
- **Tarjeta de vidrio** (`juanProcesando` en `02-chats-juan-roadmap.js`): arriba "Juan IA · lo que hace" (Recibiendo,
  Leyendo, Mirando tus números, Armando, Usando una herramienta, Ejecutando, Escribiendo) y el **tiempo** que lleva
  (`juanTiempos()`: lo escribe cada segundo sin tocar el HTML, así no se repinta la charla); abajo una **mini escena por
  etapa** y el texto de la etapa con un **brillo** que lo recorre; debajo, los pasos ya hechos con una **tilde** que se dibuja.
- **Escenas** (CSS, prefijo `jxa-`, bloque "Juan trabajando v2" al final de `ds-juan.css`): recibe (tu mensaje viaja y
  entra en el logo), leer (una hoja con una línea roja que la escanea), buscar (barras que crecen y una curva roja: tus
  números), editar (una lista que se escribe y se tilda), herramienta (los engranajes de la app), comando (una terminal
  que tipea), prepara (renglones que se escriben con una pluma roja). La etapa sale del último paso real
  (`st.juanPasos`), nada inventado. 11-pintar mantiene las animaciones `jxa-*` al repintar.
- **La respuesta llega de a partes**: solo la recién llegada (`juanNueva` / `juanContados`, 2,5 s) entra bloque por
  bloque (párrafos e ítems, con un leve desenfoque que se aclara); tu mensaje recién mandado sube. Antes, cada repintado
  volvía a animar todos los mensajes: arreglado.
- `prefers-reduced-motion`: escenas quietas, sin brillo ni entradas.
- **Probado** (Edge headless silenciado, mock; con C: lleno se usó una carpeta temporal en D: que después se borró):
  1280×720 claro (prepara → leer → editar con 2 tildes → respuesta armándose) y 390×844 oscuro (escribiendo). Sin desborde.
- **No probado**: herramienta y comando (el mock no los genera), 320 px, la app de Electron.

### T.4 Máquina v2: agentes como figuras, proceso en movimiento, nitidez, colores por área 🟡 probada en el mock
Pedidos del dueño (01/12, con capturas): "los agentes como figuras 3D de IA", "que haya movimiento, un proceso pasando",
"se ve pixelado", "innová en esta sección"; después: color por área como en el Tablero (Marketing violeta…), la vista
"De costado" con el ángulo de su captura y el menú de cuentas cortado con la barra plegada.
- **Nitidez** (`escena.js`): la causa era el zoom propio de la app (`html { zoom }` desde Configuración): el lienzo se
  dibujaba con menos píxeles de los que ocupa y además el celular iba sin antialias. Ahora: antialias siempre,
  `pixelRatio = devicePixelRatio × zoom` (tope 2,5 en PC y 2 en celular), tono ACES, entorno `RoomEnvironment` (reflejos
  suaves) y piso sin luz que se funde con el fondo (más una capa que solo recibe sombras: no se ve el borde del piso).
- **Rótulos nuevos**: carteles de tamaño fijo en pantalla dibujados a la densidad real (texto nítido a cualquier
  distancia): nombre, número y qué pasa; un punto con el color del área. Si dos se pisan, el menos importante **se corre**
  a un lugar libre cerca (`acomodarCarteles`: los de las estaciones abajo/arriba/a los costados; los de las áreas poco y
  primero hacia afuera, para no quedar al lado de otra área) y solo se oculta si no hay ninguno ("Tu OK" con pendientes
  nunca). Antes se ocultaba directo y en "De costado" desaparecía el de Roadmap (lo marcó el dueño, 01/12). Los de las
  áreas van al costado de su plataforma (en vertical, uno arriba y otro abajo). En el celular son un poco más chicos.
  Límite conocido: en 320 px puede no entrar uno (General: Roadmap; De costado: Ops y Sistemas); tocando la estación se ve.
  Las pantallitas frontales de la v1 se sacaron.
- **Agentes = figuras** (`crearFigura`): robot de estudio propio (cuerpo de cerámica clara, cara de vidrio negro con dos
  ojos de luz, luz en el pecho con el color de su área). Cada uno en su puesto (escritorio + pantalla holográfica) y la
  **pose sale del estado real** (`maqEstadoAgente` en `02-m-maquina.js`): trabaja (`busy`: teclea, ojos encendidos, halo,
  la pantalla muestra renglones que suben y la tarea brilla sobre el escritorio) · te necesita (tiene algo en `pending()`
  o `proposed()`: levanta la mano y se prende una luz roja arriba; si además trabaja, sigue tecleando con la luz) · en fila
  (`queued`) · dormido (`asleep`: cabeza baja, ojos entornados) · libre (respira, mira alrededor, parpadea). El Asistente es
  una figura más grande sobre su plato giratorio (mira al área a la que repartió lo último). El nombre aparece de cerca,
  al pasar el mouse o al elegirlo. Clic en una figura → detalle del agente (estado, "Está con: …", sus tareas, Abrir
  conversación); en el detalle de un área, cada agente lleva a su detalle y la cámara vuela hacia él.
- **Proceso en movimiento** (`modelo.flujos`, solo con trabajo real): pulsos de luz del color del área recorren las
  cintas — Asistente → área mientras alguien del área trabaja; área → Tu OK mientras haya cosas de esa área esperando tu
  OK; Juan → Tu OK si hay un plan de Juan esperando; Tu OK → Entregas por 2 minutos después de aprobar algo. Las cintas
  con trabajo se mueven; sin trabajo, quietas. La cinta de Juan al control rodea las áreas por atrás (antes las cruzaba).
- **Colores por área**: los mismos tokens del Tablero (`--d-marketing` violeta, `--d-ventas` verde, `--d-contenido`
  rosa, `--d-sistemas` azul, `--d-asistente` naranja, en `ds-vivo.css`), leídos del CSS con `maqColor()`; un área nueva
  sin token toma un color de respaldo fijo. Llevan color: la placa de la plataforma (apenas apagada hacia el grafito y
  mate), el vidrio de atrás, las pantallas holográficas, la luz del pecho, los pulsos y el punto del rótulo. Juan sigue en
  su rojo, Tu OK en rojo (es "te necesita"), Entregas y Roadmap neutros.
- **Cámara**: el encuadre ya no es una distancia fija: `encajar()` busca la distancia y el punto de mira para que entren
  todas las estaciones y cintas en el lienzo (deja lugar abajo para la barra de controles y arriba para los rótulos), con
  cualquier forma de pantalla; si no tocaste la cámara, se vuelve a encajar al cambiar el tamaño. "General" ahora es más
  desde arriba; **"De costado"** = de frente y más bajo, centrado (el ángulo de la captura del dueño).
- **Celular**: los contadores de la cabecera pasan a dos filas en ≤380 px (antes el tercero quedaba cortado) y la barra
  de controles, que se desplaza de costado, se desvanece a la derecha mientras quede algo por ver (`maqCtrlBorde`).
- **Menú de cuentas con la barra plegada** (`atv.css` + `ubicarMenuCarpetas()` en `01-paneles-y-tablero.js`): la barra
  recorta lo que se pasa de su ancho (`overflow`), así que con el riel la lista de cuentas y el panel de avisos salen
  fijos al costado del riel, a la altura del botón (medido con `offsetTop`, anda con cualquier zoom).
- **Archivos**: `ui/maquina/escena.js` (reescrita), `ui/app/02-m-maquina.js` (agentes, flujos, colores, detalle del agente),
  `ui/ds-maquina.css`, `ui/atv.css`, `ui/app/01-paneles-y-tablero.js`; nuevos en `ui/vendor/three/addons/`:
  `geometries/RoundedBoxGeometry.js` y `environments/RoomEnvironment.js` (Three.js r181, MIT).
- **Probado** (Edge headless silenciado, mock): 1440×900 claro/oscuro, 1280×720 claro/oscuro, 1024×768, 390×844, 390×664
  oscuro, 320×568; vistas General / De costado / Desde arriba, Interna y Por áreas, "reducir movimiento", elegir un agente
  (detalle + cámara), un paquete viajando de Tu OK a Entregas, abrir/cerrar 4 veces (1 canvas), menú de cuentas con la
  barra plegada (claro y oscuro). Sin errores de consola; sin desborde horizontal en el celular.
- **No probado**: la app real de Electron y una pantalla con zoom de la app distinto de 100 % o densidad 2× (la cuenta
  está hecha para eso, pero el headless corre a 1×), gestos táctiles reales, 2560×1440, muchas áreas (6+), rendimiento en
  una PC lenta con 15+ figuras (en celular no hay sombras).

---

## A. Contexto general

- **Cliente / marca**: ATV ("Aumenta tu valor"), un programa de mentoría para dueños de negocios digitales. Wordmark
  `ΛUMENTA® TU >ALOR`, isotipo propio, rojo ATV.
- **Quién pide el trabajo**: el dueño del proyecto (habla rioplatense, revisa con capturas marcadas). Arriba de él hay
  un "superior" y el cliente final (ATV), que dan feedback. Laureano Sierra es el nombre del admin en los datos de prueba
  y aparece como alguien que pide cambios.
- **Qué se hace**: **rediseño visual** de dos productos con la misma identidad:
  1. **ATV Classroom**: la plataforma web de los miembros (material, roadmap, tools, mensajes) y del equipo (consultas,
     carpetas, admin). Tenemos el repo completo (frontend + backend), pero **solo trabajamos el frontend**.
  2. **ATV Leverage**: app de escritorio (Electron) donde el dueño de un negocio maneja un **equipo de agentes de IA**.
     **Solo tenemos la interfaz** (`ui/`); el servidor, el método y los datos no están.
- **Brief de diseño** (constante): innovador, **"que no parezca hecho con IA"**, referencias **brasileñas** (Stone,
  Nubank, Cora, RD Station, Rocketseat, Hotmart, Pipefy), simple y útil antes que cargado.
- **Estado al cierre**: el Classroom está entregado y pusheado (rama `prueba-v1`, commit `b6e7fc6`), y quedó **quieto**.
  Leverage está **rediseñado completo en el mock** (commit local `1402881`), **sin entregar todavía** y **sin probar en
  la app real**.

---

## B. Arquitectura

### Carpeta raíz: `D:\Landings - Copy\ATV\`

| Ruta | Qué es |
|---|---|
| `ATV-CLASSROOM/` | Repo git `https://github.com/Fayets/atv-classroom`, rama `prueba-v1` |
| `ATV-LEVERAGE/` | Interfaz de Leverage + nuestro mock. Git **solo local** (no es de ATV) |
| `ui-original-leverage-backup/` | Copia de la `ui/` original de Leverage, antes de tocar nada |
| `.claude/launch.json` | Previews `leverage-mock` (5180) y `classroom-mock` (5173) para Claude Code |
| `resumen.md` | Resumen general de mensajes y trabajo (escrito antes de este documento) |
| `CONTEXTO.md` | Este documento |
| `CONTEXTO.backup.md` | Copia literal de los dos CONTEXTO anteriores |

### B.1 ATV Classroom

- **Frontend**: `ATV-CLASSROOM/frontend/`, React 19 + Vite 8 + react-router-dom 7. **Sin TypeScript, sin Tailwind,
  sin shadcn.** Dependencias destacadas: `motion`, `@hugeicons/react`, `marked`, `pdfmake`, `roughjs`, `jszip`.
  Lint con `oxlint`.
  - Scripts (`frontend/package.json`): `dev`, `dev:mock` (`node scripts/dev-mock.mjs`), `build`, `lint`, `preview`.
  - Mock: `frontend/src/api/mock/` (`handler.js`, `classroom.js`, `extras.js`…), activado con `VITE_MOCK_API`.
  - Estilos: `frontend/src/index.css` + `frontend/src/styles/*.css` (por pantalla: `classroom-rediseno.css`,
    `tools.css`, `inicio.css`, `sidebar.css`, `marca.css`, `login.css`, `archivo.css`, `carpetas.css`, `mensajes.css`,
    `permisos.css`, `finder.css`…).
  - Componentes clave: `components/Sidebar.jsx`, `components/AppHeader.jsx`, `components/BuscadorBarra.jsx`,
    `components/mac/HerramientasEquipo.jsx` (+ carpetas `*Carpeta.jsx`, `Finder.jsx`, `BibliotecaApp.jsx`,
    `NuevaClase.jsx`), `components/clase/ArchivoModulos.jsx`, `BarraModulo.jsx`, `MesaClase.jsx`,
    `components/inicio/Hoy.jsx`, `HazGuia.jsx`, `components/efectos/LaserFlow.jsx`, `Lightfall.jsx`,
    `components/cuenta/Credencial.jsx`, `components/CierreMes.jsx`.
  - Páginas: `pages/LoginPage.jsx`, `InicioPage.jsx`, `ProgramasGridPage.jsx`, `ProgramaDetailPage.jsx`,
    `ToolsPage.jsx`, `MensajesPage.jsx`, `LeveragePage.jsx`…
  - Utils: `utils/canales.js` (`nombreVisible`), `utils/migas.js`, `utils/contador.js`, `utils/alertasApp.js`,
    `utils/modo.js` (`elegirModo`).
- **Backend**: `ATV-CLASSROOM/backend/` (Python: `main.py`, `requirements.txt`, `seed.py`, `src/`, `tests/`).
  **No se toca.** Variables de entorno (nombres, de `backend/.env.template`):
  `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA`, `CORS_ORIGINS`, `TOKEN_SECRET`, `TOP_K`,
  `TOP_K_CONSULTORIA`, `TRUNCADO_CONSULTORIA`, `CHAT_HISTORIAL_MAX`, `CHAT_SESION_HORAS`, `ANTHROPIC_API_KEY`,
  `ONBOARDING_API_URL`, `ONBOARDING_ADMIN_KEY`, `FATHOM_SYNC`, `FATHOM_CADA_MIN`, `CLAVE_CIFRADO`, `AVISOS_MAIL`,
  `AVISO_DESPUES_MIN`, `AVISO_HORAS_ENTRE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`,
  `AGENTES_KEYS`, `GOOGLE_DOCS_URL`. Frontend: `VITE_MOCK_API`.
- Otros: `ATV-CLASSROOM/docs/agentes-api.md` (incluye "Claves personales de ATV Leverage"), `deploy/`
  (mantenimiento nginx).
- El "cerebro" (repo `cerebro-productos-digitales`) es otro repo y **no se toca nunca** desde este trabajo.

### B.2 ATV Leverage

- `ATV-LEVERAGE/ui/`: HTML + CSS + JS **sin frameworks** (ver `ATV-LEVERAGE/LEEME.md`).
  - `ui/index.html` carga `app.css`, después **`atv.css`** (nuestro) y `/ui/app.js`.
  - `/ui/app.js` **no existe como archivo**: el servidor (real o mock) concatena `ui/app/*.js` en **orden alfabético**.
    Todos comparten ámbito global: `state`, `view`, `extra`, `api()`, `go()`, `renderBody()`, `renderSide()`, `setHtml()`.
  - Archivos: `00-base.js`, `01-paneles-y-tablero.js`, `02-chats-juan-roadmap.js`, `03-bandeja.js`,
    `04-onboarding-carpeta-equipo.js`, `05-ajustes.js`, `06-biblioteca-y-actividad.js`, `07-automatizaciones.js`,
    `08-dms-y-contactos.js`, `08-z-contenido.js`, `09-classroom.js`, `10-navegador.js` (`VIEWS`), `11-pintar.js`
    (`renderShell`, `renderHead`, `renderBody`), `12-estado-y-envio.js`, `12-voz.js`, `13-acciones-y-avisos.js`,
    `14-arranque.js`.
  - `renderBody` **repinta todo con `innerHTML`** (guarda scroll y foco). Polling: `/state` cada 2,5 s, mensajes cada
    2 s, extras cada 20 s → **no usar animaciones de entrada** por CSS.
  - Tema: `localStorage.tema` (`light` / `dark` / `system`) → `html[data-theme]`. Electron: `IN_APP`; en Mac la clase
    `.desktop` (la barra deja 40 px arriba para los botones de ventana).
- `ATV-LEVERAGE/mock/` (**nuestro, no se entrega**): `server.mjs` (puerto 5180; sirve `ui/`, arma `app.js`, reemplaza
  `__TOKEN__`, avatares `/avatar/:id.svg`, miniaturas `/media/historias/*`, `/file`, `/embudos`, rutas GET/POST),
  `datos.mjs` (Franco Ruiz · Escala Digital, 12 agentes, pedidos, KPIs, #ceo, comms, rutinas, tickets, uso, Instagram,
  2 clientes, `juanChats`), `ventas.mjs` (rutas `/ig/*`, `/contenido`, `/ig/vista`), `biblioteca.mjs` (`/library`,
  `/swipes`, `state.roadmap`), `classroom.mjs` (consultas, clientes, chat, armar/tomar/soltar/mandar/descartar, piloto
  con la constante `PILOTO`). `package.json` → `dev:mock`. Variable que lee el mock: `PORT`.
  **Los datos viven en memoria: si se cambia el mock, hay que reiniciar el server.**
- **No tenemos**: el servidor real de Leverage, Electron, el método, los datos ni claves.

### B.3 Cómo levantar

```powershell
cd "D:\Landings - Copy\ATV\ATV-CLASSROOM\frontend"; npm ci; npm run dev:mock
```
→ `http://localhost:5173`. Usuarios mock (cualquier contraseña; el rol sale del email, `api/mock/handler.js` `login`):
email con `cliente` → Alan Klein (miembro, plan Boost); con `coach` → Lucho Vicente (coach); otro → Laureano Sierra
(admin). Para probar desde el celular en la misma red: `npm run dev:mock -- --host`.

```powershell
cd "D:\Landings - Copy\ATV\ATV-LEVERAGE"; npm run dev:mock
```
→ `http://localhost:5180`. Desde Claude Code: preview `leverage-mock` / `classroom-mock` (`ATV/.claude/launch.json`).

---

## C. Identidad visual

### C.1 Aprobado (vigente en los dos productos)

- **Tipografía**: Helvetica Now Display (toda la app). En Classroom además **Hoosegow JNL** (números) y **Biro Script
  Plus** (firma del coach, pizarra). En Leverage se copió Helvetica Now (`ui/fonts/…Regular/Medium.otf`, desde
  `ATV-CLASSROOM/frontend/public/fonts`); General Sans/Satoshi del original quedaron como respaldo.
- **Colores**: papel cálido `#f6f4f0` (fondo), hoja `#fffefb`, tinta/carbón `#242321`, hueso `#F3F0E9`, **rojo ATV
  `#c0392b`** (texto rojo `--rojo-texto` `#a32a1e`). Oscuro = carbón. Sombras cálidas, bordes suaves.
  - Tokens Leverage (`ui/atv.css`): `--acento`/`--acento-rgb` (tinta en claro, hueso en oscuro), `--rojo`,
    `--rojo-texto`, `--bg`, `--sheet`, `--suave`, `--borde`, `--sombra`.
  - Classroom: modo oscuro con `<html data-modo="azul">`; estilos por página con `html .xx-root …`.
- **Patrones recurrentes** (usarlos, no inventar otros):
  - **Cápsula** de pestañas (pastilla con fondo suave y la elegida en tinta).
  - **Activo en tinta** + **filo rojo** (la píldora de la barra lateral que se desliza, con línea roja interna y luz).
  - **Rótulos en mono** mayúsculas con tracking (y una rayita roja delante en las cabeceras).
  - **Bandejas con pestaña de carpeta** para agrupar (barra lateral, estantes).
  - **Carpetas de cartón / kraft** con hojas que asoman (módulos del Classroom, Historias/Reels de Leverage).
  - **Hoja de cuaderno de Juan** (margen rojo + renglones + firma en pastilla roja).
  - **Marcador** de cifras (tira de 4 / 2×2), con la cifra que importa en rojo.
  - Credencial (lámina carbón lisa).
- Textos en **voseo** ("Tocá", "Scrolleá", "Contá").

### C.2 Descartado y por qué

| Descartado | Por qué / reemplazo |
|---|---|
| Azul `#1351C2` de Leverage original | No es de la marca ATV → tinta (`--acento`) |
| Rojos `#FF2518` / `#F65046` | Se unificó al rojo del Classroom `#c0392b` |
| Escritorio "macOS" del equipo (Dock, ventanas) en Classroom | Pedido del superior: sidebar → barra lateral para todos (2.7). `Escritorio.jsx` / `EscritorioContext.jsx` quedaron sin usar |
| Menú del equipo en dos grupos arriba | Reemplazado por la barra lateral |
| Barra de abajo y avatar en el celular (Classroom) | Reemplazado por menú hamburguesa → cajón; después el perfil volvió arriba a la derecha (2.9) |
| Pie de la barra lateral (cuenta, modo, salir) | Se movió al avatar de arriba + íconos ☀/🌙 (2.9) |
| Login con 22 fotos del brandbook | El cliente dijo que "no tenían que ver con el classroom" → Lightfall a pantalla completa (2.10) |
| Índice editorial de módulos (`IndiceModulos`) | "No generaba curiosidad" → carpetas de archivo (`ArchivoModulos.jsx`) |
| Credencial holográfica / pase perforado en Mi cuenta | Reemplazada por carbón liso; después se sacaron talón, sello, pie y tachito |
| Efecto TechText, "Modo Miembro" del admin | Se sacaron |
| Fecha y anillo "87 días" en el Inicio | Se sacaron; `AnilloPrograma` quedó guardado |
| Rayita roja por fuera de la píldora activa | Reemplazada por la línea roja interna con luz |
| Textura de papel a 0.09 | Bajada a 0.025 |
| Organigrama viejo de Leverage (`fitOrg`, `#org-talks`) | Reemplazado por la "constelación" |
| Barra de arriba / menú del engranaje de Leverage | Reemplazados por la barra lateral |
| Globos de chat comunes en Juan IA | Reemplazados por el "cuaderno" |

---

## D. Secciones y estado

Leyenda: ✅ rediseñado y verificado en el mock · 🟡 parcial / revisar · ⬜ sin rediseñar.
"Verificado" = PC 1440 (o 1920×993), tablet, celular, claro y oscuro, sin errores de consola, en **modo mock**.

### D.1 Classroom (detalle completo en `CONTEXTO.backup.md`, sección [1], 2.1–2.10)

| Sección | Estado | Archivos / notas |
|---|---|---|
| Login | ✅ | `LoginPage.jsx`, `login.css`, `efectos/Lightfall.jsx`; botón claro/oscuro `.lg-modo` |
| Barra lateral (miembro/coach/admin) | ✅ admin · 🟡 coach y cliente con bandejas no revisados en pantalla | `Sidebar.jsx`, `sidebar.css`; PC 264 px, tablet riel 76 px, celular cajón (`atv:menu`) |
| Encabezado: migas + perfil + modo | ✅ | `AppHeader.jsx` (`armarMigas`, `Migas`, `ModoIconos`), `utils/migas.js` |
| Buscador de la barra | ✅ | `BuscadorBarra.jsx` |
| Inicio del miembro | ✅ | `InicioPage.jsx`, `Hoy.jsx`, `HazGuia.jsx`, `inicio.css`, `LaserFlow` |
| Material: módulos como carpetas | ✅ | `ArchivoModulos.jsx`, `archivo.css`, `ProgramasGridPage.jsx` |
| Módulo abierto / clase | ✅ | `BarraModulo.jsx` (`.ar-abierta`), `MesaClase.jsx`, `classroom-rediseno.css` |
| Tools | ✅ | `ToolsPage.jsx`, `tools.css`, `DibujosTools.jsx` |
| Roadmap | ✅ (ajustes menores) | punto abierto se pliega |
| SOPs | ✅ | filtros en desplegable en celular/tablet |
| Mensajes / chat | 🟡 | canales sin emoji, "sin leer" arreglado, "En vivo", contador; **ajustes "lo del Discord" pedidos y no hechos** |
| Notificaciones | ✅ | campanita en Mensajes, `utils/alertasApp.js` |
| Cierre de mes | ✅ | `CierreMes.jsx` |
| Mi cuenta | ✅ | `Credencial.jsx` |
| Carpetas del equipo (admin) | ✅ | `components/mac/*`, arrastre desde el borde, abren centradas; en el mock abren vacías |
| Admin (Permisos, Tools, Contenido), Cerebro, Equipo | 🟡 | adaptadas a celular (2.2); el mock cubre parte desde 2.8. ⚠ sin verificar rediseño propio |

### D.2 Leverage (detalle en `CONTEXTO.backup.md`, sección [2], "Bitácora")

| Vista (`view.type`) | Estado | Archivo JS tocado | Notas |
|---|---|---|---|
| Base + barra lateral | ✅ | 01 (`renderSide`), `index.html` | Bandejas: Tu equipo, Ventas, Herramientas, Gestión; riel (`localStorage.sbRiel`); celular ≤760 cajón. **Desde el 28/11 solo navega** |
| Arriba a la derecha (migas, piloto, modo, perfil) | ✅ | 01 (`renderArriba`, `perfilHtml`, `migasHtml`), `index.html` (`#lv-top`) | 28/11. Menú: Mi cuenta, Configuración, Tu navegador, sesión de Claude. ⚠ `POST /claude/salir` no existe en el server real |
| `tablero` | ✅ | 01 (`tableroHtml`, `.tb2-*`) | 28/11: estado sin aros, caja "Asistente, …" con selector de agente (va a la Bandeja), métricas propuestas aparte, cápsula Hoy · Programados · Historial |
| `historial` (Programados / Historial) | ✅ | 01 (`programadosHtml`, `historialListaHtml`) | 28/11: pestañas aparte; Programados pausa/reanuda rutinas; Historial con Hoy, Ayer, 7 y 30 días y Todo |
| `bandeja` + `agent` (chat) + `ceo` | ✅ | 01 (`renderPanel`), 03, 12-estado | 28/11: sin panel fijo; Archivos / Actividad / Ficha en un panel al costado sin cerrar el chat; ficha editable ahí |
| `equipo` | ✅ | 04 (`equipoHtml`, `.eq2`) | 28/11: organigrama por áreas (sin constelación), credencial del mismo alto, "Lo último que se dijeron" abajo; filtros por estado |
| `dms` (Ventas: Bandeja/Reporte/Contactos/Automatizaciones) | ✅ | 08 (`ventasModos`, `.vt-cab`) | el celular de vista previa queda azul Instagram a propósito |
| `auto` (lista de automatizaciones) | ✅ | solo CSS | |
| Editor de flujos de automatización (`.aeditor`) | ⬜ | — | sin estilos en `atv.css` (verificado) |
| `contenido` | ✅ | 08-z (`contenidoHtml`) | |
| `biblioteca` | ✅ | solo CSS | Historias/Reels como carpetas de cartón |
| Swipes (`swipesHtml` en 06) | ⬜ | — | sin estilos en `atv.css` (verificado) |
| `roadmap` | ✅ | 02 (`roadmapHtml` = lista, `proyectoHtml` = un proyecto) | 28/11: **varios proyectos** (pantalla "Tus proyectos" + terminados + nuevo proyecto); dentro, riel de hitos + hito entero; cierre cuando se aprueba el último hito. ⚠ El server real tiene un solo `roadmap` |
| `carpeta` (Embudos/Negocio) | ✅ | solo CSS | |
| Visor de archivos (`.filepanel`) | ✅ | solo CSS | |
| Ficha del agente (modal `.ocard`) | ✅ | solo CSS | |
| `tickets`, `rutinas`, `uso`, `decisiones`, `actividad` | ✅ | 11 (`data-vista`) | |
| `ajustes` (8 secciones) | ✅ | solo CSS | Conexiones: ⚠ datos del mock limitados |
| `juan` (Juan IA) | ✅ | 02 (`preguntasDeJuan`, `.jpregs`) | "Juan habla primero" + charla como cuaderno |
| `classroom` (escritorio del equipo) | ✅ | 09 (`.cls-cab`) | Consultas / Responder / Piloto |
| `onboarding` (primeros pasos) | ⬜ | — | `atv.css` solo oculta la barra lateral ahí (líneas 65–66); la pantalla sigue con el diseño viejo |
| Navegador lateral (`#dock`, Electron) | ⚠ sin verificar | — | solo existe en la app real |

---

## E. Trabajo realizado

### E.1 Implementado (en código)

- **Classroom** — todo commiteado y pusheado en `prueba-v1`. Últimos commits:
  `b6e7fc6` login Lightfall + modo oscuro, módulos como carpetas, carpetas del equipo centradas y arrastrables, Mi cuenta
  más limpia · `2fc67b4` carpetas del equipo rediseñadas y en mobile · `cee4212` feedback del superior (perfil arriba,
  buscador, migas, avance de clases) · `62c43cb` progreso en vivo, cajón mobile · `bbc34da` branding 2026.
  Lista detallada por tanda: `CONTEXTO.backup.md` [1] §2.1–2.10.
- **Leverage** — git local, árbol limpio:
  `c718430` estado original + mock → `39d3c4b` base y barra lateral → `159950c` Tablero → `4afed3d` nota →
  `19506e7` Bandeja y chat → `41b8fed` Equipo → `5e60f74` Ventas y Contenido → `1584f42` Biblioteca y Roadmap →
  `8bd1c5a` Gestión y Configuración → `b2ce3e2` Juan IA y Classroom → `1402881` Repaso general →
  `fbf673a` **Tu equipo, segunda vuelta** (28/11; detalle en `ATV-LEVERAGE/CONTEXTO.md`, bitácora).
  - **Archivos de entrega** (`git diff --name-only c718430 -- ui`, verificado el 28/11): `ui/atv.css` (nuevo),
    `ui/fonts/HelveticaNowDisplay-Medium.otf` y `-Regular.otf` (nuevos), `ui/index.html`, `ui/app.css`,
    `ui/app/01-paneles-y-tablero.js`, `02-chats-juan-roadmap.js`, `03-bandeja.js`, `04-onboarding-carpeta-equipo.js`,
    `08-dms-y-contactos.js`, **`08-y-oportunidades.js` (nuevo)**, `08-z-contenido.js`, `09-classroom.js`, `11-pintar.js`, `12-estado-y-envio.js`, `12-voz.js`.
  - **Datos que la interfaz lee y el server real puede no mandar** (⚠ sin verificar; si faltan, la pantalla se arma igual):
    `requests[].decididoAt`, `requests[].porPiloto`, `requests[].tareaRoadmap`, `state.corridas` (rutinas que corrieron),
    `roadmap.meta` y en cada paso `inicio`, `resultado`, `notas`. Ruta nueva: `POST /claude/salir`.
  - **Mock de "Tu equipo"** (`mock/equipo.mjs`, no se entrega): simula al equipo y guarda en `mock/.guardado.json`
    (borrarlo o `POST /mock/reiniciar` para volver a cero).
  - Cambios de `app.css`: colores a variables (`#1351C2` → `var(--acento)`, `rgba(19,81,194,x)` →
    `rgba(var(--acento-rgb),x)`, `#FF2518`/`#F65046` → `var(--rojo)`, `#B40210` → `var(--rojo-texto)`).
  - `index.html`: link a `atv.css`, `<aside class="side sb" id="side">`, `<header class="sb-movil" id="sb-movil">`,
    `<div class="sb-fondo" id="sb-fondo">`.
- `resumen.md`, `CONTEXTO.backup.md` y este `CONTEXTO.md` en la raíz.

### E.2 Solo conversado / no implementado

- Estrategia para trabajar con datos reales sin tocar el cerebro: **prototipo con mock + contrato de datos por
  pantalla**, una **clave de staging de solo lectura**, y una "**cáscara**" de Juan IA (UI que se conecta después).
  Nada de esto existe en código.
- Versión en lista del Roadmap para el celular (se evaluó; hoy se arrastra).
- Sumar Tools/Roadmap al menú del equipo del Classroom.
- Reubicar el anillo "87 días" (Cuenta o Roadmap).

---

## F. Pendientes (con prioridad)

| Prio | Pendiente | Depende de | Archivos |
|---|---|---|---|
| 1 | **Armar el paquete de entrega de Leverage** (copiar los archivos de E.1 con la misma estructura de carpetas, sin `mock/`, `package.json`, `CONTEXTO.md`, `.claude/`, `.gitignore`) | OK del usuario | lista de `git diff --name-only c718430 -- ui` |
| 1 | **Probar Leverage en la app real** (Electron + servidor local): botones de ventana en Mac (`.desktop`), navegador del costado (`#dock`), datos reales | ATV (no tenemos la app) | — ⚠ sin verificar |
| 1 | Confirmar con ATV la ruta para **cerrar la sesión de Claude** (hoy `POST /claude/salir`, inventada) y si el server manda `decididoAt`, `porPiloto`, `tareaRoadmap` y `corridas` | ATV | `ui/app/01-paneles-y-tablero.js` |
| 1 | **Roadmap con varios proyectos**: el server real tiene que mandar `state.roadmaps` (con `id` por proyecto), aceptar `roadmap: <id>` en las acciones `/roadmap/*` y sumar `POST /roadmap/nuevo` | ATV | `ui/app/02-chats-juan-roadmap.js` |
| 2 | Rediseñar **onboarding / primeros pasos** de Leverage | — | `ui/app/04-onboarding-carpeta-equipo.js`, `ui/atv.css` |
| 2 | Rediseñar **editor de flujos de automatización** (`.aeditor`) | — | `ui/app/07-automatizaciones.js`, `ui/atv.css` |
| 2 | Rediseñar **Swipes** | — | `ui/app/06-biblioteca-y-actividad.js`, `ui/atv.css` |
| 2 | Esperar y aplicar **feedback** de ATV / superior sobre Leverage | entrega | — |
| 2 | Classroom: **ajustes del chat "lo del Discord"** (pedido del superior, sin detalle escrito) | detalle del pedido ⚠ | `MensajesPage.jsx`, `Conversacion.jsx`, `styles/mensajes.css` |
| 3 | Classroom: revisar en pantalla la barra lateral del **coach** y del **cliente** con bandejas | — | `Sidebar.jsx`, `sidebar.css` |
| 3 | Classroom: decidir si se borran `Escritorio.jsx` / `EscritorioContext.jsx` (todavía los leen `App.jsx`, `AppHeader.jsx`, `MensajesPage.jsx` vía `useEscritorio()`, que da `null` — verificado) | decisión | `components/mac/Escritorio.jsx`, `context/EscritorioContext.jsx` |
| 3 | Classroom: Tools/Roadmap en el menú del equipo (grupo "General") | decisión | `Sidebar.jsx` |
| 3 | Classroom: reubicar `AnilloPrograma` ("87 días") — sigue en `Hoy.jsx` (verificado) | decisión | `components/inicio/Hoy.jsx`, `inicio.css` (`.in-anillo`) |
| 3 | Leverage: limpiar el código muerto del roadmap viejo (arrastre y zoom de `#rmap`, `rmAltos`) y del pie de la barra (`.sb-pie` en `atv.css`) | — | `02-chats-juan-roadmap.js`, `11-pintar.js`, `atv.css` |
| 4 | Classroom: 6 vulnerabilidades "high" de `npm ci`; warning lint `only-export-components` en `Hoy.jsx` (`useHoy`, línea 38 — verificado) | — | `frontend/package.json`, `Hoy.jsx` |
| 4 | Ideas menores: alinear título del Inicio con el campo (una línea en `inicio.css`); comportamiento del título al buscar en celular (`setArriba`, `--in-arriba`) | decisión | `InicioPage.jsx`, `inicio.css` |
| — | Estrategia de datos reales (mock + contrato, clave de staging, cáscara de Juan IA) | ATV | — |

---

## G.0 TRABAJO EN CURSO (pedido del 28/11 · "5. Ventas / 5.2 Contenido / 6. Funcionalidad integral")

> Se actualiza después de **cada** cambio (la cuenta se queda sin cupo). Si retomás, seguí desde el primer ⬜.
> El pedido completo (texto del usuario) está resumido acá; las reglas de siempre (H, I) siguen valiendo.

- **5.1 Ventas** (vista `dms`, `ui/app/08-dms-y-contactos.js`, mock `mock/ventas.mjs`): convertirla en un "centro de
  operaciones comerciales" que no parezca la Bandeja: (1) resumen con oportunidades activas, pendientes de seguimiento,
  llamadas agendadas, asistencias, ventas y conversión, que filtran al tocarlos; (2) oportunidades como **pipeline por
  etapa** (y vista de lista compacta) con nombre/foto, canal, estado, última interacción, próxima acción, estado de llamada
  y aviso de atención; (3) **detalle** al elegir una: "Abrir en Instagram", "Revisar este seteo", estados de llamada
  (Agendó / Asistió / No asistió / Sin llamada…), historial, la charla como algo secundario, cambiar estado. Filtros
  (Todos, Calificados, Sin leer, Solicitudes…) dentro de **un botón de filtros** con indicador de activos y "Limpiar".
  Todo funcional y persistente en el mock; los indicadores y el pipeline se actualizan al cambiar estados.
- **5.2 Contenido** (vista `contenido`, `ui/app/08-z-contenido.js`, mock `/ig/vista`): misma información, mejor jerarquía:
  resumen estratégico → **embudo TOFU (Atracción y descubrimiento) / MOFU (Consideración y confianza) / BOFU (Conversión y
  venta)** interactivo, con explicación corta y desequilibrios → **secuencias** (nombre, objetivo, estado, progreso, pasos,
  próxima acción; se expanden; estados de cada contenido). Todo funcional.
- **6. Global**: toda la app 100 % funcional en el mock (botones, filtros, formularios, modales), con persistencia, estados
  vacíos, confirmaciones y errores; distinguir lo simulado de lo real.

Estado:
- ✅ 5.1 Ventas (28/11) — pestaña **Oportunidades** (antes "Bandeja") en `ui/app/08-y-oportunidades.js` (**archivo nuevo, va en la entrega**) + estilos `.op-*` al final de `atv.css`. Resumen de 6 cifras (5 filtran al tocarlas), pipeline por etapa (Nuevos, Conversando, Propuesta, Llamada, Clientes, Descartados) o lista compacta, detalle con siguiente paso, etapa, llamada (Sin llamada/Agendó/Asistió/No asistió/Cerró), canal, calificación, historial + notas, "Abrir en Instagram", "Revisar este seteo" y la charla plegada (con respuesta por DM). Filtros en un solo botón (Mostrar + Canal) con chips y Limpiar. En `08-dms-y-contactos.js`: el modo bandeja pinta `oportunidadesHtml()` (la vieja `dmsBandejaHtml` quedó sin usar) y `abrirDms` carga contactos. Mock: `mock/comercial.mjs` (st.ventas; rutas /ig/*; `POST /ig/etapa` **no existe en el server real ⚠**). Probado PC y celular, claro, sin errores.
- ✅ 5.2 Contenido (28/11) — en `ui/app/08-z-contenido.js` (al final: `ctnEmbudoEstrategia`, `ctnSecuencias2`, `ctnProximo`) + estilos `.ctn-n`, `.ctn-et2`, `.ctn-sq`, `.ctn-pasos` al final de `atv.css`. Tres niveles: **Resumen** (los números de ventas del contenido, lo que falta leer y "Lo que se ve"), **Tu embudo de contenido** (barra de reparto TOFU/MOFU/BOFU + tres etapas encastradas con nombre claro — Atracción y descubrimiento / Consideración y confianza / Conversión y venta —, explicación, piezas, %, vistas, chats y calificados; tocar una la elige, muestra sus piezas y filtra; avisos de desequilibrio; el cuadro por dolor quedó en "Ver el contenido por dolor y etapa") y **Secuencias** (fila corta con objetivo, estado, progreso publicadas/total y próximo paso; se abre y muestra los pasos en orden con su estado y acciones: Pedírsela al Guionista, Programar, Publicar ahora, Volver a pendiente). Reels y el detalle de cada pieza siguen igual. La vieja `ctnSecuencias` quedó sin usar. Probado en PC, sin errores.
- 🟡 6. Global (28/11) — **hecho**: `mock/general.mjs` (persistente, `VERSION_DATOS` = 5) para Tickets (crear: el responsable lo toma y deja nota; cambiar estado), Configuración (dueño, horario libre, no contactar, agentes simultáneos, objetivo, cupo de gasto, claves, software, Píxel, Importar), Lo aprendido y skills, Biblioteca (material y guías), Automatizaciones (crear, prender/apagar, disparo, editar cajas, borrar, pedir al Setter, números por caja y contactos que entraron — antes el editor se rompía al abrir una), Juan IA (frenar y borrar), descartar pedidos; soporte, teléfono y sync de Instagram simulados. **Recorrido automático**: las 18 vistas, las 16 secciones de Configuración y los 3 modos de Ventas abren sin errores de consola. Probado a mano: crear ticket, guardar empresa, no contactar, horario libre, prender/apagar automatización, contactos de la automatización. **Falta (⬜)**: probar a mano onboarding y carpetas de clientes (`/clientes/*`), Conexiones (Composio, MCP, Instagram), navegador y Chrome de los agentes, teléfono, licencia y Jeremy; marcar acción por acción qué es simulado. **Ya hecho**: el server del mock inyecta en `index.html` un aviso fijo arriba al centro "Demo · datos de prueba · las acciones hacia afuera se simulan" (solo en el mock, no está en `ui/`, no llega a la app real).


## G. Dónde quedamos exactamente

- **Classroom**: `prueba-v1` @ `b6e7fc6`, árbol limpio, al día con `origin` (verificado con `git fetch`). Quieto.
- **Leverage**: git local @ el último commit (`git log -1`; 28/11: "Roadmap con varios proyectos"), árbol limpio. Todas las vistas principales rediseñadas y
  recorridas sin errores de consola ni desborde horizontal en el celular. **No se entregó** y **no se probó en la app real**.
- Pedido en curso (28/11): "5. Ventas / 5.2 Contenido / 6. Funcionalidad integral" — ver **G.0** (Ventas y Contenido ✅; global 🟡 con lo que falta).
- Pedido anterior cumplido (28/11): "Modificaciones del sistema — Tu equipo" (perfil arriba a la derecha, Tablero,
  Programados/Historial, panel del agente en la Bandeja, Equipo, Roadmap y todo funcionando con el mock persistente).
- **Primera acción al retomar**:
  1. Leer este archivo completo (y `CONTEXTO.backup.md` si hace falta el detalle fino).
  2. `cd ATV-LEVERAGE; git status; git log --oneline -3` para confirmar el último commit limpio.
  3. Levantar `npm run dev:mock` en `ATV-LEVERAGE` (5180) y mirar el Tablero.
  4. Preguntarle al usuario si arma el **paquete de entrega** (prio 1) o sigue con onboarding / editor de flujos / Swipes.

---

## H. Decisiones y restricciones

- **El cerebro de la app no se toca**: ni el backend del Classroom (`backend/`), ni el repo `cerebro-productos-digitales`,
  ni el servidor de Leverage (que además no tenemos). En la otra PC Claude intentó subir contexto al cerebro por error:
  no repetirlo.
- **Classroom queda quieto** en `prueba-v1`; el trabajo nuevo es en Leverage salvo pedido explícito.
- **Leverage: solo interfaz.** La entrega es **devolver los archivos tocados de `ui/` con la misma estructura**. ATV los prueba.
- El rediseño de Leverage va **concentrado en `ui/atv.css`** (cargado después de `app.css`); los cambios de JS son mínimos y
  solo de presentación. Para ganar a reglas `html[data-theme="dark"] …` de `app.css`, usar `html .app …` / `html .bw …`.
- Se unificó Leverage con el Classroom **pero conservando su ritmo más denso de "consola"**.
- Sin animaciones de entrada en Leverage (repintado constante); las continuas se atan al reloj (`startTime = 0`).
- Nombres que no deben chocar: la raíz del Equipo es **`.eqm`** (no `.eq`, choca con `.cls-msg.eq`); la sección del
  Tablero es `vivo` (no `tb2-curso`).
- Classroom: estilos por página con `html .xx-root`; sin `!important`; los efectos de React Bits se copian a mano (sin shadcn).
- Commit/push **solo cuando el usuario lo pide**, y antes **actualizar el CONTEXTO**.
- Las skills de diseño (`ATV-CLASSROOM/.claude/skills/`: emilkowalski/skills, taste-skill) están **solo en la PC
  original**, excluidas de git con `.git/info/exclude`. En otra PC/cuenta no van a estar.
- Privacidad: no compartir el email ni datos personales del usuario en servicios externos.

---

## I. Preferencias del usuario

- Español rioplatense; textos de la app en voseo.
- Diseño **llamativo e innovador, que no parezca hecho con IA**; referencias **brasileñas**; "simple y útil, no cargado".
- UX/UI básico impecable: aire arriba, nada tirado a un costado, tamaños proporcionados en monitores grandes
  (prueba en 1920×993), nada que salte al interactuar.
- **Siempre verificar en PC, tablet y celular, en claro y oscuro**, y mostrar prueba (capturas).
- Revisa con capturas marcadas; si dice que algo "está bien", **no se toca**.
- Trabaja "de a poco y muy preciso": varios pedidos por mensaje, cada uno verificado; avanza sección por sección.
- Le gusta que se investigue en internet para innovar (ej. Equipo, Classroom de Leverage).
- Prefiere recomendaciones concretas antes que listas de opciones.

---

## J. Roadmap

1. **Entrega de Leverage** → paquete de `ui/` → ATV prueba en la app real → feedback.
2. **Completar Leverage**: onboarding, editor de flujos, Swipes; ajustes que vengan del feedback (incluido lo que falle en Electron).
3. **Classroom (cuando se retome)**: chat "lo del Discord", revisión de barras de coach/cliente, limpieza de
   `Escritorio*`, menú del equipo, anillo "87 días", dependencias y lint.
4. **Datos reales** (si ATV lo habilita): contrato de datos por pantalla, clave de staging de solo lectura, cáscara de Juan IA.

---

## K. Instrucciones para el próximo Claude

1. **Leé este archivo entero antes de tocar nada.** Para el detalle fino de cada tanda: `CONTEXTO.backup.md`.
2. Trabajá en `D:\Landings - Copy\ATV\ATV-LEVERAGE` salvo que el usuario pida el Classroom.
3. No toques backend, cerebro ni servidor. En Leverage, poné el diseño en `ui/atv.css` y tocá JS solo para presentación.
4. Al terminar cada cambio: recorrer la vista en el mock en 1440, tablet (768) y celular (375), claro y oscuro; revisar
   consola y desborde horizontal; mostrar captura. Si cambiaste `mock/`, reiniciá el server.
5. Leverage: commit local por tanda (estilo de mensaje en español, como los anteriores). Classroom: commit/push solo si el
   usuario lo pide, después de actualizar el CONTEXTO, con `npx oxlint` y `npx vite build` pasando.
6. Mantené este `CONTEXTO.md` al día (estado en D, pendientes en F, dónde quedamos en G).
7. Trampas conocidas:
   - El panel de vista previa de Claude, si está oculto, anima a ~1 cuadro por segundo: la píldora o el haz pueden salir a mitad de camino en las capturas. No es un bug.
   - En Bash, los heredocs con comillas o template literals fallan y `node -e` rompe `\n` en las regex: editá con las herramientas de edición o con un archivo temporal.
   - En el mock del Classroom los datos viven en memoria: al recargar vuelven los "sin leer".
8. No inventes: lo marcado ⚠ no se pudo verificar desde acá (app real de Leverage, backend real, detalle de "lo del Discord").
