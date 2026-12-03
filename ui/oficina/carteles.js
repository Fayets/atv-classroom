// Rótulos de la oficina: carteles de tamaño fijo en pantalla (no se achican con la distancia) dibujados a la densidad
// real de la pantalla, así el texto se lee nítido. Si dos se pisan, el menos importante se corre a un lugar libre cerca
// y, si no hay ninguno, se oculta (lo que espera tu OK va primero). Viene de la máquina (T.4 y T.10), con la misma
// regla: un cartel se queda donde estaba mientras le sirva, para que no salte.
//
// También dibuja los "estados" de los puestos: una pastilla chica con un pictograma (no solo color): trabajando (tres
// barras), te necesita (mano), en fila (reloj), dormido (z).
import * as THREE from 'three'
import { FUENTE } from './paleta.js'

const ICONOS = {
  trabaja: (x, c) => {
    for (let i = 0; i < 3; i++) x.fillRect(c - 7 + i * 5.5, c - 3, 3.2, 6)
  },
  pide: (x, c) => {
    // una mano levantada, simplificada: palma y cuatro dedos
    x.beginPath()
    x.roundRect(c - 5, c - 1, 10, 7, 2.5)
    x.fill()
    for (let i = 0; i < 4; i++) {
      x.beginPath()
      x.roundRect(c - 5 + i * 2.6, c - 7 + (i === 0 || i === 3 ? 1.5 : 0), 2.1, 7, 1)
      x.fill()
    }
  },
  fila: (x, c) => {
    x.beginPath()
    x.arc(c, c, 6, 0, Math.PI * 2)
    x.stroke()
    x.beginPath()
    x.moveTo(c, c - 3.5)
    x.lineTo(c, c)
    x.lineTo(c + 3, c + 1.5)
    x.stroke()
  },
  duerme: (x, c) => {
    x.font = `700 11px ${FUENTE}`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText('z', c - 1.5, c + 1.5)
    x.font = `700 7px ${FUENTE}`
    x.fillText('z', c + 4, c - 3)
  },
}

