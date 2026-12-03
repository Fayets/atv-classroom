/* Respaldo del cerebro en Canvas 2D, para navegadores sin WebGL: la misma cámara, la misma luz y la misma señal
   (región en rojo a medida que la alcanza la onda), con menos detalle: los puntos se agrupan en pocos trazados por tono. */
import { CAMARA, LUZ, SEMIEJES, TRONCO } from "./geometria/camara";
import type { DatosCerebro } from "./geometria/datosCerebro";
import type { Dibujo } from "./cerebroGL";

export function crearDibujo2D(
  canvas: HTMLCanvasElement,
  d: DatosCerebro,
): Dibujo | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let ancho = 1,
    alto = 1;
  // por punto: tono de tinta fijo (la luz no cambia con el leve giro) y distancia al tronco
  const tinta = new Float32Array(d.n),
    distancia = new Float32Array(d.n);
  for (let i = 0; i < d.n; i++) {
    const x = d.forma[i * 3],
      y = d.forma[i * 3 + 1],
      z = d.forma[i * 3 + 2];
    let nx = x / SEMIEJES[0] ** 2,
      ny = y / SEMIEJES[1] ** 2,
      nz = z / SEMIEJES[2] ** 2;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const cy = Math.cos(CAMARA.yaw),
      sy = Math.sin(CAMARA.yaw),
      cp = Math.cos(CAMARA.pitch),
      sp = Math.sin(CAMARA.pitch);
    const vx = nx * cy + nz * sy,
      vz1 = -nx * sy + nz * cy;
    const vy = ny * cp - vz1 * sp,
      vz = ny * sp + vz1 * cp;
    const lam = Math.max(0, vx * LUZ[0] + vy * LUZ[1] + vz * LUZ[2]);
    const borde = 1 - Math.abs(vz);
    tinta[i] =
      (0.42 + 0.5 * (1 - lam) + 0.3 * borde * borde) * (d.capa[i] ? 0.4 : 1);
    distancia[i] = Math.hypot(x - TRONCO[0], y - TRONCO[1], z - TRONCO[2]);
  }
  return {
    tipo: "2d",
    medir(a, h, r) {
      ancho = a;
      alto = h;
      canvas.width = Math.round(a * r);
      canvas.height = Math.round(h * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
    },
    pintar(e) {
      const cy = Math.cos(e.yaw),
        sy = Math.sin(e.yaw),
        cp = Math.cos(e.pitch),
        sp = Math.sin(e.pitch);
      const escala = Math.min(
        ancho / CAMARA.escalaAncho,
        alto / CAMARA.escalaAlto,
      );
      const tam = Math.min(2.4, Math.max(1.1, escala / 120));
      ctx.clearRect(0, 0, ancho, alto);
      // 5 tonos de carbón + 5 de rojo
      const caminos = Array.from({ length: 10 }, () => new Path2D());
      for (let i = 0; i < d.n; i++) {
        const x = d.forma[i * 3],
          y = d.forma[i * 3 + 1],
          z = d.forma[i * 3 + 2];
        const x1 = x * cy + z * sy,
          z1 = -x * sy + z * cy;
        const y2 = y * cp - z1 * sp,
          z2 = y * sp + z1 * cp;
        const p = CAMARA.distancia / (CAMARA.distancia - z2);
        const sx = ancho * CAMARA.centroX + x1 * escala * p,
          syy = alto * CAMARA.centroY - y2 * escala * p;
        const prof = Math.min(1, Math.max(0, (z2 + 1.4) / 2.8));
        const reg = d.region[i];
        const alcance =
          reg === e.activa
            ? Math.min(1, Math.max(0, (e.onda - distancia[i]) / 0.45))
            : 1;
        const rojo = e.pesos[reg] * alcance;
        const t = Math.min(0.95, tinta[i] * (0.55 + 0.45 * prof) + rojo * 0.22);
        const tono = Math.min(4, Math.floor(t * 5));
        const r = (tam * (0.72 + 0.5 * prof)) / 2;
        const camino = caminos[(rojo > 0.5 ? 5 : 0) + tono];
        camino.moveTo(sx + r, syy);
        camino.arc(sx, syy, r, 0, Math.PI * 2);
      }
      for (let k = 0; k < 10; k++) {
        const a = ((k % 5) + 0.7) / 5.2;
        ctx.fillStyle =
          k < 5
            ? `rgba(36,35,33,${a})`
            : `rgba(192,57,43,${Math.min(1, a + 0.2)})`;
        ctx.fill(caminos[k]);
      }
    },
    destruir() {},
  };
}
