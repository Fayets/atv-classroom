/* 04 · Entregables: lo que Juan IA entrega de verdad (Loom del 09/12/2026, fotogramas en D:\FEEDBACK-JUAN-02).
   Es UN caso de demostración (un plan de 14 días para una clínica estética que vende por llamada). Todo sale de lo que
   se ve en el Loom, resumido (pedido del dueño, 09/12: "menos texto y ruido visual, más cosas visuales"). Lo único que
   se cambió es el nombre del cliente de la demo (va "[tu nombre]" o "tu audio"), para no mostrar a nadie. Para
   cambiar el caso, se cambia solo este archivo: los componentes no tienen texto propio. Lo que falta validar con el
   cliente está en MATERIALES-PENDIENTES.md (punto 12). */

/* ---------- 01 · Diagnóstico ---------- */
export type Etapa = { id: string; nombre: string; n: number; nota: string };
export type Tasa = { nombre: string; valor: string; estado: "bien" | "mal" | "despues" };

export const DIAGNOSTICO = {
  caso: "Plan de una clínica estética · 14 días",
  titulo: "Tu negocio, leído.",
  foco: "Llenar las llamadas que ya pagás",
  // la etapa que se rompe (la primera métrica en rojo de arriba hacia abajo)
  rota: "shows",
  etapas: [
    { id: "conversaciones", nombre: "Conversaciones", n: 172, nota: "172 conversaciones por mes: entra gente suficiente." },
    { id: "agendas", nombre: "Agendas", n: 30, nota: "17,4 % agenda una llamada: está bien." },
    { id: "shows", nombre: "Shows", n: 12, nota: "Se rompe acá: se presenta el 40 % y el mínimo es 80 %." },
    { id: "cierres", nombre: "Cierres", n: 3, nota: "25 % de cierre: va después. Primero, que se presenten." },
  ] satisfies Etapa[],
  // una tasa entre cada par de etapas (agendamiento, show, cierre)
  tasas: [
    { nombre: "Agendamiento", valor: "17,4%", estado: "bien" },
    { nombre: "Show", valor: "40%", estado: "mal" },
    { nombre: "Cierre", valor: "25%", estado: "despues" },
  ] satisfies Tasa[],
};

/* ---------- 02 · Roadmap ---------- */
// corta / corto: lo que se ve en el celular, un renglón sin detalles por día (y uno para la semana 2)
export type Dia = { d: string; n: number; tareas: string[]; corta?: string };
export type Semana = { n: number; foco: string; corto?: string; dias: Dia[]; durante?: string[] };

export const PLAN = {
  titulo: "Tu roadmap de 14 días",
  primero: { rotulo: "Primero · plata esta semana", titulo: "Recuperá las 18 llamadas vacías y los 9 sin cierre" },
  semanas: [
    {
      n: 1,
      foco: "Plata de lo que ya pagaste y cortar el no-show",
      dias: [
        { d: "Lun", n: 1, corta: "Reactivar a los 18", tareas: ["Mensaje de reactivación a los 18 que no vinieron."] },
        { d: "Mar", n: 2, corta: "Seguir a los 9", tareas: ["Seguimiento a los 9 que no compraron.", "2 preguntas de calificación antes del link."] },
        { d: "Mié", n: 3, corta: "Grabar el audio", tareas: ["Grabás el audio de confirmación.", "Calendly abierto solo 72 horas."] },
        { d: "Jue", n: 4, corta: "Secuencia activa", tareas: ["Cada agenda nueva entra en la secuencia."] },
        { d: "Vie", n: 5, corta: "Planilla de agendas", tareas: ["Planilla con las 30 agendas del mes."] },
      ],
    },
    {
      n: 2,
      foco: "Medir y ajustar sin tocar la pauta",
      corto: "Medir y ajustar",
      dias: [{ d: "Lun", n: 8, tareas: ["Comparás el show contra el 40 %."] }],
      durante: [
        "Si faltan más los de anuncios, filtrás en el anuncio.",
        "Revisás cómo le pagás al setter.",
        "Escuchás 4 llamadas que no cerraron.",
        "No subís la pauta hasta pasar el 60 % de show.",
      ],
    },
  ] satisfies Semana[],
  funciono: { rotulo: "Cómo sabés que funcionó", texto: "Show de 40 % a 60 % en 14 días, sin subir la pauta." },
};

/* ---------- 03 · Cuadernos ---------- */
/* Los 7 cuadernos del caso. Solo 04, 05 y 06 se abren en el Loom: son los únicos con `paginas` (texto real del video,
   resumido a la frase clave de cada paso: pedido del dueño, 09/12, "es mucho texto"). `corto` es lo que va en la
   etiqueta de la tapa y en el lomo; `titulo` va arriba del cuaderno abierto y en lo que lee el lector de pantalla. Los otros cuatro van en la pila con su título; cuando el cliente pase su contenido, se les
   agrega `paginas` y pasan solos a ser abribles. */
