# CONTEXTO.md — Traspaso del proyecto ATV (Classroom + Leverage)

> Documento de traspaso consolidado. Escrito el **2026-11-27** para seguir el trabajo desde otra cuenta de Claude
> sin perder contexto. Reemplaza como punto de entrada a los dos CONTEXTO anteriores, que **siguen en su lugar**
> (`ATV-CLASSROOM/.claude/CONTEXTO.md` y `ATV-LEVERAGE/CONTEXTO.md`) y están copiados literalmente en
> `CONTEXTO.backup.md` (esta misma carpeta). Si algo de acá choca con esos archivos, manda el código; si algo no se
> pudo verificar, está marcado con **⚠ sin verificar**.
>
> Este documento no contiene contraseñas, tokens ni claves: solo nombres de variables de entorno.

---

## U. Tanda 02/12 — El Tablero pasa de "máquina de trabajo" a OFICINA 3D · LEER PRIMERO

Pedido: rediseñar por completo la vista 3D de **Tu equipo → Tablero**. Deja de ser una fábrica y pasa a ser una
**oficina corporativa en maqueta** (isométrica, abierta arriba, como casa de muñecas). Es **solo un cambio visual**: por
debajo siguen los mismos datos, los mismos eventos y el mismo mock. Estado: 🟡 **hecho y probado en el mock
(`npm run dev:mock`)**; falta probarlo en la app real (Electron) y en un celular de verdad. **Nada subido** (sin commit ni
push: lo decide el dueño). Punto de recuperación local: rama **`respaldo/antes-oficina`** (= `f5308d3`, antes de tocar).

### U.1 De fábrica a oficina: qué quedó viejo
- `f5308d3` ("de fábrica a oficina…") solo había cambiado la piel de la máquina (pasillos alfombrados, plantas) y no estaba
  en este CONTEXTO. Esta tanda la **reemplaza entera**.
- Quedan **obsoletas** las decisiones de T.3, T.4, T.7, T.8 y T.10 sobre la escena: cintas transportadoras, estaciones
  en fila, engranajes, hologramas, "Por áreas", "Desde arriba", íconos flotantes por estación. Lo que sigue valiendo de
  T: el panel de la derecha, el resumen de arriba, los controles, el modelo (`maquinaModelo()`), la lista sin 3D.
- **Borrado:** `ui/maquina/escena.js` (la máquina, 1768 líneas). Queda en la rama `respaldo/antes-oficina` y en el
  historial. Nadie más lo importaba.

### U.2 Plano de la oficina y equivalencias con lo real
Una grilla de 3×3 (`ui/oficina/plano.js`), compacta y conectada, con pasillos de 0,75 m:

| Fila | Izquierda | Centro | Derecha |
|---|---|---|---|
| Fondo | Sala de inteligencia de **Juan IA** (vidriada) | Sala del **Roadmap** (vidriada) | Sala de aprobaciones **Esperan tu OK** (vidriada) |
| Medio | Área 1 (**Marketing**) | **Mesa central del Asistente** | Área 2 (**Ventas**) |
| Frente | Área 3 (**Contenido**) | Área 4 (**Ops y Sistemas**) | **Entregables** (vidriada) |

- El pedido decía Marketing, Ventas, **Clientes** y Sistemas. En los datos **no existe "Clientes"**: las áreas reales
  son Marketing, Ventas, Contenido y Ops y Sistemas, y esas se dibujan. No se inventó ningún agente: cada área tiene
  sus agentes reales en su escritorio (dos filas enfrentadas).
- Si un día hay más de 4 áreas, el plano agrega columnas a la izquierda solo; una celda vacía se llena con un living.
- Las paredes altas están atrás y a la izquierda; adelante y a la derecha son zócalos bajos: la cámara siempre mira por
  el lado abierto.

