// La Máquina de trabajo de Leverage (Roadmap → botón "Máquina"). Escena 3D propia, hecha con Three.js (MIT,
// ui/vendor/three). Se carga solo cuando se abre la máquina (import dinámico desde ui/app/02-m-maquina.js).
//
// La escena NO decide nada: dibuja el "modelo" que arma ui/app/02-m-maquina.js con el estado real de la app.
// - Cada agente es una figura en su puesto y su pose dice su estado real: trabajando (teclea, ojos encendidos y
//   pantalla holográfica con renglones que suben), te necesita (levanta la mano, luz roja arriba), en fila, dormido
//   (cabeza baja, ojos apagados) o libre (respira y mira alrededor).
// - Las cintas llevan pulsos de luz solo por donde hay trabajo de verdad (modelo.flujos).
// - Cuando algo cambia de estado (un pedido aprobado), su paquete viaja por la cinta hasta donde corresponde.
// Pausar solo frena el dibujo, nunca el trabajo del equipo.
import * as THREE from 'three'
import { OrbitControls } from '/ui/vendor/three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from '/ui/vendor/three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from '/ui/vendor/three/addons/environments/RoomEnvironment.js'

const C = { grafito: 0x2b2927, grafito2: 0x3b3835, acero: 0x9a948b, hueso: 0xf2eee6, rojo: 0xc0392b, vino: 0x6b1414 }
// Color e intensidad de los ojos según lo que hace el agente.
const OJOS = { trabaja: [0xffe7c4, 2.4], pide: [0xff4a36, 2.6], fila: [0xe6dfd2, 0.9], duerme: [0x6d665d, 0.25], libre: [0xf4eee4, 1.3] }
// 02/12: de fábrica a OFICINA (pedido de Juan: "la fábrica está muy quemada en TikTok"). Las cintas pasaron a ser pasillos
// alfombrados a ras del piso, los engranajes a plantas, la barrera de "Tu OK" a tu escritorio, el plato del Asistente a una
// recepción y la torre del Roadmap a una pizarra. El recorrido del trabajo (paquetes, rutas, estados) no cambió.
const Y_CINTA = 0.08
const FUENTE = (() => {
  try {
    return getComputedStyle(document.body).fontFamily || 'Helvetica, Arial, sans-serif'
  } catch {
    return 'Helvetica, Arial, sans-serif'
  }
})()

