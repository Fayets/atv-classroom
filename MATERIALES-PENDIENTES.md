# MATERIALES PENDIENTES · ATV LANDING 03 · Juan IA

Lo que falta conseguir o confirmar. Actualizado: **09/12/2026**.
"Imprescindible" = no se puede publicar sin esto.

**Resumen:** para publicar hacen falta 1, 2, 3, 4, 5, 6 y el OK del caso de los entregables (12.1). El resto mejora la página o cierra decisiones.

---

## 1 · Servicio que recibe el formulario (endpoint)
- **Sección:** 03 Formulario.
- **Para qué:** hoy el formulario funciona pero no envía nada. La pantalla final promete el Roadmap por email
  (segmento A) o que el equipo escribe por WhatsApp/email (segmento B): sin servicio, esa promesa no se cumple.
- **Formato:** una URL que reciba un POST JSON con el contrato de `web/src/contenido/embudo.ts` y responda 2xx.
  Se carga en la variable `NEXT_PUBLIC_PLAN_ENDPOINT`.
- **Calidad:** que conteste en menos de 5 s y dé error claro si algo falla (la página ya muestra el error y conserva
  los datos).
- **Pedírselo a:** Franco.
- **Prioridad:** alta. **Imprescindible:** sí.

## 2 · Píxel y analítica
- **Sección:** toda la página (`web/src/lib/medir.ts`).
- **Para qué:** medir campañas. Los eventos ya están armados (`cta_clic`, `form_inicio`, `form_paso`,
  `form_envio_ok`, `form_envio_error`, `form_abandono`, `iceberg_capa`), pero no hay a dónde mandarlos. No se inventan
  IDs.
- **Formato:** ID de Meta Pixel y de GA4 o GTM, y qué evento cuenta como conversión (propuesta: `form_envio_ok`, una
  sola vez por envío).
- **Calidad:** IDs de producción, más uno de prueba para no ensuciar los datos reales.
- **Pedírselo a:** Franco.
- **Prioridad:** alta. **Imprescindible:** sí, si la página va a recibir tráfico pago.

## 3 · Autorización de las reseñas
- **08/12: el dueño confirmó que hay permiso** de las personas de las capturas y de los 4 videos («Si tenemos permiso»).
- **Sección:** 08 Reseñas.
- **Para qué:** son capturas reales de WhatsApp de la beta. Se ven los nombres de Laura, Vincent, Nick Xanderz, Carlos
  Berrios, Lorena Sánchez y Ana Scheffer (teléfonos y fotos ya tapados). Publicarlas en una página comercial necesita
  su permiso.
- **Formato:** un "sí, pueden usar mi mensaje" de cada persona (por escrito, alcanza un WhatsApp), o la indicación de
  tapar también su nombre.
- **Calidad:** una autorización por persona, guardada por ATV.
- **Pedírselo a:** Juan.
- **Prioridad:** alta. **Imprescindible:** sí.

## 4 · Datos legales para Términos y privacidad
- **Sección:** `/terminos` (enlazada desde el formulario y el pie).
- **Para qué:** el texto es una base. Falta quién es el responsable de los datos y dónde reclamar.
- **Formato:** razón social, domicilio, jurisdicción y un email de contacto de ATV.
- **Calidad:** revisado por quien lleve lo legal de ATV.
- **Pedírselo a:** Juan.
- **Prioridad:** alta. **Imprescindible:** sí.

## 5 · Permiso para nombrar y mostrar a los referentes
- **Sección:** 05 Fuentes e iceberg (So Wei Goh, Jeremy Haynes, Nik Setting, Jeremy Miner, con foto).
- **Para qué:** la landing ya no lleva la aclaración "Nombrarlos no implica…" (pedido del dueño): quedó solo en
  Términos. Mostrar nombre y foto de personas reales en una página de venta sin esa aclaración a la vista es un riesgo.
- **Formato:** confirmación de que se pueden nombrar, y fotos con derecho de uso (o sacar las fotos y dejar solo los
  nombres).
- **Calidad:** fotos cuadradas de 112 px o más.
- **Pedírselo a:** Juan.
- **Prioridad:** alta. **Imprescindible:** sí (o decidir sacar las fotos).

## 6 · Dónde se publica
- **Sección:** toda la página.
- **Para qué:** dominio, hosting y la URL final (para Términos, la imagen al compartir y la medición).
- **Formato:** dominio o subdominio y acceso al hosting (o a quién mandarle la carpeta `web/out`).
- **Calidad:** HTTPS y compresión gzip o brotli (la página se midió así).
- **Pedírselo a:** Franco.
- **Prioridad:** alta. **Imprescindible:** sí.

## 7 · Más reseñas
- **Sección:** 08 Reseñas.
- **08/12:** el dueño mandó 8 capturas más (ya montadas: el muro tiene 13). Dice que hay muchas más: pedírselas a
  Franco. También van a venir 4 videos de testimonios.
- **Para qué:** el dueño dijo que hay más pero no se las pasaron. Hoy una tarjeta desenfocada da la idea de que hay
  más. Con más capturas reales se puede reemplazar o sumar.
- **Formato:** capturas de WhatsApp originales (PNG o JPG, sin recortar ni editar), con la autorización del punto 3.
- **Calidad:** que el texto se lea; mínimo 800 px de ancho.
- **Pedírselo a:** Juan.
- **Prioridad:** media. **Imprescindible:** no.