### U.3 Qué se ve en cada sala (todo sale de datos reales)
- **Juan IA:** dos pantallas, el logo oficial (`ui/juan-ia.svg`) en una placa y mesa redonda. Se "enciende" (pantallas
  rojas, logo brillante, luz) **solo** cuando Juan está procesando de verdad (`activa` del modelo).
- **Asistente:** escritorio curvo con 3 monitores, alfombra redonda y un tótem con "repartidos hoy". El Asistente gira
  hacia el área a la que le acaba de dar trabajo (`apuntaA`).
- **Áreas:** escritorios, sillas, monitores con renglones abstractos, lámpara y la placa con el ícono del área. El color
  del área va solo como acento (filo de la alfombra, luz del pecho, placa).
- **Esperan tu OK:** mesa de reunión con 6 sillas, una **carpeta roja por pedido pendiente**, pantalla con el número
  real (roja si hay algo) y umbral rojo en la puerta. Lo rechazado va al mueble del costado.
- **Entregables:** estantería con casilleros (una hoja por entrega de hoy) y mostrador con la pantalla "entregas hoy".
- **Roadmap:** pizarra dibujada con el proyecto, el % de tareas, la barra y los hitos reales (`hitosLista`: lleno =
  aprobado, rojo = en curso, vacío = por hacer). Mesa alta con banquetas.

### U.4 Agentes y estados (sin estados nuevos)
Los mismos robots de antes, ahora **sentados en su puesto**. La pose sale del estado real y cada estado se distingue
por forma, no solo por color (pastilla con dibujo al lado del nombre):

| Estado | Pose | Pantalla | Pastilla |
|---|---|---|---|
| Trabajando | teclea, inclinado | renglones que corren, color del área | 3 barras |
| Te necesita | levanta la mano + alfiler rojo arriba | "pide" | mano roja (siempre visible) |
| En fila | derecho, manos quietas | en reposo | reloj |
| Dormido | cabeza baja | apagada | z |
| Disponible | recostado, mira alrededor | en reposo | (sin pastilla) |

Tareas en paralelo se ven en paralelo: cada agente ocupado tiene su línea y su carpeta en su escritorio.

### U.5 Comunicación en lugar de cintas
- Líneas finas de puntos en arco entre puestos (Asistente → escritorio del agente; agente → aprobaciones en rojo;
  Juan → aprobaciones; aprobaciones → entregables), con pulsos que viajan. Aparecen y se apagan con el tráfico real: sin
  trabajo **no hay líneas**.
- Documentos que viajan: carpeta = tarea sobre un escritorio (roja = espera tu OK); hoja = entregado.
- **Seguir una tarea:** se marca solo su camino, su responsable (con nombre) y su sala; lo demás se aquieta (menos
  puntos, sin pulsos, figuras más lentas) **sin ocultarse**. La cámara la acompaña paneando.

### U.6 Cámara
- **General:** toda la oficina en cuadro, calculada (no distancias fijas): búsqueda binaria de la distancia con los
  márgenes reales en píxeles (abajo la barra de controles, arriba "Cómo leerla" cuando está arriba).
- **Interna:** la misma oficina más cerca, centrada en la mesa del Asistente, con nombres, pastillas y tarea de cada
  puesto.
- **Vista general / De costado** (el botón de la pantallita): alta o más baja.
- **Tocar un agente o una sala** (o elegirlo en "Ir a…"): vuelo suave hasta ahí, con el mismo panel de siempre. Lo
  enfocado queda en la parte que **no tapa el panel** (a la derecha en PC, abajo en el celular).
- Giro limitado al lado abierto; el paneo no se va fuera de la oficina. En vertical (celular) se mira desde el
  costado derecho.
- **Pantalla completa:** recalcula cámara y proporción. **Pausa:** frena solo la animación (los datos siguen).
- Con "reducir movimiento" del sistema: sin vuelos (salta) y se dibuja solo cuando algo cambia.