export type Bloque = { rotulo?: string; lineas: string[] };
export type Cuaderno = {
  n: string;
  titulo: string;
  corto: string;
  // el ícono estampado en la tapa (solo los que se abren)
  icono?: "chat" | "audio" | "pasos";
  tapa: "kraft" | "negra";
  goma: "roja" | "negra" | "kraft";
  paginas?: { izquierda: Bloque[]; derecha: Bloque[] };
};

export const CUADERNOS: Cuaderno[] = [
  { n: "01", titulo: "Mensaje de reactivación para los 18 que no se presentaron", corto: "Reactivación", tapa: "kraft", goma: "roja" },
  { n: "02", titulo: "Seguimiento del closer a los 9 que se presentaron y no compraron", corto: "Seguimiento", tapa: "kraft", goma: "negra" },
  { n: "03", titulo: "Las 2 preguntas que el setter hace antes de pasar el link", corto: "Calificación", tapa: "negra", goma: "kraft" },
  {
    n: "04",
    titulo: "Cómo el setter cierra la agenda en el chat",
    corto: "Agendar en el chat",
    icono: "chat",
    tapa: "kraft",
    goma: "roja",
    paginas: {
      izquierda: [{ rotulo: "Al ofrecer la llamada", lineas: ["«En la llamada miramos tu clínica. ¿Te queda mejor mañana o pasado?»"] }],
      derecha: [
        { rotulo: "Apenas agenda", lineas: ["«Listo. ¿Me respondés “confirmo”?»"] },
        { rotulo: "Si no confirma", lineas: ["«¿Me confirmás así no se lo doy a otra clínica?»"] },
      ],
    },
  },
  {
    n: "05",
    titulo: "Guion del audio que llega apenas se agenda",
    corto: "Audio al agendar",
    icono: "audio",
    tapa: "kraft",
    goma: "negra",
    paginas: {
      izquierda: [{ rotulo: "Cómo se usa", lineas: ["Lo grabás una vez y el setter lo manda a cada agenda."] }],
      derecha: [{ rotulo: "El guion", lineas: ["«Hola, soy [tu nombre]. En la llamada miramos tu clínica con vos. Nos vemos.»"] }],
    },
  },
  {
    n: "06",
    titulo: "Secuencia entre la agenda y la llamada",
    corto: "Hasta la llamada",
    icono: "pasos",
    tapa: "kraft",
    goma: "roja",
    paginas: {
      izquierda: [
        { rotulo: "Al agendar", lineas: ["«Confirmo» y tu audio."] },
        { rotulo: "Día anterior", lineas: ["«¿Seguimos firmes?»"] },
      ],
      derecha: [
        { rotulo: "1 hora antes", lineas: ["«Arrancamos en una hora. Este es el link.»"] },
        { rotulo: "A los 5 minutos", lineas: ["«Te estamos esperando.»"] },
      ],
    },
  },
  { n: "07", titulo: "Planilla de agendas para saber quién falta y por qué", corto: "Planilla de agendas", tapa: "negra", goma: "kraft" },
];

/* Texto plano de un cuaderno, para el botón "Copiar el cuaderno" (copia lo mismo que se ve). */
export function textoCuaderno(c: Cuaderno): string {
  if (!c.paginas) return c.titulo;
  const bloques = [...c.paginas.izquierda, ...c.paginas.derecha];
  return [c.titulo, ...bloques.map((b) => [b.rotulo?.toUpperCase(), ...b.lineas].filter(Boolean).join("\n"))].join("\n\n");
}

/* Textos de la sección: un título y una línea por parte (la gente escanea). */
export const SECCION_ENTREGABLES = {
  chico: "No solo es un plan.",
  rojo: "Son entregables.",
  bajada: "Tu negocio, analizado. Tu Roadmap, desarrollado. Tus recursos, listos para usar.",
  partes: {
    diagnostico: { n: "01", rotulo: "Diagnóstico", titulo: "Sabé qué está frenando tu negocio.", texto: "Juan IA lee tus números y te marca qué resolver primero." },
    roadmap: { n: "02", rotulo: "Roadmap", titulo: "Tené claro qué hacer cada día.", texto: "Tareas concretas, día por día." },
    cuadernos: { n: "03", rotulo: "Cuadernos", titulo: "Recibí el trabajo avanzado.", texto: "Guiones y mensajes escritos para tu negocio. Abrí uno." },
  },
};

/* Lo que recibís, resumido: los tres entregables de esta sección, para la carpeta "Recibís" de la sección de fuentes y
   la balanza de la sección de valor (alineadas el 09/12; antes nombraban los 7 entregables viejos). Sin "14 días" ni
   "7 cuadernos": eso es del caso de demostración y falta confirmarlo (MATERIALES-PENDIENTES.md, punto 12). */
export const RECIBIS = [
  { id: "diagnostico", nombre: "Diagnóstico", detalle: "Dónde se frena tu negocio" },
  { id: "roadmap", nombre: "Roadmap", detalle: "Qué hacer cada día" },
  { id: "cuadernos", nombre: "Cuadernos", detalle: "Guiones y mensajes listos" },
] as const;
export type Recibis = (typeof RECIBIS)[number]["id"];
