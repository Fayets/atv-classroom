/* Las preguntas del formulario, en un solo lugar. Es el formulario REAL de los Roadmaps: las 20 preguntas (v3 de
   Jeremy, 01/12) que entran al tablero "Planes" de Juan AI del equipo, donde se arma el Roadmap de cada persona.
   Contrato con la base: docs/planes-landing.md del repo de Juan AI (atv-factory). Las claves (`k`) y los valores de
   las opciones van tal cual los espera la base: con eso calcula el semáforo de los números, la temperatura y si
   factura más o menos de US$5.000. NO cambiar claves ni valores sin cambiar la base.

   - PREGUNTAS: las 20, en orden. `grupo` = en qué renglón de la hoja aparece la respuesta.
   - GRUPOS: los renglones de la hoja ("lo que Juan IA ya sabe"), los íconos de la balanza y el resumen de la sección
     de fuentes. `resumen` vacío = no se nombra (los datos de contacto). */

export type Tipo = "opcion" | "varias" | "largo" | "texto" | "numero" | "contacto";
export type Opcion = { valor: string; texto: string };
export type Pregunta = {
  k: string;
  grupo: number;
  tipo: Tipo;
  texto: string;
  ayuda?: string;
  ejemplo?: string;
  minimo?: number;
  saludo?: boolean;
  opciones?: Opcion[];
};

// Una opción es "valor" (lo que recibe la base, se muestra con mayúscula inicial) o [valor, texto que se muestra].
const op = (...lista: (string | [string, string])[]): Opcion[] =>
  lista.map((o) => (Array.isArray(o) ? { valor: o[0], texto: o[1] } : { valor: o, texto: o[0].toUpperCase() + o.slice(1) }));

export const GRUPOS = [
  { renglon: "Tu negocio", resumen: "lo que vendés" },
  { renglon: "Tus datos", resumen: "" },
  { renglon: "Tus números", resumen: "tus números" },
  { renglon: "Tu equipo y tu tiempo", resumen: "tu equipo y tu tiempo" },
  { renglon: "A dónde vas", resumen: "a dónde querés llegar" },
  { renglon: "Lo que probaste", resumen: "lo que ya probaste" },
];

export const PREGUNTAS: Pregunta[] = [
  {
    k: "facturacion", grupo: 0, tipo: "opcion", texto: "¿Cuánto facturaste en los últimos 30 días?",
    opciones: op(["US$0", "Todavía no estoy facturando"], ["menos de 1k", "Menos de US$1.000"], ["1k a 5k", "De US$1.000 a US$4.999"], ["5k a 10k", "De US$5.000 a US$10.000"], ["10k a 20k", "De US$10.000 a US$20.000"], ["20k a 50k", "De US$20.000 a US$50.000"], ["50k a 100k", "De US$50.000 a US$100.000"], ["más de 100k", "Más de US$100.000"]),
  },
  { k: "vende", grupo: 0, tipo: "largo", texto: "¿Qué vendés, a quién se lo vendés y hace cuánto venís en esto?", ayuda: "Con tus palabras, en dos o tres líneas.", ejemplo: "Por ejemplo: un programa de coaching para nutricionistas que vendo por llamada. Hace 2 años.", minimo: 15 },
  { k: "tipo", grupo: 0, tipo: "opcion", texto: "¿Tu oferta es un servicio, un curso o una comunidad?", opciones: op("Servicio", "Curso o infoproducto", "Comunidad o membresía") },
  { k: "contacto", grupo: 1, tipo: "contacto", texto: "¿Cuál es tu nombre y tu WhatsApp?", ayuda: "Por ahí te llega tu Roadmap." },
  { k: "clientes", grupo: 2, tipo: "numero", saludo: true, texto: "¿cuántos clientes te pagan este mes?", ayuda: "Si cobrás por mes, los que están activos. Si es pago único, poné 0." },
  { k: "ventas", grupo: 2, tipo: "numero", texto: "¿Cuántas ventas nuevas cerraste en los últimos 30 días?", ayuda: "Solo ventas nuevas, no clientes que ya tenías. Puede ser 0." },
  { k: "ticket", grupo: 2, tipo: "numero", texto: "¿Cuánto cobrás en promedio por venta?", ayuda: "En dólares. Si es mensual, lo de un mes." },
  { k: "origen", grupo: 2, tipo: "varias", texto: "¿De dónde vienen tus ventas hoy?", ayuda: "Podés elegir más de una.", opciones: op("boca en boca o referidos", "contenido orgánico", "anuncios", "DM o prospección en frío", "lanzamientos", "WhatsApp de clientes viejos") },
  { k: "conversaciones", grupo: 2, tipo: "numero", texto: "¿Cuántas conversaciones de venta abrís por semana?" },
  { k: "agendas", grupo: 2, tipo: "numero", texto: "¿Cuántas llamadas agendás por mes?", ayuda: "Si no hacés llamadas, poné 0." },
  { k: "presentan", grupo: 2, tipo: "numero", texto: "¿Cuántas de esas llamadas se presentan?" },
  { k: "cierres", grupo: 2, tipo: "numero", texto: "¿Cuántas cerrás por mes?", ayuda: "Ventas que salen de una llamada o del chat." },
  { k: "equipo", grupo: 3, tipo: "texto", texto: "¿Tenés equipo? ¿Quién hace qué, y quién hace los chats de venta?", ejemplo: "Por ejemplo: un setter hace los chats y tengo un editor. O: solo yo.", minimo: 2 },
  { k: "horas", grupo: 3, tipo: "numero", texto: "¿Cuántas horas por semana le metés al negocio?" },
  { k: "armado", grupo: 3, tipo: "varias", texto: "¿Ya tenés algo armado?", ayuda: "Podés elegir más de una.", opciones: op("landing", "VSL o video de venta", "calendario de llamadas", "funnel de chat con script", "calendario de contenido", "nada") },
  { k: "meta", grupo: 4, tipo: "numero", texto: "¿Cuánto querés facturar por mes en 90 días?", ayuda: "En dólares." },
  { k: "inversion", grupo: 4, tipo: "opcion", texto: "Para llegar a esa meta, ¿cuánto podrías invertir y quién decide?", opciones: op("nada por ahora", "menos de 1k, decido yo", "1k a 3k, decido yo", "3k a 10k, decido yo", "más de 10k, decido yo", "el monto no es problema, pero decide otra persona") },
  { k: "cuando", grupo: 4, tipo: "opcion", texto: "¿Cuándo lo querés resuelto?", opciones: op("ya", "este mes", "estoy explorando") },
  { k: "probo", grupo: 5, tipo: "largo", texto: "¿Qué probaste y no te funcionó, y qué es lo que más te está trabando hoy?", ayuda: "Escribí al menos cuatro líneas: es lo que más usa Juan IA para tu Roadmap.", minimo: 120 },
  { k: "siNo", grupo: 5, tipo: "texto", texto: "¿Qué pasa si no lo resolvés en 90 días?", minimo: 3 },
];

