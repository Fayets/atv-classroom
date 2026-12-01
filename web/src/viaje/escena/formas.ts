import { aleatorio } from "./ruido";
import { generarCerebro } from "./cerebro";

/* Las formas del universo de Juan IA. Son TODAS las mismas partículas: cada una tiene un lugar en cada forma y el
   motor las lleva de una a otra (morphing real entre superficies muestreadas, no un fundido de imágenes).
   Formas (índice = el que usa el shader):
     0 cerebro    · la inteligencia (procedural: pliegues, hemisferios, cerebelo)
     1 hoja       · un documento hecho (capítulo "La diferencia")
     2 abanico    · cinco entregables, uno por categoría
     3 marco      · el marco de la app de Juan IA (cuadrado unitario: el motor lo estira al tamaño del panel HTML)
     4 grafico    · crecimiento: barras que suben y una curva (Resultados)
     5 pregunta   · un signo de pregunta en volumen, con el punto en rojo (Preguntas)
     6 nube       · partículas sueltas (el despertar)
   Tono por forma (aTonoA = formas 0..3, aTonoB = formas 4..6): 0 marfil · 1 rojo · 2 kraft · 3 tenue.
   Todas en el espacio del objeto, centradas, de ~2,6 unidades de ancho. */

export const FORMAS = { cerebro: 0, hoja: 1, abanico: 2, marco: 3, grafico: 4, pregunta: 5, nube: 6 } as const;
export type NombreForma = keyof typeof FORMAS;

// Centros de las 5 hojas del abanico (para anclar las etiquetas HTML)
export const HOJAS_ABANICO: [number, number, number][] = [-2, -1, 0, 1, 2].map((h) => [h * 1.3, Math.abs(h) * -0.04, -Math.abs(h) * 0.26]);
const ROT_ABANICO = (h: number) => h * -0.13;

/* El trazo del signo de pregunta (en el plano x-y, centrado): el gancho (arco), la curva que baja al centro y el palo.
   Se muestrea una vez en una polilínea con su largo acumulado, para repartir las partículas parejo a lo largo. */
