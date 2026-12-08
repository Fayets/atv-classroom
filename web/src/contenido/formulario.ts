/* Las preguntas del formulario, en un solo lugar. Todo lo que dice cuántas son o cuáles son sale de acá:
   el porcentaje de avance (AVANCE, al final), "5 respuestas" y su resumen en la sección de fuentes, los íconos de la balanza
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
