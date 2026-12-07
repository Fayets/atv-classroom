/* Todo el texto de la página, en un solo lugar.
   Fuente: LANDING-01 (FEEDBACK-JUAN.md, CONTEXTO.md §S, Paneles.tsx, Dialogos.tsx, muestras.ts). No se inventan cifras,
   fuentes, horas ni testimonios.
   Pedido del dueño (07/12): en la página NO van aclaraciones ni carteles de "ejemplo" (ni "es una metáfora", ni
   "nombrarlos no implica…", ni el descargo del pie). Lo legal queda en /terminos. Tampoco se dice cuánto tarda la
   entrega: no se sabe cuánto le lleva a Juan y a su equipo. */

// Las cifras del hero NO son por mes (confirmado 02/12): no se agrega período.
export const CIFRAS = ["US$10K", "US$50K", "US$100K", "US$250K"];

export const CTA = { largo: "Quiero mi Roadmap y entregables", corto: "Quiero mi Roadmap" };

export const REFERENTES = [
  { nombre: "So Wei Goh", foto: "/img/referentes/sg.webp" },
  { nombre: "Jeremy Haynes", foto: "/img/referentes/jh.webp" },
  { nombre: "Nik Setting", foto: "/img/referentes/ns.webp" },
  { nombre: "Jeremy Miner", foto: "/img/referentes/jm.webp" },
];

/* Los tres pilares del conocimiento (respaldo confirmado por el dueño el 02/12). */
export const PILARES = [
  { id: "experiencia", n: "01", rotulo: "Experiencia propia", corto: "Experiencia", cifra: "+3M", moneda: "USD", frase: "Generados con mi marca personal", extra: "Que hoy factura +220k USD al mes." },
  { id: "conocimiento", n: "02", rotulo: "Conocimiento adquirido", corto: "Conocimiento", cifra: "+285k", moneda: "USD", frase: "Invertidos en formación y conocimiento especializado", extra: "" },
  { id: "clientes", n: "03", rotulo: "Resultados con clientes", corto: "Resultados", cifra: "+20M", moneda: "USD", frase: "Generados para clientes en +225 negocios", extra: "Estrategias probadas en negocios reales." },
] as const;

export const FLUJO = ["Tu negocio", "Juan IA", "Roadmap + entregables"];

/* La pantalla del Roadmap de la sección 02: la de Leverage (vista de un proyecto), sin su menú y reducida a lo que
   vende (pedido del dueño, 07/12: tenía demasiada información justo debajo del hero). Contenido de relleno, coherente
   (5 + 4 + 2 = 11 tareas hechas de 21 → 52 %). No se marca como ejemplo (pedido del dueño, 07/12). */
type TareaPantalla = { texto: string; quien: string; estado: "hecha" | "espera"; archivo?: string };
export const PANTALLA_ROADMAP: {
  titulo: string; meta: string;
  hitos: { titulo: string; estado: "ok" | "ahora" | "luego"; hechas: number; total: number }[];
  actual: { tareas: TareaPantalla[]; puerta: string };
} = {
  titulo: "Escalar el coaching a 10 clientes nuevos por mes",
  meta: "10 clientes nuevos por mes antes del 31 de marzo",
  hitos: [
    { titulo: "Oferta y precio", estado: "ok", hechas: 5, total: 5 },
    { titulo: "Perfil optimizado", estado: "ok", hechas: 4, total: 4 },
    { titulo: "Script de setting", estado: "ahora", hechas: 2, total: 3 },
    { titulo: "Contenido que vende", estado: "luego", hechas: 0, total: 5 },
    { titulo: "Llamadas de venta", estado: "luego", hechas: 0, total: 4 },
  ],
  actual: {
    tareas: [
      { texto: "Mensaje de apertura para tus historias", quien: "Juan IA", estado: "hecha", archivo: "apertura.md" },
      { texto: "Tres preguntas para calificar", quien: "Juan IA", estado: "hecha" },
      { texto: "Respuestas a «lo voy a pensar»", quien: "Juan IA", estado: "espera", archivo: "objeciones.md" },
    ],
    puerta: "El guion está escrito y lo probaste en 20 conversaciones.",
  },
};
export const ROADMAP = {
  horizonte: "14 días",
  palancas: "2 palancas",
  diagnostico: "La plata se pierde al final: 18 llamadas agendadas no se hicieron y 9 quedaron sin cierre.",
  embudo: [
    { paso: "Conversaciones", n: 90 },
    { paso: "Agendadas", n: 36 },
    { paso: "Hechas", n: 18, fuga: "18 vacías" },
    { paso: "Cierres", n: 9, fuga: "9 sin cierre" },
  ],
  semanas: [
    { n: 1, foco: "Recuperar las 18 llamadas vacías", tareas: [
      { dia: "Lun", texto: "Escribirles a los 18 que no se presentaron", hecho: true },
      { dia: "Mar", texto: "Reagendar con el script de no-show", hecho: true },
      { dia: "Jue", texto: "Recordatorio 1 h antes y a los 5 minutos", hecho: false },
    ] },
    { n: 2, foco: "Cerrar a los 9 sin decisión", tareas: [
      { dia: "Lun", texto: "Seguimiento con un caso parecido al suyo", hecho: false },
      { dia: "Mié", texto: "Segunda llamada con la objeción resuelta", hecho: false },
      { dia: "Vie", texto: "Medir: llamadas hechas y cierres", hecho: false },
    ] },
  ],
  libros: ["Agenda en el chat", "Recordatorios de llamada", "Rescate de no-shows", "Seguimiento post-llamada"],
};