### U.7 Controles (todos siguen andando)
Pedido al Asistente desde "¿Qué necesitás hoy?", Hoy / Programados / Historial, contadores, Nombres, General / Interna,
vista de cámara, **Ir a…** (nuevo: salas y agentes), Seguir una tarea, pausa, pantalla completa y **"Cómo leerla"
reescrita para la oficina** (salas, agentes con sus pastillas, lo que se mueve). El cambio de tema claro/oscuro no
reinicia nada (misma escena, misma selección). Nombres y la leyenda se recuerdan al recargar (como antes).

### U.8 Equivalencias máquina → oficina
| Máquina (antes) | Oficina (ahora) |
|---|---|
| Estación de Juan IA | Sala de inteligencia de Juan IA |
| Estación del Asistente | Mesa central del Asistente (con tótem "repartidos hoy") |
| Estaciones por área | Áreas con escritorios y sus agentes sentados |
| Estación de control ("Espera tu OK") | Sala de aprobaciones "Esperan tu OK" (carpetas rojas, pantalla, umbral) |
| Salida / entregas | Sala de Entregables (estantería + mostrador) |
| Pizarra del Roadmap | Sala del Roadmap (pizarra con hitos reales) |
| Cintas transportadoras | Líneas de puntos y pulsos entre puestos (solo con tráfico) |
| Paquetes sobre la cinta | Carpetas y hojas que viajan y quedan en el escritorio o la estantería |
| Figuras de pie en la estación | Las mismas figuras, sentadas, con pose por estado |
| Engranajes / hologramas | (fuera) |
| "Por áreas" / "Desde arriba" | General / Interna + Vista general / De costado |
| Clic en estación o paquete | Clic en sala, agente o documento (mismo panel) + vuelo de cámara |
| Seguir una tarea | Igual, con camino marcado y el resto aquietado |
| Lista sin WebGL | Igual ("Este navegador no puede mostrar la oficina en 3D…") |
| Guía "Cómo leer la máquina" | "Cómo leer la oficina" |

### U.9 Archivos
- **Nuevos — `ui/oficina/`** (cada uno una sola cosa; 2686 líneas en total):
  - `escena.js`: arma todo, el bucle, la selección (raycast) y la API (la misma que la máquina; también se exporta como
    `crearMaquina`).
  - `plano.js`: la grilla y los puestos. `paleta.js`: temas claro/oscuro, materiales, geometrías y texturas compartidas.
  - `construccion.js`: losa, paredes, vidrios y muebles (por lotes instanciados). `salas.js`: cada sala.
  - `agentes.js`: figuras, poses y carteles de cada agente. `comunicacion.js`: líneas, pulsos y documentos.
  - `carteles.js`: rótulos sin encimarse. `camara.js`: encuadres, vuelos y límites.
- **Tocados:** `ui/app/02-m-maquina.js` (textos de la oficina, "Cómo leer la oficina", "Ir a…", tocar = enfocar, panel
  que no tapa lo enfocado, globito que no queda viejo), `ui/ds-maquina.css` (pastillas de estado, "Ir a…", anchos en
  notebook chica), `mock/server.mjs` (variable `MOCK_GUARDADO` opcional para probar en otro puerto sin tocar los datos
  del :5180; sin ella todo es igual que antes).
- **Borrado:** `ui/maquina/escena.js`.
- Reusados sin cambios: Three.js r181 (`ui/vendor/three/`), `ui/juan-ia.svg`, el modelo, el panel, la lista sin 3D.

### U.10 Rendimiento (medido igual antes y después)
Edge headless silenciado, mock, mismo medidor (cuenta las llamadas de dibujo de WebGL):

| | Máquina (antes) | Oficina (después) |
|---|---|---|
| PC 1440×900: llamadas de dibujo por cuadro | ~650 | **~285** |
| PC 1440×900: triángulos por cuadro | ~234 mil | **~160 mil** |
| Celular 390×844: llamadas por cuadro | ~415 | **~283** |
| Celular 390×844: triángulos por cuadro | ~141 mil | ~147 mil |
| Arranque hasta el primer cuadro | ~7,2 s | **~5,5 s** |
| Memoria JS | 14,4 MB | 13,8 MB |

