import { getStoredToken, request } from './client'

export function fetchHabilitada() {
  return request('/api/mensajes/habilitada')
}

/** El mensaje directo con otra persona del equipo (como un DM de Discord); se crea la primera vez. */
// Privado con otro cliente: lo ven solo ellos dos (el equipo de ATV no).
export function abrirPrivado(clienteId) {
  return request('/api/mensajes/privados', { method: 'POST', body: JSON.stringify({ cliente_id: clienteId }) })
}

// Privado de alguien del equipo con un cliente: lo ven solo ellos dos (ni el resto del equipo).
export function abrirDm(clienteId) {
  return request('/api/mensajes/dm', { method: 'POST', body: JSON.stringify({ cliente_id: clienteId }) })
}

// Clientes de la comunidad por nombre (desde 3 letras, hasta 5): nunca la lista entera.
export function vistaPreviaFathom(url) {
  return request(`/api/mensajes/vista-previa?url=${encodeURIComponent(url)}`)
}

export function buscarClientes(q) {
  return request(`/api/mensajes/buscar-clientes?q=${encodeURIComponent(q)}`)
}

export function abrirDirecto(adminId) {
  return request('/api/mensajes/directos', { method: 'POST', body: JSON.stringify({ admin_id: adminId }) })
}

// Toda la conversación en texto plano (solo equipo), para descargarla como .txt.
export function fetchTextoCanal(canalId) {
  return request(`/api/mensajes/canales/${canalId}/texto`)
}

export function fetchCanales() {
  return request('/api/mensajes/canales')
}

export function fetchNoLeidos() {
  return request('/api/mensajes/no-leidos')
}

export const buscarEnCanal = (canalId, q) => request(`/api/mensajes/canales/${canalId}/buscar?q=${encodeURIComponent(q)}`)

export function fetchMensajes(canalId, { antesDe, despuesDe, hasta } = {}) {
  const q = new URLSearchParams()
  if (antesDe != null) q.set('antes_de', antesDe)
  if (despuesDe != null) q.set('despues_de', despuesDe)
  if (hasta != null) q.set('hasta', hasta)
  const sufijo = q.toString() ? `?${q}` : ''
  return request(`/api/mensajes/canales/${canalId}/mensajes${sufijo}`)
}

export function enviarMensaje(canalId, texto, respuestaA = null, menciones = [], adjuntos = [], como = null, encuesta = null) {
  return request(`/api/mensajes/canales/${canalId}/mensajes`, {
    method: 'POST',
    body: JSON.stringify({ texto, respuesta_a: respuestaA, menciones, adjuntos, ...(como ? { como } : {}), ...(encuesta ? { encuesta } : {}) }),
  })
}

// Encuestas (canales de la comunidad): votar otra opción cambia el voto; la misma lo saca.
export function votarEncuesta(mensajeId, opcion) {
  return request(`/api/mensajes/${mensajeId}/voto`, { method: 'PUT', body: JSON.stringify({ opcion }) })
}

// Área VA: las cuentas del equipo a nombre de las que puede escribir (vacío para el resto).
export function fetchEnviarComo() {
  return request('/api/mensajes/enviar-como')
}

