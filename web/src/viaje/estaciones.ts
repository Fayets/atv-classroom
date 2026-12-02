/* El recorrido (feedback de Juan, 02/12): 4 estaciones = 4 escenas = 4 capítulos del riel. Una sola promesa:
   el Roadmap y los entregables. Nada de Leverage ni de Classroom en la página pública.
   El progreso del viaje es un número continuo p entre 0 y 3 (una unidad por estación). Cada estación tiene su hash. */

export type Capitulo = { id: string; nombre: string; icono: IconoCapitulo };
export type IconoCapitulo = "inicio" | "entregables" | "preguntas" | "plan";

export const CAPITULOS: Capitulo[] = [
  { id: "inicio", nombre: "Inicio", icono: "inicio" },
  { id: "entregables", nombre: "Entregables", icono: "entregables" },
  { id: "preguntas", nombre: "Preguntas", icono: "preguntas" },
  { id: "tu-roadmap", nombre: "Tu Roadmap", icono: "plan" },
];

export type Accion =
  | { tipo: "siguiente" }
  | { tipo: "ir"; estacion: string }
  | { tipo: "panel"; panel: Panel; detalle?: string }
  | { tipo: "formulario" };
export type Panel = "conocimiento" | "entregables";

export type Estacion = { id: string; cap: number; escena: number; titulo: string; accion: { texto: string; hacer: Accion } | null };

export const ESTACIONES: Estacion[] = [
  { id: "inicio", cap: 0, escena: 1, titulo: "Inicio", accion: { texto: "Ver los entregables", hacer: { tipo: "siguiente" } } },
  { id: "entregables", cap: 1, escena: 2, titulo: "Entregables", accion: { texto: "Abrir los ejemplos", hacer: { tipo: "panel", panel: "entregables", detalle: "roadmap" } } },
  { id: "preguntas", cap: 2, escena: 3, titulo: "Preguntas frecuentes", accion: { texto: "Ir a mi Roadmap", hacer: { tipo: "siguiente" } } },
  // en la escena final la única acción es la del centro: sin botón contextual que compita
  { id: "tu-roadmap", cap: 3, escena: 4, titulo: "Tu Roadmap", accion: null },
];

export const N = ESTACIONES.length;
export const ESCENAS = ESTACIONES.length;
// hashes viejos (enlaces de anuncios o compartidos antes del cambio) → su estación nueva más parecida
const ALIAS: Record<string, string> = {
  diferencia: "entregables", conocimiento: "inicio", sistematizado: "inicio", "juan-ia": "entregables", leverage: "entregables",
  resultados: "inicio", "tu-plan": "tu-roadmap",
};
export const indiceDe = (id: string) => {
  const limpio = id.startsWith("entregables-") ? "entregables" : ALIAS[id] ?? id;
  return Math.max(0, ESTACIONES.findIndex((e) => e.id === limpio));
};
// la primera estación de cada capítulo (para el riel)
export const PRIMERA_DE_CAP = CAPITULOS.map((_, c) => ESTACIONES.findIndex((e) => e.cap === c));
