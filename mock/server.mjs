// Servidor de prueba (mock) para trabajar el diseño de ATV Leverage sin la app real.
//   - Sirve ui/ tal cual, y /ui/app.js como la unión de ui/app/*.js en orden (como hace el servidor real).
//   - Responde /state y las demás rutas con datos inventados (mock/datos.mjs). Lo que se manda (POST) se
//     acepta y cambia los datos. "Tu equipo" (pedidos, aprobaciones, fichas, roadmap) simula al equipo
//     trabajando: ver mock/equipo.mjs.
//   - Lo que cambia se guarda en mock/.guardado.json: al reiniciar el server sigue todo como quedó.
//     Para volver a los datos de prueba de cero: POST /mock/reiniciar (o borrar ese archivo).
// Uso: npm run dev:mock  →  http://localhost:5180
import { createServer } from 'node:http'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { extname, join, normalize, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { estado, mensajes, rutinas, hace, uso, corridas } from './datos.mjs'
import { crearEquipo } from './equipo.mjs'
import { crearComercial, semillaVentas } from './comercial.mjs'
import { crearGeneral } from './general.mjs'
import { crearSistema } from './sistema.mjs'
import * as ventas from './ventas.mjs'
import * as bib from './biblioteca.mjs'
import * as cls from './classroom.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const UI = join(RAIZ, 'ui')
const PUERTO = Number(process.env.PORT) || 5180
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }

// Los datos viven en un solo lugar y se guardan en disco (el server real también guarda su estado).
const GUARDADO = join(RAIZ, 'mock', '.guardado.json')
const VERSION_DATOS = 6
function semilla() {
  const st = estado()
  st.roadmaps = bib.roadmaps()
  delete st.roadmap
  st.corridas = corridas()
  st.ventas = semillaVentas()
  return { version: VERSION_DATOS, st, chats: structuredClone(mensajes), rut: structuredClone(rutinas) }
}
async function cargar() {
  try {
    const d = JSON.parse(await readFile(GUARDADO, 'utf8'))
    if (d.version !== VERSION_DATOS) return semilla()
    // Lo que el mock estaba simulando cuando se apagó el server no va a terminar nunca: esos agentes quedan libres.
    for (const a of d.st.agents) if (a.sim) Object.assign(a, { busy: false, ahora: null, sim: false })
    return d
  } catch {
    return semilla()
  }
}
let datos, st, chats, rut, equipo, comercial, general, sistema
let guardando = null
const guardar = () => {
  clearTimeout(guardando)
  guardando = setTimeout(() => writeFile(GUARDADO, JSON.stringify(datos)).catch((e) => console.error('No se pudo guardar', e)), 300)
}
function usar(d) {
  datos = d
  ;({ st, chats, rut } = d)
  equipo = crearEquipo({ st, chats, rut, guardar })
  comercial = crearComercial({ st, equipo })
  general = crearGeneral({ st, equipo })
  sistema = crearSistema({ st, equipo })
}
usar(await cargar())

const json = (res, data, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(data))
}
const leerCuerpo = (req) =>
  new Promise((ok) => {
    let b = ''
    req.on('data', (c) => (b += c))
    req.on('end', () => {
      try { ok(JSON.parse(b || '{}')) } catch { ok({}) }
    })
  })

// Avatar de cada agente: iniciales sobre un color de la marca (el real dibuja un retrato).
const COLORES = ['#242321', '#c0392b', '#8a7a64', '#3a3835', '#b5562e', '#5c5953']
function avatarSvg(id) {
  const a = st.agents.find((x) => x.id === id)
  const nombre = a?.name ?? (id === 'juan' ? 'Juan' : id === 'jeremy' ? 'Jeremy' : id)
  const ini = nombre.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  const color = COLORES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORES.length]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${color}"/><text x="32" y="41" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="24" font-weight="600" fill="#f3f0e9">${ini}</text></svg>`
}

async function appJs() {
  const archivos = (await readdir(join(UI, 'app'))).filter((f) => f.endsWith('.js')).sort()
  const partes = await Promise.all(archivos.map(async (f) => `\n// ===== ${f} =====\n${await readFile(join(UI, 'app', f), 'utf8')}`))
  return partes.join('\n')
}

