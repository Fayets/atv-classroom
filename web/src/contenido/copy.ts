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

/* Los entregables de antes (lista de 7). Ya no se usan en la sección 04 (rediseño 09/12, ver contenido/entregables.ts):
   quedan solo para la carpeta "Recibís" de la sección de fuentes, que no se tocó. `app`: dónde se recibe cada uno. */
export const ENTREGABLES = [
  { n: "01", id: "roadmap", nombre: "Roadmap", app: "miro" },
  { n: "02", id: "setting", nombre: "Script de setting", app: "docs" },
  { n: "03", id: "oferta", nombre: "Oferta", app: "docs" },
  { n: "04", id: "perfil", nombre: "Perfil optimizado", app: "docs" },
  { n: "05", id: "calendario", nombre: "Calendario de contenido", app: "sheets" },
  { n: "06", id: "reels", nombre: "Script de reels", app: "docs" },
  { n: "07", id: "analisis", nombre: "Análisis de tu contenido", app: "sheets" },
] as const;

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

