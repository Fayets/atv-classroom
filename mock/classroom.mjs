// Classroom en el mock (ui/app/09): el escritorio del equipo de ATV sobre los chats del classroom.
// Consultas pendientes, clientes, el chat de cada uno, Juan IA armando la respuesta, lo que se manda y el piloto.
// Todo vive en st.classroom, así se guarda en mock/.guardado.json con el resto: recargar no borra lo que hiciste.
// Los clientes contestan solos un rato después de que les escribís (en la app real, contesta la persona).
const ahora = () => new Date().toISOString()
const hace = (min) => new Date(Date.now() - min * 60_000).toISOString()

// Lo que Juan IA arma para cada cliente y lo que contesta el cliente cuando le llega. Inventado, pero coherente con su chat.
const GUION = {
  101: {
    texto: '¡Hola Nati! Vi tu borrador y el Loom, está muy bien encaminado 💪\n\nEn la secuencia NO pongas el precio: la historia tiene que llevar a la conversación, no a la decisión. Hacelo así:\n\n1. Historia 1: el problema (tu alumna antes).\n2. Historia 2 y 3: el caso, con números.\n3. Última: "Si te pasa lo mismo, escribime PROGRAMA".\n\nEl precio lo das en la llamada. Mandame la versión nueva y la vemos.',
    explicacion: 'Le decís que no muestre el precio en las historias, que use el caso como prueba y que cierre pidiendo que escriban una palabra. El precio va en la llamada.',
    vuelta: '¡Genial, gracias! Lo armo así y te mando la versión nueva mañana 🙌',
  },
  102: {
    texto: '¡Hola Lucas! Vi el Loom, la landing quedó mucho más clara.\n\nDos cambios antes de mandarle tráfico:\n\n- El título tiene que decir el resultado, no el programa: "Conseguí tus primeros 5 clientes en 60 días".\n- Subí el testimonio de Marce arriba del botón: es tu mejor prueba.\n\nCon eso ya la podés publicar.',
    explicacion: 'Le pedís que el título hable del resultado y que suba el testimonio cerca del botón. Con eso la puede publicar.',
    vuelta: 'Buenísimo, lo cambio hoy y te aviso cuando esté arriba.',
  },
  103: {
    texto: '¡Hola Cami! Si el presupuesto se gasta y no entran leads, casi siempre es el formulario, no el anuncio.\n\nRevisá esto en orden:\n\n1. Que el formulario de Meta siga publicado (a veces se despublica solo al editar).\n2. Que la conexión con tu planilla esté activa.\n3. Si las dos están bien, mandame captura del conjunto de anuncios y lo vemos juntos.',
    explicacion: 'Le explicás que el problema suele estar en el formulario o en la conexión, y le das tres cosas para revisar en orden.',
    vuelta: 'Dale, reviso el formulario y te cuento. ¿Lo pauso mientras tanto?',
    pregunta: '¿Pauso el anuncio mientras reviso el formulario?',
  },
  104: {
    texto: '¡Hola Diego! Para el grupal arrancá en USD 400: está entre lo que cobra tu mercado y lo que vale tu acompañamiento.\n\nSi en las primeras 10 llamadas cerrás más de la mitad, subilo a 500 para la próxima cohorte.',
    explicacion: 'Le das un precio concreto para empezar (USD 400) y una regla simple para saber cuándo subirlo.',
    vuelta: 'Perfecto, lo pruebo con 400 entonces. ¡Gracias!',
  },
  105: {
    texto: '¡Hola Juli! Si los leads no califican, el anuncio está atrayendo a cualquiera.\n\nSumá una pregunta de filtro en el formulario: "¿Cuánto podés invertir en tu negocio este mes?" con opciones de rango. Así solo agendan los que pueden.',
    explicacion: 'Le proponés filtrar con una pregunta de presupuesto en el formulario, para que solo agenden los que pueden invertir.',
    vuelta: 'Gracias! Pruebo con la pregunta de filtro esta semana.',
  },
}
const GUION_DEFECTO = {
  texto: '¡Hola! Gracias por escribir. Contame un poco más de en qué parte del módulo estás y te paso el paso siguiente.',
  explicacion: 'Le pedís un poco más de contexto para darle el paso siguiente.',
  vuelta: 'Dale, te cuento: estoy en la clase 3.',
}