// Respuestas de las rutas GET que no son /state. Lo que no está acá devuelve una lista vacía.
function rutaGet(p, url) {
  // Onboarding, carpetas de clientes, Conexiones, navegador y licencias (mock/sistema.mjs).
  const deSistema = sistema.get(p, url)
  if (deSistema !== undefined) return deSistema
  // Ventas: oportunidades, llamadas, notas y chats con lo que se cambió (mock/comercial.mjs).
  const deVentas = comercial.get(p, url)
  if (deVentas !== undefined) return deVentas
  const deGeneral = general.get(p)
  if (deGeneral !== undefined) return deGeneral
  // Ventas y Contenido (mock/ventas.mjs)
  if (p === '/classroom/piloto') return cls.piloto()
  if (p === '/classroom/consultas') return cls.consultas()
  if (p === '/classroom/clientes') return cls.clientes(url.searchParams.get('buscar') ?? '')
  if (p === '/classroom/chat') return cls.chat(url.searchParams.get('cliente_id'))
  if (p === '/library') return bib.biblioteca()
  if (p === '/swipes') return bib.swipes()
  if (p === '/ig/bandeja') return ventas.bandeja()
  if (p === '/ig/buscar') { const q = (url.searchParams.get('q') ?? '').toLowerCase(); return { conversaciones: ventas.bandeja().conversaciones.filter((c) => (c.nombre + ' ' + c.usuario).toLowerCase().includes(q)) } }
  if (p.startsWith('/ig/chat/')) return ventas.chat(decodeURIComponent(p.slice(9)))
  if (p === '/ig/embudo') return ventas.embudo()
  if (p === '/ig/contactos') return ventas.contactos()
  if (p === '/ig/flujos') return ventas.flujos()
  if (p === '/ig/vista') return ventas.vista()
  if (p === '/ig/llamadas') return { c1: 'agendo', c2: 'vino', c5: 'cerro', c7: 'no_vino' }
  if (p === '/ig/calificados') return { conversaciones: ventas.bandeja().conversaciones.filter((c) => c.calificacion.veredicto === 'calificado') }
  if (p === '/ig/calificacion') { const u = url.searchParams.get('usuario'); return ventas.bandeja().conversaciones.find((c) => c.usuario === u)?.calificacion ?? { veredicto: 'pendiente' } }
  if (p === '/ig/notas') return { notas: [{ id: 'n1', rol: 'setter', autor: 'Sofía', fecha: hace(300), texto: 'Muy interesada; le mandé el link de la agenda.' }, { id: 'n2', rol: 'closer', autor: 'Joaquín', fecha: hace(60), texto: 'Llamada el jueves 16 h.' }] }
  if (p.startsWith('/ig/seguimiento/')) return {}
  if (p === '/ig/contenido') return { historias: [], reels: [] }

  const deEquipo = equipo.get(p)
  if (deEquipo !== undefined) return deEquipo
  // Varios proyectos en roadmaps; roadmap sigue siendo el que está en marcha (lo leen Juan IA y otras partes).
  if (p === '/state') return sistema.estado({ ...st, ventas: undefined, biblioteca: undefined, flujos: undefined, gasto: undefined, aprendido: undefined, contenido: undefined, roadmap: st.roadmaps.find((r) => r.pasos.some((x) => x.estado !== 'aprobado')) ?? st.roadmaps[0] ?? null }, url.searchParams.get('cliente'))
  if (p === '/routines') return rut
  const m = /^\/agents\/([^/]+)\/messages$/.exec(p)
  if (m) return chats[m[1]] ?? []
  const vacios = {
    '/usage': uso,
    '/connections': { composio: { accounts: [] }, apps: [], problem: null },
    '/departments': [],
    '/library/items': [],
    '/embudos': [],
    '/juan/chats': [],
    '/onboarding': st.settings.onboarding,
    '/perfil/rapido': { lectura: null },
    '/conversiones': {},
    '/ceo': st.ceo,
    '/navegador': {},
    '/licencia-equipo': null,
  }
  return p in vacios ? vacios[p] : []
}

