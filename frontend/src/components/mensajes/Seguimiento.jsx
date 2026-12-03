import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import IconoCanal from './IconoCanal'
import Avatar from './Avatar'
import SelectorEmojis from './SelectorEmojis'
import { CaraMas, SugerenciasMencion } from './Conversacion'
import {
  buscarClientesSeguimiento,
  cancelarEnvioSeguimiento,
  crearEnvioSeguimiento,
  fetchEnviosSeguimiento,
  fetchOpcionesSeguimiento,
  subirImagenSeguimiento,
} from '../../api/seguimiento'
import { colorPersona, normal } from '../../utils/mensajes'

// #seguimiento (admins y Mauri): recordar las clases a nombre de otra cuenta, a canales de la comunidad o al chat
// de cada cliente de las ofertas elegidas. Ya o a la hora que elija.
// Cada plantilla es una secuencia: un globito por mensaje.
const PLANTILLAS = {
  recordatorio: ['@everyone {nombre}! hoy tenemos clase en vivo 🔥', 'traé la duda que te esté frenando esta semana que la resolvemos ahí'],
  falto: ['{nombre}! te extrañamos en la clase 🙌', 'la idea es destrabar justo lo que te está frenando. en la próxima sumate y traé tu duda'],
}
const MAX_GLOBITOS = 10
const MAX_IMAGENES = 4
// Estado del último cierre de mes (pedido de Mauri, 01-12-2026): a los que lo completaron, a los que les falta o a los dos.
const ESTADOS = [
  { id: 'completo', nombre: 'Completaron' },
  { id: 'falta', nombre: 'No completaron' },
]
const EVERYONE = { id: 0, nombre: 'everyone', area: 'A todos los que lo ven' }
const AL_CLIENTE = { id: 'cliente', nombre: 'Cliente', esCliente: true, detalle: 'Su nombre, en cada chat' }
// Lo que se pega con renglones en blanco en el medio son varios mensajes: uno por globito.
const partir = (texto) => texto.split(/\n[ \t]*\n+/).map((t) => t.trim()).filter(Boolean)
const CUANDO = [
  { id: 'ahora', nombre: 'Ahora' },
  { id: 'hora', nombre: 'Elegir día y hora' },
]

function aLocal(fecha) {
  const d = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}
