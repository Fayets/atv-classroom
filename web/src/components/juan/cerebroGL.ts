/* El cerebro como lámina viva: un grabado en tinta sobre papel, dibujado con WebGL (sin librerías).
   - Cada partícula es un punto de tinta. La luz viene de arriba a la izquierda: del lado en sombra los puntos son más
     grandes y oscuros, del lado iluminado casi desaparecen; el contorno se marca solo (como un punteado a mano).
   - Las conexiones neuronales son trazos finos entre vecinos de la superficie; los tractos salen del tronco cerebral
     hacia cada región.
   - Cuando se activa una fuente, la señal entra por el tronco y avanza por el volumen: lo que va alcanzando de esa región
     se tiñe de rojo y por sus tractos corren pulsos. Las demás regiones apenas notan el paso de la onda.
   - Composición correcta sobre el papel (alfa premultiplicado), sin brillos ni postprocesado.
   Si el navegador no da WebGL, devuelve null y el ciclo usa el dibujo de respaldo en Canvas 2D. */
import { CAMARA, LUZ, SEMIEJES, TRONCO } from "./geometria/camara";
import type { DatosCerebro } from "./geometria/datosCerebro";

export type EstadoDibujo = {
  pesos: number[]; // rojo de cada región (0..1), con su transición
  activa: number; // región activa
  onda: number; // radio de la señal desde el tronco (unidades del cerebro); >3,5 = ya llegó a todo
  tiempo: number; // segundos, para los pulsos
  yaw: number;
  pitch: number;
};
export type Dibujo = {
  tipo: "webgl" | "2d";
  medir: (ancho: number, alto: number, dpr: number) => void;
  pintar: (e: EstadoDibujo) => void;
  destruir: () => void;
};

const VS_PUNTOS = `
attribute vec3 aPos;
attribute vec3 aInfo; // región, capa, semilla
uniform vec2 uRes; uniform vec2 uCentro; uniform float uEscala; uniform float uDist;
uniform mat3 uRot; uniform vec3 uLuz; uniform vec3 uSemi; uniform vec3 uTronco;
uniform vec3 uPesos; uniform float uActiva; uniform float uOnda; uniform float uTam;
varying vec4 vColor;
void main() {
  vec3 v = uRot * aPos;
  float p = uDist / (uDist - v.z);
  vec2 s = uCentro + vec2(v.x, -v.y) * uEscala * p;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  vec3 n = normalize(uRot * (aPos / (uSemi * uSemi)));
  float lam = max(dot(n, uLuz), 0.0);
  float borde = 1.0 - abs(n.z);
  float prof = clamp((v.z + 1.4) / 2.8, 0.0, 1.0);
  float tinta = (0.42 + 0.5 * (1.0 - lam) + 0.3 * borde * borde) * (0.55 + 0.45 * prof);
  tinta *= mix(1.0, 0.4, aInfo.y);
  float reg = aInfo.x;
  float peso = reg < 0.5 ? uPesos.x : (reg < 1.5 ? uPesos.y : uPesos.z);
  float activa = 1.0 - step(0.5, abs(reg - uActiva));
  float d = distance(aPos, uTronco);
  float alcance = smoothstep(uOnda, uOnda - 0.45, d);
  float frente = exp(-pow((d - uOnda) / 0.1, 2.0)) * step(uOnda, 3.4);
  float rojo = peso * mix(1.0, alcance, activa);
  float paso = frente * mix(0.3, 1.0, activa);
  vec3 carbon = vec3(0.141, 0.137, 0.129);
  vec3 tintaRoja = vec3(0.753, 0.224, 0.169);
  vec3 color = mix(carbon, tintaRoja, clamp(rojo + paso * 0.6, 0.0, 1.0));
  float a = clamp(tinta + rojo * 0.22 + paso * 0.35, 0.0, 0.95);
  vColor = vec4(color * a, a);
  gl_PointSize = uTam * (0.72 + 0.5 * prof + 0.3 * (1.0 - lam)) * (1.0 + 0.32 * rojo + 0.8 * paso);
}`;
const FS_PUNTOS = `
precision mediump float;
varying vec4 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vColor * smoothstep(0.5, 0.3, d);
}`;
const VS_TRAZOS = `
attribute vec3 aPos;
attribute vec4 aDatos; // t a lo largo del trazo, semilla, región, tipo (0 sinapsis, 1 tracto)
uniform vec2 uRes; uniform vec2 uCentro; uniform float uEscala; uniform float uDist;
uniform mat3 uRot; uniform vec3 uTronco; uniform vec3 uPesos; uniform float uActiva; uniform float uOnda;
varying float vT; varying float vSem; varying float vRojo; varying float vBase; varying float vTipo;
void main() {
  vec3 v = uRot * aPos;
  float p = uDist / (uDist - v.z);
  vec2 s = uCentro + vec2(v.x, -v.y) * uEscala * p;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  float prof = clamp((v.z + 1.4) / 2.8, 0.0, 1.0);
  float reg = aDatos.z;
  float peso = reg < 0.5 ? uPesos.x : (reg < 1.5 ? uPesos.y : uPesos.z);
  float activa = 1.0 - step(0.5, abs(reg - uActiva));
  float alcance = smoothstep(uOnda, uOnda - 0.45, distance(aPos, uTronco));
  vRojo = peso * mix(1.0, alcance, activa);
  vBase = (aDatos.w > 0.5 ? 0.045 : 0.06) * (0.35 + 0.65 * prof);
  vT = aDatos.x; vSem = aDatos.y; vTipo = aDatos.w;
}`;
const FS_TRAZOS = `
precision mediump float;
uniform float uTiempo;
varying float vT; varying float vSem; varying float vRojo; varying float vBase; varying float vTipo;
void main() {
  float vel = vTipo > 0.5 ? 0.42 : 0.9;
  float ancho = vTipo > 0.5 ? 0.06 : 0.16;
  float pulso = exp(-pow((vT - fract(uTiempo * vel + vSem)) / ancho, 2.0));
  vec3 color = mix(vec3(0.141, 0.137, 0.129), vec3(0.753, 0.224, 0.169), clamp(vRojo * 1.4, 0.0, 1.0));
  float a = vBase + vRojo * (vTipo > 0.5 ? 0.2 + 0.6 * pulso : 0.07 + 0.4 * pulso);
  gl_FragColor = vec4(color * a, a);
}`;

