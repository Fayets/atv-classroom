import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TRAZOS_ISOTIPO } from '../marca/trazosIsotipo'
import { iniciales } from '../../utils/mensajes'

// El podio del Monday Flex en 3D: tres muñequitos con el buzo de ATV y la capucha puesta; en el hueco de la capucha va la
// foto de perfil de cada uno (sirve con cualquier foto: de cara, de cuerpo entero o de espaldas).
// Todo se modela acá, sin archivos externos. Se carga aparte (import dinámico) para no pesar en el resto de la app.

export const ANCHO = 6.6 // unidades que entran a lo ancho: tres columnas iguales, alineadas con los nombres de abajo
export const ALTO = 4.5
const PASO = ANCHO / 3
const LUGARES = {
  1: { x: 0, alto: 1.5, buzo: '#c22f22', logo: '#ffffff', cordon: '#f6f4f0', demora: 0.55 },
  2: { x: -PASO, alto: 1.0, buzo: '#ece5da', logo: '#c22f22', cordon: '#c22f22', demora: 0.3 },
  3: { x: PASO, alto: 0.65, buzo: '#6f665d', logo: '#f3f0e9', cordon: '#f6f4f0', demora: 0.05 },
}

const sale = (t) => 1 - (1 - t) ** 3
const entre = (t) => Math.min(1, Math.max(0, t))
function rebote(t) {
  const n = 7.5625
  const d = 2.75
  if (t < 1 / d) return n * t * t
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
  return n * (t -= 2.625 / d) * t + 0.984375
}

function lienzo(lado, dibujar) {
  const c = document.createElement('canvas')
  c.width = c.height = lado
  dibujar(c.getContext('2d'), lado)
  const textura = new THREE.CanvasTexture(c)
  textura.colorSpace = THREE.SRGBColorSpace
  textura.anisotropy = 8
  return textura
}

const fuente = () => getComputedStyle(document.body).fontFamily || 'sans-serif'