Cómo: muebles por lotes (`InstancedMesh`), geometrías y materiales compartidos, líneas y pulsos en 2 dibujos, sombras
solo en PC y solo se recalculan al armar, nitidez que baja sola si cuesta, sin dibujar cuando no hay cambios (20 cuadros
por segundo en reposo, nada en pausa), se frena si la pestaña o el Tablero no se ve, libera todo al salir (probado 6
veces adentro y afuera: un solo lienzo, la memoria no crece de forma apreciable) y si se pierde WebGL pasa a la lista.

### U.11 Pruebas hechas (mock en :5182 con datos aparte, Edge headless silenciado)
- ✅ Pedido al Asistente → reparto (la línea Asistente → área aparece; contador "trabajando" sube).
- ✅ Varios agentes trabajando a la vez (2 y 3 en paralelo, cada uno con su línea y carpeta).
- ✅ Tocar la sala de aprobaciones y un agente en la oficina (raycast real, mouse y dedo); "Ir a…".
- ✅ Aprobar (Esperan tu OK 11 → 10, Entregables 3 → 4) y rechazar (11 → 10, aparece 1 rechazado). Se aprueba y se
  rechaza donde siempre (Bandeja / tarjeta del pedido, con "Revisar y decidir" desde el panel).
- ✅ Entregables: la sala, un entregable y "Ver entregable" abre el archivo. Roadmap: la sala y un proyecto lleva al
  Roadmap.
- ✅ Seguir una tarea, Interna, Nombres (sin encimarse), pausa (llegan datos nuevos y no se mueve), pantalla completa y
  Esc, tema oscuro sin reiniciar, Hoy / Programados / Historial (se libera y se vuelve a armar), recargar (se recuerdan
  Nombres y la leyenda), "Cómo leerla" (abrir y elegir una sala desde ahí), sin WebGL (lista), reducir movimiento.
- ✅ Tamaños: 1440×900, 1280×720, 1024×768 (oscuro), 768×1024 (tablet), 390×844, 390×664, 320×568. Sin scroll
  horizontal en ninguno. Sin errores en la consola.
- Arreglos que salieron de probar: tocar un agente no movía la cámara (ahora vuela y lo deja fuera del panel); el
  globito del mouse quedaba con el estado viejo; con el dedo se elegía el agente de al lado (ahora gana el más cercano
  en pantalla, hasta 24 px); al seguir una tarea no se veía el nombre del responsable; la esquina de la losa tocaba la
  barra de controles.

### U.12 Lo que NO se pudo probar
- La app real (Electron) y el backend real: solo el mock.
- Un celular o tablet de verdad: gestos reales (pellizcar, girar con dos dedos) y Safari. Se probó con toque emulado.
- Pantalla completa del navegador de verdad (en headless se prueba el modo de la página y Esc).
- Pantallas con densidad 2× en un equipo real, y GPUs lentas (los FPS de headless no son los de una notebook).
- Más de 4 áreas (el plano lo soporta, pero los datos de prueba tienen 4).

### U.12b Ajuste del dueño (02/12): carteles de las salas del fondo
Con "Nombres", el cartel de Juan IA tapaba el logo, el del Roadmap la pizarra y el de Esperan tu OK la pantalla. Ahora
van **por encima de la pared del fondo**: Juan IA arriba a la izquierda, Roadmap arriba de la pizarra, Esperan tu OK
arriba a la derecha (`salas.js`, `anclarArriba`). Si de cerca (Interna) no entran en cuadro, bajan a una segunda
ancla junto a su sala (`carteles.js`, `userData.anclas`); la de Juan IA queda a la derecha de las pantallas, sin tapar
el logo. Segunda vuelta (con la captura del dueño, ventana más baja): arriba de la pared nunca se corren hacia
abajo; si no entran, se pegan al borde de arriba del lienzo **solo si siguen por encima de la pared** (si no, recién ahí
bajan a la segunda ancla). Margen de la cámara: arriba 30 px (PC ancha) y abajo 84 px. Probado en General claro y oscuro
(1280×720, 1440×900, 1784×760, 1784×900), Interna y celular 390×844.

