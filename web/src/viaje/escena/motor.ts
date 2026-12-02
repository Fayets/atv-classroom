import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Euler, LineSegments, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry,
  Points, Quaternion, Scene, ShaderMaterial, Texture, TextureLoader, Vector3, WebGLRenderer, SRGBColorSpace, CanvasTexture, DoubleSide,
} from "three";
import { generarUniverso, HOJAS_ABANICO, FORMAS } from "./formas";
import { APAISADO, VERTICAL, estadoEn, encajar, type Llave, type Estado } from "./coreografia";
import { armarAtlas, MEZCLA } from "./saber";
import { aleatorio } from "./ruido";

/* Motor del universo de Juan IA (Three.js, sin postprocesado). No tiene bucle propio: la Experiencia lo llama en cada
   cuadro con el progreso del viaje (un solo requestAnimationFrame para la escena y el HTML).
   Capas: polvo del ambiente en profundidad (3 capas) · las partículas protagonistas (cerebro ↔ documentos ↔ app ↔
   gráfico ↔ signo de pregunta) · sinapsis · corrientes de conocimiento y sus fuentes · red de Leverage · brillo del núcleo.
   Calidad: alto / medio / bajo según el equipo, y baja sola si el cuadro promedio pasa de 28 ms. */

export type Calidad = "alto" | "medio" | "bajo";
export type Ancla = { x: number; y: number; visible: boolean };
export type Rect = { x: number; y: number; w: number; h: number };
export type Motor = {
  cuadro: (dt: number, p: number) => void;
  anclas: Map<string, Ancla>;
  zonas: (z: Map<number, { x: number; y: number; w: number; h: number }>) => void;
  // dónde están en pantalla las tarjetas (apaisado) o las filas (vertical) de las tres fuentes de la escena 03
  fuentesHTML: (r: (Rect | null)[]) => void;
  calidad: () => Calidad;
  retrato: () => boolean;
  destruir: () => void;
};

const PRESUPUESTO: Record<Calidad, { n: number; lineas: number; flujo: number; polvo: number; dpr: number; fps: number }> = {
  alto: { n: 24000, lineas: 1500, flujo: 3600, polvo: 5200, dpr: 2, fps: 60 },
  medio: { n: 12500, lineas: 600, flujo: 1900, polvo: 2600, dpr: 2, fps: 60 },
  bajo: { n: 6500, lineas: 0, flujo: 900, polvo: 1300, dpr: 1.5, fps: 30 },
};

const MARFIL = new Color("#f2ece2"), ROJO = new Color("#e2553f"), KRAFT = new Color("#c9a37a");
const g = (c: Color) => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;

const FRAG_PUNTO = /* glsl */ `
  varying vec3 vColor; varying float vAlfa;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float s = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(vColor, s * s * vAlfa);
  }`;

const VERT_UNIVERSO = /* glsl */ `
  attribute vec3 aF1, aF2, aF3, aF4, aF5, aF6; attribute vec4 aTonoA; attribute vec3 aTonoB; attribute vec3 aDatos;
  uniform mat4 uObjeto; uniform float uDesde, uHacia, uMezcla, uArmado, uTiempo, uPx, uTam, uBrillo, uCrecer; uniform vec3 uFlujos;
  varying vec3 vColor; varying float vAlfa;
  // gráfico: las barras crecen desde la base, de izquierda a derecha (el polvo de fondo, z < -0.2, no se toca)
  vec3 grafico(vec3 p) {
    float u = clamp((p.x + 1.9) / 3.8, 0.0, 1.0);
    float r = clamp(uCrecer * 1.6 - u * 0.6, 0.0, 1.0);
    r = r * r * (3.0 - 2.0 * r);
    if (p.z > -0.2 && p.z < 0.18) p.y = -1.25 + (p.y + 1.25) * r;
    return p;
  }
  vec3 forma(float i) { if (i < 0.5) return position; if (i < 1.5) return aF1; if (i < 2.5) return aF2; if (i < 3.5) return aF3; if (i < 4.5) return grafico(aF4); if (i < 5.5) return aF5; return aF6; }
  float tono(float i) { if (i < 0.5) return aTonoA.x; if (i < 1.5) return aTonoA.y; if (i < 2.5) return aTonoA.z; if (i < 3.5) return aTonoA.w; if (i < 4.5) return aTonoB.x; if (i < 5.5) return aTonoB.y; return aTonoB.z; }
  vec3 colorDe(float t) { return t < 0.5 ? ${g(MARFIL)} : t < 1.5 ? ${g(ROJO)} : t < 2.5 ? ${g(KRAFT)} : ${g(MARFIL)}; }
  void main() {
    float s = aDatos.x;
    float m = smoothstep(s * 0.4, s * 0.4 + 0.6, uMezcla);
    vec3 local = mix(forma(uDesde), forma(uHacia), m);
    float vuelo = sin(m * 3.14159);
    vec3 dir = normalize(vec3(sin(s * 91.7), cos(s * 57.3), sin(s * 23.1 + 1.7)) + 0.0001);
    local += dir * vuelo * (0.25 + s * 0.55);
    local *= 1.0 + 0.006 * sin(uTiempo * 0.8 + s * 6.283);
    float arm = clamp(uArmado * 1.5 - s * 0.5, 0.0, 1.0); arm = arm * arm * (3.0 - 2.0 * arm);
    vec3 p = mix(aF6, (uObjeto * vec4(local, 1.0)).xyz, arm);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tA = tono(uDesde), tB = tono(uHacia);
    vec3 col = mix(colorDe(tA), colorDe(tB), m);
    float tenue = mix(tA > 2.5 ? 0.32 : 1.0, tB > 2.5 ? 0.32 : 1.0, m);
    float esCerebro = (uDesde < 0.5 ? 1.0 - m : 0.0) + (uHacia < 0.5 ? m : 0.0);
    float reg = aDatos.y;
    float fA = uFlujos.x * (1.0 - step(0.5, reg)), fB = uFlujos.y * step(0.5, reg) * (1.0 - step(1.5, reg)), fC = uFlujos.z * step(1.5, reg);
    float f = (fA + fB + fC) * esCerebro;
    col = mix(col, fB > 0.0 ? ${g(ROJO)} : fC > 0.0 ? ${g(KRAFT)} : col, clamp((fB + fC) * esCerebro * 0.7, 0.0, 1.0));
    float ola = 0.6 + 0.4 * sin(dot(local, vec3(1.3, 2.1, 1.7)) * 3.0 - uTiempo * 1.1 + s * 2.0);
    float d = -mv.z;
    gl_PointSize = clamp(uTam * (0.55 + s * 0.9) * uPx / d, 0.0, 26.0);
    vColor = col;
    // luz y contorno del cerebro: volumen (más claro arriba-adelante) y una silueta nítida (el borde brilla)
    vec3 nObj = normalize(position * vec3(1.0, 1.15, 0.9) + 0.0001);
    vec3 nVista = normalize((viewMatrix * uObjeto * vec4(nObj, 0.0)).xyz);
    float luz = 0.5 + 0.5 * max(dot(nVista, normalize(vec3(-0.35, 0.7, 0.6))), 0.0);
    float borde = pow(1.0 - abs(nVista.z), 2.2);
    float conLuz = mix(1.0, luz + borde * 0.7, esCerebro * (1.0 - aDatos.z * 0.6));
    // la curva del gráfico se dibuja de a poco, detrás de las barras
    float esG = (uDesde > 3.5 && uDesde < 4.5 ? 1.0 - m : 0.0) + (uHacia > 3.5 && uHacia < 4.5 ? m : 0.0);
    float ug = clamp((aF4.x + 1.9) / 3.8, 0.0, 1.0);
    float curva = aF4.z > 0.18 ? smoothstep(ug - 0.05, ug, uCrecer * 1.12 - 0.06) : 1.0;
    vAlfa = 0.85 * tenue * (0.6 + 0.4 * ola) * uBrillo * mix(0.25, 1.0, arm) * (1.0 + 0.6 * f) * (1.0 - 0.4 * vuelo) * conLuz * mix(1.0, curva, esG);
    vAlfa *= smoothstep(0.2, 1.1, d) * smoothstep(42.0, 9.0, d);
  }`;

