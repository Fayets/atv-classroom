# Juan IA · Comparativa de alternativas

Fecha: 3 de diciembre de 2026. Ambas comunican la oferta vigente de Juan IA. No se publicó ninguna versión durante este trabajo.

**Historial de la entrega inicial.** Esta comparativa y sus métricas conservan aquella versión. La actualización posterior incorpora la cinta de 01, footer adaptado, biblioteca simplificada, cierre editorial, ciclo automático del cerebro también en móvil, hero sin eyebrow y miniatura de reunión en la tercera fuente. El estado vigente, 35 pruebas y nuevas capturas se registran en [CONTEXTO.md](CONTEXTO.md#ajustes-visuales-y-miniatura-de-clientes--03122026).

## Qué proyecto es cada uno

| Función | Carpeta | Tratamiento |
|---|---|---|
| Alternativa A y fuente comercial | `C:\Users\Bruno\Desktop\ATV-LANDING` | Solo lectura desde esta tarea. Se tomó su estado de trabajo actual. Al cierre se detectaron dos cambios concurrentes de presentación; ver registro de auditoría. |
| Referencia visual | `C:\Users\Bruno\Desktop\ATV-LANDING 01` | Solo lectura. Bruno aclaró esta ubicación porque el destino estaba vacío. |
| Alternativa B terminada | `C:\Users\Bruno\Desktop\ATV-LANDING 0` | Proyecto independiente, con su propio repositorio, dependencias y recursos. |

El diseño anterior de `01` promocionaba otro producto. De él se conservó la dirección visual; su contenido comercial y demostraciones se retiraron del destino.

## Dos experiencias para la misma oferta

| Aspecto | Alternativa A | Alternativa B |
|---|---|---|
| Dirección visual | Oscura, inmersiva, con cerebro de partículas y cuatro escenas. | Editorial, sobre papel hueso, con carbón y rojo ATV; cierre oscuro. |
| Estructura | Un escenario de pantalla completa; las escenas se alternan dentro del mismo espacio. | Scroll vertical normal: promesa y conocimiento, biblioteca de entregables, FAQ y cierre. |
| Tipografía | Helvetica Now Display, rótulos monoespaciados. | Conserva Helvetica y rótulos; recupera las notas Biro y los numerales Hoosegow de la referencia. |
| Hero | Promesa junto al cerebro, con fuentes alrededor de la escena. | Promesa tipográfica grande a la izquierda e índice de conocimiento a la derecha. En móvil la promesa y CTA aparecen primero. |
| Cerebro | Geometría procedural dibujada con Three.js, profundidad y texturas. | La misma geometría sobre papel mediante Canvas 2D, acompañada de un SVG de respaldo. Sin dependencia de WebGL. |
| Fuentes de conocimiento | Nodos flotantes que abren un panel. | Tres renglones interactivos conectados conceptualmente al cerebro, dentro de su índice. Abren un drawer lateral. |
| Roadmap y entregables | Cuatro portadas; pila al desplazar en celular vertical. | Biblioteca con el Roadmap de mayor tamaño y tres libros de apoyo. Tablet en dos columnas; celular con galería horizontal nativa. |
| Previsualizaciones | En el código actual de A, el visor anterior ya no está accesible; permanecen los materiales de muestra. | Visor disponible con seis categorías, documento ampliado, navegación anterior/siguiente, teclado y CTA. Usa exclusivamente esas muestras existentes. |
| FAQ | Una escena con cuatro preguntas y respuestas breves. | Composición de la referencia: título a la izquierda y renglones desplegables a la derecha. |
| Navegación | Riel lateral, menú de escenas y modo lectura. | Encabezado tradicional, anclas y menú móvil. Toda la información está en el scroll normal. |
| Formulario | Capa con charla de cinco pasos y hoja que se completa. | La misma lógica, presentada sobre papel. Hoja lateral en escritorio y resumen superior en celular. |
| Movimiento | Motor 3D y transiciones del recorrido. | Giro numérico, movimiento sutil del cerebro en escritorio, libros y revelaciones con las curvas de la referencia. |

La preferencia por una dirección u otra es visual. No hay datos de conversión que permitan afirmar que una convierta mejor.

## Información comercial preservada

- «Te voy a dar un Roadmap y entregables para escalar tu negocio a».
- Secuencia US$10K, US$50K, US$100K y US$250K, sin añadir un período de facturación.
- No se recuperó el plazo de entrega: el dueño lo había retirado de A.
- +US$3M generados con la marca personal; +US$220.000 al mes dentro del detalle.
- +US$285K invertidos en formación; los cuatro referentes, sus fotos y la aclaración de que no participan ni respaldan Juan IA.
- +US$20M generados para clientes en más de 225 negocios.
- Relación «Tu negocio → Juan IA → Roadmap + entregables».
- «No solo es un plan. Son entregables.» y las cuatro portadas actuales.
- Las cuatro FAQ vigentes, incluida la respuesta prudente sobre qué pasa después.
- «Tu Roadmap. Tus entregables.» / «Personalizados para escalar tu negocio.»
- CTA principal «Quiero mi Roadmap y entregables» y sus variantes breves aprobadas.

## Funcionalidad e integraciones

El formulario mantiene sus preguntas, rangos, corte comercial en US$5.000, segmentos A/B, obligatoriedad condicional de WhatsApp, consentimiento, validación, avance y retroceso, hoja dinámica y contrato del POST. Las respuestas comerciales y la atribución se recuperan dentro de la sesión; el nombre, email y WhatsApp no se guardan en ese almacenamiento.

Las CTA del encabezado, hero, entregables, cierre, conocimiento y visor llevan al mismo formulario. Los diálogos tienen cierre por botón y Escape, foco confinado, regreso al control de apertura y scroll independiente. Los documentos conservan su identificación como ejemplos ilustrativos.

**Estado real:** no hay endpoint, píxel ni ID de Analytics aprobados en A. B tampoco los inventa. Sin `NEXT_PUBLIC_PLAN_ENDPOINT`, la presentación dice que las respuestas no se enviaron. Las confirmaciones comerciales de A solo se utilizan después de un 2xx del servicio configurado.

La medición conserva los nombres de eventos y UTM de A y agrega `alternativa: "b"` a los eventos anónimos. Para evitar contar una demostración como conversión, la simulación usa `atv_form_envio_prueba`; `atv_form_envio_ok` queda reservado a un envío real exitoso. Este cambio es explícito y no modifica el contrato del lead.

Si luego se publican ambas versiones, pueden distinguirse por URL de origen y por la propiedad de variante de B. La configuración futura de GTM/píxeles deberá contar como conversión solo los envíos reales. No se crearon campañas, IDs ni configuraciones productivas.

## Adaptación responsive

Se revisaron 320, 360, 375, 390, 430, 480, 768, 1024, 1280, 1440, 1920 y 2560 px. También celular horizontal a 844×390 y laptop baja a 1280×600. La matriz completa y sus medidas están en [el registro responsive](auditoria/capturas/registro-responsive.json).

La composición móvil coloca oferta y CTA antes del cerebro, compacta el encabezado, mantiene legibles las fuentes y usa desplazamiento horizontal dentro de la biblioteca y del índice del visor. Los diálogos ocupan la pantalla y permiten leer documentos y completar el contacto con scroll natural. En tablet se usa una composición intermedia de libros, sin comprimir el escritorio.

Con movimiento reducido se detienen el giro de cifras y los efectos. Sin JavaScript se conserva el contenido, el cerebro estático, las anclas y el FAQ nativo; la página avisa que el formulario requiere JavaScript.

## Verificación

- 23 pruebas automatizadas aprobadas, con Chrome instalado localmente. [Resultado completo](auditoria/pruebas/resultado.json).
- Cuatro análisis automáticos WCAG A/AA sin infracciones detectadas: landing, conocimiento, visor y formulario. Esto no reemplaza una evaluación manual con usuarios de tecnologías de asistencia.
- Matriz visual responsive sin desbordes de página, errores de consola o imágenes rotas.
- Pruebas de envío con ruta local interceptada: segmentos A/B, contrato, UTM, validación, HTTP 500, error de red, reintento y bloqueo de doble envío. No se enviaron leads a servicios reales.
- Persistencia, teclado, Escape, foco, selección de documentos, FAQ, ausencia de productos retirados y modo de presentación comprobados.
- Integridad: inicialmente A (314 archivos) y referencia (319 archivos) coincidían con los manifiestos. El último control detectó dos cambios concurrentes en A, en la ubicación/animación de la píldora del proceso, posteriores a los controles sin diferencias. Se revisaron y no alteran el contenido comercial migrado. La referencia conserva cero diferencias. No se reemplazó el manifiesto inicial ni se escribió en A. [Comprobación](auditoria/verificacion-integridad.json) y [registro de los cambios concurrentes](auditoria/CAMBIOS-CONCURRENTES-A.md).

El cierre de compilación y las mediciones del export se registran en `CONTEXTO.md` y `auditoria/rendimiento-produccion.json`.

## Rendimiento y diferencias técnicas

Ambas bases usan Next.js 16.2.11 y React 19.2.4. B sigue siendo exportable como archivos estáticos. Se retiraron las demostraciones anteriores y los paquetes GSAP/Lenis, porque el recorrido final usa scroll nativo y animaciones CSS equivalentes al lenguaje de referencia. No se añadió Three.js.

Los recursos anteriores que ya no corresponden quedaron fuera de `public`, en `auditoria/recursos-referencia/`, además del respaldo Git. El video anterior de 15,18 MB no forma parte del export. Los paneles y formulario cargan su código al abrirse; la geometría se pide después del contenido principal. El cerebro detiene su bucle fuera de pantalla, con la pestaña oculta y en móvil; con ahorro de datos o movimiento reducido queda estático.

Se preservaron fotografías y portadas aprobadas. El avatar vigente de A se optimizó de 151.837 a 2.554 bytes, sin cambiar la imagen de referencia. La foto del panel usa AVIF/WebP responsive y carga diferida. La versión estática del cerebro pesa aproximadamente 83 KB antes de compresión.

Las métricas de carga son de laboratorio local, no de tráfico real. No se atribuye una mejora de conversión ni una puntuación de rendimiento sin medirla.

En la medición final del export: FCP 1.444 ms, LCP 1.716 ms y CLS 0 en móvil simulado (CPU ×4, 1,6 Mbps, latencia 100 ms). Se observaron 146.942 bytes de JavaScript comprimido durante la carga inicial; los paneles agregan su código al abrirse. El [registro de rendimiento](auditoria/rendimiento-produccion.json) conserva las condiciones, tamaños y recursos. Además, el formulario del export se completó en modo de presentación en ambos tamaños y se confirmó que no generó solicitudes POST.

## Capturas antes y después

| Estado | Escritorio | Celular |
|---|---|---|
| Alternativa A antes de la migración | [1440×900](auditoria/capturas/a-antes-escritorio.png) | [390×844](auditoria/capturas/a-antes-movil.png) |
| Referencia visual antes de adaptar | [1440×900](auditoria/capturas/referencia-antes-escritorio.png) | [390×844](auditoria/capturas/referencia-antes-movil.png) |
| Alternativa B | [Primera pantalla](auditoria/capturas/b-1440x900-primera-pantalla.png) | [Primera pantalla](auditoria/capturas/b-390x844-primera-pantalla.png) |
| Página completa B | [Escritorio](auditoria/capturas/b-1440x900-pagina.png) | [Celular](auditoria/capturas/b-390x844-pagina.png) |
| Conocimiento | [Escritorio](auditoria/capturas/b-1440x900-conocimiento.png) | [Celular](auditoria/capturas/b-390x844-conocimiento.png) |
| Visor | [Escritorio](auditoria/capturas/b-1440x900-visor.png) | [Celular](auditoria/capturas/b-390x844-visor.png) |
| Formulario | [Escritorio](auditoria/capturas/b-1440x900-formulario.png) | [Celular](auditoria/capturas/b-390x844-formulario.png) |

La carpeta también contiene secciones y pantallas de 320 px, tablet y laptop baja. Las capturas del export optimizado tienen el prefijo `b-produccion-`.

## Materiales y decisiones pendientes

1. Endpoint productivo y confirmación de qué entrega/envía realmente el servicio.
2. Materiales reales, autorizados y anonimizados, para reemplazar las seis muestras. Por ahora siguen siendo ejemplos de A.
3. Confirmar si el formulario final tendrá las 20 preguntas del producto real o mantendrá las cinco de esta landing. No se cambió la versión aprobada.
4. Confirmación comercial exacta del borde US$5.000; se conserva la asignación vigente a B.
5. Texto definitivo de seguimiento de ATV y revisión legal con datos societarios y contacto.
6. IDs y reglas de medición autorizados antes de un eventual lanzamiento.

Estas decisiones están heredadas de A. La alternativa se puede presentar localmente con su modo de prueba explícito. Publicar requiere una autorización posterior.