function compilar(gl: WebGLRenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [tipo, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s) || "sombreador");
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p) || "programa");
  return p;
}

/* Trazos: sinapsis cortas entre vecinos de la superficie y tractos desde el tronco hasta cada región. */
function armarTrazos(d: DatosCerebro, sinapsis: number, tractos: number) {
  const pos: number[] = [],
    datos: number[] = [];
  let s = 12345;
  const azar = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const sup: number[] = [];
  for (let i = 0; i < d.n; i++) if (d.capa[i] === 0) sup.push(i);
  const f = d.forma;
  let m = 0,
    intentos = 0;
  while (m < sinapsis && intentos < sinapsis * 8) {
    intentos++;
    const a = sup[Math.floor(azar() * sup.length)];
    let mejor = -1,
      dMejor = Infinity;
    for (let c = 0; c < 40; c++) {
      const b = sup[Math.floor(azar() * sup.length)];
      if (b === a || d.region[b] !== d.region[a]) continue;
      const dist = Math.hypot(
        f[a * 3] - f[b * 3],
        f[a * 3 + 1] - f[b * 3 + 1],
        f[a * 3 + 2] - f[b * 3 + 2],
      );
      if (dist > 0.08 && dist < 0.34 && dist < dMejor) {
        dMejor = dist;
        mejor = b;
      }
    }
    if (mejor < 0) continue;
    const sem = azar();
    pos.push(f[a * 3], f[a * 3 + 1], f[a * 3 + 2]);
    pos.push(f[mejor * 3], f[mejor * 3 + 1], f[mejor * 3 + 2]);
    datos.push(0, sem, d.region[a], 0, 1, sem, d.region[a], 0);
    m++;
  }
  // tractos: curvas desde el pie del tronco, suben por el centro y se abren hacia un punto de cada región
  const PASOS = 22;
  for (let reg = 0; reg < 3; reg++) {
    const propios = sup.filter((i) => d.region[i] === reg);
    for (let k = 0; k < tractos; k++) {
      const fin = propios[Math.floor(azar() * propios.length)];
      const p0 = TRONCO,
        p1 = [
          (azar() - 0.5) * 0.12,
          TRONCO[1] + 0.62 + azar() * 0.2,
          TRONCO[2] + (azar() - 0.5) * 0.2,
        ],
        p3 = [f[fin * 3] * 0.94, f[fin * 3 + 1] * 0.94, f[fin * 3 + 2] * 0.94],
        p2 = [p3[0] * 0.45, p3[1] * 0.35 + 0.1, p3[2] * 0.55];
      const sem = azar();
      let prev: number[] | null = null;
      for (let j = 0; j <= PASOS; j++) {
        const t = j / PASOS,
          u = 1 - t;
        const q = [0, 1, 2].map(
          (e) =>
            u * u * u * p0[e] +
            3 * u * u * t * p1[e] +
            3 * u * t * t * p2[e] +
            t * t * t * p3[e],
        );
        if (prev) {
          pos.push(...prev, ...q);
          datos.push((j - 1) / PASOS, sem, reg, 1, t, sem, reg, 1);
        }
        prev = q;
      }
    }
  }
  return { pos: new Float32Array(pos), datos: new Float32Array(datos) };
}

