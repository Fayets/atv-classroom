/* Ruido simplex 3D (Stefan Gustavson, dominio público), compacto. Lo usa la generación del cerebro para los pliegues
   (giros y surcos) y para repartir las partículas de forma orgánica. Determinista con su semilla. */
const G3 = 1 / 6,
  F3 = 1 / 3;
const GRAD = new Float32Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0,
  -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1,
]);

export function crearRuido(semilla: number) {
  const azar = aleatorio(semilla);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const perm = new Uint8Array(512),
    mod = new Uint8Array(512);
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255];
    mod[i] = perm[i] % 12;
  }

  return function ruido(x: number, y: number, z: number) {
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s),
      j = Math.floor(y + s),
      k = Math.floor(z + s);
    const t = (i + j + k) * G3;
    const x0 = x - (i - t),
      y0 = y - (j - t),
      z0 = z - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 1;
        k2 = 0;
      } else if (x0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      } else {
        i1 = 0;
        j1 = 0;
        k1 = 1;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      }
    } else {
      if (y0 < z0) {
        i1 = 0;
        j1 = 0;
        k1 = 1;
        i2 = 0;
        j2 = 1;
        k2 = 1;
      } else if (x0 < z0) {
        i1 = 0;
        j1 = 1;
        k1 = 0;
        i2 = 0;
        j2 = 1;
        k2 = 1;
      } else {
        i1 = 0;
        j1 = 1;
        k1 = 0;
        i2 = 1;
        j2 = 1;
        k2 = 0;
      }
    }
    const x1 = x0 - i1 + G3,
      y1 = y0 - j1 + G3,
      z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3,
      y2 = y0 - j2 + 2 * G3,
      z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3,
      y3 = y0 - 1 + 3 * G3,
      z3 = z0 - 1 + 3 * G3;
    const ii = i & 255,
      jj = j & 255,
      kk = k & 255;
    const esquina = (gi: number, xx: number, yy: number, zz: number) => {
      let t0 = 0.6 - xx * xx - yy * yy - zz * zz;
      if (t0 < 0) return 0;
      t0 *= t0;
      return (
        t0 *
        t0 *
        (GRAD[gi * 3] * xx + GRAD[gi * 3 + 1] * yy + GRAD[gi * 3 + 2] * zz)
      );
    };
    const n0 = esquina(mod[ii + perm[jj + perm[kk]]], x0, y0, z0);
    const n1 = esquina(
      mod[ii + i1 + perm[jj + j1 + perm[kk + k1]]],
      x1,
      y1,
      z1,
    );
    const n2 = esquina(
      mod[ii + i2 + perm[jj + j2 + perm[kk + k2]]],
      x2,
      y2,
      z2,
    );
    const n3 = esquina(mod[ii + 1 + perm[jj + 1 + perm[kk + 1]]], x3, y3, z3);
    return 32 * (n0 + n1 + n2 + n3); // aprox. en [-1, 1]
  };
}

/* Generador pseudoaleatorio con semilla (mulberry32): el cerebro sale igual en cada visita. */
export function aleatorio(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
