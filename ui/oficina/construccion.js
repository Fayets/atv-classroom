// La obra: la losa, las paredes cortadas (maqueta abierta arriba), los vidrios y los muebles.
// Todo lo que no se mueve se junta en "lotes": una sola malla instanciada por forma y material (un escritorio de cada
// área no es un objeto aparte: son instancias de la misma tapa). Así la oficina entera se dibuja con pocas llamadas.
import * as THREE from 'three'
import { MEDIDA, CERRADAS } from './plano.js'

export function crearLote() {
  const tandas = new Map()
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  /** Una pieza: forma y material compartidos, posición, escala y giro (en y; opcional en x y z). */
  function poner(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, opc = {}) {
    const k = `${geo.uuid}|${mat.uuid}|${opc.sombra === false ? 0 : 1}`
    if (!tandas.has(k)) tandas.set(k, { geo, mat, ms: [], sombra: opc.sombra !== false })
    e.set(opc.rx ?? 0, ry, opc.rz ?? 0)
    q.setFromEuler(e)
    tandas.get(k).ms.push(m4.compose(p.set(x, y, z), q, s.set(sx, sy, sz)).clone())
  }
  function construir(padre, sombras) {
    const mallas = []
    for (const t of tandas.values()) {
      const im = new THREE.InstancedMesh(t.geo, t.mat, t.ms.length)
      t.ms.forEach((m, i) => im.setMatrixAt(i, m))
      im.castShadow = sombras && t.sombra
      im.receiveShadow = sombras
      im.computeBoundingSphere()
      im.userData.lote = true
      padre.add(im)
      mallas.push(im)
    }
    tandas.clear()
    return mallas
  }
  return { poner, construir }
}

/** Una base: punto en el piso y giro. en(b, lx, lz) pasa una medida local (x a la derecha, z adelante) al plano. */
export const en = (b, lx, lz) => {
  const c = Math.cos(b.ry ?? 0)
  const s = Math.sin(b.ry ?? 0)
  return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]
}

export function crearMuebles(P, L) {
  const { mat, geo } = P
  const pieza = (b, g, m, lx, y, lz, sx, sy, sz, lry = 0, opc) => {
    const [x, z] = en(b, lx, lz)
    L.poner(g, m, x, y, z, sx, sy, sz, (b.ry ?? 0) + lry, opc)
  }
  const E = MEDIDA.escritorio
  return {
    pieza,
    /** Escritorio de roble (o nogal de noche) con patas laterales de metal fino. Mira hacia +z local. */
    escritorio(b, ancho = E.ancho - 0.06, fondo = E.fondo - 0.02) {
      pieza(b, geo.tapa, mat.madera, 0, E.alto, 0, ancho, 0.035, fondo)
      for (const l of [-1, 1]) pieza(b, geo.caja, mat.metal, l * (ancho / 2 - 0.03), E.alto / 2, 0, 0.028, E.alto, fondo * 0.86)
      pieza(b, geo.caja, mat.metal, 0, E.alto * 0.62, -fondo / 2 + 0.03, ancho - 0.08, 0.2, 0.012)
    },
    /** Silla de oficina: base redonda, columna, asiento tapizado y respaldo. La persona mira hacia +z local. */
    silla(b, alta = false) {
      pieza(b, geo.baseSilla, mat.metal, 0, 0.013, 0, 1, 1, 1, 0, { sombra: false })
      pieza(b, geo.pieSilla, mat.metal, 0, 0.17, 0, 1, alta ? 1.6 : 1, 1)
      pieza(b, geo.asiento, mat.tapizado, 0, alta ? 0.55 : 0.36, 0, 1, 1, 1)
      pieza(b, geo.respaldo, mat.tapizado, 0, alta ? 0.76 : 0.6, -0.19, 1, 1, 1, 0, { rx: -0.12 })
    },
    /** Monitor sobre el escritorio (la carcasa va en el lote; la pantalla se devuelve aparte porque cambia con el estado). */
    monitor(b, lx, lz, alto = E.alto) {
      pieza(b, geo.baseMonitor, mat.metal, lx, alto + 0.024, lz, 1, 1, 1)
      pieza(b, geo.pieMonitor, mat.metal, lx, alto + 0.08, lz - 0.02, 1, 1, 1)
      pieza(b, geo.monitor, mat.carcasa, lx, alto + 0.29, lz - 0.005, 1, 1, 1)
      const pantalla = new THREE.Mesh(geo.pantalla, mat.pantallaApagada)
      const [x, z] = en(b, lx, lz + 0.009)
      pantalla.position.set(x, alto + 0.29, z)
      pantalla.rotation.y = b.ry ?? 0
      return pantalla
    },
    teclado(b, lx, lz) {
      pieza(b, geo.teclado, mat.carcasa, lx, E.alto + 0.024, lz, 1, 1, 1, 0, { sombra: false })
    },
    /** Planta en maceta de cerámica: tres masas de follaje, medidas (nada de selva). */
    planta(x, z, e = 1) {
      L.poner(geo.maceta, mat.maceta, x, 0.19 * e, z, e, e, e)
      L.poner(geo.follaje, mat.hoja, x, 0.62 * e, z, 0.42 * e, 0.5 * e, 0.42 * e)
      L.poner(geo.follaje, mat.hoja2, x + 0.1 * e, 0.84 * e, z - 0.05 * e, 0.3 * e, 0.38 * e, 0.3 * e)
      L.poner(geo.follaje, mat.hoja, x - 0.08 * e, 0.98 * e, z + 0.04 * e, 0.22 * e, 0.3 * e, 0.22 * e)
    },
    plantita(x, y, z) {
      L.poner(geo.macetaChica, mat.maceta, x, y + 0.07, z, 1, 1, 1)
      L.poner(geo.follaje, mat.hoja2, x, y + 0.2, z, 0.16, 0.18, 0.16, 0, { sombra: false })
    },
    /** Mesa de reunión: tapa de piedra redondeada y dos pies. */
    mesaReunion(b, ancho, fondo, alto = 0.6) {
      pieza(b, geo.cajaR, mat.piedra, 0, alto, 0, ancho, 0.05, fondo)
      for (const l of [-1, 1]) pieza(b, geo.caja, mat.metal, l * ancho * 0.32, alto / 2, 0, 0.06, alto, fondo * 0.5)
    },
    /** Sillón de dos cuerpos: base, respaldo y brazos. Mira hacia +z local. */
    sillon(b, ancho = 1.5) {
      pieza(b, geo.cajaR, mat.tapizadoClaro, 0, 0.2, 0, ancho, 0.24, 0.7)
      pieza(b, geo.cajaR, mat.tapizadoClaro, 0, 0.45, -0.28, ancho, 0.42, 0.16)
      for (const l of [-1, 1]) pieza(b, geo.cajaR, mat.tapizadoClaro, l * (ancho / 2 - 0.08), 0.33, 0, 0.16, 0.3, 0.7)
    },
    mesita(b, r = 0.32) {
      pieza(b, geo.cil, mat.madera, 0, 0.36, 0, r * 2, 0.04, r * 2)
      pieza(b, geo.cilFino, mat.metal, 0, 0.18, 0, 0.05, 0.36, 0.05)
      pieza(b, geo.cil, mat.metal, 0, 0.01, 0, r * 1.1, 0.02, r * 1.1, 0, { sombra: false })
    },
    /** Lámpara de escritorio: se prende (emisión y un pozo de luz) cuando el puesto trabaja. */
    lampara(b, lx, lz) {
      pieza(b, geo.baseSilla, mat.metal, lx, E.alto + 0.02, lz, 0.32, 1, 0.32, 0, { sombra: false })
      pieza(b, geo.brazoLampara, mat.metal, lx, E.alto + 0.18, lz, 1, 1, 1, 0, { rz: 0.25 })
    },
  }
}

