// Las salas de la oficina. Cada una se arma con los muebles compartidos (lote) y devuelve lo que la escena necesita:
// dónde se enganchan las líneas de comunicación (ancla), dónde se apoyan sus documentos (lugarDoc), su cartel, su marco
// de selección, lo que se toca (un volumen invisible: más fácil de acertar que un mueble) y cómo se actualiza con el
// modelo real (actualizar) y cómo se mueve (animar).
//
//   juan      Sala de inteligencia de Juan IA: un cerebro 3D que flota sobre un pedestal, el logo oficial y dos pantallas
//             (lo que analiza y lo que propuso). Se enciende solo mientras Juan procesa una consulta de verdad.
//   coord     Mesa central del Asistente: escritorio curvo, el Asistente en el medio (mira al área a la que repartió) y
//             un tótem con cuántas cosas repartió hoy. Los pedidos nuevos llegan a su mesa y salen hacia los puestos.
//   area      Un departamento: alfombra con un filo del color del área, escritorios enfrentados, pantallas y su placa.
//   control   Esperan tu OK: la oficina del dueño. Escritorio con dos monitores, su sillón, la bandeja con una carpeta roja
//             por pedido pendiente y la pantalla de pared ("Todo al día" o cuántas decisiones esperan).
//   salida    Entregables: estantería con lo entregado hoy y un mostrador con el contador.
//   roadmap   Sala del Roadmap: la pizarra con los hitos del proyecto en marcha (los datos del Roadmap de la app).
//   relleno   Rincón de descanso (sillones y plantas) donde la grilla queda libre. No es una estación.
import * as THREE from 'three'
import { MEDIDA, puestosDe } from './plano.js'
import { FUENTE } from './paleta.js'
import { crearCerebro } from './cerebro.js'
import { en } from './construccion.js'
// los carteles de las salas del fondo van por encima de la pared alta (1,55): así no tapan logos, pantallas ni pizarra
const ALTO_CARTEL_FONDO = 2.0
/** Cartel de una sala del fondo: arriba de la pared; si de cerca no entra en cuadro, a la altura de antes (yBaja). */
function anclarArriba(cartel, x, zp, yBaja, extra = 0, xBaja = x) {
  const arriba = new THREE.Vector3(x, ALTO_CARTEL_FONDO + extra, zp + 0.05)
  cartel.userData.anclas = { arriba, abajo: new THREE.Vector3(xBaja, yBaja, zp + 0.2), pared: new THREE.Vector3(x, MEDIDA.paredAlta + 0.05, zp) }
  cartel.position.copy(arriba)
}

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
  return s
}
function geoMarco(w, d, grosor, r) {
  const s = rectRedondeado(w, d, r)
  s.holes.push(rectRedondeado(w - grosor * 2, d - grosor * 2, Math.max(0.02, r - grosor)))
  return new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2)
}
function geoPlaca(w, d, r) {
  return new THREE.ShapeGeometry(rectRedondeado(w, d, r), 6).rotateX(-Math.PI / 2)
}

