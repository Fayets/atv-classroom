import { request, requestForm } from './client'

export function fetchCuenta() {
  return request('/api/cuenta')
}

export function subirFoto(blob) {
  const datos = new FormData()
  datos.append('archivo', blob, 'foto.jpg')
  return requestForm('/api/cuenta/foto', { method: 'POST', body: datos })
}

export function quitarFoto() {
  return request('/api/cuenta/foto', { method: 'DELETE' })
}

/** Recorta al centro y achica a 512×512 en el navegador: sube rápido y siempre queda cuadrada. */
const esHeic = (a) => /image\/hei[cf]/i.test(a.type || '') || /\.hei[cf]$/i.test(a.name || '')

// Chrome y Firefox no abren HEIC (fotos del iPhone): si el navegador no puede, se pasa a JPEG antes de recortar.
export async function prepararFoto(archivo, lado = 512) {
  try {
    return await recortarFoto(archivo, lado)
  } catch (e) {
    if (!esHeic(archivo)) throw e
    let jpeg
    try {
      const { default: heic2any } = await import('heic2any')
      const r = await heic2any({ blob: archivo, toType: 'image/jpeg', quality: 0.9 })
      jpeg = Array.isArray(r) ? r[0] : r
    } catch {
      throw new Error('No pudimos abrir esa foto del iPhone. Probá con una captura o una foto en JPG.')
    }
    return recortarFoto(jpeg, lado)
  }
}

function recortarFoto(archivo, lado) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      const corte = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = Math.min(lado, corte)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, (img.width - corte) / 2, (img.height - corte) / 2, corte, corte, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo leer la foto.'))), 'image/jpeg', 0.88)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Ese archivo no es una imagen que se pueda abrir.'))
    }
    img.src = url
  })
}

// Con la voz de quién sugiere el Tab (equipo)
export const cambiarNombre = (nombre) => request('/api/cuenta/nombre', { method: 'PUT', body: JSON.stringify({ nombre }) })
export const fetchVoz = () => request('/api/cuenta/voz')
export const elegirVoz = (adminId) => request('/api/cuenta/voz', { method: 'PUT', body: JSON.stringify({ admin_id: adminId }) })

export const fetchDispositivos = () => request('/api/cuenta/dispositivos')
export const cerrarDispositivo = (id) => request(`/api/cuenta/dispositivos/${id}`, { method: 'DELETE' })
