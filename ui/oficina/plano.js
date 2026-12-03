// El plano de la oficina (sin Three.js): dónde va cada sala, cada puesto y por dónde se pasa.
// Entra la lista de estaciones del modelo (02-m-maquina.js: maquinaModelo) y sale una grilla de 3 × 3 con el Asistente
// en el centro. Las áreas son las que existan de verdad: hasta 4 entran en la grilla base; con más se suman columnas a la
// izquierda. Un lugar que queda libre se completa con un rincón de descanso para que no queden agujeros ni islas.
//
//            columna 0            columna 1            columna 2
//   fila 0   Sala de Juan IA      Sala del Roadmap     Esperan tu OK          ← salas de vidrio contra la pared del fondo
//   fila 1   área 1               ASISTENTE (centro)   área 3                 ← planta abierta
//   fila 2   área 2               área 4               Entregables
//
// Unidades: metros a escala de maqueta (un escritorio mide 1,2 × 0,66). x crece a la derecha y z hacia la cámara.

export const MEDIDA = {
  pasillo: 0.75, // entre una sala y la otra
  margen: 0.55, // entre las salas y la pared de afuera
  escritorio: { ancho: 1.2, fondo: 0.66, alto: 0.6 },
  silla: 0.3, // del borde del escritorio al centro de la silla
  paredAlta: 1.55, // las paredes del fondo y de la izquierda (corte de maqueta)
  paredBaja: 0.16, // el canto de las paredes de adelante y de la derecha (abiertas para mirar adentro)
  vidrio: 1.4,
}
const TAM = { juan: [5.2, 3.7], roadmap: [5.2, 3.7], control: [5.2, 3.7], coord: [5.2, 4.0], salida: [5.2, 3.7], relleno: [5.2, 3.7], area: [5.2, 3.7] }
export const CERRADAS = new Set(['juan', 'roadmap', 'control', 'salida'])

/** Cuántos escritorios por fila tiene un área: dos filas enfrentadas (la de atrás mira a la cámara). */
export function filasDe(n) {
  const atras = Math.max(1, Math.ceil(n / 2))
  return { atras, adelante: Math.max(0, n - atras) }
}

export function armarPlano(estaciones) {
  const tipo = (t) => estaciones.find((e) => e.tipo === t)
  const areas = estaciones.filter((e) => e.tipo === 'area')
  const lugares = []
  const ocupado = new Set()
  const poner = (e, c, f) => {
    if (!e) return
    lugares.push({ id: e.id, tipo: e.tipo, datos: e, c, f })
    ocupado.add(`${c},${f}`)
  }
  poner(tipo('juan'), 0, 0)
  poner(tipo('roadmap'), 1, 0)
  poner(tipo('control'), 2, 0)
  poner(tipo('coord'), 1, 1)
  poner(tipo('salida'), 2, 2)
  const huecos = [[0, 1], [0, 2], [2, 1], [1, 2]]
  for (let k = 1; huecos.length < areas.length; k++) huecos.push([-k, 1], [-k, 2], [-k, 0])
  areas.forEach((a, i) => poner(a, huecos[i][0], huecos[i][1]))
  const cols = lugares.map((l) => l.c)
  const minC = Math.min(0, ...cols)
  const maxC = 2
  for (let c = minC; c <= maxC; c++) for (let f = 0; f <= 2; f++) if (!ocupado.has(`${c},${f}`)) lugares.push({ id: `relleno:${c},${f}`, tipo: 'relleno', datos: null, c, f })

  // medida de cada celda: las áreas crecen a lo ancho con su gente
  for (const l of lugares) {
    const [w, d] = TAM[l.tipo] ?? TAM.relleno
    l.w = w
    l.d = d
    if (l.tipo === 'area') {
      const n = l.datos.agentes?.length ?? 0
      const { atras } = filasDe(n)
      l.w = Math.max(w, atras * MEDIDA.escritorio.ancho + 2.4)
    }
  }
  const anchoCol = new Map()
  const fondoFila = new Map()
  for (const l of lugares) {
    anchoCol.set(l.c, Math.max(anchoCol.get(l.c) ?? 0, l.w))
    fondoFila.set(l.f, Math.max(fondoFila.get(l.f) ?? 0, l.d))
  }
  const xs = new Map()
  let x = 0
  for (let c = minC; c <= maxC; c++) {
    xs.set(c, x + anchoCol.get(c) / 2)
    x += anchoCol.get(c) + (c < maxC ? MEDIDA.pasillo : 0)
  }
  const zs = new Map()
  let z = 0
  for (let f = 0; f <= 2; f++) {
    zs.set(f, z + fondoFila.get(f) / 2)
    z += fondoFila.get(f) + (f < 2 ? MEDIDA.pasillo : 0)
  }
  const ancho = x
  const fondo = z
  // centrado en el origen; la celda ocupa todo el ancho de su columna y el fondo de su fila (sin huecos)
  for (const l of lugares) {
    l.x = xs.get(l.c) - ancho / 2
    l.z = zs.get(l.f) - fondo / 2
    l.w = anchoCol.get(l.c)
    l.d = fondoFila.get(l.f)
  }
  const centro = lugares.find((l) => l.tipo === 'coord') ?? { x: 0, z: 0 }
  // Cada sala cerrada tiene vidrio en los lados que no dan a la pared de afuera y la puerta en el lado que mira al centro.
  const borde = { minX: -ancho / 2, maxX: ancho / 2, minZ: -fondo / 2, maxZ: fondo / 2 }
  for (const l of lugares) {
    if (!CERRADAS.has(l.tipo)) continue
    const lados = []
    if (l.c > minC) lados.push('izq')
    if (l.c < maxC) lados.push('der')
    if (l.f > 0) lados.push('atras')
    if (l.f < 2) lados.push('adelante')
    const hacia = { izq: [-1, 0], der: [1, 0], atras: [0, -1], adelante: [0, 1] }
    let puerta = lados[0]
    let mejor = -Infinity
    for (const s of lados) {
      const [nx, nz] = hacia[s]
      const v = nx * (centro.x - l.x) + nz * (centro.z - l.z)
      if (v > mejor) (mejor = v), (puerta = s)
    }
    l.vidrios = lados
    l.puerta = puerta
  }
  return { lugares, ancho: ancho + MEDIDA.margen * 2, fondo: fondo + MEDIDA.margen * 2, interior: borde, porId: new Map(lugares.map((l) => [l.id, l])) }
}

/** Los puestos de un área: dos filas enfrentadas. La de atrás mira a la cámara (se ven las caras) y la de adelante le da
 * la espalda (se ven sus pantallas). Devuelve el centro de cada silla, hacia dónde mira y dónde queda su escritorio. */
export function puestosDe(l, agentes) {
  const { atras } = filasDe(agentes.length)
  const E = MEDIDA.escritorio
  const out = []
  agentes.forEach((a, i) => {
    const fila = i < atras ? 0 : 1
    const enFila = fila === 0 ? atras : agentes.length - atras
    const k = fila === 0 ? i : i - atras
    const dx = (k - (enFila - 1) / 2) * E.ancho
    const zEsc = (fila === 0 ? -1 : 1) * (E.fondo / 2)
    const zSilla = (fila === 0 ? -1 : 1) * (E.fondo + MEDIDA.silla)
    out.push({ id: a.id, fila, x: l.x + dx, z: l.z + 0.15 + zSilla, rot: fila === 0 ? 0 : Math.PI, esc: { x: l.x + dx, z: l.z + 0.15 + zEsc } })
  })
  return out
}