### U.12c Sala de Juan IA con cerebro 3D y oficina privada del dueño (03/12)
Pedido del dueño ("encará lo del cerebro y la oficina del dueño"). Solo esas dos salas; el Roadmap y los departamentos
no se tocaron. Sin cambios de funcionamiento: asignación, agentes, reglas de aprobación, mock, guardado, contadores y
controles siguen igual; no hay simulaciones propias (todo sale del modelo real).

**Juan IA** (`salas.js`, `juan`): se sacaron la mesa redonda y las tres sillas.
- **Cerebro** nuevo, procedural, sin archivos externos (`ui/oficina/cerebro.js`): dos hemisferios con circunvoluciones
  y surcos (ceros de un ruido Perlin propio con el espacio torcido), cisura de Silvio, surco central, cisura entre los
  hemisferios, lóbulo temporal, cerebelo con sus láminas y tronco. Grafito con barniz (MeshPhysicalMaterial, clearcoat),
  vías finas en los surcos y acentos rojos solo cuando hace falta. PC: ~185 mil triángulos (se arma en ~0,18 s);
  celular: ~47 mil (~0,06 s). Un solo material compartido; se libera con la sala.
- **Pedestal** de piedra clara (zócalo, columna que se afina y tapa de metal) con un **aro rojo fino** y un brillo en la
  tapa; el cerebro **flota** 9 cm arriba, de perfil hacia la cámara (en vertical/celular gira para seguir de perfil).
  Lo más grande que entra bajo el corte de la pared (1,55).
