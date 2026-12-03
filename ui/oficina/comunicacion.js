// Comunicación de oficina (reemplaza las cintas de la máquina): líneas finas de puntos que se arquean entre dos puestos
// solo mientras hay trabajo real entre ellos, con pulsos que las recorren, y documentos (carpetas y hojas) que viajan
// cuando algo cambia de lugar de verdad (un pedido que aprobás va de la mesa de aprobaciones a Entregables).
// Sin tráfico no se dibuja nada. Al seguir una tarea, solo su recorrido queda marcado; lo demás queda tenue.
// Todos los puntos son UNA malla instanciada y todos los pulsos, otra: dos llamadas de dibujo para toda la red.
import * as THREE from 'three'

const COLOR_LINEA = { claro: 0x3b3632, oscuro: 0xf0dcc0 }

export function crearComunicacion({ P, grupo, quieto, movil }) {
  const { geo, mat } = P
  const MAX_PUNTOS = movil ? 700 : 1400
  const MAX_PULSOS = movil ? 80 : 160
  const matPunto = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const puntos = new THREE.InstancedMesh(geo.punto, matPunto, MAX_PUNTOS)
  const pulsos = new THREE.InstancedMesh(geo.pulso, matPunto, MAX_PULSOS)
  puntos.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  pulsos.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  puntos.count = pulsos.count = 0
  puntos.frustumCulled = pulsos.frustumCulled = false
  puntos.renderOrder = pulsos.renderOrder = 4
  // colores por instancia (se crean al primer uso)
  puntos.setColorAt(0, new THREE.Color())
  pulsos.setColorAt(0, new THREE.Color())
  grupo.add(puntos, pulsos)

  let osc = false
  const base = new THREE.Color()
  const fondo = new THREE.Color()
  const enlaces = new Map()

  /** lista: [{ clave, de: Vector3, a: Vector3, color (hex o ''), fuerza, rojo, tareas: [ids de paquete] }] */
  function enlazar(lista) {
    const vivos = new Set()
    for (const e of lista) {
      vivos.add(e.clave)
      let x = enlaces.get(e.clave)
      const firma = `${e.de.x.toFixed(2)},${e.de.z.toFixed(2)}>${e.a.x.toFixed(2)},${e.a.z.toFixed(2)}`
      if (!x) {
        x = { vida: 0 }
        enlaces.set(e.clave, x)
      }
      if (x.firma !== firma) {
        const d = e.de.distanceTo(e.a)
        const medio = e.de.clone().lerp(e.a, 0.5)
        medio.y = Math.max(e.de.y, e.a.y) + 0.5 + d * 0.16
        x.curva = new THREE.QuadraticBezierCurve3(e.de.clone(), medio, e.a.clone())
        x.largo = x.curva.getLength()
        x.firma = firma
      }
      Object.assign(x, { objetivo: 1, fuerza: Math.min(4, e.fuerza ?? 1), rojo: Boolean(e.rojo), tareas: new Set(e.tareas ?? []), acento: e.color ? new THREE.Color(e.color) : null })
    }
    for (const [k, x] of enlaces) if (!vivos.has(k)) x.objetivo = 0
  }

  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const s1 = new THREE.Vector3()
  const p = new THREE.Vector3()
  const col = new THREE.Color()
  const rojo = new THREE.Color(0xc0392b)
  function animar(dt, dtm, t, siguiendo) {
    base.setHex(osc ? COLOR_LINEA.oscuro : COLOR_LINEA.claro)
    fondo.setHex(osc ? 0x2b2926 : 0xf3eee5)
    let n = 0
    let np = 0
    for (const [k, x] of enlaces) {
      x.vida += (x.objetivo - x.vida) * (quieto ? 1 : Math.min(1, dt * 3))
      if (x.objetivo === 0 && x.vida < 0.01) {
        enlaces.delete(k)
        continue
      }
      // al seguir una tarea, lo que no es suyo queda tenue (menos puntos, sin pulsos)
      const ajeno = siguiendo && !x.tareas.has(siguiendo)
      const propio = siguiendo && !ajeno
      const paso = movil ? 0.16 : 0.12
      const cuantos = Math.max(4, Math.round(x.largo / paso))
      const tinte = x.rojo ? rojo : x.acento
      for (let i = 1; i < cuantos && n < MAX_PUNTOS; i++) {
        if (ajeno && i % 3) continue
        x.curva.getPointAt(i / cuantos, p)
        const sz = propio ? 1.35 : 1
        m4.compose(p, q, s1.set(sz, sz, sz))
        puntos.setMatrixAt(n, m4)
        col.copy(base)
        if (tinte) col.lerp(tinte, 0.35)
        col.lerp(fondo, 1 - x.vida * (ajeno ? 0.35 : propio ? 1 : 0.7))
        puntos.setColorAt(n++, col)
      }
      if (ajeno || quieto) continue
      const k2 = 1 + Math.round(x.fuerza)
      const vel = 0.9 + x.fuerza * 0.15
      for (let j = 0; j < k2 && np < MAX_PULSOS; j++) {
        const u = (((t * vel) / x.largo + j / k2) % 1 + 1) % 1
        x.curva.getPointAt(u, p)
        const sz = (0.7 + 0.5 * Math.sin(u * Math.PI)) * (propio ? 1.4 : 1)
        m4.compose(p, q, s1.set(sz, sz, sz))
        pulsos.setMatrixAt(np, m4)
        col.copy(tinte ?? base)
        if (!tinte && !osc) col.lerp(new THREE.Color(0x8a7a66), 0.2)
        col.lerp(fondo, 1 - x.vida)
        pulsos.setColorAt(np++, col)
      }
    }
    puntos.count = n
    pulsos.count = np
    puntos.instanceMatrix.needsUpdate = pulsos.instanceMatrix.needsUpdate = true
    if (puntos.instanceColor) puntos.instanceColor.needsUpdate = true
    if (pulsos.instanceColor) pulsos.instanceColor.needsUpdate = true
    void dtm
  }

  // ---------- documentos ----------
  const formas = { carpeta: geo.carpeta, hoja: geo.hoja, tarjeta: geo.tarjeta }
  const materiales = { trabaja: mat.docTrabaja, fila: mat.docFila, espera: mat.docEspera, listo: mat.docListo, rechazado: mat.docRechazado, revision: mat.docRevision, juan: mat.docJuan }
  const docs = new Map()
  /** Pone o mueve un documento. destino: { pos, ry, forma }.
   * opc.desde: de dónde viene (Vector3) si es nuevo y llega de otra sala (viaja en arco);
   * opc.aparecer: si es nuevo y no viaja, crece en su lugar (al abrir la oficina aparece quieto, sin repetir nada);
   * opc.otraSala: ya existía y cambió de sala (viaja); si no, solo se desliza a su nuevo lugar en la fila. */
  function documento(id, estado, destino, opc = {}) {
    let d = docs.get(id)
    const forma = formas[destino.forma] ?? geo.carpeta
    if (!d) {
      const m = new THREE.Mesh(forma, materiales[estado] ?? mat.docTrabaja)
      m.userData.elegible = opc.elegible
      m.renderOrder = 1
      grupo.add(m)
      d = { id, malla: m, destino: destino.pos.clone(), ry: destino.ry ?? 0 }
      docs.set(id, d)
      if (opc.desde && !quieto) {
        m.position.copy(opc.desde)
        viajar(d, opc.desde, destino.pos)
      } else {
        m.position.copy(destino.pos)
        m.scale.setScalar(opc.aparecer && !quieto ? 0.01 : 1)
      }
    } else if (opc.otraSala && !quieto && d.destino.distanceToSquared(destino.pos) > 0.0004) {
      viajar(d, d.malla.position.clone(), destino.pos)
    }
    d.saliendo = false
    d.destino.copy(destino.pos)
    d.ry = destino.ry ?? 0
    d.malla.geometry = forma
    d.malla.material = materiales[estado] ?? mat.docTrabaja
    d.estado = estado
    return d
  }
  function viajar(d, de, a) {
    const medio = de.clone().lerp(a, 0.5)
    medio.y = Math.max(de.y, a.y) + 0.6 + de.distanceTo(a) * 0.18
    d.viaje = { curva: new THREE.QuadraticBezierCurve3(de.clone(), medio, a.clone()), u: 0 }
  }
  function quitarDoc(id) {
    const d = docs.get(id)
    if (d) d.saliendo = true
  }
  function animarDocs(dt, dtm, t, elegido) {
    for (const [id, d] of docs) {
      const m = d.malla
      if (d.saliendo) {
        m.scale.multiplyScalar(quieto ? 0 : Math.max(0, 1 - dt * 6))
        if (m.scale.x < 0.05 || quieto) {
          m.removeFromParent()
          docs.delete(id)
        }
        continue
      }
      if (d.viaje) {
        d.viaje.u = Math.min(1, d.viaje.u + dtm * 0.75)
        const k = d.viaje.u < 0.5 ? 2 * d.viaje.u * d.viaje.u : 1 - Math.pow(-2 * d.viaje.u + 2, 2) / 2
        d.viaje.curva.getPoint(k, m.position)
        m.rotation.set(0, d.ry + (1 - k) * 0.6, 0)
        if (d.viaje.u >= 1) d.viaje = null
      } else {
        m.position.lerp(d.destino, quieto ? 1 : Math.min(1, dt * 6))
        m.rotation.set(0, d.ry, 0)
        // la tarea de alguien que trabaja respira apenas (está en uso)
        if (d.estado === 'trabaja' && !quieto) m.position.y = d.destino.y + 0.012 + Math.sin(t * 2.4 + id.length) * 0.008
      }
      const objetivo = elegido === id ? 1.45 : 1
      const sc = m.scale.x + (objetivo - m.scale.x) * (quieto ? 1 : Math.min(1, dt * 5))
      m.scale.setScalar(sc)
    }
  }

  return {
    enlazar,
    animar,
    documento,
    quitarDoc,
    animarDocs,
    docs,
    hayViajes: () => [...docs.values()].some((d) => d.viaje || d.saliendo) || [...enlaces.values()].some((x) => Math.abs(x.objetivo - x.vida) > 0.02),
    hayEnlaces: () => enlaces.size > 0,
    tema: (o) => (osc = o),
    limpiar() {
      for (const d of docs.values()) d.malla.removeFromParent()
      docs.clear()
      enlaces.clear()
    },
    destruir() {
      this.limpiar()
      puntos.dispose()
      pulsos.dispose()
      matPunto.dispose()
    },
  }
}