export function semillaClassroom() {
  return {
    yo: 'Franco',
    clientes: [
      { cliente_id: 101, nombre: 'Natalia Ferreyra', grupo: 'Boost', coach: 'Lucho', plan: 'Boost', vence: '19/02/2027' },
      { cliente_id: 102, nombre: 'Lucas Benítez', grupo: 'High Level', coach: 'Juampi', plan: 'High Level', vence: '03/04/2027' },
      { cliente_id: 103, nombre: 'Camila Ruiz', grupo: 'Mid level', coach: 'Lucas', plan: 'Mid level', vence: '11/01/2027' },
      { cliente_id: 104, nombre: 'Diego Romero', grupo: 'Boost', coach: 'Lucho', plan: 'Boost', vence: '28/12/2026' },
      { cliente_id: 105, nombre: 'Juli Gómez', grupo: '2K', coach: 'Juan Cruz', plan: '2K', vence: '15/03/2027' },
    ],
    chats: {
      101: [
        { de: 'cliente', texto: 'Hola! Ya grabé los 3 reels del calentamiento 🙌', cuando: hace(1500) },
        { de: 'Lucho', texto: '¡Buenísimo Nati! Mandámelos cuando estén editados y los vemos.', cuando: hace(1440) },
        { de: 'cliente', texto: 'Una consulta: ¿cómo armo la secuencia de historias del lanzamiento? No sé si mostrar el precio ahí o mandar a la landing.', cuando: hace(840), adjuntos: [{ nombre: 'borrador-secuencia.pdf', url: 'https://example.com/borrador.pdf' }], looms: ['https://www.loom.com/share/ejemplo'] },
      ],
      102: [{ de: 'cliente', texto: 'Me revisás la landing? Te dejo el Loom explicando lo que cambié', cuando: hace(360), looms: ['https://www.loom.com/share/ejemplo-2'] }],
      103: [
        { de: 'cliente', texto: 'No me llegan leads del anuncio desde el martes. El presupuesto sigue gastándose.', cuando: hace(180) },
        { de: 'cliente', texto: 'Te paso captura del administrador', cuando: hace(176), adjuntos: [{ nombre: 'captura-ads.png', url: 'https://example.com/captura.png' }] },
      ],
      104: [{ de: 'cliente', texto: '¿Qué precio le pongo al programa grupal? Estoy entre 300 y 500 dólares.', cuando: hace(60) }],
      105: [{ de: 'cliente', texto: 'Los anuncios me traen leads pero ninguno califica para la llamada 😩', cuando: hace(45) }],
    },
    // Una consulta es un pedido de respuesta: sale de un chat que dejó el piloto o del update de un coach.
    consultas: [
      { clave: 'q-1', cliente: 'Natalia Ferreyra', cliente_id: 101, desde: hace(840), tipo: 'Duda', que: '¿Cómo armo la secuencia de historias del lanzamiento?', origen: 'piloto' },
      { clave: 'q-2', cliente: 'Lucas Benítez', cliente_id: 102, desde: hace(360), tipo: 'Revisión', que: 'Me revisás la landing? Te dejo el Loom', origen: 'update', para: 'Juampi' },
      { clave: 'q-3', cliente: 'Camila Ruiz', cliente_id: 103, desde: hace(180), tipo: 'Bloqueo', que: 'No me llegan leads del anuncio desde el martes', origen: 'update', para: 'Lucas' },
      { clave: 'q-4', cliente: 'Diego Romero', cliente_id: 104, desde: hace(60), tipo: 'Duda', que: '¿Qué precio le pongo al programa grupal?', origen: 'piloto' },
      { clave: 'q-5', cliente: 'Juli Gómez', cliente_id: 105, desde: hace(45), tipo: 'Bloqueo', que: 'Los anuncios me traen leads que no califican', origen: 'update', para: 'Juan Cruz' },
    ],
    marcas: { 'q-2': { quien: 'Lucho', estado: 'tomada' } },
    borradores: {},
    leido: {},
    piloto: {
      conectado: true, url: 'https://classroom.atvos.io',
      hoy: { automatico: 23, enviado: 9, editado: 4 },
      modos: [
        { admin_id: 1, nombre: 'Lucho', modo: 'automatico' },
        { admin_id: 2, nombre: 'Juampi', modo: 'borrador' },
        { admin_id: 3, nombre: 'Lucas', modo: 'borrador' },
        { admin_id: 4, nombre: 'Juan Cruz', modo: 'apagado' },
      ],
      para_vos: [
        { canal_id: 601, cliente: 'Natalia Ferreyra', motivo: 'Pregunta de estrategia: el piloto no se anima solo', creado_en: hace(840) },
        { canal_id: 603, cliente: 'Camila Ruiz', motivo: 'Problema técnico con anuncios', creado_en: hace(180) },
      ],
      llamadasJuan: 34,
    },
  }
}

