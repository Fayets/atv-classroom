// Rutas del mock: avisos por WhatsApp de #updates (backend/src/controllers/avisos_whatsapp_controller.py).
// Todo vive en memoria hasta recargar. En el mock el código siempre es 1234.

import { cuerpo, iso, json, prohibido, quien } from '../util'

const AJUSTES = {
  primero: 'Buen día {nombre}. Tenés {cantidad} pendientes en #updates:\n\n{lista}',
  recordatorio: '{nombre}, siguen {cantidad} pendientes sin tildar:\n\n{lista}',
  renglon: '{n}. {prioridad}{cliente} · {tipo}: {mision}\n{link}',
  inicio: '09:00', fin: '21:00', intervalo_min: 120, dias: [0, 1, 2, 3, 4],
  zona: 'America/Argentina/Buenos_Aires', espera_min: 10, tope_dia: 6, pausa_general: false,
}
const item = (cliente, tipo, mision, urgente, espera) => ({ cliente, tipo, mision, urgente, espera })
const EQUIPO = [
  { id: 2, nombre: 'Juampi', rol: 'coach', whatsapp: '+54 9 381 ••• 4521', conexion: 'conectado', acepta: true, pausado: false, pendientes: 3, estado: 'activo', espera_min: 0, envios_hoy: 2, ultimo: iso(48), proximo: iso(-72),
    items: [item('consu-rocio', 'Ads', 'revisar campaña de leads', true, '1d 9h'), item('kilian', 'Contenido', 'guion del reel de la semana', false, '6h'), item('lbdp', 'Ventas', 'pasar el pitch nuevo', false, '3h')] },
  { id: 3, nombre: 'Mauri', rol: 'admin', whatsapp: '+54 9 351 ••• 0099', conexion: 'conectado', acepta: true, pausado: false, pendientes: 1, estado: 'estabilizando', espera_min: 6, envios_hoy: 0, ultimo: null, proximo: null,
    items: [item('tommy', 'Roadmap', 'cerrar mes de noviembre', false, '2h')] },
  { id: 4, nombre: 'Lucas', rol: 'coach', whatsapp: '+54 9 11 ••• 7788', conexion: 'sin_verificar', acepta: false, pausado: false, pendientes: 2, estado: 'sin_verificar', espera_min: 0, envios_hoy: 0, ultimo: null, proximo: null,
    items: [item('valentino', 'Ads', 'subir creativos', false, '5h'), item('virola', 'Ventas', 'llamada de seguimiento', false, '1h')] },
  { id: 5, nombre: 'Cris', rol: 'coach', whatsapp: null, conexion: 'desconectado', acepta: false, pausado: false, pendientes: 0, estado: 'sin_pendientes', espera_min: 0, envios_hoy: 0, ultimo: null, proximo: null, items: [] },
  { id: 6, nombre: 'Nini', rol: 'coach', whatsapp: '+54 9 381 ••• 1200', conexion: 'conectado', acepta: true, pausado: true, pendientes: 4, estado: 'pausado', espera_min: 0, envios_hoy: 1, ultimo: iso(300), proximo: null, items: [] },
]
const HISTORIAL = [
  { id: 41, persona: 'Juampi', tipo: 'recordatorio', cantidad: 3, estado: 'enviado', error: null, intentos: 1, cuando: iso(48) },
  { id: 40, persona: 'Nini', tipo: 'primero', cantidad: 4, estado: 'enviado', error: null, intentos: 1, cuando: iso(300) },
  { id: 39, persona: 'Juampi', tipo: 'primero', cantidad: 2, estado: 'fallido', error: 'openclaw devolvió 1: timeout', intentos: 3, cuando: iso(170) },
  { id: 38, persona: 'Lucas', tipo: 'codigo', cantidad: 0, estado: 'cancelado', error: null, intentos: 0, cuando: iso(600) },
]
let mio = { whatsapp: null, estado: 'desconectado', acepta: false, codigo_enviado: false }

const admin = (fn) => (m, o, u) => (quien(o) === 'admin' ? fn(m, o, u) : prohibido('Acceso denegado.'))
const error = (detail, status = 400) => json({ detail }, status)

export const rutas = [
  ['GET', /^\/api\/avisos-whatsapp\/panel$/, admin(() => json({ ajustes: AJUSTES, equipo: EQUIPO }))],
  ['GET', /^\/api\/avisos-whatsapp\/historial$/, admin(() => json(HISTORIAL))],
  ['PUT', /^\/api\/avisos-whatsapp\/ajustes$/, admin((_, o) => { Object.assign(AJUSTES, cuerpo(o)); return json(AJUSTES) })],
  ['PUT', /^\/api\/avisos-whatsapp\/personas\/(\d+)\/pausa$/, admin(([, id], o) => {
    const p = EQUIPO.find((x) => x.id === Number(id))
    if (!p) return error('No está en el equipo.', 404)
    p.pausado = Boolean(cuerpo(o).pausado)
    p.estado = p.pausado ? 'pausado' : p.pendientes ? 'activo' : 'sin_pendientes'
    return json({ ok: true })
  })],
  ['GET', /^\/api\/avisos-whatsapp\/mi-whatsapp$/, () => json(mio)],
  ['POST', /^\/api\/avisos-whatsapp\/mi-whatsapp\/codigo$/, (_, o) => {
    const d = String(cuerpo(o).numero || '').replace(/\D/g, '')
    if (d.length < 10 || d.length > 15) return error('Ese número no parece válido. Poné el código de país, ej. +54 9 381…')
    mio = { ...mio, whatsapp: '+' + d, estado: 'sin_verificar', codigo_enviado: true }
    return json(mio)
  }],
  ['POST', /^\/api\/avisos-whatsapp\/mi-whatsapp\/verificar$/, (_, o) => {
    if (String(cuerpo(o).codigo || '').replace(/\D/g, '') !== '1234') return error('El código no coincide.')
    mio = { ...mio, estado: 'conectado', codigo_enviado: false }
    return json(mio)
  }],
  ['PUT', /^\/api\/avisos-whatsapp\/mi-whatsapp\/acepta$/, (_, o) => { mio = { ...mio, acepta: Boolean(cuerpo(o).acepta) }; return json(mio) }],
  ['DELETE', /^\/api\/avisos-whatsapp\/mi-whatsapp$/, () => { mio = { whatsapp: null, estado: 'desconectado', acepta: false, codigo_enviado: false }; return json(mio) }],
]