- **Luz**: un foco cenital propio sobre el cerebro (sin sombras: barato), más fuerte de noche.
- **Pantallas** (dos, con datos reales): izquierda "Análisis" (la consulta que está analizando, o "En espera · Sin
  consultas en curso"); derecha "Propuestas" (cuántos planes de Juan esperan tu OK, o "Nada pendiente"). El logo sigue.
- **Animación según el estado real** (`maquinaModelo`: `pensando`, `consultas`, `propuestas`):
  - reposo → flota despacio, gira apenas y respira un brillo muy suave en los surcos;
  - analizando (`activa`) → se encienden las vías y viajan pulsos del tronco a la corteza, el aro y el brillo del
    pedestal suben, las pantallas y el logo se iluminan;
  - comunicación → la línea y la carpeta de la propuesta salen del cerebro hacia Esperan tu OK (el sistema de
    comunicación de siempre: el ancla de la sala ahora es el cerebro);
  - al terminar (activa pasa de 1 a 0) → un destello breve y vuelta al reposo.
  - Con "movimiento reducido" queda quieto (no se dibuja si nada cambia); en pausa no avanza.
- Las carpetas de las consultas en curso se apoyan en el zócalo del pedestal, del lado de la cámara.

**Esperan tu OK → oficina privada del dueño** (`salas.js`, `control`): se sacaron la mesa de reunión y sus seis sillas.
- Escritorio ejecutivo de **nogal oscuro** (material nuevo `maderaEjec`) en diagonal, con cajonera de grafito, faldón,
  **dos monitores**, teclado, mouse, lámpara y plantita. **Sillón ejecutivo de cuero** (material nuevo `cuero`), vacío:
  es el lugar del dueño, no de un agente. Dos sillas de visita, biblioteca con libros en tonos neutros contra la pared,
  planta en el rincón, el aparador de lo rechazado y el umbral rojo de siempre. Nada dorado.
- **Pantalla de pared**: "Todo al día · Nada espera tu decisión" o el número grande en rojo con "decisión/decisiones
  pendientes".
- **Monitores**: el izquierdo lista hasta 4 pedidos que esperan tu OK (o "Todo al día"); el derecho, "Hoy": entregado,
  trabajando ahora y rechazado (todo del modelo).
- **Aviso**: un punto rojo que late despacio junto a la bandeja mientras algo espera. Las carpetas rojas se apilan en la
  bandeja del escritorio; las rechazadas siguen en el aparador.
- Aprobar y rechazar se siguen haciendo donde siempre (Bandeja/tarjeta) y la oficina se actualiza al instante.

**Cámara y selección**: tocar el cerebro o el escritorio elige la sala (el volumen invisible de siempre cubre todo el
modelo), abre el panel de siempre y la cámara se acerca **al cerebro / al escritorio** (`sala.foco`, usado por
`camaraA('estacion')` en `escena.js`). `posicionEnPantalla` de una sala con foco devuelve ese punto (solo pruebas).

**Modelo** (`ui/app/02-m-maquina.js`, solo se agregan campos derivados de lo que ya había): estación `juan` suma
`consultas` (hasta 3 títulos de lo que analiza) y `propuestas` (planes de Juan que esperan tu OK); estación `control`
suma `pendientes` (hasta 4 títulos) y `hoy` ({ entregadas, trabajando, rechazadas }). Textos de "Cómo leerla" de las dos
salas actualizados.

**Archivos**: nuevo `ui/oficina/cerebro.js`; tocados `ui/oficina/salas.js` (juan, control, pantallas de texto),
`ui/oficina/paleta.js` (`maderaEjec`, `cuero`, en claro y oscuro), `ui/oficina/escena.js` (pasa `movil`, `quieto` y
`retrato` a las salas; foco de sala) y `ui/app/02-m-maquina.js`. `M.mesaReunion` queda en `construccion.js` sin usar.
Sin assets externos ni dependencias nuevas.

**Pruebas** (mock :5182, Edge headless silenciado; capturas en `.pruebas-tmp/oficina/capturas/`, prefijos `c1`, `k`,
`j`, `d1`, `d2`, `m1`, `m2`, `s`, `sm`, `z1`–`z5`):
- Juan de verdad (mock): consulta "Armame un plan…" → `pensando` 1, pantalla "1 consulta", cerebro encendido → al
  terminar destello, la propuesta viaja y Esperan tu OK pasa de 6 a 7, pantalla derecha "1 propuesta espera tu OK".
- Flujo completo (`flujo.mjs`): pedido, reparto, aprobar (7 → 6, entregadas +1), seguir, Interna, Nombres, pausa,
  pantalla completa, tema, Hoy/Programados/Historial: todo OK. Rechazar (`resto.mjs`): 8 → 7, rechazados +1. Roadmap,
  leyenda, recarga (lo guardado sigue), 6 veces adentro y afuera (un solo lienzo, memoria estable): OK.
- Tocar cerebro y escritorio en la vista general (`salas2.mjs`), PC y celular: elige la sala y acerca. En celular, el
  toque sobre la bandeja elige la carpeta de arriba (los documentos tienen prioridad, como siempre).
- Tamaños: 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 390×664, 320×568; claro y oscuro; general, enfocado e
  Interna. Movimiento reducido: 0 dibujos en 2 s quieto.
- Rendimiento (General): PC ~306 llamadas y ~357 mil triángulos por cuadro (antes ~285 y ~160 mil; el cerebro suma
  ~185 mil); celular ~305 llamadas y ~204 mil. Arranque en este equipo headless: 6–7 s (antes ~5,5 s).

**No se pudo probar**: Electron, un celular o una GPU integrada de verdad (los triángulos del cerebro en PC son el
punto a mirar; si una notebook floja sufre, bajar `nivel` a 5 en `crearCerebro`), Safari real.

### U.12d Arrastrar mueve la oficina (03/12, pedido del dueño)
Antes, arrastrar con el botón izquierdo **giraba** la oficina, con tope: hacia un lado casi no se movía y hacia el otro
se iba de cuadro. Ahora (`escena.js`, OrbitControls):
- **Arrastrar (botón izquierdo / un dedo) mueve la oficina** sobre el piso, como correr una maqueta sobre la mesa
  (`mouseButtons.LEFT = PAN`, `touches.ONE = PAN`, `screenSpacePanning: false`).
- **Girar**: botón derecho o Ctrl + arrastrar; en el celular, dos dedos (que también acercan). Rueda o pellizco
  acercan como siempre. Los topes de giro y de paneo siguen: la oficina no se puede sacar de la pantalla.
- Cursor: mano abierta sobre la oficina, mano cerrada mientras se arrastra y dedo sobre un agente o un documento.
- Un clic o un toque sin arrastrar sigue eligiendo (sala, agente o carpeta); "General" vuelve al encuadre.
- "Cómo leerla" ahora dice: «arrastrá para mover la oficina · para girarla, botón derecho (en el celular, dos dedos)».
- Probado (`arrastre.mjs`, capturas `b`, `bm`, `e`, `f`): PC arrastrando 260 px la oficina acompaña al mouse; celular
  con el dedo igual; botón derecho gira; un arrastre exagerado queda frenado por el tope; tocar cerebro y escritorio
  sigue eligiendo sus salas. No probado en Electron ni con un trackpad de verdad. Si estás siguiendo una tarea, al
  soltar la cámara vuelve a acompañarla (como antes).

### U.12e Vista de arranque más de frente y más baja (03/12, captura del dueño)
El dueño mandó una captura en pantalla completa y pidió que se vea así por defecto. Cambios:
- `camara.js`: la vista de arranque ("De costado") pasa de `az 0.1, el 0.62` a **`az -0.04, el 0.38`** (casi de frente
  y baja). En vertical (celular) no baja de `el 0.76`, como antes: tan baja, la oficina se achataba.
- `escena.js`: ya no se reserva lugar arriba para los carteles (los puntos a 1,8 de alto): la oficina se ve más
  grande y los carteles se siguen acomodando solos (probado con "Nombres": ninguno se encima).
- **Arreglo**: al pasar a pantalla completa la cámara estaba en vuelo y el cambio de tamaño se ignoraba, así que la
  oficina quedaba chica (encuadrada para la ventana de antes). Ahora, si el vuelo va a una vista, su destino se
  recalcula con el tamaño nuevo (`reencajar`, `vuelo.esVista`).
- **Arreglo de selección**: con la cámara baja, el volumen invisible (1,6 de alto) de una sala de adelante tapaba el
  piso de la de atrás y se elegía la sala equivocada. Ahora gana la sala donde el rayo toca el piso; si toca fuera
  (pared del fondo, pantallas, cerebro), la más lejana que atravesó (`tocado` en `escena.js`).
- Pruebas: pantalla completa 1767×637 (igual a la captura), 1440×900, 1024×768, 390×844; Nombres, Interna; flujo
  completo (aprobar 15 → 14, entregadas +1), tocar Roadmap/Juan IA/Esperan tu OK, agente, seguir. En las pruebas
  `flujo.mjs` y `foco.mjs` se ajustó dónde se toca (el punto de una sala con foco ahora es su objeto principal).
- En PC 1440 (lienzo más alto que ancho de la oficina) queda aire arriba: es el ángulo pedido; "Vista general" sigue
  siendo la alta.

### U.13 Pendientes
- Probar en Electron y en un celular real antes de mostrarlo como terminado.
- En la tablet (768 px) el texto de ejemplo de "¿Qué necesitás hoy?" se corta en dos renglones: es del Tablero, no de la
  oficina (viene de antes); queda anotado.
- En 320 px las manos rojas de "Te necesita" se ven grandes respecto de la oficina chiquita (a propósito: es lo que
  importa), se puede afinar si al dueño no le gusta.
- Commit y push a `prueba-leverage` cuando el dueño lo pida (y entonces anotar en "Movimientos" del índice el commit).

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