/** Sube un archivo con progreso (fetch no informa el avance de subida; XMLHttpRequest sí). */
export function subirAdjunto(canalId, archivo, alAvanzar, como = null) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/mensajes/canales/${canalId}/adjuntos${como ? `?como=${como}` : ''}`)
    const token = getStoredToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => e.lengthComputable && alAvanzar?.(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      let data = {}
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        // respuesta sin JSON (por ejemplo, un 413 del proxy)
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data)
      else if (xhr.status === 413) reject(new Error('El archivo pesa más de 500 MB.'))
      else reject(new Error(typeof data.detail === 'string' ? data.detail : 'No se pudo subir el archivo.'))
    }
    xhr.onerror = () => reject(new Error('Se cortó la conexión al subir el archivo.'))
    const form = new FormData()
    form.append('archivo', archivo)
    xhr.send(form)
  })
}

let equipoCache = null
export function crearCanal(nombre, descripcion, roles) {
  return request('/api/mensajes/canales', { method: 'POST', body: JSON.stringify({ nombre, descripcion, roles }) })
}

export function editarCanal(canalId, cambios) {
  return request(`/api/mensajes/canales/${canalId}`, { method: 'PATCH', body: JSON.stringify(cambios) })
}

// Mueve el chat de un cliente a "Inactivos" o lo devuelve a su grupo (lo ve todo el equipo).
export function marcarInactivo(canalId, inactivo) {
  return request(`/api/mensajes/canales/${canalId}/inactivo`, { method: 'PUT', body: JSON.stringify({ inactivo }) })
}

// El orden de los canales (como en Discord, solo admins): la lista de ids de arriba a abajo.
export function ordenarCanales(ids) {
  return request('/api/mensajes/canales-orden', { method: 'PUT', body: JSON.stringify({ ids }) })
}

// Pausa: el cliente solo puede leer su canal hasta que Ventas lo reanude. Admins, Ventas y Sistemas.
export function marcarPausa(canalId, pausa) {
  return request(`/api/mensajes/canales/${canalId}/pausa`, { method: 'PUT', body: JSON.stringify({ pausa }) })
}

// Cambia el plan del cliente en su ficha (arrastrando su chat a otro grupo). Admins, Ventas y Sistemas.
export function cambiarPlan(canalId, plan) {
  return request(`/api/mensajes/canales/${canalId}/plan`, { method: 'PUT', body: JSON.stringify({ plan }) })
}

// Boost de prueba por 7 días: { prueba, puede, plan, dias }; dar lo pone, terminar lo devuelve al plan de antes.
export const fetchPruebaBoost = (canalId) => request(`/api/mensajes/canales/${canalId}/prueba-boost`)
export const darPruebaBoost = (canalId) => request(`/api/mensajes/canales/${canalId}/prueba-boost`, { method: 'POST' })
export const terminarPruebaBoost = (canalId) => request(`/api/mensajes/canales/${canalId}/prueba-boost`, { method: 'DELETE' })

// Vencidos: ordena la bandeja (el acceso lo sigue decidiendo la fecha de la ficha). Admins, Ventas y Sistemas.
export function marcarVencido(canalId, vencido) {
  return request(`/api/mensajes/canales/${canalId}/vencido`, { method: 'PUT', body: JSON.stringify({ vencido }) })
}

export function borrarCanal(canalId) {
  return request(`/api/mensajes/canales/${canalId}`, { method: 'DELETE' })
}

export function fetchEquipoChat() {
  if (!equipoCache) equipoCache = request('/api/mensajes/equipo').catch((e) => {
    equipoCache = null
    throw e
  })
  return equipoCache
}

export function fetchMenciones() {
  return request('/api/mensajes/menciones')
}

export function resolverMencion(mencionId) {
  return request(`/api/mensajes/menciones/${mencionId}/resolver`, { method: 'POST' })
}

export function editarMensaje(mensajeId, texto, menciones = []) {
  return request(`/api/mensajes/${mensajeId}`, { method: 'PATCH', body: JSON.stringify({ texto, menciones }) })
}

export function reaccionar(mensajeId, emoji) {
  return request(`/api/mensajes/${mensajeId}/reacciones`, { method: 'PUT', body: JSON.stringify({ emoji }) })
}

export function borrarMensaje(mensajeId) {
  return request(`/api/mensajes/${mensajeId}`, { method: 'DELETE' })
}

export function tildarMensaje(mensajeId, clave, hecho) {
  return request(`/api/mensajes/${mensajeId}/tildes`, { method: 'PUT', body: JSON.stringify({ clave, hecho }) })
}

export function supportMensaje(mensajeId, clave, adminId, activo) {
  return request(`/api/mensajes/${mensajeId}/supports`, { method: 'PUT', body: JSON.stringify({ clave, admin_id: adminId, activo }) })
}

export function fetchVistos(mensajeId) {
  return request(`/api/mensajes/${mensajeId}/vistos`)
}

export function marcarLeido(canalId, ultimoId) {
  return request(`/api/mensajes/canales/${canalId}/leido`, {
    method: 'POST',
    body: JSON.stringify({ ultimo_id: ultimoId }),
  })
}

// Lo que el Tab entendió antes de escribir: viene en un encabezado como base64 de JSON (con tildes).
function leerPorque(valor) {
  if (!valor) return null
  try {
    const bytes = Uint8Array.from(atob(valor), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

/**
 * Sugerencia de la IA para seguir el mensaje (o la respuesta entera si el borrador está vacío).
 * Llega de a pedazos: alPedazo recibe el texto acumulado a medida que la IA lo escribe.
 * Devuelve { id, texto } al terminar. Se corta con signal (cuando la persona sigue escribiendo).
 */
export async function pedirSugerencia(canalId, borrador, { signal, alPedazo, alPorque } = {}) {
  const token = getStoredToken()
  const res = await fetch(`/api/mensajes/canales/${canalId}/sugerir`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ borrador }),
    signal,
  })
  if (!res.ok || !res.body) throw new Error(`sugerencia ${res.status}`)
  const id = Number(res.headers.get('X-Sugerencia-Id')) || null
  const porque = leerPorque(res.headers.get('X-Sugerencia-Porque'))
  alPorque?.(porque)
  const lector = res.body.getReader()
  const deco = new TextDecoder()
  let texto = ''
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    texto += deco.decode(value, { stream: true })
    alPedazo?.(texto)
  }
  return { id, texto, porque }
}

/** Lo que se mandó después de aceptar una sugerencia: la corrección le enseña la voz a la IA. */
export function marcarSugerenciaEnviada(id, mensajeId) {
  return request(`/api/mensajes/sugerencias/${id}/enviada`, { method: 'POST', body: JSON.stringify({ mensaje_id: mensajeId }) }).catch(() => {})
}

export function marcarSugerenciaUsada(id) {
  return request(`/api/mensajes/sugerencias/${id}/usada`, { method: 'POST' }).catch(() => {})
}

export function fetchParticipantes(canalId) {
  return request(`/api/mensajes/canales/${canalId}/participantes`)
}

// Reglas de tu voz: lo que le dijiste al Tab corrigiéndolo. Entran en todas tus sugerencias.
export function fetchReglasVoz() {
  return request('/api/mensajes/reglas-voz')
}

export function agregarReglaVoz(texto, sugerenciaId = null) {
  return request('/api/mensajes/reglas-voz', { method: 'POST', body: JSON.stringify({ texto, sugerencia_id: sugerenciaId }) })
}

export function borrarReglaVoz(id) {
  return request(`/api/mensajes/reglas-voz/${id}`, { method: 'DELETE' })
}

// Mover a mano al grupo Señas (sena=true) o sacarlo de ahí (false). Señas se arma solo, esto lo corrige.
export function marcarSena(clienteId, sena) {
  return request(`/api/mensajes/clientes/${clienteId}/sena`, { method: 'PUT', body: JSON.stringify({ sena }) })
}

// Cliente con el acceso vencido: dejarlo entrar igual al classroom (o dejar de hacerlo).
export function marcarGracia(clienteId, permitir) {
  return request(`/api/mensajes/clientes/${clienteId}/gracia`, { method: 'PUT', body: JSON.stringify({ permitir }) })
}
