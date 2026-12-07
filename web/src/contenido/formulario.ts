/* Las preguntas del formulario, en un solo lugar. Todo lo que dice cuántas son o cuáles son sale de acá:
   "Son 5 preguntas", "Paso 2 de 5", "5 respuestas" y su resumen en la sección de fuentes, los íconos de la balanza
   y la hoja del costado. Si se agregan o sacan preguntas, se cambia esta lista (y el paso en Formulario.tsx) y el resto
   de la página se ajusta solo.
   - renglon: cómo se llama en la hoja ("lo que Juan IA ya sabe").
   - resumen: cómo se nombra en la frase de la sección de fuentes ("Lo que vendés, cuánto facturás… y qué te frena").
     Vacío = no se nombra (los datos de contacto).
   La hoja del costado muestra de a 5 renglones, como en LANDING-02: con más preguntas aparecen más hojas
   (6 → 5 + 1, 10 → 5 + 5…) y se pasan con ‹ ›. */
export const PREGUNTAS = [
  { renglon: "Lo que vendés", resumen: "lo que vendés" },
  { renglon: "Lo que facturás hoy", resumen: "cuánto facturás" },
  { renglon: "A dónde querés llegar", resumen: "a dónde querés llegar" },
  { renglon: "Lo que te frena", resumen: "qué te frena" },
  { renglon: "Te lo enviamos a", resumen: "" },
];
export const RENGLONES = PREGUNTAS.map((p) => p.renglon);
export const TOTAL_PREGUNTAS = PREGUNTAS.length;
export const POR_HOJA = 5;

/* "Lo que vendés, cuánto facturás, a dónde querés llegar y qué te frena" */
const nombradas = PREGUNTAS.map((p) => p.resumen).filter(Boolean);
const lista = nombradas.length > 1 ? `${nombradas.slice(0, -1).join(", ")} y ${nombradas.at(-1)}` : (nombradas[0] ?? "");
export const RESUMEN_PREGUNTAS = lista.charAt(0).toUpperCase() + lista.slice(1);