## 8 · Cuánto tarda en llegar el Roadmap
- **Sección:** hero, preguntas frecuentes y pantalla final del formulario.
- **Para qué:** se sacó "lo recibís en menos de 10 minutos" porque no se sabe. Si hay un tiempo confirmado, ayuda a
  convertir.
- **Formato:** un tiempo que el servicio pueda cumplir siempre (por ejemplo "en menos de 1 hora").
- **Calidad:** medido con envíos reales, no estimado.
- **Pedírselo a:** Franco.
- **Prioridad:** media. **Imprescindible:** no.

## 9 · Decisiones del embudo
- **Sección:** 03 Formulario (no se ven en la página, deciden qué pasa después).
- **Para qué:**
  - Quien factura exactamente US$5.000: hoy va al segmento B.
  - Segmento A: precio de la suscripción (se habló de US$47 por mes, sin confirmar) y link de pago.
  - Segmento B: WhatsApp y email del equipo para el seguimiento.
- **Formato:** valores para `web/src/contenido/embudo.ts`.
- **Calidad:** confirmados por escrito.
- **Pedírselo a:** Juan (precio y umbral) y Franco (links y contactos).
- **Prioridad:** media. **Imprescindible:** no para publicar la página. Sí para el seguimiento.

## 10 · Imagen para compartir (Open Graph)
- **Sección:** la vista previa cuando se comparte el link (WhatsApp, redes).
- **Para qué:** hoy se comparte con título y descripción pero sin imagen.
- **Formato:** PNG o JPG de 1200×630.
- **Calidad:** el logo de ATV y "Tu Roadmap. Tus entregables." legibles en chico.
- **Pedírselo a:** Juan (aprobación). Se puede diseñar acá.
- **Prioridad:** baja. **Imprescindible:** no.

## 11 · Una pantalla real del Roadmap (para comparar)
- **Sección:** 02 Tu Roadmap.
- **Para qué:** la pantalla se rehízo copiando el diseño de Leverage, con contenido de relleno. Una captura de un
  Roadmap real (de un proyecto de prueba) sirve para chequear que los textos y estados sean los que usa el producto.
- **Formato:** captura PNG de la vista del Roadmap a 1440 px de ancho, sin datos de clientes.
- **Calidad:** completa, sin el menú de la izquierda.
- **Pedírselo a:** Franco.
- **Prioridad:** baja. **Imprescindible:** no.

## 12 · Entregables: validar el caso de demostración (09/12)
- **Sección:** 04 Entregables (`web/src/contenido/entregables.ts`).
- **Para qué:** el diagnóstico, el Roadmap y los cuadernos salen del Loom del producto (09/12), que está en prueba. Hay
  que confirmar:
  1. Que se puede mostrar **ese caso** (clínica estética, Argentina y Chile, ticket de US$ 3.000 y sus números del
     embudo). El nombre del cliente de la demo ya se sacó: va "[tu nombre]" o "tu audio".
  2. El **contenido de los cuadernos 01, 02, 03 y 07**: en el Loom solo se abren el 04, el 05 y el 06. Los otros cuatro
     se muestran cerrados (en la pila, con su título). Si pasan su texto, se agrega y quedan abribles solos.
  3. La tarea "Revisá cómo le pagás al setter" se acortó (el original sigue con la escala de 4 %, 6 % y 8 %).
  4. Los textos de los cuadernos 04, 05 y 06 están **resumidos** a una frase por paso, y cada cuaderno tiene un nombre
     corto en la tapa ("Agendar en el chat", "Audio al agendar", "Hasta la llamada"…). Confirmar que ese resumen
     representa bien lo que se entrega.
  5. Si el plan es siempre de **14 días** y si los cuadernos son siempre **7**. La landing lo muestra solo como parte
     del caso ("Plan de una clínica estética · 14 días"), sin prometerlo.
- **Formato:** un OK por escrito y, si existe, el texto de los cuadernos que faltan.
- **Pedírselo a:** Juan (el caso y las promesas) y Franco (el contenido de los cuadernos).
- **Prioridad:** alta. **Imprescindible:** sí, el punto 1.

## 13 · Las frases de "Tu carpeta" y las preguntas frecuentes (09/12)
- **Sección:** 05 Fuentes ("Recibís · Tu carpeta"). La carpeta y la balanza (07 Valor) ya muestran los tres
  entregables nuevos (alineadas el 09/12, a pedido del dueño).
- **Para qué:** confirmar las frases cortas de cada entregable: "Dónde se frena tu negocio" (diagnóstico), "Qué hacer
  cada día" (Roadmap) y "Guiones y mensajes listos" (cuadernos). Se cambian en `RECIBIS` (`contenido/entregables.ts`).
- **También:** las 5 respuestas de las preguntas frecuentes (09 FAQ), reescritas con los tres entregables, sobre todo
  la nueva "¿Qué son los cuadernos?" y "¿Qué pasa después?". Se cambian en `PREGUNTAS` (`contenido/copy.ts`).
- **Pedírselo a:** Juan.
- **Prioridad:** baja. **Imprescindible:** no.

---

## Material guardado fuera del sitio
`C:\Users\Bruno\Desktop\ATV LANDING 03\material-sin-usar\img`: portadas de libros/programas y dos fotos de Juan
trabajando que estaban copiadas pero no se usan. Se sacaron de `public` para que no se publiquen. Si se vuelven a usar
portadas de terceros, confirmar antes el derecho de uso.
