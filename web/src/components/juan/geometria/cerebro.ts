import { crearRuido, aleatorio } from "./ruido";

/* El cerebro de Juan IA: una estructura de partículas generada por código (no es un modelo descargado).
   - Dos hemisferios separados por la cisura, con lóbulo temporal, frente más baja y base aplanada.
   - Los pliegues (giros) salen de un ruido "en cresta" con el dominio deformado: las partículas se juntan sobre las
     crestas y dejan los surcos más oscuros, como en un cerebro real, pero dibujado con luz.
   - Cerebelo con láminas finas y tronco, para que la silueta se reconozca de perfil.
   - Una parte de las partículas va adentro (volumen), más tenues: le da profundidad sin postprocesado.
   Además de la forma final, cada partícula trae: de dónde arranca (la "nube" del despertar), su región (a qué fuente
   de conocimiento responde), una semilla, y si forma parte de un documento cuando salen los entregables.
   Ejes: x izquierda-derecha, y arriba, z adelante (frente) - atrás (nuca). Escala ~2,6 de largo. */

export type Cerebro = {
  n: number;
  forma: Float32Array; // xyz en el espacio del cerebro
  nube: Float32Array; // xyz de arranque (partículas sueltas)
  semilla: Float32Array; // 0..1
  region: Float32Array; // 0 experiencia propia (frente) · 1 clientes (arriba) · 2 formación (atrás y abajo)
  capa: Float32Array; // 0 superficie · 1 volumen interior
  doc: Float32Array; // xyz del lugar en un documento + w: 1 si sale a formar documento
  lineas: {
    pos: Float32Array;
    t: Float32Array;
    semilla: Float32Array;
    m: number;
  };
};

const ESCALA = 1.25;