const VERT_LINEA = /* glsl */ `
  attribute float aT; attribute float aSemilla;
  uniform mat4 uObjeto;
  varying float vT; varying float vS;
  void main() { vT = aT; vS = aSemilla; gl_Position = projectionMatrix * viewMatrix * uObjeto * vec4(position, 1.0); }`;
const FRAG_LINEA = /* glsl */ `
  uniform float uTiempo, uSinapsis;
  varying float vT; varying float vS;
  void main() {
    float x = vT - fract(uTiempo * 0.22 + vS * 7.0);
    float pul = exp(-x * x * 90.0);
    gl_FragColor = vec4(mix(${g(MARFIL)}, ${g(ROJO)}, pul), (0.06 + pul * 0.7) * uSinapsis);
  }`;

// Polvo del ambiente: capas a distintas profundidades. De cerca se agranda y se vuelve tenue (como fuera de foco).
const VERT_POLVO = /* glsl */ `
  attribute float aSemilla;
  uniform float uTiempo, uPx, uPolvo;
  varying vec3 vColor; varying float vAlfa;
  void main() {
    vec3 p = position;
    p.x += sin(uTiempo * 0.05 + aSemilla * 40.0) * 0.35;
    p.y += cos(uTiempo * 0.04 + aSemilla * 30.0) * 0.25 + uTiempo * 0.012 * (0.5 + aSemilla);
    p.y = mod(p.y + 9.0, 18.0) - 9.0;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;
    float tam = 0.03 + aSemilla * 0.05;
    gl_PointSize = clamp(tam * uPx / max(d, 0.1), 0.0, 22.0);
    float cerca = smoothstep(1.5, 6.0, d);
    vColor = mix(${g(MARFIL)}, ${g(KRAFT)}, step(0.7, aSemilla));
    vAlfa = uPolvo * (0.05 + 0.2 * aSemilla) * mix(0.05, 1.0, cerca) * smoothstep(48.0, 14.0, d);
  }`;

const VERT_FLUJO = /* glsl */ `
  attribute float aFlujo; attribute float aFase; attribute float aVel; attribute vec3 aDesvio;
  uniform vec3 uP0[3]; uniform vec3 uP1[3]; uniform vec3 uP2[3]; uniform vec3 uP3[3];
  uniform float uFlujos, uTiempo, uPx; uniform vec3 uAlcance;
  varying vec3 vColor; varying float vAlfa;
  void main() {
    int f = int(aFlujo + 0.5);
    float alcance = f == 0 ? uAlcance.x : f == 1 ? uAlcance.y : uAlcance.z;
    float t = fract(aFase + uTiempo * 0.06 * aVel);
    float u = 1.0 - t;
    vec3 p0 = uP0[0], p1 = uP1[0], p2 = uP2[0], p3 = uP3[0];
    vec3 col = ${g(MARFIL)};
    if (f == 1) { p0 = uP0[1]; p1 = uP1[1]; p2 = uP2[1]; p3 = uP3[1]; col = ${g(ROJO)}; }
    if (f == 2) { p0 = uP0[2]; p1 = uP1[2]; p2 = uP2[2]; p3 = uP3[2]; col = ${g(KRAFT)}; }
    vec3 p = u*u*u*p0 + 3.0*u*u*t*p1 + 3.0*u*t*t*p2 + t*t*t*p3;
    p += aDesvio * (u * 0.6 + 0.03);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(0.022 * (0.6 + u * 0.9) * uPx / -mv.z, 0.0, 22.0);
    vColor = col;
    vAlfa = uFlujos * smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.85, 1.0, t)) * 0.8 * (1.0 - smoothstep(alcance - 0.06, alcance, t));
  }`;

// Las tres fuentes: nubes chicas de partículas (la de experiencia propia, además, con la foto de Juan)
const VERT_FUENTE = /* glsl */ `
  attribute float aFuente; attribute float aSemilla;
  uniform vec3 uF[3]; uniform float uFuentes, uTiempo, uPx;
  varying vec3 vColor; varying float vAlfa;
  void main() {
    int f = int(aFuente + 0.5);
    vec3 c = f == 0 ? uF[0] : f == 1 ? uF[1] : uF[2];
    vec3 p = c + position * (1.0 + 0.05 * sin(uTiempo * 1.2 + aSemilla * 9.0));
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(0.03 * (0.5 + aSemilla) * uPx / -mv.z, 0.0, 20.0);
    vColor = f == 1 ? ${g(ROJO)} : f == 2 ? ${g(KRAFT)} : ${g(MARFIL)};
    vAlfa = uFuentes * (0.35 + 0.5 * aSemilla);
  }`;

