// La oficina de Leverage (Tu equipo → Tablero): una maqueta arquitectónica 3D, abierta arriba, del equipo trabajando.
// Reemplaza a la "máquina de trabajo" (ui/maquina/escena.js, hasta el 02/12) con la MISMA conexión: recibe el modelo que
// arma ui/app/02-m-maquina.js (maquinaModelo) con el estado real de la app y lo dibuja. No guarda estado de negocio, no
// inventa trabajo ni simula nada: si cambian los datos (mock o servidor real), cambia la oficina.
//
// Módulos (ui/oficina/):
//   plano.js         dónde va cada sala y cada puesto (sin Three.js)
//   paleta.js        materiales, formas y texturas compartidas; tema claro y oscuro
//   construccion.js  lotes instanciados, losa, paredes cortadas, vidrios y muebles
//   salas.js         Juan IA, Asistente, áreas, aprobaciones, entregables, Roadmap y descanso
//   agentes.js       los personajes en su puesto; pose, ojos, pantalla y lámpara según su estado real
//   comunicacion.js  líneas de puntos con pulsos entre puestos y documentos que viajan
//   carteles.js      rótulos de tamaño fijo que no se pisan, y las pastillas de estado
//   camara.js        encuadres, vuelos y límites
//   escena.js        (este) une todo: renderer, luces, bucle, toques, API para 02-m-maquina.js
//
// La API es la misma que tenía la máquina (crearMaquina), así 02-m-maquina.js no cambia su forma de usarla.
import * as THREE from 'three'
import { OrbitControls } from '/ui/vendor/three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from '/ui/vendor/three/addons/environments/RoomEnvironment.js'
import { armarPlano } from './plano.js'
import { crearPaleta, temaDe } from './paleta.js'
import { crearLote, crearMuebles, construirObra } from './construccion.js'
import { crearSalas } from './salas.js'
import { crearAgentes } from './agentes.js'
import { crearComunicacion } from './comunicacion.js'
import { crearCarteles } from './carteles.js'
import { crearCamara } from './camara.js'

const corto = (t, n) => {
  const l = String(t ?? '').split('\n')[0].trim()
  return l.length > n ? `${l.slice(0, n - 1).trimEnd()}…` : l
}