export function generarCerebro(
  n: number,
  cantLineas: number,
  semillaGlobal = 7,
): Cerebro {
  const azar = aleatorio(semillaGlobal);
  const ruido = crearRuido(semillaGlobal * 13 + 1);
  const ruido2 = crearRuido(semillaGlobal * 31 + 5);
  const forma = new Float32Array(n * 3),
    nube = new Float32Array(n * 3),
    semilla = new Float32Array(n);
  const region = new Float32Array(n),
    capa = new Float32Array(n),
    doc = new Float32Array(n * 4);

  // Cresta de los pliegues en un punto: 1 sobre el giro, 0 en el fondo del surco
  const cresta = (x: number, y: number, z: number) => {
    const w = 0.55 * ruido2(x * 1.6, y * 1.6, z * 1.6);
    const v = ruido(x * 3.3 + w, y * 3.3 - w, z * 3.3 + w * 0.5);
    const r = 1 - Math.abs(v);
    return r * r;
  };

  let i = 0,
    intentos = 0;
  const poner = (x: number, y: number, z: number, reg: number, cap: number) => {
    forma[i * 3] = x * ESCALA;
    forma[i * 3 + 1] = y * ESCALA;
    forma[i * 3 + 2] = z * ESCALA;
    region[i] = reg;
    capa[i] = cap;
    semilla[i] = azar();
    i++;
  };
  const dir = () => {
    // dirección uniforme en la esfera
    const u = azar() * 2 - 1,
      th = azar() * Math.PI * 2,
      s = Math.sqrt(1 - u * u);
    return [s * Math.cos(th), u, s * Math.sin(th)];
  };

  while (i < n && intentos < n * 40) {
    intentos++;
    const tipo = azar();
    if (tipo < 0.875) {
      // ---- cerebro (hemisferios) ----
      const [dx, dy0, dz] = dir();
      const lado = dx >= 0 ? 1 : -1;
      let dy = dy0;
      // base aplanada y frente apenas más baja
      if (dy < 0) dy *= 0.78;
      if (dz > 0 && dy > 0) dy *= 1 - 0.12 * dz;
      // lóbulo temporal: un abultamiento abajo a los costados, hacia adelante
      const temporal =
        Math.exp(-((dy0 + 0.5) ** 2 / 0.045 + (dz - 0.12) ** 2 / 0.16)) *
        0.16 *
        Math.abs(dx);
      // nuca algo más larga
      const rz = dz < 0 ? 1.12 : 1.04;
      let x = lado * (0.04 + Math.abs(dx) * 0.7),
        y = dy * 0.84,
        z = dz * rz * 0.96;
      const k = 1 + temporal;
      x *= k;
      y *= k;
      z *= k;
      const r = cresta(x, y, z);
      // los pliegues desplazan la superficie: el giro sale apenas hacia afuera
      const desp = 1 + 0.05 * (r - 0.45);
      x *= desp;
      y *= desp;
      z *= desp;
      // aceptar más sobre las crestas que en los surcos; menos sobre la cara interna (la cisura)
      let p =
        0.1 + 0.9 * Math.pow(Math.min(1, Math.max(0, (r - 0.45) / 0.45)), 1.3);
      if (Math.abs(dx) < 0.12) p *= 0.3;
      if (azar() > p) continue;
      const reg = z > 0.32 ? 0 : z > -0.42 && y > -0.12 ? 1 : 2;
      if (azar() < 0.14) {
        // volumen: hacia adentro, más tenue
        const f = 0.5 + azar() * 0.44;
        poner(x * f, y * f, z * f, reg, 1);
      } else poner(x, y, z, reg, 0);
    } else if (tipo < 0.975) {
      // ---- cerebelo: dos lóbulos con láminas finas ----
      const [dx, dy, dz] = dir();
      const lado = dx >= 0 ? 1 : -1;
      const x = lado * (0.03 + Math.abs(dx) * 0.48),
        y = -0.52 + dy * 0.24,
        z = -0.8 + dz * 0.3;
      const lamina = Math.abs(Math.sin((y + 0.52) * 62 + z * 9));
      if (azar() > 0.25 + 0.75 * lamina) continue;
      if (dy > 0.55) continue; // queda tapado por el lóbulo occipital
      poner(x, y, z, 2, azar() < 0.2 ? 1 : 0);
    } else {
      // ---- tronco ----
      const t = azar();
      // corto, finito y un poco inclinado hacia adelante: casi todo queda escondido detrás de los lóbulos temporales
      const ang = azar() * Math.PI * 2,
        rad = 0.1 - t * 0.03;
      poner(
        Math.cos(ang) * rad,
        -0.36 - t * 0.4,
        -0.24 + t * 0.16 + Math.sin(ang) * rad,
        2,
        azar() < 0.5 ? 1 : 0,
      );
    }
  }
  // por si el muestreo no llegó (no debería): completar con puntos de superficie
  while (i < n) {
    const [dx, dy, dz] = dir();
    poner(dx * 0.7, dy * 0.6, dz * 1.05, 1, 1);
  }

  // ---- la nube del despertar: partículas sueltas en un disco amplio, un poco inclinado ----
  for (let j = 0; j < n; j++) {
    const ang = azar() * Math.PI * 2,
      rad = 3.2 + Math.pow(azar(), 0.7) * 6.5;
    nube[j * 3] = Math.cos(ang) * rad;
    nube[j * 3 + 1] = (azar() - 0.5) * 1.6 + Math.sin(ang * 2) * 0.4;
    nube[j * 3 + 2] = Math.sin(ang) * rad * 0.55 - 1.5;
  }

  // ---- documentos: 5 hojas en abanico; ~15 % de las partículas de superficie se van a formarlas ----
  const HOJAS = 5,
    AN = 0.86,
    AL = 1.14;
  for (let j = 0; j < n; j++) {
    if (capa[j] === 1 || azar() > 0.16) continue;
    const h = Math.floor(azar() * HOJAS),
      cx = (h - 2) * 1.02,
      cz = -Math.abs(h - 2) * 0.32,
      rot = (h - 2) * -0.16;
    let lx: number, ly: number;
    const q = azar();
    if (q < 0.26) {
      // contorno de la hoja
      const per = azar() * 2 * (AN + AL);
      if (per < AN) {
        lx = per - AN / 2;
        ly = AL / 2;
      } else if (per < AN + AL) {
        lx = AN / 2;
        ly = AL / 2 - (per - AN);
      } else if (per < 2 * AN + AL) {
        lx = AN / 2 - (per - AN - AL);
        ly = -AL / 2;
      } else {
        lx = -AN / 2;
        ly = -AL / 2 + (per - 2 * AN - AL);
      }
    } else {
      // renglones: un título más largo y después líneas de texto de largo variable
      const fila = Math.floor(azar() * 9);
      const largo = fila === 0 ? 0.62 : 0.4 + ((fila * 37) % 11) / 18;
      lx = -AN / 2 + 0.1 + azar() * (AN - 0.2) * Math.min(1, largo);
      ly =
        AL / 2 -
        0.16 -
        fila * 0.1 -
        (fila > 0 ? 0.06 : 0) +
        (azar() - 0.5) * 0.012;
    }
    doc[j * 4] = cx + lx * Math.cos(rot);
    doc[j * 4 + 1] = ly;
    doc[j * 4 + 2] = cz + lx * Math.sin(rot);
    doc[j * 4 + 3] = 1;
  }

  // ---- sinapsis: conexiones cortas entre vecinos de la superficie y algunos tractos largos ----
  const linPos: number[] = [],
    linT: number[] = [],
    linS: number[] = [];
  const sup: number[] = [];
  for (let j = 0; j < n; j++) if (capa[j] === 0) sup.push(j);
  let m = 0,
    tries = 0;
  while (m < cantLineas && tries < cantLineas * 6 && sup.length > 50) {
    tries++;
    const a = sup[Math.floor(azar() * sup.length)];
    const largo = azar() < 0.14;
    const [mn, mx] = largo ? [0.45, 1.1] : [0.07, 0.3];
    let mejor = -1,
      dMejor = Infinity;
    for (let c = 0; c < 36; c++) {
      const b = sup[Math.floor(azar() * sup.length)];
      if (b === a) continue;
      const dx = forma[a * 3] - forma[b * 3],
        dy = forma[a * 3 + 1] - forma[b * 3 + 1],
        dz = forma[a * 3 + 2] - forma[b * 3 + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d >= mn && d <= mx && d < dMejor) {
        dMejor = d;
        mejor = b;
      }
    }
    if (mejor < 0) continue;
    const s = azar();
    linPos.push(
      forma[a * 3],
      forma[a * 3 + 1],
      forma[a * 3 + 2],
      forma[mejor * 3],
      forma[mejor * 3 + 1],
      forma[mejor * 3 + 2],
    );
    linT.push(0, 1);
    linS.push(s, s);
    m++;
  }
  return {
    n,
    forma,
    nube,
    semilla,
    region,
    capa,
    doc,
    lineas: {
      pos: new Float32Array(linPos),
      t: new Float32Array(linT),
      semilla: new Float32Array(linS),
      m,
    },
  };
}
