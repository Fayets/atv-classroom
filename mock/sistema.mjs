// Lo "de sistema" en el mock: onboarding, carpetas de clientes, Conexiones, claves, software, navegador,
// computer use, teléfono, licencias y Jeremy. Todo se guarda en st. Nada sale afuera: lo que en la app real habla
// con Instagram, Composio, Vercel, Tailscale, Chrome o ATV acá se simula (ver mock/SIMULADO.md). No se entrega.

const ahora = () => new Date().toISOString()
const hace = (min) => new Date(Date.now() - min * 60_000).toISOString()
const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const mascara = (v) => `${String(v).slice(0, 3)}…${String(v).slice(-2)}`
const texto = (v) => String(v ?? '').trim()
const LICENCIA = /^LEV-[A-Z0-9]{4}-[A-Z0-9]{4}$/i

const AREAS = [
  { slug: 'marketing', name: 'Marketing', description: 'Estrategia, anuncios y números.' },
  { slug: 'ventas', name: 'Ventas', description: 'DMs, calificación y llamadas.' },
  { slug: 'contenido', name: 'Contenido', description: 'Guiones, edición e historias.' },
  { slug: 'sistemas', name: 'Ops y Sistemas', description: 'Integraciones, formularios y arreglos.' },
]

const CATALOGO = [
  ['googlecalendar', 'Google Calendar', 'Ver y crear eventos de tu agenda', true],
  ['calendly', 'Calendly', 'Reservas y disponibilidad', true],
  ['stripe', 'Stripe', 'Cobros y suscripciones', true],
  ['gmail', 'Gmail', 'Leer y mandar mails', true],
  ['googledrive', 'Google Drive', 'Documentos y carpetas', true],
  ['slack', 'Slack', 'Mensajes del equipo', true],
  ['notion', 'Notion', 'Páginas y bases', true],
  ['zoom', 'Zoom', 'Reuniones y grabaciones', true],
  ['hubspot', 'HubSpot', 'CRM y contactos', true],
  ['metaads', 'Meta Ads', 'Campañas y anuncios', false],
]

const lectura = (cuenta) => ({
  cuenta, seguidores: 8420, piezas: 36,
  bio: 'Ayudo a profesionales a vender sus programas online. Escribime «INFO».',
  enlaces: [{ tipo: 'agenda', url: 'https://calendly.com/demo/llamada' }, { tipo: 'pagina', url: 'https://ejemplo.com/programa' }],
  destacadas: ['Casos', 'El programa', 'Preguntas'],
  mejores: [
    { vistas: 48200, likes: 1900, titulo: '3 errores que te frenan a vender online', fijado: true },
    { vistas: 21700, likes: 870, titulo: 'Cómo llené mi agenda de seis meses', fijado: false },
    { vistas: 15300, likes: 640, titulo: 'Lo que nadie te dice de las llamadas de venta', fijado: false },
  ],
})

const onboardingNuevo = (c = {}) => ({ done: false, step: 1, face: c.hablaLaMarca ?? true, pitch: c.vende ?? '', web: c.web ?? '' })

