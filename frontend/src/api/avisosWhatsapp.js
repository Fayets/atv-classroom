import { request } from './client'

// Avisos por WhatsApp de los pendientes de #updates (panel de admin y el número de cada uno en Mi cuenta).
const B = '/api/avisos-whatsapp'
export const fetchPanelAvisos = () => request(`${B}/panel`)
export const fetchHistorialAvisos = () => request(`${B}/historial`)
export const guardarAjustesAvisos = (datos) => request(`${B}/ajustes`, { method: 'PUT', body: JSON.stringify(datos) })
export const pausarAvisos = (adminId, pausado) => request(`${B}/personas/${adminId}/pausa`, { method: 'PUT', body: JSON.stringify({ pausado }) })
export const fetchMiWhatsapp = () => request(`${B}/mi-whatsapp`)
export const pedirCodigoWhatsapp = (numero) => request(`${B}/mi-whatsapp/codigo`, { method: 'POST', body: JSON.stringify({ numero }) })
export const verificarWhatsapp = (codigo) => request(`${B}/mi-whatsapp/verificar`, { method: 'POST', body: JSON.stringify({ codigo }) })
export const aceptarAvisos = (acepta) => request(`${B}/mi-whatsapp/acepta`, { method: 'PUT', body: JSON.stringify({ acepta }) })
export const desconectarWhatsapp = () => request(`${B}/mi-whatsapp`, { method: 'DELETE' })
