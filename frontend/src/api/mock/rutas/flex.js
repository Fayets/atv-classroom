// Rutas del mock: Monday Flex (backend/src/controllers/flex_controller.py). Siembra #wins (canal 9) con wins
// de ejemplo y lleva en memoria qué cuenta. Lo de antes de lo sembrado va en ANTES (wins de otros días).

import { MENSAJES } from '../datos'
import { cuerpo, iso, json, noEncontrado, prohibido, quien } from '../util'

const CANAL = 9
const DESDE = '2026-12-01T03:00:00Z'
const RANGOS = [
  { clave: 'rookie', nombre: 'Rookie', wins: 1 },
  { clave: 'rising_star', nombre: 'Rising Star', wins: 3 },
  { clave: 'winner', nombre: 'Winner', wins: 5 },
  { clave: 'elite_winner', nombre: 'Elite Winner', wins: 10 },
  { clave: 'atv_legend', nombre: 'ATV Legend', wins: 20 },
]

function insignia(wins) {
  if (!wins) return null
  let nivel = 0
  RANGOS.forEach((r, i) => (wins >= r.wins ? (nivel = i) : null))
  const r = RANGOS[nivel]
  const sig = RANGOS[nivel + 1] || null
  return { wins, rango: r.clave, nombre: r.nombre, nivel: nivel + 1, siguiente: sig, faltan: sig ? sig.wins - wins : 0 }
}

const CLIENTES = {
  131: 'Paulina Taurian',
  141: 'Alan Klein',
  143: 'Alvaro Larraz',
  145: 'Ema Romero',
  146: 'Cristopher Gonzalez',
  147: 'Juli Setting',
}
// Wins contadas en mensajes que no están sembrados (de otros días de diciembre).
const ANTES = { 131: 20, 141: 3, 143: 0, 145: 2, 146: 5, 147: 0 }
const autor = (id) => ({ tipo: 'cliente', id, nombre: CLIENTES[id], foto_url: null, rol: null, area: null })
const lucas = { tipo: 'equipo', id: 6, nombre: 'Lucas', foto_url: null, rol: 'coach', area: 'Sistemas' }

const m = (id, cid, texto, min, win, extra = {}) => ({
  id, canal_id: CANAL, autor: cid ? autor(cid) : lucas, texto, adjuntos: [], borrado: false, editado: false, respuesta_a: null,
  reacciones: [], creado_en: iso(min), origen: null, menciones: [], tildes: [], win, ...extra,
})
const si = (resumen, cantidad = 1) => ({ cuenta: true, origen: 'ia', resumen, cantidad }) // cantidad 0: va con la anterior
const no = (motivo) => ({ cuenta: false, origen: 'ia', resumen: null, motivo, cantidad: 0 })

MENSAJES[CANAL] = [
  m(901, 0, '@everyone feliz Monday Flex 💪 ¿cuál fue tu win de la semana? Una captura y una frase alcanzan.', 4400, undefined),
  m(902, 146, 'Cerramos 4k esta semana con el embudo nuevo de webinars 🔥', 4300, si('cerró 4k con el embudo de webinars'), {
    adjuntos: [{ id: 91, nombre: 'ventas.png', tipo_mime: 'image/png', tamano: 120000, url: 'https://placehold.co/900x520/EBE8E2/1D1D1F?text=ventas.png' }],
  }),
  m(903, 143, 'Felicitaciones Cris!!! 👏', 4290, no('felicita a otro cliente')),
  m(904, 141, 'Win 1: primera semana con el setter, 11 agendas (antes eran 4). Win 2: subí el ticket a 1.500 USD', 2900, si('pasó de 4 a 11 agendas · subió el ticket a 1.500')),
  m(909, 141, 'Y otra: sumé una closer', 2890, si('sumó una closer', 0)),
  m(905, 145, 'Grabé mi primer reel con guion. Me costó pero salió', 1500, si('grabó su primer reel con guion')),
  m(906, 147, 'Hoy no pude hacer nada jaja', 700, no('no cuenta un avance')),
  m(907, 131, 'Le pasé a @Ema el formato de guion que me dio Juan, a ver si le sirve 🙌', 300, si('ayudó a Ema con el formato de guion')),
  m(908, 141, 'Cerré 2 clientes nuevos por cuotas, ya llevo 3 en diciembre', 40, undefined),
]