export function crearOficina(lienzoInicial, opciones) {
  let lienzo = lienzoInicial
  const { oscuro = false, movil = false, quieto = false, alElegir = () => {}, alPasar = () => {}, vista = 'lateral', carteles: cartelesIniciales = false } = opciones
  let verCarteles = Boolean(cartelesIniciales)
  let temaOscuro = oscuro

  // ---------- renderer (nitidez: densidad real de la pantalla y zoom de la app; se baja sola si cuesta) ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  let techoDensidad = movil ? 2 : 2.5
  const proporcion = () => {
    const c = renderer.domElement
    const r = c.isConnected && c.clientWidth ? c.getBoundingClientRect().width / c.clientWidth : 1
    const zoom = (parseFloat(document.documentElement.style.zoom) || 100) / 100
    return Math.min(techoDensidad, (window.devicePixelRatio || 1) * Math.max(1, r, zoom))
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const sombras = !movil
  renderer.shadowMap.enabled = sombras
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false // la obra no se mueve: la sombra se calcula al armarla
  renderer.domElement.className = 'maq-canvas'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  lienzo.appendChild(renderer.domElement)
  renderer.setPixelRatio(proporcion())

  const escena = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04)
  escena.environment = entorno.texture
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 300)
  const controles = new OrbitControls(camara, renderer.domElement)
  Object.assign(controles, { enableDamping: !quieto, dampingFactor: 0.08, minDistance: 2.6, maxDistance: 80, screenSpacePanning: false, zoomToCursor: true })
  // arrastrar mueve la oficina (como agarrar la maqueta y correrla sobre la mesa); girar, con el botón derecho o Ctrl.
  // En el celular: un dedo la mueve; dos dedos acercan y giran.
  controles.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
  controles.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }

  // ---------- luz: una luz de cielo, un sol suave con sombra (solo en PC) y un contraluz frío ----------
  const hemi = new THREE.HemisphereLight()
  const sol = new THREE.DirectionalLight()
  sol.position.set(7, 16, 10)
  sol.castShadow = sombras
  sol.shadow.mapSize.set(2048, 2048)
  sol.shadow.bias = -0.0004
  sol.shadow.normalBias = 0.025
  sol.shadow.radius = 5
  const contra = new THREE.DirectionalLight()
  contra.position.set(-10, 8, -12)
  escena.add(hemi, sol, sol.target, contra)

  const P = crearPaleta(renderer, oscuro)
  const grupo = new THREE.Group()
  escena.add(grupo)
  const visibleDeVerdad = (o) => {
    for (let x = o; x; x = x.parent) if (!x.visible) return false
    return true
  }
  const carteles = crearCarteles({ renderer, camara, getLienzo: () => lienzo, movil, getOscuro: () => temaOscuro, visibleDeVerdad })
  const cam = crearCamara({ camara, controles, quieto, movil, lienzo })
  const com = crearComunicacion({ P, grupo, quieto, movil })
  const agentes = crearAgentes({ P, carteles, grupo, quieto, movil })

  // ---------- armar la oficina con las estaciones del modelo ----------
  let plano = null
  let salas = new Map()
  let lotes = []
  let obra = []
  let salasFab = null
  let firmaPlano = ''
  let primera = true
  function desarmar() {
    for (const s of salas.values()) {
      if (s.cartel) carteles.quitar(s.cartel)
      for (const d of s.desechar) d.dispose()
      s.grupo.removeFromParent()
    }
    salas.clear()
    for (const m of lotes) {
      m.removeFromParent()
      m.dispose()
    }
    lotes = []
    for (const o of obra) o.removeFromParent()
    obra = []
    agentes.quitarTodo()
    com.limpiar()
    salasFab?.destruir()
  }
  function armar(estaciones) {
    plano = armarPlano(estaciones)
    const L = crearLote()
    const M = crearMuebles(P, L)
    obra = construirObra(P, L, plano, grupo)
    salasFab = crearSalas({ P, L, M, grupo, carteles, plano, renderer, sombras, movil, quieto, retrato: () => cam.retrato })
    for (const l of plano.lugares) {
      const s = salasFab.armar(l)
      if (s) salas.set(l.id, s)
    }
    // los agentes en su puesto
    for (const s of salas.values()) {
      if (s.tipo === 'area') {
        for (const a of s.datos.agentes ?? []) {
          const pu = s.puestos.get(a.id)
          if (pu) agentes.crear(a, { x: pu.x, z: pu.z, rot: pu.rot, pantalla: pu.pantalla, color: pu.color, lampara: pu.lampara })
        }
      }
      if (s.tipo === 'coord' && s.datos.agente) agentes.crear(s.datos.agente, s.puesto)
    }
    lotes = L.construir(grupo, sombras)
    // sombra: el sol cubre la oficina entera
    Object.assign(sol.shadow.camera, { left: -plano.ancho * 0.62, right: plano.ancho * 0.62, top: plano.fondo * 0.75, bottom: -plano.fondo * 0.75, near: 1, far: 60 })
    sol.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
    // lo que tiene que entrar en cuadro: las esquinas de la losa y de las paredes altas
    const W = plano.ancho / 2
    const D = plano.fondo / 2
    const pts = []
    // (la losa sobresale 0,15 y baja 0,31: su canto también entra)
    for (const x of [-W - 0.15, W + 0.15]) for (const z of [-D - 0.15, D + 0.15]) for (const y of [-0.31, z < 0 || x < 0 ? 1.6 : 0.2]) pts.push(new THREE.Vector3(x, y, z))
    // (los carteles de arriba de la pared se acomodan solos: no se les reserva lugar, así la oficina se ve más grande)
    const nucleo = salas.get('asistente')?.l ?? { x: 0, z: 0 }
    cam.encuadrar(pts, new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(nucleo.x, 0, nucleo.z), { x: W, z: D })
    temaSalas(temaOscuro)
  }
  const temaSalas = (osc) => {
    for (const s of salas.values()) for (const f of s.alTema) f(osc)
  }

  // ---------- actualizar con el modelo real ----------
  let modeloActual = null
  let movimiento = false
  let elegido = null
  let siguiendo = null
  let encimaSala = null
  let encimaAgente = null
  let resaltada = null
  const anclaAgente = (id) => {
    for (const s of salas.values()) {
      const pu = s.puestos?.get(id)
      if (pu) return new THREE.Vector3(pu.esc.x, 0.7, pu.esc.z)
    }
    const f = agentes.figuras.get(id)
    return f ? f.g.position.clone().setY(0.9) : null
  }
  const salaDeAgente = (id) => [...salas.values()].find((s) => s.puestos?.has(id) || (s.tipo === 'coord' && s.datos?.agente?.id === id))

  function actualizar(modelo) {
    modeloActual = modelo
    const firma = modelo.estaciones.map((e) => `${e.id}:${(e.agentes ?? []).map((a) => a.id).join(',')}:${e.agente?.id ?? ''}`).join('|')
    if (firma !== firmaPlano) {
      desarmar()
      armar(modelo.estaciones)
      firmaPlano = firma
      primera = true
      cam.vista(vistaActual, true)
      redimensionar()
    }
    // estaciones y figuras
    const tareaDe = new Map(modelo.paquetes.filter((p) => p.ref?.tipo === 'agente').map((p) => [p.quien, p]))
    for (const e of modelo.estaciones) {
      const s = salas.get(e.id)
      if (!s) continue
      s.actualizar(e)
      s.cartel?.userData.dibujar({ ...e.pantalla, color: e.color || '' })
      if (s.cartel) s.cartel.userData.alerta = Boolean(e.pantalla.alerta)
      for (const a of [...(e.agentes ?? []), ...(e.agente ? [e.agente] : [])]) {
        const p = tareaDe.get(a.id)
        agentes.actualizar(a, { tarea: p ? corto(p.paso || p.titulo, 34) : '' })
      }
      // el Asistente mira al área a la que le dio trabajo
      if (e.tipo === 'coord' && e.agente) {
        const f = agentes.figuras.get(e.agente.id)
        const destino = e.apuntaA ? salas.get(e.apuntaA) : null
        if (f) f.giroObjetivo = destino ? Math.atan2(destino.ancla.x - f.g.position.x, destino.ancla.z - f.g.position.z) : 0
      }
    }
    // documentos: cada paquete del modelo es un documento real (una tarea, un pedido, una entrega, una consulta)
    const vistos = new Set()
    const indice = new Map()
    for (const p of modelo.paquetes) {
      if (p.visible === false) continue
      const s = salas.get(p.estacion)
      if (!s) continue
      const grupoIdx = `${p.estacion}|${p.estacion === 'control' ? p.estado === 'rechazado' : ''}|${s.tipo === 'area' && p.quien && s.puestos?.has(p.quien) ? p.quien + p.estado : ''}`
      const i = indice.get(grupoIdx) ?? 0
      indice.set(grupoIdx, i + 1)
      const destino = s.lugarDoc(p, i)
      if (!destino) continue
      vistos.add(p.id)
      const estadoDoc = p.ref?.tipo === 'juan' ? 'juan' : p.estado
      const existia = com.docs.get(p.id)
      const otraSala = existia && existia.estacion !== p.estacion
      let desde = null
      if (!existia && !primera && p.desde) {
        // viene de otra sala: del puesto del agente si sale de un área; si no, del ancla de la sala de origen
        const origen = salas.get(p.desde)
        desde = origen?.tipo === 'area' && p.quien ? anclaAgente(p.quien) : origen?.ancla?.clone() ?? null
      }
      const d = com.documento(p.id, estadoDoc, destino, { desde, aparecer: !primera, otraSala, elegible: { tipo: 'paquete', id: p.id } })
      d.estacion = p.estacion
      d.quien = p.quien
    }
    for (const id of com.docs.keys()) if (!vistos.has(id)) com.quitarDoc(id)
    // comunicación: solo donde hay trabajo de verdad (modelo.flujos), de puesto a puesto
    const asis = salas.get('asistente')
    const control = salas.get('control')
    const entregas = salas.get('entregas')
    const lista = []
    for (const f of modelo.flujos ?? []) {
      if (f.de === 'asistente' && f.a.startsWith('area:')) {
        const area = modelo.estaciones.find((e) => e.id === f.a)
        const trabajan = (area?.agentes ?? []).filter((a) => a.estado === 'trabaja')
        if (trabajan.length && asis) for (const a of trabajan) lista.push({ clave: `asis>${a.id}`, de: asis.ancla, a: anclaAgente(a.id), color: area.color, fuerza: 1, tareas: [`ag:${a.id}`] })
        else if (asis && salas.get(f.a)) lista.push({ clave: `asis>${f.a}`, de: asis.ancla, a: salas.get(f.a).ancla, color: f.color, fuerza: f.fuerza, tareas: [] })
      } else if (f.a === 'control' && control) {
        const esperan = modelo.paquetes.filter((p) => p.estacion === 'control' && p.estado === 'espera' && p.desde === f.de)
        if (f.de === 'juan' && salas.get('juan')) lista.push({ clave: 'juan>control', de: salas.get('juan').ancla, a: control.ancla, rojo: true, fuerza: f.fuerza, tareas: esperan.map((p) => p.id) })
        else {
          const porAgente = new Map()
          for (const p of esperan) porAgente.set(p.quien, [...(porAgente.get(p.quien) ?? []), p.id])
          for (const [quien, ids] of porAgente) {
            const de = quien ? anclaAgente(quien) : salas.get(f.de)?.ancla
            if (de) lista.push({ clave: `${quien ?? f.de}>control`, de, a: control.ancla, rojo: true, fuerza: ids.length, tareas: ids })
          }
        }
      } else if (f.de === 'control' && f.a === 'entregas' && control && entregas) {
        lista.push({ clave: 'control>entregas', de: control.ancla, a: entregas.ancla, fuerza: f.fuerza, tareas: modelo.paquetes.filter((p) => p.estacion === 'entregas').map((p) => p.id) })
      }
    }
    com.enlazar(lista.filter((x) => x.de && x.a))
    primera = false
    movimiento = Boolean(modelo.flujos?.length || modelo.pensando || modelo.paquetes.some((p) => p.estado === 'trabaja'))
    pintarMarcas()
    sucio = true
  }

  // ---------- elegir, pasar el mouse, seguir ----------
  const matGris = new THREE.MeshBasicMaterial({ color: 0x8a857d, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })
  let responsable = null
  function pintarMarcas() {
    const seguido = siguiendo ? modeloActual?.paquetes.find((p) => p.id === siguiendo) : null
    for (const s of salas.values()) {
      const sel = elegido?.tipo === 'estacion' && elegido.id === s.id
      const gris = encimaSala === s.id || resaltada === s.id || (seguido && seguido.estacion === s.id)
      s.pintarMarco(sel ? 'elegida' : gris ? 'encima' : null)
    }
    // al seguir una tarea (o elegirla), se ve el nombre de su responsable
    const idPaq = elegido?.tipo === 'paquete' ? elegido.id : siguiendo
    responsable = idPaq ? modeloActual?.paquetes.find((p) => p.id === idPaq)?.quien ?? null : null
    for (const f of agentes.figuras.values()) {
      const sel = elegido?.tipo === 'agente' && elegido.id === f.id
      const gris = encimaAgente === f.id || (seguido && seguido.quien === f.id && seguido.estacion.startsWith('area:'))
      f.aro.visible = sel || gris
      f.aro.material = sel ? P.mat.rojo : matGris
      // al seguir una tarea, los demás se aquietan (sin ocultarse)
      f.calma = seguido && !(seguido.quien === f.id) ? 0.25 : 1
    }
  }
  const rayo = new THREE.Raycaster()
  const tmpToque = new THREE.Vector3()
  const ALTO_CABEZA = new THREE.Vector3(0, 0.75, 0)
  const puntero = new THREE.Vector2()
  function tocado(ev) {
    const r = renderer.domElement.getBoundingClientRect()
    puntero.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    rayo.setFromCamera(puntero, camara)
    // con el dedo, el agente más cercano en pantalla (hasta 24 px): en el celular las figuras son chicas
    if (ev.pointerType === 'touch') {
      let mejor = null
      let dMin = 24
      for (const f of agentes.figuras.values()) {
        const v = f.g.getWorldPosition(tmpToque).add(ALTO_CABEZA).project(camara)
        if (v.z > 1) continue
        const d = Math.hypot(((v.x + 1) / 2) * r.width - (ev.clientX - r.left), ((1 - v.y) / 2) * r.height - (ev.clientY - r.top))
        if (d < dMin) {
          dMin = d
          mejor = f
        }
      }
      if (mejor) return { tipo: 'agente', id: mejor.id }
    }
    // primero los agentes (su volumen invisible), después los documentos, después las salas
    const ag = rayo.intersectObjects(agentes.proxies, false)[0]
    if (ag) return ag.object.userData.elegible
    const docs = [...com.docs.values()].map((d) => d.malla).filter((m) => m.visible)
    const doc = rayo.intersectObjects(docs, false)[0]
    if (doc) return doc.object.userData.elegible
    // las salas: cada una es un volumen invisible de 1,6 de alto y, con la cámara baja, el de una sala de adelante tapa
    // el piso de la de atrás. Gana la sala donde el rayo toca el piso; si toca fuera (p. ej. la pared del fondo, una
    // pantalla o el cerebro, que quedan delante de ese punto), la más lejana que atravesó.
    const golpes = rayo.intersectObjects([...salas.values()].map((s) => s.proxy).filter(Boolean), false)
    if (!golpes.length) return null
    const piso = rayo.ray.intersectPlane(PISO, tmpPiso)
    const enPiso = piso && golpes.find((g) => {
      const l = salas.get(g.object.userData.elegible.id)?.l
      return l && Math.abs(piso.x - l.x) <= l.w / 2 && Math.abs(piso.z - l.z) <= l.d / 2
    })
    return (enPiso ?? golpes[golpes.length - 1]).object.userData.elegible
  }
  const PISO = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02)
  const tmpPiso = new THREE.Vector3()
  let inicio = null
  const alBajar = (ev) => (inicio = { x: ev.clientX, y: ev.clientY })
  const alSoltar = (ev) => {
    if (!inicio || Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > (ev.pointerType === 'touch' ? 10 : 6)) return
    inicio = null
    alElegir(tocado(ev))
  }
  let ultimoPaso = 0
  const alMover = (ev) => {
    if (ev.pointerType === 'touch' || interactuando || performance.now() - ultimoPaso < 60) return
    ultimoPaso = performance.now()
    const d = tocado(ev)
    const ag = d?.tipo === 'agente' ? d.id : null
    const sa = d?.tipo === 'estacion' ? d.id : null
    if (ag !== encimaAgente || sa !== encimaSala) {
      encimaAgente = ag
      encimaSala = sa
      pintarMarcas()
      sucio = true
    }
    // la mano: se agarra en cualquier lado; el dedo, sobre lo que se elige (un agente o un documento)
    renderer.domElement.style.cursor = d && d.tipo !== 'estacion' ? 'pointer' : 'grab'
    const r = renderer.domElement.getBoundingClientRect()
    alPasar(d, ((ev.clientX - r.left) / r.width) * lienzo.clientWidth, ((ev.clientY - r.top) / r.height) * lienzo.clientHeight)
  }
  const alSalir = () => {
    encimaAgente = encimaSala = null
    pintarMarcas()
    alPasar(null)
  }
  renderer.domElement.addEventListener('pointerdown', alBajar)
  renderer.domElement.addEventListener('pointerup', alSoltar)
  renderer.domElement.addEventListener('pointermove', alMover)
  renderer.domElement.addEventListener('pointerleave', alSalir)

  function elegir(sel) {
    elegido = sel
    pintarMarcas()
    sucio = true
  }

  // ---------- cámara ----------
  let vistaActual = vista
  let modo = 'general'
  function camaraA(nombre, id, instantaneo = false) {
    if (nombre === 'estacion') {
      const f = agentes.figuras.get(id)
      if (f) return cam.enfocar(f.g.position.clone().setY(0.8), 1.2)
      const s = salas.get(id)
      // una sala con algo principal (el cerebro de Juan IA, el escritorio del dueño) se enfoca en eso
      if (s?.foco) return cam.enfocar(s.foco.punto.clone(), s.foco.tam)
      if (s) return cam.enfocar(new THREE.Vector3(s.l.x, 0.6, s.l.z), Math.max(s.l.w, s.l.d))
      return
    }
    vistaActual = nombre
    cam.vista(nombre, instantaneo)
  }

  // ---------- tema y tamaño ----------
  function tema(osc) {
    temaOscuro = osc
    const p = temaDe(osc)
    P.tema(osc)
    escena.background = new THREE.Color(p.fondo)
    hemi.color.setHex(p.hemi[0])
    hemi.groundColor.setHex(p.hemi[1])
    hemi.intensity = p.hemi[2]
    sol.color.setHex(p.sol[0])
    sol.intensity = p.sol[1]
    contra.color.setHex(p.contra[0])
    contra.intensity = p.contra[1]
    escena.environmentIntensity = p.entorno
    renderer.toneMappingExposure = p.exposicion
    com.tema(osc)
    temaSalas(osc)
    carteles.redibujar()
    sucio = true
  }
  let sucio = true
  function redimensionar() {
    const w = lienzo.clientWidth || 1
    const h = lienzo.clientHeight || 1
    const pr = proporcion()
    const cambioDensidad = pr !== renderer.getPixelRatio()
    renderer.setPixelRatio(pr)
    renderer.setSize(w, h, false)
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    if (cambioDensidad) carteles.redibujar()
    carteles.escalarTodos()
    const retrato = h > w * 1.05
    if (retrato !== cam.retrato || !iniciado) {
      iniciado = true
      cam.setRetrato(retrato)
      if (modo === 'interna') cam.modo('interna', true)
      else cam.vista(vistaActual, true)
    } else cam.reencajar()
    sucio = true
  }
  let iniciado = false
  const obs = new ResizeObserver(() => redimensionar())
  obs.observe(lienzo)

  // ---------- el bucle ----------
  let pausado = false
  let corriendo = true
  let anterior = performance.now()
  let t = 0
  let cuadro = 0
  let ultimoDibujo = 0
  let interactuando = false
  let cuadroCarteles = 0
  // densidad adaptable: si cuesta sostener el movimiento, baja la nitidez de a poco (nunca menos de 1)
  let lentos = 0
  controles.addEventListener('start', () => {
    interactuando = true
    renderer.domElement.style.cursor = 'grabbing'
  })
  controles.addEventListener('end', () => {
    interactuando = false
    renderer.domElement.style.cursor = 'grab'
  })
  controles.addEventListener('change', () => (sucio = true))
  const tmp = new THREE.Vector3()
  function bucle(ahora) {
    if (!corriendo) return
    cuadro = requestAnimationFrame(bucle)
    const vivo = !pausado && !quieto && (movimiento || com.hayViajes() || com.hayEnlaces() || siguiendo)
    // quieto o en pausa: solo se dibuja si algo cambió (la cámara, un dato); sin trabajo, 20 cuadros por segundo
    const minimo = vivo || cam.volando || interactuando ? 0 : pausado || quieto ? Infinity : 50
    if (!sucio && ahora - ultimoDibujo < minimo) return
    const dtReal = Math.min(0.1, (ahora - anterior) / 1000)
    if (vivo && ultimoDibujo && ahora - ultimoDibujo > 26 && !document.hidden) {
      if (++lentos > 90 && techoDensidad > 1) {
        techoDensidad = Math.max(1, techoDensidad - 0.25)
        lentos = 0
        redimensionar()
      }
    } else lentos = Math.max(0, lentos - 1)
    ultimoDibujo = ahora
    sucio = false
    anterior = ahora
    const dt = Math.min(0.05, dtReal)
    const dtm = pausado || quieto ? 0 : dt
    t += dtm
    const k = quieto ? 1 : pausado ? 0 : Math.min(1, dt * 6)
    for (const s of salas.values()) s.animar(dtm, t, quieto ? 1 : pausado ? 0 : Math.min(1, dt * 2.5))
    for (const f of agentes.figuras.values()) agentes.animar(f, dtm, t, k)
    P.texRenglones.offset.y -= dtm * 0.25
    com.animar(dt, dtm, t, siguiendo)
    com.animarDocs(pausado ? 0 : dt, dtm, t, elegido?.tipo === 'paquete' ? elegido.id : siguiendo)
    // carteles: qué se ve según el modo, los nombres, lo elegido y lo que tenés bajo el mouse
    const interna = modo === 'interna'
    for (const s of salas.values()) {
      if (!s.cartel) continue
      const sel = elegido?.tipo === 'estacion' && elegido.id === s.id
      s.cartel.userData.quiere = verCarteles || interna || sel || encimaSala === s.id || resaltada === s.id
      s.cartel.userData.prioridad = sel ? 9 : s.cartel.userData.alerta ? 7 : 5
    }
    for (const f of agentes.figuras.values()) {
      const sel = (elegido?.tipo === 'agente' && elegido.id === f.id) || responsable === f.id
      const cerca = camara.position.distanceTo(f.g.getWorldPosition(tmp)) < (movil ? 6 : 8)
      f.nombre.userData.quiere = verCarteles || interna || sel || encimaAgente === f.id || cerca
      f.nombre.userData.prioridad = sel || encimaAgente === f.id ? 9 : 3
      const e = f.pide ? 'pide' : f.estadoActual
      f.estado.userData.quiere = e === 'pide' || ((interna || cerca || sel) && e !== 'libre')
      f.estado.userData.prioridad = e === 'pide' ? 8 : 2
      // si se ven los dos, la pastilla va a la izquierda del nombre (corrimiento fijo en pantalla)
      f.estado.userData.centroBase.x = f.nombre.userData.quiere ? 0.5 + (f.nombre.userData.tamano.ancho / 2 + 15) / 24 : 0.5
      f.tarea.userData.quiere = Boolean(f.textoTarea) && f.estadoActual === 'trabaja' && (interna || sel)
      f.tarea.userData.prioridad = sel ? 8 : 1
      f.tarea.position.set(0, 0.8, 0.62)
    }
    if (++cuadroCarteles % 5 === 1 || interactuando || cam.volando) carteles.acomodar()
    carteles.mostrar()
    if (siguiendo) {
      const d = com.docs.get(siguiendo)
      cam.seguir(d ? () => d.malla.getWorldPosition(tmp) : null)
    }
    cam.animar(dtReal)
    renderer.render(escena, camara)
  }
  const visible = () => !document.hidden && lienzo.isConnected
  function reanudar() {
    if (corriendo || !visible()) return
    corriendo = true
    anterior = performance.now()
    sucio = true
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
  tema(oscuro)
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
    controles.dispose()
    desarmar()
    agentes.destruir()
    com.destruir()
    carteles.destruir()
    matGris.dispose()
    P.destruir()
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
    seguir(id) {
      siguiendo = id || null
      if (!siguiendo) cam.seguir(null)
      pintarMarcas()
      sucio = true
    },
    camara: camaraA,
    /** Lo que tapa el panel abierto, en fracción del lienzo (para que lo enfocado quede a la vista). */
    reservar(der, abajo) {
      cam.reservar(der, abajo)
    },
    /** "General": la oficina completa y limpia. "Interna": la misma, más de cerca, con el detalle de cada puesto. */
    modo(m) {
      modo = m === 'interna' ? 'interna' : 'general'
      cam.modo(modo)
      sucio = true
    },
    pausar(si) {
      pausado = Boolean(si)
      sucio = true
    },
    carteles(si) {
      verCarteles = Boolean(si)
      sucio = true
    },
    resaltar(id) {
      resaltada = id || null
      pintarMarcas()
      sucio = true
    },
    explorar() {},
    tema,
    redimensionar,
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
      const obj = sel?.tipo === 'agente' ? agentes.figuras.get(sel.id)?.g : sel?.tipo === 'estacion' ? salas.get(sel.id)?.proxy : com.docs.get(sel?.id)?.malla
      if (!obj) return null
      // una sala con algo principal (cerebro, escritorio): ese punto
      const foco = sel.tipo === 'estacion' ? salas.get(sel.id)?.foco : null
      const v = foco ? foco.punto.clone().add(new THREE.Vector3(0, 0.3, 0)).project(camara) : obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, sel.tipo === 'agente' ? 0.75 : 1.2, 0)).project(camara)
      return { x: ((v.x + 1) / 2) * lienzo.clientWidth, y: ((1 - v.y) / 2) * lienzo.clientHeight }
    },
    /** Para medir (pruebas): llamadas de dibujo y triángulos del último cuadro. */
    info: () => ({ nombresVisibles: [...agentes.figuras.values()].filter((f) => f.nombre.visible).map((f) => f.id), llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, geometrias: renderer.info.memory.geometries, texturas: renderer.info.memory.textures, densidad: renderer.getPixelRatio() }),
    destruir,
  }
}
// el nombre de siempre (02-m-maquina.js lo importa así)
export const crearMaquina = crearOficina
