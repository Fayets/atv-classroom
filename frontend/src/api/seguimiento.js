import { getStoredToken, request } from './client'

// #seguimiento: la pantalla de Mauri para recordar las clases a nombre de otra cuenta.
export const fetchAccesoSeguimiento = () => request('/api/seguimiento/acceso')
export const fetchOpcionesSeguimiento = () => request('/api/seguimiento/opciones')
export const buscarClientesSeguimiento = (q) => request(`/api/seguimiento/clientes?q=${encodeURIComponent(q)}`)
export const fetchEnviosSeguimiento = () => request('/api/seguimiento/envios')
export const crearEnvioSeguimiento = (datos) => request('/api/seguimiento/envios', { method: 'POST', body: JSON.stringify(datos) })
export const cancelarEnvioSeguimiento = (id) => request(`/api/seguimiento/envios/${id}`, { method: 'DELETE' })

// Una imagen para un mensaje de la secuencia: se sube una vez y al mandar se copia al chat de cada uno.
export async function subirImagenSeguimiento(archivo) {
  const datos = new FormData()
  datos.append('archivo', archivo)
  const token = getStoredToken()
  const r = await fetch('/api/seguimiento/imagenes', { method: 'POST', body: datos, headers: token ? { Authorization: `Bearer ${token}` } : {} })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(json.detail || (r.status === 413 ? 'La imagen pesa más de 10 MB.' : 'No se pudo subir la imagen.'))
  return json
}
