// El cerebro de la sala de Juan IA: un modelo 3D hecho por código (sin archivos de terceros), semirrealista.
// - Dos hemisferios con cara medial plana y la cisura longitudinal entre ellos, lóbulo temporal, cisura de Silvio,
//   surco central y circunvoluciones (surcos que serpentean, sacados de un ruido de Perlin propio con el espacio torcido).
// - Cerebelo con sus láminas (folia) y el vermis, y el tronco (protuberancia y bulbo).
// - Material grafito metálico con barniz; los surcos llevan un atributo con el que se encienden "vías" rojas.
// Lo que muestra sale del estado real de Juan (ver salas.js): en reposo respira apenas; cuando analiza, las vías se
// encienden y viajan pulsos; al terminar, un destello breve y vuelve al reposo. No simula nada por su cuenta.
import * as THREE from 'three'

// ---------- ruido de Perlin 3D (propio, determinista) ----------
function crearRuido(semilla = 1) {
  const p = new Uint8Array(512)
  const base = new Uint8Array(256).map((_, i) => i)
  let s = semilla >>> 0 || 1
  const azar = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    ;[base[i], base[j]] = [base[j], base[i]]
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255]
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const lerp = (a, b, t) => a + t * (b - a)
  const grad = (h, x, y, z) => {
    const k = h & 15
    const u = k < 8 ? x : y
    const v = k < 4 ? y : k === 12 || k === 14 ? x : z
    return ((k & 1) === 0 ? u : -u) + ((k & 2) === 0 ? v : -v)
  }
  return (x, y, z) => {
    const X = Math.floor(x) & 255
    const Y = Math.floor(y) & 255
    const Z = Math.floor(z) & 255
    x -= Math.floor(x)
    y -= Math.floor(y)
    z -= Math.floor(z)
    const u = fade(x)
    const v = fade(y)
    const w = fade(z)
    const A = p[X] + Y
    const AA = p[A] + Z
    const AB = p[A + 1] + Z
    const B = p[X + 1] + Y
    const BA = p[B] + Z
    const BB = p[B + 1] + Z
    return lerp(
      lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v),
      w,
    )
  }
}

// paso suave que acepta bordes al revés (a > b)
const paso = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// ---------- esfera geodésica indexada (vértices compartidos: normales suaves) ----------
function icoesfera(nivel) {
  const t = (1 + Math.sqrt(5)) / 2
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(([x, y, z]) => {
    const l = Math.hypot(x, y, z)
    return [x / l, y / l, z / l]
  })
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  for (let n = 0; n < nivel; n++) {
    const medio = new Map()
    const m = (a, b) => {
      const k = a < b ? a * 1e6 + b : b * 1e6 + a
      let i = medio.get(k)
      if (i === undefined) {
        const x = v[a][0] + v[b][0]
        const y = v[a][1] + v[b][1]
        const z = v[a][2] + v[b][2]
        const l = Math.hypot(x, y, z)
        i = v.push([x / l, y / l, z / l]) - 1
        medio.set(k, i)
      }
      return i
    }
    const g = []
    for (const [a, b, c] of f) {
      const ab = m(a, b)
      const bc = m(b, c)
      const ca = m(c, a)
      g.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca])
    }
    f = g
  }
  return { v, f }
}

