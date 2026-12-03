/* Configuración del embudo. Todo lo comercial que puede cambiar vive acá (no repartido por la interfaz).

   SEGMENTACIÓN (no se muestra en la página): según la facturación mensual que elige la persona.
   - Segmento A (menos de 5k USD): recibe su plan y después se le presenta la suscripción a Juan IA.
   - Segmento B (5k USD o más): recibe su plan y el equipo de ATV sigue la conversación por WhatsApp y email.
   - 5k USD EXACTOS: el cliente no lo definió. Propuesta (a confirmar): van al segmento B, por eso el rango A dice
     "De 1k a menos de 5k USD" y el B "De 5k a 10k USD". Si se decide lo contrario, alcanza con cambiar `segmento` de
     ese rango o `umbralUsd`.

   DESTINOS: no hay todavía un servicio que reciba este formulario ni números/links de seguimiento en el proyecto.
   - `endpoint` sale de la variable de entorno NEXT_PUBLIC_PLAN_ENDPOINT (POST JSON, contrato abajo). Si está vacía,
     no hay envío: se muestra un aviso de presentación antes de confirmar y un resultado explícito de prueba.
     NO PUBLICAR sin conectar el servicio y validar el seguimiento aprobado. No se reutilizan endpoints de otros productos.

   CONTRATO del POST (JSON):
   { origen: "landing-juan-ia", version: 1, negocio, facturacion: { rango, segmento }, objetivo, freno,
     preguntasPrueba: { canal, equipo, precio, horas, prioridad },
     nombre, email, whatsapp, consentimiento: true, utm: { source, medium, campaign, content, term }, pagina, enviadoEn }
   (preguntasPrueba: las respuestas a las preguntas de prueba de abajo; cambia cuando el equipo de ATV defina las suyas)
   Respuesta esperada: 2xx = recibido. Cualquier otra cosa = error (se avisa y se conservan los datos). */

export type Segmento = "A" | "B";
export type CampoPrueba = "canal" | "equipo" | "precio" | "horas" | "prioridad";

export const EMBUDO = {
  umbralUsd: 5000,
  rangos: [
    {
      id: "sin-facturacion",
      texto: "Todavía no estoy facturando",
      segmento: "A",
    },
    // montos en formato "10k USD", como el resto de la página (pedido del dueño, 03/12); el envío manda el `id`, no el
    // texto, así que cambiar el texto no toca la segmentación
    { id: "menos-1k", texto: "Menos de 1k USD", segmento: "A" },
    { id: "1k-5k", texto: "De 1k a menos de 5k USD", segmento: "A" },
    { id: "5k-10k", texto: "De 5k a 10k USD", segmento: "B" },
    { id: "10k-50k", texto: "Más de 10k a 50k USD", segmento: "B" },
    { id: "mas-50k", texto: "Más de 50k USD", segmento: "B" },
  ] as { id: string; texto: string; segmento: Segmento }[],
  frenos: [
    "Conseguir clientes",
    "Crear contenido",
    "Convertir más ventas",
    "Escalar publicidad",
    "Organizar mi negocio",
    "Todavía no lo tengo claro",
  ],
  /* PREGUNTAS DE PRUEBA (pedido del dueño, 03/12): con ellas el formulario tiene 10 pasos y se ve cómo queda la hoja
     del Roadmap con muchos renglones. TODAS las preguntas del formulario son de ejemplo (también las 4 de arriba) y la
     página lo avisa (pedido expreso del dueño, excepción a "nada de carteles de prueba"): las definitivas las escribe el
     equipo de ATV. Con opciones, se envía el texto elegido; sin opciones, lo que escribió la persona. */
  pruebas: [
    {
      campo: "canal",
      pregunta: "¿Cómo te llegan los clientes?",
      ayuda: "Elegí el canal principal.",
      renglon: "Cómo te llegan los clientes",
      opciones: [
        "Recomendaciones",
        "Redes sociales",
        "Publicidad paga",
        "Mensajes o llamadas en frío",
        "Todavía no tengo un canal",
      ],
    },
    {
      campo: "equipo",
      pregunta: "¿Cuántos son en tu equipo?",
      renglon: "Tu equipo",
      opciones: [
        "Trabajo solo",
        "De 2 a 5 personas",
        "De 6 a 15 personas",
        "Más de 15 personas",
      ],
    },
    {
      campo: "precio",
      pregunta: "¿Cuánto cuesta lo que vendés?",
      ayuda: "Pensá en tu oferta principal.",
      renglon: "Tu precio",
      opciones: [
        "Menos de 500 USD",
        "De 500 USD a 2k USD",
        "De 2k a 5k USD",
        "Más de 5k USD",
      ],
    },
    {
      campo: "horas",
      pregunta: "¿Cuántas horas por semana tenés?",
      ayuda: "Para trabajar en tu negocio.",
      renglon: "Tu tiempo por semana",
      opciones: ["Menos de 5 horas", "De 5 a 10 horas", "Más de 10 horas"],
    },
    {
      campo: "prioridad",
      pregunta: "¿Qué querés resolver primero?",
      renglon: "Lo primero a resolver",
      ejemplo:
        "Por ejemplo: ordenar el seguimiento de los clientes que no compraron.",
    },
  ] as {
    campo: CampoPrueba;
    pregunta: string;
    ayuda?: string;
    renglon: string;
    opciones?: string[];
    ejemplo?: string;
  }[],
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
    A: {
      titulo: "Listo, {nombre}.",
      texto:
        "Juan IA ya tiene tu negocio. Tu Roadmap y tus entregables te van a llegar a {email}.",
      mientras:
        "Mientras tanto, podés seguir recorriendo cómo trabaja Juan IA.",
    },
    B: {
      titulo: "Listo, {nombre}.",
      texto:
        "Recibimos tu negocio. Con lo que nos contaste, el equipo de ATV te va a escribir por WhatsApp o por email para seguir con tu Roadmap.",
      mientras:
        "Mientras tanto, podés seguir recorriendo cómo trabaja Juan IA.",
    },
  },
};

export const segmentoDe = (rango: string): Segmento | null =>
  EMBUDO.rangos.find((r) => r.id === rango)?.segmento ?? null;