function contados(cid) {
  return (ANTES[cid] || 0) + MENSAJES[CANAL].filter((x) => !x.borrado && x.autor.id === cid && x.autor.tipo === 'cliente' && x.win?.cuenta).reduce((s, x) => s + (x.win.cantidad ?? 1), 0)
}
// Cada mensaje del canal lleva el rango de su autor (como _Autores.de en el servidor).
function refrescarAutores() {
  for (const lista of Object.values(MENSAJES)) {
    for (const x of lista) if (x.autor?.tipo === 'cliente' && CLIENTES[x.autor.id]) x.autor = { ...x.autor, flex: insignia(contados(x.autor.id)) }
  }
}
refrescarAutores()

const equipo = (o) => quien(o) !== 'cliente'
const detalle = (cid, o) => {
  if (!CLIENTES[cid]) return noEncontrado('Cliente no encontrado.')
  const propios = MENSAJES[CANAL].filter((x) => !x.borrado && x.autor.tipo === 'cliente' && x.autor.id === cid && x.win)
  const item = (x) => ({ mensaje_id: x.id, canal_id: CANAL, texto: x.texto, resumen: x.win.resumen, creado_en: x.creado_en, origen: x.win.origen, autor_nombre: x.autor.nombre, cantidad: x.win.cuenta ? x.win.cantidad ?? 1 : 0 })
  const total = contados(cid)
  return json({
    cliente: { id: cid, nombre: CLIENTES[cid], foto_url: null },
    insignia: insignia(total),
    rangos: RANGOS,
    desde: DESDE,
    wins: propios.filter((x) => x.win.cuenta).reverse().map(item),
    descartadas: equipo(o) ? propios.filter((x) => !x.win.cuenta).reverse().map((x) => ({ ...item(x), motivo: x.win.motivo })) : null,
    canal_id: CANAL,
  })
}

export const rutas = [
  ['GET', /^\/api\/flex\/rangos$/, () => json({ rangos: RANGOS, desde: DESDE })],
  ['GET', /^\/api\/flex\/yo$/, (_, o) => (equipo(o) ? noEncontrado('El Monday Flex es de los clientes.') : detalle(141, o))],
  ['GET', /^\/api\/flex\/clientes\/(\d+)$/, ([, id], o) => detalle(Number(id), o)],
  ['GET', /^\/api\/flex\/tabla$/, (_, o) => {
    const clientes = Object.keys(CLIENTES)
      .map(Number)
      .map((cid) => {
        const ultima = MENSAJES[CANAL].filter((x) => x.autor.id === cid && x.win?.cuenta).at(-1)
        return { cliente_id: cid, nombre: CLIENTES[cid], foto_url: null, ...(equipo(o) ? { plan: 'boost' } : {}), insignia: insignia(contados(cid)), ultima: ultima?.creado_en || null }
      })
      .filter((c) => c.insignia)
      .sort((a, b) => b.insignia.wins - a.insignia.wins || (a.ultima || '9').localeCompare(b.ultima || '9') || a.nombre.localeCompare(b.nombre))
    if (!equipo(o)) return json({ clientes, rangos: RANGOS, desde: DESDE, yo: 141, canal_id: CANAL })
    const pendientes = MENSAJES[CANAL].filter((x) => x.autor.tipo === 'cliente' && !x.win && !x.borrado).length
    return json({ clientes, rangos: RANGOS, desde: DESDE, pendientes, ia: true })
  }],
  ['PUT', /^\/api\/flex\/mensajes\/(\d+)$/, ([, id], o) => {
    if (!equipo(o)) return prohibido('Solo el equipo de ATV corrige las wins.')
    const x = MENSAJES[CANAL].find((y) => y.id === Number(id))
    if (!x || x.borrado) return noEncontrado('Ese mensaje no está en #wins.')
    if (x.autor.tipo !== 'cliente') return json({ detail: 'Solo cuentan las wins de clientes.' }, 422)
    const { cuenta } = cuerpo(o)
    x.win = { cuenta: Boolean(cuenta), origen: 'equipo', resumen: x.win?.resumen || x.texto.slice(0, 80), cantidad: cuenta ? 1 : 0 }
    refrescarAutores()
    return json({ tipo: 'win', canal_id: CANAL, mensaje_id: x.id, cliente_id: x.autor.id, win: x.win, flex: insignia(contados(x.autor.id)) })
  }],
  ['POST', /^\/api\/flex\/revisar$/, (_, o) => {
    if (quien(o) !== 'admin') return prohibido('Solo admins.')
    let n = 0
    for (const x of MENSAJES[CANAL]) {
      if (x.autor.tipo === 'cliente' && !x.win && !x.borrado) {
        x.win = si(x.texto.slice(0, 60))
        n += 1
      }
    }
    refrescarAutores()
    return json({ revisados: n })
  }],
]
