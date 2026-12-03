# Juan IA · Alternativa B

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