export function crearCarteles({ renderer, camara, getLienzo, movil, getOscuro, visibleDeVerdad }) {
  const todos = new Set()
  const escalar = (s) => {
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))) / Math.max(1, getLienzo().clientHeight)
    s.scale.set((s.userData.tamano.ancho * k) / s.userData.esc, (s.userData.tamano.alto * k) / s.userData.esc, 1)
  }
  function nuevo(tipo = 'estacion') {
    const canvas = document.createElement('canvas')
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false, toneMapped: false }))
    s.center.set(0.5, 0)
    s.userData.centroBase = new THREE.Vector2(0.5, 0)
    s.renderOrder = tipo === 'agente' || tipo === 'estado' ? 11 : 10
    s.userData.tamano = { ancho: 1, alto: 1 }
    s.userData.esc = 1
    s.userData.tipo = tipo
    let firma = ''
    let args = null
    s.userData.dibujar = (datos) => {
      args = datos ?? args
      if (!args) return
      const osc = getOscuro()
      const R = Math.max(1, renderer.getPixelRatio())
      const x = canvas.getContext('2d')
      if (tipo === 'estado') {
        const { estado } = args
        const nueva = [estado, osc, R].join('|')
        if (nueva === firma) return
        firma = nueva
        const W = 24
        canvas.width = canvas.height = Math.ceil(W * R)
        x.setTransform(R, 0, 0, R, 0, 0)
        x.clearRect(0, 0, W, W)
        const rojo = estado === 'pide'
        x.fillStyle = rojo ? '#c0392b' : osc ? 'rgba(38,36,33,0.95)' : 'rgba(255,253,249,0.96)'
        x.strokeStyle = rojo ? 'rgba(255,255,255,0.0)' : osc ? 'rgba(255,255,255,0.16)' : 'rgba(40,32,24,0.16)'
        x.lineWidth = 1
        x.beginPath()
        x.arc(W / 2, W / 2, W / 2 - 1, 0, Math.PI * 2)
        x.fill()
        x.stroke()
        x.fillStyle = x.strokeStyle = rojo ? '#ffffff' : osc ? '#f3efe6' : '#2b2826'
        x.lineWidth = 1.6
        x.lineCap = 'round'
        ICONOS[estado]?.(x, W / 2)
        s.userData.tamano = { ancho: W, alto: W }
      } else {
        const { titulo = '', numero = '', linea = '', alerta = false, color = '' } = args
        const una = movil || !linea || tipo === 'agente' || tipo === 'tarea'
        const badge = numero !== '' && numero !== 0 && numero !== '—' ? String(numero) : ''
        const nueva = [titulo, badge, una ? '' : linea, alerta, color, osc, R].join('|')
        if (nueva === firma) return
        firma = nueva
        const chico = tipo === 'agente' || tipo === 'tarea'
        const fT = `${tipo === 'tarea' ? 500 : 700} ${chico ? 11 : movil ? 12 : 13}px ${FUENTE}`
        const fL = `500 11px ${FUENTE}`
        const fB = `700 11px ${FUENTE}`
        x.font = fT
        const wT = x.measureText(titulo).width
        x.font = fB
        const wB = badge ? Math.max(18, x.measureText(badge).width + 10) : 0
        x.font = fL
        const wL = una ? 0 : x.measureText(linea).width
        const pad = chico || movil ? 9 : 12
        const colorPunto = tipo === 'agente' ? (alerta ? '#c0392b' : color) : color
        const punto = colorPunto ? 12 : 0
        const W = Math.ceil(pad * 2 + punto + Math.max(wT + (wB ? wB + 6 : 0), wL))
        const H = chico ? 22 : una ? (movil ? 25 : 28) : 42
        canvas.width = Math.ceil(W * R)
        canvas.height = Math.ceil(H * R)
        x.setTransform(R, 0, 0, R, 0, 0)
        x.clearRect(0, 0, W, H)
        x.fillStyle = osc ? 'rgba(38,36,33,0.94)' : 'rgba(255,253,249,0.95)'
        x.strokeStyle = alerta && tipo === 'estacion' ? 'rgba(192,57,43,0.55)' : osc ? 'rgba(255,255,255,0.14)' : 'rgba(40,32,24,0.14)'
        x.lineWidth = 1
        x.beginPath()
        x.roundRect(0.5, 0.5, W - 1, H - 1, una ? (H - 1) / 2 : 11)
        x.fill()
        x.stroke()
        x.textBaseline = 'middle'
        x.textAlign = 'left'
        const y1 = una ? H / 2 + 0.5 : 15
        if (punto) {
          x.fillStyle = colorPunto
          x.beginPath()
          x.arc(pad + 4, y1, tipo === 'agente' ? 3.2 : 4, 0, Math.PI * 2)
          x.fill()
        }
        x.fillStyle = tipo === 'tarea' ? (osc ? '#d9d2c6' : '#4a4540') : osc ? '#f3efe6' : '#242321'
        x.font = fT
        x.fillText(titulo, pad + punto, y1)
        if (badge) {
          const bx = pad + punto + wT + 6
          x.fillStyle = alerta ? '#c0392b' : osc ? 'rgba(255,255,255,0.13)' : 'rgba(40,32,24,0.08)'
          x.beginPath()
          x.roundRect(bx, y1 - 9, wB, 18, 9)
          x.fill()
          x.fillStyle = alerta ? '#ffffff' : osc ? '#f3efe6' : '#242321'
          x.font = fB
          x.textAlign = 'center'
          x.fillText(badge, bx + wB / 2, y1 + 0.5)
          x.textAlign = 'left'
        }
        if (!una) {
          x.fillStyle = alerta ? '#c0392b' : osc ? '#b9b2a6' : '#6b655e'
          x.font = fL
          x.fillText(linea, pad, 30)
        }
        s.userData.tamano = { ancho: W, alto: H }
      }
      const vieja = s.material.map
      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.generateMipmaps = false
      tex.minFilter = THREE.LinearFilter
      s.material.map = tex
      s.material.needsUpdate = true
      vieja?.dispose()
      escalar(s)
    }
    todos.add(s)
    return s
  }
  function quitar(s) {
    todos.delete(s)
    s.material.map?.dispose()
    s.material.dispose()
    s.removeFromParent()
  }

  // ---------- que no se pisen ----------
  const pc = new THREE.Vector3()
  function acomodar() {
    const lienzo = getLienzo()
    const W = lienzo.clientWidth
    const H = lienzo.clientHeight
    const lista = [...todos].filter((s) => s.userData.quiere !== false && (!s.parent || visibleDeVerdad(s.parent)))
    lista.sort((a, b) => (b.userData.prioridad ?? 0) - (a.userData.prioridad ?? 0))
    const ocupados = []
    const choca = (r) => ocupados.some((o) => r.x < o.x + o.w + 3 && r.x + r.w + 3 > o.x && r.y < o.y + o.h + 3 && r.y + r.h + 3 > o.y)
    // abajo queda la barra de controles: un cartel no va debajo de ella
    const abajo = movil ? 64 : 70
    const adentro = (r) => r.x >= 4 && r.y >= 4 && r.x + r.w <= W - 4 && r.y + r.h <= H - abajo
    for (const s of lista) {
      const base = s.userData.centroBase
      const { ancho: w, alto: h } = s.userData.tamano
      const sirve = (r) => !choca(r) && adentro(r)
      // los estados (pastillas) no se corren: o entran en su lugar o no se ven (el puesto ya lo dice con su pose)
      const lugares = s.userData.tipo === 'estado' ? [[0, 0]] : [[0, 0], [0, -(h + 4)], [w * 0.55 + 4, 0], [-(w * 0.55 + 4), 0], [0, h + 4], [w * 0.55 + 4, -(h + 4)], [-(w * 0.55 + 4), -(h + 4)], [0, -2 * (h + 4)]]
      const probar = (pegarArriba = false) => {
        s.getWorldPosition(pc).project(camara)
        if (pc.z > 1) return null
        const x0 = ((pc.x + 1) / 2) * W - base.x * w
        const y0 = ((1 - pc.y) / 2) * H - (1 - base.y) * h
        if (pegarArriba) {
          // pegado al borde de arriba, pero siempre por encima de la pared: nunca sobre logos ni pantallas
          const techo = ((1 - pc.copy(s.userData.anclas.pared).project(camara).y) / 2) * H
          const r = { i: 0, dx: 0, dy: 6 - y0, x: x0, y: 6, w, h }
          return y0 < 6 && r.y + h <= techo - 2 && sirve(r) ? r : null
        }
        // arriba de la pared, un cartel de sala del fondo no se corre hacia abajo (taparía lo de la pared)
        const sitios = s.userData.anclas && s.position.equals(s.userData.anclas.arriba) ? lugares.filter(([, dy]) => dy <= 0) : lugares
        const rects = sitios.map(([dx, dy], i) => ({ i, dx, dy, x: x0 + dx, y: y0 + dy, w, h }))
        const antes = rects[s.userData.lugarIdx ?? 0]
        return (antes && sirve(antes) ? antes : null) ?? rects.find(sirve) ?? null
      }
      // un cartel con dos anclas (arriba de la pared y, de repuesto, abajo junto a su sala): si arriba no entra en
      // cuadro (de cerca, en Interna), baja
      const anclas = s.userData.anclas
      if (anclas) s.position.copy(anclas.arriba)
      let elegido = probar()
      if (!elegido && anclas) elegido = probar(true)
      if (!elegido && anclas) {
        s.position.copy(anclas.abajo)
        elegido = probar()
      }
      s.userData.tapado = !elegido
      if (!elegido) continue
      s.userData.lugarIdx = elegido.i
      s.center.set(base.x - elegido.dx / w, base.y + elegido.dy / h)
      ocupados.push(elegido)
    }
  }
  return {
    nuevo,
    quitar,
    acomodar,
    redibujar: () => todos.forEach((s) => s.userData.dibujar()),
    escalarTodos: () => todos.forEach(escalar),
    mostrar: () => todos.forEach((s) => (s.visible = s.userData.quiere !== false && !s.userData.tapado)),
    todos,
    destruir: () => [...todos].forEach(quitar),
  }
}
