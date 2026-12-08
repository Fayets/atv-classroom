/* A dónde va el formulario y qué ve la persona al terminar.

   DESTINO: el formulario de los Roadmaps entra a la base de Juan AI del equipo (tablero "Planes"), igual que la
   landing de prueba que estaba en leverage.atvos.io/assets/lauti/prueba. Contrato: docs/planes-landing.md del repo de
   Juan AI (atv-factory).
   - `endpoint`: POST con el JSON como cuerpo y content-type text/plain (con application/json el navegador pregunta
     antes con OPTIONS y el nginx de /equipo lo frena). Por defecto, la ruta del mismo dominio: la landing se publica en
     leverage.atvos.io. NEXT_PUBLIC_PLAN_ENDPOINT lo cambia (por ejemplo, la URL completa si se publica en otro dominio).
   - `visita`: cuenta una visita por navegador para el tablero (visitas → formularios).
   - `evento`: lo que pasa en la página (de dónde vino, qué vio, hasta qué pregunta llegó), anónimo, para la sección
     Landing del panel de la base. Lo manda lib/rastro.ts.
   Responde { ok: true, id } o { error } (400 si falta algo, 429 si mandan demasiados desde la misma IP). */

const endpoint = process.env.NEXT_PUBLIC_PLAN_ENDPOINT || "/equipo/planes/solicitud";

export const EMBUDO = {
  endpoint,
  visita: endpoint.replace(/solicitud$/, "visita"),
  evento: endpoint.replace(/solicitud$/, "evento"),
  fuentePorDefecto: "landing-v3",
  // Lo que ve la persona al terminar. {nombre} = primer nombre, {whatsapp} = el WhatsApp que escribió.
  mensajes: {
    A: { titulo: "Listo, {nombre}.", texto: "Juan IA ya tiene tu negocio. Tu Roadmap personalizado te va a llegar por WhatsApp al {whatsapp}." },
    B: { titulo: "Listo, {nombre}.", texto: "Juan IA ya tiene tu negocio. Por tu facturación, alguien del equipo de Juan te va a escribir por WhatsApp para repasar tu Roadmap juntos." },
    antes: { titulo: "Ya tenemos tu formulario{nombre}.", texto: "Lo recibimos el {fecha}. El formulario se completa una sola vez: tu Roadmap se arma con esas respuestas." },
    mientras: "Mientras tanto, podés seguir recorriendo cómo trabaja Juan IA.",
  },
};
