// Los agentes: los mismos personajes de la máquina (robot de cerámica clara con cara de vidrio negro y ojos de luz),
// ahora sentados en su puesto. Su pose, sus ojos, su pantalla y su lámpara salen SOLO de su estado real
// (maqEstadoAgente en 02-m-maquina.js): trabaja · pide (te necesita) · fila · duerme · libre. Nada aleatorio: el
// respiro y el parpadeo son ciclos fijos por agente, no actividad inventada.
//
// Cada estado se reconoce sin depender del color:
//   trabaja  → teclea inclinado hacia la pantalla, la pantalla muestra renglones que suben, la lámpara prendida.
//   pide     → levanta la mano, un alfiler rojo arriba, la pantalla con la franja de "espera".
//   fila     → derecho, manos quietas sobre el escritorio, pantalla en espera (y su pastilla de reloj de cerca).
//   duerme   → cabeza baja, ojos entornados, pantalla apagada.
//   libre    → recostado, mira alrededor despacio, pantalla en reposo.
import * as THREE from 'three'

const OJOS = { trabaja: [0xffe7c4, 2.4], pide: [0xff4a36, 2.6], fila: [0xe6dfd2, 0.9], duerme: [0x6d665d, 0.25], libre: [0xf4eee4, 1.3] }
const ESC = 0.86
const SENTADO = 0.31 // altura del grupo para que el cuerpo apoye en el asiento