export function crearDibujoGL(
  canvas: HTMLCanvasElement,
  d: DatosCerebro,
  opciones: { sinapsis: number; tractos: number },
  alPerder: () => void,
): Dibujo | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    }) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;
  let progPuntos: WebGLProgram, progTrazos: WebGLProgram;
  try {
    progPuntos = compilar(gl, VS_PUNTOS, FS_PUNTOS);
    progTrazos = compilar(gl, VS_TRAZOS, FS_TRAZOS);
  } catch {
    return null;
  }
  const info = new Float32Array(d.n * 3);
  for (let i = 0; i < d.n; i++) {
    info[i * 3] = d.region[i];
    info[i * 3 + 1] = d.capa[i];
    info[i * 3 + 2] = d.semilla[i];
  }
  const trazos = armarTrazos(d, opciones.sinapsis, opciones.tractos);
  const bufer = (datos: Float32Array) => {
    const b = gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
    gl!.bufferData(gl!.ARRAY_BUFFER, datos, gl!.STATIC_DRAW);
    return b;
  };
  const bPos = bufer(d.forma),
    bInfo = bufer(info),
    bTPos = bufer(trazos.pos),
    bTDatos = bufer(trazos.datos);
  const nTrazos = trazos.pos.length / 3;
  const ub = (p: WebGLProgram) => (n: string) => gl!.getUniformLocation(p, n);
  const uP = ub(progPuntos),
    uT = ub(progTrazos);
  const atributo = (
    p: WebGLProgram,
    nombre: string,
    b: WebGLBuffer | null,
    tam: number,
  ) => {
    const loc = gl!.getAttribLocation(p, nombre);
    if (loc < 0) return;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
    gl!.enableVertexAttribArray(loc);
    gl!.vertexAttribPointer(loc, tam, gl!.FLOAT, false, 0, 0);
  };
  let ancho = 1,
    alto = 1,
    dpr = 1;
  let perdido = false;
  const perder = (e: Event) => {
    e.preventDefault();
    perdido = true;
    alPerder();
  };
  canvas.addEventListener("webglcontextlost", perder);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    tipo: "webgl",
    medir(a, h, r) {
      ancho = a;
      alto = h;
      dpr = r;
      canvas.width = Math.max(1, Math.round(a * r));
      canvas.height = Math.max(1, Math.round(h * r));
      gl!.viewport(0, 0, canvas.width, canvas.height);
    },
    pintar(e) {
      if (perdido || !gl) return;
      const cy = Math.cos(e.yaw),
        sy = Math.sin(e.yaw),
        cp = Math.cos(e.pitch),
        sp = Math.sin(e.pitch);
      const rot = new Float32Array([
        cy,
        sy * sp,
        -sy * cp,
        0,
        cp,
        sp,
        sy,
        -cy * sp,
        cy * cp,
      ]);
      const escala =
        Math.min(ancho / CAMARA.escalaAncho, alto / CAMARA.escalaAlto) * dpr;
      const res = [canvas.width, canvas.height] as const;
      const centro = [
        canvas.width * CAMARA.centroX,
        canvas.height * CAMARA.centroY,
      ] as const;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const comunes = (u: (n: string) => WebGLUniformLocation | null) => {
        gl!.uniform2f(u("uRes"), res[0], res[1]);
        gl!.uniform2f(u("uCentro"), centro[0], centro[1]);
        gl!.uniform1f(u("uEscala"), escala);
        gl!.uniform1f(u("uDist"), CAMARA.distancia);
        gl!.uniformMatrix3fv(u("uRot"), false, rot);
        gl!.uniform3f(u("uTronco"), TRONCO[0], TRONCO[1], TRONCO[2]);
        gl!.uniform3f(u("uPesos"), e.pesos[0], e.pesos[1], e.pesos[2]);
        gl!.uniform1f(u("uActiva"), e.activa);
        gl!.uniform1f(u("uOnda"), e.onda);
      };
      // primero los trazos (quedan "debajo" de la tinta de la superficie)
      gl.useProgram(progTrazos);
      comunes(uT);
      gl.uniform1f(uT("uTiempo"), e.tiempo);
      atributo(progTrazos, "aPos", bTPos, 3);
      atributo(progTrazos, "aDatos", bTDatos, 4);
      gl.drawArrays(gl.LINES, 0, nTrazos);
      gl.useProgram(progPuntos);
      comunes(uP);
      gl.uniform3f(uP("uLuz"), LUZ[0], LUZ[1], LUZ[2]);
      gl.uniform3f(uP("uSemi"), SEMIEJES[0], SEMIEJES[1], SEMIEJES[2]);
      // tamaño del punto: acompaña la escala del dibujo, con un mínimo legible en el celular
      gl.uniform1f(
        uP("uTam"),
        Math.min(2.6, Math.max(1.25, escala / dpr / 120)) * dpr,
      );
      atributo(progPuntos, "aPos", bPos, 3);
      atributo(progPuntos, "aInfo", bInfo, 3);
      gl.drawArrays(gl.POINTS, 0, d.n);
    },
    destruir() {
      canvas.removeEventListener("webglcontextlost", perder);
      // se liberan los recursos sin perder el contexto: en desarrollo React monta dos veces sobre el mismo canvas
      for (const b of [bPos, bInfo, bTPos, bTDatos]) gl?.deleteBuffer(b);
      gl?.deleteProgram(progPuntos);
      gl?.deleteProgram(progTrazos);
    },
  };
}
