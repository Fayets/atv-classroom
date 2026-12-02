/* Muestras del Roadmap y de los entregables.
   SON EJEMPLOS ILUSTRATIVOS escritos para esta página (un negocio de servicios que vende por llamada): muestran la
   forma y el nivel de detalle de lo que entrega Juan IA, no son el trabajo de un cliente ni resultados reales. En la
   interfaz se identifican como "Ejemplo" / "Muestra". Cuando Juan y Franco manden un Roadmap y entregables reales
   (anonimizados y autorizados), se reemplazan acá: ver MATERIALES-PENDIENTES-JUAN-IA.md. */

export type Seccion = { rotulo: string; lineas: string[] };
export type Documento = { titulo: string; para: string; secciones: Seccion[]; historias?: { tipo: string; texto: string }[]; metricas?: [string, string, boolean?][] };

/* ---------- El Roadmap de ejemplo (escena 02, al centro) ---------- */
export const ROADMAP = {
  titulo: "Tu Roadmap",
  horizonte: "Próximos 90 días",
  diagnostico: "Hay conversaciones, pero pocas llegan a la llamada: el cuello de botella está entre el primer mensaje y la agenda.",
  etapas: [
    { cuando: "Semanas 1–2", titulo: "Oferta", tarea: "Que se entienda el resultado antes que el precio.", entregable: "Revisión de oferta" },
    { cuando: "Semanas 2–4", titulo: "Setting", tarea: "Calificar en el chat y llevar a la llamada a quien puede y quiere.", entregable: "Script de setting" },
    { cuando: "Semanas 4–6", titulo: "Perfil", tarea: "Que tu perfil diga en segundos qué hacés y para quién.", entregable: "Perfil optimizado" },
    { cuando: "Semanas 6–12", titulo: "Escala", tarea: "Más volumen sobre lo que ya convierte, con números semanales.", entregable: "Contenido y anuncios" },
  ],
};

const docRoadmap: Documento = {
  titulo: `Roadmap · ${ROADMAP.horizonte}`,
  para: "Qué trabajar primero para llegar a tu próxima meta, y con qué",
  secciones: [
    { rotulo: "Diagnóstico", lineas: [ROADMAP.diagnostico] },
    ...ROADMAP.etapas.map((e, i) => ({ rotulo: `Etapa ${i + 1} · ${e.cuando} · ${e.titulo}`, lineas: [e.tarea, `Entregable: ${e.entregable}.`] })),
  ],
};