/** Arma la geometría a partir de posiciones y atributos por vértice. */
function geometria(pos, caras, surco, via, ruta, color, invertir = false) {
  const g = new THREE.BufferGeometry()
  const idx = new Uint32Array(caras.length * 3)
  caras.forEach(([a, b, c], i) => idx.set(invertir ? [a, c, b] : [a, b, c], i * 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('surco', new THREE.BufferAttribute(surco, 1))
  g.setAttribute('via', new THREE.BufferAttribute(via, 1))
  g.setAttribute('ruta', new THREE.BufferAttribute(ruta, 1))
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// ---------- un hemisferio (lado 1 = derecho, -1 = izquierdo espejado) ----------
// Medidas en "unidades de cerebro": largo total ≈ 1,28 (adelante = +z), alto ≈ 0,6, cada hemisferio ≈ 0,4 de ancho.
function hemisferio(nivel, lado, ruido, ruido2) {
  const { v, f } = icoesfera(nivel)
  const n = v.length
  const pos = new Float32Array(n * 3)
  const surco = new Float32Array(n)
  const via = new Float32Array(n)
  const ruta = new Float32Array(n)
  const color = new Float32Array(n * 3)
  const o = lado > 0 ? 0 : 37.3 // otro dibujo de surcos en cada lado (un cerebro no es simétrico)
  const F = 6.2 // frecuencia de las circunvoluciones
  for (let i = 0; i < n; i++) {
    const [ux, uy, uz] = v[i]
    const atras = Math.max(0, -uz)
    const adel = Math.max(0, uz)
    // forma: cara medial plana, base aplanada, occipital más angosto y bajo, frontal alto y redondo
    let x = ux * (0.07 + 0.23 * paso(-0.35, 0.4, ux)) * (1 - 0.18 * atras * atras)
    let y = uy * (0.19 + 0.17 * paso(-0.45, 0.35, uy)) * (1 - 0.2 * atras * atras + 0.03 * adel)
    let z = uz * (uz < 0 ? 0.66 : 0.6)
    // lóbulo temporal: baja y sale hacia afuera en la mitad delantera
    const lat = paso(0.05, 0.7, ux)
    const tz = Math.exp(-((uz - 0.16) ** 2) / 0.14)
    const bajo = paso(0.2, -0.5, uy)
    y -= 0.14 * tz * lat * bajo
    x += 0.04 * tz * lat * bajo
    // la base del lóbulo frontal (orbital) un poco levantada
    y += 0.05 * paso(0.45, 0.95, uz) * paso(0.05, -0.6, uy)
    // circunvoluciones: surcos que serpentean (ceros de un ruido con el espacio torcido)
    const px = x * F + o
    const py = y * F
    const pz = z * F
    const wx = ruido2(px * 0.5 + 3.1, py * 0.5, pz * 0.5)
    const wy = ruido2(px * 0.5, py * 0.5 + 7.7, pz * 0.5)
    const wz = ruido2(px * 0.5, py * 0.5, pz * 0.5 + 1.9)
    const qx = px + 1.15 * wx
    const qy = py + 1.15 * wy
    const qz = pz + 1.15 * wz
    const g1 = ruido(qx, qy, qz)
    // surcos anchos y de fondo suave: las circunvoluciones quedan redondeadas (no placas)
    const fino = 1 - paso(0, 0.3, Math.abs(g1))
    const g2 = ruido(qx * 0.42 + 11.3, qy * 0.42, qz * 0.42)
    const largo = 1 - paso(0, 0.09, Math.abs(g2))
    // cisura de Silvio (lateral): separa el temporal; va de adelante-abajo hacia atrás-arriba
    const sz0 = 0.3
    const sy0 = -0.05
    const sz1 = -0.24
    const sy1 = 0.17
    const dz = sz1 - sz0
    const dy = sy1 - sy0
    const tt = Math.min(1, Math.max(0, ((z - sz0) * dz + (y - sy0) * dy) / (dz * dz + dy * dy)))
    const dSil = Math.hypot(z - (sz0 + dz * tt), y - (sy0 + dy * tt))
    const silvio = Math.exp(-((dSil / 0.022) ** 2)) * paso(0.1, 0.55, ux)
    // surco central (de Rolando): de arriba, cerca de la línea media, hacia abajo y adelante hasta Silvio
    const zc = 0.02 + (0.2 - y) * 0.35 + 0.02 * ruido(y * 9 + o, 0.5, 0.5)
    const central = Math.exp(-(((z - zc) / 0.02) ** 2)) * paso(0.02, 0.12, y) * paso(-0.3, 0.2, ux)
    // profundidad: menos en la cara medial y en la base (casi no se ven)
    const visible = 0.35 + 0.65 * paso(-0.25, 0.3, ux)
    const prof = (0.03 * fino * fino + 0.036 * largo + 0.07 * silvio + 0.05 * central) * visible - 0.008 * (1 - fino)
    // se hunde hacia el centro del hemisferio
    const cx = x - 0.1
    const cy = y + 0.04
    const l = Math.hypot(cx, cy, z) || 1
    x -= (cx / l) * prof
    y -= (cy / l) * prof
    z -= (z / l) * prof
    // de espaldas a la línea media: el hemisferio se corre para dejar la cisura longitudinal
    const X = (x + 0.072) * lado
    pos.set([X, y, z], i * 3)
    const hondo = Math.min(1, fino * fino * 0.85 + largo + silvio + central)
    surco[i] = hondo * visible
    // las vías salen del tronco hacia la corteza
    via[i] = Math.hypot(X * 0.8, y + 0.25, z + 0.1)
    ruta[i] = ruido(px * 0.22 + 50, py * 0.22, pz * 0.22) * 0.5 + 0.5
    const c = 1 - 0.5 * hondo
    color.set([c, c, c], i * 3)
  }
  return geometria(pos, f, surco, via, ruta, color, lado < 0)
}

// ---------- cerebelo: láminas horizontales y el vermis ----------
function cerebelo(nivel, ruido) {
  const { v, f } = icoesfera(nivel)
  const n = v.length
  const pos = new Float32Array(n * 3)
  const surco = new Float32Array(n)
  const via = new Float32Array(n)
  const ruta = new Float32Array(n)
  const color = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const [ux, uy, uz] = v[i]
    let x = ux * 0.24
    let y = uy * (uy > 0 ? 0.1 : 0.13)
    let z = uz * 0.16
    const ang = Math.atan2(y, -z)
    const folia = 1 - paso(0, 0.3, Math.abs(Math.sin(ang * 13 + ruido(x * 8, y * 8, z * 8) * 0.8)))
    const vermis = Math.exp(-((x / 0.03) ** 2))
    const prof = 0.011 * folia + 0.022 * vermis
    const l = Math.hypot(x, y, z) || 1
    x -= (x / l) * prof
    y -= (y / l) * prof
    z -= (z / l) * prof
    const Y = y - 0.205
    const Z = z - 0.4
    pos.set([x, Y, Z], i * 3)
    surco[i] = Math.min(1, folia * 0.8 + vermis * 0.5)
    via[i] = Math.hypot(x, Y + 0.25, Z + 0.1)
    ruta[i] = ruido(x * 3 + 20, Y * 3, Z * 3) * 0.5 + 0.5
    const c = 1 - 0.45 * surco[i]
    color.set([c, c, c], i * 3)
  }
  return geometria(pos, f, surco, via, ruta, color)
}

// ---------- tronco: protuberancia (puente) y bulbo, un poco inclinado hacia atrás ----------
function tronco() {
  const perfil = [[0.001, -0.6], [0.04, -0.6], [0.05, -0.54], [0.058, -0.44], [0.066, -0.37], [0.092, -0.31], [0.1, -0.25], [0.092, -0.19], [0.07, -0.15], [0.001, -0.14]].map(([r, y]) => new THREE.Vector2(r, y))
  const g = new THREE.LatheGeometry(perfil, 28)
  g.rotateX(0.32)
  g.translate(0, 0.02, -0.12)
  const n = g.attributes.position.count
  const color = new Float32Array(n * 3).fill(0.82)
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  g.setAttribute('surco', new THREE.BufferAttribute(new Float32Array(n), 1))
  const via = new Float32Array(n)
  for (let i = 0; i < n; i++) via[i] = Math.max(0, g.attributes.position.getY(i) + 0.6) * 0.3
  g.setAttribute('via', new THREE.BufferAttribute(via, 1))
  g.setAttribute('ruta', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1))
  return g
}

/**
 * El cerebro completo, con su material y sus uniformes.
 * @returns {{ grupo: THREE.Group, mallas: THREE.Mesh[], uniformes: object, tema(osc: boolean): void, destruir(): void }}
 */
export function crearCerebro({ movil = false } = {}) {
  const ruido = crearRuido(7)
  const ruido2 = crearRuido(23)
  const nivel = movil ? 5 : 6
  const geos = [hemisferio(nivel, 1, ruido, ruido2), hemisferio(nivel, -1, ruido, ruido2), cerebelo(nivel - 1, ruido), tronco()]
  const uniformes = { uT: { value: 0 }, uAct: { value: 0 }, uDestello: { value: 0 }, uRojo: { value: new THREE.Color(0xc0392b) }, uReposo: { value: 1 } }
  const material = new THREE.MeshPhysicalMaterial({ color: 0x4f4c49, vertexColors: true, metalness: 0.32, roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.32 })
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniformes)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float surco;\nattribute float via;\nattribute float ruta;\nvarying float vSurco;\nvarying float vVia;\nvarying float vRuta;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurco = surco;\nvVia = via;\nvRuta = ruta;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uT;\nuniform float uAct;\nuniform float uDestello;\nuniform float uReposo;\nuniform vec3 uRojo;\nvarying float vSurco;\nvarying float vVia;\nvarying float vRuta;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // reposo: respira apenas en los surcos. Analizando: se encienden vías (más cuanto más trabajo) y viajan pulsos
        // desde el tronco hacia la corteza. Al terminar: un destello breve.
        float respira = 0.5 + 0.5 * sin(uT * 1.1);
        float umbral = 1.0 - (0.16 + 0.42 * uAct);
        float enVia = smoothstep(umbral, umbral + 0.06, vRuta);
        float onda = fract(vVia * 2.6 - uT * 0.42);
        float pulso = smoothstep(0.0, 0.05, onda) * (1.0 - smoothstep(0.05, 0.2, onda));
        float e = vSurco * (uReposo * (0.05 + 0.05 * respira) + enVia * uAct * (0.22 + 1.5 * pulso)) + vSurco * uDestello * 0.9;
        totalEmissiveRadiance += uRojo * e;`,
      )
  }
  material.customProgramCacheKey = () => 'cerebro-juan'
  const grupo = new THREE.Group()
  const mallas = geos.map((g) => {
    const m = new THREE.Mesh(g, material)
    m.castShadow = false
    m.receiveShadow = false
    grupo.add(m)
    return m
  })
  return {
    grupo,
    mallas,
    uniformes,
    tema(osc) {
      material.color.setHex(osc ? 0x504c47 : 0x4b4845)
      material.roughness = osc ? 0.36 : 0.42
      uniformes.uReposo.value = osc ? 1 : 0.7
    },
    destruir() {
      geos.forEach((g) => g.dispose())
      material.dispose()
    },
  }
}
