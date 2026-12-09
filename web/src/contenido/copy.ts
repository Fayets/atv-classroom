/* Todo el texto de la página, en un solo lugar.
   Fuente: LANDING-01 (FEEDBACK-JUAN.md, CONTEXTO.md §S, Paneles.tsx, Dialogos.tsx, muestras.ts). No se inventan cifras,
   fuentes, horas ni testimonios.
   Pedido del dueño (07/12): en la página NO van aclaraciones ni carteles de "ejemplo" (ni "es una metáfora", ni
   "nombrarlos no implica…", ni el descargo del pie). Lo legal queda en /terminos. Tampoco se dice cuánto tarda la
   entrega: no se sabe cuánto le lleva a Juan y a su equipo. */

// Las cifras del hero NO son por mes (confirmado 02/12): no se agrega período.
export const CIFRAS = ["US$50K", "US$100K", "US$250K"]; // sin US$10K (pedido del dueño, 08/12)

export const CTA = { largo: "Quiero mi Roadmap y entregables", corto: "Quiero mi Roadmap" };

export const REFERENTES = [
  { nombre: "So Wei Goh", foto: "/img/referentes/sg.webp" },
  { nombre: "Jeremy Haynes", foto: "/img/referentes/jh.webp" },
  { nombre: "Nik Setting", foto: "/img/referentes/ns.webp" },
  { nombre: "Jeremy Miner", foto: "/img/referentes/jm.webp" },
];

/* Casos de éxito para "Resultados con clientes" (pedido del dueño, 08/12: la foto del equipo "no va"; van fotos reales
   de clientes, una cara que va cambiando). Son las 4 fotos que mandó el dueño el 08/12 (no son referentes: el
   conocimiento lleva solo los 4 de arriba). Faltan los nombres; sin nombre no se muestra ninguno. */
export const CASOS: { nombre: string; foto: string }[] = [
  { nombre: "", foto: "/img/casos/c1.webp" },
  { nombre: "", foto: "/img/casos/c2.webp" },
  { nombre: "", foto: "/img/casos/c3.webp" },
  { nombre: "", foto: "/img/casos/c4.webp" },
];

/* Los tres pilares del conocimiento (respaldo confirmado por el dueño el 02/12). */
export const PILARES = [
  { id: "experiencia", n: "01", rotulo: "Experiencia propia", corto: "Experiencia", cifra: "+3M", moneda: "USD", frase: "Generados con mi marca personal", extra: "Que hoy factura +220k USD al mes." },
  { id: "conocimiento", n: "02", rotulo: "Conocimiento adquirido", corto: "Conocimiento", cifra: "+285k", moneda: "USD", frase: "Invertidos en formación y conocimiento especializado", extra: "" },
  { id: "clientes", n: "03", rotulo: "Resultados con clientes", corto: "Resultados", cifra: "+20M", moneda: "USD", frase: "Generados para clientes en +225 negocios", extra: "Estrategias probadas en negocios reales." },
] as const;

export const FLUJO = ["Tu negocio", "Juan IA", "Roadmap + entregables"];

/* El circuito de la sección 02 (pedido del dueño, 08/12): tu negocio es la información, Juan IA la procesa y el
   Roadmap con los entregables es lo que cambia tu negocio. Juan IA se alimenta de lo que invertí, lo que generé y lo que
   di (las cifras salen de PILARES, no se repiten acá). */
export const CIRCUITO = {
  pasos: ["Es la información.", "La procesa.", "Cambia tu negocio."],
  alimento: "Lo alimenta",
  fuentes: [
    { id: "conocimiento", verbo: "Lo que invertí", detalle: "en formación" },
    { id: "experiencia", verbo: "Lo que generé", detalle: "con mi marca" },
    { id: "clientes", verbo: "Lo que di", detalle: "a +225 negocios" },
  ],
  entregables: ["Oferta", "Perfil optimizado", "Script de setting"],
} as const;

/* El Roadmap de la sección 02, debajo del circuito: un camino de 5 hitos hasta la meta (pedido del dueño, 08/12: la
   pantalla de la app que había acá hacía demasiado ruido y no se entendía). Contenido de relleno, sin cartel de
   "ejemplo" (pedido del dueño, 07/12). El circuito usa los mismos hitos. */
export const PANTALLA_ROADMAP: {
  rotulo: string; meta: string; metaDetalle: string;
  hitos: { titulo: string; estado: "ok" | "ahora" | "luego" }[];
} = {
  rotulo: "Tu Roadmap",
  // meta concreta y con la cuenta a la vista (pedido del dueño, 08/12: "10 clientes nuevos por mes" era vago); sigue
  // la primera cifra del hero y, como ella, sin período
  meta: "Llegar a US$50K",
  metaDetalle: "25 ventas de US$2.000",
  hitos: [
    { titulo: "Oferta y precio", estado: "ok" },
    { titulo: "Perfil optimizado", estado: "ok" },
    { titulo: "Script de setting", estado: "ahora" },
    { titulo: "Contenido que vende", estado: "luego" },
    { titulo: "Llamadas de venta", estado: "luego" },
  ],
};

/* El iceberg: la punta y las tres capas de abajo. */
export const CAPAS = [
  { id: "punta", n: "↑", rotulo: "Arriba del agua", titulo: "Lo que cualquiera encuentra", cifra: "", moneda: "", texto: "Consejos sueltos, videos gratis y respuestas genéricas de IA. Sirven, pero no conocen tu negocio." },
  { id: "experiencia", n: "01", rotulo: "Experiencia propia", titulo: "Generados con mi marca personal", cifra: "+3M", moneda: "USD", texto: "Una marca personal que hoy factura +220k USD al mes." },
  { id: "conocimiento", n: "02", rotulo: "Conocimiento adquirido", titulo: "Invertidos en formación", cifra: "+285k", moneda: "USD", texto: "En formación y conocimiento especializado." },
  { id: "clientes", n: "03", rotulo: "Resultados con clientes", titulo: "Generados para clientes", cifra: "+20M", moneda: "USD", texto: "En más de 225 negocios. Estrategias, errores y aprendizajes de casos reales." },
] as const;

/* Preguntas frecuentes, alineadas el 09/12 con los entregables de la sección 04 (diagnóstico, Roadmap y cuadernos).
   Sin "14 días" ni "7 cuadernos": son del caso de demostración y falta confirmarlos (MATERIALES-PENDIENTES.md, 12). */
export const PREGUNTAS: [string, string][] = [
  ["¿Qué voy a recibir?", "Un diagnóstico de dónde se frena tu negocio, un Roadmap con qué hacer cada día y cuadernos con guiones y mensajes listos."],
  ["¿Qué son los cuadernos?", "Guiones y mensajes ya escritos para tu negocio, listos para copiar y usar."],
  ["¿Es otro plan genérico de IA?", "No. Juan IA lee tus números, te marca qué resolver primero y escribe los guiones para tu negocio."],
  ["¿Sirve para mi negocio?", "El diagnóstico, el Roadmap y los cuadernos se arman con lo que vendés, lo que facturás hoy y a dónde querés llegar."],
  ["¿Qué pasa después?", "Empezás por lo que marca el diagnóstico y seguís el Roadmap día por día. Después te indicamos los próximos pasos según tu negocio."],
];