// aOrden = segundos desde que la persona llega a Leverage hasta que aparece ese nodo (uRedT cuenta ese tiempo)
const VERT_RED = /* glsl */ `
  attribute float aTipo; attribute float aOrden;
  uniform vec3 uRedPos; uniform float uRed, uRedT, uRedX, uRedEsc, uPx, uTiempo;
  varying vec3 vColor; varying float vAlfa; varying float vTipo;
  void main() {
    vec3 p = position * uRedEsc; p.x *= uRedX; p += uRedPos;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float ap = uRed * smoothstep(aOrden, aOrden + 0.22, uRedT);
    float x = (uRedT - aOrden - 0.14) * 8.0;
    float pop = 1.0 + 0.7 * exp(-x * x); // un destello chico cuando aparece
    gl_PointSize = clamp((aTipo < 0.5 ? 0.26 : 0.12) * ap * pop * uPx / -mv.z, 0.0, 128.0);
    vTipo = aTipo;
    vColor = aTipo < 0.5 ? ${g(MARFIL)} : mix(${g(MARFIL)}, ${g(ROJO)}, 0.35 + 0.35 * sin(uTiempo * 1.3 + aOrden * 9.0));
    vAlfa = ap;
  }`;
const FRAG_RED = /* glsl */ `
  varying vec3 vColor; varying float vAlfa; varying float vTipo;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float halo = smoothstep(0.5, 0.0, r), centro = smoothstep(0.16, 0.1, r);
    float anillo = vTipo < 0.5 ? smoothstep(0.035, 0.0, abs(r - 0.3)) : 0.0;
    gl_FragColor = vec4(vColor, (halo * halo * 0.45 + centro + anillo * 0.8) * vAlfa);
  }`;
