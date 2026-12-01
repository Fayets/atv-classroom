/* El recorrido: 14 estaciones (estados de lectura estables), 10 escenas (lo que ve la persona: "05 / 10") y 8
   capítulos del riel. La escena 05 (Entregables) tiene 5 estaciones: un gesto = un entregable del carrusel.
   El progreso del viaje es un número continuo p entre 0 y 13 (una unidad por estación). Cada estación tiene su hash. */

export type Capitulo = { id: string; nombre: string; icono: IconoCapitulo };
export type IconoCapitulo = "inicio" | "diferencia" | "conocimiento" | "entregables" | "juan" | "leverage" | "resultados" | "plan";

export const CAPITULOS: Capitulo[] = [
  { id: "inicio", nombre: "Inicio", icono: "inicio" },
  { id: "diferencia", nombre: "La diferencia", icono: "diferencia" },
  { id: "conocimiento", nombre: "El conocimiento", icono: "conocimiento" },
  { id: "entregables", nombre: "Entregables", icono: "entregables" },
  { id: "juan-ia", nombre: "Juan IA", icono: "juan" },
  { id: "leverage", nombre: "Leverage", icono: "leverage" },
  { id: "resultados", nombre: "Resultados", icono: "resultados" },
  { id: "tu-plan", nombre: "Tu plan", icono: "plan" },
];

export type Accion =
  | { tipo: "siguiente" }
  | { tipo: "ir"; estacion: string }
  | { tipo: "panel"; panel: Panel; detalle?: string }
  | { tipo: "formulario" };
export type Panel = "entregable-hecho" | "conocimiento" | "entregables" | "demo" | "equipo";

export type Estacion = { id: string; cap: number; escena: number; titulo: string; sub?: number; accion: { texto: string; hacer: Accion } | null };

const ENT = ["contenido", "ventas", "publicidad", "oferta", "crecimiento"];

export const ESTACIONES: Estacion[] = [
  { id: "inicio", cap: 0, escena: 1, titulo: "Inicio", accion: { texto: "Entrá a la inteligencia", hacer: { tipo: "siguiente" } } },
  { id: "diferencia", cap: 1, escena: 2, titulo: "La diferencia", accion: { texto: "Ver un entregable hecho", hacer: { tipo: "panel", panel: "entregable-hecho" } } },
  { id: "conocimiento", cap: 2, escena: 3, titulo: "Tres fuentes", accion: { texto: "Explorá su conocimiento", hacer: { tipo: "panel", panel: "conocimiento" } } },
  { id: "sistematizado", cap: 2, escena: 4, titulo: "Una inteligencia", accion: { texto: "Ver lo que produce", hacer: { tipo: "siguiente" } } },
  ...ENT.map((e, i): Estacion => ({
    id: i === 0 ? "entregables" : `entregables-${e}`, cap: 3, escena: 5, sub: i, titulo: `Entregables · ${e[0].toUpperCase()}${e.slice(1)}`,
    accion: { texto: "Abrir el entregable", hacer: { tipo: "panel", panel: "entregables", detalle: e } },
  })),
  { id: "juan-ia", cap: 4, escena: 6, titulo: "Juan IA en acción", accion: { texto: "Probá cómo funciona", hacer: { tipo: "panel", panel: "demo" } } },
  { id: "leverage", cap: 5, escena: 7, titulo: "Leverage", accion: { texto: "Conocé el equipo", hacer: { tipo: "panel", panel: "equipo" } } },
  { id: "resultados", cap: 6, escena: 8, titulo: "Negocios reales", accion: { texto: "Ver las preguntas", hacer: { tipo: "siguiente" } } },
  { id: "preguntas", cap: 6, escena: 9, titulo: "Preguntas", accion: { texto: "Descubrí tu próximo paso", hacer: { tipo: "siguiente" } } },
  // en la escena final la única acción es la del centro ("Quiero descubrirlo"): sin botón contextual que compita
  { id: "tu-plan", cap: 7, escena: 10, titulo: "Tu plan", accion: null },
];

export const N = ESTACIONES.length;
export const ESCENAS = 10;
export const indiceDe = (id: string) => Math.max(0, ESTACIONES.findIndex((e) => e.id === id));
// la primera estación de cada capítulo (para el riel)
export const PRIMERA_DE_CAP = CAPITULOS.map((_, c) => ESTACIONES.findIndex((e) => e.cap === c));
// la estación del carrusel de entregables
export const ENTREGABLES_DESDE = indiceDe("entregables");
export const ENTREGABLES_N = ENT.length;
export const est = (id: string) => indiceDe(id);