export function crearMaquina(lienzoInicial, opciones) {
  let lienzo = lienzoInicial
  const { oscuro = false, movil = false, quieto = false, alElegir = () => {}, alPasar = () => {}, vista = 'lateral', tactil = false, alAviso = () => {}, conScroll = false, carteles: cartelesIniciales = false } = opciones
  // Los carteles de las estaciones están plegados salvo que los pidas ("Nombres"); igual aparece el de la estación que
  // tenés bajo el mouse o elegida (pedido del dueño, 01/12).
  let verCarteles = Boolean(cartelesIniciales)
  // la vista con la que abre (por defecto "De costado", pedido del dueño 01/12) y a la que vuelve al rearmarse o girar la pantalla
  const vistaBase = vista
  let temaOscuro = oscuro

  // ---------- nitidez ----------
  // El lienzo se dibuja con tantos píxeles como ocupa de verdad en la pantalla: la densidad del monitor y además el
  // zoom propio de la app (Configuración → tamaño agranda la página con CSS zoom). Antes faltaba el zoom y se veía
  // pixelado. Con antialias siempre.
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const proporcion = () => {
    const c = renderer.domElement
    const r = c.isConnected && c.clientWidth ? c.getBoundingClientRect().width / c.clientWidth : 1
    const zoom = (parseFloat(document.documentElement.style.zoom) || 100) / 100
    return Math.min(movil ? 2 : 2.5, (window.devicePixelRatio || 1) * Math.max(1, r, zoom))
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.enabled = !movil
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.className = 'maq-canvas'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  lienzo.appendChild(renderer.domElement)
  renderer.setPixelRatio(proporcion())
  const anisotropia = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const escena = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04)
  escena.environment = entorno.texture
  const camara = new THREE.PerspectiveCamera(34, 1, 0.1, 240)
  const controles = new OrbitControls(camara, renderer.domElement)
  Object.assign(controles, { enableDamping: !quieto, dampingFactor: 0.08, minDistance: 3, maxDistance: 70, maxPolarAngle: Math.PI * 0.47, screenSpacePanning: true })
  // Si la máquina está en una página que se desplaza (conScroll), la rueda sola mueve la página y la cámara se acerca con
  // Ctrl + rueda (o pellizcando el trackpad), y en el celular (tactil) el dedo desplaza la página hasta tocar "Mover".
  // Desde el 01/12 el Tablero no se desplaza: la rueda y el dedo mueven la cámara directo.
  controles.enableZoom = !conScroll
  const alRueda = (ev) => {
    if (!conScroll) return
    controles.enableZoom = ev.ctrlKey || ev.metaKey || (tactil && controles.enabled)
    if (!controles.enableZoom) alAviso('Para acercar o alejar: Ctrl + rueda')
  }
  renderer.domElement.addEventListener('wheel', alRueda, { capture: true, passive: true })
  if (tactil) {
    controles.enabled = false
    renderer.domElement.style.touchAction = 'pan-y'
  }

  // ---------- luz ----------
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0x2c2724, 0.6)
  const sol = new THREE.DirectionalLight(0xfff3e4, 1.9)
  sol.position.set(9, 20, 12)
  sol.castShadow = !movil
  sol.shadow.mapSize.set(2048, 2048)
  Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 })
  sol.shadow.bias = -0.0005
  sol.shadow.normalBias = 0.02
  sol.shadow.radius = 4
  const contra = new THREE.DirectionalLight(0xdfe8ff, 0.6)
  contra.position.set(-12, 9, -14)
  escena.add(hemi, sol, contra)

  // ---------- piso ----------
  // Una lámina que se funde con el fondo (sin luz, así el borde no se nota) y encima una capa que solo recibe sombras.
  const pisoCanvas = document.createElement('canvas')
  pisoCanvas.width = pisoCanvas.height = 2048
  const pisoTex = new THREE.CanvasTexture(pisoCanvas)
  pisoTex.colorSpace = THREE.SRGBColorSpace
  pisoTex.anisotropy = anisotropia
  const texturas = [pisoTex]
  const piso = new THREE.Mesh(new THREE.CircleGeometry(45, 96), new THREE.MeshBasicMaterial({ map: pisoTex, toneMapped: false }))
  piso.rotation.x = -Math.PI / 2
  const sombraPiso = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.ShadowMaterial({ opacity: 0.16 }))
  sombraPiso.rotation.x = -Math.PI / 2
  sombraPiso.position.y = 0.004
  sombraPiso.receiveShadow = true
  escena.add(piso, sombraPiso)
  function pintarPiso(osc) {
    const x = pisoCanvas.getContext('2d')
    const W = pisoCanvas.width
    // Oficina: piso cálido de placas grandes (antes una grilla fina de taller)
    const fondo = osc ? '#1d1b19' : '#e6ded1'
    const g = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2)
    g.addColorStop(0, osc ? '#2e2b27' : '#f4eee4')
    g.addColorStop(0.42, fondo)
    g.addColorStop(1, fondo)
    x.fillStyle = g
    x.fillRect(0, 0, W, W)
    // placas de 2 unidades, juntas muy suaves, que se apagan lejos del centro
    const paso = W / 45
    const c = osc ? '255,255,255' : '60,44,28'
    for (let i = 0; i <= 45; i++) {
      const p = i * paso
      const lineas = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * 0.36)
      lineas.addColorStop(0, `rgba(${c},0.07)`)
      lineas.addColorStop(1, `rgba(${c},0)`)
      x.strokeStyle = lineas
      x.lineWidth = 1.3
      x.beginPath()
      x.moveTo(p, 0)
      x.lineTo(p, W)
      x.moveTo(0, p)
      x.lineTo(W, p)
      x.stroke()
    }
    pisoTex.needsUpdate = true
  }

  // ---------- materiales y formas compartidas ----------
  const mat = {
    base: new THREE.MeshStandardMaterial({ color: C.grafito, roughness: 0.42, metalness: 0.35 }),
    base2: new THREE.MeshStandardMaterial({ color: C.grafito2, roughness: 0.35, metalness: 0.45 }),
    acero: new THREE.MeshStandardMaterial({ color: C.acero, roughness: 0.24, metalness: 0.9 }),
    hueso: new THREE.MeshPhysicalMaterial({ color: C.hueso, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 }),
    cara: new THREE.MeshPhysicalMaterial({ color: 0x141312, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    oscuro: new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.4, metalness: 0.4 }),
    rojo: new THREE.MeshStandardMaterial({ color: C.rojo, roughness: 0.35, metalness: 0.1, emissive: C.rojo, emissiveIntensity: 0.3 }),
    vidrio: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.14, depthWrite: false, clearcoat: 1 }),
    luz: new THREE.MeshStandardMaterial({ color: 0xfff1dc, emissive: 0xfff1dc, emissiveIntensity: 1.5 }),
    juan: new THREE.MeshStandardMaterial({ color: C.vino, emissive: 0x9b1b1b, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.2 }),
    papel: new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.8 }),
  }
  const matPaquete = {
    trabaja: new THREE.MeshStandardMaterial({ color: 0xfff6e8, emissive: 0xffe2b8, emissiveIntensity: 1.2, roughness: 0.3 }),
    fila: new THREE.MeshStandardMaterial({ color: 0x9a948b, roughness: 0.5 }),
    espera: new THREE.MeshStandardMaterial({ color: C.rojo, emissive: C.rojo, emissiveIntensity: 0.6, roughness: 0.35 }),
    listo: mat.papel,
    rechazado: new THREE.MeshStandardMaterial({ color: 0x5a5651, roughness: 0.6 }),
    revision: new THREE.MeshStandardMaterial({ color: 0xd8cfbf, emissive: 0x6b5a3a, emissiveIntensity: 0.3, roughness: 0.4 }),
  }
  const geo = {
    paquete: new RoundedBoxGeometry(0.3, 0.2, 0.3, 3, 0.05),
    tarea: new RoundedBoxGeometry(0.16, 0.11, 0.16, 2, 0.03),
    hoja: new RoundedBoxGeometry(0.46, 0.025, 0.6, 2, 0.01),
    cuerpo: new THREE.CapsuleGeometry(0.15, 0.24, 8, 24),
    pecho: new THREE.CircleGeometry(0.034, 24),
    cuello: new THREE.CylinderGeometry(0.05, 0.06, 0.08, 16),
    cabeza: new THREE.SphereGeometry(0.17, 40, 28),
    cara: new THREE.SphereGeometry(0.174, 40, 20, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.27, Math.PI * 0.4),
    ojo: new THREE.CapsuleGeometry(0.019, 0.032, 4, 12),
    oreja: new THREE.CylinderGeometry(0.048, 0.048, 0.04, 20),
    brazo: new THREE.CapsuleGeometry(0.042, 0.19, 6, 14),
    mano: new THREE.SphereGeometry(0.05, 16, 12),
    halo: new THREE.TorusGeometry(0.11, 0.012, 8, 40),
    baliza: new THREE.SphereGeometry(0.06, 16, 12),
    aroPie: new THREE.TorusGeometry(0.21, 0.012, 8, 48),
    escritorio: new RoundedBoxGeometry(0.62, 0.05, 0.34, 2, 0.02),
    pataEsc: new THREE.CylinderGeometry(0.025, 0.04, 0.5, 12),
    holo: new THREE.PlaneGeometry(0.46, 0.28),
    particula: new THREE.SphereGeometry(0.05, 12, 8),
    elegido: new THREE.TorusGeometry(0.34, 0.018, 8, 48),
    // pulido (01/12): las formas de los detalles
    pulso: new THREE.CapsuleGeometry(0.032, 0.11, 4, 8),
    sobre: new RoundedBoxGeometry(0.32, 0.24, 0.05, 2, 0.02),
    orbe: new THREE.IcosahedronGeometry(0.12, 2),
    pata: new THREE.CylinderGeometry(0.028, 0.028, Y_CINTA, 8),
    pie: new THREE.CylinderGeometry(0.085, 0.1, 0.04, 16),
    tira: new THREE.BoxGeometry(0.58, 0.035, 0.012),
    teclado: new RoundedBoxGeometry(0.26, 0.016, 0.09, 1, 0.006),
    casillero: new RoundedBoxGeometry(0.36, 0.01, 0.36, 1, 0.04),
    sombra: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    bandera: new THREE.PlaneGeometry(0.34, 0.22),
  }
  // Sombras de contacto: una mancha suave bajo cada figura (y bajo cada estación en el celular, que no tiene sombras).
  const texSombra = (() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(0,0,0,0.42)')
    g.addColorStop(0.5, 'rgba(0,0,0,0.16)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
    const t = new THREE.CanvasTexture(c)
    texturas.push(t)
    return t
  })()
  const matSombra = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, toneMapped: false })
  // la zona pintada en el piso bajo cada estación (las áreas, en su color)
  const matZona = new THREE.MeshBasicMaterial({ color: 0x8a857d, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false })
  // el aro al pasar el mouse (el rojo queda para lo elegido)
  const matAroEncima = new THREE.MeshBasicMaterial({ color: 0x8a857d, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })
  function rectRedondeado(w, d, r) {
    const s = new THREE.Shape()
    const x = -w / 2
    const y = -d / 2
    s.moveTo(x + r, y)
    s.lineTo(x + w - r, y)
    s.quadraticCurveTo(x + w, y, x + w, y + r)
    s.lineTo(x + w, y + d - r)
    s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
    s.lineTo(x + r, y + d)
    s.quadraticCurveTo(x, y + d, x, y + d - r)
    s.lineTo(x, y + r)
    s.quadraticCurveTo(x, y, x + r, y)
    const g = new THREE.ShapeGeometry(s, 8)
    g.rotateX(-Math.PI / 2)
    return g
  }
  // Pantallas con un número grande (Tu OK, Entregas): se redibujan solo cuando cambia lo que muestran.
  function pantallaNumero(ancho, alto) {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = Math.round((384 * alto) / ancho)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anisotropia
    texturas.push(tex)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    let firma = ''
    m.userData.dibujar = (n, texto, alerta) => {
      const f = `${n}|${texto}|${alerta}`
      if (f === firma) return
      firma = f
      const x = c.getContext('2d')
      const W = c.width
      const H = c.height
      const g = x.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, alerta ? '#3a1410' : '#2a2826')
      g.addColorStop(1, alerta ? '#220a08' : '#171615')
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillStyle = alerta ? '#ff6b55' : '#f3efe6'
      x.font = `700 ${Math.round(H * 0.5)}px ${FUENTE}`
      x.fillText(String(n), W / 2, H * 0.42)
      x.fillStyle = alerta ? 'rgba(255, 200, 190, 0.85)' : 'rgba(243, 239, 230, 0.62)'
      x.font = `600 ${Math.round(H * 0.15)}px ${FUENTE}`
      x.fillText(texto, W / 2, H * 0.8)
      tex.needsUpdate = true
    }
    return m
  }
  const engranajeGeo = new Map()
  const carcasas = [] // lo que se oculta en la vista interna
  const clicables = []

  function engranaje(radio, dientes, alto) {
    const clave = `${radio}-${dientes}-${alto}`
    if (!engranajeGeo.has(clave)) {
      const forma = new THREE.Shape()
      const r2 = radio * 0.8
      for (let i = 0; i < dientes * 4; i++) {
        const a = (i / (dientes * 4)) * Math.PI * 2
        const r = i % 4 < 2 ? radio : r2
        if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      const hueco = new THREE.Path()
      hueco.absarc(0, 0, radio * 0.3, 0, Math.PI * 2, true)
      forma.holes.push(hueco)
      const g = new THREE.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 })
      g.translate(0, 0, -alto / 2)
      engranajeGeo.set(clave, g)
    }
    const m = new THREE.Mesh(engranajeGeo.get(clave), mat.acero)
    m.castShadow = !movil
    return m
  }
  // Oficina: una planta en maceta (reemplaza a los engranajes). La base queda en y = 0 del grupo.
  const matMaceta = new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.55 })
  const matHoja = new THREE.MeshStandardMaterial({ color: 0x5f8a5a, roughness: 0.7 })
  const matHoja2 = new THREE.MeshStandardMaterial({ color: 0x7aa86e, roughness: 0.7 })
  function planta(e = 1) {
    const p = new THREE.Group()
    const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * e, 0.09 * e, 0.2 * e, 24), matMaceta)
    maceta.position.y = 0.1 * e
    p.add(maceta)
    const hojas = [[0, 0.34, 0, 0.16], [0.08, 0.28, 0.05, 0.12], [-0.08, 0.3, -0.04, 0.12], [0.02, 0.44, -0.03, 0.11]]
    hojas.forEach(([x, y, z, r], i) => {
      const h = new THREE.Mesh(new THREE.IcosahedronGeometry(r * e, 1), i % 2 ? matHoja2 : matHoja)
      h.position.set(x * e, y * e, z * e)
      p.add(h)
    })
    p.traverse((o) => { if (o.isMesh) { o.castShadow = !movil; o.receiveShadow = true } })
    return p
  }
  const malla = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = !movil
    o.receiveShadow = true
    return o
  }
  const plataforma = (w, d, h = 0.3, m = mat.base) => malla(new RoundedBoxGeometry(w, h, d, 4, 0.08), m, 0, h / 2, 0)

  // ---------- rótulos ----------
  // Carteles de tamaño fijo en pantalla (no se achican con la distancia), dibujados a la densidad real de la pantalla:
  // texto nítido siempre. El de cada estación dice qué es, cuánto hay y qué pasa; el de cada agente, su nombre.
  const carteles = new Set()
  function cartel(tipo = 'estacion') {
    const canvas = document.createElement('canvas')
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false, toneMapped: false }))
    s.center.set(0.5, 0)
    s.userData.centroBase = new THREE.Vector2(0.5, 0) // dónde va normalmente (acomodarCarteles lo puede correr)
    s.renderOrder = tipo === 'agente' ? 11 : 10
    s.userData.tamano = { ancho: 1, alto: 1 }
    s.userData.esc = 1
    let firma = ''
    let args = null
    s.userData.dibujar = (datos) => {
      args = datos ?? args
      if (!args) return
      const { titulo = '', numero = '', linea = '', alerta = false, color = '' } = args
      const R = Math.max(1, renderer.getPixelRatio())
      const una = movil || !linea || tipo === 'agente'
      const badge = numero !== '' && numero !== 0 && numero !== '—' ? String(numero) : ''
      const nueva = [titulo, badge, una ? '' : linea, alerta, color, temaOscuro, R].join('|')
      if (nueva === firma) return
      firma = nueva
      const x = canvas.getContext('2d')
      // en el celular los carteles son un poco más chicos: la escena entra en poco lugar y si no se pisan
      const fT = `700 ${tipo === 'agente' ? 11 : movil ? 12 : 13}px ${FUENTE}`
      const fL = `500 11px ${FUENTE}`
      const fB = `700 11px ${FUENTE}`
      x.font = fT
      const wT = x.measureText(titulo).width
      x.font = fB
      const wB = badge ? Math.max(18, x.measureText(badge).width + 10) : 0
      x.font = fL
      const wL = una ? 0 : x.measureText(linea).width
      const pad = tipo === 'agente' || movil ? 9 : 12
      // el punto: rojo si el agente te necesita; el color del área en los carteles de las áreas y del Asistente
      const colorPunto = tipo === 'agente' ? (alerta ? '#c0392b' : '') : color
      const punto = colorPunto ? 12 : 0
      const W = Math.ceil(pad * 2 + punto + Math.max(wT + (wB ? wB + 6 : 0), wL))
      const H = tipo === 'agente' ? 22 : una ? (movil ? 25 : 28) : 42
      canvas.width = Math.ceil(W * R)
      canvas.height = Math.ceil(H * R)
      x.setTransform(R, 0, 0, R, 0, 0)
      x.clearRect(0, 0, W, H)
      x.fillStyle = temaOscuro ? 'rgba(38,36,33,0.94)' : 'rgba(255,253,249,0.95)'
      x.strokeStyle = temaOscuro ? 'rgba(255,255,255,0.14)' : 'rgba(40,32,24,0.14)'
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
        x.arc(pad + 4, y1, 4, 0, Math.PI * 2)
        x.fill()
      }
      x.fillStyle = temaOscuro ? '#f3efe6' : '#242321'
      x.font = fT
      x.fillText(titulo, pad + punto, y1)
      if (badge) {
        const bx = pad + punto + wT + 6
        x.fillStyle = alerta ? '#c0392b' : temaOscuro ? 'rgba(255,255,255,0.13)' : 'rgba(40,32,24,0.08)'
        x.beginPath()
        x.roundRect(bx, y1 - 9, wB, 18, 9)
        x.fill()
        x.fillStyle = alerta ? '#ffffff' : temaOscuro ? '#f3efe6' : '#242321'
        x.font = fB
        x.textAlign = 'center'
        x.fillText(badge, bx + wB / 2, y1 + 0.5)
        x.textAlign = 'left'
      }
      if (!una) {
        x.fillStyle = alerta ? '#c0392b' : temaOscuro ? '#b9b2a6' : '#6b655e'
        x.font = fL
        x.fillText(linea, pad, 30)
      }
      const vieja = s.material.map
      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.generateMipmaps = false
      tex.minFilter = THREE.LinearFilter
      s.material.map = tex
      s.material.needsUpdate = true
      vieja?.dispose()
      s.userData.tamano = { ancho: W, alto: H }
      escalarCartel(s)
    }
    carteles.add(s)
    return s
  }
  // Si dos carteles se pisan en pantalla, el de menos prioridad se corre a un lugar libre cerca (abajo, arriba o a un
  // costado de donde iba) y, si no hay ninguno, se oculta. Lo que espera tu OK va primero.
  const pc = new THREE.Vector3()
  function acomodarCarteles() {
    const W = lienzo.clientWidth
    const H = lienzo.clientHeight
    const lista = [...carteles].filter((s) => s.userData.quiere !== false && (!s.parent || visibleDeVerdad(s.parent)))
    lista.sort((a, b) => (b.userData.prioridad ?? 0) - (a.userData.prioridad ?? 0))
    const ocupados = []
    // Los íconos de las estaciones ocupan su lugar (en PC; en el celular, con tan poco lugar, pesa más que se lean los
    // carteles). Se toman en su lugar fijo, sin el vaivén: antes, al subir y bajar, cambiaban qué chocaba y los carteles
    // saltaban de un lado a otro (lo marcó el dueño, 01/12).
    for (const e of movil ? [] : estaciones.values()) {
      const ico = e.piezas.icono
      if (!ico || !visibleDeVerdad(ico)) continue
      ico.getWorldPosition(pc)
      pc.y -= ico.position.y - ico.userData.flota.y
      const arriba = pc.clone().add(new THREE.Vector3(0, ico.scale.y / 2, 0)).project(camara)
      pc.project(camara)
      if (pc.z > 1) continue
      const r = Math.abs(arriba.y - pc.y) * (H / 2)
      ocupados.push({ x: ((pc.x + 1) / 2) * W - r, y: ((1 - pc.y) / 2) * H - r, w: 2 * r, h: 2 * r, de: e.id })
    }
    // en su lugar de siempre, el cartel de una estación no se corre por su propio ícono (sí, si lo tapara al correrse)
    const choca = (r, de, enSuLugar) => ocupados.some((o) => !(enSuLugar && o.de && o.de === de) && r.x < o.x + o.w + 3 && r.x + r.w + 3 > o.x && r.y < o.y + o.h + 3 && r.y + r.h + 3 > o.y)
    // abajo queda la barra de controles: un cartel corrido no va debajo de ella
    const adentro = (r) => r.x >= 4 && r.y >= 4 && r.x + r.w <= W - 4 && r.y + r.h <= H - 70
    for (const s of lista) {
      const base = s.userData.centroBase
      s.getWorldPosition(pc).project(camara)
      const { ancho: w, alto: h } = s.userData.tamano
      const x0 = ((pc.x + 1) / 2) * W - base.x * w
      const y0 = ((1 - pc.y) / 2) * H - (1 - base.y) * h
      // Dónde puede ir. Los de las áreas se corren poco y primero hacia afuera, para no quedar al lado de otra área
      // (antes uno bajaba un renglón entero, empujaba al siguiente y quedaban todos corridos de su plataforma).
      const m = h * 0.55
      const afuera = s.userData.centroBase.y > 0.5 ? 1 : -1 // en vertical: los de abajo se corren más abajo, los de arriba más arriba
      const lugares =
        s.userData.corrimiento === 'lado'
          ? [[0, 0], [-w * 0.3, 0], [0, -m], [0, m], [-w * 0.3, -m], [-w * 0.3, m], [0, -(h + 4)], [0, h + 4], [-w * 0.6, 0], [w * 0.3, -m], [w * 0.3, -(h + 4)]]
          : s.userData.corrimiento === 'fila'
            ? [[0, 0], [w * 0.35, 0], [-w * 0.35, 0], [0, afuera * m], [w * 0.6, 0], [-w * 0.6, 0], [w * 0.35, afuera * m], [-w * 0.35, afuera * m], [0, afuera * (h + 4)], [0, -afuera * m], [w * 0.6, afuera * m], [-w * 0.6, afuera * m], [w * 0.35, -afuera * (h + 4)], [-w * 0.35, -afuera * (h + 4)], [-w * 0.6, -afuera * (h + 4)], [w * 0.6, -afuera * (h + 4)]]
            : [[0, 0], [0, h + 6], [0, -(h + 6)], [w * 0.55 + 6, 0], [-(w * 0.55 + 6), 0], [w * 0.55 + 6, h + 6], [-(w * 0.55 + 6), h + 6], [0, 2 * (h + 6)]]
      const rects = lugares.map(([dx, dy], i) => ({ i, dx, dy, x: x0 + dx, y: y0 + dy, w, h }))
      const de = s.userData.estacion
      const sirve = (r) => !choca(r, de, r.i === 0) && adentro(r)
      // Se queda donde estaba mientras le sirva: solo se mueve si ahí ahora choca (así no salta de un lado a otro).
      const antes = rects[s.userData.lugarIdx ?? 0]
      const elegido = pc.z > 1 ? null : (antes && sirve(antes) ? antes : null) ?? rects.find(sirve) ?? (choca(rects[0], de, true) ? null : rects[0])
      s.userData.tapado = !elegido
      if (!elegido) continue
      s.userData.lugarIdx = elegido.i
      s.center.set(base.x - elegido.dx / w, base.y + elegido.dy / h)
      ocupados.push(elegido)
    }
  }
  function escalarCartel(s) {
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))) / Math.max(1, lienzo.clientHeight)
    s.scale.set((s.userData.tamano.ancho * k) / s.userData.esc, (s.userData.tamano.alto * k) / s.userData.esc, 1)
  }

  // La pantalla holográfica de quien trabaja: renglones que suben (una textura compartida).
  const holoTex = (() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 512
    const x = c.getContext('2d')
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(255,236,206,${0.4 + ((i * 37) % 10) / 20})`
      x.fillRect(18 + (i % 3) * 12, 14 + i * 19, 60 + ((i * 53) % 150), 7)
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(1, 0.55)
    t.colorSpace = THREE.SRGBColorSpace
    texturas.push(t)
    return t
  })()
  const matHolo = new THREE.MeshBasicMaterial({ map: holoTex, color: 0xffe2bd, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  const matHoloMarco = new THREE.MeshBasicMaterial({ color: 0xffeedb, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  // Materiales por color de área (uno por color, compartidos).
  const porColor = new Map()
  function matColor(clave, hex, crear) {
    const k = `${clave}:${hex}`
    if (!porColor.has(k)) porColor.set(k, crear(new THREE.Color(hex)))
    return porColor.get(k)
  }
  const blanco = new THREE.Color(0xffffff)
  // El ícono de cada estación (pedido del dueño, 01/12): un azulejo como los de la app (degradé claro arriba y oscuro
  // abajo, filo de luz, sombra) con el trazo en blanco. Se dibuja una vez por ícono y color, a 256 px (nítido de cerca).
  const azulejos = new Map()
  function texturaIcono(icono) {
    const clave = `${icono.nombre}|${icono.color}`
    if (azulejos.has(clave)) return azulejos.get(clave)
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anisotropia
    texturas.push(tex)
    azulejos.set(clave, tex)
    const x = c.getContext('2d')
    const base = new THREE.Color(icono.color)
    const g = x.createLinearGradient(70, 20, 186, 236)
    g.addColorStop(0, base.clone().lerp(blanco, 0.3).getStyle())
    g.addColorStop(0.46, base.getStyle())
    g.addColorStop(1, base.clone().lerp(new THREE.Color(0x000000), 0.35).getStyle())
    x.save()
    x.shadowColor = 'rgba(20, 12, 8, 0.38)'
    x.shadowBlur = 22
    x.shadowOffsetY = 10
    x.fillStyle = g
    x.beginPath()
    x.roundRect(28, 22, 200, 200, 56)
    x.fill()
    x.restore()
    // el filo de luz de arriba y la sombra de abajo, como el "volumen" de los íconos de la app
    x.save()
    x.beginPath()
    x.roundRect(28, 22, 200, 200, 56)
    x.clip()
    x.strokeStyle = 'rgba(255, 255, 255, 0.5)'
    x.lineWidth = 5
    x.beginPath()
    x.roundRect(30, 24, 196, 196, 54)
    x.stroke()
    x.fillStyle = 'rgba(0, 0, 0, 0.16)'
    x.fillRect(28, 210, 200, 12)
    x.restore()
    tex.needsUpdate = true
    const img = new Image()
    img.onload = () => {
      x.drawImage(img, 66, 60, 124, 124)
      tex.needsUpdate = true
    }
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="124" height="124" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icono.svg}</svg>`)}`
    return tex
  }
  // La placa de color de un área: el color del Tablero, apenas apagado hacia el grafito y mate (que no parezca plástico).
  // (con su color como brillo, que se enciende suave mientras el área trabaja)
  const placaDe = (c) => new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(C.grafito), 0.14), roughness: 0.58, metalness: 0.05, emissive: c, emissiveIntensity: 0 })
  function holograma(hex) {
    const h = new THREE.Group()
    const marco = new THREE.Mesh(geo.holo, hex ? matColor('marco', hex, (c) => new THREE.MeshBasicMaterial({ color: c.clone().lerp(blanco, 0.4), transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })) : matHoloMarco)
    marco.scale.setScalar(1.07)
    h.add(marco, new THREE.Mesh(geo.holo, hex ? matColor('holo', hex, (c) => new THREE.MeshBasicMaterial({ map: holoTex, color: c.clone().lerp(blanco, 0.35), transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })) : matHolo))
    return h
  }

  // ---------- figuras: los agentes ----------
  // Un robot de estudio: cuerpo de cerámica clara, cara de vidrio negro con dos ojos de luz, halo cuando piensa.
  const figuras = new Map()
  function crearFigura(ag, escala = 1, hex = '') {
    const g = new THREE.Group()
    const cuerpoG = new THREE.Group()
    g.add(cuerpoG)
    const aro = malla(geo.aroPie, mat.luz, 0, 0.015, 0)
    aro.rotation.x = Math.PI / 2
    aro.castShadow = false
    const ojosMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: OJOS.libre[0], emissiveIntensity: OJOS.libre[1], toneMapped: false })
    const cuerpo = malla(geo.cuerpo, mat.hueso, 0, 0.35, 0)
    // la luz del pecho lleva el color de su área (los ojos dicen el estado)
    const pecho = malla(geo.pecho, hex ? matColor('pecho', hex, (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })) : ojosMat, 0, 0.44, 0.152)
    pecho.castShadow = false
    const cuello = malla(geo.cuello, mat.oscuro, 0, 0.61, 0)
    const cabezaG = new THREE.Group()
    cabezaG.position.y = 0.78
    const cabeza = malla(geo.cabeza, mat.hueso)
    const cara = malla(geo.cara, mat.cara)
    cara.castShadow = false
    const ojos = [-1, 1].map((l) => {
      const o = malla(geo.ojo, ojosMat, l * 0.056, 0.012, 0.166)
      o.rotation.z = Math.PI / 2
      o.rotation.y = l * 0.34
      o.castShadow = false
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
    const halo = malla(geo.halo, mat.luz, 0, 1.01, 0)
    halo.rotation.x = Math.PI / 2
    halo.castShadow = false
    const balizaMat = new THREE.MeshStandardMaterial({ color: C.rojo, emissive: 0xff3b2a, emissiveIntensity: 0, toneMapped: false })
    const baliza = malla(geo.baliza, balizaMat, 0, 1.12, 0)
    baliza.castShadow = false
    baliza.visible = false
    cuerpoG.add(cuerpo, pecho, cuello, cabezaG, brazoI, brazoD, halo, baliza)
    g.add(aro)
    g.scale.setScalar(escala)
    const nombre = cartel('agente')
    nombre.position.set(0, 1.22, 0)
    nombre.userData.esc = escala
    nombre.userData.dibujar({ titulo: ag.nombre })
    g.add(nombre)
    // su sombra de contacto (asienta la figura en la mesa, también en el celular)
    const sombra = new THREE.Mesh(geo.sombra, matSombra)
    sombra.scale.setScalar(0.62)
    sombra.position.y = 0.006
    sombra.renderOrder = -1
    g.add(sombra)
    const elegidoAro = malla(geo.elegido, mat.rojo, 0, 0.02, 0)
    elegidoAro.rotation.x = Math.PI / 2
    elegidoAro.visible = false
    elegidoAro.castShadow = false
    g.add(elegidoAro)
    const fig = { id: ag.id, g, cuerpoG, cabezaG, ojos, brazoI, brazoD, halo, baliza, ojosMat, balizaMat, nombre, elegidoAro, estado: ag.estado, pide: Boolean(ag.pide), fase: (ag.id.length * 1.7 + ag.id.charCodeAt(0)) % 6.28, holo: null, escritorio: null }
    g.traverse((o) => {
      if (o.isMesh || o.isSprite) {
        o.userData.elegible = { tipo: 'agente', id: ag.id }
        clicables.push(o)
      }
    })
    figuras.set(ag.id, fig)
    return fig
  }
  // k: cuánto se acerca a la pose objetivo en este cuadro (1 = de golpe, para "reducir movimiento").
  function animarFigura(f, dt, t, k) {
    const e = f.estado
    const fl = (a, b) => a + (b - a) * k
    f.cuerpoG.position.y = fl(f.cuerpoG.position.y, e === 'duerme' ? -0.03 : 0.035 + Math.sin(t * 1.7 + f.fase) * 0.022)
    const tecleo = Math.sin(t * 13 + f.fase) * 0.16
    const objI = e === 'trabaja' ? -1.1 + tecleo : e === 'pide' ? -0.2 : e === 'duerme' ? 0.06 : -0.1 + Math.sin(t * 1.1 + f.fase) * 0.05
    const objD = e === 'trabaja' ? -1.1 - tecleo : e === 'pide' ? -2.8 + Math.sin(t * 5 + f.fase) * 0.16 : e === 'duerme' ? 0.06 : -0.1 - Math.sin(t * 1.1 + f.fase) * 0.05
    f.brazoI.rotation.x = fl(f.brazoI.rotation.x, objI)
    f.brazoD.rotation.x = fl(f.brazoD.rotation.x, objD)
    f.brazoD.rotation.z = fl(f.brazoD.rotation.z, e === 'pide' ? -0.22 : 0)
    f.cabezaG.rotation.x = fl(f.cabezaG.rotation.x, e === 'trabaja' ? 0.26 + Math.sin(t * 2.2 + f.fase) * 0.04 : e === 'duerme' ? 0.5 : e === 'pide' ? -0.12 : 0)
    f.cabezaG.rotation.y = fl(f.cabezaG.rotation.y, e === 'fila' || e === 'libre' ? Math.sin(t * 0.6 + f.fase) * 0.5 : e === 'trabaja' ? Math.sin(t * 0.9 + f.fase) * 0.12 : 0)
    const [color, intensidad] = OJOS[e] ?? OJOS.libre
    f.ojosMat.emissive.setHex(color)
    // parpadeo: los ojos se cierran un instante cada tanto (menos el que duerme, que los tiene entornados)
    const parpadeo = e === 'duerme' ? 0.35 : !quieto && (t + f.fase * 3) % 4.3 < 0.12 ? 0.15 : 1
    for (const o of f.ojos) o.scale.y = fl(o.scale.y, parpadeo)
    f.ojosMat.emissiveIntensity = fl(f.ojosMat.emissiveIntensity, intensidad * (e === 'trabaja' ? 0.85 + 0.15 * Math.sin(t * 9 + f.fase) : 1))
    f.halo.visible = e === 'trabaja'
    f.halo.rotation.z += dt * 3
    f.halo.scale.setScalar(1 + 0.08 * Math.sin(t * 4 + f.fase))
    f.baliza.visible = f.pide
    f.balizaMat.emissiveIntensity = f.pide ? 1.6 + Math.sin(t * 5 + f.fase) * 1.1 : 0
    if (f.holo) {
      const sube = e === 'trabaja' ? 1 : 0.001
      f.holo.scale.y = fl(f.holo.scale.y, sube)
      f.holo.visible = f.holo.scale.y > 0.02
    }
  }

  // ---------- estaciones ----------
  const grupo = new THREE.Group()
  escena.add(grupo)
  const estaciones = new Map()
  function marcarClicable(obj, datos) {
    obj.traverse((o) => {
      if ((o.isMesh || o.isSprite) && !o.userData.elegible) {
        o.userData.elegible = datos
        clicables.push(o)
      }
    })
  }

  // medio: media medida de la base (para que las cintas lleguen al borde, no al centro)
  function crearEstacion(e, posicion) {
    const g = new THREE.Group()
    g.position.copy(posicion)
    g.userData.base = posicion.clone()
    const piezas = { activa: 0, objetivo: 0, gira: [] }
    let alturaCartel = 2.2
    let medio = 1.25
    let animar = () => {}
    if (e.tipo === 'juan') {
      // Inteligencia: un núcleo con anillos en una campana de vidrio; arriba, el logo de Juan flotando. Cuando Juan
      // piensa, los anillos se aceleran y los datos orbitan el núcleo.
      g.add(plataforma(2.5, 2.5))
      const pie = malla(new THREE.CylinderGeometry(0.85, 0.98, 0.28, 48), mat.base2, 0, 0.44, 0)
      const nucleo = malla(new THREE.IcosahedronGeometry(0.36, 2), mat.juan, 0, 1.32, 0)
      const anillos = [0, 1, 2].map((i) => {
        const a = malla(new THREE.TorusGeometry(0.58 + i * 0.13, 0.025, 12, 96), i === 1 ? mat.rojo : mat.acero, 0, 1.32, 0)
        a.rotation.x = Math.PI / 2 + i * 0.6
        a.rotation.y = i * 0.4
        return a
      })
      const campana = malla(new THREE.CylinderGeometry(0.92, 0.92, 1.7, 64, 1, true), mat.vidrio, 0, 1.43, 0)
      campana.castShadow = false
      carcasas.push(campana)
      const tapa = malla(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 48), mat.base2, 0, 2.33, 0)
      // el logo oficial, rasterizado a 512 px (el SVG cargado directo como textura salía chico y borroso)
      const logoCanvas = document.createElement('canvas')
      logoCanvas.width = logoCanvas.height = 512
      const logoTex = new THREE.CanvasTexture(logoCanvas)
      logoTex.colorSpace = THREE.SRGBColorSpace
      logoTex.anisotropy = anisotropia
      texturas.push(logoTex)
      const img = new Image()
      img.onload = () => {
        logoCanvas.getContext('2d').drawImage(img, 0, 0, 512, 512)
        logoTex.needsUpdate = true
      }
      img.src = '/ui/juan-ia.svg'
      const logo = new THREE.Sprite(new THREE.SpriteMaterial({ map: logoTex, transparent: true, toneMapped: false, depthWrite: false }))
      logo.scale.set(0.9, 0.9, 1)
      logo.position.y = 2.95
      const orbita = new THREE.Group()
      orbita.position.y = 1.32
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const p = malla(geo.particula, mat.luz, Math.cos(a) * 0.52, Math.sin(i * 1.7) * 0.28, Math.sin(a) * 0.52)
        p.castShadow = false
        p.scale.setScalar(0.55)
        orbita.add(p)
      }
      g.add(pie, nucleo, ...anillos, campana, tapa, logo, orbita)
      alturaCartel = 3.55
      animar = (dt, t) => {
        const a = piezas.activa
        anillos.forEach((r, i) => {
          r.rotation.z += dt * (0.15 + a * (1.1 + i * 0.6)) * (i % 2 ? -1 : 1)
          r.rotation.x += dt * a * 0.3 * (i - 1)
        })
        nucleo.rotation.y += dt * (0.2 + a * 1.2)
        mat.juan.emissiveIntensity = 0.3 + a * (0.9 + 0.4 * Math.sin(t * 4))
        orbita.visible = a > 0.05
        orbita.rotation.y += dt * 1.8 * a
        orbita.scale.setScalar(0.6 + a * 0.5)
        logo.position.y = 2.95 + Math.sin(t * 1.4) * 0.05
      }
    } else if (e.tipo === 'coord') {
      // Asistente: su figura sobre un plato giratorio que mira al área a la que le pasó el último trabajo.
      medio = 1.35
      g.add(malla(new THREE.CylinderGeometry(1.25, 1.35, 0.3, 64), mat.base, 0, 0.15, 0))
      const plato = new THREE.Group()
      plato.position.y = 0.3
      const hex = e.color || ''
      const disco = malla(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 64), hex ? matColor('placa', hex, placaDe) : mat.acero, 0, 0.04, 0)
      const filo = malla(new THREE.TorusGeometry(0.95, 0.02, 8, 96), hex ? matColor('filo', hex, (c) => new THREE.MeshBasicMaterial({ color: c.clone().lerp(blanco, 0.3), toneMapped: false })) : mat.luz, 0, 0.08, 0)
      filo.rotation.x = Math.PI / 2
      filo.castShadow = false
      plato.add(disco, filo)
      // la recepción: un mostrador en media luna delante de la Asistente, y una planta al costado
      const mostrador = malla(new THREE.TorusGeometry(0.98, 0.09, 12, 64, Math.PI * 0.9), mat.hueso, 0, 0.62, 0)
      mostrador.rotation.x = -Math.PI / 2
      mostrador.rotation.z = Math.PI * 0.05
      const frente = malla(new THREE.CylinderGeometry(1.02, 1.02, 0.32, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9), mat.base2, 0, 0.45, 0)
      frente.material = mat.base2
      const p1 = planta(1.15)
      p1.position.set(-0.95, 0.3, -0.75)
      g.add(plato, mostrador, frente, p1)
      if (e.agente) {
        const f = crearFigura(e.agente, 1.3, hex)
        f.g.position.y = 0.08
        const holo = holograma(hex)
        holo.position.set(0, 0.92, 0.5)
        holo.rotation.x = -0.3
        holo.scale.setScalar(1.15)
        f.holo = holo
        f.sinNombre = true // el cartel de la estación ya dice "Asistente"
        plato.add(f.g, holo)
      }
      alturaCartel = 2.25
      animar = () => {
        if (piezas.apuntar === undefined) return
        const d = Math.atan2(Math.sin(piezas.apuntar - plato.rotation.y), Math.cos(piezas.apuntar - plato.rotation.y))
        plato.rotation.y += quieto ? d : d * 0.05
      }
    } else if (e.tipo === 'area') {
      // Un área: una plataforma con un puesto por agente (escritorio, pantalla holográfica y su figura).
      const ag = e.agentes ?? []
      const porFila = 3
      const filas = Math.max(1, Math.ceil(ag.length / porFila))
      const ancho = 2.9
      const fondo = 2.1 + (filas - 1) * 0.95
      medio = ancho / 2
      const hex = e.color || ''
      g.add(plataforma(ancho, fondo))
      // la placa de arriba lleva el color del área, como en el Tablero (Marketing violeta, Ventas verde…)
      if (hex) {
        piezas.placaMat = matColor('placa', hex, placaDe)
        g.add(malla(new RoundedBoxGeometry(ancho - 0.14, 0.05, fondo - 0.14, 3, 0.022), piezas.placaMat, 0, 0.3, 0))
      }
      const vidrio = malla(new RoundedBoxGeometry(ancho - 0.2, 1.3, 0.05, 2, 0.02), hex ? matColor('vidrio', hex, (c) => new THREE.MeshPhysicalMaterial({ color: c.clone().lerp(blanco, 0.25), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1 })) : mat.vidrio, 0, 0.95, -fondo / 2 + 0.12)
      vidrio.castShadow = false
      carcasas.push(vidrio)
      // plantas en las esquinas de atrás (donde antes giraban los engranajes, adelante)
      const p1 = planta(0.95)
      p1.position.set(-ancho / 2 + 0.22, 0.3, -fondo / 2 + 0.3)
      const p2 = planta(0.8)
      p2.position.set(ancho / 2 - 0.22, 0.3, -fondo / 2 + 0.3)
      g.add(vidrio, p1, p2)
      ag.forEach((a, i) => {
        const fila = Math.floor(i / porFila)
        const enFila = Math.min(porFila, ag.length - fila * porFila)
        const x = (i % porFila - (enFila - 1) / 2) * 0.9
        const z = -fondo / 2 + 0.62 + fila * 0.95
        const holo = holograma(hex)
        holo.position.set(x, 0.9, z + 0.42)
        holo.rotation.x = -0.3
        g.add(malla(geo.escritorio, mat.hueso, x, 0.62, z + 0.32), malla(geo.pataEsc, mat.acero, x, 0.37, z + 0.32), holo)
        // el puesto: el teclado y, en el canto del escritorio, una franja del color del área
        const teclado = malla(geo.teclado, mat.oscuro, x - 0.06, 0.653, z + 0.25)
        teclado.castShadow = false
        g.add(teclado)
        if (hex) {
          const tira = malla(geo.tira, matColor('tira', hex, (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, roughness: 0.4 })), x, 0.62, z + 0.32 + 0.172)
          tira.castShadow = false
          g.add(tira)
        }
        const f = crearFigura(a, 1, hex)
        f.g.position.set(x, 0.325, z)
        f.holo = holo
        f.escritorio = new THREE.Vector3(x, 0.645, z + 0.32)
        g.add(f.g)
      })
      piezas.fondo = fondo
      // el cartel del área va al costado de la plataforma, no encima de las cabezas ni de otra área; en vertical,
      // uno arriba y otro abajo, para que los de áreas vecinas no se pisen
      piezas.cartelAlLado = { x: ancho / 2 + 0.25, indice: e.indice ?? 0 }
    } else if (e.tipo === 'control') {
      // Tu OK: lo que necesita tu decisión se detiene en fila frente a la barrera, con la baliza roja encendida.
      medio = 1.3
      g.add(plataforma(2.6, 2.6))
      // Tu escritorio (antes una barrera): el monitor dice cuántas cosas esperan tu OK y la lámpara se prende en rojo
      // cuando hay algo. Lo que espera se apila a la izquierda, en los casilleros del piso (tu bandeja de entrada).
      const balizaMat = new THREE.MeshStandardMaterial({ color: C.rojo, emissive: 0xff3b2a, emissiveIntensity: 0, toneMapped: false })
      const tapa = malla(new RoundedBoxGeometry(1.25, 0.07, 0.7, 3, 0.03), mat.hueso, 0.55, 0.78, 0.25)
      const pataEsc = new THREE.CylinderGeometry(0.03, 0.03, 0.46, 12)
      for (const [x, z] of [[0.0, -0.03], [1.1, -0.03], [0.0, 0.53], [1.1, 0.53]]) g.add(malla(pataEsc, mat.acero, x, 0.53, z))
      // el monitor sobre el escritorio, mirando hacia adelante
      const pantalla = pantallaNumero(0.56, 0.38)
      pantalla.position.set(0.55, 1.12, 0.05)
      piezas.pantalla = pantalla
      const marco = malla(new RoundedBoxGeometry(0.62, 0.44, 0.04, 2, 0.02), mat.oscuro, 0.55, 1.12, 0.025)
      const pieMonitor = malla(new THREE.CylinderGeometry(0.025, 0.06, 0.16, 12), mat.acero, 0.55, 0.88, 0.02)
      // la lámpara de escritorio: su luz es la baliza de antes
      const brazoLampara = malla(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), mat.acero, 1.0, 1.02, 0.12)
      brazoLampara.rotation.z = 0.25
      const pantallaLampara = malla(new THREE.ConeGeometry(0.12, 0.13, 20, 1, true), mat.oscuro, 0.94, 1.24, 0.12)
      const foco = malla(new THREE.SphereGeometry(0.06, 20, 14), balizaMat, 0.94, 1.19, 0.12)
      // la silla, del lado de adelante
      const silla = new THREE.Group()
      silla.add(malla(new RoundedBoxGeometry(0.42, 0.07, 0.4, 2, 0.03), mat.base2, 0, 0.55, 0), malla(new RoundedBoxGeometry(0.42, 0.42, 0.06, 2, 0.03), mat.base2, 0, 0.8, 0.2), malla(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10), mat.acero, 0, 0.42, 0))
      silla.position.set(0.55, 0, 0.85)
      const planta1 = planta(1.1)
      planta1.position.set(1.05, 0.3, -0.95)
      g.add(tapa, marco, pantalla, pieMonitor, brazoLampara, pantallaLampara, foco, silla, planta1)
      for (let i = 0; i < 5; i++) {
        const casillero = malla(geo.casillero, mat.base2, -0.35, 0.303, -0.84 + i * 0.42)
        casillero.castShadow = false
        g.add(casillero)
      }
      piezas.abierta = 0
      alturaCartel = 2.1
      animar = (dt, t) => {
        // "abierta" (cuando sale algo aprobado) ya no mueve una barrera: la lámpara parpadea una vez más fuerte
        if (piezas.abierta > 0) piezas.abierta -= dt || 1
        balizaMat.emissiveIntensity = piezas.objetivo ? 1.6 + Math.sin(t * 4) * 1.1 : piezas.abierta > 0 ? 2.2 : 0
      }
    } else if (e.tipo === 'salida') {
      // Entregas: una mesa donde quedan las hojas terminadas de hoy.
      g.add(plataforma(2.5, 2.3))
      g.add(malla(new RoundedBoxGeometry(2.0, 0.12, 1.7, 3, 0.04), mat.base2, 0, 0.62, 0))
      const pata = new THREE.CylinderGeometry(0.05, 0.05, 0.3, 12)
      for (const [x, z] of [[-0.85, -0.7], [0.85, -0.7], [-0.85, 0.7], [0.85, 0.7]]) g.add(malla(pata, mat.acero, x, 0.45, z))
      // el pizarrón de atrás: cuántas cosas se entregaron hoy
      const parante = new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10)
      g.add(malla(parante, mat.acero, -0.45, 0.6, -0.98), malla(parante, mat.acero, 0.45, 0.6, -0.98), malla(new RoundedBoxGeometry(1.04, 0.62, 0.06, 2, 0.03), mat.base2, 0, 1.15, -0.98))
      const tablero = pantallaNumero(0.94, 0.52)
      tablero.position.set(0, 1.15, -0.948)
      piezas.tablero = tablero
      g.add(tablero)
      medio = 1.25
      alturaCartel = 1.5
    } else if (e.tipo === 'roadmap') {
      // Roadmap: una torre con un anillo por hito del proyecto en marcha; la columna de al lado es el % de tareas.
      g.add(plataforma(2.4, 2.4))
      // Oficina: una pizarra con un post-it por hito; al costado, la columna de vidrio con el % de tareas hechas.
      const fondoBarra = malla(new THREE.CylinderGeometry(0.17, 0.17, 3, 32), mat.vidrio, 0.72, 1.8, 0)
      fondoBarra.castShadow = false
      const barra = malla(new THREE.CylinderGeometry(0.15, 0.15, 1, 32), mat.luz, 0.72, 0.5, 0)
      const pizarra = malla(new RoundedBoxGeometry(1.4, 1.05, 0.06, 3, 0.03), mat.hueso, -0.35, 1.7, 0)
      const marcoPiz = malla(new RoundedBoxGeometry(1.48, 1.13, 0.04, 3, 0.03), mat.base2, -0.35, 1.7, -0.03)
      const pataPiz = new THREE.CylinderGeometry(0.03, 0.035, 1.25, 10)
      g.add(pizarra, marcoPiz, malla(pataPiz, mat.acero, -0.95, 0.9, -0.02), malla(pataPiz, mat.acero, 0.25, 0.9, -0.02), malla(new RoundedBoxGeometry(1.3, 0.04, 0.12, 2, 0.02), mat.base2, -0.35, 1.15, 0.06), fondoBarra, barra)
      piezas.barra = barra
      piezas.anillos = []
      const matPostit = [0xf6d365, 0xf7a1a1, 0xa8d8b9, 0xa7c7f2].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }))
      piezas.armarHitos = (n) => {
        for (const a of piezas.anillos) {
          g.remove(a)
          if (clicables.includes(a)) clicables.splice(clicables.indexOf(a), 1)
          a.geometry.dispose()
          a.material.dispose()
        }
        piezas.anillos = Array.from({ length: Math.max(0, Math.min(8, n)) }, (_, i) => {
          // un post-it por hito, en la pizarra (de a 4 por renglón)
          const a = malla(new RoundedBoxGeometry(0.26, 0.22, 0.02, 1, 0.01), matPostit[i % 4].clone(), -0.83 + (i % 4) * 0.32, 2.03 - Math.floor(i / 4) * 0.3, 0.045)
          a.rotation.z = ((i * 37) % 7 - 3) * 0.02
          a.userData.elegible = { tipo: 'estacion', id: e.id }
          clicables.push(a)
          g.add(a)
          return a
        })
      }
      // arriba de la torre, una bandera: el proyecto que está en marcha
      const bandera = malla(geo.bandera, new THREE.MeshStandardMaterial({ color: C.rojo, emissive: C.rojo, emissiveIntensity: 0.25, roughness: 0.5, side: THREE.DoubleSide }), 0.25 + 0.17, 2.62, 0)
      bandera.castShadow = false
      g.add(bandera, malla(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 8), mat.acero, 0.25, 2.5, 0))
      piezas.bandera = bandera
      animar = (dt, t) => {
        bandera.rotation.y = Math.sin(t * 2.1) * 0.22
        bandera.scale.x = 1 + Math.sin(t * 3.3) * 0.04
      }
      medio = 1.2
      alturaCartel = 3.0
    }
    // el ícono flota sobre la estación: en un área, sobre la plataforma (detrás de los puestos); en las demás, entre la
    // estación y su cartel (el cartel sube para dejarle lugar). Juan no lleva: ya tiene su logo flotando.
    if (e.icono?.svg && e.tipo !== 'juan') {
      const ico = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaIcono(e.icono), transparent: true, depthWrite: false, toneMapped: false }))
      ico.scale.setScalar(0.72)
      // en un área va sobre la esquina de adelante a la derecha de su mesa (arriba de los engranajes) y bajo: flotando en
      // el fondo, desde la cámara caía sobre el área de atrás
      // en el celular, las demás estaciones lo llevan sobre su propio cuerpo (bajo y siempre a la vista) y su cartel no se
      // mueve: subirlo lo metía en la franja de los carteles de las áreas y alguno se ocultaba
      const sobre = movil && e.tipo !== 'area'
      const y = e.tipo === 'area' ? 1.05 : sobre ? 0.95 : alturaCartel + 0.42
      if (e.tipo === 'area') ico.position.set(1.45 - 0.08, y, (piezas.fondo ?? 2.1) / 2 - 0.3)
      else ico.position.set(sobre && e.tipo === 'coord' ? 1.0 : 0, y, 0)
      if (sobre) ico.material.depthTest = false
      ico.renderOrder = sobre ? 4 : 2
      ico.userData.flota = { y, fase: (e.id.length * 1.3) % 6.28 }
      if (e.tipo !== 'area' && !sobre) alturaCartel += 0.86
      g.add(ico)
      piezas.icono = ico
    }
    const cartelE = cartel('estacion')
    cartelE.userData.estacion = e.id
    cartelE.position.set(0, alturaCartel, 0)
    g.add(cartelE)
    const aro = malla(new THREE.TorusGeometry(medio + 0.45, 0.03, 8, 96), mat.rojo, 0, 0.03, 0)
    aro.rotation.x = Math.PI / 2
    aro.visible = false
    aro.castShadow = false
    g.add(aro)
    // la zona pintada en el piso (las áreas en su color) y, en el celular, una sombra de contacto bajo la base
    const zonaDe = { juan: [3.2, 3.2], area: [2.9 + 0.7, (piezas.fondo ?? 2.1) + 0.7], control: [3.3, 3.3], salida: [3.2, 3.0], roadmap: [3.1, 3.1] }[e.tipo]
    const zona = new THREE.Mesh(e.tipo === 'coord' ? new THREE.CircleGeometry(1.8, 64).rotateX(-Math.PI / 2) : rectRedondeado(zonaDe[0], zonaDe[1], 0.45), e.tipo === 'area' && e.color ? matColor('zona', e.color, (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, depthWrite: false, toneMapped: false })) : matZona)
    zona.position.y = 0.006
    zona.renderOrder = -1
    g.add(zona)
    if (movil) {
      const s = new THREE.Mesh(geo.sombra, matSombra)
      s.scale.set((zonaDe?.[0] ?? 3.6) + 0.6, 1, (zonaDe?.[1] ?? 3.6) + 0.6)
      s.position.y = 0.01
      g.add(s)
    }
    marcarClicable(g, { tipo: 'estacion', id: e.id })
    grupo.add(g)
    const est = { id: e.id, tipo: e.tipo, grupo: g, piezas, cartel: cartelE, aro, animar, datos: e, medio }
    ubicarCartel(est)
    estaciones.set(e.id, est)
    return est
  }

  function ubicarCartel(est) {
    const l = est.piezas.cartelAlLado
    if (!l) return
    // horizontal: a la izquierda del área (del lado del Asistente, donde hay lugar libre)
    const lado = retrato ? (l.indice % 2 === 1 ? -1 : 1) : -1
    est.cartel.position.set(lado * l.x, 0.4, 0)
    est.cartel.userData.centroBase.set(retrato ? 0.5 : 1, retrato ? (lado > 0 ? 1 : 0) : 0.5)
    est.cartel.userData.corrimiento = retrato ? 'fila' : 'lado'
    est.cartel.center.copy(est.cartel.userData.centroBase)
  }

  // ---------- cintas ----------
  const cintas = new Map()
  const texCinta = (() => {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 32
    const x = c.getContext('2d')
    // pasillo alfombrado: guardas a los costados y una línea punteada al medio (se mueve cuando hay trabajo)
    x.fillStyle = '#cdbfab'
    x.fillRect(0, 0, 128, 32)
    x.fillStyle = '#b5a68f'
    x.fillRect(0, 0, 128, 3)
    x.fillRect(0, 29, 128, 3)
    x.fillStyle = '#f4ede2'
    for (let i = 0; i < 128; i += 32) x.fillRect(i, 15, 16, 2)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = anisotropia
    texturas.push(t)
    return t
  })()
  // De borde a borde de las bases. "por" son puntos intermedios (la cinta de Juan al control rodea las áreas por atrás).
  function crearCinta(de, a, por = null) {
    const A = estaciones.get(de)
    const B = estaciones.get(a)
    const pa = A.grupo.userData.base
    const pb = B.grupo.userData.base
    const dx = pb.x - pa.x
    const dz = pb.z - pa.z
    let curva
    if (por) {
      const ini = new THREE.Vector3(pa.x + A.medio, Y_CINTA, pa.z)
      const fin = por.fin
      curva = new THREE.CatmullRomCurve3([ini, ...por.puntos.map((p) => new THREE.Vector3(p.x, Y_CINTA, p.z)), new THREE.Vector3(fin.x, Y_CINTA, fin.z)], false, 'centripetal')
    } else if (Math.abs(dx) >= Math.abs(dz)) {
      const s = Math.sign(dx) || 1
      const ini = new THREE.Vector3(pa.x + s * A.medio, Y_CINTA, pa.z)
      const fin = new THREE.Vector3(pb.x - s * B.medio, Y_CINTA, pb.z)
      const mx = (ini.x + fin.x) / 2
      curva = new THREE.CubicBezierCurve3(ini, new THREE.Vector3(mx, Y_CINTA, ini.z), new THREE.Vector3(mx, Y_CINTA, fin.z), fin)
    } else {
      const s = Math.sign(dz) || 1
      const ini = new THREE.Vector3(pa.x, Y_CINTA, pa.z + s * A.medio)
      const fin = new THREE.Vector3(pb.x, Y_CINTA, pb.z - s * B.medio)
      const mz = (ini.z + fin.z) / 2
      curva = new THREE.CubicBezierCurve3(ini, new THREE.Vector3(ini.x, Y_CINTA, mz), new THREE.Vector3(fin.x, Y_CINTA, mz), fin)
    }
    const n = 80
    const largo = curva.getLength()
    const pos = []
    const uv = []
    const idx = []
    const arriba = new THREE.Vector3(0, 1, 0)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p = curva.getPointAt(t)
      const lado = new THREE.Vector3().crossVectors(curva.getTangentAt(t), arriba).normalize().multiplyScalar(0.26)
      pos.push(p.x + lado.x, p.y, p.z + lado.z, p.x - lado.x, p.y, p.z - lado.z)
      uv.push(t * largo * 1.2, 0, t * largo * 1.2, 1)
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    const tex = texCinta.clone()
    tex.needsUpdate = true
    texturas.push(tex)
    const banda = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide }))
    banda.receiveShadow = true
    // Oficina: el pasillo va apoyado en el piso, sin barandas ni patas (queda el grupo vacío porque otras partes lo usan)
    const riel = new THREE.Group()
    grupo.add(banda, riel)
    cintas.set(`${de}>${a}`, { curva, largo, banda, riel, tex, flujo: 0, viaje: 0 })
  }
  const vecinos = new Map()
  function unir(de, a, por) {
    if (!estaciones.has(de) || !estaciones.has(a)) return
    crearCinta(de, a, por)
    if (!vecinos.has(de)) vecinos.set(de, [])
    vecinos.get(de).push(a)
  }
  function ruta(de, a) {
    if (de === a) return []
    const previo = new Map([[de, null]])
    const cola = [de]
    while (cola.length) {
      const x = cola.shift()
      for (const y of vecinos.get(x) ?? []) {
        if (previo.has(y)) continue
        previo.set(y, x)
        cola.push(y)
      }
    }
    if (!previo.has(a)) return null
    const tramos = []
    for (let x = a; previo.get(x) !== null; x = previo.get(x)) tramos.unshift(`${previo.get(x)}>${x}`)
    return tramos
  }

  // Pulsos de luz por las cintas con trabajo (una sola malla instanciada para todos).
  const MAX_PULSOS = movil ? 120 : 220
  // Cada pulso toma el color del área por la que pasa (luz cálida si no es de un área).
  // cápsulas de luz orientadas hacia donde van (antes eran puntos)
  const pulsos = new THREE.InstancedMesh(geo.pulso, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAX_PULSOS)
  const luzPulso = new THREE.Color(0xfff1dc)
  pulsos.setColorAt(0, luzPulso)
  pulsos.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  pulsos.count = 0
  pulsos.frustumCulled = false
  grupo.add(pulsos)

  // ---------- armar ----------
  let firmaEstaciones = ''
  function armar(lista) {
    const areas = lista.filter((e) => e.tipo === 'area')
    const pos = new Map()
    pos.set('juan', new THREE.Vector3(-11.4, 0, -2.6))
    pos.set('asistente', new THREE.Vector3(-6.9, 0, 0))
    const fondos = areas.map((e) => 2.1 + (Math.ceil(Math.max(1, e.agentes?.length ?? 1) / 3) - 1) * 0.95)
    const total = fondos.reduce((s, d) => s + d, 0) + Math.max(0, areas.length - 1) * 0.9
    let z = -total / 2
    areas.forEach((e, i) => {
      pos.set(e.id, new THREE.Vector3(-1.2, 0, z + fondos[i] / 2))
      z += fondos[i] + 0.9
    })
    pos.set('control', new THREE.Vector3(4.5, 0, 0))
    pos.set('entregas', new THREE.Vector3(9.1, 0, -2.4))
    pos.set('roadmap', new THREE.Vector3(9.1, 0, 3.0))
    areas.forEach((e, i) => (e.indice = i))
    for (const e of lista) crearEstacion(e, pos.get(e.id) ?? new THREE.Vector3())
    unir('juan', 'asistente')
    // De Juan al control (sus planes esperan tu OK): por detrás de las áreas, sin pisarlas.
    const atras = Math.min(-2.6, -total / 2 - 1.1)
    unir('juan', 'control', { puntos: [{ x: -8.6, z: atras }, { x: 2.2, z: atras }], fin: { x: 4.5 - 1.3, z: -0.95 } })
    for (const e of areas) {
      unir('asistente', e.id)
      unir(e.id, 'control')
    }
    unir('control', 'entregas')
    unir('entregas', 'roadmap')
    encuadrar()
    modoA(modo)
    // la primera vez, una toma de presentación: de arriba y lejos hasta la vista elegida
    const destino = vistaActual ?? vistaBase
    if (!presentada && !quieto) {
      presentada = true
      camaraA('arriba', null, true)
      camara.position.add(camara.position.clone().sub(controles.target).multiplyScalar(0.3))
      controles.update()
      camaraA(destino)
      vuelo.lento = true
    } else camaraA(destino, null, true)
  }
  let presentada = false
  function desarmar() {
    for (const p of paquetes.values()) grupo.remove(p.malla)
    paquetes.clear()
    for (const e of estaciones.values()) grupo.remove(e.grupo)
    for (const c of cintas.values()) {
      grupo.remove(c.banda, c.riel)
      c.banda.geometry.dispose()
      c.banda.material.dispose()
      c.riel.traverse((o) => {
        if (o.isMesh && o.geometry !== geo.pata && o.geometry !== geo.pie) o.geometry.dispose()
      })
    }
    estaciones.clear()
    cintas.clear()
    vecinos.clear()
    figuras.clear()
    carteles.clear()
    clicables.length = 0
    carcasas.length = 0
  }

  // ---------- paquetes ----------
  const paquetes = new Map()
  const tmp = new THREE.Vector3()
  // Dónde va cada paquete: la tarea de un agente, sobre su escritorio; lo que espera tu OK, en fila frente a la
  // barrera; lo entregado, como hojas sobre la mesa de Entregas; lo demás, sobre su estación.
  function lugar(p) {
    const est = estaciones.get(p.estacion)
    if (!est) return null
    const base = est.grupo.position
    const f = p.ref === 'agente' ? figuras.get(p.quien) : null
    if (f?.escritorio && est.tipo === 'area') return base.clone().add(f.escritorio).add(new THREE.Vector3(0.2, 0.07, 0.05))
    const aqui = [...paquetes.values()].filter((q) => q.estacion === p.estacion && !q.saliendo && q.visible && !(q.ref === 'agente' && figuras.get(q.quien)?.escritorio) && (est.tipo !== 'control' || (q.estado === 'rechazado') === (p.estado === 'rechazado')))
    const i = Math.max(0, aqui.findIndex((q) => q.id === p.id))
    if (est.tipo === 'control') {
      if (p.estado === 'rechazado') return base.clone().add(new THREE.Vector3(0.95, 0.42 + i * 0.22, -0.65))
      const col = Math.floor(i / 5)
      return base.clone().add(new THREE.Vector3(-0.35 - col * 0.42, 0.42, -0.84 + (i % 5) * 0.42))
    }
    if (est.tipo === 'salida') return base.clone().add(new THREE.Vector3(-0.6 + (i % 3) * 0.6, 0.7 + Math.floor(i / 9) * 0.03, -0.42 + (Math.floor(i / 3) % 3) * 0.42))
    if (est.tipo === 'area') return base.clone().add(new THREE.Vector3(-1.05 + (i % 4) * 0.34, 0.42, (est.piezas.fondo ?? 2.1) / 2 - 0.2))
    if (est.tipo === 'coord') return base.clone().add(new THREE.Vector3(0.7 + (i % 2) * 0.34, 0.5 + Math.floor(i / 2) * 0.22, 0.7))
    return base.clone().add(new THREE.Vector3(-0.4 + (i % 3) * 0.4, 0.55 + Math.floor(i / 3) * 0.24, 0.85))
  }
  function viajar(p, de, a) {
    const tramos = ruta(de, a)
    if (!tramos?.length || quieto || modo === 'areas') return false
    const largos = tramos.map((k) => cintas.get(k).largo)
    p.viaje = { tramos, largos, recorrido: 0 }
    for (const k of tramos) cintas.get(k).viaje = Math.max(cintas.get(k).viaje, 2.5)
    if (tramos.some((k) => k.startsWith('control>'))) estaciones.get('control').piezas.abierta = 1.8
    return true
  }

  let primera = true
  // ¿hay algo moviéndose de verdad? (trabajo, flujos o Juan pensando): si no, la máquina dibuja más despacio
  let movimiento = false
  let interactuando = false
  let ultimoDibujo = 0
  const hayViajes = () => {
    for (const p of paquetes.values()) if (p.viaje || p.saliendo) return true
    return false
  }
  function actualizar(modelo) {
    const firma = modelo.estaciones.map((e) => `${e.id}:${(e.agentes ?? []).map((a) => a.id).join(',')}:${e.agente?.id ?? ''}`).join('|')
    if (firma !== firmaEstaciones) {
      desarmar()
      armar(modelo.estaciones)
      firmaEstaciones = firma
      primera = true
    }
    for (const e of modelo.estaciones) {
      const est = estaciones.get(e.id)
      if (!est) continue
      est.datos = e
      est.piezas.objetivo = e.activa ? 1 : 0
      est.cartel.userData.dibujar({ ...e.pantalla, color: e.color || '' })
      est.cartel.userData.prioridad = e.pantalla.alerta ? 5 : e.tipo === 'area' ? (e.activa ? 3 : 2) : 4
      est.piezas.pantalla?.userData.dibujar(e.pantalla.numero ?? 0, Number(e.pantalla.numero) === 1 ? 'espera tu OK' : 'esperan tu OK', Boolean(e.pantalla.alerta))
      est.piezas.tablero?.userData.dibujar(e.pantalla.numero ?? 0, Number(e.pantalla.numero) === 1 ? 'entrega hoy' : 'entregas hoy', false)
      for (const a of [...(e.agentes ?? []), ...(e.agente ? [e.agente] : [])]) {
        const f = figuras.get(a.id)
        if (!f) continue
        f.estado = a.estado
        f.pide = Boolean(a.pide)
        f.nombre.userData.dibujar({ titulo: a.nombre, alerta: f.pide })
      }
      if (e.tipo === 'coord' && e.apuntaA && estaciones.has(e.apuntaA)) {
        const d = estaciones.get(e.apuntaA).grupo.userData.base.clone().sub(est.grupo.userData.base)
        est.piezas.apuntar = Math.atan2(d.x, d.z)
      }
      if (e.tipo === 'roadmap') {
        if (est.piezas.nHitos !== e.hitos) {
          est.piezas.armarHitos(e.hitos)
          est.piezas.nHitos = e.hitos
        }
        est.piezas.anillos.forEach((a, i) => {
          a.material.color.setHex(i < e.hitosHechos ? C.hueso : C.grafito2)
          a.material.emissive.setHex(i === e.hitosHechos && e.enCurso ? 0x8a6a4a : 0x000000)
          a.material.emissiveIntensity = 0.6
        })
        const h = Math.max(0.05, 3 * (e.pct / 100))
        est.piezas.barra.scale.y = h
        est.piezas.barra.position.y = 0.3 + h / 2
      }
    }
    // flujos: cuánto trabajo real pasa por cada cinta
    for (const c of cintas.values()) c.flujo = 0
    for (const f of modelo.flujos ?? []) {
      const c = cintas.get(`${f.de}>${f.a}`)
      if (!c) continue
      c.flujo = Math.min(4, f.fuerza)
      c.color = f.color ? new THREE.Color(f.color).lerp(blanco, 0.15) : luzPulso
    }
    // paquetes
    const vistos = new Set()
    for (const q of modelo.paquetes) {
      vistos.add(q.id)
      let p = paquetes.get(q.id)
      // la forma dice qué es: hoja = entregado, tarea = lo que hace un agente, tarjeta = espera tu OK, esfera = consulta a Juan
      const forma = q.estacion === 'entregas' ? geo.hoja : q.ref?.tipo === 'agente' && q.estacion.startsWith('area:') ? geo.tarea : q.ref?.tipo === 'juan' ? geo.orbe : q.estado === 'espera' || q.estado === 'rechazado' ? geo.sobre : geo.paquete
      if (!p) {
        const m = new THREE.Mesh(forma, matPaquete[q.estado] ?? matPaquete.trabaja)
        m.castShadow = !movil
        m.userData.elegible = { tipo: 'paquete', id: q.id }
        clicables.push(m)
        grupo.add(m)
        p = { id: q.id, malla: m, estacion: q.estacion, estado: q.estado, quien: q.quien, ref: q.ref?.tipo, visible: q.visible !== false }
        paquetes.set(q.id, p)
        const origen = !primera && q.desde && estaciones.has(q.desde) ? q.desde : null
        if (origen && origen !== q.estacion) {
          m.position.copy(estaciones.get(origen).grupo.position).add(new THREE.Vector3(0, 0.6, 0))
          if (!viajar(p, origen, q.estacion)) m.position.copy(lugar(p) ?? m.position)
        } else {
          const l = lugar(p)
          if (l) m.position.copy(l)
          m.scale.setScalar(primera || quieto ? 1 : 0.01)
        }
      } else if (p.estacion !== q.estacion) {
        const de = p.estacion
        Object.assign(p, { estacion: q.estacion, estado: q.estado })
        if (!viajar(p, de, q.estacion)) p.malla.position.copy(lugar(p) ?? p.malla.position)
      }
      Object.assign(p, { estacion: q.estacion, estado: q.estado, quien: q.quien, ref: q.ref?.tipo, visible: q.visible !== false })
      p.malla.geometry = forma
      p.malla.material = matPaquete[q.estado] ?? matPaquete.trabaja
      p.malla.visible = p.visible
    }
    for (const [id, p] of paquetes) if (!vistos.has(id)) p.saliendo = true
    primera = false
    movimiento = Boolean(modelo.flujos?.length || modelo.pensando || modelo.paquetes.some((p) => p.estado === 'trabaja'))
  }

  // ---------- elegir, pasar el mouse, seguir ----------
  const rayo = new THREE.Raycaster()
  const puntero = new THREE.Vector2()
  let elegido = null
  let siguiendo = null
  const visibleDeVerdad = (o) => {
    for (let x = o; x; x = x.parent) if (!x.visible) return false
    return true
  }
  function tocado(ev) {
    const r = renderer.domElement.getBoundingClientRect()
    puntero.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    rayo.setFromCamera(puntero, camara)
    const hit = rayo.intersectObjects(clicables, false).find((h) => visibleDeVerdad(h.object))
    return hit ? hit.object.userData.elegible : null
  }
  let inicio = null
  const alBajar = (ev) => (inicio = { x: ev.clientX, y: ev.clientY })
  const alSoltar = (ev) => {
    if (!inicio || Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > 6) return
    inicio = null
    alElegir(tocado(ev))
  }
  let ultimoPaso = 0
  let encima = null
  const alMover = (ev) => {
    if (ev.pointerType === 'touch' || performance.now() - ultimoPaso < 60) return
    ultimoPaso = performance.now()
    const d = tocado(ev)
    encima = d?.tipo === 'agente' ? d.id : null
    const est = d?.tipo === 'estacion' ? d.id : null
    if (est !== encimaEst) {
      encimaEst = est
      pintarAros()
    }
    renderer.domElement.style.cursor = d ? 'pointer' : ''
    const r = renderer.domElement.getBoundingClientRect()
    alPasar(d, ((ev.clientX - r.left) / r.width) * lienzo.clientWidth, ((ev.clientY - r.top) / r.height) * lienzo.clientHeight)
  }
  const alSalir = () => {
    encima = null
    encimaEst = null
    pintarAros()
    alPasar(null)
  }
  renderer.domElement.addEventListener('pointerdown', alBajar)
  renderer.domElement.addEventListener('pointerup', alSoltar)
  renderer.domElement.addEventListener('pointermove', alMover)
  renderer.domElement.addEventListener('pointerleave', alSalir)
  // el aro bajo la estación: gris al pasar el mouse, rojo si está elegida
  let encimaEst = null
  // la estación que marca la guía "Cómo leerla" al pasar el mouse por ella
  let resaltadoEst = null
  function pintarAros() {
    for (const e of estaciones.values()) {
      const sel = elegido?.tipo === 'estacion' && elegido.id === e.id
      e.aro.visible = sel || encimaEst === e.id || resaltadoEst === e.id
      e.aro.material = sel ? mat.rojo : matAroEncima
    }
  }
  function elegir(sel) {
    elegido = sel
    pintarAros()
    for (const f of figuras.values()) f.elegidoAro.visible = sel?.tipo === 'agente' && sel.id === f.id
    for (const p of paquetes.values()) p.malla.scale.setScalar(sel?.tipo === 'paquete' && sel.id === p.id ? 1.4 : 1)
  }

  // ---------- cámara ----------
  const centro = new THREE.Vector3()
  const caja = new THREE.Box3()
  let vuelo = null
  let retrato = false
  // Los puntos que tienen que entrar en cuadro: las esquinas de lo visible de cada estación y puntos de cada cinta.
  const puntosEncaje = []
  const cajaPieza = new THREE.Box3()
  function encuadrar() {
    grupo.updateMatrixWorld(true)
    caja.makeEmpty()
    puntosEncaje.length = 0
    for (const e of estaciones.values()) {
      const suya = new THREE.Box3()
      e.grupo.traverseVisible((o) => {
        if (!o.isMesh) return
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        suya.union(cajaPieza.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
      })
      if (suya.isEmpty()) continue
      caja.union(suya)
      for (let i = 0; i < 8; i++) puntosEncaje.push(new THREE.Vector3(i & 1 ? suya.max.x : suya.min.x, i & 2 ? suya.max.y : suya.min.y, i & 4 ? suya.max.z : suya.min.z))
    }
    for (const c of cintas.values()) for (let i = 0; i <= 10; i++) puntosEncaje.push(c.curva.getPointAt(i / 10).applyMatrix4(grupo.matrixWorld))
    // los íconos flotantes también tienen que entrar en cuadro
    for (const e of estaciones.values()) if (e.piezas.icono) puntosEncaje.push(e.piezas.icono.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.42, 0)))
    if (!caja.isEmpty()) caja.getCenter(centro)
  }
  // Encaje: la distancia y el punto de mira que hacen entrar toda la máquina en el lienzo, sea cual sea su forma
  // (abajo queda lugar para la barra de controles y arriba para los carteles).
  const camPrueba = new THREE.PerspectiveCamera()
  const esquina = new THREE.Vector3()
  const MARCO = { x: 0.86, abajo: -0.72, arriba: 0.8 }
  function limites(dir, mira, d) {
    Object.assign(camPrueba, { fov: camara.fov, aspect: camara.aspect, near: 0.1, far: 600 })
    camPrueba.updateProjectionMatrix()
    camPrueba.position.copy(mira).addScaledVector(dir, d)
    camPrueba.lookAt(mira)
    camPrueba.updateMatrixWorld(true)
    const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, detras: false }
    for (const p of puntosEncaje) {
      esquina.copy(p).applyMatrix4(camPrueba.matrixWorldInverse)
      if (esquina.z > -0.3) b.detras = true
      esquina.applyMatrix4(camPrueba.projectionMatrix)
      b.minX = Math.min(b.minX, esquina.x)
      b.maxX = Math.max(b.maxX, esquina.x)
      b.minY = Math.min(b.minY, esquina.y)
      b.maxY = Math.max(b.maxY, esquina.y)
    }
    return b
  }
  function encajar(dir, mira0) {
    const mira = mira0.clone()
    const alto = MARCO.arriba - MARCO.abajo
    const medioY = (MARCO.arriba + MARCO.abajo) / 2
    let d = 30
    for (let pasada = 0; pasada < 3; pasada++) {
      let lo = 1
      let hi = 220
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2
        const b = limites(dir, mira, m)
        if (!b.detras && b.maxX - b.minX <= 2 * MARCO.x && b.maxY - b.minY <= alto) hi = m
        else lo = m
      }
      d = hi
      const b = limites(dir, mira, d)
      const tanV = Math.tan(THREE.MathUtils.degToRad(camPrueba.fov / 2))
      const derecha = new THREE.Vector3().setFromMatrixColumn(camPrueba.matrixWorld, 0)
      const arriba = new THREE.Vector3().setFromMatrixColumn(camPrueba.matrixWorld, 1)
      mira.addScaledVector(derecha, ((b.minX + b.maxX) / 2) * d * tanV * camPrueba.aspect).addScaledVector(arriba, ((b.minY + b.maxY) / 2 - medioY) * d * tanV)
    }
    return { pos: mira.clone().addScaledVector(dir, d), mira }
  }
  const VISTAS = {
    general: () => (retrato ? new THREE.Vector3(0.1, 0.9, 0.42) : new THREE.Vector3(0.16, 0.8, 0.58)),
    // "De costado": de frente y más bajo, como lo pidió el dueño (captura del 01/12): se ven los puestos y las caras
    lateral: () => (retrato ? new THREE.Vector3(0.08, 0.66, 0.75) : new THREE.Vector3(0, 0.6, 0.8)),
    arriba: () => new THREE.Vector3(0.001, 1, 0.1),
  }
  // Si la persona no movió la cámara, al cambiar el tamaño del lienzo se vuelve a encajar la vista elegida.
  let vistaActual = vistaBase
  let usuarioMovio = false
  controles.addEventListener('start', () => {
    usuarioMovio = true
    interactuando = true
    vuelo = null
  })
  controles.addEventListener('end', () => (interactuando = false))
  function camaraA(nombre, id, instantaneo = false) {
    vistaActual = nombre === 'estacion' ? null : nombre
    usuarioMovio = false
    let destino
    const obj = nombre === 'estacion' ? estaciones.get(id)?.grupo ?? figuras.get(id)?.g : null
    if (obj) {
      const p = obj.getWorldPosition(new THREE.Vector3())
      const cerca = figuras.has(id) ? 0.6 : 1
      destino = { pos: p.clone().add(new THREE.Vector3(2.6, 3.4, 5.2).multiplyScalar(cerca)), mira: p.clone().add(new THREE.Vector3(0, figuras.has(id) ? 0.7 : 0.8, 0)) }
    } else {
      destino = caja.isEmpty() ? { pos: new THREE.Vector3(0, 18, 22), mira: new THREE.Vector3() } : encajar((VISTAS[nombre] ?? VISTAS.general)().normalize(), centro)
    }
    if (quieto || instantaneo) {
      vuelo = null
      camara.position.copy(destino.pos)
      controles.target.copy(destino.mira)
      controles.update()
      return
    }
    vuelo = { desdePos: camara.position.clone(), desdeMira: controles.target.clone(), ...destino, t: 0 }
  }

  // ---------- modos ----------
  let modo = 'general'
  function modoA(m) {
    modo = m
    for (const c of carcasas) c.visible = m !== 'interna'
    for (const c of cintas.values()) c.banda.visible = c.riel.visible = m !== 'areas'
    pulsos.visible = m !== 'areas'
    const bases = [...estaciones.values()].map((e) => e.grupo.userData.base)
    const medio = bases.reduce((s, b) => s.add(b), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, bases.length))
    for (const e of estaciones.values()) e.destino = m === 'areas' ? e.grupo.userData.base.clone().sub(medio).multiplyScalar(1.4).add(medio) : e.grupo.userData.base.clone()
  }

  // ---------- tema y tamaño ----------
  function tema(osc) {
    temaOscuro = osc
    escena.background = new THREE.Color(osc ? 0x1b1a18 : 0xe9e4da)
    pintarPiso(osc)
    hemi.intensity = osc ? 0.5 : 0.6
    escena.environmentIntensity = osc ? 0.4 : 0.5
    sombraPiso.material.opacity = osc ? 0.32 : 0.16
    renderer.toneMappingExposure = osc ? 1.1 : 1.0
    mat.base.color.setHex(osc ? 0x3a3733 : C.grafito)
    mat.base2.color.setHex(osc ? 0x4a4640 : C.grafito2)
    for (const s of carteles) s.userData.dibujar()
  }
  tema(oscuro)
  let iniciado = false
  function redimensionar() {
    const w = lienzo.clientWidth || 1
    const h = lienzo.clientHeight || 1
    const pr = proporcion()
    const cambioDensidad = pr !== renderer.getPixelRatio()
    renderer.setPixelRatio(pr)
    renderer.setSize(w, h, false)
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    for (const s of carteles) (cambioDensidad ? s.userData.dibujar() : null, escalarCartel(s))
    const ahora = h > w * 1.1
    if (ahora !== retrato || !iniciado) {
      retrato = ahora
      iniciado = true
      grupo.rotation.y = retrato ? -Math.PI / 2 : 0
      for (const e of estaciones.values()) ubicarCartel(e)
      encuadrar()
      camaraA(vistaActual ?? vistaBase, null, true)
    } else if (vistaActual && !usuarioMovio && !vuelo) camaraA(vistaActual, null, true)
  }
  const obs = new ResizeObserver(() => redimensionar())
  obs.observe(lienzo)

  // ---------- el bucle ----------
  let pausado = false
  let corriendo = true
  let anterior = performance.now()
  let t = 0
  let cuadro = 0
  const m4 = new THREE.Matrix4()
  const q0 = new THREE.Quaternion()
  const s1 = new THREE.Vector3(1, 1, 1)
  const pf = new THREE.Vector3()
  const tanP = new THREE.Vector3()
  const qP = new THREE.Quaternion()
  const EJE_Y = new THREE.Vector3(0, 1, 0)
  let cuadroCarteles = 0
  function bucle(ahora) {
    if (!corriendo) return
    cuadro = requestAnimationFrame(bucle)
    // Sin nada en movimiento (nadie trabaja, ni viajes, ni la cámara), 30 cuadros por segundo alcanzan: la máquina
    // está siempre abierta en el Tablero y así gasta menos (la pantalla no se nota distinta).
    if (!vuelo && !interactuando && !movimiento && !hayViajes() && ahora - ultimoDibujo < 32) return
    ultimoDibujo = ahora
    const antesVuelo = anterior
    const dt = Math.min(0.05, (ahora - anterior) / 1000)
    anterior = ahora
    const dtm = pausado || quieto ? 0 : dt
    t += dtm
    for (const e of estaciones.values()) {
      e.piezas.activa += (e.piezas.objetivo - e.piezas.activa) * (quieto ? 1 : Math.min(1, dt * 2.5))
      if (e.destino) e.grupo.position.lerp(e.destino, quieto ? 1 : Math.min(1, dt * 4))
      for (const [gr, vel] of e.piezas.gira) gr.rotation.z += dtm * vel * (0.15 + e.piezas.activa * 0.85)
      e.animar(dtm, t)
      if (e.piezas.placaMat) e.piezas.placaMat.emissiveIntensity = e.piezas.activa * (0.12 + 0.06 * Math.sin(t * 2.2))
      const ico = e.piezas.icono
      if (ico) ico.position.y = ico.userData.flota.y + Math.sin(t * 1.6 + ico.userData.flota.fase) * 0.05
    }
    // figuras; el nombre se ve de cerca, al pasar el mouse, si está elegida o si te necesita
    const lejos = movil ? 9 : 12
    for (const f of figuras.values()) {
      animarFigura(f, dtm, t, quieto ? 1 : pausado ? 0 : Math.min(1, dt * 6))
      const destacada = encima === f.id || (elegido?.tipo === 'agente' && elegido.id === f.id)
      f.nombre.userData.prioridad = destacada ? 6 : 1
      f.nombre.userData.quiere = !f.sinNombre && ( encima === f.id || (elegido?.tipo === 'agente' && elegido.id === f.id) || camara.position.distanceTo(f.g.getWorldPosition(pf)) < lejos)
    }
    // el cartel de cada estación: si pediste ver los nombres, o si es la que tenés bajo el mouse o elegida
    let cambioCarteles = false
    for (const e of estaciones.values()) {
      const quiere = verCarteles || encimaEst === e.id || resaltadoEst === e.id || (elegido?.tipo === 'estacion' && elegido.id === e.id)
      if (quiere !== e.cartel.userData.quiere) {
        e.cartel.userData.quiere = quiere
        cambioCarteles = true
      }
    }
    if (cambioCarteles || ++cuadroCarteles % 6 === 1) acomodarCarteles()
    for (const s of carteles) s.visible = s.userData.quiere !== false && !s.userData.tapado
    holoTex.offset.y -= dtm * 0.35
    matPaquete.espera.emissiveIntensity = 0.45 + (quieto ? 0 : 0.35 * (1 + Math.sin(t * 3)))
    // cintas: se mueven si llevan trabajo; los pulsos van más rápido y más juntos cuanto más trabajo pasa
    let n = 0
    for (const c of cintas.values()) {
      if (c.flujo > 0 || c.viaje > 0) c.tex.offset.x -= dtm * (0.6 + c.flujo * 0.3)
      if (c.viaje > 0) c.viaje -= dtm
      if (!c.flujo || n >= MAX_PULSOS || !pulsos.visible) continue
      const cuantos = Math.min(MAX_PULSOS - n, Math.max(3, Math.round(c.largo * (0.7 + c.flujo * 0.25))))
      const vel = 0.9 + c.flujo * 0.2
      for (let i = 0; i < cuantos; i++) {
        const u = ((((t * vel) / c.largo + i / cuantos) % 1) + 1) % 1
        c.curva.getPointAt(u, tmp)
        c.curva.getTangentAt(u, tanP)
        qP.setFromUnitVectors(EJE_Y, tanP)
        const s = (0.8 + 0.7 * Math.sin(u * Math.PI)) * (movil ? 1.25 : 1)
        m4.compose(tmp.setY(tmp.y + 0.07), qP, s1.set(s, s, s))
        pulsos.setColorAt(n, c.color ?? luzPulso)
        pulsos.setMatrixAt(n++, m4)
      }
    }
    pulsos.count = n
    pulsos.instanceMatrix.needsUpdate = true
    if (pulsos.instanceColor) pulsos.instanceColor.needsUpdate = true
    // paquetes
    for (const [id, p] of paquetes) {
      if (p.saliendo) {
        p.malla.scale.multiplyScalar(quieto ? 0 : Math.max(0, 1 - dt * 6))
        if (p.malla.scale.x < 0.05 || quieto) {
          grupo.remove(p.malla)
          const i = clicables.indexOf(p.malla)
          if (i >= 0) clicables.splice(i, 1)
          paquetes.delete(id)
        }
        continue
      }
      if (p.viaje) {
        p.viaje.recorrido += dtm * 3.4
        let resto = p.viaje.recorrido
        let i = 0
        while (i < p.viaje.tramos.length && resto > p.viaje.largos[i]) resto -= p.viaje.largos[i++]
        if (i >= p.viaje.tramos.length) p.viaje = null
        else {
          cintas.get(p.viaje.tramos[i]).curva.getPointAt(Math.min(1, resto / p.viaje.largos[i]), tmp)
          p.malla.position.set(tmp.x, tmp.y + 0.16, tmp.z)
          continue
        }
      }
      const l = lugar(p)
      if (l) {
        if (p.ref === 'agente' && p.estado === 'trabaja') {
          l.y += 0.03 + Math.sin(t * 2.4 + id.length) * 0.03
          p.malla.rotation.y += dtm * 1.2
        }
        p.malla.position.lerp(l, quieto ? 1 : Math.min(1, dt * 6))
        // las tarjetas que esperan tu OK hacen fila paradas, apenas inclinadas, mirando a la barrera
        if (p.malla.geometry === geo.sobre) p.malla.rotation.set(-0.22, 0, 0)
      }
      if (p.malla.scale.x < 1 && !(elegido?.tipo === 'paquete' && elegido.id === id)) p.malla.scale.setScalar(Math.min(1, p.malla.scale.x + dt * 4))
    }
    // cámara
    if (vuelo) {
      vuelo.t = Math.min(1, vuelo.t + Math.min(0.25, (ahora - antesVuelo) / 1000) * (vuelo.lento ? 0.62 : 1.6))
      const k = 1 - Math.pow(1 - vuelo.t, 3)
      camara.position.lerpVectors(vuelo.desdePos, vuelo.pos, k)
      controles.target.lerpVectors(vuelo.desdeMira, vuelo.mira, k)
      if (vuelo.t >= 1) vuelo = null
    } else if (siguiendo && paquetes.has(siguiendo)) {
      controles.target.lerp(paquetes.get(siguiendo).malla.getWorldPosition(tmp), Math.min(1, dt * 3))
    }
    controles.update()
    renderer.render(escena, camara)
  }
  const visible = () => !document.hidden && lienzo.isConnected
  function reanudar() {
    if (corriendo || !visible()) return
    corriendo = true
    anterior = performance.now()
    cuadro = requestAnimationFrame(bucle)
  }
  function detener() {
    corriendo = false
    cancelAnimationFrame(cuadro)
  }
  const alCambiarVisibilidad = () => (document.hidden ? detener() : reanudar())
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  const io = new IntersectionObserver((ent) => (ent.some((x) => x.isIntersecting) ? reanudar() : detener()))
  io.observe(lienzo)
  redimensionar()
  cuadro = requestAnimationFrame(bucle)

  let alPerder = () => {}
  const perdido = (ev) => {
    ev.preventDefault()
    detener()
    alPerder()
  }
  renderer.domElement.addEventListener('webglcontextlost', perdido)

  function destruir() {
    detener()
    obs.disconnect()
    io.disconnect()
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    renderer.domElement.removeEventListener('pointerdown', alBajar)
    renderer.domElement.removeEventListener('pointerup', alSoltar)
    renderer.domElement.removeEventListener('pointermove', alMover)
    renderer.domElement.removeEventListener('pointerleave', alSalir)
    renderer.domElement.removeEventListener('webglcontextlost', perdido)
    renderer.domElement.removeEventListener('wheel', alRueda, { capture: true })
    controles.dispose()
    escena.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      for (const m of ms) {
        m.map?.dispose()
        m.dispose()
      }
    })
    for (const m of [...Object.values(mat), ...Object.values(matPaquete), matHolo, matHoloMarco, matSombra, matZona, matAroEncima, ...porColor.values()]) m.dispose()
    for (const g of [...Object.values(geo), ...engranajeGeo.values()]) g.dispose()
    for (const x of texturas) x.dispose()
    entorno.dispose()
    pmrem.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }

  return {
    canvas: renderer.domElement,
    actualizar,
    elegir,
    seguir: (id) => (siguiendo = id),
    camara: camaraA,
    modo: modoA,
    pausar: (si) => (pausado = si),
    // "Nombres": desplegar o plegar los carteles de todas las estaciones
    carteles: (si) => (verCarteles = Boolean(si)),
    // marcar una estación desde afuera (la guía): aro gris y su cartel
    resaltar(id) {
      resaltadoEst = id || null
      pintarAros()
    },
    // celular: "Mover" deja que el dedo gire y acerque la cámara (si no, el dedo desplaza la página)
    explorar(si) {
      if (!tactil) return
      controles.enabled = controles.enableZoom = Boolean(si)
      renderer.domElement.style.touchAction = si ? 'none' : 'pan-y'
    },
    tema,
    redimensionar,
    // La vista se repintó: el canvas pasa al lienzo nuevo y los observadores lo siguen a él.
    montar(nuevo) {
      if (!nuevo || nuevo === lienzo) return
      obs.unobserve(lienzo)
      io.unobserve(lienzo)
      lienzo = nuevo
      lienzo.appendChild(renderer.domElement)
      obs.observe(lienzo)
      io.observe(lienzo)
      redimensionar()
      reanudar()
    },
    alPerderContexto: (fn) => (alPerder = fn),
    posicionEnPantalla(sel) {
      const obj = sel?.tipo === 'estacion' ? estaciones.get(sel.id)?.grupo : sel?.tipo === 'agente' ? figuras.get(sel.id)?.g : paquetes.get(sel?.id)?.malla
      if (!obj) return null
      const v = obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.4, 0)).project(camara)
      return { x: ((v.x + 1) / 2) * lienzo.clientWidth, y: ((1 - v.y) / 2) * lienzo.clientHeight }
    },
    destruir,
  }
}