const VERT_RED_LINEA = /* glsl */ `
  attribute float aT; attribute float aOrden;
  uniform vec3 uRedPos; uniform float uRedX, uRedEsc;
  varying float vT; varying float vOrden;
  void main() { vT = aT; vOrden = aOrden; vec3 p = position * uRedEsc; p.x *= uRedX; p += uRedPos; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG_RED_LINEA = /* glsl */ `
  uniform float uRed, uRedT, uTiempo;
  varying float vT; varying float vOrden;
  void main() {
    float dibujado = step(vT, clamp((uRedT - vOrden) / 0.3, 0.0, 1.0)); // la línea se dibuja desde el centro hacia el nodo
    float x = vT - fract(uTiempo * 0.35 + vOrden * 3.0);
    float pul = exp(-x * x * 60.0);
    gl_FragColor = vec4(mix(${g(MARFIL)}, ${g(ROJO)}, pul), (0.16 + pul * 0.7) * dibujado * uRed);
  }`;

// Lo que sabe: planos con documentos, pantallas y fotos reales, adentro del volumen del cerebro (giran con él).
const VERT_SABER = /* glsl */ `
  attribute vec2 aCelda; attribute vec2 aLocal; attribute float aSemilla;
  uniform mat4 uObjeto; uniform float uSaber, uTiempo;
  varying vec2 vUv; varying vec2 vLocal; varying float vAlfa;
  void main() {
    vec4 mv = viewMatrix * uObjeto * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vUv = aCelda; vLocal = aLocal;
    float d = -mv.z;
    float aparece = smoothstep(aSemilla * 0.45, aSemilla * 0.45 + 0.5, uSaber);
    vAlfa = aparece * smoothstep(0.8, 2.6, d) * smoothstep(17.0, 6.5, d) * (0.88 + 0.12 * sin(uTiempo * 0.7 + aSemilla * 20.0));
  }`;
const FRAG_SABER = /* glsl */ `
  uniform sampler2D uAtlas; varying vec2 vUv; varying vec2 vLocal; varying float vAlfa;
  void main() {
    vec4 c = texture2D(uAtlas, vUv);
    vec2 dd = abs(vLocal - 0.5) * 2.0;
    float m = max(dd.x, dd.y);
    float suaveBorde = 1.0 - smoothstep(0.86, 1.0, m);
    float filo = smoothstep(0.9, 0.95, m) - smoothstep(0.97, 1.0, m);
    vec3 col = c.rgb * vec3(1.0, 0.94, 0.87) * 0.92 + ${g(ROJO)} * filo * 0.45;
    gl_FragColor = vec4(col, vAlfa * suaveBorde * 0.82);
  }`;

const VERT_PLANO = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG_NUCLEO = /* glsl */ `
  uniform float uNucleo, uTiempo; varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 3.0; // el plano mide 9: r = 1 sigue siendo el radio de antes (3 unidades)
    float g = exp(-r * r * 3.2) * (0.85 + 0.15 * sin(uTiempo * 0.9)) * (1.0 - smoothstep(1.05, 1.45, r));
    gl_FragColor = vec4(mix(${g(ROJO)}, ${g(MARFIL)}, 0.35), g * uNucleo * 0.3);
  }`;
const FRAG_FOTO = /* glsl */ `
  uniform sampler2D uMapa; uniform float uOpacidad; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMapa, vUv);
    vec2 d = abs(vUv - 0.5) * 2.0;
    float borde = (1.0 - smoothstep(0.6, 1.0, d.x)) * (1.0 - smoothstep(0.55, 1.0, d.y));
    float gris = dot(c.rgb, vec3(0.3, 0.59, 0.11));
    gl_FragColor = vec4(mix(vec3(gris), c.rgb, 0.65) * 0.92, borde * uOpacidad);
  }`;

// Ritmo de aparición de la red (s): tiene que coincidir con el de los rótulos en escenario.css (.est--leverage .area)
const RED_INICIO = 0.45, RED_PASO = 0.75;
// Las áreas de Leverage (relativas al cerebro) y sus agentes: 17 en 4 (copy aprobado)
const AREAS: { pos: [number, number, number]; agentes: number }[] = [
  { pos: [-3.3, 1.35, -0.3], agentes: 10 }, // Marketing
  { pos: [3.3, 1.35, -0.3], agentes: 3 }, // Ventas
  { pos: [-2.6, -1.9, 0.2], agentes: 1 }, // Clientes
  { pos: [2.6, -1.9, 0.2], agentes: 3 }, // Sistemas
];
// Fuentes de conocimiento (relativas al cerebro) y la región a la que entra cada una
const FUENTES: [number, number, number][] = [[-2.35, -0.95, 1.4], [3.0, 1.55, -1.2], [2.9, -1.75, 0.6]];
// Inicio (s desde que la escena queda activa y la escena 3D está lista): de la tarjeta f sale su corriente a FLU_INICIO + f × FLU_PASO, tarda FLU_VIAJE en entrar
// al cerebro y al entrar hay un destello (se cargó información).
const FLU_INICIO = 0.65, FLU_PASO = 0.9, FLU_VIAJE = 0.7;
// (con el giro del inicio: 0 entra por arriba, 1 por la derecha, 2 por abajo a la izquierda, como sus tarjetas)
const DESTINOS: [number, number, number][] = [[0, 0.65, 0.1], [0, 0.1, -0.95], [0, -0.35, 0.85]];

export function crearMotor(lienzo: HTMLCanvasElement, calidadInicial: Calidad, avisos: { listo: () => void; fallo: () => void; quieto: boolean }): Motor {
  let calidad = calidadInicial;
  const P = PRESUPUESTO[calidad];
  const renderer = new WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
  const fondo = new Color("#0e0d0c");
  renderer.setClearColor(fondo, 1);
  let dpr = Math.min(window.devicePixelRatio || 1, P.dpr);
  renderer.setPixelRatio(dpr);
  const escena = new Scene();
  const camara = new PerspectiveCamera(38, 1, 0.05, 90);
  const uComunes = { uTiempo: { value: 0 }, uPx: { value: 1 }, uObjeto: { value: new Matrix4() } };
  const agregar = <T extends Points | LineSegments | Mesh>(o: T, orden = 0) => { o.frustumCulled = false; o.renderOrder = orden; escena.add(o); return o; };
  const mat = (vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });

  // ---- polvo del ambiente ----
  const azar = aleatorio(9);
  const np = P.polvo, polvoPos = new Float32Array(np * 3), polvoS = new Float32Array(np);
  for (let i = 0; i < np; i++) {
    const capa = i % 3; // tres capas: cerca del recorrido, media y lejana
    const ancho = [9, 15, 26][capa], prof = [[-6, 5], [-14, -3], [-30, -12]][capa];
    polvoPos.set([(azar() - 0.5) * ancho * 2, (azar() - 0.5) * 18, prof[0] + azar() * (prof[1] - prof[0])], i * 3);
    polvoS[i] = azar();
  }
  const gPolvo = new BufferGeometry();
  gPolvo.setAttribute("position", new BufferAttribute(polvoPos, 3));
  gPolvo.setAttribute("aSemilla", new BufferAttribute(polvoS, 1));
  const mPolvo = mat(VERT_POLVO, FRAG_PUNTO, { uTiempo: uComunes.uTiempo, uPx: uComunes.uPx, uPolvo: { value: 1 } });
  agregar(new Points(gPolvo, mPolvo), 0);

  // ---- núcleo ----
  const mNucleo = mat(VERT_PLANO, FRAG_NUCLEO, { uNucleo: { value: 0 }, uTiempo: uComunes.uTiempo });
  const nucleo = agregar(new Mesh(new PlaneGeometry(9, 9), mNucleo), 1);

  // ---- las partículas protagonistas ----
  const u = generarUniverso(P.n, P.lineas);
  const gU = new BufferGeometry();
  gU.setAttribute("position", new BufferAttribute(u.formas[0], 3));
  for (let f = 1; f <= 6; f++) gU.setAttribute(`aF${f}`, new BufferAttribute(u.formas[f], 3));
  gU.setAttribute("aTonoA", new BufferAttribute(u.tonoA, 4));
  gU.setAttribute("aTonoB", new BufferAttribute(u.tonoB, 3));
  gU.setAttribute("aDatos", new BufferAttribute(u.datos, 3));
  const mU = mat(VERT_UNIVERSO, FRAG_PUNTO, {
    ...uComunes, uDesde: { value: 0 }, uHacia: { value: 0 }, uMezcla: { value: 0 }, uArmado: { value: 0 },
    uTam: { value: calidad === "alto" ? 0.0125 : calidad === "medio" ? 0.016 : 0.02 }, uBrillo: { value: 1 }, uFlujos: { value: new Vector3() }, uCrecer: { value: 1 },
  });
  agregar(new Points(gU, mU), 3);

  // ---- sinapsis ----
  let lineas: LineSegments | null = null;
  const mLinea = mat(VERT_LINEA, FRAG_LINEA, { uObjeto: uComunes.uObjeto, uTiempo: uComunes.uTiempo, uSinapsis: { value: 0 } });
  if (u.lineas.m > 0) {
    const gl = new BufferGeometry();
    gl.setAttribute("position", new BufferAttribute(u.lineas.pos, 3));
    gl.setAttribute("aT", new BufferAttribute(u.lineas.t, 1));
    gl.setAttribute("aSemilla", new BufferAttribute(u.lineas.semilla, 1));
    lineas = agregar(new LineSegments(gl, mLinea), 2);
  }

  // ---- lo que sabe: planos adentro del cerebro (se agregan cuando el atlas está listo) ----
  const mSaber = new ShaderMaterial({ vertexShader: VERT_SABER, fragmentShader: FRAG_SABER, uniforms: { uObjeto: uComunes.uObjeto, uTiempo: uComunes.uTiempo, uSaber: { value: 0 }, uAtlas: { value: null as Texture | null } }, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide });
  let saber: Mesh | null = null;
  let texSaber: Texture | null = null;
  const armarSaber = async () => {
    const atlas = await armarAtlas();
    if (!vivo || !atlas) return;
    const lienzoAtlas = atlas.lienzo;
    texSaber = new CanvasTexture(lienzoAtlas);
    texSaber.colorSpace = SRGBColorSpace;
    mSaber.uniforms.uAtlas.value = texSaber;
    // ~40 planos en el plano yz del objeto (de frente a la cámara cuando el cerebro está de perfil), repartidos adentro.
    // Qué muestra cada uno sale de MEZCLA (60 % llamadas, 15 % íconos, 15 % capturas, 10 % hojas), mezclados.
    const az = aleatorio(77), pos3: number[] = [], celda: number[] = [], local: number[] = [], sem: number[] = [], idx: number[] = [];
    const orden: number[] = [];
    (Object.keys(MEZCLA) as (keyof typeof MEZCLA)[]).forEach((tipo) => {
      const de = atlas.celdas.map((c, i) => (c.tipo === tipo ? i : -1)).filter((i) => i >= 0);
      for (let k = 0; k < MEZCLA[tipo] && de.length; k++) orden.push(de[k % de.length]);
    });
    for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(az() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
    const nQ = orden.length;
    const centros: [number, number, number][] = [];
    // adentro del cerebro: las CUATRO esquinas de cada plano (no solo su centro) caen dentro de un elipsoide un poco más
    // chico que el cerebro, así ninguna imagen asoma por el borde
    const adentro = (x: number, y: number, z: number) => (x / 0.56) ** 2 + ((y - 0.12) / 0.64) ** 2 + (z / 1.02) ** 2 <= 1;
    for (let i = 0, intentos = 0; i < nQ && intentos < 20000; intentos++) {
      const { u0, u1, v0, v1, aspecto } = atlas.celdas[orden[i]];
      // las llamadas son apaisadas (16:9); íconos, capturas y hojas, verticales
      const ancho = aspecto > 1 ? 0.44 + az() * 0.2 : (0.32 + az() * 0.18) * aspecto, alto = ancho / aspecto, giro = (az() - 0.5) * 0.7;
      const c: [number, number, number] = [(az() - 0.5) * 1.0, -0.42 + az() * 1.15, (az() - 0.5) * 2.0];
      const esquinas = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([lx, ly]) => { const dz = (0.5 - lx) * ancho, dy = (ly - 0.5) * alto; return [c[0] + Math.sin(giro) * dz, c[1] + dy, c[2] + Math.cos(giro) * dz]; });
      if (!esquinas.every(([x, y, z]) => adentro(x, y, z))) continue;
      if (centros.some((o) => Math.hypot(o[0] - c[0], (o[1] - c[1]) * 1.4, (o[2] - c[2]) * 0.9) < 0.25)) continue;
      centros.push(c);
      const base = pos3.length / 3;
      for (const [lx, ly] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const dz = (0.5 - lx) * ancho, dy = (ly - 0.5) * alto; // el eje z del objeto mira a la izquierda de la cámara
        pos3.push(c[0] + Math.sin(giro) * dz, c[1] + dy, c[2] + Math.cos(giro) * dz);
        celda.push(lx ? u1 : u0, ly ? v1 : v0); local.push(lx, ly); sem.push(i / nQ);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      i++;
    }
    const gS = new BufferGeometry();
    gS.setAttribute("position", new BufferAttribute(new Float32Array(pos3), 3));
    gS.setAttribute("aCelda", new BufferAttribute(new Float32Array(celda), 2));
    gS.setAttribute("aLocal", new BufferAttribute(new Float32Array(local), 2));
    gS.setAttribute("aSemilla", new BufferAttribute(new Float32Array(sem), 1));
    gS.setIndex(idx);
    saber = agregar(new Mesh(gS, mSaber), 2.5);
    saber.visible = false;
    escena.children.sort((a, b) => a.renderOrder - b.renderOrder);
  };

  // ---- corrientes de conocimiento ----
  const nf = P.flujo, fF = new Float32Array(nf), fFase = new Float32Array(nf), fVel = new Float32Array(nf), fDes = new Float32Array(nf * 3);
  for (let i = 0; i < nf; i++) {
    fF[i] = i % 3; fFase[i] = azar(); fVel[i] = 0.7 + azar() * 0.6;
    const r = Math.cbrt(azar()) * 0.5, th = azar() * 6.283, ph = Math.acos(2 * azar() - 1);
    fDes.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3);
  }
  const gF = new BufferGeometry();
  gF.setAttribute("position", new BufferAttribute(new Float32Array(nf * 3), 3));
  gF.setAttribute("aFlujo", new BufferAttribute(fF, 1));
  gF.setAttribute("aFase", new BufferAttribute(fFase, 1));
  gF.setAttribute("aVel", new BufferAttribute(fVel, 1));
  gF.setAttribute("aDesvio", new BufferAttribute(fDes, 3));
  const tres = () => [new Vector3(), new Vector3(), new Vector3()];
  const mF = mat(VERT_FLUJO, FRAG_PUNTO, { uTiempo: uComunes.uTiempo, uPx: uComunes.uPx, uFlujos: { value: 0 }, uAlcance: { value: new Vector3(1, 1, 1) }, uP0: { value: tres() }, uP1: { value: tres() }, uP2: { value: tres() }, uP3: { value: tres() } });
  const flujo = agregar(new Points(gF, mF), 4);

  // ---- fuentes ----
  const nFu = 900, fuPos = new Float32Array(nFu * 3), fuId = new Float32Array(nFu), fuS = new Float32Array(nFu);
  for (let i = 0; i < nFu; i++) {
    const f = i % 3, r = 0.18 + Math.pow(azar(), 0.6) * 0.42, th = azar() * 6.283, ph = Math.acos(2 * azar() - 1);
    fuPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.8, r * Math.cos(ph)], i * 3);
    fuId[i] = f; fuS[i] = azar();
  }
  const gFu = new BufferGeometry();
  gFu.setAttribute("position", new BufferAttribute(fuPos, 3));
  gFu.setAttribute("aFuente", new BufferAttribute(fuId, 1));
  gFu.setAttribute("aSemilla", new BufferAttribute(fuS, 1));
  const mFu = mat(VERT_FUENTE, FRAG_PUNTO, { uF: { value: tres() }, uFuentes: { value: 0 }, uTiempo: uComunes.uTiempo, uPx: uComunes.uPx });
  const fuentes = agregar(new Points(gFu, mFu), 4);
  // la foto de Juan, flotando en la fuente de experiencia propia (se carga aparte, liviana)
  const mFoto = new ShaderMaterial({ vertexShader: VERT_PLANO, fragmentShader: FRAG_FOTO, uniforms: { uMapa: { value: null as Texture | null }, uOpacidad: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false });
  const foto = agregar(new Mesh(new PlaneGeometry(1, 1.333), mFoto), 5);
  foto.visible = false;
  let texFoto: Texture | null = null;
  new TextureLoader().load("/img/v/juan-trabajando-480.webp", (t) => { t.colorSpace = SRGBColorSpace; texFoto = t; mFoto.uniforms.uMapa.value = t; });

  // ---- red de Leverage ----
  const nodos: number[] = [], tipos: number[] = [], ordenN: number[] = [], lin: number[] = [], linT: number[] = [], linO: number[] = [];
  // de a una: cada área aparece RED_PASO s después de la anterior (igual que su rótulo en el HTML) y sus agentes, de a uno
  AREAS.forEach((a, ia) => {
    const tArea = RED_INICIO + ia * RED_PASO;
    nodos.push(...a.pos); tipos.push(0); ordenN.push(tArea);
    lin.push(0, 0, 0, ...a.pos); linT.push(0, 1); linO.push(tArea - 0.28, tArea - 0.28);
    for (let j = 0; j < a.agentes; j++) {
      const ang = (j / a.agentes) * Math.PI * 2 + ia, rad = a.agentes > 4 ? 0.95 : 0.7;
      const p = [a.pos[0] + Math.cos(ang) * rad, a.pos[1] + Math.sin(ang) * rad * 0.8, a.pos[2] + Math.sin(ang * 2) * 0.25];
      const o = tArea + 0.22 + j * Math.min(0.07, 0.5 / a.agentes);
      nodos.push(...p); tipos.push(1); ordenN.push(o);
      lin.push(...a.pos, ...p); linT.push(0, 1); linO.push(o - 0.18, o - 0.18);
    }
  });
  const gRed = new BufferGeometry();
  gRed.setAttribute("position", new BufferAttribute(new Float32Array(nodos), 3));
  gRed.setAttribute("aTipo", new BufferAttribute(new Float32Array(tipos), 1));
  gRed.setAttribute("aOrden", new BufferAttribute(new Float32Array(ordenN), 1));
  const uRed = { uRedPos: { value: new Vector3() }, uRed: { value: 0 }, uRedT: { value: avisos.quieto ? 99 : 0 }, uRedX: { value: 1 }, uRedEsc: { value: 1 } };
  const red = agregar(new Points(gRed, mat(VERT_RED, FRAG_RED, { ...uRed, uPx: uComunes.uPx, uTiempo: uComunes.uTiempo })), 6);
  const gRedL = new BufferGeometry();
  gRedL.setAttribute("position", new BufferAttribute(new Float32Array(lin), 3));
  gRedL.setAttribute("aT", new BufferAttribute(new Float32Array(linT), 1));
  gRedL.setAttribute("aOrden", new BufferAttribute(new Float32Array(linO), 1));
  const redL = agregar(new LineSegments(gRedL, mat(VERT_RED_LINEA, FRAG_RED_LINEA, { ...uRed, uTiempo: uComunes.uTiempo })), 5);
  escena.children.sort((a, b) => a.renderOrder - b.renderOrder);

  // ---- tamaño ----
  let ancho = 0, alto = 0, retrato = false, alejar = 1;
  // zonas: rectángulos del HTML donde tiene que entrar el objeto de cada estación (los mide la Experiencia)
  let zonasRect = new Map<number, { x: number; y: number; w: number; h: number }>();
  const tablas: { apaisado: Llave[]; vertical: Llave[] } = { apaisado: APAISADO.map((l) => ({ ...l })), vertical: VERTICAL.map((l) => ({ ...l })) };
  const ajustarZonas = () => {
    if (!ancho) return;
    const base = retrato ? VERTICAL : APAISADO;
    const t = base.map((l, k) => { const r = zonasRect.get(k); return r ? encajar(l, r, ancho, alto, retrato ? 1 : alejar) : { ...l }; });
    if (retrato) tablas.vertical = t; else tablas.apaisado = t;
  };
  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h || (w === ancho && Math.abs(h - alto) < 2)) return;
    ancho = w; alto = h;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    retrato = w / h < 0.85;
    alejar = retrato ? 1 : Math.min(1.4, Math.max(1, 1.78 / (w / h)));
    ajustarZonas();
  };
  const ro = new ResizeObserver(medir);
  ro.observe(lienzo);
  medir();

  // ---- puntero (solo mouse): un paralaje leve ----
  const puntero = { x: 0, y: 0, ax: 0, ay: 0 };
  const alMover = (e: PointerEvent) => { if (e.pointerType === "mouse") { puntero.x = e.clientX / innerWidth - 0.5; puntero.y = e.clientY / innerHeight - 0.5; } };
  addEventListener("pointermove", alMover, { passive: true });

  // ---- anclas: puntos del mundo proyectados a la pantalla para ubicar etiquetas HTML ----
  const anclas = new Map<string, Ancla>();
  const v3 = new Vector3();
  const proyectar = (nombre: string, x: number, y: number, z: number) => {
    v3.set(x, y, z).project(camara);
    const a = anclas.get(nombre) ?? { x: 0, y: 0, visible: false };
    a.x = (v3.x * 0.5 + 0.5) * ancho; a.y = (-v3.y * 0.5 + 0.5) * alto; a.visible = v3.z < 1 && v3.z > -1;
    anclas.set(nombre, a);
  };

  // ---- cuadro ----
  const q = new Quaternion(), e = new Euler(), s = new Vector3(), pos = new Vector3(), mira = new Vector3(), tmp = new Vector3();
  let tiempo = 0, armado = avisos.quieto ? 1 : 0, vivo = true, listoAvisado = false, acumulado = 0;
  let muestras = 0, sumaDt = 0, bajado = false, arranque = performance.now();
  const intervalo = 1000 / P.fps;
  let actual: Estado | null = null;
  let crecer = avisos.quieto ? 1 : 0;
  const GRAFICO = APAISADO.findIndex((l) => l.forma === FORMAS.grafico);
  const LEVERAGE = APAISADO.findIndex((l) => l.red > 0.5);
  const CONOCIMIENTO = APAISADO.findIndex((l) => l.fuentes > 0.5);
  let fluT = avisos.quieto ? 99 : 0, destello = 0;
  let fuentesRect: (Rect | null)[] = [null, null, null];
  const uFBase = [new Vector3(), new Vector3(), new Vector3()], centroPantalla = new Vector3();
  // un punto de la pantalla, llevado al mundo a una distancia dada de la cámara
  const enPantalla = (sx: number, sy: number, dist: number, out: Vector3) =>
    out.set((sx / ancho) * 2 - 1, -(sy / alto) * 2 + 1, 0.5).unproject(camara).sub(camara.position).normalize().multiplyScalar(dist).add(camara.position);
  let redT = avisos.quieto ? 99 : 0;

  const cuadro = (dt: number, p: number) => {
    if (!vivo || document.hidden) return;
    if (P.fps < 60) { acumulado += dt * 1000; if (acumulado < intervalo - 2) return; dt = acumulado / 1000; acumulado = 0; }
    medir();
    if (!avisos.quieto) tiempo += dt;
    armado = Math.min(1, armado + dt / 2.2);
    const tabla = retrato ? tablas.vertical : tablas.apaisado;
    const objetivo = estadoEn(p, tabla);
    // el gráfico crece cuando la persona llega a Resultados; se rearma recién si se alejó de verdad (más de una estación)
    const dG = Math.abs(p - GRAFICO);
    if (avisos.quieto) crecer = 1;
    else if (dG < 0.3) crecer = Math.min(1, crecer + dt / 2.6);
    else if (dG > 1.2) crecer = 0;
    mU.uniforms.uCrecer.value = crecer;
    // la red de Leverage cuenta el tiempo desde que la estación queda activa (mismo umbral que el HTML: 0,12)
    const dL = Math.abs(p - LEVERAGE);
    if (avisos.quieto) redT = 99;
    else if (dL < 0.12) redT += dt;
    else if (dL > 1.2) redT = 0;
    uRed.uRedT.value = redT;
    actual = objetivo; // el viaje ya llega suavizado: la escena lo sigue sin retraso (así queda sincronizada con el texto)

    // cámara
    puntero.ax += (puntero.x - puntero.ax) * (1 - Math.exp(-dt * 2));
    puntero.ay += (puntero.y - puntero.ay) * (1 - Math.exp(-dt * 2));
    const zf = retrato ? 1 : alejar;
    camara.position.set(actual.cam[0] + puntero.ax * 0.3, actual.cam[1] - puntero.ay * 0.2, actual.cam[2] * zf);
    if (Math.abs(camara.fov - actual.fov) > 0.01) { camara.fov = actual.fov; camara.updateProjectionMatrix(); }
    camara.lookAt(mira.set(actual.mira[0], actual.mira[1], actual.mira[2]));
    camara.updateMatrixWorld();
    uComunes.uPx.value = (alto * dpr) / (2 * Math.tan((camara.fov * Math.PI) / 360));
    uComunes.uTiempo.value = tiempo;

    // objeto: posición, giro (con un vaivén lento, nunca una vuelta entera) y escala
    const pesoCerebro = (actual.desde === FORMAS.cerebro ? 1 - actual.mezcla : 0) + (actual.hacia === FORMAS.cerebro ? actual.mezcla : 0);
    const vaiven = avisos.quieto ? 0 : Math.sin(tiempo * 0.11) * (0.06 + 0.26 * pesoCerebro);
    q.setFromEuler(e.set(actual.rot[0], actual.rot[1] + vaiven + puntero.ax * 0.15, actual.rot[2]));
    pos.set(actual.pos[0], actual.pos[1], actual.pos[2]);
    s.set(actual.escala[0], actual.escala[1], actual.escala[2]);
    uComunes.uObjeto.value.compose(pos, q, s);

    mU.uniforms.uDesde.value = actual.desde;
    mU.uniforms.uHacia.value = actual.hacia;
    mU.uniforms.uMezcla.value = actual.mezcla;
    mU.uniforms.uArmado.value = armado;
    mU.uniforms.uBrillo.value = actual.brillo;
    const fl = actual.flujos;
    (mU.uniforms.uFlujos.value as Vector3).set(fl, fl, fl);
    mLinea.uniforms.uSinapsis.value = actual.sinapsis * pesoCerebro * armado;
    if (lineas) lineas.visible = mLinea.uniforms.uSinapsis.value > 0.01;
    mPolvo.uniforms.uPolvo.value = actual.polvo;
    fondo.setRGB(actual.fondo[0], actual.fondo[1], actual.fondo[2], SRGBColorSpace);
    renderer.setClearColor(fondo, 1);

    // fuentes y corrientes (relativas al cerebro; en vertical, más juntas)
    const fe = actual.escala[0] / (retrato ? 0.8 : 1.2), fx = (retrato ? 0.42 : 1) * fe, fy = (retrato ? 0.75 : 1) * fe;
    const uF = mFu.uniforms.uF.value as Vector3[];
    for (let f = 0; f < 3; f++) uFBase[f].set(pos.x + FUENTES[f][0] * fx, pos.y + FUENTES[f][1] * fy, pos.z + FUENTES[f][2] * fe);
    // la escena 03 cuenta el tiempo desde que queda activa (mismo umbral que el HTML) para la aparición en vertical
    const dC = Math.abs(p - CONOCIMIENTO);
    if (avisos.quieto) fluT = 99; else if (dC < 0.12) fluT += dt; else if (dC > 1.2) fluT = 0;
    camara.updateMatrixWorld();
    centroPantalla.copy(pos).project(camara);
    const cxP = (centroPantalla.x * 0.5 + 0.5) * ancho, cyP = (-centroPantalla.y * 0.5 + 0.5) * alto;
    for (let f = 0; f < 3; f++) {
      uF[f].copy(uFBase[f]);
      // apaisado: "con clientes" y "de los mejores" salen de su tarjeta (del borde que mira al cerebro), no de un punto
      // suelto arriba o abajo de ella. La de experiencia propia sale de la foto de Juan, como antes.
      const r = fuentesRect[f];
      if (!retrato && f > 0 && r && r.w > 0) {
        const sx = Math.min(r.x + r.w - 22, Math.max(r.x + 22, cxP)), sy = Math.min(r.y + r.h - 22, Math.max(r.y + 22, cyP));
        enPantalla(sx, sy, camara.position.distanceTo(uFBase[f]), uF[f]);
      }
    }
    mFu.uniforms.uFuentes.value = actual.fuentes;
    fuentes.visible = actual.fuentes > 0.01;
    mF.uniforms.uFlujos.value = fl * pesoCerebro;
    flujo.visible = fl * pesoCerebro > 0.01;
    // vertical: cada corriente sale de SU fila de cifras y entra al cerebro, de a una; al entrar, un destello
    const filas = fuentesRect.every((r) => r && r.w > 0);
    const alc = mF.uniforms.uAlcance.value as Vector3;
    destello = 0;
    if (filas) {
      alc.set(...([0, 1, 2].map((f) => Math.min(1, Math.max(0, (fluT - FLU_INICIO - f * FLU_PASO) / FLU_VIAJE))) as [number, number, number]));
      for (let f = 0; f < 3; f++) { const x = (fluT - (FLU_INICIO + f * FLU_PASO + FLU_VIAJE)) * 5; destello += x > -0.6 ? Math.exp(-x * x) : 0; }
      mFu.uniforms.uFuentes.value = 0; fuentes.visible = false; // las corrientes salen de las tarjetas de las fuentes, sin nubes
    } else alc.set(1, 1, 1);
    mU.uniforms.uBrillo.value = actual.brillo * (1 + destello * 0.5);
    if (flujo.visible) {
      for (let f = 0; f < 3; f++) {
        const p0 = mF.uniforms.uP0.value[f] as Vector3, p1 = mF.uniforms.uP1.value[f] as Vector3, p2 = mF.uniforms.uP2.value[f] as Vector3, p3 = mF.uniforms.uP3.value[f] as Vector3;
        p0.copy(uF[f]);
        const fila = filas ? fuentesRect[f] : null;
        if (fila) {
          p3.set(...DESTINOS[f]).applyMatrix4(uComunes.uObjeto.value);
          // desde el borde de la tarjeta que mira al cerebro
          const sx = Math.min(fila.x + fila.w - 12, Math.max(fila.x + 12, cxP)), sy = Math.min(fila.y + fila.h - 12, Math.max(fila.y + 12, cyP));
          enPantalla(sx, sy, camara.position.distanceTo(pos) * 0.92, p0);
          p1.copy(p0).lerp(p3, 0.3).add(tmp.set(f === 1 ? 0.45 : -0.45, 0.15, 0.3));
          p2.copy(p0).lerp(p3, 0.72).add(tmp.set(f === 0 ? 0.3 : -0.3, -0.1, 0.2));
        } else {
          p3.set(...DESTINOS[f]).applyMatrix4(uComunes.uObjeto.value);
          p1.copy(p0).lerp(p3, 0.35).add(tmp.set(0, f === 1 ? 0.5 : -0.6, 1.0));
          p2.copy(p0).lerp(p3, 0.75).add(tmp.set(f === 0 ? 0.5 : -0.4, 0.4, 0.4));
        }
      }
    }
    foto.visible = !!texFoto && !retrato && !filas && actual.fuentes > 0.01; // con las tarjetas del inicio, la foto va en la tarjeta
    if (foto.visible) {
      foto.position.copy(uF[0]).add(tmp.set(0, 0, 0.25));
      foto.quaternion.copy(camara.quaternion);
      foto.scale.setScalar(retrato ? 0.6 : 0.85);
      mFoto.uniforms.uOpacidad.value = actual.fuentes * 0.85;
    }

    // red
    uRed.uRed.value = actual.red;
    uRed.uRedX.value = retrato ? 0.5 : 0.8;
    uRed.uRedEsc.value = actual.escala[0] / 0.8;
    uRed.uRedPos.value.copy(pos);
    // lo que sabe, adentro del cerebro
    mSaber.uniforms.uSaber.value = actual.saber * pesoCerebro * armado;
    if (saber) saber.visible = mSaber.uniforms.uSaber.value > 0.01;
    red.visible = redL.visible = actual.red > 0.01;

    // núcleo
    mNucleo.uniforms.uNucleo.value = (actual.nucleo + destello * 2.6) * pesoCerebro * Math.min(1, armado * 1.5);
    nucleo.position.copy(pos);
    nucleo.quaternion.copy(camara.quaternion);
    nucleo.scale.setScalar(actual.escala[0]);

    // anclas para el HTML
    proyectar("objeto", pos.x, pos.y, pos.z);
    for (let f = 0; f < 3; f++) proyectar(`fuente${f}`, uFBase[f].x, uFBase[f].y, uFBase[f].z);
    AREAS.forEach((a, i) => proyectar(`area${i}`, pos.x + a.pos[0] * uRed.uRedX.value * uRed.uRedEsc.value, pos.y + a.pos[1] * uRed.uRedEsc.value, pos.z + a.pos[2] * uRed.uRedEsc.value));
    HOJAS_ABANICO.forEach((h, i) => { tmp.set(h[0], h[1] + 0.78, h[2]).applyMatrix4(uComunes.uObjeto.value); proyectar(`hoja${i}`, tmp.x, tmp.y, tmp.z); });
    tmp.set(1.75, 1.9, 0.2).applyMatrix4(uComunes.uObjeto.value); proyectar("grafico", tmp.x, tmp.y, tmp.z);

    renderer.render(escena, camara);
    if (!listoAvisado) {
      listoAvisado = true; avisos.listo();
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) ric(() => void armarSaber(), { timeout: 2500 }); else setTimeout(() => void armarSaber(), 800);
    }

    // calidad adaptativa: si va lento de forma sostenida, se baja una vez
    if (!bajado && performance.now() - arranque > 1500) {
      sumaDt += dt * 1000; muestras++;
      if (muestras >= 90) {
        if (sumaDt / muestras > 28) {
          bajado = true;
          dpr = Math.max(Math.min(window.devicePixelRatio || 1, 1.5), dpr * 0.75); renderer.setPixelRatio(dpr); ancho = 0; medir();
          gU.setDrawRange(0, Math.floor(u.n * 0.6));
          gPolvo.setDrawRange(0, Math.floor(np * 0.5));
          if (lineas) { lineas.visible = false; escena.remove(lineas); lineas = null; }
          calidad = calidad === "alto" ? "medio" : "bajo";
        }
        muestras = 0; sumaDt = 0;
        if (performance.now() - arranque > 10000) bajado = true;
      }
    }
  };

  const perdido = (ev: Event) => { ev.preventDefault(); if (vivo) avisos.fallo(); };
  lienzo.addEventListener("webglcontextlost", perdido);

  return {
    cuadro,
    anclas,
    zonas: (z) => { zonasRect = z; ajustarZonas(); },
    fuentesHTML: (r) => { fuentesRect = r; },
    calidad: () => calidad,
    retrato: () => retrato,
    destruir: () => {
      vivo = false;
      ro.disconnect();
      removeEventListener("pointermove", alMover);
      lienzo.removeEventListener("webglcontextlost", perdido);
      escena.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); (m.material as ShaderMaterial | undefined)?.dispose?.(); });
      texFoto?.dispose();
      texSaber?.dispose();
      renderer.dispose();
      arranque = 0;
    },
  };
}