/* Los entregables (módulos numerados de la sección 04). */
export const ENTREGABLES = [
  { n: "01", id: "roadmap", nombre: "Roadmap", descripcion: "Las prioridades de tu negocio, en orden, semana a semana, con el entregable de cada etapa." },
  { n: "02", id: "setting", nombre: "Script de setting", descripcion: "Cómo abrir la conversación, calificar, responder objeciones y hacer el seguimiento." },
  { n: "03", id: "oferta", nombre: "Oferta", descripcion: "Tu propuesta reescrita para que se entienda qué se compra y por qué ahora." },
  { n: "04", id: "perfil", nombre: "Perfil optimizado", descripcion: "Bio, destacados y enlace para que tu perfil convierta visitas en conversaciones." },
] as const;

export const SCRIPT = [
  { r: "Apertura", t: "«Vi que respondiste la historia de ayer. ¿Qué te hizo escribir justo ahora?»" },
  { r: "Calificación", t: "«¿Qué vendés hoy y más o menos cuánto estás facturando por mes?»" },
  { r: "Objeción · «Lo voy a pensar»", t: "«Perfecto. ¿Qué es lo que todavía no te cierra: el momento, la inversión o si va a funcionar en tu caso?»" },
];
export const OFERTA = {
  hoy: "«Sesiones de acompañamiento»: describe el formato, no el resultado.",
  propuesta: ["Nombrar el resultado concreto y en cuánto tiempo se trabaja.", "Separar lo que hace la persona de lo que hace tu equipo.", "Mostrar el proceso en tres etapas antes del precio."],
};
/* El perfil real de Juan en Instagram (captura del 07/12, datos públicos). La bio va tal cual está en su perfil.
   Se dejó afuera la línea de "seguidores en común" porque muestra cuentas de quien sacó la captura. */
export const PERFIL = {
  usuario: "juanxcarrizo",
  nombre: "Juan Carrizo",
  numeros: [
    { n: "17", r: "publicaciones" },
    { n: "72,6 mil", r: "seguidores" },
    { n: "157", r: "seguidos" },
  ],
  bio: ["escale más de 120 growth y creadores de contenido", "a $20k-$100k-$400k/mes.", "lista de espera ↓"],
  enlace: "leverage.atvos.io/lista-de-espera",
};

/* El iceberg: la punta y las tres capas de abajo. */
export const CAPAS = [
  { id: "punta", n: "↑", rotulo: "Arriba del agua", titulo: "Lo que cualquiera encuentra", cifra: "", moneda: "", texto: "Consejos sueltos, videos gratis y respuestas genéricas de IA. Sirven, pero no conocen tu negocio." },
  { id: "experiencia", n: "01", rotulo: "Experiencia propia", titulo: "Generados con mi marca personal", cifra: "+3M", moneda: "USD", texto: "Una marca personal que hoy factura +220k USD al mes." },
  { id: "conocimiento", n: "02", rotulo: "Conocimiento adquirido", titulo: "Invertidos en formación", cifra: "+285k", moneda: "USD", texto: "En formación y conocimiento especializado." },
  { id: "clientes", n: "03", rotulo: "Resultados con clientes", titulo: "Generados para clientes", cifra: "+20M", moneda: "USD", texto: "En más de 225 negocios. Estrategias, errores y aprendizajes de casos reales." },
] as const;

export const PREGUNTAS: [string, string][] = [
  ["¿Qué voy a recibir?", "Un Roadmap personalizado y los entregables que tu negocio necesita para avanzar."],
  ["¿Es otro plan genérico de IA?", "No. Juan IA analiza tu negocio, su situación actual y tus objetivos para armar materiales adaptados a vos."],
  ["¿Sirve para mi negocio?", "Tu Roadmap se adapta a lo que vendés, a cuánto facturás hoy y al objetivo que querés alcanzar."],
  ["¿Qué pasa después?", "Te indicamos los próximos pasos disponibles según la situación de tu negocio."],
];