/** La losa, las paredes y los vidrios a partir del plano. */
export function construirObra(P, L, plano, grupo) {
  const { mat, geo } = P
  const { ancho: W, fondo: D, interior: I } = plano
  const piezas = []
  // losa con canto oscuro (la base de la maqueta) y el piso de piedra
  L.poner(geo.caja, mat.losa, 0, -0.16, 0, W + 0.3, 0.3, D + 0.3, 0, { sombra: false })
  const piso = new THREE.Mesh(geo.planoPiso, mat.piso)
  piso.scale.set(W, 1, D)
  piso.position.y = 0.002
  piso.receiveShadow = true
  mat.piso.map.repeat.set(W / 2.6, D / 2.6)
  grupo.add(piso)
  piezas.push(piso)
  // paredes: el fondo y la izquierda altas, cortadas arriba con una tapa oscura (corte de maqueta); adelante y a la
  // derecha solo el canto, para mirar adentro
  const T = 0.16
  const H = MEDIDA.paredAlta
  const h = MEDIDA.paredBaja
  const pared = (x, z, largo, alto, girada, ventanas = false) => {
    const sx = girada ? T : largo
    const sz = girada ? largo : T
    if (!ventanas) {
      L.poner(geo.caja, mat.pared, x, alto / 2, z, sx, alto, sz)
    } else {
      // ventanal corrido entre 0,5 y 1,35 m con parantes cada 1,2 m
      L.poner(geo.caja, mat.pared, x, 0.25, z, sx, 0.5, sz)
      L.poner(geo.caja, mat.pared, x, (alto + 1.35) / 2, z, sx, alto - 1.35, sz)
      L.poner(geo.caja, mat.vidrio, x, 0.925, z, girada ? 0.02 : largo, 0.85, girada ? largo : 0.02, 0, { sombra: false })
      const n = Math.max(2, Math.round(largo / 1.8))
      for (let i = 0; i <= n; i++) {
        const k = -largo / 2 + (i * largo) / n
        L.poner(geo.caja, mat.marco, girada ? x : x + k, 0.925, girada ? z + k : z, girada ? T * 0.5 : 0.03, 0.85, girada ? 0.03 : T * 0.5)
      }
    }
    L.poner(geo.caja, mat.corte, x, alto + 0.008, z, sx + 0.002, 0.016, sz + 0.002, 0, { sombra: false })
  }
  pared(0, -D / 2 + T / 2, W, H, false)
  pared(-W / 2 + T / 2, 0, D - T * 2, H, true, true)
  pared(0, D / 2 - T / 2, W, h, false)
  pared(W / 2 - T / 2, 0, D - T * 2, h, true)

  // vidrios de las salas cerradas: en el borde de la sala o, entre dos salas cerradas, uno solo en el medio del pasillo
  const hechos = new Set()
  const V = MEDIDA.vidrio
  const tramoVidrio = (x1, z1, x2, z2, puerta) => {
    const largo = Math.hypot(x2 - x1, z2 - z1)
    if (largo < 0.2) return
    const horiz = Math.abs(z2 - z1) < 1e-6
    const tramos = puerta ? [[0, largo / 2 - 0.55], [largo / 2 + 0.55, largo]] : [[0, largo]]
    for (const [a, b] of tramos) {
      const l = b - a
      if (l < 0.1) continue
      const m = (a + b) / 2
      const cx = horiz ? Math.min(x1, x2) + m : x1
      const cz = horiz ? z1 : Math.min(z1, z2) + m
      L.poner(geo.caja, mat.vidrio, cx, V / 2 + 0.02, cz, horiz ? l : 0.025, V, horiz ? 0.025 : l, 0, { sombra: false })
      // perfiles: abajo, arriba y un parante cada metro
      L.poner(geo.caja, mat.marco, cx, 0.025, cz, horiz ? l : 0.04, 0.05, horiz ? 0.04 : l)
      L.poner(geo.caja, mat.marco, cx, V + 0.02, cz, horiz ? l : 0.035, 0.03, horiz ? 0.035 : l)
      const n = Math.max(1, Math.round(l / 1.7))
      for (let i = 0; i <= n; i++) {
        const t = a + (i * l) / n
        L.poner(geo.caja, mat.marco, horiz ? Math.min(x1, x2) + t : x1, V / 2 + 0.02, horiz ? z1 : Math.min(z1, z2) + t, 0.025, V, 0.025)
      }
    }
  }
  const celda = new Map(plano.lugares.map((l) => [`${l.c},${l.f}`, l]))
  const minC = Math.min(...plano.lugares.map((l) => l.c))
  for (const l of plano.lugares) {
    if (!CERRADAS.has(l.tipo)) continue
    const x0 = l.x - l.w / 2
    const x1 = l.x + l.w / 2
    const z0 = l.z - l.d / 2
    const z1 = l.z + l.d / 2
    // hasta la pared de afuera si la sala toca el borde
    const zIni = l.f === 0 ? I.minZ - MEDIDA.margen : z0
    const zFin = l.f === 2 ? I.maxZ + MEDIDA.margen : z1
    const xIni = l.c === minC ? I.minX - MEDIDA.margen : x0
    const xFin = l.c === 2 ? I.maxX + MEDIDA.margen : x1
    for (const lado of l.vidrios) {
      const vec = { izq: [-1, 0], der: [1, 0], atras: [0, -1], adelante: [0, 1] }[lado]
      const otra = celda.get(`${l.c + vec[0]},${l.f + vec[1]}`)
      const compartido = otra && CERRADAS.has(otra.tipo)
      const clave = compartido ? [l.id, otra.id].sort().join('|') : `${l.id}:${lado}`
      if (hechos.has(clave)) continue
      hechos.add(clave)
      const mitad = MEDIDA.pasillo / 2
      const puerta = l.puerta === lado || (compartido && otra.puerta === { izq: 'der', der: 'izq', atras: 'adelante', adelante: 'atras' }[lado])
      if (lado === 'izq' || lado === 'der') {
        const x = lado === 'izq' ? x0 - (compartido ? mitad : 0) : x1 + (compartido ? mitad : 0)
        tramoVidrio(x, zIni, x, zFin, puerta && !compartido)
      } else {
        const z = lado === 'atras' ? z0 - (compartido ? mitad : 0) : z1 + (compartido ? mitad : 0)
        tramoVidrio(xIni, z, xFin, z, puerta)
      }
    }
    // el piso de la sala, apenas distinto del pasillo; llega hasta el vidrio (si es compartido, hasta el medio del pasillo)
    const comp = (lado) => {
      const vec = { izq: [-1, 0], der: [1, 0], atras: [0, -1], adelante: [0, 1] }[lado]
      const o = celda.get(`${l.c + vec[0]},${l.f + vec[1]}`)
      return l.vidrios.includes(lado) && o && CERRADAS.has(o.tipo) ? MEDIDA.pasillo / 2 : 0
    }
    const px0 = xIni - comp('izq')
    const px1 = xFin + comp('der')
    const pz0 = zIni - comp('atras')
    const pz1 = zFin + comp('adelante')
    L.poner(geo.caja, mat.alfombraBorde, (px0 + px1) / 2, 0.006, (pz0 + pz1) / 2, px1 - px0 - 0.06, 0.008, pz1 - pz0 - 0.06, 0, { sombra: false })
  }
  return piezas
}