async function rutaPost(p, cuerpo, metodo, url) {
  if (p === '/mock/reiniciar') {
    usar(semilla())
    return { ok: true }
  }
  const deSistema = sistema.post(p, cuerpo, metodo, url)
  if (deSistema !== undefined) return deSistema
  // Tu equipo: pedidos a los agentes, aprobaciones, KPIs, fichas, roadmap, #ceo y rutinas (mock/equipo.mjs).
  const deVentas = comercial.post(p, cuerpo, metodo)
  if (deVentas !== undefined) return deVentas
  const deGeneral = general.post(p, cuerpo, metodo)
  if (deGeneral !== undefined) return deGeneral
  const deEquipo = equipo.post(p, cuerpo, metodo)
  if (deEquipo !== undefined) return deEquipo
  // Classroom: tomar/marcar/soltar una consulta, pedirle a Juan IA la respuesta, mandarla o descartarla, y el modo del piloto.
  const cq = /^\/classroom\/consultas\/(tomar|marcar|soltar)$/.exec(p)
  if (cq) return cls.marcar(cq[1], cuerpo)
  if (p === '/classroom/armar') return cls.armar(cuerpo)
  const cr = /^\/classroom\/respuesta\/([^/]+)\/(mandar|descartar)$/.exec(p)
  if (cr) return cls.responder(cr[1])
  const cm = /^\/classroom\/piloto\/([^/]+)$/.exec(p)
  if (cm) {
    const m = cls.piloto().modos.find((x) => String(x.admin_id) === cm[1])
    if (m) m.modo = cuerpo.modo
    return { ok: true }
  }
  // Juan IA: un chat nuevo o uno que sigue; contesta con una respuesta de prueba a los 2,5 s.
  if (p === '/juan/chats' && cuerpo.texto) {
    let chat = st.juanChats.find((c) => c.id === cuerpo.chat)
    if (!chat) {
      chat = { id: `j${Date.now()}`, titulo: cuerpo.texto.slice(0, 48), proyecto: cuerpo.proyecto ?? '', mensajes: [] }
      st.juanChats.unshift(chat)
    }
    chat.mensajes.push({ rol: 'yo', texto: cuerpo.texto })
    chat.esperando = true
    chat.at = hace(0)
    st.juanPasos = { ...(st.juanPasos ?? {}), [chat.id]: [{ kind: 'leer', text: 'Leyendo el SOP que corresponde' }, { kind: 'buscar', text: 'Mirando tus números' }] }
    setTimeout(() => {
      chat.mensajes.push({ rol: 'juan', pasos: st.juanPasos[chat.id], texto: 'Buena pregunta. **Esto es una respuesta de prueba del mock.**\n\nEn la app real, Juan contesta con el método de ATV y con los datos de tu negocio.' })
      chat.esperando = false
    }, 2500)
    return { id: chat.id }
  }
  // La sesión de Claude: cerrarla deja a los agentes sin trabajar; "Agregar cuenta" vuelve a entrar.
  if (p === '/claude/salir') {
    st.login = false
    st.claudeLogin = { state: 'idle' }
    return { ok: true }
  }
  if (p === '/accounts/claude/login') {
    st.claudeLogin = { state: 'waiting', url: 'https://claude.ai/login' }
    setTimeout(() => {
      st.login = true
      st.claudeLogin = { state: 'done', who: 'franco@escaladigital.com' }
      guardar()
    }, 2500)
    return { ok: true }
  }
  if (p === '/accounts/claude/cancel') {
    st.claudeLogin = { state: 'idle' }
    return { ok: true }
  }
  if (p === '/settings/autopiloto' && cuerpo.modo) {
    st.settings.autopiloto = { modo: cuerpo.modo }
    return { ok: true }
  }
  return { ok: true }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const p = url.pathname
  try {
    if (p === '/' || p === '/index.html') {
      const html = (await readFile(join(UI, 'index.html'), 'utf8')).replace('__TOKEN__', 'mock')
        // Solo en el mock: un aviso chico de que todo es de prueba (lo que en la app real sale afuera, acá se simula).
        .replace('</body>', '<style>@media (max-width:760px){.mock-demo{display:none}}</style><div class="mock-demo" title="Mensajes, mails, publicaciones y pagos no salen de verdad: se simulan" style="position:fixed;right:8px;bottom:calc(var(--abajo, 0px) + 4px);opacity:.75;z-index:60;padding:5px 12px;border-radius:999px;background:rgba(36,35,33,.82);color:#f3f0e9;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.02em;pointer-events:auto;box-shadow:0 6px 18px -8px rgba(0,0,0,.5)">Demo</div></body>')
      res.writeHead(200, { 'content-type': TIPOS['.html'], 'cache-control': 'no-store' })
      return res.end(html)
    }
    if (p === '/ui/app.js') {
      res.writeHead(200, { 'content-type': TIPOS['.js'], 'cache-control': 'no-store' })
      return res.end(await appJs())
    }
    const permiso = sistema.autorizar(p, url)
    if (permiso) {
      guardar()
      res.writeHead(200, { 'content-type': TIPOS['.html'], 'cache-control': 'no-store' })
      return res.end(permiso)
    }
    // Solo para probar la pantalla de licencia: /mock/licencia?estado=falta|vencida|aviso|ok
    if (p === '/mock/licencia') {
      const e = url.searchParams.get('estado')
      st.licencia = e === 'falta' ? { activa: false, falta: true } : e === 'vencida' ? { activa: false, motivo: 'vencida' } : e === 'aviso' ? { activa: true, aviso: true, dias: 3, hasta: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) } : { activa: true }
      guardar()
      return json(res, st.licencia)
    }
    if (p.startsWith('/ui/')) {
      const archivo = normalize(join(UI, p.slice(4)))
      if (!archivo.startsWith(UI)) return json(res, { error: 'No' }, 403)
      const datos = await readFile(archivo).catch(() => null)
      if (!datos) return json(res, { error: 'No existe' }, 404)
      res.writeHead(200, { 'content-type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
      return res.end(datos)
    }
    const mini = /^\/media\/historias\/([^/]+)$/.exec(p)
    if (mini) {
      res.writeHead(200, { 'content-type': TIPOS['.svg'] })
      return res.end(ventas.miniatura(mini[1]))
    }
    const av = /^\/avatar\/([^/]+)\.svg$/.exec(p)
    if (av) {
      res.writeHead(200, { 'content-type': TIPOS['.svg'] })
      return res.end(avatarSvg(av[1]))
    }
    // Un archivo entregado (los .md se leen en el visor de Leverage): un documento de prueba.
    if (p === '/file') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' })
      // Cada entrega tiene su título y quién la hizo; los guiones de Bruno son el documento de ejemplo completo.
      const ruta = url.searchParams.get('path') ?? ''
      const r = st.requests.find((x) => x.file === ruta)
      if (r && !/guiones/.test(ruta)) return res.end(`# ${r.title}\n\nPara: ${st.settings.owner.company} · Lo hizo ${r.author}\n\n## Qué hay acá\n\n- El resumen de lo que pediste, en una página.\n- Los números que usé y de dónde salen.\n- **Lo que propongo hacer ahora**, en orden.\n\n## Próximos pasos\n\n1. Lo revisás y lo aprobás en la Bandeja.\n2. Si querés cambios, pedilos ahí y te paso otra versión.\n\n> Este es un documento de prueba del mock: en la app real es el archivo que dejó el agente.\n`)
      return res.end('# Guiones de reels de la semana\n\nPara: Escala Digital · Lo escribió Bruno\n\n## 1. "3 errores que te frenan a vender online"\n\n**Gancho:** Si vendés online y no te compran, mirá esto.\n\n- Error 1: hablás de vos y no de lo que le pasa a tu cliente.\n- Error 2: no pedís nada al final.\n- Error 3: cambiás de oferta cada semana.\n\n**Pedido:** Comentá GUIA y te la mando.\n\n## 2. "Cómo armé mi agenda de 6 meses"\n\n**Gancho:** Hace un año no tenía ni un cliente.\n\n1. Elegí un solo dolor.\n2. Hice 30 historias con casos.\n3. Pedí la llamada, siempre.\n')
    }
    if (req.method === 'GET') return json(res, rutaGet(p, url))
    const respuesta = await rutaPost(p, await leerCuerpo(req), req.method, url)
    guardar()
    return json(res, respuesta, respuesta?.error ? 400 : 200)
  } catch (e) {
    console.error(p, e)
    json(res, { error: String(e) }, 500)
  }
}).listen(PUERTO, () => console.log(`Leverage (mock) en http://localhost:${PUERTO}`))
