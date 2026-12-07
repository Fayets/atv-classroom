/* La forma del iceberg, compartida por la escena 3D y por el dibujo SVG de respaldo (sin WebGL).
   Unidades del mundo 3D: el agua está en y = 0, la punta sube hasta CIMA y la masa sumergida baja hasta FONDO.
   La masa de abajo es ~4 veces la de arriba (como un iceberg real), pero las capas son una METÁFORA: su tamaño no
   representa cantidades. */

export const CIMA = 1.75;
export const FONDO = -4.95;
/* Bandas de cada capa en y local: [desde, hasta]. 0 = la punta (arriba del agua), 1–3 = los pilares. */
export const BANDAS: [number, number][] = [[0, 3], [-1.55, 0], [-3.15, -1.55], [-5.3, -3.15]];
/* Dónde se engancha el conector de cada capa (altura local). */
export const ANCLAS_Y = [0.72, -0.78, -2.35, -3.95];
export const ANGULO_ANCLA = 0.5; // radianes desde el costado derecho hacia la cámara

const PERFIL: [number, number][] = [
  [1.75, 0], [1.5, 0.2], [1.15, 0.4], [0.7, 0.62], [0.25, 0.84], [0.0, 1.0], [-0.4, 1.5], [-1.05, 2.0], [-1.85, 2.3],
  [-2.65, 2.25], [-3.4, 1.95], [-4.0, 1.5], [-4.45, 0.98], [-4.78, 0.45], [-4.95, 0],
];

/* Radio de la sección horizontal a la altura y (interpolación suave entre los puntos del perfil). */
export function perfil(y: number): number {
  if (y >= PERFIL[0][0]) return 0;
  if (y <= PERFIL[PERFIL.length - 1][0]) return 0;
  for (let i = 0; i < PERFIL.length - 1; i++) {
    const [y0, r0] = PERFIL[i], [y1, r1] = PERFIL[i + 1];
    if (y <= y0 && y >= y1) {
      const t = (y0 - y) / (y0 - y1);
      const p = PERFIL[i - 1]?.[1] ?? r0, n = PERFIL[i + 2]?.[1] ?? r1;
      // Catmull-Rom entre r0 y r1
      const t2 = t * t, t3 = t2 * t;
      return Math.max(0, 0.5 * (2 * r0 + (-p + r1) * t + (2 * p - 5 * r0 + 4 * r1 - n) * t2 + (-p + 3 * r0 - 3 * r1 + n) * t3));
    }
  }
  return 0;
}

/* Ruido de valor 3D suave (determinista, sin dependencias). */
function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const suave = (t: number) => t * t * (3 - 2 * t);
export function ruido(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = suave(x - xi), yf = suave(y - yi), zf = suave(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
}
export function fbm(x: number, y: number, z: number) {
  return 0.55 * ruido(x, y, z) + 0.3 * ruido(x * 2.1 + 7, y * 2.1, z * 2.1) + 0.15 * ruido(x * 4.3, y * 4.3 + 3, z * 4.3);
}

/* Inclinación: la punta se corre un poco a la derecha (silueta menos simétrica). */
export const inclinacion = (y: number) => 0.32 * Math.max(0, y) / CIMA - 0.12 * Math.max(0, -y - 2) / 3;

/* Radio en una altura y un ángulo, con irregularidad. */
export function radio(y: number, ang: number) {
  const n = fbm(Math.cos(ang) * 1.1 + 3, y * 0.5, Math.sin(ang) * 1.1 + 3);
  const fino = ruido(Math.cos(ang) * 4 + 9, y * 2.4, Math.sin(ang) * 4 + 9);
  // escalones (repisas) y un óvalo: menos bola, más bloque de hielo
  const repisa = 0.07 * Math.sin(y * 3.3 + Math.cos(ang) * 1.7) * (y < 0 ? 1 : 0.4);
  const ovalo = 1 + 0.13 * Math.cos(2 * ang + 0.6);
  return perfil(y) * ovalo * (1 + (n - 0.5) * 0.62 + (fino - 0.5) * 0.1 + repisa);
}

/* Picos de la punta: sube o baja los vértices de arriba para que no termine en un cono. */
export function picos(x: number, y: number, z: number) {
  if (y < 0.2) return 0;
  const k = Math.min(1, (y - 0.2) / (CIMA - 0.2));
  return (fbm(x * 2.4 + 11, 4, z * 2.4 + 11) - 0.48) * 1.35 * k * k;
}

/* Contorno lateral para el SVG de respaldo: puntos [x, y] en unidades del mundo (sentido horario). */
export function contorno(pasos = 64): [number, number][] {
  const der: [number, number][] = [], izq: [number, number][] = [];
  for (let i = 0; i <= pasos; i++) {
    const y = CIMA - (CIMA - FONDO) * (i / pasos);
    der.push([radio(y, 0) + inclinacion(y), y]);
    izq.push([-radio(y, Math.PI) + inclinacion(y), y]);
  }
  // la punta con tres picos en vez de un vértice
  const punta: [number, number][] = [[-0.34 + inclinacion(1.2), 1.22], [-0.12 + inclinacion(1.5), 1.58], [0.06 + inclinacion(1.35), 1.36], [0.22 + inclinacion(CIMA), CIMA], [0.42 + inclinacion(1.3), 1.3]];
  const d = der.filter(([, y]) => y < 1.2);
  const z = izq.filter(([, y]) => y < 1.2).reverse();
  return [...punta, ...d, ...z];
}