const TRAZO_PREGUNTA = (() => {
  const pts: [number, number][] = [];
  const cx = 0, cy = 0.83, r = 0.68;
  for (let i = 0; i <= 60; i++) { const a = (205 - (i / 60) * 245) * (Math.PI / 180); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  // curva (Bézier cúbica) que sigue la tangente del arco y baja vertical al palo
  const [x0, y0] = pts[pts.length - 1], t0 = -40 * (Math.PI / 180), tx = Math.sin(t0), ty = -Math.cos(t0);
  const b: [number, number][] = [[x0, y0], [x0 + tx * 0.32, y0 + ty * 0.32], [0, 0.06], [0, -0.25]];
  for (let i = 1; i <= 30; i++) {
    const u = i / 30, v = 1 - u;
    pts.push([v * v * v * b[0][0] + 3 * v * v * u * b[1][0] + 3 * v * u * u * b[2][0] + u * u * u * b[3][0], v * v * v * b[0][1] + 3 * v * v * u * b[1][1] + 3 * v * u * u * b[2][1] + u * u * u * b[3][1]]);
  }
  for (let i = 1; i <= 8; i++) pts.push([0, -0.25 - (i / 8) * 0.27]); // el palo
  const largo = [0];
  for (let i = 1; i < pts.length; i++) largo.push(largo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, largo, total: largo[largo.length - 1] };
})();
const PUNTO_PREGUNTA: [number, number] = [0, -0.98]; // el punto (en rojo)

export type Universo = {
  n: number;
  formas: Float32Array[]; // 7 × (n·3)
  tonoA: Float32Array; // n·4
  tonoB: Float32Array; // n·3
  datos: Float32Array; // n·3: semilla, región del cerebro, capa
  lineas: { pos: Float32Array; t: Float32Array; semilla: Float32Array; m: number };
};

export function generarUniverso(n: number, cantLineas: number): Universo {
  const azar = aleatorio(41);
  const c = generarCerebro(n, cantLineas);
  const hoja = new Float32Array(n * 3), abanico = new Float32Array(n * 3), marco = new Float32Array(n * 3);
  const grafico = new Float32Array(n * 3), pregunta = new Float32Array(n * 3);
  const tonoA = new Float32Array(n * 4), tonoB = new Float32Array(n * 3), datos = new Float32Array(n * 3);

  // Un documento de ancho AN × alto AL en (lx, ly) local: devuelve punto y tono. Renglones de texto, título, margen rojo.
  const puntoDocumento = (AN: number, AL: number, estilo: number): [number, number, number] => {
    const q = azar();
    if (q < 0.2) {
      // contorno
      const per = azar() * 2 * (AN + AL);
      let x, y;
      if (per < AN) { x = per - AN / 2; y = AL / 2; }
      else if (per < AN + AL) { x = AN / 2; y = AL / 2 - (per - AN); }
      else if (per < 2 * AN + AL) { x = AN / 2 - (per - AN - AL); y = -AL / 2; }
      else { x = -AN / 2; y = -AL / 2 + (per - 2 * AN - AL); }
      return [x, y, 0];
    }
    if (q < 0.27) return [-AN / 2 + AN * 0.12, -AL / 2 + azar() * AL, 1]; // margen rojo
    if (q < 0.36) {
      // título (más denso)
      return [-AN / 2 + AN * 0.2 + azar() * AN * 0.55, AL / 2 - AL * 0.12 + (azar() - 0.5) * AL * 0.02, 0];
    }
    if (estilo === 1 && q < 0.6) {
      // historias: 4 pantallitas verticales abajo
      const k = Math.floor(azar() * 4), w = AN * 0.15, h = w * 1.7, cx = -AN / 2 + AN * 0.24 + k * AN * 0.2, cy = -AL / 2 + AL * 0.2;
      const per = azar();
      return per < 0.7 ? [cx + (azar() - 0.5) * w, cy + (azar() - 0.5) * h, 2] : [cx + (azar() - 0.5) * w * 0.6, cy - h * 0.25 + (azar() - 0.5) * 0.02, 0];
    }
    if (estilo === 4 && q < 0.62) {
      // números: barras de embudo
      const k = Math.floor(azar() * 4), largo = [0.9, 0.62, 0.42, 0.18][k];
      return [-AN / 2 + AN * 0.2 + azar() * AN * 0.6 * largo, -AL / 2 + AL * 0.36 - k * AL * 0.07, k === 3 ? 1 : 2];
    }
    // renglones de texto de largo variable
    const filas = 11, fila = Math.floor(azar() * filas);
    const largo = 0.35 + ((fila * 37 + estilo * 13) % 11) / 16;
    const sec = fila % 4 === 0; // rótulo de sección: corto y rojo
    const x = -AN / 2 + AN * 0.2 + azar() * AN * 0.68 * Math.min(1, sec ? 0.3 : largo);
    const y = AL / 2 - AL * 0.22 - fila * (AL * 0.062) + (azar() - 0.5) * 0.008;
    return [x, y, sec ? 1 : 0];
  };

  for (let i = 0; i < n; i++) {
    const s = c.semilla[i];
    datos[i * 3] = s; datos[i * 3 + 1] = c.region[i]; datos[i * 3 + 2] = c.capa[i];
    const fondo = azar() < 0.22; // una parte queda como polvo alrededor de cada forma (profundidad, no relleno)

    // ---- 1 · hoja: un documento grande, apenas curvado ----
    {
      let x, y, z, t;
      if (fondo) { x = (azar() - 0.5) * 3.2; y = (azar() - 0.5) * 3.6; z = -0.4 - azar() * 1.4; t = 3; }
      else { const [lx, ly, tt] = puntoDocumento(1.9, 2.5, 0); x = lx; y = ly; z = -0.08 * lx * lx + (azar() - 0.5) * 0.02; t = tt; }
      hoja.set([x, y, z], i * 3); tonoA[i * 4 + 1] = t;
    }
    // ---- 2 · abanico: cinco entregables ----
    {
      let x, y, z, t;
      if (fondo) { x = (azar() - 0.5) * 7; y = (azar() - 0.5) * 2.8; z = -1 - azar() * 2; t = 3; }
      else {
        const h = Math.floor(azar() * 5) - 2;
        const [lx, ly, tt] = puntoDocumento(0.98, 1.3, h + 2);
        const r = ROT_ABANICO(h), [cx, cy, cz] = HOJAS_ABANICO[h + 2];
        x = cx + lx * Math.cos(r); y = cy + ly; z = cz + lx * Math.sin(r); t = tt;
      }
      abanico.set([x, y, z], i * 3); tonoA[i * 4 + 2] = t;
    }
    // ---- 3 · marco de la app: cuadrado unitario con esquinas redondeadas, borde doble, resplandor detrás ----
    {
      let x, y, z, t;
      const q = azar();
      if (q < 0.42) {
        // borde con esquinas redondeadas (radio 0.06 del lado)
        const rad = 0.06, lado = 1 - 2 * rad, perR = 2 * Math.PI * rad, total = 4 * lado + perR;
        let u = azar() * total;
        const capa2 = azar() < 0.3 ? 0.012 : 0;
        if (u < lado) { x = -0.5 + rad + u; y = 0.5 + capa2; }
        else if ((u -= lado) < lado) { x = 0.5 + capa2; y = 0.5 - rad - u; }
        else if ((u -= lado) < lado) { x = 0.5 - rad - u; y = -0.5 - capa2; }
        else if ((u -= lado) < lado) { x = -0.5 - capa2; y = -0.5 + rad + u; }
        else { u -= lado; const a = (u / perR) * Math.PI * 2, k = Math.floor(a / (Math.PI / 2)); const cx = [0.5 - rad, -0.5 + rad, -0.5 + rad, 0.5 - rad][k], cy = [0.5 - rad, 0.5 - rad, -0.5 + rad, -0.5 + rad][k]; x = cx + Math.cos(a) * rad; y = cy + Math.sin(a) * rad; }
        z = 0; t = azar() < 0.08 ? 1 : 0;
      } else if (q < 0.5) {
        // barra superior de la ventana
        x = -0.5 + azar(); y = 0.5 - 0.055 + (azar() - 0.5) * 0.004; z = 0; t = 3;
      } else {
        // resplandor detrás del panel: lámina de polvo tenue que se abre hacia atrás
        const k = azar();
        x = (azar() - 0.5) * (1.2 + k * 0.8); y = (azar() - 0.5) * (1.2 + k * 0.8); z = -0.15 - k * 1.6; t = 3;
      }
      marco.set([x, y, z], i * 3); tonoA[i * 4 + 3] = t;
    }
    // ---- 4 · gráfico de crecimiento ----
    {
      let x, y, z, t;
      const q = azar();
      if (fondo) { x = (azar() - 0.5) * 5; y = (azar() - 0.5) * 3.4; z = -1 - azar() * 2; t = 3; }
      else if (q < 0.62) {
        // 9 barras que crecen
        const k = Math.floor(azar() * 9), alto = 0.35 + Math.pow(k / 8, 1.6) * 2.2, cx = -1.6 + k * 0.4;
        const enBorde = azar() < 0.55;
        x = cx + (enBorde ? (azar() < 0.5 ? -0.13 : 0.13) : (azar() - 0.5) * 0.26);
        y = -1.25 + (enBorde ? azar() * alto : (azar() < 0.5 ? alto : azar() * alto));
        z = (azar() - 0.5) * 0.26; t = k === 8 ? 1 : k > 5 ? 2 : 0;
      } else if (q < 0.86) {
        // la curva que sube por encima
        const u = azar(), xx = -1.8 + u * 3.6;
        x = xx; y = -0.95 + Math.pow(u, 1.8) * 2.75 + 0.25 + (azar() - 0.5) * 0.02; z = 0.2 + (azar() - 0.5) * 0.02; t = 1;
      } else { x = -1.9 + azar() * 3.8; y = -1.27; z = (azar() - 0.5) * 0.3; t = 3; }
      grafico.set([x, y, z], i * 3); tonoB[i * 3] = t;
    }
    // ---- 5 · signo de pregunta: un tubo que sigue el trazo, el punto rojo y polvo alrededor ----
    {
      let x, y, z, t;
      const ESC = 1.2, TUBO = 0.105, q = azar();
      if (q < 0.6) {
        // el trazo: un punto al azar a lo largo (parejo por largo) y alrededor del tubo
        const objetivo = azar() * TRAZO_PREGUNTA.total, { pts, largo } = TRAZO_PREGUNTA;
        let lo = 0, hi = largo.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (largo[m] < objetivo) lo = m; else hi = m; }
        const f = (objetivo - largo[lo]) / Math.max(1e-6, largo[hi] - largo[lo]);
        const px = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, py = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f;
        const dx = pts[hi][0] - pts[lo][0], dy = pts[hi][1] - pts[lo][1], dl = Math.hypot(dx, dy) || 1;
        const nx = -dy / dl, ny = dx / dl, giro = azar() * Math.PI * 2, rr = TUBO * (0.82 + azar() * 0.18);
        x = (px + nx * Math.cos(giro) * rr) * ESC; y = (py + ny * Math.cos(giro) * rr) * ESC; z = Math.sin(giro) * rr * ESC;
        t = azar() < 0.04 ? 1 : 0;
      } else if (q < 0.7) {
        // el punto: una esfera chica, roja
        const u = azar() * 2 - 1, a = azar() * Math.PI * 2, sq = Math.sqrt(1 - u * u), rr = 0.15 * (0.8 + azar() * 0.2);
        x = (PUNTO_PREGUNTA[0] + sq * Math.cos(a) * rr) * ESC; y = (PUNTO_PREGUNTA[1] + u * rr) * ESC; z = sq * Math.sin(a) * rr * ESC; t = 1;
      } else {
        // polvo: una cáscara amplia y tenue
        const u = azar() * 2 - 1, a = azar() * Math.PI * 2, sq = Math.sqrt(1 - u * u), r = 1.9 + azar() * 1.5;
        x = sq * Math.cos(a) * r; y = u * r * 0.85; z = sq * Math.sin(a) * r * 0.7 - 0.4; t = 3;
      }
      pregunta.set([x, y, z], i * 3); tonoB[i * 3 + 1] = t;
    }
    tonoA[i * 4] = c.capa[i] === 1 ? 3 : 0; // cerebro: el volumen interior más tenue
    tonoB[i * 3 + 2] = 3; // nube
  }
  return { n, formas: [c.forma, hoja, abanico, marco, grafico, pregunta, c.nube], tonoA, tonoB, datos, lineas: c.lineas };
}