export function crearAgentes({ P, carteles, grupo, quieto, movil }) {
  const { mat, geo } = P
  const figuras = new Map()
  const proxies = [] // lo que se toca: un cilindro invisible por agente (más fácil de acertar que la figura)
  const matProxy = new THREE.MeshBasicMaterial({ visible: false })
  const geoProxy = new THREE.CylinderGeometry(0.42, 0.42, 1.3, 10)
  const malla = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    return o
  }

  /** puesto: { x, z, rot, pantalla (Mesh o null), color, escala } */
  function crear(ag, puesto) {
    const g = new THREE.Group()
    g.position.set(puesto.x, 0, puesto.z)
    g.rotation.y = puesto.rot
    const fig = new THREE.Group()
    fig.position.y = SENTADO
    fig.scale.setScalar(ESC * (puesto.escala ?? 1))
    const cuerpoG = new THREE.Group()
    fig.add(cuerpoG)
    const ojosMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: OJOS.libre[0], emissiveIntensity: OJOS.libre[1], toneMapped: false })
    const cuerpo = malla(geo.cuerpo, mat.hueso, 0, 0.35, 0)
    // la luz del pecho lleva el color de su área (acento chico)
    const pecho = malla(geo.pecho, puesto.color ? P.acentoLuz(puesto.color) : ojosMat, 0, 0.44, 0.152)
    const cuello = malla(geo.cuello, mat.oscuro, 0, 0.61, 0)
    const cabezaG = new THREE.Group()
    cabezaG.position.y = 0.78
    const cabeza = malla(geo.cabeza, mat.hueso)
    const cara = malla(geo.cara, mat.cara)
    const ojos = [-1, 1].map((l) => {
      const o = malla(geo.ojo, ojosMat, l * 0.056, 0.012, 0.166)
      o.rotation.z = Math.PI / 2
      o.rotation.y = l * 0.34
      return o
    })
    const orejas = [-1, 1].map((l) => {
      const o = malla(geo.oreja, mat.hueso, l * 0.172, 0, 0)
      o.rotation.z = Math.PI / 2
      return o
    })
    cabezaG.add(cabeza, cara, ...ojos, ...orejas)
    const hombro = (lado) => {
      const p = new THREE.Group()
      p.position.set(lado * 0.2, 0.5, 0)
      p.add(malla(geo.brazo, mat.hueso, 0, -0.13, 0), malla(geo.mano, mat.oscuro, 0, -0.26, 0))
      return p
    }
    const brazoI = hombro(-1)
    const brazoD = hombro(1)
    // el alfiler rojo de "te necesita" (forma de marcador de mapa: se distingue también sin color)
    const alfiler = new THREE.Group()
    const punta = malla(geo.alfiler, mat.rojoLuz, 0, 0.06, 0)
    punta.rotation.x = Math.PI
    alfiler.add(punta, malla(geo.alfilerCabeza, mat.rojoLuz, 0, 0.15, 0))
    alfiler.position.y = 1.2
    alfiler.visible = false
    cuerpoG.add(cuerpo, pecho, cuello, cabezaG, brazoI, brazoD, alfiler)
    g.add(fig)
    // sombra de contacto
    const sombra = new THREE.Mesh(geo.sombra, mat.sombra)
    sombra.scale.setScalar(0.75)
    sombra.position.y = 0.012
    sombra.renderOrder = -1
    g.add(sombra)
    // aro de elegido (rojo) y de "pasar el mouse" (gris)
    const aro = new THREE.Mesh(geo.aro, mat.rojo)
    aro.scale.setScalar(0.62)
    aro.position.y = 0.02
    aro.visible = false
    g.add(aro)
    // pozo de luz de la lámpara del escritorio (se prende cuando trabaja)
    let pozo = null
    if (puesto.lampara) {
      pozo = new THREE.Mesh(geo.planoPiso, mat.pozo)
      pozo.position.set(puesto.lampara.x, 0.64, puesto.lampara.z)
      pozo.scale.setScalar(0.001)
      pozo.renderOrder = 2
      grupo.add(pozo)
    }
    // lo que se toca
    const proxy = new THREE.Mesh(geoProxy, matProxy)
    proxy.position.y = 0.65
    proxy.userData.elegible = { tipo: 'agente', id: ag.id }
    g.add(proxy)
    proxies.push(proxy)
    // nombre y estado (carteles de tamaño fijo)
    const nombre = carteles.nuevo('agente')
    nombre.position.set(0, 1.42, 0)
    nombre.userData.dibujar({ titulo: ag.nombre, color: puesto.color || '' })
    g.add(nombre)
    const estado = carteles.nuevo('estado')
    estado.position.set(0, 1.42, 0)
    estado.center.set(0.5, 0)
    estado.userData.centroBase.set(0.5, 0)
    estado.userData.quiere = false
    g.add(estado)
    const tarea = carteles.nuevo('tarea')
    tarea.position.set(0, 0.2, 0)
    tarea.userData.quiere = false
    g.add(tarea)
    grupo.add(g)
    const f = {
      id: ag.id, g, fig, cuerpoG, cabezaG, ojos, brazoI, brazoD, alfiler, ojosMat, nombre, estado, tarea, aro, pozo, pantalla: puesto.pantalla ?? null,
      color: puesto.color, estadoActual: ag.estado, pide: Boolean(ag.pide), fase: (ag.id.length * 1.7 + ag.id.charCodeAt(0)) % 6.28, giroBase: puesto.rot, giroObjetivo: puesto.rot, calma: 1,
    }
    figuras.set(ag.id, f)
    aplicarPantalla(f)
    return f
  }

  function aplicarPantalla(f) {
    if (!f.pantalla) return
    const e = f.estadoActual
    f.pantalla.material = e === 'trabaja' ? P.pantallaTrabajo(f.color) : e === 'pide' ? P.pantallaPide : e === 'duerme' ? mat.pantallaApagada : P.pantallaReposo
  }

  function actualizar(ag, extra = {}) {
    const f = figuras.get(ag.id)
    if (!f) return
    const cambio = f.estadoActual !== ag.estado || f.pide !== Boolean(ag.pide)
    f.estadoActual = ag.estado
    f.pide = Boolean(ag.pide)
    f.nombre.userData.dibujar({ titulo: ag.nombre, color: f.color || '', alerta: f.pide })
    f.estado.userData.dibujar({ estado: f.pide ? 'pide' : ag.estado })
    if (extra.tarea !== undefined) f.textoTarea = extra.tarea
    if (f.textoTarea) f.tarea.userData.dibujar({ titulo: f.textoTarea })
    if (cambio) aplicarPantalla(f)
  }

  // k: cuánto se acerca a la pose objetivo en este cuadro (1 = de golpe, para "reducir movimiento").
  function animar(f, dt, t, k) {
    const e = f.estadoActual
    const a = f.calma // al seguir una tarea, los demás se aquietan (no se ocultan)
    const fl = (x, y) => x + (y - x) * k
    const respiro = Math.sin(t * 1.7 + f.fase) * 0.012 * a
    f.cuerpoG.position.y = fl(f.cuerpoG.position.y, e === 'duerme' ? -0.035 : respiro)
    // inclinación del cuerpo: hacia la pantalla si trabaja, recostado si está libre, caído si duerme
    f.cuerpoG.rotation.x = fl(f.cuerpoG.rotation.x, e === 'trabaja' ? 0.1 : e === 'duerme' ? 0.16 : e === 'libre' ? -0.12 : 0)
    const tecleo = Math.sin(t * 13 + f.fase) * 0.14 * a
    const objI = e === 'trabaja' ? -1.15 + tecleo : e === 'fila' ? -0.85 : e === 'pide' ? -0.85 : e === 'duerme' ? -0.7 : -0.25
    const objD = e === 'trabaja' ? -1.15 - tecleo : e === 'pide' ? -2.85 + Math.sin(t * 4.5 + f.fase) * 0.14 * a : e === 'fila' ? -0.85 : e === 'duerme' ? -0.7 : -0.25
    f.brazoI.rotation.x = fl(f.brazoI.rotation.x, objI)
    f.brazoD.rotation.x = fl(f.brazoD.rotation.x, objD)
    f.brazoD.rotation.z = fl(f.brazoD.rotation.z, e === 'pide' ? -0.22 : 0)
    f.cabezaG.rotation.x = fl(f.cabezaG.rotation.x, e === 'trabaja' ? 0.24 + Math.sin(t * 2.2 + f.fase) * 0.03 * a : e === 'duerme' ? 0.55 : e === 'pide' ? -0.12 : 0)
    f.cabezaG.rotation.y = fl(f.cabezaG.rotation.y, e === 'libre' ? Math.sin(t * 0.5 + f.fase) * 0.45 * a : e === 'fila' ? Math.sin(t * 0.35 + f.fase) * 0.2 * a : e === 'trabaja' ? Math.sin(t * 0.9 + f.fase) * 0.08 * a : 0)
    const [color, intensidad] = OJOS[e] ?? OJOS.libre
    f.ojosMat.emissive.setHex(f.pide && e !== 'trabaja' ? OJOS.pide[0] : color)
    const parpadeo = e === 'duerme' ? 0.3 : !quieto && (t + f.fase * 3) % 4.3 < 0.12 ? 0.15 : 1
    for (const o of f.ojos) o.scale.y = fl(o.scale.y, parpadeo)
    f.ojosMat.emissiveIntensity = fl(f.ojosMat.emissiveIntensity, intensidad)
    f.alfiler.visible = f.pide
    if (f.pide) f.alfiler.position.y = 1.2 + Math.sin(t * 3 + f.fase) * 0.025 * a
    // el Asistente gira hacia el área a la que le dio trabajo
    f.g.rotation.y = fl(f.g.rotation.y, f.giroObjetivo)
    if (f.pozo) {
      const s = f.pozo.scale.x + ((e === 'trabaja' ? 1.1 : 0.001) - f.pozo.scale.x) * Math.min(1, k * 0.6 + (quieto ? 1 : 0))
      f.pozo.scale.setScalar(Math.max(0.001, s))
      f.pozo.visible = s > 0.02
    }
  }

  function quitarTodo() {
    for (const f of figuras.values()) {
      for (const s of [f.nombre, f.estado, f.tarea]) carteles.quitar(s)
      f.ojosMat.dispose()
      f.g.removeFromParent()
      f.pozo?.removeFromParent()
    }
    figuras.clear()
    proxies.length = 0
  }
  return {
    figuras,
    proxies,
    crear,
    actualizar,
    animar,
    quitarTodo,
    destruir() {
      quitarTodo()
      matProxy.dispose()
      geoProxy.dispose()
    },
    movil,
  }
}