/* ---------- Los entregables (los tres de la escena 02 primero; el visor muestra todos) ---------- */
export const ENTREGABLES: { id: string; nombre: string; descripcion: string; doc: Documento }[] = [
  {
    id: "roadmap",
    nombre: "Roadmap",
    descripcion: "Las prioridades de tu negocio, en orden, con el entregable de cada etapa.",
    doc: docRoadmap,
  },
  {
    id: "setting",
    nombre: "Script de setting",
    descripcion: "Cómo abrir la conversación, calificar, responder objeciones y hacer el seguimiento.",
    doc: {
      titulo: "Script de setting · Primer contacto",
      para: "Calificar antes de ofrecer la llamada",
      secciones: [
        { rotulo: "Apertura", lineas: ["«Vi que respondiste la historia de ayer. ¿Qué te hizo escribir justo ahora?»"] },
        { rotulo: "Calificación", lineas: ["«¿Qué vendés hoy y más o menos cuánto estás facturando por mes?»", "«Si en 90 días esto estuviera resuelto, ¿qué cambiaría en tu negocio?»", "«¿Qué probaste hasta ahora y por qué creés que no funcionó?»"] },
        { rotulo: "Objeción · «Lo voy a pensar»", lineas: ["«Perfecto. Para pensarlo bien, ¿qué es lo que todavía no te cierra: el momento, la inversión o si va a funcionar en tu caso?»"] },
        { rotulo: "Seguimiento · día 2", lineas: ["«Te dejo el caso que te comenté. Fijate el paso 2: es justo donde estabas trabado.»"] },
      ],
    },
  },
  {
    id: "oferta",
    nombre: "Oferta",
    descripcion: "Tu propuesta reescrita para que se entienda qué se compra y por qué ahora.",
    doc: {
      titulo: "Revisión de oferta",
      para: "Que se entienda qué se compra y por qué ahora",
      secciones: [
        { rotulo: "Lo que hoy se entiende", lineas: ["«Sesiones de acompañamiento»: describe el formato, no el resultado."] },
        { rotulo: "Propuesta", lineas: ["Nombrar el resultado concreto y en cuánto tiempo se trabaja.", "Separar lo que hace la persona de lo que hace tu equipo.", "Mostrar el proceso en tres etapas antes del precio."] },
        { rotulo: "Comunicación", lineas: ["Una frase para la bio, una para los anuncios y una para la llamada, que digan lo mismo."] },
      ],
    },
  },
  {
    id: "perfil",
    nombre: "Perfil optimizado",
    descripcion: "Bio, destacados y enlace para que tu perfil convierta visitas en conversaciones.",
    doc: {
      titulo: "Perfil optimizado · Instagram",
      para: "Que en cinco segundos se entienda qué hacés, para quién y qué hacer después",
      secciones: [
        { rotulo: "Bio · hoy", lineas: ["«Coach · Mentora · Amante del café»: habla de vos, no de lo que logra tu cliente."] },
        { rotulo: "Bio · propuesta", lineas: ["Ayudo a [tu cliente ideal] a [resultado concreto] en [tiempo], sin [lo que más teme].", "Escribime «QUIERO» y te cuento cómo trabajamos."] },
        { rotulo: "Destacados", lineas: ["Empezá acá, Casos, Cómo trabajo y Preguntas."] },
        { rotulo: "Enlace", lineas: ["Una sola acción: agendar la llamada de diagnóstico."] },
      ],
    },
  },
  {
    id: "contenido",
    nombre: "Contenido",
    descripcion: "Guiones de Reels, secuencias de historias y estrategias para atraer potenciales clientes.",
    doc: {
      titulo: "Guion de Reel · «Es caro»",
      para: "Atraer a quien ya tiene la objeción del precio",
      secciones: [
        { rotulo: "Gancho · 0 a 3 s", lineas: ["«Si te dicen que es caro, el problema casi nunca es el precio.»"] },
        { rotulo: "Desarrollo", lineas: ["1. Lo que la persona compara: tu precio contra lo que cree que va a lograr.", "2. Por qué bajar el precio no arregla eso: baja el valor percibido.", "3. Lo que sí cambia la respuesta: mostrar el resultado antes de decir el número."] },
        { rotulo: "Cierre", lineas: ["«Comentá VALOR y te paso las tres preguntas que hago antes de dar el precio.»"] },
      ],
      historias: [
        { tipo: "Encuesta", texto: "¿Te dijeron «es caro» esta semana?" },
        { tipo: "Contexto", texto: "Lo que en realidad están comparando" },
        { tipo: "Caso", texto: "Mismo precio, otra forma de presentarlo" },
        { tipo: "Llamado", texto: "Respondé VALOR y te mando las preguntas" },
      ],
    },
  },
  {
    id: "publicidad",
    nombre: "Publicidad",
    descripcion: "Ángulos de venta, conceptos creativos y guiones para tus próximos anuncios.",
    doc: {
      titulo: "Concepto de anuncio · Tres ángulos",
      para: "Probar en paralelo y quedarse con el que rinda",
      secciones: [
        { rotulo: "Ángulo 1 · El costo de no cambiar", lineas: ["«Cada mes que tu agenda depende de vos, tu techo es tu tiempo.»"] },
        { rotulo: "Ángulo 2 · El mecanismo", lineas: ["«No necesitás más seguidores: necesitás que los que ya te escriben lleguen a la llamada.»"] },
        { rotulo: "Ángulo 3 · La prueba", lineas: ["«El mismo proceso que usamos en nuestro negocio, aplicado al tuyo.»"] },
        { rotulo: "Guion · 20 s", lineas: ["0–3 s · Pregunta directa a cámara.", "3–14 s · Antes y después del proceso, en tres pasos.", "14–20 s · Llamado a pedir el diagnóstico."] },
      ],
    },
  },
];

export const entregable = (id: string) => ENTREGABLES.find((e) => e.id === id)!;