const formato = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Seguimiento({ onVolver }) {
  const [opciones, setOpciones] = useState(null)
  const [error, setError] = useState('')
  const [cuenta, setCuenta] = useState(null)
  const [donde, setDonde] = useState('chat')
  const [canales, setCanales] = useState([])
  const [ofertas, setOfertas] = useState([])
  const [abiertas, setAbiertas] = useState([]) // grupos desplegados para ver sus clientes
  const [excluir, setExcluir] = useState([]) // clientes destildados dentro de un grupo tildado
  const [arrastrado, setArrastrado] = useState(null) // índice del globito que se está moviendo
  const [sobre, setSobre] = useState(null) // { i, lado }: dónde caería
  const [sueltos, setSueltos] = useState([])
  const [buscar, setBuscar] = useState('')
  const [encontrados, setEncontrados] = useState([])
  const [globitos, setGlobitos] = useState(PLANTILLAS.recordatorio)
  // Imágenes de cada globito, en el mismo orden: [{ id, nombre, url }] (url = vista previa local).
  const [imagenes, setImagenes] = useState([])
  const [subiendo, setSubiendo] = useState(null) // índice del globito que está subiendo
  const elegirImagen = useRef(null)
  const [estado, setEstado] = useState([]) // 'completo' | 'falta'
  const [activo, setActivo] = useState(0) // el globito donde está el cursor (ahí van el @ y los emojis)
  const [sugerencias, setSugerencias] = useState(null) // { lista, indice, desde, i }
  const [verEmojis, setVerEmojis] = useState(false)
  const cajas = useRef([])
  const cerrarEmojis = useCallback(() => setVerEmojis(false), [])
  const [cuando, setCuando] = useState('ahora')
  const [hora, setHora] = useState(() => aLocal(new Date(Date.now() + 60 * 60000)))
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [envios, setEnvios] = useState([])

  const recargarEnvios = () => fetchEnviosSeguimiento().then(setEnvios).catch(() => null)
  useEffect(() => {
    fetchOpcionesSeguimiento()
      .then((o) => {
        setOpciones(o)
        setCuenta(o.cuentas.find((c) => c.nombre?.toLowerCase().startsWith('juan'))?.id || o.cuentas[0]?.id || null)
      })
      .catch((e) => setError(e.message || 'No se pudo cargar.'))
    recargarEnvios()
  }, [])

  useEffect(() => {
    const q = buscar.trim()
    if (q.length < 2) {
      setEncontrados([])
      return undefined
    }
    const t = setTimeout(() => buscarClientesSeguimiento(q).then(setEncontrados).catch(() => setEncontrados([])), 250)
    return () => clearTimeout(t)
  }, [buscar])

  const yo = opciones?.cuentas.find((c) => c.id === cuenta)
  const everyone = /@(everyone|todos)\b/i.test(globitos[0] || '')
  const pasaEstado = useCallback((c) => !estado.length || estado.includes(c.cierre), [estado])
  // Todos los clientes activos de los grupos, sin repetir: de acá sale la lista del estado cuando no hay grupos tildados.
  const todos = useMemo(() => {
    const vistos = new Map()
    ;(opciones?.ofertas || []).forEach((o) => (o.lista || []).forEach((c) => vistos.set(c.id, c)))
    return [...vistos.values()].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''))
  }, [opciones])
  // Los que reciben: con grupos o sueltos, los de esos grupos que pasan el estado; con solo el estado, todos los que lo cumplen.
  const destinatarios = useMemo(() => {
    if (!opciones || donde === 'canal') return []
    const ids = new Map()
    if (ofertas.length || sueltos.length) {
      opciones.ofertas
        .filter((o) => ofertas.includes(o.id))
        .forEach((o) => (o.lista || []).filter((c) => !excluir.includes(c.id) && pasaEstado(c)).forEach((c) => ids.set(c.id, c)))
      sueltos.filter(pasaEstado).forEach((c) => ids.set(c.id, c))
    } else if (estado.length) {
      todos.filter((c) => !excluir.includes(c.id) && pasaEstado(c)).forEach((c) => ids.set(c.id, c))
    }
    return [...ids.values()].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''))
  }, [opciones, donde, ofertas, sueltos, excluir, estado, todos, pasaEstado])
  const alcance = donde === 'canal' ? canales.length : destinatarios.length
  // Tildar o destildar un estado arranca el filtro de cero: vuelven los que se habían sacado con la ×.
  function alternarEstado(id) {
    const delEstado = new Set(todos.filter((c) => c.cierre === id).map((c) => c.id))
    setExcluir((l) => l.filter((x) => !delEstado.has(x)))
    alternar(estado, setEstado, id)
  }
  const ejemplo = donde === 'chat' ? (sueltos[0]?.nombre || 'Martina').split(' ')[0] : ''
  const vista = globitos
    .map((g, i) => ({ texto: g.replace(/\{\s*nombre\s*\}/gi, ejemplo).replace(/[ \t]{2,}/g, ' ').replace(/ !/g, '!').trim(), imagenes: imagenes[i] || [] }))
    .filter((g) => g.texto || g.imagenes.length)

  const alternar = (lista, setLista, id) => setLista(lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id])
  const alternarEveryone = () =>
    setGlobitos((l) => l.map((g, i) => (i ? g : everyone ? g.replace(/@(everyone|todos)\s*/i, '') : `@everyone ${g}`)))

  // ---------- globitos (modo secuencia) ----------
  const enfocar = (i, pos) =>
    requestAnimationFrame(() => {
      const el = cajas.current[i]
      if (!el) return
      el.focus()
      const p = pos ?? el.value.length
      el.setSelectionRange(p, p)
    })
  const cambiar = (i, valor) => setGlobitos((l) => l.map((g, j) => (j === i ? valor : g)))
  const ponerPlantilla = (p) => {
    setGlobitos(p)
    setImagenes([])
  }
  async function adjuntar(i, archivos) {
    const lista = Array.from(archivos || []).slice(0, MAX_IMAGENES - (imagenes[i] || []).length)
    if (!lista.length) return
    setSubiendo(i)
    setError('')
    try {
      for (const archivo of lista) {
        const r = await subirImagenSeguimiento(archivo)
        const nueva = { id: r.id, nombre: r.nombre, url: URL.createObjectURL(archivo) }
        setImagenes((l) => {
          const copia = [...l]
          copia[i] = [...(copia[i] || []), nueva]
          return copia
        })
      }
    } catch (e) {
      setError(e.message || 'No se pudo subir la imagen.')
    } finally {
      setSubiendo(null)
    }
  }
  const sacarImagen = (i, id) => setImagenes((l) => l.map((x, j) => (j === i ? (x || []).filter((m) => m.id !== id) : x)))
  function agregar(despues = globitos.length - 1) {
    if (globitos.length >= MAX_GLOBITOS) return
    setGlobitos((l) => [...l.slice(0, despues + 1), '', ...l.slice(despues + 1)])
    setImagenes((l) => [...l.slice(0, despues + 1), [], ...l.slice(despues + 1)])
    setActivo(despues + 1)
    enfocar(despues + 1)
  }
  // Arrastrar un globito (desde su número) para cambiarlo de lugar en la secuencia.
  function mover(desde, hasta) {
    if (desde === null || desde === hasta) return
    const reordenar = (l) => {
      const copia = [...l]
      const [item] = copia.splice(desde, 1)
      copia.splice(hasta > desde ? hasta - 1 : hasta, 0, item)
      return copia
    }
    setGlobitos(reordenar)
    setImagenes((l) => reordenar(Array.from({ length: globitos.length }, (_, k) => l[k] || [])))
    setActivo(hasta > desde ? hasta - 1 : hasta)
  }
  function quitar(i) {
    setGlobitos((l) => (l.length > 1 ? l.filter((_, j) => j !== i) : ['']))
    setImagenes((l) => (globitos.length > 1 ? l.filter((_, j) => j !== i) : []))
    setActivo(Math.max(0, i - 1))
  }
  // Pegar una cadena con renglones en blanco la reparte en globitos, uno atrás del otro.
  function alPegar(e, i) {
    const pegado = e.clipboardData.getData('text')
    const partes = partir(pegado)
    if (partes.length < 2) return
    e.preventDefault()
    const el = e.target
    const antes = globitos[i].slice(0, el.selectionStart).trimEnd()
    const despues = globitos[i].slice(el.selectionEnd).trimStart()
    const nuevos = [antes ? `${antes} ${partes[0]}` : partes[0], ...partes.slice(1, -1), despues ? `${partes.at(-1)} ${despues}` : partes.at(-1)]
    setGlobitos((l) => [...l.slice(0, i), ...nuevos, ...l.slice(i + 1)].slice(0, MAX_GLOBITOS))
    setImagenes((l) => [...l.slice(0, i), l[i] || [], ...nuevos.slice(1).map(() => []), ...l.slice(i + 1)].slice(0, MAX_GLOBITOS))
    const ultimo = Math.min(i + nuevos.length - 1, MAX_GLOBITOS - 1)
    setActivo(ultimo)
    enfocar(ultimo)
  }

  // ---------- @ y emojis ----------
  const equipo = useMemo(() => (opciones?.cuentas || []).map((c) => ({ ...c, rol: c.rol || 'admin' })), [opciones])
  function mencionesPara(antes, i) {
    const hallado = antes.match(/(^|\s)@([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*)$/)
    if (!hallado) return null
    const q = normal(hallado[2])
    const empieza = (nombre) => !q || normal(nombre).split(/\s+/).some((x) => x.startsWith(q))
    const lista = [
      ...(!q || 'everyone'.startsWith(q) || 'todos'.startsWith(q) ? [EVERYONE] : []),
      ...(donde === 'chat' && (!q || 'cliente'.startsWith(q)) ? [AL_CLIENTE] : []),
      ...equipo.filter((m) => empieza(m.nombre)),
    ].slice(0, 7)
    return lista.length ? { lista, indice: 0, desde: antes.length - hallado[2].length - 1, i } : null
  }
  function elegir(m) {
    const { i, desde } = sugerencias
    const el = cajas.current[i]
    const caret = el?.selectionStart ?? globitos[i].length
    const marca = m.id === 0 ? '@everyone' : m.id === 'cliente' ? '@{nombre}' : `@${m.nombre.trim().split(/\s+/)[0]}`
    cambiar(i, `${globitos[i].slice(0, desde)}${marca} ${globitos[i].slice(caret)}`)
    setSugerencias(null)
    enfocar(i, desde + marca.length + 1)
  }
  function ponerEmoji(emoji) {
    const i = activo
    const el = cajas.current[i]
    const valor = globitos[i] || ''
    const desde = el?.selectionStart ?? valor.length
    const hasta = el?.selectionEnd ?? valor.length
    const sigue = valor.slice(hasta, hasta + 1)
    const extra = emoji + (sigue && !/\s/.test(sigue) ? ' ' : '')
    cambiar(i, `${valor.slice(0, desde)}${extra}${valor.slice(hasta)}`)
    enfocar(i, desde + extra.length)
  }
  function teclas(e, i) {
    if (sugerencias?.i === i) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const paso = e.key === 'ArrowDown' ? 1 : -1
        setSugerencias((x) => ({ ...x, indice: (x.indice + paso + x.lista.length) % x.lista.length }))
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        elegir(sugerencias.lista[sugerencias.indice])
        return
      }
      if (e.key === 'Escape') {
        setSugerencias(null)
        return
      }
    }
    // Cmd/Ctrl + Enter: otro globito abajo.
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      agregar(i)
    } else if (e.key === 'Backspace' && !globitos[i] && globitos.length > 1) {
      e.preventDefault()
      quitar(i)
      enfocar(Math.max(0, i - 1))
    }
  }

  async function enviar() {
    setAviso('')
    setError('')
    if (cuando === 'hora' && new Date(hora) <= new Date()) {
      setError('Elegí una hora que todavía no pasó.')
      return
    }
    setEnviando(true)
    try {
      const r = await crearEnvioSeguimiento({
        cuenta_id: cuenta,
        destino: donde === 'canal' ? { donde, canales } : { donde, ofertas, clientes: sueltos.map((c) => c.id), excluir, estado },
        mensajes: globitos
          .map((g, i) => ({ texto: g.trim(), imagenes: (imagenes[i] || []).map((m) => m.id) }))
          .filter((g) => g.texto || g.imagenes.length),
        cuando: cuando === 'hora' ? new Date(hora).toISOString() : null,
      })
      setAviso(r.ya ? `Listo: le llegó a ${r.enviados} ${donde === 'canal' ? 'canales' : 'chats'} a nombre de ${yo?.nombre}.` : `Programado para ${formato.format(new Date(hora))}.`)
      recargarEnvios()
    } catch (e) {
      setError(e.message || 'No se pudo enviar.')
    } finally {
      setEnviando(false)
    }
  }

  async function cancelar(id) {
    try {
      await cancelarEnvioSeguimiento(id)
      recargarEnvios()
    } catch (e) {
      setError(e.message || 'No se pudo cancelar.')
    }
  }

  if (!opciones) {
    return <div className="msj-vacio">{error || 'Cargando…'}</div>
  }
  // Lo que falta para poder mandar: el botón queda activo y lo dice (al pasar el mouse y al tocarlo).
  const falta = !cuenta
    ? 'Elegí a nombre de quién sale'
    : !vista.length
      ? 'Escribí el mensaje'
      : alcance <= 0
        ? donde === 'canal' ? 'Elegí al menos un canal' : estado.length ? 'Nadie de lo elegido está en ese estado' : 'Elegí un grupo, un estado o sumá un cliente'
        : subiendo !== null
          ? 'Esperá a que termine de subir la imagen'
          : ''
  return (
    <div className="seg">
      <header className="seg__head">
        <button type="button" className="seg__volver" onClick={onVolver} aria-label="Volver">‹</button>
        <span className="msj-hash" aria-hidden="true"><IconoCanal nombre="seguimiento" className="msj-hash__icono" /></span>
        <span className="msj-conv__titulo-texto seg__titulo">
          <b>seguimiento</b>
          <span>Recordatorios de clases a nombre de otra cuenta · lo ven los admins</span>
        </span>
      </header>

      <div className="seg__cuerpo">
        <section className="seg__col">
          <div className="seg__bloque">
            <span className="seg__rotulo">Plantilla</span>
            <div className="seg__fila">
              <button type="button" className="seg__pastilla" onClick={() => ponerPlantilla(PLANTILLAS.recordatorio)}>Recordatorio de clase</button>
              <button type="button" className="seg__pastilla" onClick={() => ponerPlantilla(PLANTILLAS.falto)}>Faltaron</button>
            </div>
          </div>

          <div className="seg__bloque">
            <span className="seg__rotulo">Dónde</span>
            <div className="seg__segmento" role="tablist" aria-label="Dónde sale">
              <button type="button" role="tab" aria-selected={donde === 'chat'} className={donde === 'chat' ? 'is-on' : ''} onClick={() => setDonde('chat')}>Grupos de clientes</button>
              <button type="button" role="tab" aria-selected={donde === 'canal'} className={donde === 'canal' ? 'is-on' : ''} onClick={() => setDonde('canal')}>Canales</button>
            </div>
            <small className="seg__nota">
              {donde === 'chat' ? 'Como los grupos de la bandeja (Boost, Mid level, Entry…): le llega a cada cliente de esos grupos en su chat, con su nombre.' : 'Un mensaje por canal. Con @everyone les llega la notificación a todos los que lo ven.'}
            </small>
          </div>

          <div className="seg__bloque">
            <span className="seg__rotulo">A quién</span>
            {donde === 'chat'
              ? opciones.ofertas.map((o) => {
                  const on = ofertas.includes(o.id)
                  const abierta = abiertas.includes(o.id)
                  const fuera = (o.lista || []).filter((c) => excluir.includes(c.id)).length
                  return (
                    <div key={o.id} className={`seg__grupo${abierta ? ' is-abierto' : ''}`}>
                      <div className={`seg__opcion${on ? ' is-on' : ''}`}>
                        <label className="seg__opcion-marca">
                          <input type="checkbox" checked={on} onChange={() => alternar(ofertas, setOfertas, o.id)} />
                          <span>
                            <b>{o.nombre}</b>
                            <small>{on && fuera ? `${o.clientes - fuera} de ${o.clientes} clientes` : `${o.clientes} clientes activos`}</small>
                          </span>
                        </label>
                        <button type="button" className="seg__ver" onClick={() => alternar(abiertas, setAbiertas, o.id)} aria-expanded={abierta} aria-label={`${abierta ? 'Ocultar' : 'Ver'} los clientes de ${o.nombre}`}>
                          {abierta ? 'Ocultar' : 'Ver'}
                        </button>
                      </div>
                      {abierta ? (
                        <ul className="seg__subclientes">
                          {(o.lista || []).map((c) => (
                            <li key={c.id}>
                              <label className={!on || !pasaEstado(c) ? 'is-apagado' : ''} title={!pasaEstado(c) ? (c.cierre === 'completo' ? 'Completó el cierre' : 'No le corresponde por el estado elegido') : undefined}>
                                <input type="checkbox" disabled={!on} checked={on && !excluir.includes(c.id)} onChange={() => alternar(excluir, setExcluir, c.id)} />
                                <span>{c.nombre}</span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  )
                })
              : opciones.canales.map((c) => (
                  <label key={c.id} className={`seg__opcion${canales.includes(c.id) ? ' is-on' : ''}`}>
                    <input type="checkbox" checked={canales.includes(c.id)} onChange={() => alternar(canales, setCanales, c.id)} />
                    <span><b>#{c.nombre}</b></span>
                  </label>
                ))}
            {donde === 'chat' ? (
              <div className="seg__sueltos">
                <input type="search" placeholder="Sumar un cliente por nombre" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar cliente" />
                {encontrados.length ? (
                  <ul>
                    {encontrados.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => { if (!sueltos.some((x) => x.id === c.id)) setSueltos([...sueltos, c]); setBuscar('') }}>
                          {c.nombre} <small>{c.plan || 'sin plan'}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {sueltos.length ? (
                  <div className="seg__chips">
                    {sueltos.map((c) => (
                      <button key={c.id} type="button" onClick={() => setSueltos(sueltos.filter((x) => x.id !== c.id))} aria-label={`Sacar a ${c.nombre}`}>
                        {c.nombre} ×
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {donde === 'chat' && opciones.cierre ? (
            <div className="seg__bloque">
              <span className="seg__rotulo">Estado · cierre de {opciones.cierre.mes}</span>
              {ESTADOS.map((e) => (
                <label key={e.id} className={`seg__opcion${estado.includes(e.id) ? ' is-on' : ''}`}>
                  <input type="checkbox" checked={estado.includes(e.id)} onChange={() => alternarEstado(e.id)} />
                  <span>
                    <b>{e.nombre}</b>
                    <small>{opciones.cierre[e.id]} clientes activos</small>
                  </span>
                </label>
              ))}
              {estado.length ? (
                destinatarios.length ? (
                  <div className="seg__chips seg__chips--estado">
                    {destinatarios.map((c) => (
                      <button key={c.id} type="button" onClick={() => setExcluir((l) => [...l, c.id])} aria-label={`Sacar a ${c.nombre}`} title="Sacar de este envío">
                        {c.nombre} ×
                      </button>
                    ))}
                  </div>
                ) : (
                  <small className="seg__nota">Nadie cumple esa condición.</small>
                )
              ) : (
                <small className="seg__nota">Tildá uno y abajo aparecen los clientes. Con grupos tildados, filtra dentro de esos grupos.</small>
              )}
            </div>
          ) : null}
        </section>

        <section className="seg__col seg__col--ancha">
          <div className="seg__bloque">
            <span className="seg__rotulo">Enviar como</span>
            <div className="seg__fila">
              {opciones.cuentas.map((c) => (
                <button key={c.id} type="button" className={`seg__cuenta${c.id === cuenta ? ' is-on' : ''}`} style={{ '--k': colorPersona(c.nombre) }} onClick={() => setCuenta(c.id)} aria-pressed={c.id === cuenta}>
                  <Avatar persona={{ tipo: 'equipo', nombre: c.nombre, foto_url: c.foto_url }} size={24} />
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>

          <div className="seg__bloque">
            <div className="seg__fila seg__fila--entre">
              <span className="seg__rotulo">{globitos.length > 1 ? `Secuencia · ${globitos.length} mensajes` : 'Mensaje'}</span>
              <div className="seg__fila">
                <button type="button" className={`seg__pastilla${everyone ? ' is-everyone' : ''}`} onClick={alternarEveryone} aria-pressed={everyone}>@everyone</button>
                <button type="button" className="seg__pastilla seg__emoji msj-emoji-abrir" onMouseDown={(e) => e.preventDefault()} onClick={() => setVerEmojis((v) => !v)} aria-label="Emojis" title="Emojis">
                  <CaraMas />
                </button>
              </div>
            </div>
            <input
              ref={elegirImagen}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/heic"
              multiple
              hidden
              onChange={(e) => {
                adjuntar(Number(e.target.dataset.i || 0), e.target.files)
                e.target.value = ''
              }}
            />
            <div className="seg__globitos">
              {verEmojis ? <SelectorEmojis onElegir={ponerEmoji} onCerrar={cerrarEmojis} /> : null}
              {globitos.map((g, i) => (
                <div
                  key={i}
                  className={`seg__globito${i === activo ? ' is-activo' : ''}${arrastrado === i ? ' is-moviendo' : ''}${sobre?.i === i ? ` is-soltar-${sobre.lado}` : ''}`}
                  onDragOver={(e) => {
                    if (arrastrado === null) return
                    e.preventDefault()
                    const r = e.currentTarget.getBoundingClientRect()
                    const lado = e.clientY < r.top + r.height / 2 ? 'arriba' : 'abajo'
                    if (sobre?.i !== i || sobre?.lado !== lado) setSobre({ i, lado })
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    mover(arrastrado, sobre?.lado === 'abajo' ? i + 1 : i)
                    setArrastrado(null)
                    setSobre(null)
                  }}
                >
                  {sugerencias?.i === i ? <SugerenciasMencion sugerencias={sugerencias} onElegir={elegir} /> : null}
                  <span
                    className="seg__num"
                    draggable={globitos.length > 1}
                    title={globitos.length > 1 ? 'Arrastrá para cambiar el orden' : undefined}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/x-atv-globito', String(i))
                      e.dataTransfer.effectAllowed = 'move'
                      setArrastrado(i)
                    }}
                    onDragEnd={() => {
                      setArrastrado(null)
                      setSobre(null)
                    }}
                  >
                    {i + 1}
                  </span>
                  <textarea
                    ref={(el) => { cajas.current[i] = el }}
                    className="seg__texto"
                    rows={Math.min(6, Math.max(2, g.split('\n').length))}
                    value={g}
                    placeholder={i ? 'Siguiente mensaje' : 'Escribí el mensaje · @ para etiquetar'}
                    aria-label={`Mensaje ${i + 1}`}
                    onFocus={() => setActivo(i)}
                    onBlur={() => setTimeout(() => setSugerencias((x) => (x?.i === i ? null : x)), 120)}
                    onChange={(e) => {
                      cambiar(i, e.target.value)
                      setSugerencias(mencionesPara(e.target.value.slice(0, e.target.selectionStart), i))
                    }}
                    onKeyDown={(e) => teclas(e, i)}
                    onPaste={(e) => alPegar(e, i)}
                    maxLength={4000}
                  />
                  <button
                    type="button"
                    className="seg__clip"
                    onClick={() => {
                      elegirImagen.current.dataset.i = String(i)
                      elegirImagen.current.click()
                    }}
                    disabled={subiendo !== null || (imagenes[i] || []).length >= MAX_IMAGENES}
                    aria-label={`Agregar imagen al mensaje ${i + 1}`}
                    title="Agregar imagen"
                  >
                    {subiendo === i ? '…' : (
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>
                    )}
                  </button>
                  {globitos.length > 1 ? (
                    <button type="button" className="seg__quitar" onClick={() => quitar(i)} aria-label={`Sacar el mensaje ${i + 1}`} title="Sacar este mensaje">×</button>
                  ) : null}
                  {(imagenes[i] || []).length ? (
                    <div className="seg__imgs">
                      {imagenes[i].map((m) => (
                        <span key={m.id} className="seg__img">
                          <img src={m.url} alt={m.nombre} />
                          <button type="button" onClick={() => sacarImagen(i, m.id)} aria-label={`Sacar ${m.nombre}`}>×</button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="seg__fila seg__fila--entre">
              <button type="button" className="seg__pastilla" onClick={() => agregar()} disabled={globitos.length >= MAX_GLOBITOS}>+ Agregar mensaje</button>
              <small className="seg__nota">{'{nombre}'} se completa con el nombre de cada cliente · pegá varios párrafos y se separan solos</small>
            </div>
          </div>

          <div className="seg__bloque">
            <span className="seg__rotulo">Así se ve</span>
            <div className="seg__vista">
              <Avatar persona={{ tipo: 'equipo', nombre: yo?.nombre, foto_url: yo?.foto_url }} size={34} />
              <div>
                <span><b style={{ color: colorPersona(yo?.nombre || '') }}>{yo?.nombre}</b> <em>ATV</em></span>
                {vista.length ? (
                  vista.map((g, i) => (
                    <div key={i} className="seg__vista-globito">
                      {g.texto ? <p>{g.texto}</p> : null}
                      {g.imagenes.length ? <div className="seg__vista-imgs">{g.imagenes.map((m) => <img key={m.id} src={m.url} alt="" />)}</div> : null}
                    </div>
                  ))
                ) : (
                  <p className="seg__vacio">Todavía no hay mensaje</p>
                )}
              </div>
            </div>
          </div>

          {error ? <p className="msj-error">{error}</p> : null}
          {aviso ? <p className="seg__ok">{aviso}</p> : null}

          <div className="seg__pie">
            <span id="seg-falta">{falta || `${alcance} ${donde === 'canal' ? (alcance === 1 ? 'canal' : 'canales') : alcance === 1 ? 'cliente' : 'clientes'}${vista.length > 1 ? ` · ${vista.length} mensajes cada uno` : ''}`}</span>
            <div className="seg__fila">
              <select value={cuando} onChange={(e) => setCuando(e.target.value)} aria-label="Cuándo sale">
                {CUANDO.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              {cuando === 'hora' ? <input type="datetime-local" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Día y hora" /> : null}
              <button
                type="button"
                className={`seg__enviar${falta ? ' is-falta' : ''}`}
                disabled={enviando}
                title={falta || undefined}
                aria-describedby={falta ? 'seg-falta' : undefined}
                onClick={() => (falta ? setError(falta) : enviar())}
              >
                {enviando ? 'Enviando…' : cuando === 'hora' ? `Programar como ${yo?.nombre || ''}` : `Enviar como ${yo?.nombre || ''}`}
              </button>
            </div>
          </div>

          {/* Solo lo que todavía no salió, para poder cancelarlo (el historial se sacó: Franco, 26-11). */}
          {envios.some((e) => e.estado === 'pendiente') ? (
            <div className="seg__bloque">
              <span className="seg__rotulo">Programados</span>
              <ul className="seg__envios">
                {envios.filter((e) => e.estado === 'pendiente').map((e) => (
                  <li key={e.id}>
                    <span className="seg__envio-txt">
                      <b>{formato.format(new Date(e.cuando))} · como {e.cuenta}</b>
                      <small>{e.texto}</small>
                    </span>
                    <button type="button" onClick={() => cancelar(e.id)}>Cancelar</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
