// Materiales, formas y texturas compartidas de la oficina, con un juego para el tema claro y otro para el oscuro
// (diseñados por separado, no es invertir colores). Cambiar de tema cambia los colores de los materiales existentes:
// no se rearma nada y no se pierde el estado.
import * as THREE from 'three'
import { RoundedBoxGeometry } from '/ui/vendor/three/addons/geometries/RoundedBoxGeometry.js'

export const FUENTE = (() => {
  try {
    return getComputedStyle(document.body).fontFamily || 'Helvetica, Arial, sans-serif'
  } catch {
    return 'Helvetica, Arial, sans-serif'
  }
})()
export const ROJO = 0xc0392b

// Claro: maqueta de día. Hueso y marfil, roble claro, carbón en los cortes y en el mobiliario fino.
// Oscuro: la misma oficina de noche. Pisos de grafito, nogal, luz cálida de lámparas y pantallas encendidas.
const TEMAS = {
  claro: {
    fondo: 0xe8e2d7, piso: 0xeee8de, pisoLinea: 'rgba(70,52,34,0.055)', pisoBorde: 'rgba(70,52,34,0.10)', losa: 0x2b2826, pared: 0xfaf7f2, corte: 0x2a2725,
    madera: 0xd8c6ab, maderaOsc: 0xb89f7e, metal: 0x2f2c29, metalClaro: 0x8f877c, tapizado: 0x3b3733, tapizadoClaro: 0xd9d0c2,
    alfombra: 0xe7e0d4, alfombraBorde: 0xe2dace, vidrio: 0xd7e3e8, vidrioOpac: 0.16, marco: 0x9d968c, carcasa: 0x1d1b1a, piedra: 0xefe9df,
    hoja: 0x58784f, hoja2: 0x6f8c5f, maceta: 0xe6dfd3, papel: 0xfbf9f4, luzPozo: 0.0, hemi: [0xfff6ea, 0x8a8070, 0.75], sol: [0xfff1de, 2.6], contra: [0xe6ecf5, 0.55],
    entorno: 0.42, exposicion: 1.0, sombra: 0.2, pantallaApagada: 0x262422, maderaEjec: 0x4a3828, cuero: 0x2a2624,
  },
  oscuro: {
    fondo: 0x141312, piso: 0x2b2926, pisoLinea: 'rgba(255,240,220,0.035)', pisoBorde: 'rgba(255,240,220,0.06)', losa: 0x0b0a0a, pared: 0x3a3632, corte: 0x121110,
    madera: 0x6e5a45, maderaOsc: 0x54442f, metal: 0x1c1a18, metalClaro: 0x6e675e, tapizado: 0x262321, tapizadoClaro: 0x4a443d,
    alfombra: 0x312e2a, alfombraBorde: 0x3b3733, vidrio: 0x9fb2bb, vidrioOpac: 0.12, marco: 0x5c574f, carcasa: 0x0e0d0c, piedra: 0x494440,
    hoja: 0x3f5a3a, hoja2: 0x4f6b45, maceta: 0x5a534b, papel: 0xe9e4da, luzPozo: 1.0, hemi: [0xffe6c8, 0x1a1714, 0.55], sol: [0xffe2c0, 1.15], contra: [0x9fb4d8, 0.35],
    entorno: 0.22, exposicion: 1.08, sombra: 0.42, pantallaApagada: 0x0c0b0b, maderaEjec: 0x3b2c20, cuero: 0x1c1918,
  },
}
export const temaDe = (osc) => TEMAS[osc ? 'oscuro' : 'claro']

