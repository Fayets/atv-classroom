import { FORMAS } from "./formas";

/* La coreografía: qué se ve en cada estación y cómo se pasa de una a otra. Es una función PURA del progreso p.
   - Cada estación tiene una "llave": cámara, hacia dónde mira, la forma de las partículas, posición/giro/escala del
     objeto, sinapsis, corrientes de conocimiento, conocimiento visible adentro del cerebro (saber)
     y el tono del fondo.
   - Entre la estación k y k+1 la transición ocupa el tramo central (18 % a 82 %): cerca de cada estación hay una meseta
     quieta para leer. La cámara recorre una curva Catmull-Rom por sus posiciones.
   - ZONAS: si la estación tiene en el HTML un elemento [data-zona] visible, el motor ubica y escala el objeto para
     que entre justo en ese rectángulo (con la cámara de la llave). Así la composición la decide el layout de cada
     pantalla (celular chico, tablet, monitor) y el objeto nunca pisa el texto. `caja` es el tamaño del objeto (en
     sus unidades, a escala 1) visto de frente: medio ancho, medio alto y el centro vertical.
   Hay dos tablas: apaisada (PC, laptop, tablet acostada) y vertical (celular, tablet parada). */

export type V3 = [number, number, number];
export type Caja = { hw: number; hh: number; cy: number };
export type Llave = {
  cam: V3; mira: V3; fov: number;
  forma: number; pos: V3; rot: V3; escala: V3;
  sinapsis: number; brillo: number; nucleo: number; flujos: number; red: number; fuentes: number;
  saber: number; // documentos e imágenes visibles adentro del cerebro (0..1)
  fondo: V3; polvo: number;
  caja?: Caja; // para encajar en una zona
};

const L = (o: Partial<Llave> & { forma: number }): Llave => ({
  cam: [0, 0, 6.4], mira: [0, 0, 0], fov: 38,
  pos: [0, 0, 0], rot: [0.06, -1.35, 0], escala: [1, 1, 1],
  sinapsis: 0.5, brillo: 1, nucleo: 0.35, flujos: 0, red: 0, fuentes: 0, saber: 0,
  fondo: [0.055, 0.051, 0.047], polvo: 1,
  ...o,
});
const C = (r: number, g: number, b: number): V3 => [r / 255, g / 255, b / 255];
const { cerebro, pregunta, nube } = FORMAS;

// tamaños aproximados de cada forma vista de frente (unidades del objeto a escala 1)
export const CAJAS = {
  cerebro: { hw: 1.55, hh: 1.1, cy: 0.05 },
  hoja: { hw: 1.0, hh: 1.3, cy: 0 },
  grafico: { hw: 2.0, hh: 1.7, cy: 0.4 },
  pregunta: { hw: 0.95, hh: 1.68, cy: 0.29 }, // el gancho sube más de lo que baja el punto
  red: { hw: 3.3, hh: 2.9, cy: -0.2 }, // cerebro + red de Leverage (en vertical, con la red angosta)
  cargado: { hw: 1.55, hh: 1.15, cy: 0.05 },
  conFuentes: { hw: 2.05, hh: 1.75, cy: -0.05 },
};

// 02 · Entregables: detrás del Roadmap y las piezas no hay formas (se verían cortadas entre las tarjetas): las
// partículas se sueltan en un polvo quieto y tenue.
const polvoQuieto = (base: Partial<Llave>): Llave =>
  L({ forma: nube, rot: [0.18, 0, 0], sinapsis: 0, nucleo: 0, brillo: 0.3, fondo: C(15, 14, 12), polvo: 0.5, ...base });

/* 4 estaciones (feedback de Juan, 02/12): inicio con las tres fuentes entrando al cerebro, entregables, preguntas y
   tu Roadmap. El cerebro del inicio encaja en su zona (al costado del texto en PC, abajo en el celular) y las
   corrientes salen de las tarjetas de las fuentes (motor.ts → fuentesHTML). */
export const APAISADO: Llave[] = [
  // 01 · Inicio: el cerebro con sus tres fuentes de conocimiento
  L({ forma: cerebro, rot: [0.1, -1.5, 0], cam: [0, 0.05, 6.6], sinapsis: 0.8, brillo: 1.05, nucleo: 0.55, flujos: 1, fuentes: 1, saber: 0.3, fondo: C(18, 13, 11), caja: CAJAS.cerebro }),
  // 02 · Entregables: polvo quieto detrás del Roadmap
  polvoQuieto({ pos: [0, -0.4, -3], cam: [0, 0.1, 6.6], mira: [0, -0.05, 0] }),
  // 03 · Preguntas: un signo de pregunta de partículas (el punto en rojo)
  L({ forma: pregunta, pos: [2.85, 0.05, -0.6], rot: [0.04, -0.42, 0.04], escala: [0.88, 0.88, 0.88], cam: [0, 0, 7.2], sinapsis: 0, brillo: 0.85, nucleo: 0.2, fondo: C(17, 16, 14), polvo: 0.6, caja: CAJAS.pregunta }),
  // 04 · Tu Roadmap: el cerebro completo, cargado (encaja en su zona)
  L({ forma: cerebro, pos: [0, 0.3, 0], rot: [0.08, -1.38, 0], escala: [1.15, 1.15, 1.15], cam: [0, 0, 7.2], mira: [0, 0, 0], sinapsis: 0.75, brillo: 1.15, nucleo: 1, flujos: 0.25, saber: 1, fondo: C(19, 12, 10), polvo: 0.8, caja: CAJAS.cargado }),
];

