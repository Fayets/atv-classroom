// La cámara de la oficina: encuadres que se calculan (no distancias fijas), vuelos suaves y límites de maqueta.
// - "General": toda la oficina en cuadro, desde arriba en diagonal (isométrica), sea cual sea la forma de la pantalla.
// - "Interna": la misma oficina más de cerca, centrada en la mesa del Asistente.
// - Cámara "Vista general" (alta) o "De costado" (la de arranque: casi de frente y baja, como pidió el dueño el 03/12;
//   se ven mejor las caras, las pantallas y el cerebro).
// - En vertical (celular) la oficina se mira desde el costado derecho: su lado largo queda de arriba abajo.
// - Siempre desde adelante a la derecha: ahí las paredes están cortadas bajas (la casa de muñecas se mira por el lado
//   abierto). El giro con el mouse está limitado a ese lado y el paneo no se va fuera de la oficina.
import * as THREE from 'three'

const ANG = {
  general: { az: 0.42, el: 0.95 },
  lateral: { az: -0.04, el: 0.38 },
}

export function crearCamara({ camara, controles, quieto, movil, lienzo }) {
  let retrato = false
  let puntos = []
  let centro = new THREE.Vector3()
  let nucleo = new THREE.Vector3()
  let limites = { x: 10, z: 7 }
  let vuelo = null
  let siguiendo = null
  let vista = 'lateral'
  let modo = 'general'
  let usuarioMovio = false
  // lo que tapa el panel abierto (fracción del lienzo, a la derecha o abajo): lo enfocado queda en la parte libre
  let reserva = { der: 0, abajo: 0 }

  const dirDe = (nombre) => {
    const a = ANG[nombre] ?? ANG.general
    const az = retrato ? Math.PI / 2 - 0.14 : a.az
    // en vertical (celular) nunca tan baja como en la PC: la oficina se achataría
    const el = retrato ? Math.max(a.el + 0.14, 0.76) : a.el
    return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  }
  function fijarLimites() {
    // nunca desde atrás ni desde la izquierda: ahí están las paredes altas
    controles.minAzimuthAngle = retrato ? 0.45 : -0.1
    controles.maxAzimuthAngle = retrato ? Math.PI / 2 + 0.15 : 1.3
    controles.minPolarAngle = 0.2
    controles.maxPolarAngle = 1.2
  }

  // ---------- encaje: la distancia y el punto de mira para que entre todo ----------
  const prueba = new THREE.PerspectiveCamera()
  const v = new THREE.Vector3()
  // el margen en píxeles reales: abajo va la barra de controles; arriba, "Cómo leerla" (en PC ancha va abajo a la derecha)
  const marco = () => {
    const W = lienzo?.clientWidth || 800
    const H = lienzo?.clientHeight || 500
    const leyendaAbajo = typeof matchMedia === 'function' && matchMedia('(min-width: 1200px)').matches
    const pie = movil ? 74 : 84
    // arriba: lugar para los carteles de las salas del fondo (van por encima de la pared) y, si está arriba, "Cómo leerla"
    const cab = leyendaAbajo ? 30 : movil ? 56 : 62
    return { x: Math.min(0.94, 1 - 48 / W), abajo: Math.max(-0.8, -1 + (2 * pie) / H), arriba: Math.min(0.92, 1 - (2 * cab) / H) }
  }
  function medir(dir, mira, d) {
    Object.assign(prueba, { fov: camara.fov, aspect: camara.aspect, near: 0.1, far: 800 })
    prueba.updateProjectionMatrix()
    prueba.position.copy(mira).addScaledVector(dir, d)
    prueba.lookAt(mira)
    prueba.updateMatrixWorld(true)
    const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, detras: false }
    for (const p of puntos) {
      v.copy(p).applyMatrix4(prueba.matrixWorldInverse)
      if (v.z > -0.3) b.detras = true
      v.applyMatrix4(prueba.projectionMatrix)
      b.minX = Math.min(b.minX, v.x)
      b.maxX = Math.max(b.maxX, v.x)
      b.minY = Math.min(b.minY, v.y)
      b.maxY = Math.max(b.maxY, v.y)
    }
    return b
  }
  function encajar(dir, mira0) {
    const M = marco()
    const mira = mira0.clone()
    const alto = M.arriba - M.abajo
    const medioY = (M.arriba + M.abajo) / 2
    let d = 30
    for (let pasada = 0; pasada < 3; pasada++) {
      let lo = 1
      let hi = 300
      for (let i = 0; i < 26; i++) {
        const m = (lo + hi) / 2
        const b = medir(dir, mira, m)
        if (!b.detras && b.maxX - b.minX <= 2 * M.x && b.maxY - b.minY <= alto) hi = m
        else lo = m
      }
      d = hi
      const b = medir(dir, mira, d)
      const tanV = Math.tan(THREE.MathUtils.degToRad(prueba.fov / 2))
      const derecha = new THREE.Vector3().setFromMatrixColumn(prueba.matrixWorld, 0)
      const arriba = new THREE.Vector3().setFromMatrixColumn(prueba.matrixWorld, 1)
      mira.addScaledVector(derecha, ((b.minX + b.maxX) / 2) * d * tanV * prueba.aspect).addScaledVector(arriba, ((b.minY + b.maxY) / 2 - medioY) * d * tanV)
    }
    return { pos: mira.clone().addScaledVector(dir, d), mira, d }
  }

  function destinoVista() {
    const dir = dirDe(vista)
    const g = encajar(dir, centro)
    controles.maxDistance = g.d * 1.5
    if (modo !== 'interna') return g
    // Interna: la misma oficina más de cerca, mirando al centro (la mesa del Asistente)
    const d = g.d * (retrato ? 0.62 : 0.56)
    const mira = nucleo.clone().add(new THREE.Vector3(0, 0.4, 0))
    return { pos: mira.clone().addScaledVector(dir, d), mira }
  }
  /** El punto de mira corrido para que "punto" se vea en el centro de la parte que el panel no tapa. */
  const Y = new THREE.Vector3(0, 1, 0)
  function corrido(punto, dir, d) {
    if (!reserva.der && !reserva.abajo) return punto.clone()
    const der = new THREE.Vector3().crossVectors(Y, dir).normalize()
    const arr = new THREE.Vector3().crossVectors(der, dir.clone().negate()).normalize()
    const alto = 2 * d * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))
    return punto.clone().addScaledVector(der, (reserva.der / 2) * alto * camara.aspect).addScaledVector(arr, -(reserva.abajo / 2) * alto)
  }
  function volar(destino, instantaneo = false, esVista = false) {
    if (quieto || instantaneo) {
      vuelo = null
      camara.position.copy(destino.pos)
      controles.target.copy(destino.mira)
      controles.update()
      return
    }
    vuelo = { desdePos: camara.position.clone(), desdeMira: controles.target.clone(), ...destino, t: 0, esVista }
  }

  controles.addEventListener('start', () => {
    usuarioMovio = true
    vuelo = null
  })

  return {
    /** Lo que tiene que entrar en cuadro y los límites del paneo. */
    encuadrar(pts, c, n, lim) {
      puntos = pts
      centro = c.clone()
      nucleo = n.clone()
      limites = lim
    },
    setRetrato(si) {
      retrato = si
      fijarLimites()
    },
    get retrato() {
      return retrato
    },
    /** Ir a una vista ("general" o "lateral") con el modo actual. */
    vista(nombre, instantaneo = false) {
      vista = nombre
      usuarioMovio = false
      siguiendo = null
      volar(destinoVista(), instantaneo, true)
    },
    modo(m, instantaneo = false) {
      modo = m
      usuarioMovio = false
      siguiendo = null
      volar(destinoVista(), instantaneo, true)
    },
    /** Acercarse a algo (un agente o una sala): mismo ángulo de la vista, a una distancia según su tamaño. */
    enfocar(punto, tam) {
      usuarioMovio = false
      const dir = dirDe(vista)
      const d = Math.max(7, tam * 1.8 + 2.6) * (retrato ? 1.3 : 1)
      const mira = corrido(punto, dir, d)
      volar({ pos: mira.clone().addScaledVector(dir, d), mira })
    },
    seguir(fn) {
      siguiendo = fn
    },
    /** Cuánto del lienzo tapa el panel (0 a 1, a la derecha o abajo). */
    reservar(der = 0, abajo = 0) {
      reserva = { der: Math.min(0.6, Math.max(0, der)), abajo: Math.min(0.7, Math.max(0, abajo)) }
    },
    /** Si nadie tocó la cámara, al cambiar el tamaño se vuelve a encajar. */
    reencajar() {
      if (usuarioMovio || siguiendo) return
      // si la cámara iba camino a una vista (p. ej. al pasar a pantalla completa), el destino se recalcula con el tamaño
      // nuevo; si iba a un agente o una sala, se la deja llegar
      if (vuelo?.esVista) Object.assign(vuelo, destinoVista())
      else if (!vuelo) volar(destinoVista(), true)
    },
    animar(dt) {
      if (vuelo) {
        vuelo.t = Math.min(1, vuelo.t + Math.min(0.25, dt) * 1.5)
        const k = 1 - Math.pow(1 - vuelo.t, 3)
        camara.position.lerpVectors(vuelo.desdePos, vuelo.pos, k)
        controles.target.lerpVectors(vuelo.desdeMira, vuelo.mira, k)
        if (vuelo.t >= 1) vuelo = null
      } else if (siguiendo) {
        const p = siguiendo()
        if (p) {
          const off = camara.position.clone().sub(controles.target)
          // se acompaña paneando (cámara y mira juntas): no se gira la vista
          const antes = controles.target.clone()
          controles.target.lerp(corrido(p, off.clone().normalize(), off.length()), Math.min(1, dt * 2.5))
          camara.position.add(controles.target.clone().sub(antes))
        }
      }
      controles.update()
      // el paneo no se va fuera de la oficina
      const t = controles.target
      const cx = THREE.MathUtils.clamp(t.x, -limites.x, limites.x)
      const cz = THREE.MathUtils.clamp(t.z, -limites.z, limites.z)
      const cy = THREE.MathUtils.clamp(t.y, 0, 2.5)
      if (cx !== t.x || cz !== t.z || cy !== t.y) {
        const dx = cx - t.x
        const dy = cy - t.y
        const dz = cz - t.z
        t.set(cx, cy, cz)
        camara.position.x += dx
        camara.position.y += dy
        camara.position.z += dz
      }
    },
    get volando() {
      return Boolean(vuelo)
    },
    get siguiendoAlgo() {
      return Boolean(siguiendo)
    },
  }
}