export function crearPaleta(renderer, oscuro) {
  const texturas = []
  const anis = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const mat = {
    piso: std({ roughness: 0.82 }),
    losa: std({ roughness: 0.6 }),
    pared: std({ roughness: 0.9 }),
    corte: std({ roughness: 0.7 }),
    madera: std({ roughness: 0.55 }),
    maderaOsc: std({ roughness: 0.5 }),
    metal: std({ roughness: 0.35, metalness: 0.6 }),
    metalClaro: std({ roughness: 0.3, metalness: 0.7 }),
    tapizado: std({ roughness: 0.85 }),
    tapizadoClaro: std({ roughness: 0.85 }),
    alfombra: std({ roughness: 1 }),
    alfombraBorde: std({ roughness: 1 }),
    vidrio: new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0.1, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    marco: std({ roughness: 0.4, metalness: 0.5 }),
    carcasa: std({ roughness: 0.35, metalness: 0.3 }),
    piedra: std({ roughness: 0.45 }),
    hoja: std({ roughness: 0.75, flatShading: false }),
    hoja2: std({ roughness: 0.75 }),
    maceta: std({ roughness: 0.6 }),
    papel: std({ roughness: 0.8 }),
    // figuras (los personajes de siempre: cerámica clara y cara de vidrio negro)
    hueso: new THREE.MeshPhysicalMaterial({ color: 0xf2eee6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }),
    cara: new THREE.MeshPhysicalMaterial({ color: 0x141312, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    oscuro: std({ color: 0x2a2826, roughness: 0.4, metalness: 0.4 }),
    rojo: std({ color: ROJO, roughness: 0.4, emissive: ROJO, emissiveIntensity: 0.25 }),
    rojoLuz: new THREE.MeshBasicMaterial({ color: 0xd8432f, toneMapped: false }),
    luz: new THREE.MeshBasicMaterial({ color: 0xfff1dc, toneMapped: false }),
    lampara: std({ color: 0xfff4e2, emissive: 0xffe2b5, emissiveIntensity: 0 }),
    pantallaApagada: std({ roughness: 0.2, metalness: 0.4 }),
    // la oficina del dueño: nogal oscuro y cuero
    maderaEjec: std({ roughness: 0.42 }),
    cuero: new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
    // carpetas y hojas que viajan (los "paquetes" de la máquina)
    docTrabaja: std({ color: 0xfff6e8, emissive: 0xffdcae, emissiveIntensity: 0.55, roughness: 0.5 }),
    docFila: std({ color: 0xbdb5a8, roughness: 0.7 }),
    docEspera: std({ color: ROJO, emissive: ROJO, emissiveIntensity: 0.35, roughness: 0.45 }),
    docListo: std({ color: 0xfbf9f4, roughness: 0.8 }),
    docRechazado: std({ color: 0x6a655e, roughness: 0.7 }),
    docRevision: std({ color: 0xe5d6b8, emissive: 0x7a5a2a, emissiveIntensity: 0.25, roughness: 0.6 }),
    docJuan: std({ color: 0xf6efe4, emissive: 0xb33a2a, emissiveIntensity: 0.3, roughness: 0.5 }),
  }
  const geo = {
    caja: new THREE.BoxGeometry(1, 1, 1),
    cajaR: new RoundedBoxGeometry(1, 1, 1, 2, 0.06),
    cil: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
    cilFino: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    esfera: new THREE.SphereGeometry(0.5, 18, 12),
    plano: new THREE.PlaneGeometry(1, 1),
    planoPiso: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    // muebles
    tapa: new RoundedBoxGeometry(1, 1, 1, 2, 0.02),
    asiento: new RoundedBoxGeometry(0.4, 0.07, 0.38, 2, 0.03),
    respaldo: new RoundedBoxGeometry(0.4, 0.36, 0.06, 2, 0.03),
    pieSilla: new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8),
    baseSilla: new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20),
    monitor: new RoundedBoxGeometry(0.56, 0.33, 0.025, 2, 0.008),
    pantalla: new THREE.PlaneGeometry(0.52, 0.29),
    pieMonitor: new THREE.BoxGeometry(0.04, 0.12, 0.03),
    baseMonitor: new RoundedBoxGeometry(0.18, 0.012, 0.11, 1, 0.005),
    teclado: new RoundedBoxGeometry(0.3, 0.012, 0.1, 1, 0.004),
    lampara: new THREE.CylinderGeometry(0.06, 0.08, 0.05, 16),
    brazoLampara: new THREE.CylinderGeometry(0.007, 0.007, 0.32, 6),
    maceta: new THREE.CylinderGeometry(0.2, 0.15, 0.38, 20),
    macetaChica: new THREE.CylinderGeometry(0.09, 0.07, 0.14, 16),
    follaje: new THREE.IcosahedronGeometry(0.5, 2),
    // documentos
    carpeta: new RoundedBoxGeometry(0.26, 0.022, 0.2, 1, 0.006),
    hoja: new THREE.BoxGeometry(0.22, 0.006, 0.29),
    tarjeta: new RoundedBoxGeometry(0.22, 0.16, 0.018, 1, 0.006),
    // figuras
    cuerpo: new THREE.CapsuleGeometry(0.15, 0.24, 8, 20),
    pecho: new THREE.CircleGeometry(0.034, 20),
    cuello: new THREE.CylinderGeometry(0.05, 0.06, 0.08, 14),
    cabeza: new THREE.SphereGeometry(0.17, 32, 22),
    cara: new THREE.SphereGeometry(0.174, 32, 16, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.27, Math.PI * 0.4),
    ojo: new THREE.CapsuleGeometry(0.019, 0.032, 4, 10),
    oreja: new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16),
    brazo: new THREE.CapsuleGeometry(0.042, 0.19, 5, 12),
    mano: new THREE.SphereGeometry(0.05, 14, 10),
    alfiler: new THREE.ConeGeometry(0.05, 0.12, 14),
    alfilerCabeza: new THREE.SphereGeometry(0.06, 16, 12),
    aro: new THREE.TorusGeometry(0.5, 0.012, 6, 64),
    sombra: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    // comunicación
    punto: new THREE.SphereGeometry(0.022, 8, 6),
    pulso: new THREE.SphereGeometry(0.045, 10, 8),
  }
  geo.aro.rotateX(Math.PI / 2)

  // ---------- texturas dibujadas (canvas) ----------
  const canvasTex = (w, h, dibujar, repetir = false) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = anis
    if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.userData.dibujar = (...a) => {
      dibujar(c.getContext('2d'), c.width, c.height, ...a)
      t.needsUpdate = true
    }
    texturas.push(t)
    return t
  }
  // el piso: baldosas grandes de piedra apenas marcadas (se repite)
  const texPiso = canvasTex(512, 512, (x, W, H, osc) => {
    const p = temaDe(osc)
    x.fillStyle = '#' + new THREE.Color(p.piso).getHexString()
    x.fillRect(0, 0, W, H)
    x.strokeStyle = p.pisoLinea
    x.lineWidth = 2
    for (let i = 0; i <= 2; i++) {
      x.beginPath()
      x.moveTo(0, (i * H) / 2)
      x.lineTo(W, (i * H) / 2)
      x.moveTo((i * W) / 2, 0)
      x.lineTo((i * W) / 2, H)
      x.stroke()
    }
  }, true)
  mat.piso.map = texPiso
  // sombra de contacto (mancha suave)
  const texSombra = canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(0,0,0,0.42)')
    g.addColorStop(0.55, 'rgba(0,0,0,0.14)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    x.clearRect(0, 0, 128, 128)
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
  })
  texSombra.userData.dibujar()
  mat.sombra = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, toneMapped: false })
  // pozo de luz cálida en el piso (lámparas y salas activas): luz "pintada", más barata que una luz real
  const texPozo = canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,214,160,0.55)')
    g.addColorStop(0.5, 'rgba(255,200,140,0.18)')
    g.addColorStop(1, 'rgba(255,200,140,0)')
    x.clearRect(0, 0, 128, 128)
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
  })
  texPozo.userData.dibujar()
  mat.pozo = new THREE.MeshBasicMaterial({ map: texPozo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 })
  // pantalla de trabajo: renglones abstractos que suben (sin texto); se tiñe con el color del área
  const texRenglones = canvasTex(128, 256, (x, W, H) => {
    x.fillStyle = '#0f1013'
    x.fillRect(0, 0, W, H)
    let y = 8
    let i = 0
    while (y < H - 6) {
      const largo = 20 + ((i * 37) % 70)
      x.fillStyle = i % 5 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.38)'
      x.fillRect(12 + (i % 3 === 0 ? 0 : 10), y, largo, i % 5 === 0 ? 6 : 4)
      y += i % 5 === 4 ? 16 : 11
      i++
    }
  }, true)
  texRenglones.userData.dibujar()
  // pantalla en espera: un gráfico quieto y apagado (barras y una línea)
  const texReposo = canvasTex(256, 144, (x, W, H) => {
    x.fillStyle = '#16171a'
    x.fillRect(0, 0, W, H)
    x.fillStyle = 'rgba(255,255,255,0.12)'
    for (let i = 0; i < 8; i++) x.fillRect(24 + i * 27, H - 20 - ((i * 23) % 60) - 18, 14, ((i * 23) % 60) + 18)
    x.strokeStyle = 'rgba(255,255,255,0.22)'
    x.lineWidth = 3
    x.beginPath()
    for (let i = 0; i < 9; i++) x[i ? 'lineTo' : 'moveTo'](18 + i * 27, 50 + Math.sin(i * 0.9) * 16)
    x.stroke()
  })
  texReposo.userData.dibujar()

  // pantalla de "te necesita": la franja roja arriba y una hoja esperando
  const texPide = canvasTex(256, 144, (x, W, H) => {
    x.fillStyle = '#17151a'
    x.fillRect(0, 0, W, H)
    x.fillStyle = '#c0392b'
    x.fillRect(0, 0, W, 22)
    x.fillStyle = 'rgba(255,255,255,0.9)'
    x.fillRect(14, 8, 60, 6)
    x.fillStyle = 'rgba(255,255,255,0.8)'
    x.beginPath()
    x.roundRect(98, 38, 60, 78, 6)
    x.fill()
    x.fillStyle = 'rgba(30,28,26,0.45)'
    for (let i = 0; i < 5; i++) x.fillRect(108, 52 + i * 11, i === 4 ? 22 : 40, 4)
  })
  texPide.userData.dibujar()
  const pantallaPide = new THREE.MeshBasicMaterial({ map: texPide, toneMapped: false })

  const porColor = new Map()
  const blanco = new THREE.Color(0xffffff)
  /** Un material teñido con el color de un área (se crea una vez por color). */
  function teñido(clave, hex, crear) {
    const k = `${clave}:${hex}`
    if (!porColor.has(k)) porColor.set(k, crear(new THREE.Color(hex)))
    return porColor.get(k)
  }
  const pantallaTrabajo = (hex) => teñido('pantalla', hex || '#f0e6d6', (c) => new THREE.MeshBasicMaterial({ map: texRenglones, color: c.clone().lerp(blanco, 0.55), toneMapped: false }))
  const pantallaReposo = new THREE.MeshBasicMaterial({ map: texReposo, color: 0xffffff, toneMapped: false })
  const acento = (hex) => teñido('acento', hex, (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }))
  // el filo de la alfombra de un área: su color, apagado hacia el gris cálido (acento sutil, no un borde de neón)
  const filo = (hex) => teñido('filo', hex, (c) => new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(0xb8b0a4), 0.45), roughness: 0.9 }))
  const acentoLuz = (hex) => teñido('luz', hex, (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))

  let temaActual = null
  function tema(osc) {
    temaActual = osc
    const p = temaDe(osc)
    for (const k of ['piso', 'losa', 'pared', 'corte', 'madera', 'maderaOsc', 'metal', 'metalClaro', 'tapizado', 'tapizadoClaro', 'alfombra', 'alfombraBorde', 'marco', 'carcasa', 'piedra', 'hoja', 'hoja2', 'maceta', 'papel', 'pantallaApagada', 'maderaEjec', 'cuero']) mat[k].color.setHex(k === 'piso' ? 0xffffff : p[k])
    mat.vidrio.color.setHex(p.vidrio)
    mat.vidrio.opacity = p.vidrioOpac
    mat.docListo.color.setHex(p.papel)
    mat.sombra.opacity = osc ? 1 : 0.8
    texPiso.userData.dibujar(osc)
    // de noche las pantallas y las lámparas pesan más
    pantallaReposo.color.setScalar(osc ? 0.85 : 1)
    mat.pozo.opacity = osc ? 0.95 : 0.4
    mat.lampara.emissiveIntensity = osc ? 1.4 : 0.6
  }
  tema(oscuro)

  function destruir() {
    for (const m of [...Object.values(mat), ...porColor.values(), pantallaReposo, pantallaPide]) m.dispose()
    for (const g of Object.values(geo)) g.dispose()
    for (const t of texturas) t.dispose()
  }
  return { mat, geo, tema, temaActual: () => temaActual, canvasTex, texRenglones, pantallaTrabajo, pantallaReposo, pantallaPide, acento, filo, acentoLuz, teñido, texturas, destruir }
}