export function crearSistema({ st, equipo }) {
  st.clientesData ??= {
    'cli-fit': { empresa: 'Fit Studio', vende: 'Plan de entrenamiento online de 12 semanas para mujeres de 30 a 45.', web: 'https://fitstudio.com', onboarding: { done: true }, material: [{ id: 'cm1', kind: 'instagram', title: 'instagram.com/clientefit', url: 'https://instagram.com/clientefit' }], areas: ['marketing', 'ventas'], redes: ['https://instagram.com/clientefit'] },
    'cli-inmo': { empresa: 'Inmobiliaria Sur', vende: 'Tasación y venta de propiedades en zona sur.', web: 'https://inmosur.com', onboarding: { done: true }, material: [], areas: ['marketing'], redes: [] },
  }
  st.conexiones ??= {
    composio: { accounts: [{ id: 'ac1', app: 'googlecalendar' }, { id: 'ac2', app: 'gmail' }], hasKey: true, masked: 'cmp…4f' },
    mcp: [], keys: [], equipo: null, classroom: null,
    hosting: { conectada: false },
    claude: [{ email: 'franco@escaladigital.com', limits: [{ label: 'Sesión', used: 34 }, { label: 'Semana', used: 61 }] }],
    software: [{ id: 'sw1', nombre: 'CRM propio', url: 'https://app.escaladigital.com', permiso: 'con_ok', rutas_conocidas: 12 }],
    problem: null,
  }
  st.embudos ??= {
    negocio: { pitch: 'Programa High Ticket para profesionales del bienestar que quieren vender online: 12 semanas, con acompañamiento 1 a 1.', web: 'https://escaladigital.com' },
    publicados: [{ tipo: 'pagina', nombre: 'Landing del programa High Ticket', link: 'https://escaladigital.com/programa' }, { tipo: 'formulario', nombre: 'Aplicación al programa', link: 'https://escaladigital.com/aplicar' }, { tipo: 'gancho', nombre: 'Avisos de nuevas aplicaciones', link: '' }],
    workflows: [{ id: 'w1', nombre: 'Aplicación → agenda en Calendly', agente: 'ven-setter', corridas: 47, activo: true }, { id: 'w2', nombre: 'No vino → recordatorio por WhatsApp', agente: 'ven-closer', corridas: 12, activo: false }],
    crm: { contactos: [{ id: 'p1', nombre: 'Natalia Ferreyra', etapa: 'cliente' }, { id: 'p2', nombre: 'Lucas Benítez', etapa: 'contactado' }, { id: 'p3', nombre: 'Juli Gómez', etapa: 'cliente' }] },
  }
  st.settings.objetivo ??= {}
  st.jeremy ??= { conectado: false }
  st.licenciaEquipo ??= { activa: false, falta: true, pedir: false, servicios: [] }
  st.navegadorAbierto ??= false

  const cn = st.conexiones
  const agente = (id) => st.agents.find((a) => a.id === id)
  const nombreCliente = (id) => st.clientes.find((c) => c.id === id)?.nombre ?? id

  /** Suma un área a una carpeta de cliente: sus agentes son copias propias, así se les puede pedir cosas. */
  function sumarArea(id, area) {
    const d = st.clientesData[id]
    if (!d.areas.includes(area)) d.areas.push(area)
    const moldes = st.agents.filter((a) => !a.cliente && (a.department === area || a.role === 'asistente'))
    for (const m of moldes) {
      const nuevo = `${id}~${m.id}`
      if (agente(nuevo)) continue
      const { busy, ahora: _a, queued, sim, computer, browser, ...resto } = m
      st.agents.push({ ...resto, id: nuevo, cliente: id, busy: false, managerId: undefined })
    }
  }
  for (const [id, d] of Object.entries(st.clientesData)) if (d.onboarding.done) for (const a of d.areas) sumarArea(id, a)

  /** El /state de la cuenta principal o el de una carpeta de cliente. */
  function estado(base, cliente) {
    const claves = Object.fromEntries(cn.keys.map((k) => [k.name, k]))
    const comun = { ...base, clientesData: undefined, conexiones: undefined, embudos: undefined, navegadorAbierto: undefined }
    comun.clientes = st.clientes.map((c) => ({ ...c, agentes: st.agents.filter((a) => a.cliente === c.id).length }))
    comun.jeremy = { ...st.jeremy, conectado: Boolean(claves.Jeremy) }
    comun.jeremyRevision = claves['Jeremy revisiones'] ?? null
    comun.settings = { ...base.settings }
    if (!cliente || !st.clientesData[cliente]) {
      const agents = st.agents.filter((a) => !a.cliente)
      const deCliente = (id) => String(id).includes('~')
      return { ...comun, agents, requests: st.requests.filter((r) => !deCliente(r.agentId)), carpeta: null }
    }
    const d = st.clientesData[cliente]
    const mios = st.agents.filter((a) => a.cliente === cliente)
    const ids = new Set(mios.map((a) => a.id))
    return {
      ...comun,
      agents: mios,
      requests: st.requests.filter((r) => ids.has(r.agentId)),
      ceo: st.ceo.filter((p) => ids.has(p.agentId)),
      comms: [], tickets: [], kpis: [], readings: [], beats: {}, roadmap: null, roadmaps: [], corridas: [], juanChats: [],
      instagram: d.instagram ?? { connected: false, hasKey: true, keyMask: 'IGQ…a91', problem: null },
      carpeta: { id: cliente, nombre: nombreCliente(cliente), dueno: { name: nombreCliente(cliente), company: d.empresa }, onboarding: d.onboarding },
    }
  }

  function conexiones(cliente) {
    if (cliente) {
      const d = st.clientesData[cliente]
      d.cuentas ??= []
      return { composio: { accounts: d.cuentas, hasKey: true, masked: cn.composio.masked }, mcp: [], keys: [], software: [], claude: [], hosting: cn.hosting, problem: null }
    }
    return cn
  }

  function perfil(d) {
    if (!d?.perfil) return null
    if (Date.now() - d.perfil.desde < 3500) return { estado: 'leyendo' }
    return { estado: 'listo', datos: lectura(d.perfil.cuenta) }
  }

  /** La cuenta hacia atrás: de la meta de cash a cuánto hay que gastar. */
  function cadena(o) {
    const n = (k) => Number(o[k]) || 0
    if (!n('ticket') || !n('meta')) return null
    const cada = (x, tasa) => Math.ceil(x / (Math.max(n(tasa), 0.01) / 100))
    const cierres = Math.ceil(n('meta') / n('ticket'))
    const llamadas = cada(cierres, 'cierre')
    const agendas = cada(llamadas, 'show')
    const chats = cada(agendas, 'agendamiento')
    const clicks = cada(chats, 'clickChat')
    const impresiones = cada(clicks, 'ctr')
    const gasto = Math.round((impresiones / 1000) * n('cpm'))
    const cashRoas = gasto ? Math.round((n('meta') / gasto) * 10) / 10 : 0
    return { cierres, llamadas, agendas, chats, clicks, impresiones, gasto, cashRoas, grieta: cashRoas < 3 ? 'el retorno queda por debajo de 3 a 1: revisá el ticket o las tasas.' : '' }
  }

  function get(p, url) {
    const cliente = url.searchParams.get('cliente') || ''
    const d = st.clientesData[cliente]
    if (p === '/connections') return conexiones(d ? cliente : '')
    if (p === '/connections/catalog') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase()
      return q ? CATALOGO.filter(([, n]) => n.toLowerCase().includes(q)).map(([slug, name, description, oneClick]) => ({ slug, name, description, oneClick })) : null
    }
    if (p === '/departments') return AREAS
    if (p === '/onboarding') return d ? d.onboarding : st.settings.onboarding
    if (p === '/perfil/rapido') return { lectura: perfil(d) }
    if (p === '/navegador') return { chrome: true, abierto: st.navegadorAbierto }
    if (p === '/licencia-equipo') return st.licenciaEquipo
    if (p === '/library' && d) return { material: d.material, guides: [], stories: [], posts: [], secuencias: [] }
    if (p === '/embudos') {
      if (!d) return { ...st.embudos, hosting: cn.hosting.conectada, voz: 0, redes: [] }
      return { negocio: { pitch: d.vende, web: d.web }, hosting: cn.hosting.conectada, voz: d.voz ?? 0, redes: d.redes, publicados: [], workflows: [], crm: { contactos: [] } }
    }
    return undefined
  }

  function post(p, c, metodo, url) {
    const cliente = url.searchParams.get('cliente') || ''
    const d = st.clientesData[cliente]
    let m
    // ---------- Onboarding ----------
    if (p === '/onboarding') {
      const destino = d ? d.onboarding : st.settings.onboarding
      const { name, company, ...resto } = c
      if (d) {
        if (company !== undefined) d.empresa = texto(company)
        if (resto.pitch !== undefined) d.vende = resto.pitch
        if (resto.web !== undefined) d.web = resto.web
      } else {
        if (texto(name)) st.settings.owner.name = texto(name)
        if (texto(company)) st.settings.owner.company = texto(company)
        if (texto(resto.pitch)) st.embudos.negocio.pitch = resto.pitch
        if (texto(resto.web)) st.embudos.negocio.web = resto.web
      }
      Object.assign(destino, resto)
      if (destino.done === false) {
        destino.step ??= 1
        destino.face ??= true
        destino.pitch ??= d ? d.vende : st.embudos.negocio.pitch
        destino.web ??= d ? d.web : st.embudos.negocio.web
      }
      return destino
    }
    if (p === '/objetivo/cuenta') return { cadena: cadena(c) }
    if (p === '/departments') return { ok: true }
    // ---------- Carpetas de clientes ----------
    if (p === '/clientes') {
      const nombre = texto(c.nombre)
      if (!nombre) return { error: 'Falta el nombre' }
      const id = uid('cli-')
      st.clientes.push({ id, nombre, pendientes: 0 })
      st.clientesData[id] = { empresa: texto(c.empresa), vende: texto(c.vende), web: texto(c.web), onboarding: { ...onboardingNuevo(c), step: 6 }, material: [], areas: [], redes: [] }
      return { ok: true, id }
    }
    if ((m = /^\/clientes\/([^/]+)(?:\/(redes|equipo|listo|negocio))?$/.exec(p))) {
      const [, id, que] = m
      const cli = st.clientesData[id]
      if (!cli) return { error: 'No existe ese cliente' }
      if (!que && metodo === 'DELETE') {
        st.clientes.splice(st.clientes.findIndex((x) => x.id === id), 1)
        st.agents.splice(0, st.agents.length, ...st.agents.filter((a) => a.cliente !== id))
        st.requests.splice(0, st.requests.length, ...st.requests.filter((r) => !String(r.agentId).startsWith(`${id}~`)))
        delete st.clientesData[id]
        return { ok: true }
      }
      if (que === 'redes') {
        const links = texto(c.redes).split(/[\s,]+/).filter(Boolean)
        if (links.some((l) => !/\.[a-z]{2,}/i.test(l))) return { error: 'Pegá links, uno por línea.' }
        for (const l of links) {
          const url2 = /^https?:/.test(l) ? l : `https://${l}`
          if (!cli.redes.includes(url2)) cli.redes.push(url2)
          const ig = /instagram\.com\/([\w.]+)/.exec(l)
          if (ig && !cli.material.some((x) => x.kind === 'instagram')) cli.material.push({ id: uid('cm'), kind: 'instagram', title: l.replace(/^https?:\/\//, ''), url: url2 })
        }
        if (cli.redes.length) cli.voz = (cli.voz ?? 0) + 6
        return { ok: true }
      }
      if (que === 'equipo') {
        if (!AREAS.some((a) => a.slug === c.area)) return { error: 'No existe ese equipo' }
        sumarArea(id, c.area)
        return { ok: true }
      }
      if (que === 'listo') {
        Object.assign(cli.onboarding, { done: true })
        return { ok: true }
      }
      if (que === 'negocio') {
        cli.vende = texto(c.vende)
        cli.web = texto(c.web)
        return { ok: true }
      }
    }
    if (p === '/perfil/rapido') {
      if (!d) return { lectura: null }
      const red = d.material.find((x) => x.kind === 'instagram')
      if (!red) return { error: 'Sumá su Instagram para poder leerlo.' }
      d.perfil = { desde: Date.now(), cuenta: /instagram\.com\/([\w.]+)/.exec(red.url ?? red.title)?.[1] ?? 'su_cuenta' }
      return { lectura: { estado: 'leyendo' } }
    }
    // ---------- Material dentro de una carpeta ----------
    if (d && p === '/library/items') {
      if (!texto(c.title)) return { error: 'Falta el nombre del material' }
      d.material.push({ id: uid('cm'), kind: c.kind || 'otro', title: texto(c.title), url: c.url ?? '' })
      return { ok: true }
    }
    if (d && (m = /^\/library\/items\/([^/]+)$/.exec(p))) {
      d.material = d.material.filter((x) => x.id !== m[1])
      return { ok: true }
    }
    if (p === '/library/upload') {
      const item = { id: uid('m'), kind: url.searchParams.get('kind') || 'otro', title: url.searchParams.get('name') || 'archivo', url: '' }
      if (d) d.material.push(item)
      else st.biblioteca.material.push({ ...item, note: 'Subido (de prueba: el archivo no se guarda)' })
      return { ok: true }
    }
    // ---------- Embudos, workflows y CRM ----------
    if ((m = /^\/embudos\/workflows\/([^/]+)$/.exec(p))) {
      if (metodo === 'DELETE') st.embudos.workflows = st.embudos.workflows.filter((w) => w.id !== m[1])
      else {
        const w = st.embudos.workflows.find((x) => x.id === m[1])
        if (w) w.activo = Boolean(c.activo)
      }
      return { ok: true }
    }
    if (p === '/crm/enlaces') {
      const links = [c.agenda, c.cobro?.url].filter(Boolean)
      if (!links.length || links.some((l) => !/^https:\/\//.test(l))) return { error: 'Tienen que empezar con https://' }
      st.enlaces = { ...(st.enlaces ?? {}), ...c }
      return { ok: true }
    }
    if ((m = /^\/crm\/([^/]+)$/.exec(p))) {
      if (metodo === 'DELETE') st.embudos.crm.contactos = st.embudos.crm.contactos.filter((x) => x.id !== m[1])
      else {
        const x = st.embudos.crm.contactos.find((y) => y.id === m[1])
        if (x && c.etapa) x.etapa = c.etapa
      }
      return { ok: true }
    }
    // ---------- Conexiones ----------
    if (p === '/connections/composio/key') {
      if (texto(c.key).length < 6) return { error: 'Esa clave no parece de Composio' }
      Object.assign(cn.composio, { hasKey: true, masked: mascara(c.key) })
      return { ok: true }
    }
    if ((m = /^\/connections\/composio\/([^/]+)$/.exec(p)) && metodo === 'DELETE') {
      const lista = conexiones(d ? cliente : '').composio.accounts
      const i = lista.findIndex((a) => a.id === m[1])
      if (i >= 0) lista.splice(i, 1)
      return { ok: true }
    }
    if (p === '/connections/mcp') {
      if (!texto(c.name)) return { error: 'Falta el nombre' }
      if (!/^https:\/\//.test(texto(c.url))) return { error: 'La dirección tiene que empezar con https://' }
      cn.mcp.push({ id: uid('mcp'), name: texto(c.name), url: texto(c.url) })
      return { ok: true }
    }
    if ((m = /^\/connections\/mcp\/([^/]+)$/.exec(p))) {
      cn.mcp = cn.mcp.filter((x) => x.id !== m[1])
      return { ok: true }
    }
    if (p === '/connections/keys') {
      if (!texto(c.name) || !texto(c.value)) return { error: 'Faltan el nombre y la clave' }
      cn.keys = cn.keys.filter((k) => k.name !== texto(c.name))
      cn.keys.push({ id: uid('k'), name: texto(c.name), host: c.host ?? '', masked: mascara(c.value) })
      return { ok: true }
    }
    if ((m = /^\/connections\/keys\/([^/]+)$/.exec(p))) {
      cn.keys = cn.keys.filter((k) => k.id !== m[1])
      return { ok: true }
    }
    if (p === '/connections/instagram') {
      if (metodo === 'DELETE') Object.assign(st.instagram, { connected: false, hasKey: Boolean(st.instagram.keyMask), lastSync: null })
      else {
        if (texto(c.key).length < 6) return { error: 'Esa clave no parece de Zernio' }
        Object.assign(st.instagram, { hasKey: true, keyMask: mascara(c.key) })
      }
      return { ok: true }
    }
    if (p === '/connections/equipo') {
      if (metodo === 'DELETE') cn.equipo = null
      else {
        if (!texto(c.clave) && !cn.equipo) return { error: 'Falta tu clave del equipo' }
        cn.equipo = { url: texto(c.url) || 'https://leverage.atvos.io/equipo', mascara: texto(c.clave) ? mascara(c.clave) : cn.equipo.mascara, califica: Boolean(c.califica) }
      }
      return { ok: true }
    }
    if (p === '/classroom/conectar') return { url: '/connect/classroom' }
    if (p === '/classroom/conexion') {
      cn.classroom = null
      return { ok: true }
    }
    if (p === '/hosting') {
      if (texto(c.token).length < 6 && !cn.hosting.conectada) return { error: 'Falta el token de Vercel' }
      cn.hosting = { conectada: true, termina: texto(c.token).slice(-4) || cn.hosting.termina, equipo: texto(c.equipo) }
      return { ok: true }
    }
    // ---------- Software propio ----------
    if (p === '/software') {
      if (!texto(c.nombre)) return { error: 'Falta el nombre' }
      if (!/^https:\/\//.test(texto(c.url))) return { error: 'La dirección tiene que empezar con https://' }
      const sw = { id: uid('sw'), nombre: texto(c.nombre), url: texto(c.url), permiso: c.permiso || 'con_ok', rutas_conocidas: 0 }
      cn.software.push(sw)
      return { ok: true, nombre: sw.nombre, rutas: [] }
    }
    if ((m = /^\/software\/([^/]+)$/.exec(p))) {
      if (metodo === 'DELETE') cn.software = cn.software.filter((s) => s.id !== m[1])
      else {
        const s = cn.software.find((x) => x.id === m[1])
        if (s && c.permiso) s.permiso = c.permiso
      }
      return { ok: true }
    }
    // ---------- Navegador, computer use y teléfono ----------
    if (p === '/navegador') {
      st.navegadorAbierto = true
      return { ok: true }
    }
    if ((m = /^\/(navegador|computer)\/([^/]+)$/.exec(p))) {
      const a = agente(m[2])
      if (!a) return { error: 'No existe ese agente' }
      a[m[1] === 'computer' ? 'computer' : 'browser'] = Boolean(c.on)
      return { ok: true }
    }
    if (p === '/phone') {
      st.privateHost = 'compu-demo.red-privada.ts.net'
      return { ok: true }
    }
    // ---------- Licencias ----------
    if (p === '/licencia-equipo') {
      if (metodo === 'DELETE') st.licenciaEquipo = { activa: false, falta: true, pedir: false, servicios: [] }
      else {
        if (!LICENCIA.test(texto(c.codigo))) return { error: 'El código tiene la forma LEV-XXXX-XXXX' }
        st.licenciaEquipo = { activa: true, servicios: ['openai', 'groq', 'apify', 'composio', 'entregas', 'classroom'] }
      }
      return st.licenciaEquipo
    }
    if (p === '/licencia/activar') {
      if (!LICENCIA.test(texto(c.codigo))) return { error: 'El código tiene la forma LEV-XXXX-XXXX' }
      st.licencia = { activa: true }
      return st.licencia
    }
    if (p === '/licencia/revisar') {
      st.licencia = { activa: true }
      return st.licencia
    }
    // ---------- Jeremy ----------
    if (p === '/jeremy/pedir') {
      if (!cn.keys.some((k) => k.name === 'Jeremy')) return { pedido: false, error: 'Falta conectar Jeremy en Tus claves.' }
      st.jeremy = { estado: 'esperando' }
      setTimeout(() => {
        st.jeremy = { estado: 'lista', lectura: '## Cómo está el negocio (de prueba)\n\nLa oferta es clara; lo que frena es la cantidad de llamadas.\n\n## Qué haría esta semana\n\n- Subir el volumen de chats desde las historias.\n- Confirmar cada llamada el día anterior.' }
        equipo.guardar?.()
      }, 4000)
      return { pedido: true }
    }
    // ---------- Otros ----------
    if (p === '/agents/restart') {
      if (st.claudeLogin) st.claudeLogin = { state: 'idle' }
      return { ok: true }
    }
    if (p === '/paquete/importar') return { error: 'En la demo no se importan paquetes: en la app real se descifra y carga acá.' }
    return undefined
  }

  /** Las páginas de "autorizar" que la app abre en tu navegador: acá conectan al toque, de mentira. */
  function autorizar(p, url) {
    const cliente = url.searchParams.get('cliente') || ''
    const d = st.clientesData[cliente]
    let m, que
    if ((m = /^\/connect\/app\/([a-z0-9_-]+)$/.exec(p))) {
      const lista = conexiones(d ? cliente : '').composio.accounts
      if (!lista.some((a) => a.app === m[1])) lista.push({ id: uid('ac'), app: m[1] })
      que = CATALOGO.find(([s]) => s === m[1])?.[1] ?? m[1]
    } else if (p === '/connect/instagram') {
      const ig = { connected: true, hasKey: true, keyMask: 'IGQ…a91', username: d ? nombreCliente(cliente).toLowerCase().replace(/\W+/g, '') : 'escaladigital', piezas: 36, lastSync: ahora(), problem: null }
      if (d) d.instagram = ig
      else st.instagram = { ...st.instagram, ...ig }
      que = 'Instagram'
    } else if (p === '/connect/classroom') {
      cn.classroom = { nombre: st.settings.owner.name, area: 'Dirección', desde: hace(0) }
      que = 'Classroom'
    } else return null
    const seguro = String(que).replace(/[<>&"]/g, '')
    return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Autorización de prueba</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f4f0;color:#242321;font:15px/1.5 system-ui,sans-serif;text-align:center;padding:24px"><div><h1 style="font-size:20px">${seguro} conectado (de prueba)</h1><p>No se habló con ningún servicio real. Ya podés cerrar esta pestaña.</p></div><script>setTimeout(()=>window.close(),2500)</script>`
  }

  return { get, post, estado, autorizar }
}