/* Los que facturan US$5.000 o más: el equipo de Juan les escribe para repasar el Roadmap juntos. */
export const FACTURACION_B = ["5k a 10k", "10k a 20k", "20k a 50k", "50k a 100k", "más de 100k"];

export const RENGLONES = GRUPOS.map((g) => g.renglon);
export const TOTAL_PREGUNTAS = PREGUNTAS.length;
export const POR_HOJA = GRUPOS.length;

/* "Lo que vendés, tus números, tu equipo y tu tiempo, a dónde querés llegar y lo que ya probaste" */
const nombradas = GRUPOS.map((g) => g.resumen).filter(Boolean);
const lista = nombradas.length > 1 ? `${nombradas.slice(0, -1).join(", ")} y ${nombradas.at(-1)}` : (nombradas[0] ?? "");
export const RESUMEN_PREGUNTAS = lista.charAt(0).toUpperCase() + lista.slice(1);

/* El avance que ve la persona (pedido del dueño, 08/12): en vez de "Paso 1 de N", un porcentaje que sube rápido al
   principio (29 %, 40 %, 51 %) y cada vez menos hasta el final, para que sienta que avanza rápido ("20 preguntas
   suena a mucho"). AVANCE[k] = lo que se muestra con k preguntas respondidas (k = 0 … TOTAL_PREGUNTAS). Sirve para
   cualquier cantidad de preguntas: con 20 da 0, 29, 40, 51, 56, 62 … 96, 97, 98, 99, 100;
   con 5, 0, 29, 40, 51, 84, 100. */
function curva(n: number): number[] {
  const fijos = [0, 29, 40, 51];
  if (n <= 3) return [...fijos.slice(0, n), 100];
  const resto = n - 3; // los pasos que quedan después del 51 %
  const pesos = Array.from({ length: resto }, (_, j) => resto - j); // cada uno suma menos que el anterior
  const suma = pesos.reduce((a, b) => a + b, 0);
  const out = [...fijos];
  let acum = 51;
  pesos.forEach((w, j) => { acum += (49 * w) / suma; out.push(j === resto - 1 ? 100 : Math.min(99, Math.round(acum))); });
  // que siempre suba (al redondear, dos pasos podrían quedar iguales): de atrás para adelante, cada uno menor que el siguiente
  for (let k = out.length - 2; k > 3; k--) out[k] = Math.min(out[k], out[k + 1] - 1);
  return out;
}
export const AVANCE = curva(TOTAL_PREGUNTAS);
