/* Configuración del embudo. Todo lo comercial que puede cambiar vive acá (no repartido por la interfaz).

   SEGMENTACIÓN (no se muestra en la página): según la facturación mensual que elige la persona.
   - Segmento A (menos de US$5.000): recibe su plan y después se le presenta la suscripción a Juan IA.
   - Segmento B (US$5.000 o más): recibe su plan y el equipo de ATV sigue la conversación por WhatsApp y email.
   - US$5.000 EXACTOS: el cliente no lo definió. Propuesta (a confirmar): van al segmento B, por eso el rango dice
     "Desde US$5.000". Si se decide lo contrario, alcanza con cambiar `segmento` de ese rango o `umbralUsd`.

   DESTINOS: no hay todavía un servicio que reciba este formulario ni números/links de seguimiento en el proyecto.
   - `endpoint` sale de la variable de entorno NEXT_PUBLIC_PLAN_ENDPOINT (POST JSON, contrato abajo). Si está vacía,
     el formulario se ve igual que conectado (para presentar la landing al cliente) pero NO envía nada; solo lo avisa
     en la consola del navegador. NO PUBLICAR sin conectar el servicio: la pantalla final promete un plan por email.
   - El único destino anterior real era POST /equipo/lista en leverage.atvos.io (otro formulario, otros campos): no se
     reutiliza sin confirmar que acepte este contrato.

   CONTRATO del POST (JSON):
   { origen: "landing-juan-ia", version: 1, negocio, facturacion: { rango, segmento }, objetivo, freno,
     nombre, email, whatsapp, consentimiento: true, utm: { source, medium, campaign, content, term }, pagina, enviadoEn }
   Respuesta esperada: 2xx = recibido. Cualquier otra cosa = error (se avisa y se conservan los datos). */

export type Segmento = "A" | "B";

export const EMBUDO = {
  umbralUsd: 5000,
  rangos: [
    { id: "sin-facturacion", texto: "Todavía no estoy facturando", segmento: "A" },
    { id: "menos-1k", texto: "Menos de US$1.000", segmento: "A" },
    { id: "1k-5k", texto: "De US$1.000 a US$4.999", segmento: "A" },
    { id: "5k-10k", texto: "De US$5.000 a US$10.000", segmento: "B" },
    { id: "10k-50k", texto: "Más de US$10.000 a US$50.000", segmento: "B" },
    { id: "mas-50k", texto: "Más de US$50.000", segmento: "B" },
  ] as { id: string; texto: string; segmento: Segmento }[],
  frenos: ["Conseguir clientes", "Crear contenido", "Convertir más ventas", "Escalar publicidad", "Organizar mi negocio", "Todavía no lo tengo claro"],
  endpoint: process.env.NEXT_PUBLIC_PLAN_ENDPOINT ?? "",
  // Oferta posterior (NO se muestra en la página pública). Valores conversados, sin confirmar.
  oferta: {
    A: { suscripcionMensualUsd: 47, anual: true, url: "" },
    B: { whatsapp: "", email: "" },
  },
  // Lo que ve la persona al terminar. Tiene que decir exactamente lo que el servicio hace: si el servicio no manda el
  // plan por email, cambiar este texto antes de publicar. {nombre} = primer nombre, {email} = el email que escribió.
  // Si la respuesta trae { planUrl: "https://..." }, se muestra el botón "Ver mi plan".
  mensajes: {
    A: { titulo: "Listo, {nombre}.", texto: "Juan IA ya tiene tu negocio. Tu Roadmap y tus entregables te van a llegar a {email}.", mientras: "Mientras tanto, podés seguir recorriendo cómo trabaja Juan IA." },
    B: { titulo: "Listo, {nombre}.", texto: "Recibimos tu negocio. Con lo que nos contaste, el equipo de ATV te va a escribir por WhatsApp o por email para seguir con tu Roadmap.", mientras: "Mientras tanto, podés seguir recorriendo cómo trabaja Juan IA." },
  },
};

export const segmentoDe = (rango: string): Segmento | null => EMBUDO.rangos.find((r) => r.id === rango)?.segmento ?? null;