function texturaIniciales(nombre) {
  return lienzo(512, (g, l) => {
    g.fillStyle = '#37332f'
    g.fillRect(0, 0, l, l)
    g.fillStyle = '#f2eee8'
    g.font = `600 ${l * 0.36}px ${fuente()}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(iniciales(nombre), l / 2, l * 0.53)
  })
}

// La estampa del buzo: el isotipo de la marca y "ATV" abajo.
function texturaLogo(color) {
  return lienzo(512, (g, l) => {
    g.fillStyle = color
    g.save()
    const alto = l * 0.6
    const k = alto / 281
    g.translate(l / 2 - (205 * k) / 2, l * 0.03)
    g.scale(k, k)
    for (const d of TRAZOS_ISOTIPO) g.fill(new Path2D(d))
    g.restore()
    g.font = `800 ${l * 0.33}px ${fuente()}`
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.fillText('ATV', l / 2, l * 0.95)
  })
}

// La foto recortada al centro, igual que el avatar del chat.
function texturaFoto(url) {
  return new Promise((listo, fallo) => {
    const img = new Image()
    if (/^https?:/.test(url) && !url.startsWith(window.location.origin)) img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        listo(
          lienzo(512, (g, l) => {
            const lado = Math.min(img.naturalWidth, img.naturalHeight)
            g.imageSmoothingQuality = 'high'
            g.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, l, l)
          }),
        )
      } catch (e) {
        fallo(e)
      }
    }
    img.onerror = fallo
    img.src = url
  })
}

const malla = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

function copa(oro) {
  const g = new THREE.Group()
  const perfil = [[0, 0], [0.15, 0], [0.15, 0.05], [0.05, 0.09], [0.04, 0.17], [0.1, 0.22], [0.18, 0.33], [0.2, 0.48], [0.17, 0.48], [0.14, 0.34], [0, 0.26]]
  g.add(malla(new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 40), oro))
  for (const lado of [-1, 1]) {
    const asa = malla(new THREE.TorusGeometry(0.085, 0.02, 12, 28), oro, lado * 0.2, 0.37, 0)
    g.add(asa)
  }
  return g
}

function muneco(puesto, textura) {
  const l = LUGARES[puesto]
  const tela = new THREE.MeshStandardMaterial({ color: l.buzo, roughness: 0.72 })
  const pantalon = new THREE.MeshStandardMaterial({ color: '#24211f', roughness: 0.8 })
  const zapa = new THREE.MeshStandardMaterial({ color: '#f6f4f0', roughness: 0.45 })
  const cordon = new THREE.MeshStandardMaterial({ color: l.cordon, roughness: 0.6 })
  const oro = new THREE.MeshStandardMaterial({ color: '#d99a1c', roughness: 0.34, metalness: 0.75 })

  const g = new THREE.Group()
  for (const lado of [-1, 1]) {
    g.add(malla(new THREE.CapsuleGeometry(0.155, 0.22, 8, 24), pantalon, lado * 0.18, 0.34, 0))
    const pie = malla(new THREE.SphereGeometry(0.19, 32, 20), zapa, lado * 0.19, 0.11, 0.07)
    pie.scale.set(0.88, 0.6, 1.3)
    g.add(pie)
  }

  const cuerpo = new THREE.Group()
  cuerpo.position.y = 0.46
  const torso = [[0, 0], [0.34, 0], [0.4, 0.05], [0.42, 0.16], [0.41, 0.34], [0.36, 0.54], [0.27, 0.7], [0.14, 0.8], [0, 0.82]]
  const curva = new THREE.SplineCurve(torso.map(([x, y]) => new THREE.Vector2(x, y)))
  const panza = malla(new THREE.LatheGeometry(curva.getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 48), tela)
  panza.scale.z = 0.86
  cuerpo.add(panza)
  const bolsillo = malla(new RoundedBoxGeometry(0.42, 0.15, 0.1, 5, 0.05), tela, 0, 0.13, 0.325)
  cuerpo.add(bolsillo)
  // El logo va pegado a la tela: cada punto de la estampa se apoya sobre la curva del torso.
  const puntos = curva.getPoints(120)
  const radioEn = (y) => {
    const i = puntos.findIndex((p) => p.y >= y && p.x > 0.1)
    return puntos[i < 0 ? puntos.length - 1 : i].x
  }
  const estampa = new THREE.PlaneGeometry(0.36, 0.36, 24, 24)
  const pe = estampa.attributes.position
  for (let i = 0; i < pe.count; i += 1) {
    const y = pe.getY(i) + 0.405
    const radio = radioEn(y)
    pe.setXYZ(i, pe.getX(i), y, Math.sqrt(Math.max(0, radio ** 2 - pe.getX(i) ** 2)) * 0.86 + 0.008)
  }
  estampa.computeVertexNormals()
  const logo = new THREE.Mesh(estampa, new THREE.MeshStandardMaterial({ map: texturaLogo(l.logo), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }))
  logo.receiveShadow = true
  cuerpo.add(logo)
  g.add(cuerpo)

  const brazos = {}
  for (const lado of [-1, 1]) {
    const hombro = new THREE.Group()
    hombro.position.set(lado * 0.31, 0.58, 0)
    hombro.add(malla(new THREE.CapsuleGeometry(0.125, 0.3, 8, 24), tela, 0, -0.2, 0))
    hombro.add(malla(new THREE.TorusGeometry(0.1, 0.035, 12, 28).rotateX(Math.PI / 2), tela, 0, -0.39, 0))
    hombro.add(malla(new THREE.SphereGeometry(0.125, 28, 20), zapa, 0, -0.47, 0))
    cuerpo.add(hombro)
    brazos[lado] = hombro
  }
  const pose = { 1: [-2.45, 2.3], 2: [-0.45, 2.35], 3: [-2.2, 0.5] }[puesto]
  brazos[-1].rotation.z = pose[0]
  brazos[1].rotation.z = pose[1]
  if (puesto === 1) {
    const trofeo = copa(oro)
    trofeo.position.y = -0.54
    trofeo.rotation.z = Math.PI
    trofeo.scale.setScalar(1.15)
    brazos[1].add(trofeo)
  }

  // La cabeza: capucha con la foto en el hueco, apenas curvada para que siga la forma.
  const R = 0.6
  const cabeza = new THREE.Group()
  cabeza.position.y = 1.72
  const capucha = malla(new THREE.SphereGeometry(R, 56, 40), tela)
  capucha.scale.set(1.04, 1.02, 0.98)
  cabeza.add(capucha)
  const punta = malla(new THREE.SphereGeometry(0.26, 32, 24), tela, 0, 0.38, -0.32)
  cabeza.add(punta)
  const r = 0.47
  const cara = new THREE.RingGeometry(0, r, 72, 18)
  const pos = cara.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const d2 = pos.getX(i) ** 2 + pos.getY(i) ** 2
    pos.setZ(i, Math.sqrt(1.05 ** 2 - d2) - 1.05 + 0.6)
  }
  cara.computeVertexNormals()
  const foto = new THREE.Mesh(cara, new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }))
  cabeza.add(foto)
  cabeza.add(malla(new THREE.TorusGeometry(r + 0.015, 0.075, 24, 80), tela, 0, 0, 0.465))
  for (const lado of [-1, 1]) {
    const hilo = malla(new THREE.CapsuleGeometry(0.018, 0.13, 4, 10), cordon, lado * 0.2, -0.56, 0.45)
    hilo.rotation.z = lado * 0.12
    cabeza.add(hilo)
  }
  g.add(cabeza)
  g.scale.setScalar(0.98)
  return { grupo: g, cuerpo, cabeza, brazos, foto, pose }
}

/** Monta el podio en el canvas. `gente` = [{puesto, nombre, foto_url}]. Devuelve una función que lo desmonta. */
export function montarPodio(canvas, gente, { quieto = false } = {}) {
  const render = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFShadowMap
  render.toneMapping = THREE.NeutralToneMapping
  render.toneMappingExposure = 0.86

  const escena = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(render)
  const sala = new RoomEnvironment()
  const entorno = pmrem.fromScene(sala, 0.04)
  escena.environment = entorno.texture
  escena.environmentIntensity = 0.55

  const camara = new THREE.PerspectiveCamera(24, ANCHO / ALTO, 0.1, 60)
  // A esta distancia el ancho del cuadro es ANCHO justo en el frente de los bloques.
  const dist = ALTO / 2 / Math.tan(THREE.MathUtils.degToRad(12)) + 0.7
  camara.position.set(0, ALTO / 2 + 0.7, dist)
  camara.lookAt(0, ALTO / 2 - 0.1, 0)

  const sol = new THREE.DirectionalLight('#fff4e6', 2.1)
  sol.position.set(-3.5, 7.5, 6)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 })
  sol.shadow.bias = -0.0004
  sol.shadow.normalBias = 0.02
  sol.shadow.radius = 5
  escena.add(sol)
  const contra = new THREE.DirectionalLight('#ffd9cf', 1.1)
  contra.position.set(4, 4, -5)
  escena.add(contra)

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.ShadowMaterial({ opacity: 0.22 }))
  piso.rotation.x = -Math.PI / 2
  piso.receiveShadow = true
  escena.add(piso)

  const bloque = new THREE.MeshStandardMaterial({ roughness: 0.6 })
  const pintarModo = () => {
    const oscuro = document.documentElement.dataset.modo === 'azul'
    bloque.color.set(oscuro ? '#46413c' : '#e4dccf')
    piso.material.opacity = oscuro ? 0.4 : 0.16
  }
  pintarModo()

  let vivo = true
  const piezas = gente.map((p) => {
    const l = LUGARES[p.puesto]
    const base = new THREE.Group()
    base.position.x = l.x
    const caja = malla(new RoundedBoxGeometry(PASO * 0.93, l.alto, 1.6, 6, 0.09), bloque, 0, l.alto / 2, 0)
    base.add(caja)
    const numero = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({
        transparent: true,
        toneMapped: false,
        map: lienzo(256, (g, lado) => {
          g.fillStyle = p.puesto === 1 ? '#dd5245' : '#9a9085'
          g.font = `700 ${lado * 0.86}px ${fuente()}`
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.fillText(String(p.puesto), lado / 2, lado * 0.54)
        }),
      }),
    )
    numero.position.set(0, l.alto / 2, 0.806)
    base.add(numero)
    escena.add(base)

    const m = muneco(p.puesto, texturaIniciales(p.nombre))
    m.grupo.position.set(l.x, l.alto, 0.05)
    escena.add(m.grupo)
    if (p.foto_url) {
      texturaFoto(p.foto_url)
        .then((t) => {
          if (!vivo) return t.dispose()
          m.foto.material.map.dispose()
          m.foto.material.map = t
          m.foto.material.needsUpdate = true
          if (quieto) dibujar(99)
        })
        .catch(() => {}) // la foto no cargó: quedan las iniciales
    }
    return { ...m, ...l, puesto: p.puesto, base }
  })

  // Papelitos para el primero, una sola vez al entrar.
  const N = quieto ? 0 : 80
  const papeles = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.12), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), Math.max(N, 1))
  papeles.visible = false
  papeles.frustumCulled = false
  const datos = Array.from({ length: N }, (_, i) => {
    papeles.setColorAt(i, new THREE.Color(['#dd5245', '#f2eee8', '#e3b23c', '#a3988b'][i % 4]))
    const a = Math.random() * Math.PI * 2
    return { vx: Math.cos(a) * (0.5 + Math.random() * 1.3), vz: Math.sin(a) * 0.7, vy: 1.6 + Math.random() * 1.9, giro: 3 + Math.random() * 6, fase: Math.random() * 6 }
  })
  escena.add(papeles)
  const guia = new THREE.Object3D()

  const mira = { x: 0, y: 0, ax: 0, ay: 0 }
  function dibujar(t) {
    mira.ax += (mira.x - mira.ax) * 0.06
    mira.ay += (mira.y - mira.ay) * 0.06
    for (const p of piezas) {
      const sube = quieto ? 1 : sale(entre((t - p.demora) / 0.55))
      p.base.scale.y = Math.max(0.001, sube)
      const cae = quieto ? 1 : entre((t - p.demora - 0.3) / 0.85)
      p.grupo.visible = cae > 0
      p.grupo.position.y = p.alto * sube + (1 - rebote(cae)) * 2.4
      if (quieto) continue
      const w = t * 1.9 + p.puesto * 1.7
      // El primero salta cada tanto; los otros dos respiran y saludan.
      const ciclo = (t - 3) % 5
      const salto = p.puesto === 1 && t > 3 && ciclo < 0.9 ? Math.abs(Math.sin((ciclo / 0.9) * Math.PI * 2)) * 0.2 : 0
      p.grupo.position.y += salto
      p.cuerpo.scale.y = 1 + Math.sin(w) * 0.012
      p.cabeza.position.y = 1.72 + Math.sin(w) * 0.012
      p.cabeza.rotation.set(mira.ay * 0.16, mira.ax * 0.3 + Math.sin(w * 0.5) * 0.05, Math.sin(w * 0.6) * 0.035)
      p.brazos[-1].rotation.z = p.pose[0] + Math.sin(w) * 0.06
      p.brazos[1].rotation.z = p.pose[1] + (p.puesto === 2 ? Math.sin(t * 5) * 0.22 * (0.5 + 0.5 * Math.sin(t * 0.8)) : Math.sin(w + 1) * 0.06)
    }
    const tp = t - 1.55
    papeles.visible = N > 0 && tp > 0 && tp < 3.2
    if (papeles.visible) {
      datos.forEach((d, i) => {
        const freno = (1 - Math.exp(-1.6 * tp)) / 1.6
        guia.position.set(d.vx * freno * 1.5 + Math.sin(tp * 3 + d.fase) * 0.06, 3.6 + d.vy * freno - 0.62 * tp * tp, 0.5 + d.vz * freno)
        guia.rotation.set(tp * d.giro, tp * d.giro * 0.7, d.fase)
        guia.scale.setScalar(entre((3.2 - tp) / 0.8))
        guia.updateMatrix()
        papeles.setMatrixAt(i, guia.matrix)
      })
      papeles.instanceMatrix.needsUpdate = true
    }
    render.render(escena, camara)
  }

  // Solo se anima mientras se ve: fuera de pantalla o con la pestaña oculta no gasta nada.
  let cuadro = 0
  let reloj = 0
  let ultimo = 0
  let aLaVista = true
  const paso = (ahora) => {
    reloj += Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0)
    ultimo = ahora
    dibujar(reloj)
    cuadro = requestAnimationFrame(paso)
  }
  const revisar = () => {
    cancelAnimationFrame(cuadro)
    cuadro = 0
    ultimo = 0
    if (vivo && !quieto && aLaVista && !document.hidden) cuadro = requestAnimationFrame(paso)
  }
  const medir = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    render.setSize(w, h, false)
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    dibujar(quieto ? 99 : reloj)
  }
  const tamano = new ResizeObserver(medir)
  tamano.observe(canvas)
  const vista = new IntersectionObserver(([e]) => {
    aLaVista = e.isIntersecting
    revisar()
  })
  vista.observe(canvas)
  const modo = new MutationObserver(() => {
    pintarModo()
    dibujar(quieto ? 99 : reloj)
  })
  modo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-modo'] })
  const mover = (e) => {
    const c = canvas.getBoundingClientRect()
    mira.x = Math.max(-1, Math.min(1, (e.clientX - c.left - c.width / 2) / c.width))
    mira.y = Math.max(-1, Math.min(1, (e.clientY - c.top - c.height / 2) / c.height))
  }
  if (!quieto) window.addEventListener('pointermove', mover, { passive: true })
  document.addEventListener('visibilitychange', revisar)
  medir()
  revisar()

  return () => {
    vivo = false
    cancelAnimationFrame(cuadro)
    tamano.disconnect()
    vista.disconnect()
    modo.disconnect()
    window.removeEventListener('pointermove', mover)
    document.removeEventListener('visibilitychange', revisar)
    escena.traverse((o) => {
      o.geometry?.dispose()
      for (const m of [o.material].flat()) {
        m?.map?.dispose()
        m?.dispose()
      }
    })
    sala.dispose()
    entorno.dispose()
    pmrem.dispose()
    render.dispose()
  }
}