const V = (o: Partial<Llave> & { forma: number }) => L({ cam: [0, 0, 8.6], mira: [0, 0, 0], fov: 46, ...o });
export const VERTICAL: Llave[] = [
  V({ forma: cerebro, rot: [0.1, -1.5, 0], sinapsis: 0.75, brillo: 1.05, nucleo: 0.55, flujos: 1, fuentes: 1, saber: 0.3, fondo: C(18, 13, 11), caja: CAJAS.cerebro }),
  polvoQuieto({ pos: [0, 0.2, -3.5], cam: [0, 0, 8.6], fov: 46, brillo: 0.24 }),
  V({ forma: pregunta, pos: [0, 2.3, -1], rot: [0.04, -0.4, 0.03], escala: [0.5, 0.5, 0.5], sinapsis: 0, brillo: 0.8, nucleo: 0.2, fondo: C(17, 16, 14), polvo: 0.6, caja: CAJAS.pregunta }),
  V({ forma: cerebro, pos: [0, 0.4, 0], rot: [0.08, -1.38, 0], escala: [0.8, 0.8, 0.8], sinapsis: 0.7, brillo: 1.1, nucleo: 1, flujos: 0.15, saber: 1, fondo: C(19, 12, 10), polvo: 0.8, caja: CAJAS.cargado }),
];

// ---- evaluación ----
export const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const mez = (a: number, b: number, t: number) => a + (b - a) * t;
const mezV = (a: V3, b: V3, t: number): V3 => [mez(a[0], b[0], t), mez(a[1], b[1], t), mez(a[2], b[2], t)];
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

export type Estado = Omit<Llave, "forma" | "caja"> & { desde: number; hacia: number; mezcla: number; k: number; t: number };

/* Tramo de transición: t = 0 en la meseta de k, 1 en la meseta de k+1 */
export const tramo = (p: number, n: number) => {
  const k = Math.max(0, Math.min(n - 2, Math.floor(p)));
  const f = Math.max(0, Math.min(1, p - k));
  return { k, t: suave((f - 0.18) / 0.64) };
};

/* Encaja una llave en un rectángulo de la pantalla (px): posición y escala para la cámara de la llave (objeto en z 0) */
export function encajar(l: Llave, r: { x: number; y: number; w: number; h: number }, W: number, H: number, alejar: number): Llave {
  if (!l.caja) return l;
  // si el layout no le deja lugar (pantallas muy bajas), el objeto no se dibuja: nunca va detrás del texto
  if (r.w < 60 || r.h < 56) return { ...l, brillo: 0, sinapsis: 0, nucleo: 0, flujos: 0, fuentes: 0, saber: 0 };
  const z = l.cam[2] * alejar;
  const k = (2 * z * Math.tan((l.fov * Math.PI) / 360)) / H; // unidades del mundo por píxel
  const esc = Math.min((r.w * k) / (2 * l.caja.hw), (r.h * k) / (2 * l.caja.hh));
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  return { ...l, mira: [l.cam[0], l.cam[1], 0], pos: [l.cam[0] + (cx - W / 2) * k, l.cam[1] - (cy - H / 2) * k - l.caja.cy * esc, 0], escala: [esc, esc, esc] };
}

export function estadoEn(p: number, tabla: Llave[]): Estado {
  const n = tabla.length;
  const { k, t } = tramo(p, n);
  const a = tabla[k], b = tabla[k + 1];
  const pa = tabla[Math.max(0, k - 1)], pb = tabla[Math.min(n - 1, k + 2)];
  const cam: V3 = [0, 1, 2].map((i) => catmull(pa.cam[i], a.cam[i], b.cam[i], pb.cam[i], t)) as V3;
  return {
    cam, mira: mezV(a.mira, b.mira, t), fov: mez(a.fov, b.fov, t),
    pos: mezV(a.pos, b.pos, t), rot: mezV(a.rot, b.rot, t), escala: mezV(a.escala, b.escala, t),
    sinapsis: mez(a.sinapsis, b.sinapsis, t), brillo: mez(a.brillo, b.brillo, t), nucleo: mez(a.nucleo, b.nucleo, t),
    flujos: mez(a.flujos, b.flujos, t), red: mez(a.red, b.red, t), fuentes: mez(a.fuentes, b.fuentes, t), saber: mez(a.saber, b.saber, t),
    fondo: mezV(a.fondo, b.fondo, t), polvo: mez(a.polvo, b.polvo, t),
    desde: a.forma, hacia: b.forma, mezcla: t, k, t,
  };
}