export function crearSalas(ctx) {
  const { P, M, carteles, plano, renderer } = ctx
  const { mat, geo } = P
  const matProxy = new THREE.MeshBasicMaterial({ visible: false })
  const matEncima = new THREE.MeshBasicMaterial({ color: 0x8a857d, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })
  const anis = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const zPared = -plano.fondo / 2 + 0.16 // la cara de adentro de la pared del fondo

  // ---------- piezas dibujadas ----------
  /** Una pantalla con un número grande (aprobaciones, entregables, Asistente): se redibuja solo si cambia. */
  function pantallaNumero(sala, ancho, alto) {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = Math.round((512 * alto) / ancho)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anis
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    sala.desechar.push(m.geometry, m.material, tex)
    let firma = ''
    m.userData.dibujar = (n, texto, alerta) => {
      const f = `${n}|${texto}|${alerta}`
      if (f === firma) return
      firma = f
      const x = c.getContext('2d')
      const W = c.width
      const H = c.height
      const g = x.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, alerta ? '#3a1410' : '#25231f')
      g.addColorStop(1, alerta ? '#1f0907' : '#141311')
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillStyle = alerta ? '#ff6b55' : '#f3efe6'
      x.font = `700 ${Math.round(H * 0.46)}px ${FUENTE}`
      x.fillText(String(n), W / 2, H * 0.42)
      x.fillStyle = alerta ? 'rgba(255, 200, 190, 0.85)' : 'rgba(243, 239, 230, 0.62)'
      x.font = `600 ${Math.round(H * 0.13)}px ${FUENTE}`
      x.fillText(texto, W / 2, H * 0.8)
      tex.needsUpdate = true
    }
    return m
  }
  /** Una pantalla que se dibuja con texto (canvas): se redibuja solo si cambia lo que muestra (firma). */
  function pantallaTexto(sala, ancho, alto, geom = null) {
    const c = document.createElement('canvas')
    c.width = 640
    c.height = Math.round((640 * alto) / ancho)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anis
    const m = new THREE.Mesh(geom ?? new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    sala.desechar.push(m.material, tex)
    if (!geom) sala.desechar.push(m.geometry)
    let firma = ''
    m.userData.dibujar = (f, fn) => {
      if (f === firma) return
      firma = f
      fn(c.getContext('2d'), c.width, c.height)
      tex.needsUpdate = true
    }
    return m
  }
  // piezas de dibujo de las pantallas (todas oscuras: son equipos, no papel)
  function fondoPantalla(x, W, H, alerta) {
    const g = x.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, alerta ? '#341310' : '#22201d')
    g.addColorStop(1, alerta ? '#1c0907' : '#121110')
    x.fillStyle = g
    x.fillRect(0, 0, W, H)
  }
  /** Rótulo chico arriba a la izquierda; a la derecha, un estado con un punto rojo (si hay). */
  function rotulo(x, texto, W, estado, punto) {
    const H = x.canvas.height
    const t = Math.round(H * 0.075)
    x.textBaseline = 'alphabetic'
    x.textAlign = 'left'
    x.fillStyle = 'rgba(243, 239, 230, 0.55)'
    x.font = `700 ${t}px ${FUENTE}`
    x.fillText(texto.toUpperCase(), W * 0.07, H * 0.17)
    if (!estado) return
    x.textAlign = 'right'
    x.fillStyle = '#ff7a66'
    x.fillText(estado, W * 0.93, H * 0.17)
    if (punto) {
      x.beginPath()
      x.arc(W * 0.93 - x.measureText(estado).width - t * 0.7, H * 0.17 - t * 0.35, t * 0.28, 0, Math.PI * 2)
      x.fill()
    }
  }
  /** Texto que entra en un ancho: si no, se corta con "…". */
  function recortar(x, s, ancho) {
    if (x.measureText(s).width <= ancho) return s
    let t = s
    while (t.length > 1 && x.measureText(`${t}…`).width > ancho) t = t.slice(0, -1)
    return `${t.trimEnd()}…`
  }
  /** Una lista de renglones con viñeta roja, desde y0, hasta "max" renglones. */
  function lista(x, items, W, H, y0, max) {
    const t = Math.round(H * 0.085)
    x.font = `500 ${t}px ${FUENTE}`
    x.textAlign = 'left'
    x.textBaseline = 'middle'
    items.slice(0, max).forEach((s, i) => {
      const y = y0 + i * t * 1.75
      x.fillStyle = '#e0533e'
      x.beginPath()
      x.arc(W * 0.085, y, t * 0.2, 0, Math.PI * 2)
      x.fill()
      x.fillStyle = 'rgba(243, 239, 230, 0.86)'
      x.fillText(recortar(x, s, W * 0.8), W * 0.12, y)
    })
  }
  /** Sin nada que mostrar: un título y una línea, centrados. */
  function vacio(x, W, H, titulo, linea) {
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = 'rgba(243, 239, 230, 0.88)'
    x.font = `700 ${Math.round(H * 0.15)}px ${FUENTE}`
    x.fillText(recortar(x, titulo, W * 0.86), W / 2, H * 0.5)
    x.fillStyle = 'rgba(243, 239, 230, 0.5)'
    x.font = `500 ${Math.round(H * 0.075)}px ${FUENTE}`
    x.fillText(recortar(x, linea, W * 0.86), W / 2, H * 0.71)
  }
  /** Un número grande con su línea (rojo si pide algo). */
  function grande(x, W, H, n, linea, alerta) {
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = alerta ? '#ff6b55' : '#f3efe6'
    x.font = `700 ${Math.round(H * 0.36)}px ${FUENTE}`
    x.fillText(String(n), W / 2, H * 0.5)
    x.fillStyle = alerta ? 'rgba(255, 200, 190, 0.85)' : 'rgba(243, 239, 230, 0.6)'
    x.font = `600 ${Math.round(H * 0.08)}px ${FUENTE}`
    x.fillText(recortar(x, linea, W * 0.86), W / 2, H * 0.78)
  }
  /** La placa de un área: el ícono de la app (mismo trazo que en el Tablero) en el color del área sobre una placa neutra. */
  function placaIcono(sala, icono) {
    const c = document.createElement('canvas')
    c.width = c.height = 192
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anis
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))
    sala.desechar.push(m.geometry, m.material, tex)
    let img = null
    const dibujar = (osc) => {
      const x = c.getContext('2d')
      x.clearRect(0, 0, 192, 192)
      x.fillStyle = osc ? '#2c2a27' : '#fbf8f2'
      x.strokeStyle = osc ? 'rgba(255,255,255,0.12)' : 'rgba(40,32,24,0.14)'
      x.lineWidth = 3
      x.beginPath()
      x.roundRect(6, 6, 180, 180, 40)
      x.fill()
      x.stroke()
      if (img) x.drawImage(img, 46, 46, 100, 100)
      tex.needsUpdate = true
    }
    if (icono?.svg) {
      const i = new Image()
      i.onload = () => {
        img = i
        dibujar(P.temaActual())
      }
      i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100" height="100" fill="none" stroke="${icono.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icono.svg}</svg>`)}`
    }
    dibujar(P.temaActual())
    sala.alTema.push(dibujar)
    return m
  }

  // ---------- base común ----------
  function base(l) {
    const g = new THREE.Group()
    const sala = { id: l.id, tipo: l.tipo, l, grupo: g, desechar: [], alTema: [], ancla: new THREE.Vector3(l.x, 0.8, l.z), datos: l.datos, activa: 0, objetivo: 0 }
    // lo que se toca: un volumen invisible del tamaño de la sala
    const proxy = new THREE.Mesh(geo.caja, matProxy)
    proxy.scale.set(l.w, 1.6, l.d)
    proxy.position.set(l.x, 0.8, l.z)
    proxy.userData.elegible = { tipo: 'estacion', id: l.id }
    g.add(proxy)
    sala.proxy = proxy
    // marco de selección en el piso (rojo si está elegida, gris al pasar el mouse)
    const marco = new THREE.Mesh(geoMarco(l.w - 0.1, l.d - 0.1, 0.045, 0.32), mat.rojo)
    marco.position.set(l.x, 0.016, l.z)
    marco.visible = false
    marco.renderOrder = 3
    sala.desechar.push(marco.geometry)
    g.add(marco)
    sala.marco = marco
    // su cartel
    const cartel = carteles.nuevo('estacion')
    cartel.position.set(l.x, 1.72, l.z - l.d * 0.12)
    g.add(cartel)
    sala.cartel = cartel
    // pozo de luz (sala activa)
    const pozo = new THREE.Mesh(geo.planoPiso, mat.pozo)
    pozo.position.set(l.x, 0.02, l.z)
    pozo.scale.set(l.w * 0.8, 1, l.d * 0.8)
    pozo.visible = false
    pozo.renderOrder = 2
    g.add(pozo)
    sala.pozo = pozo
    sala.pintarMarco = (estado) => {
      marco.visible = Boolean(estado)
      marco.material = estado === 'elegida' ? mat.rojo : matEncima
    }
    sala.animar = () => {}
    sala.actualizar = () => {}
    sala.lugarDoc = () => null
    ctx.grupo.add(g)
    return sala
  }

  // ---------- Juan IA ----------
  // Un cerebro anatómico (ver cerebro.js) que flota sobre un pedestal, con un foco propio. Todo lo que hace sale del
  // modelo real: en reposo flota y respira apenas; mientras Juan analiza una consulta se encienden sus vías y viajan
  // pulsos, el pedestal y las pantallas acompañan; al terminar, un destello breve y vuelve al reposo.
  function juan(l) {
    const s = base(l)
    const zp = zPared + 0.02
    // la pared de análisis: dos pantallas con lo que pasa de verdad y el logo oficial en el medio
    const izq = pantallaTexto(s, 1.22, 0.66)
    const der = pantallaTexto(s, 1.22, 0.66)
    for (const [lado, p] of [[-1, izq], [1, der]]) {
      const cx = l.x + lado * 1.25
      ctx.L.poner(geo.cajaR, mat.carcasa, cx, 1.0, zp + 0.025, 1.3, 0.74, 0.04)
      p.position.set(cx, 1.0, zp + 0.047)
      s.grupo.add(p)
    }
    // el logo oficial (ui/juan-ia.svg): una placa cuadrada que se ilumina cuando Juan procesa
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anis
    const matLogo = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    const logo = new THREE.Mesh(geo.plano, matLogo)
    logo.scale.set(0.66, 0.66, 1)
    logo.position.set(l.x, 1.02, zp + 0.035)
    ctx.L.poner(geo.cajaR, mat.carcasa, l.x, 1.02, zp + 0.012, 0.74, 0.74, 0.03)
    s.desechar.push(matLogo, tex)
    const img = new Image()
    img.onload = () => {
      const x = c.getContext('2d')
      x.clearRect(0, 0, 512, 512)
      x.drawImage(img, 0, 0, 512, 512)
      tex.needsUpdate = true
    }
    img.src = '/ui/juan-ia.svg'
    // el resplandor detrás del logo (solo cuando procesa)
    const halo = new THREE.Mesh(geo.plano, P.acentoLuz('#c0392b'))
    halo.scale.set(0.82, 0.82, 1)
    halo.position.set(l.x, 1.02, zp + 0.004)
    halo.visible = false
    s.grupo.add(logo, halo)
    anclarArriba(s.cartel, l.x - l.w * 0.3, zp, 1.3, 0, l.x + l.w * 0.34) // arriba a la izquierda: no tapa el logo (de cerca, a la derecha de las pantallas)

    // el pedestal: zócalo ancho, columna que se afina y una tapa con un aro rojo fino
    const ped = { x: l.x + 0.1, z: l.z + 0.3 }
    const TAPA = 0.62
    const geoCol = new THREE.CylinderGeometry(0.3, 0.38, 1, 40)
    const geoAro = new THREE.TorusGeometry(0.43, 0.009, 8, 96).rotateX(Math.PI / 2)
    const geoBrillo = new THREE.CircleGeometry(0.62, 48).rotateX(-Math.PI / 2)
    s.desechar.push(geoCol, geoAro, geoBrillo)
    ctx.L.poner(geo.cil, mat.piedra, ped.x, 0.04, ped.z, 1.5, 0.08, 1.5)
        const col = new THREE.Mesh(geoCol, mat.piedra)
    col.scale.y = TAPA - 0.12
    col.position.set(ped.x, 0.08 + (TAPA - 0.12) / 2, ped.z)
    col.castShadow = ctx.sombras
    s.grupo.add(col)
    ctx.L.poner(geo.cil, mat.metalClaro, ped.x, TAPA - 0.02, ped.z, 0.96, 0.04, 0.96)
    // el aro y el brillo de la tapa: lo único rojo del pedestal (responde a lo que hace Juan)
    const matAro = new THREE.MeshBasicMaterial({ color: 0xd8432f, transparent: true, opacity: 0.5, toneMapped: false })
    const aro = new THREE.Mesh(geoAro, matAro)
    aro.position.set(ped.x, TAPA + 0.001, ped.z)
    const cB = document.createElement('canvas')
    cB.width = cB.height = 128
    const xb = cB.getContext('2d')
    const gB = xb.createRadialGradient(64, 64, 0, 64, 64, 64)
    gB.addColorStop(0, 'rgba(255,255,255,1)')
    gB.addColorStop(0.45, 'rgba(255,255,255,0.45)')
    gB.addColorStop(1, 'rgba(255,255,255,0)')
    xb.fillStyle = gB
    xb.fillRect(0, 0, 128, 128)
    const texB = new THREE.CanvasTexture(cB)
    const matBrillo = new THREE.MeshBasicMaterial({ map: texB, color: 0xd8432f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const brillo = new THREE.Mesh(geoBrillo, matBrillo)
    brillo.position.set(ped.x, TAPA + 0.004, ped.z)
    brillo.renderOrder = 2
    s.grupo.add(aro, brillo)
    s.desechar.push(matAro, matBrillo, texB)

    // el cerebro: de perfil hacia la cámara (el hemisferio izquierdo a la vista, el frente a la derecha). Gira sobre el
    // eje del pedestal: en vertical (celular) la cámara mira desde la derecha y el cerebro se acomoda para seguir de perfil.
    const cerebro = crearCerebro({ movil: ctx.movil })
    const cg = cerebro.grupo
    const alto1 = new THREE.Box3().setFromObject(cg).getSize(new THREE.Vector3()).y
    // lo más grande que entre entre la tapa y el corte de la pared (1,55), sin pasar de 0,95
    cg.scale.setScalar(Math.min(0.95, (MEDIDA.paredAlta - 0.08 - (TAPA + 0.09)) / alto1))
    cg.updateMatrixWorld(true)
    const caja = new THREE.Box3().setFromObject(cg)
    const centroC = caja.getCenter(new THREE.Vector3())
    cg.position.set(-centroC.x, -caja.min.y, -centroC.z)
    const pivote = new THREE.Group()
    const y0 = TAPA + 0.09 // flota a 9 cm de la tapa
    pivote.position.set(ped.x, y0, ped.z)
    const giroDe = () => Math.PI / 2 + (ctx.retrato?.() ? 1.25 : 0.32)
    let giro = giroDe()
    pivote.rotation.y = giro
    pivote.add(cg)
    s.grupo.add(pivote)
    s.desechar.push({ dispose: cerebro.destruir })
    s.alTema.push((osc) => cerebro.tema(osc))
    cerebro.tema(P.temaActual())
    const centroCerebro = new THREE.Vector3(ped.x, y0 + (caja.max.y - caja.min.y) / 2, ped.z)

    // el foco de la sala: una luz cenital sobre el cerebro (sin sombras: barata)
    const foco = new THREE.SpotLight(0xfff1e0, 1, 5.5, 0.42, 0.75, 1.6)
    foco.position.set(ped.x + 0.5, 3.4, ped.z + 0.9)
    foco.target.position.copy(centroCerebro)
    s.grupo.add(foco, foco.target)
    let focoBase = 1
    s.alTema.push((osc) => (focoBase = osc ? 7 : 4.5))
    focoBase = P.temaActual() ? 7 : 4.5

    M.planta(l.x - l.w / 2 + 0.45, l.z - l.d / 2 + 0.55, 1.05)
    s.ancla.copy(centroCerebro)
    s.foco = { punto: centroCerebro.clone().setY(0.75), tam: 2.2 }

    // las pantallas: lo que Juan está analizando y lo que dejó propuesto (solo datos reales)
    const dibujarPantallas = (e) => {
      const consultas = e?.consultas ?? []
      izq.userData.dibujar(JSON.stringify(['a', consultas]), (x, W, H) => {
        fondoPantalla(x, W, H, false)
        rotulo(x, 'Análisis', W, consultas.length ? 'Analizando' : '', true)
        if (!consultas.length) return vacio(x, W, H, 'En espera', 'Sin consultas en curso')
        x.fillStyle = '#f3efe6'
        x.font = `700 ${Math.round(H * 0.15)}px ${FUENTE}`
        x.textAlign = 'left'
        x.textBaseline = 'alphabetic'
        x.fillText(consultas.length === 1 ? '1 consulta' : `${e.pantalla?.numero ?? consultas.length} consultas`, W * 0.07, H * 0.42)
        lista(x, consultas, W, H, H * 0.58, 2)
      })
      const n = Number(e?.propuestas) || 0
      der.userData.dibujar(JSON.stringify(['p', n]), (x, W, H) => {
        fondoPantalla(x, W, H, false)
        rotulo(x, 'Propuestas', W, '', false)
        if (!n) return vacio(x, W, H, 'Nada pendiente', 'Sus propuestas van a Esperan tu OK')
        grande(x, W, H, n, n === 1 ? 'propuesta espera tu OK' : 'propuestas esperan tu OK', true)
      })
    }
    dibujarPantallas(l.datos)
    let destello = 0
    s.actualizar = (e) => {
      const antes = s.objetivo
      s.objetivo = e.activa ? 1 : 0
      // terminó una consulta de verdad: un destello breve
      if (antes === 1 && s.objetivo === 0) destello = 1
      s.datos = e
      dibujarPantallas(e)
    }
    const U = cerebro.uniformes
    s.animar = (dt, t, k) => {
      s.activa += (s.objetivo - s.activa) * k
      destello = Math.max(0, destello - dt * 1.4)
      const a = s.activa
      const respira = 0.5 + 0.5 * Math.sin(t * 1.1)
      U.uT.value = t
      U.uAct.value = a
      U.uDestello.value = destello
      // flota despacio y gira apenas (en "quieto" t no avanza: queda inmóvil)
      giro += (giroDe() - giro) * Math.min(1, k * 2 || 1)
      pivote.position.y = y0 + 0.022 * Math.sin(t * 0.8)
      pivote.rotation.y = giro + 0.05 * Math.sin(t * 0.21)
      matAro.opacity = 0.32 + 0.12 * respira * (1 - a) + 0.5 * a + 0.3 * destello
      matBrillo.opacity = 0.05 + 0.04 * respira + 0.4 * a * (0.8 + 0.2 * Math.sin(t * 3.1)) + 0.5 * destello
      foco.intensity = focoBase * (1 + 0.2 * a + 0.4 * destello)
      const luz = 0.72 + 0.28 * Math.max(a, destello)
      izq.material.color.setScalar(luz)
      der.material.color.setScalar(luz)
      matLogo.color.setScalar(0.55 + 0.45 * Math.max(a, destello))
      halo.visible = a > 0.02
      halo.scale.setScalar(0.8 + 0.04 * a + 0.02 * Math.sin(t * 2.4) * a)
      s.pozo.visible = a > 0.02
      s.pozo.scale.set(l.w * 0.75 * a + 0.001, 1, l.d * 0.75 * a + 0.001)
    }
    // las consultas en curso: sobre el zócalo, en un arco del lado de la cámara
    s.lugarDoc = (p, i) => {
      const ang = Math.PI * 0.25 + (i % 6) * 0.3
      return { pos: new THREE.Vector3(ped.x + Math.cos(ang) * 0.6, 0.1 + Math.floor(i / 6) * 0.025, ped.z + Math.sin(ang) * 0.6), ry: -ang + Math.PI / 2, forma: 'carpeta' }
    }
    return s
  }

  // ---------- Asistente ----------
  function coord(l, e) {
    const s = base(l)
    const c = { x: l.x, z: l.z + 0.1 }
    // alfombra redonda con un filo fino del color del Asistente
    const alf = new THREE.Mesh(new THREE.CircleGeometry(1.75, 64).rotateX(-Math.PI / 2), mat.alfombra)
    alf.position.set(c.x, 0.008, c.z)
    alf.receiveShadow = ctx.sombras
    const filo = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.78, 96).rotateX(-Math.PI / 2), e.color ? P.filo(e.color) : mat.alfombraBorde)
    filo.position.set(c.x, 0.01, c.z)
    s.grupo.add(alf, filo)
    s.desechar.push(alf.geometry, filo.geometry)
    // el escritorio curvo (abierto hacia atrás): tapa de madera y frente de metal oscuro
    const arco = Math.PI * 1.2
    // RingGeometry mide el ángulo desde +x en el plano XY; acostado, -90° queda hacia adelante (+z)
    const ini = -Math.PI / 2 - arco / 2
    const tapa = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.08, 48, 1, ini, arco).rotateX(-Math.PI / 2), mat.madera)
    tapa.position.set(c.x, 0.6, c.z)
    tapa.castShadow = ctx.sombras
    tapa.receiveShadow = ctx.sombras
    // CylinderGeometry, en cambio, mide desde +z: el arco centrado adelante empieza en -arco/2
    const canto = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.035, 48, 1, true, -arco / 2, arco), mat.maderaOsc)
    canto.position.set(c.x, 0.585, c.z)
    const frente = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.56, 48, 1, true, -arco / 2, arco), mat.maderaOsc)
    frente.position.set(c.x, 0.28, c.z)
    frente.castShadow = ctx.sombras
    s.grupo.add(tapa, canto, frente)
    s.desechar.push(tapa.geometry, canto.geometry, frente.geometry)
    // tres monitores sobre el arco, mirando al Asistente
    const pantallas = []
    for (const a of [-0.62, 0, 0.62]) {
      const ang = Math.PI / 2 + a // desde +x, hacia adelante
      const px = c.x + Math.cos(ang) * 0.86
      const pz = c.z + Math.sin(ang) * 0.86
      const b = { x: px, z: pz, ry: Math.atan2(c.x - px, c.z - pz) }
      pantallas.push(M.monitor(b, 0, 0))
      M.teclado({ x: c.x + Math.cos(ang) * 0.68, z: c.z + Math.sin(ang) * 0.68, ry: b.ry }, 0, 0)
    }
    for (const p of pantallas) s.grupo.add(p)
    M.silla({ x: c.x, z: c.z - 0.1, ry: 0 })
    // el tótem: cuántas cosas repartió hoy
    const tx = l.x + l.w / 2 - 0.7
    const tz = l.z + l.d / 2 - 0.75
    ctx.L.poner(geo.cajaR, mat.carcasa, tx, 0.62, tz, 0.62, 1.24, 0.1)
    const num = pantallaNumero(s, 0.52, 0.4)
    num.position.set(tx, 0.92, tz + 0.052)
    s.grupo.add(num)
    s.numero = num
    s.cartel.position.set(tx, 1.5, tz)
    M.planta(l.x - l.w / 2 + 0.5, l.z + l.d / 2 - 0.6, 0.95)
    s.puesto = { x: c.x, z: c.z - 0.1, rot: 0, pantalla: null, color: e.color, escala: 1.08 }
    s.ancla.set(c.x, 0.66, c.z + 0.82)
    s.actualizar = (e2) => {
      s.datos = e2
      num.userData.dibujar(e2.pantalla.numero ?? 0, Number(e2.pantalla.numero) === 1 ? 'repartido hoy' : 'repartidos hoy', false)
      s.objetivo = e2.activa ? 1 : 0
    }
    s.animar = (dt, t, k) => {
      s.activa += (s.objetivo - s.activa) * k
      const on = s.activa > 0.5
      for (const p of pantallas) p.material = on ? P.pantallaTrabajo(e.color) : P.pantallaReposo
    }
    s.lugarDoc = (p, i) => {
      const a = Math.PI / 2 + (i - 1) * 0.32
      return { pos: new THREE.Vector3(c.x + Math.cos(a) * 0.86, 0.63 + Math.floor(i / 5) * 0.025, c.z + Math.sin(a) * 0.86 + 0.0), ry: -a, forma: 'carpeta' }
    }
    return s
  }

  // ---------- un área ----------
  function area(l, e) {
    const s = base(l)
    const agentes = e.agentes ?? []
    const puestos = puestosDe(l, agentes)
    // alfombra con el filo del color del área (acento sutil, nunca la sala entera)
    const aw = l.w - 0.5
    const ad = l.d - 0.45
    const alf = new THREE.Mesh(geoPlaca(aw, ad, 0.28), mat.alfombra)
    alf.position.set(l.x, 0.008, l.z)
    alf.receiveShadow = ctx.sombras
    const filo = new THREE.Mesh(geoMarco(aw, ad, 0.028, 0.28), e.color ? P.filo(e.color) : mat.alfombraBorde)
    filo.position.set(l.x, 0.011, l.z)
    s.grupo.add(alf, filo)
    s.desechar.push(alf.geometry, filo.geometry)
    const E = MEDIDA.escritorio
    s.puestos = new Map()
    for (const p of puestos) {
      const b = { x: p.esc.x, z: p.esc.z, ry: p.rot }
      M.escritorio(b)
      M.silla({ x: p.x, z: p.z, ry: p.rot })
      // el monitor, del lado de enfrente de la persona; el teclado y la lámpara a su lado
      // la pantalla mira a la persona: el monitor se arma girado media vuelta
      const pantalla = M.monitor({ ...b, ry: p.rot + Math.PI }, 0, -0.17)
      s.grupo.add(pantalla)
      M.teclado(b, 0, -0.08)
      M.lampara(b, E.ancho / 2 - 0.16, 0.12)
      const [lx, lz] = [b.x + Math.cos(p.rot) * (E.ancho / 2 - 0.2), b.z - Math.sin(p.rot) * (E.ancho / 2 - 0.2)]
      s.puestos.set(p.id, { ...p, pantalla, lampara: { x: lx, z: lz }, color: e.color })
    }
    if (!puestos.length) M.escritorio({ x: l.x, z: l.z, ry: 0 })
    // la placa del área (ícono) en un pie, adelante a la izquierda de la alfombra
    const px = l.x - aw / 2 + 0.35
    const pz = l.z + ad / 2 - 0.32
    ctx.L.poner(geo.cilFino, mat.metal, px, 0.42, pz, 0.035, 0.84, 0.035)
    ctx.L.poner(geo.cajaR, mat.carcasa, px, 0.98, pz, 0.4, 0.4, 0.03)
    const placa = placaIcono(s, e.icono)
    placa.position.set(px, 0.98, pz + 0.018)
    s.grupo.add(placa)
    s.cartel.position.set(px, 1.24, pz)
    M.planta(l.x + aw / 2 - 0.4, l.z - ad / 2 + 0.42, 0.9)
    s.ancla.set(l.x, 0.72, l.z + 0.15)
    s.actualizar = (e2) => {
      s.datos = e2
    }
    s.lugarDoc = (p, i, figuras) => {
      const pu = p.quien ? s.puestos.get(p.quien) : null
      if (pu) {
        // sobre su escritorio, del lado de la persona; lo que volvió "con cambios" del otro lado
        const lado = p.estado === 'revision' ? -1 : 1
        const [x, z] = [pu.esc.x + Math.cos(pu.rot) * 0.36 * lado + Math.sin(pu.rot) * -0.12, pu.esc.z - Math.sin(pu.rot) * 0.36 * lado + Math.cos(pu.rot) * -0.12]
        return { pos: new THREE.Vector3(x, E.alto + 0.032, z), ry: pu.rot, forma: 'carpeta' }
      }
      void figuras
      return { pos: new THREE.Vector3(l.x - 0.6 + (i % 5) * 0.3, E.alto + 0.032, l.z + 0.15), ry: 0, forma: 'carpeta' }
    }
    return s
  }

  // ---------- Esperan tu OK ----------
  // La oficina privada del dueño: escritorio ejecutivo de nogal con dos monitores, su sillón (vacío: es el lugar del
  // dueño, no de un agente), dos sillas de visita, biblioteca y la pantalla de pared. Lo que espera tu OK se apila en la
  // bandeja del escritorio; lo rechazado hoy, en el aparador.
  function control(l) {
    const s = base(l)
    const zp = zPared + 0.02
    // la pantalla de pared: "Todo al día" o cuántas decisiones esperan
    ctx.L.poner(geo.cajaR, mat.carcasa, l.x, 1.02, zp + 0.025, 1.42, 0.84, 0.04)
    const pared = pantallaTexto(s, 1.32, 0.74)
    pared.position.set(l.x, 1.02, zp + 0.047)
    s.grupo.add(pared)
    anclarArriba(s.cartel, l.x + l.w * 0.3, zp, 1.5) // arriba a la derecha: no tapa la pantalla

    // el escritorio, en diagonal: el dueño se sienta del lado de la cámara y sus monitores se leen desde ella
    const E = MEDIDA.escritorio
    const b = { x: l.x - 0.3, z: l.z + 0.12, ry: 0.8 }
    const ANCHO = 1.9
    const FONDO = 0.86
    M.pieza(b, geo.cajaR, mat.maderaEjec, 0, E.alto, 0, ANCHO, 0.05, FONDO)
    // cajonera de grafito a la izquierda (con sus tiradores) y un panel de nogal a la derecha
    M.pieza(b, geo.cajaR, mat.metal, -ANCHO / 2 + 0.25, (E.alto - 0.025) / 2, 0, 0.44, E.alto - 0.025, FONDO - 0.08)
    for (let i = 0; i < 3; i++) M.pieza(b, geo.caja, mat.metalClaro, -ANCHO / 2 + 0.25, 0.12 + i * 0.17, FONDO / 2 - 0.035, 0.18, 0.012, 0.012, 0, { sombra: false })
    M.pieza(b, geo.caja, mat.maderaEjec, ANCHO / 2 - 0.05, (E.alto - 0.025) / 2, 0, 0.05, E.alto - 0.025, FONDO - 0.06)
    // el faldón del lado de las visitas
    M.pieza(b, geo.caja, mat.maderaEjec, 0.1, E.alto * 0.62, -FONDO / 2 + 0.06, ANCHO - 0.55, E.alto * 0.5, 0.025)
    // dos monitores, apenas girados hacia el centro
    const monitores = []
    for (const [lx, giro] of [[-0.3, 0.14], [0.3, -0.14]]) {
      const [mx, mz] = en(b, lx, -0.2)
      const p = M.monitor({ x: mx, z: mz, ry: b.ry + giro }, 0, 0)
      monitores.push(p)
    }
    const pantallas = monitores.map((p) => {
      const t = pantallaTexto(s, 0.52, 0.29, geo.pantalla)
      t.position.copy(p.position)
      t.rotation.copy(p.rotation)
      s.grupo.add(t)
      return t
    })
    M.teclado(b, 0, 0.12)
    M.pieza(b, geo.cajaR, mat.carcasa, 0.3, E.alto + 0.03, 0.13, 0.055, 0.022, 0.09, 0, { sombra: false })
    // lámpara de escritorio (prendida: luz discreta) y una plantita
    M.lampara(b, 0.78, -0.24)
    M.pieza(b, geo.lampara, mat.lampara, 0.74, E.alto + 0.34, -0.24, 1, 1, 1, 0, { rz: 0.5, sombra: false })
    const [px, pz] = en(b, -0.8, -0.26)
    M.plantita(px, E.alto + 0.025, pz)
    // la bandeja de lo que espera tu OK (las carpetas rojas se apilan acá) y su aviso
    const bandeja = en(b, 0.64, 0.14)
    M.pieza(b, geo.cajaR, mat.carcasa, 0.64, E.alto + 0.035, 0.14, 0.3, 0.02, 0.36, 0, { sombra: false })
    const matAviso = new THREE.MeshBasicMaterial({ color: 0xe0442f, transparent: true, opacity: 1, toneMapped: false })
    const aviso = new THREE.Mesh(geo.esfera, matAviso)
    aviso.scale.setScalar(0.045)
    const pAviso = en(b, 0.84, 0.3)
    aviso.position.set(pAviso[0], E.alto + 0.06, pAviso[1])
    aviso.visible = false
    s.grupo.add(aviso)
    s.desechar.push(matAviso)

    // el sillón del dueño: base de cinco rayos, cuero, respaldo alto con cabezal y apoyabrazos
    const sb = (() => {
      const [x, z] = en(b, 0.05, 0.78)
      return { x, z, ry: b.ry + Math.PI + 0.22 }
    })()
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      M.pieza(sb, geo.caja, mat.metal, Math.sin(a) * 0.15, 0.035, Math.cos(a) * 0.15, 0.04, 0.03, 0.3, a, { sombra: false })
    }
    M.pieza(sb, geo.cilFino, mat.metal, 0, 0.2, 0, 0.06, 0.32, 0.06)
    M.pieza(sb, geo.cajaR, mat.cuero, 0, 0.38, 0, 0.54, 0.09, 0.52)
    M.pieza(sb, geo.cajaR, mat.cuero, 0, 0.74, -0.25, 0.52, 0.62, 0.09, 0, { rx: -0.12 })
    M.pieza(sb, geo.cajaR, mat.cuero, 0, 1.1, -0.3, 0.32, 0.14, 0.08, 0, { rx: -0.12 })
    for (const k of [-1, 1]) {
      M.pieza(sb, geo.cajaR, mat.metal, k * 0.29, 0.55, 0.0, 0.055, 0.035, 0.34)
      M.pieza(sb, geo.caja, mat.metal, k * 0.29, 0.47, -0.08, 0.025, 0.14, 0.025)
    }
    // dos sillas de visita del otro lado
    for (const k of [-1, 1]) {
      const [x, z] = en(b, k * 0.46, -0.95)
      M.silla({ x, z, ry: b.ry })
    }

    // la biblioteca, contra la pared del fondo a la izquierda de la pantalla
    const bx = l.x - 1.78
    const BW = 1.2
    const BH = 1.12
    const BP = 0.3
    const bz = zp + BP / 2 + 0.01
    for (const k of [-1, 1]) ctx.L.poner(geo.caja, mat.maderaEjec, bx + (k * (BW - 0.03)) / 2, BH / 2, bz, 0.03, BH, BP)
    for (let j = 0; j < 4; j++) ctx.L.poner(geo.caja, mat.maderaEjec, bx, 0.04 + (j * (BH - 0.06)) / 3, bz, BW, 0.03, BP)
    ctx.L.poner(geo.caja, mat.maderaEjec, bx, BH / 2, zp + 0.012, BW, BH, 0.02)
    // libros (de pie, en tonos neutros) y un objeto en el estante de arriba
    const tonos = [mat.papel, mat.carcasa, mat.tapizadoClaro, mat.maderaOsc, mat.metalClaro]
    for (let j = 0; j < 3; j++) {
      const y = 0.055 + (j * (BH - 0.06)) / 3
      let x = bx - BW / 2 + 0.07 + (j === 1 ? 0.28 : 0)
      const fin = bx + BW / 2 - (j === 2 ? 0.42 : 0.12)
      for (let i = 0; x < fin; i++) {
        const g = 0.03 + ((i * 7 + j * 3) % 4) * 0.008
        const h = 0.2 + ((i * 5 + j) % 3) * 0.035
        ctx.L.poner(geo.caja, tonos[(i + j * 2) % tonos.length], x + g / 2, y + h / 2, bz + 0.02, g, h, 0.2, 0, { sombra: false })
        x += g + 0.004
        if (i % 6 === 5) x += 0.06
      }
    }
    ctx.L.poner(geo.esfera, mat.piedra, bx + BW / 2 - 0.22, 0.055 + (2 * (BH - 0.06)) / 3 + 0.08, bz + 0.02, 0.16, 0.16, 0.16, 0, { sombra: false })

    // el aparador de lo rechazado (a un costado) y una planta en el rincón
    const ap = { x: l.x + l.w / 2 - 0.45, z: l.z - 0.35 }
    M.pieza(ap, geo.cajaR, mat.maderaOsc, 0, 0.36, 0, 0.5, 0.72, 1.1)
    M.planta(l.x + l.w / 2 - 0.42, l.z - l.d / 2 + 0.5, 1.0)
    // el umbral de la puerta se marca en rojo mientras haya algo esperando tu OK
    const umbral = new THREE.Mesh(geo.caja, mat.rojoLuz)
    const horiz = l.puerta === 'adelante' || l.puerta === 'atras'
    umbral.scale.set(horiz ? 1.0 : 0.05, 0.012, horiz ? 0.05 : 1.0)
    umbral.position.set(l.puerta === 'izq' ? l.x - l.w / 2 : l.puerta === 'der' ? l.x + l.w / 2 : l.x, 0.012, l.puerta === 'adelante' ? l.z + l.d / 2 : l.puerta === 'atras' ? l.z - l.d / 2 : l.z)
    umbral.visible = false
    s.grupo.add(umbral)
    s.ancla.set(bandeja[0], 0.72, bandeja[1])
    s.foco = { punto: new THREE.Vector3(b.x, 0.7, b.z), tam: 2.4 }

    // lo que muestran: la pared, el monitor de pendientes y el de hoy (todo del modelo real)
    const dibujar = (e) => {
      const n = Number(e?.pantalla?.numero) || 0
      const pend = e?.pendientes ?? []
      const hoy = e?.hoy ?? {}
      pared.userData.dibujar(JSON.stringify(['w', n]), (x, W, H) => {
        fondoPantalla(x, W, H, n > 0)
        rotulo(x, 'Esperan tu OK', W, '', false)
        if (!n) return vacio(x, W, H, 'Todo al día', 'Nada espera tu decisión')
        grande(x, W, H, n, n === 1 ? 'decisión pendiente' : 'decisiones pendientes', true)
      })
      pantallas[0].userData.dibujar(JSON.stringify(['m', n, pend]), (x, W, H) => {
        fondoPantalla(x, W, H, false)
        rotulo(x, 'Esperan tu OK', W, n ? String(n) : '', n > 0)
        if (!n) return vacio(x, W, H, 'Todo al día', 'Sin pendientes')
        lista(x, pend, W, H, H * 0.36, 4)
      })
      pantallas[1].userData.dibujar(JSON.stringify(['h', hoy]), (x, W, H) => {
        fondoPantalla(x, W, H, false)
        rotulo(x, 'Hoy', W, '', false)
        const filas = [
          ['Entregado', hoy.entregadas ?? 0],
          ['Trabajando ahora', hoy.trabajando ?? 0],
          ['Rechazado', hoy.rechazadas ?? 0],
        ]
        const t = Math.round(H * 0.1)
        x.textBaseline = 'middle'
        filas.forEach(([et, v], i) => {
          const y = H * (0.4 + i * 0.2)
          x.textAlign = 'left'
          x.fillStyle = 'rgba(243, 239, 230, 0.7)'
          x.font = `500 ${t}px ${FUENTE}`
          x.fillText(et, W * 0.07, y)
          x.textAlign = 'right'
          x.fillStyle = '#f3efe6'
          x.font = `700 ${Math.round(t * 1.15)}px ${FUENTE}`
          x.fillText(String(v), W * 0.93, y)
        })
      })
    }
    dibujar(l.datos)
    s.actualizar = (e) => {
      s.datos = e
      dibujar(e)
      s.objetivo = (Number(e.pantalla.numero) || 0) > 0 ? 1 : 0
    }
    s.animar = (dt, t, k) => {
      s.activa += (s.objetivo - s.activa) * k
      const hay = s.activa > 0.5
      umbral.visible = hay
      // el aviso del escritorio: un punto rojo que late despacio mientras algo espera
      aviso.visible = hay
      if (hay) {
        const lat = 0.5 + 0.5 * Math.sin(t * 2.2)
        matAviso.opacity = 0.55 + 0.45 * lat
        aviso.scale.setScalar(0.04 + 0.01 * lat)
      }
    }
    s.lugarDoc = (p, i) => {
      if (p.estado === 'rechazado') return { pos: new THREE.Vector3(ap.x, 0.735 + i * 0.024, ap.z - 0.3 + (i % 3) * 0.3), ry: 0, forma: 'carpeta' }
      // en la bandeja del escritorio, apiladas
      return { pos: new THREE.Vector3(bandeja[0], E.alto + 0.055 + i * 0.022, bandeja[1]), ry: b.ry + (i % 2 ? 0.05 : -0.04), forma: 'carpeta' }
    }
    return s
  }

  // ---------- Entregables ----------
  function salida(l) {
    const s = base(l)
    // estantería con casilleros (3 × 3), contra el fondo de la sala, mirando a la cámara
    const ez = l.z - l.d / 2 + 0.42
    const ex = l.x - 0.3
    const EW = 2.2
    const EH = 1.26
    const prof = 0.4
    for (let i = 0; i <= 3; i++) ctx.L.poner(geo.caja, mat.maderaOsc, ex - EW / 2 + (i * EW) / 3, EH / 2, ez, 0.035, EH, prof)
    for (let j = 0; j <= 3; j++) ctx.L.poner(geo.caja, mat.maderaOsc, ex, 0.06 + (j * (EH - 0.06)) / 3, ez, EW, 0.035, prof)
    ctx.L.poner(geo.caja, mat.maderaOsc, ex, EH / 2, ez - prof / 2 + 0.01, EW, EH, 0.02)
    // mostrador con el contador
    const mx = l.x + l.w / 2 - 0.95
    const mz = l.z + 0.55
    ctx.L.poner(geo.cajaR, mat.madera, mx, 0.5, mz, 1.1, 1.0, 0.5)
    ctx.L.poner(geo.cajaR, mat.carcasa, mx, 1.24, mz - 0.1, 0.78, 0.5, 0.04, 0, { rx: -0.25 })
    const num = pantallaNumero(s, 0.72, 0.44)
    num.position.set(mx, 1.24, mz - 0.075)
    num.rotation.x = -0.25
    s.grupo.add(num)
    s.cartel.position.set(mx, 1.55, mz)
    M.planta(l.x - l.w / 2 + 0.45, l.z + l.d / 2 - 0.5, 0.95)
    s.ancla.set(ex, 0.9, ez + 0.3)
    s.actualizar = (e) => {
      s.datos = e
      const n = Number(e.pantalla.numero) || 0
      num.userData.dibujar(n, n === 1 ? 'entrega hoy' : 'entregas hoy', false)
    }
    s.lugarDoc = (p, i) => {
      const col = i % 3
      const fila = 2 - (Math.floor(i / 3) % 3)
      return { pos: new THREE.Vector3(ex - EW / 3 + col * (EW / 3), 0.1 + fila * ((EH - 0.06) / 3) + Math.floor(i / 9) * 0.012, ez + 0.02), ry: 0, forma: 'hoja' }
    }
    return s
  }

  // ---------- Roadmap ----------
  function roadmap(l) {
    const s = base(l)
    const zp = zPared + 0.02
    const BW = 3.6
    const BH = 1.05
    ctx.L.poner(geo.cajaR, mat.marco, l.x, 1.0, zp + 0.02, BW + 0.08, BH + 0.08, 0.03)
    const c = document.createElement('canvas')
    c.width = 1152
    c.height = Math.round((1152 * BH) / BW)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = anis
    const pizarra = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    pizarra.position.set(l.x, 1.0, zp + 0.038)
    s.grupo.add(pizarra)
    anclarArriba(s.cartel, l.x, zp, 1.6, 0.12) // arriba de la pizarra
    s.desechar.push(pizarra.geometry, pizarra.material, tex)
    let firma = ''
    const dibujar = (e, osc) => {
      const f = JSON.stringify([e?.sub, e?.pct, e?.hitos, e?.hitosHechos, e?.enCurso, e?.hitosLista, osc])
      if (f === firma) return
      firma = f
      const x = c.getContext('2d')
      const W = c.width
      const H = c.height
      x.fillStyle = osc ? '#d9d3c8' : '#fbfaf7'
      x.fillRect(0, 0, W, H)
      x.fillStyle = '#2a2725'
      x.textBaseline = 'alphabetic'
      x.font = `700 40px ${FUENTE}`
      x.fillText(e?.sub ?? 'Sin proyecto', 48, 70)
      x.font = `600 26px ${FUENTE}`
      x.fillStyle = '#6b655e'
      x.textAlign = 'right'
      x.fillText(e?.proyecto ? `${e.pct ?? 0} % de las tareas` : '', W - 48, 70)
      x.textAlign = 'left'
      // barra de avance
      x.fillStyle = 'rgba(40,32,24,0.1)'
      x.beginPath()
      x.roundRect(48, 92, W - 96, 12, 6)
      x.fill()
      x.fillStyle = '#2a2725'
      x.beginPath()
      x.roundRect(48, 92, Math.max(12, (W - 96) * ((e?.pct ?? 0) / 100)), 12, 6)
      x.fill()
      // los hitos sobre una línea: lleno = aprobado, rojo = en curso, vacío = por hacer
      const lista = e?.hitosLista?.length ? e.hitosLista : Array.from({ length: e?.hitos ?? 0 }, (_, i) => ({ t: '', e: i < (e?.hitosHechos ?? 0) ? 'aprobado' : '' }))
      const n = lista.length
      if (n) {
        const y = 210
        const x0 = 90
        const x1 = W - 90
        x.strokeStyle = 'rgba(40,32,24,0.3)'
        x.lineWidth = 4
        x.beginPath()
        x.moveTo(x0, y)
        x.lineTo(x1, y)
        x.stroke()
        lista.forEach((h, i) => {
          const hx = n === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (n - 1)
          const hecho = h.e === 'aprobado'
          const curso = h.e === 'en curso'
          x.beginPath()
          x.arc(hx, y, curso ? 20 : 16, 0, Math.PI * 2)
          x.fillStyle = hecho ? '#2a2725' : curso ? '#c0392b' : '#fbfaf7'
          x.fill()
          x.lineWidth = 4
          x.strokeStyle = curso ? '#c0392b' : '#2a2725'
          x.stroke()
          if (hecho) {
            x.strokeStyle = '#fbfaf7'
            x.lineWidth = 4
            x.beginPath()
            x.moveTo(hx - 7, y)
            x.lineTo(hx - 2, y + 6)
            x.lineTo(hx + 8, y - 6)
            x.stroke()
          }
          if (h.t) {
            x.fillStyle = curso ? '#c0392b' : '#4a4540'
            x.font = `${curso ? 700 : 500} 22px ${FUENTE}`
            x.textAlign = 'center'
            const t = h.t.length > 20 ? `${h.t.slice(0, 19)}…` : h.t
            x.fillText(t, hx, y + (i % 2 ? -36 : 52))
            x.textAlign = 'left'
          }
        })
      } else {
        x.fillStyle = '#6b655e'
        x.font = `500 26px ${FUENTE}`
        x.fillText('Todavía no hay hitos en este proyecto.', 48, 210)
      }
      tex.needsUpdate = true
    }
    s.alTema.push((osc) => dibujar(s.datos, osc))
    // mesa alta con dos banquetas
    const mesa = { x: l.x + 0.4, z: l.z + 0.6 }
    M.pieza(mesa, geo.cajaR, mat.madera, 0, 0.98, 0, 1.4, 0.05, 0.6)
    for (const k of [-1, 1]) M.pieza(mesa, geo.caja, mat.metal, k * 0.55, 0.49, 0, 0.04, 0.98, 0.5)
    for (const k of [-1, 1]) M.silla({ x: mesa.x + k * 0.4, z: mesa.z + 0.62, ry: Math.PI }, true)
    M.planta(l.x - l.w / 2 + 0.45, l.z + l.d / 2 - 0.55, 1.0)
    s.ancla.set(l.x, 0.5, zp + 0.5)
    s.actualizar = (e) => {
      s.datos = e
      dibujar(e, P.temaActual())
    }
    return s
  }

  // ---------- rincón de descanso ----------
  function relleno(l) {
    const s = { id: l.id, tipo: 'relleno', l, grupo: new THREE.Group(), desechar: [], alTema: [], animar: () => {}, actualizar: () => {}, pintarMarco: () => {} }
    const b = { x: l.x, z: l.z - 0.45, ry: 0 }
    M.sillon(b, 1.6)
    M.sillon({ x: l.x + 1.35, z: l.z + 0.4, ry: -Math.PI / 2 }, 1.2)
    M.mesita({ x: l.x, z: l.z + 0.45 }, 0.36)
    M.planta(l.x - l.w / 2 + 0.55, l.z + l.d / 2 - 0.6, 1.1)
    M.planta(l.x - 1.3, l.z - l.d / 2 + 0.5, 0.85)
    const alf = new THREE.Mesh(geoPlaca(3.0, 2.2, 0.2), mat.alfombra)
    alf.position.set(l.x + 0.3, 0.008, l.z + 0.05)
    alf.receiveShadow = ctx.sombras
    s.grupo.add(alf)
    s.desechar.push(alf.geometry)
    ctx.grupo.add(s.grupo)
    return s
  }

  const constructores = { juan, coord, area, control, salida, roadmap }
  return {
    armar(l) {
      if (l.tipo === 'relleno') return relleno(l)
      return constructores[l.tipo]?.(l, l.datos) ?? null
    },
    destruir() {
      matProxy.dispose()
      matEncima.dispose()
    },
  }
}
