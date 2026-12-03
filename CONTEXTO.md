# Juan IA · Alternativa B

**Estado vigente, 03/12/2026:** cinta en movimiento constante con tres secuencias espaciadas por vuelta, selección con glass rojo y referentes centrados con sus enlaces de Instagram y el cruce de fotos de los dos Jeremy corregido. Export local actualizado en `http://localhost:5195`. Ver [la última actualización](#cinta-glass-rojo-y-referentes--03122026). El contexto y las evidencias de las entregas anteriores se conservan a continuación como historial.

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
