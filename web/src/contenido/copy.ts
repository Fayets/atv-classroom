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
/* Sin bajada debajo de cada nombre (pedido del dueño, 08/12: "hay muchos rellenos"): el nombre y la maqueta alcanzan.
   Los tres de contenido se sumaron el 08/12. `app`: dónde se recibe cada uno (Miro, Google Docs o Google Sheets), para
   la carpeta de "Recibís" en la sección de fuentes. */
export const ENTREGABLES = [
  { n: "01", id: "roadmap", nombre: "Roadmap", app: "miro" },
  { n: "02", id: "setting", nombre: "Script de setting", app: "docs" },
  { n: "03", id: "oferta", nombre: "Oferta", app: "docs" },
  { n: "04", id: "perfil", nombre: "Perfil optimizado", app: "docs" },
  { n: "05", id: "calendario", nombre: "Calendario de contenido", app: "sheets" },
  { n: "06", id: "reels", nombre: "Script de reels", app: "docs" },
  { n: "07", id: "analisis", nombre: "Análisis de tu contenido", app: "sheets" },
] as const;

/* Maquetas de los entregables de contenido (relleno coherente, sin cartel de "ejemplo"). */
export const CALENDARIO = {
  semana: "Semana 1",
  dias: [
    { d: "Lun", tipo: "Reel", tema: "Por qué no te compran" },
    { d: "Mar", tipo: "Historias", tema: "El caso de una alumna" },
    { d: "Mié", tipo: "Carrusel", tema: "3 pasos para agendar" },
    { d: "Jue", tipo: "Reel", tema: "El mito de los seguidores" },
    { d: "Vie", tipo: "Historias", tema: "Preguntas y respuestas" },
  ],
};
export const REELS = {
  titulo: "Reel · 30 s",
  partes: [
    { t: "0–3 s", r: "Gancho", x: "«Si vendés por llamada y nadie agenda, el problema no es el anuncio.»", ancho: 10 },
    { t: "3–22 s", r: "Desarrollo", x: "Los 3 mensajes que llenaron mi agenda, uno por uno.", ancho: 63 },
    { t: "22–30 s", r: "Cierre", x: "«Escribime AGENDA y te paso el guion.»", ancho: 27 },
  ],
};
export const ANALISIS = {
  periodo: "Tus últimos 30 días",
  piezas: [
    { tipo: "Reel", tema: "El error del nicho", vistas: "48,2 mil", nivel: 1, veredicto: "Repetir" },
    { tipo: "Carrusel", tema: "5 pasos para vender", vistas: "3,1 mil", nivel: 0.32, veredicto: "Mejorar" },
    { tipo: "Reel", tema: "Mi rutina de trabajo", vistas: "1,2 mil", nivel: 0.14, veredicto: "Cortar" },
  ],
  mejora: "Decí el resultado en los primeros 2 segundos, como en el reel que más funcionó.",
};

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