export function crearClassroom({ st, guardar }) {
  const c = () => (st.classroom ??= semillaClassroom())
  const luego = (ms, fn) => setTimeout(() => { fn(); guardar() }, ms)
  const cliente = (id) => c().clientes.find((x) => x.cliente_id === Number(id))
  const mensajes = (id) => (c().chats[id] ??= [{ de: 'cliente', texto: 'Hola, tengo una consulta sobre el módulo de ventas.', cuando: hace(90) }])
  const guion = (id) => GUION[Number(id)] ?? GUION_DEFECTO
  const sinLeer = (id) => mensajes(id).filter((m) => m.de === 'cliente' && m.cuando > (c().leido[id] ?? '')).length

  function consultas() {
    const d = c()
    return {
      yo: d.yo, en_la_nube: true,
      consultas: d.consultas.map((q) => ({ ...q, espera_horas: Math.max(0, Math.floor((Date.now() - Date.parse(q.desde)) / 36e5)), marca: d.marcas[q.clave] })),
    }
  }

  function clientes(q = '') {
    return {
      clientes: c().clientes.filter((x) => x.nombre.toLowerCase().includes(q.toLowerCase())).map((x) => {
        const m = mensajes(x.cliente_id).at(-1)
        return { ...x, ultimo: m ? { texto: m.texto, cuando: m.cuando, de: m.de } : null, sin_leer: sinLeer(x.cliente_id) }
      }),
    }
  }

  function chat(id) {
    const x = cliente(id) ?? c().clientes[0]
    const b = c().borradores[x.cliente_id]
    // Abrir el chat lo deja leído.
    c().leido[x.cliente_id] = ahora()
    return {
      chat: { cliente: { nombre: x.nombre, plan: x.plan, vence: x.vence }, canal_id: 500 + x.cliente_id, mensajes: mensajes(x.cliente_id) },
      estado: b?.estado ?? null, borrador: b?.estado === 'listo' ? b.borrador : null, quien: c().yo,
    }
  }

  function armar(cuerpo) {
    const id = Number(cuerpo.cliente_id)
    const b = c().borradores
    b[id] = { estado: 'armando' }
    luego(3000, () => {
      const g = guion(id)
      // "Pedir otra" da una versión más corta: la primera línea y el cierre.
      const texto = cuerpo.otra ? `${g.texto.split('\n\n')[0]}\n\n${g.texto.split('\n\n').at(-1)}` : g.texto
      b[id] = { estado: 'listo', borrador: { texto, explicacion: g.explicacion } }
    })
    return { ok: true }
  }

  /** Lo que se le manda al cliente queda en su chat. La consulta se cierra y el cliente contesta en unos segundos. */
  function mandar(id, cuerpo) {
    const x = cliente(id)
    if (!x) return { error: 'No existe ese cliente' }
    const texto = String(cuerpo.texto ?? '').trim()
    if (!texto) return { error: 'Falta el texto' }
    const d = c()
    const b = d.borradores[x.cliente_id]
    mensajes(x.cliente_id).push({ de: d.yo, texto, cuando: ahora() })
    d.leido[x.cliente_id] = ahora()
    if (b?.borrador) d.piloto.hoy[b.borrador.texto.trim() === texto ? 'enviado' : 'editado']++
    delete d.borradores[x.cliente_id]
    for (const q of d.consultas.filter((q) => q.cliente_id === x.cliente_id)) delete d.marcas[q.clave]
    d.consultas = d.consultas.filter((q) => q.cliente_id !== x.cliente_id)
    d.piloto.para_vos = d.piloto.para_vos.filter((p) => p.cliente !== x.nombre)
    const g = guion(x.cliente_id)
    if (!x.contesto) {
      x.contesto = true
      luego(7000, () => {
        mensajes(x.cliente_id).push({ de: 'cliente', texto: g.vuelta, cuando: ahora() })
        // Si en la vuelta pregunta algo, es una consulta nueva para el equipo.
        if (g.pregunta) d.consultas.push({ clave: `q-${Date.now().toString(36)}`, cliente: x.nombre, cliente_id: x.cliente_id, desde: ahora(), tipo: 'Duda', que: g.pregunta, origen: 'piloto' })
      })
    }
    return { ok: true }
  }

  function marcar(accion, cuerpo) {
    const d = c()
    if (accion === 'tomar') d.marcas[cuerpo.clave] = { quien: d.yo, estado: 'tomada' }
    else if (accion === 'marcar' && cuerpo.estado === 'respondida') {
      delete d.marcas[cuerpo.clave]
      d.consultas = d.consultas.filter((q) => q.clave !== cuerpo.clave)
    } else if (accion === 'marcar') d.marcas[cuerpo.clave] = { quien: d.yo, estado: cuerpo.estado }
    else if (accion === 'soltar') delete d.marcas[cuerpo.clave]
    return { ok: true }
  }

  function get(p, url) {
    if (p === '/classroom/piloto') return c().piloto
    if (p === '/classroom/consultas') return consultas()
    if (p === '/classroom/clientes') return clientes(url.searchParams.get('buscar') ?? '')
    if (p === '/classroom/chat') return chat(url.searchParams.get('cliente_id'))
    return undefined
  }

  function post(p, cuerpo) {
    let m
    if ((m = /^\/classroom\/consultas\/(tomar|marcar|soltar)$/.exec(p))) return marcar(m[1], cuerpo)
    if (p === '/classroom/armar') return armar(cuerpo)
    if ((m = /^\/classroom\/respuesta\/([^/]+)\/mandar$/.exec(p))) return mandar(m[1], cuerpo)
    if ((m = /^\/classroom\/respuesta\/([^/]+)\/descartar$/.exec(p))) {
      delete c().borradores[Number(m[1])]
      return { ok: true }
    }
    if ((m = /^\/classroom\/piloto\/([^/]+)$/.exec(p))) {
      const x = c().piloto.modos.find((y) => String(y.admin_id) === m[1])
      if (x) x.modo = cuerpo.modo
      return { ok: true }
    }
    return undefined
  }

  return { get, post }
}
