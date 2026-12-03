/* La cámara de la lámina: la usan el dibujo WebGL, el de respaldo en Canvas 2D, el SVG estático (npm run cerebro) y
   las líneas que llevan cada fuente al tronco. Si cambia acá, cambia en todos y el paso del SVG al dibujo no salta.
   Ejes del cerebro: x izquierda-derecha, y arriba, z adelante (frente) - atrás (nuca). */
export const CAMARA = {
  yaw: 0.94, // giro: la frente mira a la derecha
  pitch: 0.14, // apenas desde arriba
  distancia: 7.5, // perspectiva suave (más chico = más profundidad)
  centroX: 0.5, // centro del cerebro en la caja, en fracción del ancho
  centroY: 0.5, // y del alto
  // escala en px por unidad: min(ancho / ESCALA_ANCHO, alto / ESCALA_ALTO)
  escalaAncho: 2.95,
  escalaAlto: 2.62,
};
// el pie del tronco cerebral: ahí entra la información (las tres líneas convergen en este punto)
export const TRONCO: [number, number, number] = [0, -0.98, -0.12];
// semiejes aproximados del cerebro (ya escalado) para estimar normales de la superficie
export const SEMIEJES: [number, number, number] = [1.0, 0.95, 1.3];
// la luz de la lámina, en el espacio de la cámara: de arriba a la izquierda y un poco de frente (normalizada)
export const LUZ: [number, number, number] = [-0.5195, 0.7193, 0.4615];

export function proyectar(
  x: number,
  y: number,
  z: number,
  ancho: number,
  alto: number,
  yaw = CAMARA.yaw,
  pitch = CAMARA.pitch,
) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const x1 = x * cy + z * sy,
    z1 = -x * sy + z * cy;
  const y2 = y * cp - z1 * sp,
    z2 = y * sp + z1 * cp;
  const escala = Math.min(ancho / CAMARA.escalaAncho, alto / CAMARA.escalaAlto);
  const p = CAMARA.distancia / (CAMARA.distancia - z2);
  return {
    x: ancho * CAMARA.centroX + x1 * escala * p,
    y: alto * CAMARA.centroY - y2 * escala * p,
    z: z2,
    p,
    escala,
  };
}
