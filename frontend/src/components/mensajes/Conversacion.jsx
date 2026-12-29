import { createPortal } from 'react-dom'
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import EquipoApilado from './EquipoApilado'
import { ordenarEquipo } from '../../utils/equipo'
import { borrarMensaje, buscarEnCanal, editarMensaje, reaccionar, enviarMensaje, fetchEnviarComo, fetchEquipoChat, fetchMensajes, fetchParticipantes, marcarLeido, marcarSugerenciaEnviada, marcarSugerenciaUsada, pedirSugerencia, subirAdjunto, supportMensaje, tildarMensaje, votarEncuesta } from '../../api/mensajes'
import { fetchVoz } from '../../api/cuenta'
import { useAuth } from '../../context/AuthContext'
import { useMensajeria } from '../../context/MensajeriaContext'
import { pedirCartelPausa } from '../Pausa'
import { ACEPTA_ADJUNTOS, ES_EVERYONE, claveAutor, claveGrupo, colorPersona, colorReaccion, etiquetaDia, hora, mismoDia, nombreRol, normal, peso, primerNombre } from '../../utils/mensajes'
import Adjuntos from './Adjuntos'
import Alerta from './Alerta'
import Avatar from './Avatar'
import { esCanalWins, nombreVisible } from '../../utils/canales'
import IconoCanal from './IconoCanal'
import Enlaces from './Enlaces'
import { CrearEncuesta, EncuestaMensaje } from './Encuesta'
import GrabarAudio, { puedeGrabar } from './GrabarAudio'
import SelectorEmojis from './SelectorEmojis'
import TextoMensaje from './TextoMensaje'
import VistoPor from './VistoPor'
import { SelectorPiloto, TarjetaBorrador, usePiloto } from './Piloto'
import { buscarAtajos, conEmojis } from '../../utils/emojis'
import { textoAlGuardar, textoParaEditar } from '../../utils/updates'
import { contarAccion } from '../../api/cierre'
import { FLEX_CAMBIO, corregirWin } from '../../api/flex'
import { ConContador, EtiquetaFlex, resumenWin } from './InsigniaFlex'
import { useNavigate } from 'react-router-dom'

const AGRUPAR_MS = 5 * 60 * 1000
const FLEX_DESDE = '2026-12-01T03:00:00' // el Monday Flex cuenta desde el 1 de diciembre (00:00 de Argentina)
// Sugerencias con la caja vacía ya pedidas, por chat: volver a un chat no paga otra.
const cacheVacio = new Map() // canalId → { mensaje, fantasma }
const SEGUIMIENTO_DESPUES_MS = 60 * 60 * 1000 // si escribiste vos último, la sugerencia de seguimiento aparece pasada una hora
let temporal = 0

// "#" y lo que se va escribiendo: los canales de clientes por su slug o su nombre, como en Discord. Al
// mandarlo, "#slug" se muestra como link al canal (ver TextoMensaje).
function canalesPara(antes, canales) {
  const hallado = antes.match(/(^|\s)#([^\s#]*)$/)
  if (!hallado || !canales?.size) return null
  const q = normal(hallado[2])
  const lista = [...canales.entries()]
    .map(([slug, c]) => ({ id: `canal-${c.id}`, slug, etiqueta: c.etiqueta || slug, nombre: c.nombre, esCanal: true }))
    .filter((c) => !q || c.slug.includes(q) || normal(c.nombre).split(/\s+/).some((p) => p.startsWith(q)))
    .sort((x, y) => Number(!x.slug.startsWith(q)) - Number(!y.slug.startsWith(q)) || normal(x.nombre).localeCompare(normal(y.nombre)))
    .slice(0, 8)
  return lista.length ? { lista, indice: 0, desde: antes.length - hallado[2].length - 1 } : null
}

// Un pedazo del mensaje alrededor de lo buscado, con lo encontrado marcado.
function Recorte({ texto, q }) {
  const t = (texto || '').replace(/\s+/g, ' ')
  const i = normal(t).indexOf(normal(q))
  if (i < 0) return <>{t.slice(0, 140)}</>
  const desde = Math.max(0, i - 50)
  return (
    <>
      {desde ? '…' : ''}{t.slice(desde, i)}<mark>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length, i + q.length + 90)}
    </>
  )
}

// Buscador de mensajes de todo el canal (arriba a la derecha, como en Discord). Tocar un resultado lleva al mensaje.
function BuscadorCanal({ canalId, angosto, onIr }) {
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [visible, setVisible] = useState(!angosto)
  const [datos, setDatos] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const marco = useRef(null)
  const caja = useRef(null)

  useEffect(() => {
    const texto = q.trim()
    setDatos(null)
    if (texto.length < 2) {
      setBuscando(false)
      return undefined
    }
    let vivo = true
    setBuscando(true)
    const t = setTimeout(() => {
      buscarEnCanal(canalId, texto)
        .then((r) => vivo && setDatos(r))
        .catch(() => vivo && setDatos({ resultados: [], total: 0 }))
        .finally(() => vivo && setBuscando(false))
    }, 300)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [q, canalId])

  useEffect(() => {
    if (!abierto) return undefined
    const afuera = (e) => !marco.current?.contains(e.target) && setAbierto(false)
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto])

  if (!visible) {
    return (
      <button
        type="button"
        className="msj-cbuscar__lupa"
        aria-label="Buscar en el canal"
        onClick={() => {
          setVisible(true)
          requestAnimationFrame(() => caja.current?.focus())
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      </button>
    )
  }
  const texto = q.trim()
  return (
    <div className={`msj-cbuscar${angosto ? ' is-angosto' : ''}`} ref={marco}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      <input
        ref={caja}
        type="search"
        value={q}
        placeholder="Buscar en el canal"
        aria-label="Buscar mensajes en este canal"
        onChange={(e) => {
          setQ(e.target.value)
          setAbierto(true)
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          setQ('')
          setAbierto(false)
          if (angosto) setVisible(false)
          e.target.blur()
        }}
      />
      {abierto && texto.length >= 2 ? (
        <div className="msj-cbuscar__panel">
          {buscando || !datos ? <p className="msj-cbuscar__nota">Buscando…</p> : null}
          {datos && !buscando ? (
            <p className="msj-cbuscar__nota">
              {datos.total ? `${datos.total.toLocaleString('es-AR')} ${datos.total === 1 ? 'mensaje' : 'mensajes'}${datos.total > datos.resultados.length ? ` · los ${datos.resultados.length} más nuevos` : ''}` : 'No hay mensajes con eso.'}
            </p>
          ) : null}
          {datos && !buscando ? (
            <ul>
              {datos.resultados.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAbierto(false)
                      onIr(m.id)
                    }}
                  >
                    <span className="msj-cbuscar__quien"><b style={{ color: colorPersona(m.autor?.nombre) }}>{m.autor?.nombre}</b> <small>{etiquetaDia(m.creado_en)} · {hora(m.creado_en)}</small></span>
                    <span className="msj-cbuscar__texto"><Recorte texto={m.texto} q={texto} /></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function SugerenciasMencion({ sugerencias, onElegir }) {
  return (
    <ul className="msj-sugerencias" role="listbox" aria-label="Etiquetar a alguien">
      {sugerencias.lista.map((m, i) => (
        <li key={m.id} role="option" aria-selected={i === sugerencias.indice}>
          <button
            type="button"
            className={i === sugerencias.indice ? 'is-on' : ''}
            onMouseDown={(e) => {
              e.preventDefault()
              onElegir(m)
            }}
          >
            {m.id === 0 ? <span className="msj-everyone" aria-hidden="true">@</span> : <Avatar persona={{ ...m, tipo: m.esCliente ? 'cliente' : 'equipo' }} size={24} />}
            <b>{m.nombre}</b>
            <span>{m.esCliente ? m.detalle : m.area || (m.rol === 'admin' ? 'Admin' : 'Coach')}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function SugerenciasCanal({ sugerencias, onElegir }) {
  return (
    <ul className="msj-sugerencias" role="listbox" aria-label="Nombrar un canal">
      {sugerencias.lista.map((c, i) => (
        <li key={c.id} role="option" aria-selected={i === sugerencias.indice}>
          <button
            type="button"
            className={i === sugerencias.indice ? 'is-on' : ''}
            onMouseDown={(e) => {
              e.preventDefault()
              onElegir(c)
            }}
          >
            <span className="msj-canal-sug" aria-hidden="true"><IconoCanal nombre={c.nombre} className="msj-canal-sug__icono" /></span>
            <b>{nombreVisible(c.nombre)}</b>
            <span className="msj-sug-slug">{c.etiqueta}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// Borradores: lo que dejaste escrito en cada chat, por persona, para que no se pierda al ir a otro canal y
// volver. Quedan en este navegador; se borran al enviar o a los 14 días.
const BORRADOR_DIAS = 14
const leerBorrador = (clave) => {
  try {
    const b = JSON.parse(localStorage.getItem(clave) || 'null')
    return b && Date.now() - b.t < BORRADOR_DIAS * 864e5 ? b.v : ''
  } catch {
    return ''
  }
}
const guardarBorrador = (clave, valor) => {
  try {
    if (valor.trim()) localStorage.setItem(clave, JSON.stringify({ v: valor, t: Date.now() }))
    else localStorage.removeItem(clave)
  } catch {
    /* modo privado o almacenamiento lleno: sin borrador */
  }
}

// Las reacciones de un toque, como las frecuentes de Discord.
const EMOJIS = ['👍', '❤️', '🔥', '🙌', '👏', '😂', '🎉', '💪', '👀', '🙏', '✅', '🚀']
// Los íconos con que Mauri arma los updates: a mano en la edición, sin buscarlos en el selector.
const EMOJIS_UPDATES = ['⚠️', '⏳', '📓', '✅', '--']
// Quién reaccionó: en el globo hasta MAX_TIP nombres; la lista entera, con clic derecho o manteniendo apretado.
const MAX_TIP = 12
function textoQuienes(nombres) {
  if (nombres.length <= 1) return nombres[0] || ''
  const vistos = nombres.slice(0, MAX_TIP)
  const resto = nombres.length - vistos.length
  if (resto > 0) return `${vistos.join(', ')} y ${resto} más`
  return `${vistos.slice(0, -1).join(', ')} y ${vistos[vistos.length - 1]}`
}

function tipoDeQuien(quien) {
  return String(quien).startsWith('equipo:') ? 'admin' : 'cliente'
}

function QuienReacciono({ mensaje, emoji, alCambiar, alCerrar }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && alCerrar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [alCerrar])
  const grupos = mensaje?.reacciones || []
  const activo = grupos.find((g) => g.emoji === emoji) || grupos[0]
  if (!activo) return null
  const nombres = activo.completos?.length ? activo.completos : activo.nombres
  return createPortal(
    <div className="msj-modal__fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="msj-modal msj-quienes" role="dialog" aria-modal="true" aria-labelledby="msj-quienes-titulo">
        <h2 id="msj-quienes-titulo">Reacciones</h2>
        <div className="msj-quienes__emojis" role="tablist">
          {grupos.map((g) => (
            <button key={g.emoji} type="button" role="tab" aria-selected={g.emoji === activo.emoji} className={g.emoji === activo.emoji ? 'is-activo' : ''} onClick={() => alCambiar(g.emoji)}>
              <span>{g.emoji}</span><b>{g.quienes.length}</b>
            </button>
          ))}
        </div>
        <ul className="msj-quienes__lista">
          {nombres.map((n, i) => (
            <li key={`${activo.quienes[i]}-${i}`}>
              <Avatar persona={{ tipo: tipoDeQuien(activo.quienes[i]), nombre: n }} size={28} />
              <span>{n}</span>
              {tipoDeQuien(activo.quienes[i]) === 'admin' ? <em>ATV</em> : null}
            </li>
          ))}
        </ul>
        <div className="msj-quienes__pie">
          <button type="button" className="msj-quienes__cerrar" onClick={alCerrar}>Cerrar</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

const PRESION_MS = 450 // en el celular, mantener apretado un mensaje abre sus opciones; las reacciones van por su botón
// Celu/tablet: ahí mantener apretado es nuestro menú, no la selección de texto del sistema.
const TACTIL = typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches

// Etiqueta a todos los que ven el canal (solo lo puede usar el equipo).
const EVERYONE = { id: 0, nombre: 'everyone', area: 'Etiqueta a todos en este canal' }

function quitarMensaje(lista, id) {
  return lista
    .filter((x) => x.id !== id)
    .map((x) => (x.respuesta_a?.id === id ? { ...x, respuesta_a: { ...x.respuesta_a, texto: null } } : x))
}

function agregarSinDuplicar(lista, nuevos) {
  const ids = new Set(lista.map((m) => m.id))
  const sumar = nuevos.filter((m) => !ids.has(m.id))
  // Por hora, como el servidor: el historial de Discord tiene ids negativos y puede ser más nuevo.
  const orden = (a, b) => (a.creado_en === b.creado_en ? a.id - b.id : a.creado_en < b.creado_en ? -1 : 1)
  return sumar.length ? [...lista, ...sumar].sort(orden) : lista
}

// Área VA: a nombre de qué cuenta del equipo escribe (la lista se pide una vez; la elección queda guardada).
let cuentasComoCache = null
const COMO_GUARDADO = 'atv_enviar_como'
function leerComo() {
  try {
    return Number(localStorage.getItem(COMO_GUARDADO)) || null
  } catch {
    return null
  }
}


// "Leído hasta el último mensaje", para un canal que se abre sin mensajes a la vista: el servidor lo recorta
// al id más alto que existe en el canal. Entra en un entero de 32 bits (la columna de la lectura).
const LEIDO_HASTA_EL_FINAL = 2147483647

export default function Conversacion({ canalId, item, onVolver, oculta = false, perfilDe, canales, onAbrirCanal, alPensar, alAbrirPerfil, extraBarra = null }) {
  const { user, isEquipo, isAdmin } = useAuth()
  const { suscribir, avisarEscribiendo, conectado, avisarLeido, canalAbierto } = useMensajeria()
  const [datos, setDatos] = useState(null)
  // En el celular la ayuda del @ no entra en una línea: queda solo el nombre del canal.
  const [angosto] = useState(() => window.matchMedia('(max-width: 600px)').matches)
  const [mensajes, setMensajes] = useState([])
  const [pendientes, setPendientes] = useState([])
  const [error, setError] = useState('')
  const claveBorrador = `atv-borrador:${isEquipo ? 'e' : 'c'}${user?.usuario_id}:${user?.miembro_id || ''}:${canalId}`
  const [texto, setTexto] = useState(() => leerBorrador(claveBorrador))
  useEffect(() => guardarBorrador(claveBorrador, texto), [claveBorrador, texto])
  const [respondiendo, setRespondiendo] = useState(null)
  const [editando, setEditando] = useState(null)
  const [escriben, setEscriben] = useState({})
  const [cargandoAntes, setCargandoAntes] = useState(false)
  // Lejos del último mensaje: aparece el botón para volver abajo (con los nuevos que llegaron mientras tanto).
  const [lejos, setLejos] = useState(false)
  const [nuevosAbajo, setNuevosAbajo] = useState(0)
  const lejosRef = useRef(false)
  const [aBorrar, setABorrar] = useState(null)
  const [vistoPor, setVistoPor] = useState(null) // id del mensaje del que alguien del equipo mira quién lo leyó
  const [equipo, setEquipo] = useState([])
  // Unread when the channel opened: the "New" divider goes before the first of them and stays put.
  // Opened from a link before the channel list loaded: the count is taken from the first item that arrives.
  const sinLeerAlAbrir = useRef(item ? item.no_leidos || 0 : null)
  if (sinLeerAlAbrir.current == null && item) sinLeerAlAbrir.current = item.no_leidos || 0
  const nuevosListos = useRef(false)
  const [primerNuevo, setPrimerNuevo] = useState(null)
  const saltoANuevos = useRef(false)
  const idInicial = useRef(null) // last id of the first load: anything above it arrived live
  const [sugerencias, setSugerencias] = useState(null) // { lista, indice, desde }
  const [atajos, setAtajos] = useState(null) // ":fu" → { lista, indice, desde }, como en Discord
  const [verEmojis, setVerEmojis] = useState(false)
  const [armandoEncuesta, setArmandoEncuesta] = useState(false)
  const mencionados = useRef(new Map()) // "@Nombre" escrito → id del miembro
  const [archivos, setArchivos] = useState([]) // { clave, nombre, tamano, progreso, adjunto, error, vista }
  // "Enviar como" (solo área VA): para que Mauri no tenga que cambiar de cuenta para escribir como otro.
  const [cuentasComo, setCuentasComo] = useState(() => cuentasComoCache || [])
  const [como, setComo] = useState(leerComo)
  useEffect(() => {
    if (!isEquipo || cuentasComoCache) return
    fetchEnviarComo()
      .then((l) => {
        cuentasComoCache = l || []
        setCuentasComo(cuentasComoCache)
      })
      .catch(() => null)
  }, [isEquipo])
  const elegirComo = (id) => {
    setComo(id)
    try {
      localStorage.setItem(COMO_GUARDADO, String(id))
    } catch {
      // sin almacenamiento: vale para esta pantalla
    }
  }
  // Solo en chats de clientes y canales: un mensaje directo es entre dos personas y sale siempre como uno.
  const sePuedeComo = ['cliente', 'grupo', 'anuncios'].includes(item?.tipo) && cuentasComo.length > 1
  const cuentaComo = sePuedeComo ? cuentasComo.find((c) => c.id === como && c.id !== user?.usuario_id) || null : null
  const comoId = cuentaComo?.id ?? null
  const autorMio = cuentaComo
    ? { tipo: 'equipo', id: cuentaComo.id, nombre: cuentaComo.nombre, foto_url: cuentaComo.foto_url }
    : { tipo: isEquipo ? 'equipo' : 'cliente', id: user?.usuario_id, nombre: user?.nombre, foto_url: user?.foto_url }
  const [arrastrando, setArrastrando] = useState(false)
  const selector = useRef(null)
  const lista = useRef(null)
  const caja = useRef(null)
  const pegadoAbajo = useRef(true)
  const ultimoVisto = useRef(null)   // el último mensaje que ya estaba en la lista
  const altoPrevio = useRef(null)    // alto de la lista en el dibujo anterior
  const centinela = useRef(null)      // la marca de arriba de todo: al verse, se traen los anteriores
  const cargandoRef = useRef(false)   // el mismo candado que cargandoAntes, pero sin esperar al render
  const traerAnteriores = useRef(null)
  const leidoEnviado = useRef(0)
  const ultimoAvisoEscribiendo = useRef(0)
  // El equipo del cliente comparte la cuenta del titular: cada uno es "yo" por su id de miembro.
  const yo = isEquipo ? `equipo:${user?.usuario_id}` : user?.miembro ? `miembro:${user.miembro.id}` : `cliente:${user?.usuario_id}`
  // Quién reacciona: cada persona del equipo del cliente por su lado (comparten cuenta, no reacción).
  const yoReaccion = isEquipo ? yo : user?.miembro ? `miembro:${user.miembro.id}` : yo
  const [eligiendo, setEligiendo] = useState(null) // id del mensaje con el selector de emojis abierto
  const [verReacciones, setVerReacciones] = useState(null) // { id, emoji }: la lista de quién reaccionó
  const presionReac = useRef({ t: null, abrio: false })
  const [opciones, setOpciones] = useState(null) // celu: mensaje que se mantuvo apretado (hoja de opciones)
  const [perfil, setPerfil] = useState(null) // { autor, caja }: la tarjeta de quien escribió, como en Discord
  const verPerfil = (e, autor) => {
    e.stopPropagation()
    setPerfil({ autor, caja: e.currentTarget.getBoundingClientRect() })
  }
  const presion = useRef(null)
  const presionHecha = useRef(false)
  useEffect(() => {
    if (eligiendo == null) return undefined
    const cerrar = (e) => {
      if (!e.target.closest?.('.msj-reac-elegir, .msj-reac-abrir, .msj-m__acciones')) setEligiendo(null)
    }
    document.addEventListener('pointerdown', cerrar)
    return () => document.removeEventListener('pointerdown', cerrar)
  }, [eligiendo])
  const mensajesRef = useRef(mensajes)
  mensajesRef.current = mensajes
  // "?c=…&m=…" (desde el Monday Flex): al terminar de cargar el canal, va hasta ese mensaje.
  const fueAlPedido = useRef(false)
  useEffect(() => {
    if (fueAlPedido.current || !datos || !mensajes.length) return
    const pedido = Number(new URLSearchParams(window.location.search).get('m')) || null
    fueAlPedido.current = true
    if (pedido) setTimeout(() => irAlMensaje(pedido), 60)
  }, [datos, mensajes.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Carga inicial del canal.
  useEffect(() => {
    let vivo = true
    setDatos(null)
    setMensajes([])
    setPendientes([])
    setRespondiendo(null)
    setEditando(null)
    setArchivos([])
    setError('')
    leidoEnviado.current = 0
    pegadoAbajo.current = true
    ultimoVisto.current = null
    altoPrevio.current = null
    lejosRef.current = false
    setLejos(false)
    setNuevosAbajo(0)
    setPrimerNuevo(null)
    saltoANuevos.current = false
    nuevosListos.current = false
    idInicial.current = null
    fetchMensajes(canalId)
      .then((r) => {
        if (!vivo) return
        idInicial.current = r.mensajes[r.mensajes.length - 1]?.id ?? 0
        setDatos(r)
        setMensajes(r.mensajes)
      })
      .catch((err) => vivo && setError(err.message || 'No se pudo abrir el canal.'))
    return () => {
      vivo = false
    }
  }, [canalId])

  // The "New" divider, once both the first page of messages and the unread count are known.
  useEffect(() => {
    if (nuevosListos.current || !datos || sinLeerAlAbrir.current == null) return
    nuevosListos.current = true
    const recibidos = datos.mensajes.filter((m) => claveAutor(m.autor) !== yo)
    const n = sinLeerAlAbrir.current
    if (n > 0 && recibidos.length) setPrimerNuevo(recibidos[Math.max(0, recibidos.length - n)].id)
  }, [datos, item, yo])

  useEffect(() => {
    fetchEquipoChat()
      .then(setEquipo)
      .catch(() => null)
  }, [])

  // Los del lado del cliente en este chat (el titular y su equipo): también se pueden @etiquetar.
  const [participantes, setParticipantes] = useState([])
  useEffect(() => {
    let vivo = true
    setParticipantes([])
    fetchParticipantes(canalId)
      .then((p) => vivo && setParticipantes(p))
      .catch(() => null)
    return () => {
      vivo = false
    }
  }, [canalId])

  // Eventos en vivo.
  useEffect(
    () =>
      suscribir((ev) => {
        if (ev.tipo === 'mensaje' && ev.mensaje.canal_id === canalId) {
          setMensajes((m) => agregarSinDuplicar(m, [ev.mensaje]))
          setEscriben((e) => {
            const copia = { ...e }
            delete copia[ev.mensaje.autor.nombre]
            return copia
          })
        } else if (ev.tipo === 'editado' && ev.mensaje.canal_id === canalId) {
          setMensajes((m) => m.map((x) => (x.id === ev.mensaje.id ? ev.mensaje : x)))
        } else if (ev.tipo === 'tildes' && ev.canal_id === canalId) {
          setMensajes((m) => m.map((x) => (x.id === ev.mensaje_id ? { ...x, tildes: ev.tildes } : x)))
        } else if (ev.tipo === 'supports' && ev.canal_id === canalId) {
          setMensajes((m) => m.map((x) => (x.id === ev.mensaje_id ? { ...x, supports: ev.supports } : x)))
        } else if (ev.tipo === 'encuesta' && ev.canal_id === canalId) {
          setMensajes((m) => m.map((x) => (x.id === ev.mensaje_id ? { ...x, encuesta: ev.encuesta } : x)))
        } else if (ev.tipo === 'win') {
          // Monday Flex: la win del mensaje (contada o no) y el rango nuevo del cliente en todos sus mensajes.
          setMensajes((m) =>
            m.map((x) => {
              const mismo = x.id === ev.mensaje_id && ev.canal_id === canalId
              const delCliente = x.autor?.tipo === 'cliente' && x.autor.id === ev.cliente_id
              if (!mismo && !delCliente) return x
              return { ...x, ...(mismo ? { win: ev.win } : null), ...(delCliente ? { autor: { ...x.autor, flex: ev.flex } } : null) }
            }),
          )
          window.dispatchEvent(new CustomEvent(FLEX_CAMBIO, { detail: ev }))
        } else if (ev.tipo === 'reacciones' && ev.canal_id === canalId) {
          setMensajes((m) => m.map((x) => (x.id === ev.mensaje_id ? { ...x, reacciones: ev.reacciones } : x)))
        } else if (ev.tipo === 'borrado' && ev.mensaje.canal_id === canalId) {
          // Como en Discord: desaparece para todos y las respuestas que lo citaban lo indican.
          setMensajes((m) => quitarMensaje(m, ev.mensaje.id))
        } else if (ev.tipo === 'leido' && ev.canal_id === canalId) {
          setDatos((d) =>
            d ? { ...d, lecturas: { ...d.lecturas, [ev.lector]: Math.max(d.lecturas[ev.lector] || 0, ev.ultimo_id) } } : d,
          )
        } else if (ev.tipo === 'escribiendo' && ev.canal_id === canalId) {
          setEscriben((e) => {
            const copia = { ...e }
            if (ev.activo === false) delete copia[ev.nombre]
            else copia[ev.nombre] = Date.now()
            return copia
          })
        } else if (ev.tipo === 'reconectado') {
          // Al volver la conexión se trae lo que llegó mientras estaba cortada.
          const actuales = mensajesRef.current
          const ultimo = actuales[actuales.length - 1]?.id
          if (ultimo) {
            fetchMensajes(canalId, { despuesDe: ultimo })
              .then((r) => setMensajes((m) => agregarSinDuplicar(m, r.mensajes)))
              .catch(() => null)
          }
        }
      }),
    [suscribir, canalId],
  )

  // Sin conexión en vivo (proxy sin WebSocket, red cortada) se consulta lo nuevo cada 10 segundos.
  useEffect(() => {
    if (conectado) return undefined
    const t = setInterval(() => {
      const actuales = mensajesRef.current
      // Con el canal vacío se pide desde 0, así entra el primer mensaje.
      const ultimo = actuales[actuales.length - 1]?.id ?? 0
      fetchMensajes(canalId, { despuesDe: ultimo })
        .then((r) => setMensajes((m) => agregarSinDuplicar(m, r.mensajes)))
        .catch(() => null)
    }, 10000)
    return () => clearInterval(t)
  }, [conectado, canalId])

  // "Está escribiendo" se apaga solo a los 5 segundos.
  useEffect(() => {
    if (!Object.keys(escriben).length) return undefined
    const t = setInterval(() => {
      setEscriben((e) => {
        const vigentes = Object.fromEntries(Object.entries(e).filter(([, cuando]) => Date.now() - cuando < 5000))
        return Object.keys(vigentes).length === Object.keys(e).length ? e : vigentes
      })
    }, 1000)
    return () => clearInterval(t)
  }, [escriben])

  // La lista está anclada abajo (column-reverse): scrollTop 0 es abajo de todo y subir es negativo.
  // Así los anteriores se suman arriba sin tocar el scroll; antes se corregía a mano y en el iPhone
  // eso cortaba la inercia del dedo y la lista pegaba un salto.
  useLayoutEffect(() => {
    const el = lista.current
    if (!el) return
    const ultimo = mensajes[mensajes.length - 1]?.id ?? null
    const llegoAbajo = ultimo !== ultimoVisto.current && altoPrevio.current !== null
    if (pegadoAbajo.current) {
      el.scrollTop = 0
    } else if (llegoAbajo) {
      // Entró un mensaje nuevo mientras leías más arriba: lo que estabas leyendo no se mueve.
      el.scrollTop -= el.scrollHeight - altoPrevio.current
      if (lejosRef.current) setNuevosAbajo((n) => n + 1)
    }
    ultimoVisto.current = ultimo
    altoPrevio.current = el.scrollHeight
  }, [mensajes, pendientes, datos])

  // Opening a channel with more unread than fits: start at the "New" divider, not at the bottom.
  useLayoutEffect(() => {
    const el = lista.current
    if (!el || !primerNuevo || saltoANuevos.current) return
    const marca = el.querySelector('.msj-nuevos')
    if (!marca) return
    saltoANuevos.current = true
    const arriba = marca.getBoundingClientRect().top - el.getBoundingClientRect().top
    if (arriba >= 0) return
    el.scrollTop += arriba - 12
    pegadoAbajo.current = -el.scrollTop < 80
  }, [primerNuevo, mensajes])

  // Lo que llega a este canal mientras está a la vista no suma al contador de no leídos.
  useEffect(() => {
    if (oculta) return undefined
    canalAbierto.current = canalId
    return () => {
      if (canalAbierto.current === canalId) canalAbierto.current = null
    }
  }, [canalId, oculta, canalAbierto])

  // Marca como leído lo último que ves, si la pestaña está a la vista. La primera vez (lo que ya
  // estaba sin leer al abrir) y al volver a la pestaña avisa para que bajen el contador y la fila;
  // lo que llega mirando el canal nunca se contó como no leído.
  const estuvoOculta = useRef(false)
  useEffect(() => {
    const anotar = () => {
      if (document.hidden) estuvoOculta.current = true
    }
    document.addEventListener('visibilitychange', anotar)
    return () => document.removeEventListener('visibilitychange', anotar)
  }, [])
  const marcar = useCallback(() => {
    if (oculta || document.hidden) return
    const ultimo = mensajes[mensajes.length - 1]
    // Canal abierto sin mensajes a la vista pero marcado "sin leer" (lo nuevo se borró, o un canal recién
    // creado): igual se marca leído hasta el final, y el punto rojo se va. El servidor lo recorta al último
    // mensaje que existe (min(ultimo_id, tope)). Antes, sin un último mensaje no se marcaba nunca.
    if (!ultimo) {
      if (!datos || leidoEnviado.current !== 0) return
      leidoEnviado.current = -1
      marcarLeido(canalId, LEIDO_HASTA_EL_FINAL)
        .then(() => avisarLeido(canalId))
        .catch(() => {
          leidoEnviado.current = 0
        })
      return
    }
    if (ultimo.id <= leidoEnviado.current) return
    const avisar = leidoEnviado.current === 0 || estuvoOculta.current
    estuvoOculta.current = false
    leidoEnviado.current = ultimo.id
    marcarLeido(canalId, ultimo.id)
      .then(() => avisar && avisarLeido(canalId))
      .catch(() => {
        leidoEnviado.current = 0
      })
  }, [mensajes, datos, canalId, oculta, avisarLeido])

  useEffect(() => {
    marcar()
    document.addEventListener('visibilitychange', marcar)
    return () => document.removeEventListener('visibilitychange', marcar)
  }, [marcar])

  // ---------- Tab: la IA completa en tu voz (solo el equipo, en chats con clientes) ----------
  const [fantasma, setFantasma] = useState(null) // { id, base, texto, cargando }
  const pedidoIA = useRef(null)
  const esperaIA = useRef(null)
  const vacioPedido = useRef(null) // último mensaje para el que ya se pidió una sugerencia con la caja vacía
  const descartadoIA = useRef(null) // id del último mensaje cuando apretaste Esc
  // La última sugerencia aceptada con Tab: al mandar, lo que salió se compara con lo que propuso la IA.
  const aceptadaIA = useRef(null)
  const campo = useRef(null)
  const iaActiva = Boolean(isEquipo && datos?.canal?.tipo === 'cliente')
  const piloto = usePiloto(canalId, iaActiva, suscribir)
  // En #updates cada bloque "@Persona …" lleva una barra a la izquierda (lo pidió Mauri; en los chats no).
  const esUpdates = datos?.canal?.tipo === 'grupo' && /updates/i.test(datos?.canal?.nombre || '')

  // Con la voz de quién sugiere (se elige en Mi cuenta): si es de otro, la etiqueta lo dice.
  const [vozAjena, setVozAjena] = useState(null)
  useEffect(() => {
    if (!iaActiva) return undefined
    let vivo = true
    fetchVoz()
      .then((d) => {
        const o = d.opciones.find((x) => x.id === d.elegida)
        if (vivo) setVozAjena(d.elegida !== d.propia && o ? o.nombre.split(' ')[0] : null)
      })
      .catch(() => null)
    return () => {
      vivo = false
    }
  }, [iaActiva])

  const cancelarIA = useCallback(() => {
    clearTimeout(esperaIA.current)
    pedidoIA.current?.abort()
    pedidoIA.current = null
  }, [])

  const pedirIA = useCallback(
    (base) => {
      cancelarIA()
      const ctrl = new AbortController()
      pedidoIA.current = ctrl
      setFantasma({ id: null, base, texto: '', cargando: true })
      const mismo = (f) => f && f.base === base && pedidoIA.current === ctrl
      pedirSugerencia(canalId, base, {
        signal: ctrl.signal,
        alPorque: (porque) => setFantasma((f) => (mismo(f) ? { ...f, porque } : f)),
        alPedazo: (t) => setFantasma((f) => (mismo(f) ? { ...f, texto: t } : f)),
      })
        .then(({ id, texto: t, porque }) => {
          const lista = { id, base, texto: t, cargando: false, porque }
          if (!base && t) cacheVacio.set(canalId, { mensaje: vacioPedido.current, fantasma: lista })
          setFantasma((f) => (mismo(f) ? lista : f))
        })
        .catch(() => setFantasma((f) => (mismo(f) ? null : f)))
    },
    [canalId, cancelarIA],
  )

  // Cambio de canal o se cierra: nada de sugerencias colgadas.
  useEffect(() => {
    setAtajos(null)
    setVerEmojis(false)
    setFantasma(null)
    vacioPedido.current = null
    descartadoIA.current = null
    aceptadaIA.current = null
    return cancelarIA
  }, [canalId, cancelarIA])

  // Con la caja vacía siempre hay una sugerencia: la respuesta si el cliente escribió último, o un
  // seguimiento si el último mensaje es del equipo y pasó un rato sin respuesta. Si borrás lo que
  // escribías, vuelve la misma (sin pedir otra). Esc la descarta hasta que llegue un mensaje nuevo.
  const ultimoMensaje = mensajes[mensajes.length - 1]
  useEffect(() => {
    if (!iaActiva || oculta || texto || fantasma || !ultimoMensaje || !(ultimoMensaje.id > 0 || ultimoMensaje.id < 0)) return
    if (descartadoIA.current === ultimoMensaje.id) return
    if (cacheVacio.get(canalId)?.mensaje === ultimoMensaje.id) {
      setFantasma(cacheVacio.get(canalId).fantasma)
      return
    }
    if (vacioPedido.current === ultimoMensaje.id) return
    const delCliente = ultimoMensaje.autor?.tipo === 'cliente'
    const hace = Date.now() - new Date(ultimoMensaje.creado_en).getTime()
    if (!delCliente && !(hace >= SEGUIMIENTO_DESPUES_MS)) return
    vacioPedido.current = ultimoMensaje.id
    pedirIA('')
  }, [iaActiva, oculta, texto, fantasma, ultimoMensaje, pedirIA, canalId])

  // Lo que falta de la sugerencia: si seguís escribiendo lo mismo que proponía, se va achicando.
  // El panel de la derecha muestra qué pensó el Tab y deja corregirlo; "otra" pide una sugerencia nueva
  // (ya con la regla nueva) para lo que esté escrito ahora.
  const textoActual = useRef('')
  textoActual.current = texto
  useEffect(() => {
    if (!alPensar) return
    if (!fantasma?.porque) {
      alPensar(null)
      return
    }
    alPensar({
      ...fantasma.porque,
      sugerencia: fantasma.base + fantasma.texto,
      cargando: fantasma.cargando,
      otra: () => {
        cacheVacio.delete(canalId)
        pedirIA(textoActual.current)
      },
    })
  }, [fantasma, alPensar, canalId, pedirIA])
  useEffect(() => () => alPensar?.(null), [alPensar])

  const completoIA = fantasma ? fantasma.base + fantasma.texto : ''
  const restoIA = fantasma && fantasma.texto && texto.startsWith(fantasma.base) && completoIA.startsWith(texto) ? completoIA.slice(texto.length) : ''

  function programarIA(valor, caret) {
    clearTimeout(esperaIA.current)
    if (!iaActiva) return
    if (caret !== valor.length || valor.trim().length < 3 || /(^|\s)@[^\s]*$/.test(valor)) return
    esperaIA.current = setTimeout(() => pedirIA(valor), 650)
  }

  function aceptarIA() {
    const nuevo = texto + restoIA
    setTexto(nuevo)
    if (fantasma?.id) {
      marcarSugerenciaUsada(fantasma.id)
      aceptadaIA.current = fantasma.id
    }
    cancelarIA()
    setFantasma(null)
    requestAnimationFrame(() => {
      caja.current?.focus()
      caja.current?.setSelectionRange(nuevo.length, nuevo.length)
      if (campo.current) campo.current.scrollTop = campo.current.scrollHeight
    })
  }

  // Las imágenes cambian de alto al cargar: si estabas abajo de todo, se sigue abajo.
  function bajarSiEstabaAbajo() {
    if (pegadoAbajo.current && lista.current) lista.current.scrollTop = 0
  }

  function alScrollear() {
    const el = lista.current
    pegadoAbajo.current = -el.scrollTop < 80
    altoPrevio.current = el.scrollHeight
    // Solo cambia el estado al cruzar el umbral, no en cada cuadro del scroll.
    const ahora = -el.scrollTop > el.clientHeight * 1.2
    if (ahora !== lejosRef.current) {
      lejosRef.current = ahora
      setLejos(ahora)
    }
    if (pegadoAbajo.current) setNuevosAbajo((n) => (n ? 0 : n))
  }

  function irAlFinal() {
    const el = lista.current
    if (!el) return
    pegadoAbajo.current = true
    setNuevosAbajo(0)
    // Desde muy arriba, primero un salto cerca del final: si no, la animación se hace eterna.
    if (-el.scrollTop > el.clientHeight * 6) el.scrollTop = -el.clientHeight * 2
    el.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  async function cargarAnteriores() {
    // El candado va en un ref: el observador puede disparar dos veces antes de que React
    // vuelva a dibujar, y con el estado solo se pedía dos veces el mismo tramo.
    if (!mensajes.length || cargandoRef.current) return
    cargandoRef.current = true
    setCargandoAntes(true)
    let seguir = false
    try {
      const r = await fetchMensajes(canalId, { antesDe: mensajes[0].id })
      setMensajes((m) => [...r.mensajes, ...m])
      setDatos((d) => ({ ...d, hay_mas: r.hay_mas }))
      seguir = r.hay_mas
    } catch (err) {
      setError(err.message)
    } finally {
      cargandoRef.current = false
      setCargandoAntes(false)
    }
    // El observador avisa solo cuando la marca entra: si quedaste pegado arriba y sigue a la vista después de
    // cargar (Consu Rocio, 02-11-2026), no vuelve a avisar y no se podía subir más. Se mira a mano tras dibujar.
    if (seguir) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const marca = centinela.current
        const caja = lista.current
        if (marca && caja && marca.getBoundingClientRect().bottom > caja.getBoundingClientRect().top - 400) traerAnteriores.current?.()
      }))
    }
  }

  // Tocar la cita lleva al mensaje original: si es viejo y no está cargado, va trayendo los anteriores
  // hasta encontrarlo (con tope), lo centra y lo resalta un momento.
  const [resaltado, setResaltado] = useState(null)
  const hayMasRef = useRef(false)
  hayMasRef.current = Boolean(datos?.hay_mas)
  async function irAlMensaje(id) {
    const buscarlo = () => lista.current?.querySelector(`[data-mid="${id}"]`)
    let el = buscarlo()
    const estaba = Boolean(el)
    if (!el && hayMasRef.current && mensajes.length && !cargandoRef.current) {
      // Viejo: se trae de una todo lo que falta hasta él (en un canal grande, página por página no llegaba).
      cargandoRef.current = true
      try {
        const r = await fetchMensajes(canalId, { antesDe: mensajes[0].id, hasta: id })
        setMensajes((m) => [...r.mensajes, ...m])
        setDatos((d) => ({ ...d, hay_mas: r.hay_mas }))
      } catch (err) {
        setError(err.message)
      } finally {
        cargandoRef.current = false
      }
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      el = buscarlo()
    }
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: estaba ? 'smooth' : 'auto' })
    setResaltado(id)
    setTimeout(() => setResaltado((r) => (r === id ? null : r)), 2000)
  }

  // Siempre la última versión de la función, para que el observador no haya que rearmarlo
  // en cada mensaje nuevo (y no quede llamando a una versión vieja).
  useEffect(() => {
    traerAnteriores.current = cargarAnteriores
  })

  // Scroll infinito: cuando la marca de arriba se asoma, se traen los anteriores solos.
  // Con IntersectionObserver y no mirando el scroll en cada cuadro, que a 240 Hz se nota.
  // El margen de 400 px los pide un poco antes de llegar al tope: no se ve el salto.
  useEffect(() => {
    const marca = centinela.current
    if (!marca || !lista.current) return undefined
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) traerAnteriores.current?.()
      },
      { root: lista.current, rootMargin: '400px 0px 0px 0px' },
    )
    observador.observe(marca)
    return () => observador.disconnect()
    // datos arranca en null (hay un early return más abajo), pero los efectos corren igual:
    // sin el ?. esto tiraba al montar y dejaba la pantalla en blanco.
  }, [canalId, datos?.hay_mas])

  function agregarArchivos(lista) {
    const nuevos = Array.from(lista || []).slice(0, 10)
    if (!nuevos.length) return
    nuevos.forEach((archivo) => {
      const clave = `${Date.now()}-${Math.random()}`
      const vista = archivo.type.startsWith('image/') ? URL.createObjectURL(archivo) : null
      setArchivos((a) => [...a, { clave, nombre: archivo.name || 'captura.png', tamano: archivo.size, progreso: 0, vista }])
      subirAdjunto(canalId, archivo, (p) => setArchivos((a) => a.map((x) => (x.clave === clave ? { ...x, progreso: p } : x))), comoId)
        .then((adjunto) => setArchivos((a) => a.map((x) => (x.clave === clave ? { ...x, progreso: 100, adjunto } : x))))
        .catch((err) => setArchivos((a) => a.map((x) => (x.clave === clave ? { ...x, error: err.message } : x))))
    })
    caja.current?.focus()
  }

  function quitarArchivo(clave) {
    setArchivos((a) => {
      const x = a.find((y) => y.clave === clave)
      if (x?.vista) URL.revokeObjectURL(x.vista)
      return a.filter((y) => y.clave !== clave)
    })
  }

  function alPegar(e) {
    const imagenes = Array.from(e.clipboardData?.files || [])
    if (imagenes.length) {
      e.preventDefault()
      agregarArchivos(imagenes)
    }
  }

  const subiendo = archivos.some((a) => !a.adjunto && !a.error)
  const listos = archivos.filter((a) => a.adjunto)

  async function mandar(e) {
    e?.preventDefault()
    const limpio = conEmojis(texto.trim())
    if (subiendo || (!limpio && !listos.length)) return
    const adjuntosIds = listos.map((a) => a.adjunto.id)
    const adjuntosVista = listos.map((a) => a.adjunto)
    const id = `tmp-${++temporal}`
    const provisorio = {
      id,
      texto: limpio,
      autor: autorMio,
      respuesta_a: respondiendo ? { id: respondiendo.id, autor_nombre: respondiendo.autor.nombre, texto: respondiendo.texto } : null,
      adjuntos: adjuntosVista,
      creado_en: new Date().toISOString(),
      enviando: true,
    }
    archivos.forEach((a) => a.vista && URL.revokeObjectURL(a.vista))
    setArchivos([])
    // Solo cuentan las etiquetas elegidas que siguen escritas en el mensaje.
    const ids = []
    mencionados.current.forEach((id, marca) => {
      if (id && limpio.includes(marca) && !ids.includes(id)) ids.push(id)
    })
    mencionados.current = new Map()
    setSugerencias(null)
    setAtajos(null)
    setVerEmojis(false)
    cancelarIA()
    setFantasma(null)
    setPendientes((p) => [...p, provisorio])
    setTexto('')
    // En el celular el teclado queda abierto para seguir escribiendo (antes se cerraba con cada envío).
    caja.current?.focus()
    ultimoAvisoEscribiendo.current = 0
    setRespondiendo(null)
    pegadoAbajo.current = true
    try {
      const aceptada = aceptadaIA.current
      aceptadaIA.current = null
      const real = await enviarMensaje(canalId, limpio, provisorio.respuesta_a?.id ?? null, ids, adjuntosIds, comoId)
      contarAccion()
      if (aceptada && real?.id) marcarSugerenciaEnviada(aceptada, real.id)
      setMensajes((m) => agregarSinDuplicar(m, [real]))
      setPendientes((p) => p.filter((x) => x.id !== id))
    } catch (err) {
      setPendientes((p) => p.map((x) => (x.id === id ? { ...x, enviando: false, fallo: err.message || 'No se envió' } : x)))
    }
  }

  // Nota de voz: se sube y se manda sola, con el mensaje provisorio mientras tanto.
  const [grabando, setGrabando] = useState(false)
  const cerrarGrabacion = useCallback(() => setGrabando(false), [])
  const cerrarEmojis = useCallback(() => setVerEmojis(false), [])
  const mandarAudio = useCallback(
    async (archivo) => {
      setGrabando(false)
      const id = `tmp-${++temporal}`
      const respuestaA = respondiendo ? { id: respondiendo.id, autor_nombre: respondiendo.autor.nombre, texto: respondiendo.texto } : null
      setPendientes((p) => [
        ...p,
        { id, texto: '🎙️ Nota de voz…', autor: autorMio, respuesta_a: respuestaA, adjuntos: [], creado_en: new Date().toISOString(), enviando: true },
      ])
      setRespondiendo(null)
      pegadoAbajo.current = true
      try {
        const adjunto = await subirAdjunto(canalId, archivo, () => null, comoId)
        const real = await enviarMensaje(canalId, '', respuestaA?.id ?? null, [], [adjunto.id], comoId)
        setMensajes((m) => agregarSinDuplicar(m, [real]))
        setPendientes((p) => p.filter((x) => x.id !== id))
      } catch (err) {
        setPendientes((p) => p.map((x) => (x.id === id ? { ...x, enviando: false, fallo: err.message || 'No se envió la nota de voz' } : x)))
      }
    },
    [canalId, respondiendo, autorMio, comoId],
  )

  function reintentar(p) {
    setPendientes((lista) => lista.filter((x) => x.id !== p.id))
    setTexto(p.texto)
    caja.current?.focus()
  }

  function buscarSugerencias(valor, caret) {
    const antes = valor.slice(0, caret)
    const atajo = antes.match(/(^|\s):([a-z0-9_+-]{2,30})$/i)
    const hayAtajos = atajo ? buscarAtajos(atajo[2]) : []
    setAtajos(hayAtajos.length ? { lista: hayAtajos, indice: 0, desde: caret - atajo[2].length - 1 } : null)
    const deCanal = canalesPara(antes, canales)
    if (deCanal) {
      setSugerencias(deCanal)
      return
    }
    setSugerencias(mencionesPara(antes))
  }

  // La lista de @ para lo escrito hasta el cursor (también la usa la caja de editar un mensaje).
  function mencionesPara(antes) {
    const hallado = antes.match(/(^|\s)@([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*)$/)
    if (!hallado || (!equipo.length && !participantes.length)) return null
    const q = normal(hallado[2])
    const todos = (isEquipo || esGrupo) && (!q || 'everyone'.startsWith(q) || 'todos'.startsWith(q)) ? [EVERYONE] : []
    const delCliente = participantes
      .filter((p) => normal(p.nombre) !== normal(user?.nombre || ''))
      .filter((p) => !q || normal(p.nombre).split(/\s+/).some((x) => x.startsWith(q)))
      .map((p) => ({ ...p, id: p.clave, esCliente: true }))
    const delEquipo = equipo
      .filter((m) => m.id !== (isEquipo ? user?.usuario_id : null))
      .filter((m) => !q || normal(m.nombre).split(/\s+/).some((p) => p.startsWith(q)))
    // En un canal de la comunidad los clientes son muchos: el equipo va primero y los clientes aparecen al escribir.
    const lista = (esGrupo ? [...todos, ...delEquipo, ...delCliente] : [...todos, ...delCliente, ...delEquipo]).slice(0, 7)
    return lista.length ? { lista, indice: 0, desde: antes.length - hallado[2].length - 1 } : null
  }

  // Si el primer nombre se repite (Franco del equipo y Franco Ascurra cliente), va el nombre completo.
  // Del lado del cliente va el nombre como aparece ("@Pedro Gamez"); del equipo, el primero salvo que se repita.
  function marcaDe(miembro) {
    const primero = primerNombre(miembro.nombre)
    const repetido = [...equipo, ...participantes].filter((p) => normal(primerNombre(p.nombre)) === normal(primero)).length > 1
    const completo = miembro.nombre.trim()
    return `@${(miembro.esCliente || repetido) && completo.includes(' ') ? completo : primero}`
  }

  function elegir(miembro) {
    const el = caja.current
    const caret = el?.selectionStart ?? texto.length
    const desde = sugerencias?.desde ?? caret
    if (miembro.esCanal) {
      const marca = `#${miembro.etiqueta || miembro.slug}`
      setTexto(`${texto.slice(0, desde)}${marca} ${texto.slice(caret)}`)
      setSugerencias(null)
      requestAnimationFrame(() => {
        const pos = desde + marca.length + 1
        el?.focus()
        el?.setSelectionRange(pos, pos)
      })
      return
    }
    const marca = marcaDe(miembro)
    const nuevo = `${texto.slice(0, desde)}${marca} ${texto.slice(caret)}`
    mencionados.current.set(marca, miembro.esCliente ? null : miembro.id) // al servidor solo van ids del equipo
    setTexto(nuevo)
    setSugerencias(null)
    requestAnimationFrame(() => {
      const pos = desde + marca.length + 1
      el?.focus()
      el?.setSelectionRange(pos, pos)
    })
  }

  function ponerEnElTexto(desde, hasta, emoji) {
    const el = caja.current
    setTexto((t) => `${t.slice(0, desde)}${emoji}${t.slice(hasta)}`)
    requestAnimationFrame(() => {
      const pos = desde + emoji.length
      el?.focus()
      el?.setSelectionRange(pos, pos)
    })
  }

  function elegirAtajo(a) {
    const caret = caja.current?.selectionStart ?? texto.length
    ponerEnElTexto(atajos?.desde ?? caret, caret, a.emoji)
    setAtajos(null)
  }

  function insertarEmoji(emoji) {
    const el = caja.current
    ponerEnElTexto(el?.selectionStart ?? texto.length, el?.selectionEnd ?? texto.length, emoji)
  }

  function alEscribir(e) {
    const valor = e.target.value
    setTexto(valor)
    if (e.target.selectionStart === valor.length && campo.current) {
      requestAnimationFrame(() => campo.current && (campo.current.scrollTop = campo.current.scrollHeight))
    }
    buscarSugerencias(valor, e.target.selectionStart)
    if (iaActiva) {
      const sigueLaSugerencia = fantasma && fantasma.texto && valor.startsWith(fantasma.base) && completoIA.startsWith(valor) && valor.length < completoIA.length
      if (!sigueLaSugerencia) {
        cancelarIA()
        setFantasma(null)
        programarIA(valor, e.target.selectionStart)
      }
    }
    if (!e.target.value.trim()) {
      aceptadaIA.current = null // borró todo: lo que mande después ya no es una corrección de la sugerencia
      if (ultimoAvisoEscribiendo.current) avisarEscribiendo(canalId, false)
      ultimoAvisoEscribiendo.current = 0
      return
    }
    if (Date.now() - ultimoAvisoEscribiendo.current > 3000) {
      ultimoAvisoEscribiendo.current = Date.now()
      avisarEscribiendo(canalId)
    }
  }

  function teclas(e) {
    if (atajos) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const paso = e.key === 'ArrowDown' ? 1 : -1
        setAtajos((a) => ({ ...a, indice: (a.indice + paso + a.lista.length) % a.lista.length }))
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        elegirAtajo(atajos.lista[atajos.indice])
        return
      }
      if (e.key === 'Escape') {
        setAtajos(null)
        return
      }
    }
    if (sugerencias) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const paso = e.key === 'ArrowDown' ? 1 : -1
        setSugerencias((sg) => ({ ...sg, indice: (sg.indice + paso + sg.lista.length) % sg.lista.length }))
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
    if (restoIA && e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      aceptarIA()
      return
    }
    if (fantasma && e.key === 'Escape') {
      cancelarIA()
      setFantasma(null)
      descartadoIA.current = ultimoMensaje?.id ?? null
      return
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      mandar()
    } else if (e.key === 'Escape') {
      setRespondiendo(null)
    }
  }

  // Tildar un renglón de un update: se ve al instante y, si el servidor no lo acepta, vuelve como estaba.
  async function tildarRenglon(mensajeId, clave, hecho) {
    const cambiar = (tildes) => setMensajes((m) => m.map((x) => (x.id === mensajeId ? { ...x, tildes } : x)))
    const antes = mensajesRef.current.find((x) => x.id === mensajeId)?.tildes || []
    cambiar(hecho ? [...antes.filter((c) => c !== clave), clave] : antes.filter((c) => c !== clave))
    try {
      const r = await tildarMensaje(mensajeId, clave, hecho)
      cambiar(r.tildes)
    } catch {
      cambiar(antes)
    }
  }

  // Support: alguien del equipo respondió el renglón por el responsable. El tilde del renglón no se toca.
  async function supportRenglon(mensajeId, clave, persona, activo) {
    const cambiar = (supports) => setMensajes((m) => m.map((x) => (x.id === mensajeId ? { ...x, supports } : x)))
    const antes = mensajesRef.current.find((x) => x.id === mensajeId)?.supports || []
    const resto = antes.filter((s) => !(s.clave === clave && s.admin_id === persona.id))
    cambiar(activo ? [...resto, { clave, admin_id: persona.id, nombre: persona.nombre }] : resto)
    try {
      const r = await supportMensaje(mensajeId, clave, persona.id, activo)
      cambiar(r.supports)
    } catch {
      cambiar(antes)
    }
  }

  async function guardarEdicion(m, nuevo, menciones = []) {
    const limpio = conEmojis(nuevo.trim())
    setEditando(null)
    if (!limpio || limpio === m.texto) return
    try {
      const r = await editarMensaje(m.id, limpio, menciones)
      setMensajes((lista) => lista.map((x) => (x.id === r.id ? r : x)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function votar(m, opcion) {
    // Al instante en pantalla: votar otra opción cambia el voto, la misma lo saca.
    const previa = m.encuesta.opciones.findIndex((o) => o.quienes.includes(yoReaccion))
    const opciones = m.encuesta.opciones.map((o, i) => {
      const quienes = o.quienes.filter((q) => q !== yoReaccion)
      if (i === opcion && previa !== opcion) quienes.push(yoReaccion)
      return { ...o, quienes, votos: quienes.length }
    })
    const local = { ...m.encuesta, opciones, total: opciones.reduce((t, o) => t + o.votos, 0) }
    setMensajes((lista) => lista.map((x) => (x.id === m.id ? { ...x, encuesta: local } : x)))
    try {
      const r = await votarEncuesta(m.id, opcion)
      setMensajes((lista) => lista.map((x) => (x.id === r.mensaje_id ? { ...x, encuesta: r.encuesta } : x)))
    } catch (err) {
      setMensajes((lista) => lista.map((x) => (x.id === m.id ? { ...x, encuesta: m.encuesta } : x)))
      setError(err.message)
    }
  }

  async function crearEncuesta(pregunta, opciones, dias) {
    const real = await enviarMensaje(canalId, pregunta, null, [], [], comoId, { opciones, dias })
    setMensajes((m) => agregarSinDuplicar(m, [real]))
    setArmandoEncuesta(false)
  }

  async function alternarReaccion(m, emoji) {
    setEligiendo(null)
    // Al instante en pantalla; la respuesta del servidor (y el evento en vivo) deja la versión buena.
    const quitar = (m.reacciones || []).some((r) => r.emoji === emoji && r.quienes.includes(yoReaccion))
    const local = (lista) => {
      const sin = lista.map((r) => (r.emoji === emoji ? { ...r, quienes: r.quienes.filter((q) => q !== yoReaccion) } : r))
      const con = sin.some((r) => r.emoji === emoji)
        ? sin.map((r) => (r.emoji === emoji ? { ...r, quienes: [...r.quienes, yoReaccion], nombres: [...r.nombres, 'Vos'] } : r))
        : [...sin, { emoji, quienes: [yoReaccion], nombres: ['Vos'] }]
      return (quitar ? sin : con).filter((r) => r.quienes.length)
    }
    setMensajes((lista) => lista.map((x) => (x.id === m.id ? { ...x, reacciones: local(x.reacciones || []) } : x)))
    try {
      const r = await reaccionar(m.id, emoji)
      setMensajes((lista) => lista.map((x) => (x.id === r.mensaje_id ? { ...x, reacciones: r.reacciones } : x)))
    } catch (err) {
      setMensajes((lista) => lista.map((x) => (x.id === m.id ? { ...x, reacciones: m.reacciones } : x)))
      setError(err.message)
    }
  }

  function empezarPresion(m) {
    clearTimeout(presion.current)
    presion.current = setTimeout(() => {
      navigator.vibrate?.(10)
      presionHecha.current = true
      setOpciones(m)
    }, PRESION_MS)
  }
  const soltarPresion = (e) => {
    clearTimeout(presion.current)
    // Al soltar después de abrir la hoja, el toque no tiene que caer en un botón de la hoja.
    if (presionHecha.current && e?.type === 'touchend') e.preventDefault()
    presionHecha.current = false
  }

  async function borrar(m) {
    setABorrar(null)
    try {
      await borrarMensaje(m.id)
      setMensajes((lista) => quitarMensaje(lista, m.id))
    } catch (err) {
      setError(err.message)
    }
  }

  if (error && !datos) {
    return <div className="msj-vacio">{error}</div>
  }
  if (!datos) {
    return <div className="msj-vacio">Cargando…</div>
  }

  // Nombre y descripción salen de la lista, que se actualiza en vivo si alguien edita el canal.
  const canal = item ? { ...datos.canal, nombre: item.nombre, descripcion: item.descripcion } : datos.canal
  const todos = [...mensajes, ...pendientes]
  const esPrivado = canal.tipo === 'cliente'
  // 2K: su chat es solo para pedir las sesiones 1 a 1 (los coaches no dan consultas por acá).
  const solo1a1 = esPrivado && !isEquipo && (user?.permisos?.chat ?? (user?.rol === '2k' ? '1a1' : 'si')) === '1a1'
  const esGrupo = canal.tipo === 'grupo'
  // Monday Flex: el canal #wins (no wins-personales), igual que en el servidor (flex_service.es_nombre_wins).
  const esFlex = esGrupo && (canal.nombre || '').toLowerCase().replace(/[^a-z]/g, '') === 'wins'
  const corregibleFlex = (m) =>
    esFlex && isEquipo && !user?.miembro && typeof m.id === 'number' && m.id > 0 && !m.borrado &&
    m.autor?.tipo === 'cliente' && m.autor.id > 0 && m.creado_en >= FLEX_DESDE
  const marcarWin = async (m, cuenta) => {
    setEligiendo(null)
    const antes = m.win ?? null
    setMensajes((ms) => ms.map((x) => (x.id === m.id ? { ...x, win: { ...(x.win || {}), cuenta, origen: 'equipo' } } : x)))
    try {
      const ev = await corregirWin(m.id, cuenta)
      setMensajes((ms) =>
        ms.map((x) =>
          x.id === m.id ? { ...x, win: ev.win, autor: { ...x.autor, flex: ev.flex } } : x.autor?.tipo === 'cliente' && x.autor.id === ev.cliente_id ? { ...x, autor: { ...x.autor, flex: ev.flex } } : x,
        ),
      )
      window.dispatchEvent(new CustomEvent(FLEX_CAMBIO, { detail: ev }))
    } catch (err) {
      setMensajes((ms) => ms.map((x) => (x.id === m.id ? { ...x, win: antes } : x)))
      setError(err.message || 'No se pudo corregir la win.')
    }
  }
  // Encuestas: las crea el equipo de ATV (no el equipo de un cliente) en los canales de la comunidad.
  const puedeEncuesta = isEquipo && !user?.miembro && (esGrupo || canal.tipo === 'anuncios')
  // Privado entre clientes: se ve como un directo, pero con otro cliente (y el equipo de ATV no lo ve).
  const entreClientes = canal.tipo === 'privado'
  // dm: alguien del equipo con un cliente, solo ellos dos.
  const conCliente = canal.tipo === 'dm'
  const esDirecto = canal.tipo === 'directo' || entreClientes || conCliente
  // El nombre del canal a la vista: los de grupo se guardan con emoji y separador ("👋┊presentación") y se
  // muestran limpios, con su ícono de línea, igual que en la barra lateral.
  const nombreCanal = esDirecto || esPrivado ? canal.nombre : nombreVisible(canal.nombre)
  // A quién le escribís, para el texto de la caja: el cliente, la persona o el canal (sin su emoji).
  const destinatario = esDirecto
    ? canal.nombre.split(' ')[0]
    : esPrivado
      ? isEquipo ? item?.cliente?.nombre || canal.nombre : 'el equipo de ATV'
      : `#${nombreVisible(canal.nombre)}`
  const tipoDelOtro = entreClientes ? 'cliente' : conCliente ? item?.con?.tipo || (isEquipo ? 'cliente' : 'equipo') : 'equipo'
  // "Visto": hasta dónde leyó el otro lado, sobre mi último mensaje.
  const leidoPorElOtro = isEquipo ? datos.lecturas.cliente : datos.lecturas.equipo
  const miUltimo = [...mensajes].reverse().find((m) => claveAutor(m.autor) === yo)
  const nombresEscribiendo = Object.keys(escriben).filter((n) => n !== user?.nombre)
  const nombresEquipo = new Set([...equipo, ...participantes].map((m) => normal(primerNombre(m.nombre))))
  // Quién es quién en las etiquetas: nombre completo → equipo o cliente (para pintarlas distinto).
  const personasChat = [...equipo.map((m) => ({ nombre: m.nombre, tipo: 'equipo' })), ...participantes.map((p) => ({ nombre: p.nombre, tipo: 'cliente' }))]
  const miPrimerNombre = primerNombre(user?.nombre) // al cliente también se le resalta cuando lo etiquetan
  // Al equipo, solo lo que el servidor guardó como etiqueta suya: "@Franco" puede ser el cliente Franco Ascurra.
  // Al cliente (no recibe etiquetas guardadas), por su nombre.
  const meNombra = (m) =>
    isEquipo ? (m.menciones || []).includes(user?.usuario_id) : Boolean(miPrimerNombre && normal(m.texto || '').includes(`@${normal(miPrimerNombre)}`))
  // The client's own channel: who on the team is actually answering here, most recent first.
  const conElEquipo = esPrivado && !isEquipo
  const quienesResponden = conElEquipo
    ? [...new Set([...mensajes].reverse().filter((m) => m.autor?.tipo === 'equipo' && m.autor?.nombre).map((m) => m.autor.nombre))]
    : []
  const carasEquipo = conElEquipo
    ? quienesResponden.length
      ? quienesResponden.map((n) => equipo.find((p) => normal(p.nombre) === normal(n)) || { nombre: n })
      : ordenarEquipo(equipo)
    : []
  const nombresQueResponden = quienesResponden.slice(0, 3).map(primerNombre)
  const subtituloEquipo = nombresQueResponden.length
    ? `Con ${nombresQueResponden.length > 1 ? `${nombresQueResponden.slice(0, -1).join(', ')} y ${nombresQueResponden.at(-1)}` : nombresQueResponden[0]} del equipo de ATV`
    : 'Tu canal privado con el equipo de ATV'

  return (
    <section
      className={`msj-conv${arrastrando ? ' is-arrastrando' : ''}`}
      aria-label={`Canal ${nombreCanal}`}
      onDragOver={(e) => {
        if (!datos.puede_escribir || !e.dataTransfer?.types?.includes('Files')) return
        e.preventDefault()
        setArrastrando(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setArrastrando(false)
      }}
      onDrop={(e) => {
        if (!datos.puede_escribir) return
        e.preventDefault()
        setArrastrando(false)
        agregarArchivos(e.dataTransfer.files)
      }}
    >
      {arrastrando ? <div className="msj-soltar">Soltá para adjuntar</div> : null}
      <header className="msj-conv__barra">
        {onVolver ? (
          <button type="button" className="msj-volver" onClick={onVolver} aria-label="Volver a los canales">
            ‹
          </button>
        ) : null}
        {esDirecto ? (
          <Avatar persona={{ tipo: tipoDelOtro, nombre: canal.nombre, foto_url: item?.con?.foto_url }} size={30} />
        ) : alAbrirPerfil ? null : carasEquipo.length ? (
          <EquipoApilado personas={carasEquipo} size={30} />
        ) : (
          <span className="msj-hash" aria-hidden="true">
            <IconoCanal nombre={canal.nombre} className="msj-hash__icono" />
          </span>
        )}
        {/* En el chat de un cliente, su nombre abre el perfil: datos, contexto y acciones. */}
        <div
          className={`msj-conv__titulo${alAbrirPerfil ? ' is-perfil' : ''}`}
          {...(alAbrirPerfil
            ? {
                role: 'button',
                tabIndex: 0,
                title: 'Ver datos y acciones del cliente',
                onClick: alAbrirPerfil,
                onKeyDown: (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    alAbrirPerfil()
                  }
                },
              }
            : {})}
        >
          {alAbrirPerfil ? <Avatar persona={{ tipo: 'cliente', nombre: item?.cliente?.nombre || canal.nombre }} size={32} /> : null}
          <span className="msj-conv__titulo-texto">
          <b>{conElEquipo ? 'Mi canal' : nombreCanal}</b>
          <span>
            {conElEquipo
              ? subtituloEquipo
              : entreClientes || conCliente
              ? 'Mensaje privado · solo lo ven ustedes dos'
              : esDirecto
              ? 'Mensaje directo · solo lo ven ustedes dos'
              : esPrivado
              ? isEquipo
                ? `Canal privado de ${item?.cliente?.nombre || canal.nombre} con el equipo`
                : 'Tu canal privado con el equipo de ATV'
              : esGrupo
                ? canal.descripcion || (isEquipo ? `Lo ven: ${(item?.roles || []).map(nombreRol).join(', ') || 'el equipo'}` : 'Canal de la comunidad ATV')
                : item?.tipo === 'archivo'
                  ? `Archivo de Discord · Inactivos ${item.archivo || ''}`.trim()
                  : canal.descripcion || 'Solo publica el equipo de ATV'}
          </span>
          </span>
        </div>
        {iaActiva && piloto.datos ? (
          <SelectorPiloto modo={piloto.datos.modo} onCambio={(modo) => piloto.setDatos((d) => (d ? { ...d, modo } : d))} />
        ) : null}
        {extraBarra}
        <BuscadorCanal key={canalId} canalId={canalId} angosto={angosto} onIr={irAlMensaje} />
      </header>

      <div className="msj-lista-marco">
        <div className="msj-lista" ref={lista} onScroll={alScrollear} role="log" aria-live="polite">
        <div className="msj-lista__contenido">
        {datos.hay_mas ? (
          <div className="msj-anteriores" ref={centinela}>
            <span className={cargandoAntes ? 'msj-anteriores__punto is-cargando' : 'msj-anteriores__punto'} />
          </div>
        ) : (
          <div className="msj-inicio">
            {esDirecto ? (
              <Avatar persona={{ tipo: tipoDelOtro, nombre: canal.nombre, foto_url: item?.con?.foto_url }} size={56} />
            ) : (
              <span className={`msj-inicio__hash${esCanalWins(canal.nombre) ? ' is-wins' : ''}`}><IconoCanal nombre={canal.nombre} className="msj-inicio__icono" /></span>
            )}
            <b>{esDirecto ? `Este es el comienzo de tu conversación con ${canal.nombre}` : `Este es el comienzo de #${nombreCanal}`}</b>
            <span>
              {conCliente
                ? isEquipo
                  ? 'Solo lo ven ustedes dos (y el equipo del cliente, que comparte su cuenta). El resto del equipo de ATV no.'
                  : 'Solo lo ven ustedes dos (y tu equipo). El resto del equipo de ATV no.'
                : entreClientes
                ? 'Solo lo ven ustedes dos (y sus equipos). El equipo de ATV no lo ve.'
                : esDirecto
                ? 'Solo lo ven ustedes dos: ni el resto del equipo ni los clientes.'
                : esPrivado
                ? isEquipo
                  ? 'Lo ven el cliente y todo el equipo de ATV.'
                  : 'Lo ven vos, tu equipo y el equipo de ATV. Escribí acá tus dudas, avances y entregables.'
                : esGrupo
                  ? isEquipo
                    ? `Canal grupal. Lo ven: ${(item?.roles || []).map(nombreRol).join(', ') || 'el equipo'}.`
                    : esCanalWins(canal.nombre)
                      ? 'Acá se festeja. Una venta, una llamada agendada, un primer paso: contá tu win.'
                      : 'Un espacio para hablar con el equipo y con otros clientes de ATV.'
                  : item?.tipo === 'archivo'
                    ? 'Chat de un cliente que pasó a inactivos en Discord. Lo ve solo el equipo de ATV.'
                    : 'Novedades del equipo de ATV para todos los clientes.'}
            </span>
          </div>
        )}

        {todos.map((m, i, lista) => {
          const previo = todos[i - 1]
          const nuevoDia = !previo || !mismoDia(previo.creado_en, m.creado_en)
          const agrupado =
            previo &&
            !nuevoDia &&
            !m.respuesta_a &&
            claveGrupo(previo.autor) === claveGrupo(m.autor) &&
            new Date(m.creado_en) - new Date(previo.creado_en) < AGRUPAR_MS
          const mio = claveAutor(m.autor) === yo
          const real = typeof m.id === 'number'
          // En la PC los bloques (un mensaje con sus seguidos) se alternan con un fondo apenas distinto.
          lista.bloque = i === 0 ? 0 : lista.bloque + (agrupado ? 0 : 1)
          const par = lista.bloque % 2 === 1
          return (
            <Fragment key={m.id}>
              {nuevoDia ? (
                <div className="msj-dia">
                  <span>{etiquetaDia(m.creado_en)}</span>
                </div>
              ) : null}
              {m.id === primerNuevo ? (
                <div className="msj-nuevos" role="separator">
                  <span>Nuevos</span>
                </div>
              ) : null}
              <article
                data-mid={m.id}
                onTouchStart={real && !m.borrado ? () => empezarPresion(m) : undefined}
                onTouchMove={soltarPresion}
                onTouchEnd={soltarPresion}
                onTouchCancel={soltarPresion}
                onContextMenu={TACTIL ? (e) => e.preventDefault() : undefined}
                className={`msj-m${resaltado === m.id ? ' is-resaltado' : ''}${eligiendo === m.id ? ' is-eligiendo' : ''}${agrupado ? ' is-agrupado' : ''}${par ? ' is-par' : ''}${m.enviando ? ' is-enviando' : ''}${m.fallo ? ' is-fallo' : ''}${!mio && real && idInicial.current != null && m.id > idInicial.current ? ' is-entra' : ''}${
                  !mio && m.texto && (meNombra(m) || ((m.autor?.tipo === 'equipo' || esGrupo) && ES_EVERYONE.test(m.texto))) ? ' is-mencion' : ''
                }`}
              >
                {m.respuesta_a ? (
                  <div
                    className="msj-m__cita is-link"
                    role="button"
                    tabIndex={0}
                    title="Ir al mensaje"
                    onClick={() => irAlMensaje(m.respuesta_a.id)}
                    onKeyDown={(e) => e.key === 'Enter' && irAlMensaje(m.respuesta_a.id)}
                  >
                    <span className="msj-m__codo" aria-hidden="true" />
                    <b style={{ color: colorPersona(m.respuesta_a.autor_nombre) }}>@{m.respuesta_a.autor_nombre}</b>
                    <span className={m.respuesta_a.texto == null ? 'is-eliminado' : ''}>{m.respuesta_a.texto ?? 'Mensaje original eliminado'}</span>
                  </div>
                ) : null}
                <div className="msj-m__fila">
                  {agrupado ? (
                    <time className="msj-m__hora-lateral">{hora(m.creado_en)}</time>
                  ) : (
                    <button type="button" className="msj-m__quien" onClick={(e) => verPerfil(e, m.autor)} aria-label={`Ver el perfil de ${m.autor.nombre}`}>
                      <ConContador flex={m.autor.flex}>
                        <Avatar persona={m.autor} />
                      </ConContador>
                    </button>
                  )}
                  <div className="msj-m__cuerpo">
                    {agrupado ? null : (
                      <div className="msj-m__head">
                        <b className={`msj-m__nombre${m.autor.tipo === 'equipo' ? ' is-equipo' : ''}`} style={{ color: colorPersona(m.autor.nombre) }} role="button" tabIndex={0} onClick={(e) => verPerfil(e, m.autor)} onKeyDown={(e) => e.key === 'Enter' && verPerfil(e, m.autor)}>
                          {m.autor.nombre}
                        </b>
                        {m.autor.tipo === 'equipo' ? <span className="msj-rol">ATV</span> : null}
                        <EtiquetaFlex flex={m.autor.flex} onClick={(e) => verPerfil(e, m.autor)} />
                        <time dateTime={m.creado_en}>{hora(m.creado_en)}</time>
                        {m.origen === 'discord' ? <span className="msj-m__origen" title="Mensaje traído del historial de Discord">Discord</span> : null}
                      </div>
                    )}
                    {m.borrado ? (
                      <p className="msj-texto msj-texto--borrado">Mensaje borrado</p>
                    ) : editando === m.id ? (
                      <Edicion
                        texto={esUpdates ? textoParaEditar(m.texto, m.tildes) : m.texto}
                        canales={canales}
                        mencionar={{ buscar: mencionesPara, marca: marcaDe }}
                        rapidos={esUpdates ? EMOJIS_UPDATES : null}
                        onGuardar={(t, ids) => guardarEdicion(m, esUpdates ? textoAlGuardar(t, m.texto, m.tildes) : t, ids)}
                        onCancelar={() => setEditando(null)}
                      />
                    ) : (
                      <>
                        {m.texto ? <TextoMensaje texto={m.texto} nombres={nombresEquipo} personas={personasChat} yo={meNombra(m) ? miPrimerNombre : null} canales={canales} onAbrirCanal={onAbrirCanal} secciones={esUpdates} tildes={m.tildes} onTildar={esUpdates && isEquipo ? (clave, hecho) => tildarRenglon(m.id, clave, hecho) : undefined} supports={m.supports} equipo={equipo} onSupport={esUpdates && isEquipo ? (clave, persona, activo) => supportRenglon(m.id, clave, persona, activo) : undefined} clienteId={isEquipo ? item?.cliente?.id ?? null : null} /> : null}
                        <Enlaces texto={m.texto} />
                        <Adjuntos adjuntos={m.adjuntos} alCargar={bajarSiEstabaAbajo} />
                        {m.encuesta ? <EncuestaMensaje encuesta={m.encuesta} yo={yoReaccion} onVotar={(i) => (real ? votar(m, i) : null)} /> : null}
                      </>
                    )}
                    {m.editado && !m.borrado ? <span className="msj-editado">(editado)</span> : null}
                    {esFlex && !m.borrado && m.win?.cuenta ? (
                      <span className="flex-marca" title={resumenWin(m.win.resumen, m.texto) ? `Win contada: ${m.win.resumen}` : 'Win contada para el Monday Flex'}>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        {m.win.cantidad === 0 ? 'Va con la win anterior' : 'Win contada'}{resumenWin(m.win.resumen, m.texto) ? <em> · {m.win.resumen}</em> : null}
                      </span>
                    ) : esFlex && !m.borrado && m.win && corregibleFlex(m) ? (
                      <span className="flex-marca is-no" title={m.win.origen === 'equipo' ? 'El equipo la sacó del Monday Flex' : 'La IA no la contó como win'}>
                        No cuenta · {m.win.origen === 'equipo' ? 'equipo' : 'IA'}
                      </span>
                    ) : null}
                    {piloto.datos?.marcas?.[m.id] !== undefined ? (
                      <span className="msj-m__piloto" title="Lo mandó el piloto solo">
                        Piloto · en la voz de {piloto.datos.marcas[m.id] || 'quien lleva el chat'}
                      </span>
                    ) : null}
                    {real && !m.borrado && m.reacciones?.length ? (
                      <div className="msj-reacciones">
                        {m.reacciones.map((r) => {
                          const mia = r.quienes.includes(yoReaccion)
                          const nombres = r.completos?.length ? r.completos : r.nombres
                          return (
                            <span key={r.emoji} className="msj-reac-caja">
                              <button
                                type="button"
                                className={`msj-reac con-color${mia ? ' is-mia' : ''}`}
                                style={{ '--k': colorReaccion(r.emoji) }}
                                aria-pressed={mia}
                                aria-label={`${r.emoji} ${r.quienes.length}: ${nombres.join(', ')}`}
                                onClick={(e) => {
                                  // Después de mantener apretado (celular) se abrió la lista: ese toque no cambia la reacción.
                                  if (presionReac.current.abrio) { presionReac.current.abrio = false; e.preventDefault(); return }
                                  alternarReaccion(m, r.emoji)
                                }}
                                onContextMenu={(e) => { e.preventDefault(); setVerReacciones({ id: m.id, emoji: r.emoji }) }}
                                onTouchStart={() => {
                                  clearTimeout(presionReac.current.t)
                                  presionReac.current.t = setTimeout(() => { presionReac.current.abrio = true; setVerReacciones({ id: m.id, emoji: r.emoji }) }, PRESION_MS)
                                }}
                                onTouchMove={() => clearTimeout(presionReac.current.t)}
                                onTouchEnd={() => clearTimeout(presionReac.current.t)}
                              >
                                <span>{r.emoji}</span>
                                <b>{r.quienes.length}</b>
                              </button>
                              <span className="msj-reac-tip" role="tooltip">
                                <span className="msj-reac-tip__emoji">{r.emoji}</span>
                                <span>{textoQuienes(nombres)}</span>
                                {nombres.length > MAX_TIP ? <small>Clic derecho para ver todos</small> : null}
                              </span>
                            </span>
                          )
                        })}
                        <button type="button" className="msj-reac msj-reac-abrir" aria-label="Agregar reacción" onClick={() => setEligiendo(eligiendo === m.id ? null : m.id)}>
                          <CaraMas />
                        </button>
                      </div>
                    ) : null}
                    {m.fallo ? (
                      <button type="button" className="msj-reintentar" onClick={() => reintentar(m)}>
                        {m.fallo}. Tocá para reintentar
                      </button>
                    ) : null}
                    {esPrivado && miUltimo && m.id === miUltimo.id && leidoPorElOtro >= m.id ? (
                      <span className="msj-visto">Visto</span>
                    ) : null}
                  </div>
                  {eligiendo === m.id ? (
                    <div className="msj-reac-elegir" role="menu" aria-label="Reaccionar">
                      {EMOJIS.map((e) => (
                        <button key={e} type="button" role="menuitem" onClick={() => alternarReaccion(m, e)}>
                          {e}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {real && !m.borrado ? (
                    <div className="msj-m__acciones">
                      <button type="button" className="msj-reac-abrir" aria-label="Reaccionar" title="Reaccionar" onClick={() => setEligiendo(eligiendo === m.id ? null : m.id)}>
                        <CaraMas />
                      </button>
                      {datos.puede_escribir ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEligiendo(null)
                            setRespondiendo(m)
                            caja.current?.focus()
                          }}
                        >
                          Responder
                        </button>
                      ) : null}
                      {mio && m.texto && datos.puede_escribir ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEligiendo(null)
                            setEditando(m.id)
                          }}
                        >
                          Editar
                        </button>
                      ) : null}
                      {corregibleFlex(m) ? (
                        <button type="button" className="flex-accion" onClick={() => marcarWin(m, !m.win?.cuenta)}>
                          {m.win?.cuenta ? 'No contar win' : 'Contar win'}
                        </button>
                      ) : null}
                      {isEquipo && typeof m.id === 'number' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEligiendo(null)
                            setVistoPor(m.id)
                          }}
                        >
                          Visto por
                        </button>
                      ) : null}
                      {(mio || isAdmin) && datos.puede_escribir ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEligiendo(null)
                            setABorrar(m)
                          }}
                        >
                          Eliminar
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </article>
            </Fragment>
          )
        })}
        </div>
        </div>
        {lejos ? (
          <button type="button" className="msj-al-final" onClick={irAlFinal} aria-label={nuevosAbajo ? `${nuevosAbajo} mensajes nuevos: ir al último` : 'Ir al último mensaje'}>
            {nuevosAbajo ? <span className="msj-al-final__n">{nuevosAbajo > 99 ? '99+' : nuevosAbajo}</span> : null}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </button>
        ) : null}
      </div>

      <div className="msj-escribiendo" aria-live="polite">
        {nombresEscribiendo.length ? (
          <>
            <span className="msj-puntos" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              <b>{nombresEscribiendo.map((n) => n.split(' ')[0]).join(', ')}</b>{' '}
              {nombresEscribiendo.length > 1 ? 'están escribiendo…' : 'está escribiendo…'}
            </span>
          </>
        ) : null}
      </div>

      {error ? (
        <p className="msj-error" role="alert">
          {error}
        </p>
      ) : null}

      {vistoPor ? <VistoPor mensajeId={vistoPor} onCerrar={() => setVistoPor(null)} /> : null}

      {aBorrar ? (
        <Alerta
          titulo="¿Eliminar este mensaje?"
          texto="Se va a eliminar para todos los que están en el canal. No se puede deshacer."
          confirmar="Eliminar"
          peligro
          onConfirmar={() => borrar(aBorrar)}
          onCancelar={() => setABorrar(null)}
        />
      ) : null}

      {user?.pausa && !isEquipo ? (
        <button type="button" className="msj-pausa" onClick={pedirCartelPausa}>
          <span>{user.motivo_pausa === 'vencido' ? <>Tu acceso <b>venció</b></> : user.motivo_pausa === 'inactivo' ? <>Tu cuenta está <b>inactiva</b></> : <>Tu programa está en <b>pausa</b></>}: para escribir, comunicate con {user.contacto_pausa?.nombre || 'Lucas'}.</span>
          <span>Ver cómo</span>
        </button>
      ) : datos.puede_escribir ? (
        <>
        {solo1a1 ? <p className="msj-aviso-1a1">Este chat es para pedir tus sesiones 1 a 1. Las consultas las trabajamos en la sesión.</p> : null}
        {iaActiva && piloto.datos?.borrador ? (
          <div className="msj-redactar msj-redactar--borrador">
            <TarjetaBorrador borrador={piloto.datos.borrador} onListo={piloto.recargar} como={comoId} />
          </div>
        ) : null}
        <form className="msj-redactar" onSubmit={mandar}>
          {sePuedeComo ? (
            <label className={`msj-como${cuentaComo ? ' is-otro' : ''}`}>
              <span>Enviar como</span>
              <span className="msj-como__pastilla">
              <Avatar persona={{ tipo: 'equipo', nombre: (cuentaComo || cuentasComo.find((c) => c.id === user?.usuario_id) || { nombre: user?.nombre || '' }).nombre }} size={20} />
              <select value={cuentaComo?.id ?? user?.usuario_id ?? ''} onChange={(e) => elegirComo(Number(e.target.value))}>
                {cuentasComo.map((c) => (
                  <option key={c.id} value={c.id}>{c.id === user?.usuario_id ? `${c.nombre} (vos)` : c.nombre}</option>
                ))}
              </select>
              </span>
            </label>
          ) : null}
          {respondiendo ? (
            <div className="msj-redactar__resp">
              <span>
                Respondiendo a <b style={{ color: colorPersona(respondiendo.autor.nombre) }}>{respondiendo.autor.nombre}</b>
              </span>
              <button type="button" onClick={() => setRespondiendo(null)} aria-label="Cancelar respuesta">
                ✕
              </button>
            </div>
          ) : null}
          {atajos ? (
            <ul className="msj-sugerencias is-emojis" role="listbox" aria-label="Emojis">
              {atajos.lista.map((a, i) => (
                <li key={a.codigo} role="option" aria-selected={i === atajos.indice}>
                  <button
                    type="button"
                    className={i === atajos.indice ? 'is-on' : ''}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      elegirAtajo(a)
                    }}
                  >
                    <i aria-hidden="true">{a.emoji}</i>
                    <b>:{a.codigo}:</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {verEmojis ? <SelectorEmojis onElegir={insertarEmoji} onCerrar={cerrarEmojis} /> : null}
          {sugerencias?.lista[0]?.esCanal ? <SugerenciasCanal sugerencias={sugerencias} onElegir={elegir} /> : null}
          {sugerencias && !sugerencias.lista[0]?.esCanal ? <SugerenciasMencion sugerencias={sugerencias} onElegir={elegir} /> : null}
          {archivos.length ? (
            <ul className="msj-subidas">
              {archivos.map((a) => (
                <li key={a.clave} className={a.error ? 'is-error' : a.adjunto ? 'is-listo' : ''}>
                  {a.vista ? <img src={a.vista} alt="" /> : <span className="msj-subidas__ext">{(a.nombre.split('.').pop() || '').slice(0, 4).toUpperCase()}</span>}
                  <span className="msj-subidas__txt">
                    <b>{a.nombre}</b>
                    <small>{a.error ? a.error : a.adjunto ? peso(a.tamano) : `Subiendo… ${a.progreso}%`}</small>
                  </span>
                  {!a.adjunto && !a.error ? (
                    <span className="msj-subidas__barra">
                      <i style={{ transform: `scaleX(${(a.progreso || 0) / 100})` }} />
                    </span>
                  ) : null}
                  <button type="button" onClick={() => quitarArchivo(a.clave)} aria-label={`Quitar ${a.nombre}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {restoIA ? (
            <div className="msj-ia-ayuda" role="status">
              <span>{vozAjena ? `Sugerencia en la voz de ${vozAjena}` : 'Sugerencia en tu voz'}</span>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={aceptarIA}>
                <kbd>Tab</kbd> usar
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  cancelarIA()
                  setFantasma(null)
                  descartadoIA.current = ultimoMensaje?.id ?? null
                }}
              >
                <kbd>Esc</kbd> descartar
              </button>
            </div>
          ) : null}
          {armandoEncuesta ? <CrearEncuesta onCrear={crearEncuesta} onCerrar={() => setArmandoEncuesta(false)} /> : null}
          {grabando ? (
            <div className="msj-redactar__caja is-grabando">
              <GrabarAudio onMandar={mandarAudio} onCerrar={cerrarGrabacion} />
            </div>
          ) : (
          <div className="msj-redactar__caja">
            <input
              ref={selector}
              type="file"
              multiple
              accept={isEquipo ? ACEPTA_ADJUNTOS.replace(/,\.(mp3|m4a|ogg|wav|webm)/g, '') : ACEPTA_ADJUNTOS}
              hidden
              onChange={(e) => {
                agregarArchivos(e.target.files)
                e.target.value = ''
              }}
            />
            <button type="button" className="msj-clip" onClick={() => selector.current?.click()} aria-label="Adjuntar archivos" title="Adjuntar archivos (hasta 500 MB)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9" />
              </svg>
            </button>
            {puedeEncuesta ? (
              <button type="button" className={`msj-clip${armandoEncuesta ? ' is-on' : ''}`} onClick={() => setArmandoEncuesta((x) => !x)} aria-label="Crear encuesta" title="Crear encuesta">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                </svg>
              </button>
            ) : null}
            <label htmlFor="msj-texto" className="sr-only">
              Mensaje para #{nombreCanal}
            </label>
            <div className="msj-campo" ref={campo}>
              <div className="msj-fantasma" aria-hidden="true">
                {texto}
                {restoIA ? <span className="msj-fantasma__ia">{restoIA}</span> : null}
                {!texto && fantasma?.cargando && !restoIA ? <span className="msj-fantasma__pensando">Pensando una respuesta en tu voz…</span> : null}
                {'\u200b'}
              </div>
              <textarea
                id="msj-texto"
                ref={caja}
                rows={1}
                value={texto}
                onChange={alEscribir}
                onKeyDown={teclas}
                onPaste={alPegar}
                onClick={(e) => e.target.selectionStart !== texto.length && setFantasma(null)}
                placeholder={fantasma ? '' : solo1a1 ? 'Pedí tu sesión 1 a 1' : esCanalWins(canal.nombre) ? 'Contá tu win: ¿qué lograste hoy?' : `Escribí un mensaje para ${destinatario}…`}
                maxLength={10000}
              />
            </div>
            <button
              type="button"
              className={`msj-clip msj-emoji-abrir${verEmojis ? ' is-on' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setVerEmojis((v) => !v)}
              aria-label="Emojis"
              aria-expanded={verEmojis}
              title="Emojis"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
              </svg>
            </button>
            {/* Los clientes no mandan audios (pedido de Franco, 31-10): las consultas, por escrito. */}
            {isEquipo && puedeGrabar() && !texto.trim() && !listos.length && !subiendo ? (
              <button type="button" className="msj-enviar is-mic" onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => e.preventDefault()} onClick={() => setGrabando(true)} aria-label="Grabar nota de voz" title="Grabar nota de voz">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            ) : (
              <button type="submit" className="msj-enviar" onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => e.preventDefault()} disabled={subiendo || (!texto.trim() && !listos.length)} aria-label={subiendo ? 'Esperá a que terminen de subir los archivos' : 'Enviar'}>
              ➤
            </button>
            )}
          </div>
          )}
        </form>
        </>
      ) : (
        <p className="msj-solo-lectura">{item?.tipo === 'archivo' ? 'Chat archivado de Discord: se lee, no se escribe.' : 'En este canal publica solo el equipo de ATV.'}</p>
      )}
      {perfil ? <TarjetaPerfil {...perfil} accion={perfilDe?.(perfil.autor)} onCerrar={() => setPerfil(null)} /> : null}
      {opciones ? (
        <HojaOpciones
          m={opciones}
          mio={claveAutor(opciones.autor) === yo}
          puedeEscribir={datos.puede_escribir}
          puedeBorrar={(claveAutor(opciones.autor) === yo || isAdmin) && datos.puede_escribir}
          onCerrar={() => setOpciones(null)}
          onReaccionar={() => setEligiendo(opciones.id)}
          onResponder={() => {
            setRespondiendo(opciones)
            caja.current?.focus()
          }}
          onEditar={() => setEditando(opciones.id)}
          onBorrar={() => setABorrar(opciones)}
          win={corregibleFlex(opciones) ? { cuenta: !!opciones.win?.cuenta, cambiar: () => marcarWin(opciones, !opciones.win?.cuenta) } : null}
        />
      ) : null}
      {verReacciones ? (
        <QuienReacciono
          mensaje={mensajes.find((x) => x.id === verReacciones.id)}
          emoji={verReacciones.emoji}
          alCambiar={(emoji) => setVerReacciones((v) => ({ ...v, emoji }))}
          alCerrar={() => setVerReacciones(null)}
        />
      ) : null}
    </section>
  )
}

// La tarjeta de quien escribió (tocando su foto o su nombre), como el perfil de Discord: foto grande, quién es
// y, si se puede, el botón para escribirle por privado.
function TarjetaPerfil({ autor, caja, accion, onCerrar }) {
  const tarjeta = useRef(null)
  const navegar = useNavigate()
  const [pos, setPos] = useState({ left: caja.left, top: caja.bottom + 6, visible: false })
  useLayoutEffect(() => {
    const el = tarjeta.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const left = Math.max(12, Math.min(caja.left, window.innerWidth - width - 12))
    const abajo = caja.bottom + 6 + height <= window.innerHeight - 12
    setPos({ left, top: abajo ? caja.bottom + 6 : Math.max(12, caja.top - height - 6), visible: true })
  }, [caja])
  useEffect(() => {
    const fuera = (e) => tarjeta.current && !tarjeta.current.contains(e.target) && onCerrar()
    const esc = (e) => e.key === 'Escape' && onCerrar()
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', esc)
    window.addEventListener('resize', onCerrar)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', esc)
      window.removeEventListener('resize', onCerrar)
    }
  }, [onCerrar])
  const equipo = autor.tipo === 'equipo'
  const quien = equipo ? `Equipo ATV${autor.area ? ` · ${autor.area}` : ''}` : autor.miembro ? accion?.detalle || 'Equipo del cliente' : accion?.detalle || 'Cliente de ATV'
  return createPortal(
    <div ref={tarjeta} className={`msj-perfil${equipo ? ' is-equipo' : ''}`} role="dialog" aria-label={`Perfil de ${autor.nombre}`} style={{ left: pos.left, top: pos.top, opacity: pos.visible ? 1 : 0 }}>
      <div className="msj-perfil__banda" />
      <div className="msj-perfil__foto">
        <Avatar persona={autor} size={76} />
      </div>
      <div className="msj-perfil__cuerpo">
        <b>{autor.nombre}</b>
        <span>{quien}</span>
        {autor.flex ? (
          <div className="flex-perfil">
            <div className="flex-perfil__fila">
              <EtiquetaFlex flex={autor.flex} />
              <small>{autor.flex.wins} {autor.flex.wins === 1 ? 'win' : 'wins'}</small>
            </div>
            {autor.flex.siguiente ? (
              <>
                <div className={`flex-barra flex-barra--${autor.flex.rango}`} aria-hidden="true">
                  <i style={{ transform: `scaleX(${Math.min(1, autor.flex.wins / autor.flex.siguiente.wins)})` }} />
                </div>
                <small>Le {autor.flex.faltan === 1 ? 'falta 1 win' : `faltan ${autor.flex.faltan} wins`} para {autor.flex.siguiente.nombre}</small>
              </>
            ) : (
              <small>Llegó al rango más alto del Monday Flex.</small>
            )}
            <button
              type="button"
              className="is-secundaria"
              onClick={() => {
                onCerrar()
                navegar(`/flex/${autor.id}`)
              }}
            >
              Ver sus wins
            </button>
          </div>
        ) : null}
        {(accion?.acciones || []).map((a) => (
          <button
            key={a.texto}
            type="button"
            className={a.secundaria ? 'is-secundaria' : undefined}
            onClick={() => {
              onCerrar()
              a.hacer()
            }}
          >
            {a.texto}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}

// Un aviso de un segundo y medio abajo de todo ("Texto copiado").
function avisoCorto(texto) {
  const el = document.createElement('div')
  el.className = 'msj-aviso-corto'
  el.textContent = texto
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1600)
}

// Celu: lo que abre mantener apretado un mensaje, como una hoja que sube desde abajo.
function HojaOpciones({ m, mio, puedeEscribir, puedeBorrar, onCerrar, onReaccionar, onResponder, onEditar, onBorrar, win }) {
  const abierta = useRef(Date.now())
  const hacer = (accion) => () => {
    if (Date.now() - abierta.current < 350) return
    onCerrar()
    accion()
  }
  const imagen = (m.adjuntos || []).find((a) => a.tipo_mime?.startsWith('image/') && a.tipo_mime !== 'image/heic')
  const copiar = () =>
    navigator.clipboard
      ?.writeText(conEmojis(m.texto))
      .then(() => avisoCorto('Texto copiado'))
      .catch(() => avisoCorto('No se pudo copiar'))
  // El portapapeles solo acepta PNG: se pasa por un canvas. La promesa va directo al ClipboardItem para no
  // perder el permiso del toque (Safari).
  const copiarImagen = () => {
    const png = fetch(imagen.url)
      .then((r) => r.blob())
      .then((b) => (b.type === 'image/png' ? b : createImageBitmap(b).then((bmp) => {
        const lienzo = document.createElement('canvas')
        lienzo.width = bmp.width
        lienzo.height = bmp.height
        lienzo.getContext('2d').drawImage(bmp, 0, 0)
        return new Promise((ok) => lienzo.toBlob(ok, 'image/png'))
      })))
    Promise.resolve()
      .then(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]))
      .then(() => avisoCorto('Imagen copiada'))
      .catch(() => avisoCorto('No se pudo copiar la imagen'))
  }
  return createPortal(
    <div className="msj-hoja-fondo" onClick={() => Date.now() - abierta.current > 350 && onCerrar()}>
      <div className="msj-hoja" role="menu" aria-label="Opciones del mensaje" onClick={(e) => e.stopPropagation()}>
        {m.texto ? <p className="msj-hoja__cita">{conEmojis(m.texto)}</p> : null}
        <button type="button" role="menuitem" onClick={hacer(onReaccionar)}>Reaccionar</button>
        {puedeEscribir ? <button type="button" role="menuitem" onClick={hacer(onResponder)}>Responder</button> : null}
        {m.texto ? <button type="button" role="menuitem" onClick={hacer(copiar)}>Copiar texto</button> : null}
        {imagen && window.ClipboardItem ? <button type="button" role="menuitem" onClick={hacer(copiarImagen)}>Copiar imagen</button> : null}
        {mio && m.texto && puedeEscribir ? <button type="button" role="menuitem" onClick={hacer(onEditar)}>Editar</button> : null}
        {win ? <button type="button" role="menuitem" onClick={hacer(win.cambiar)}>{win.cuenta ? 'No contar win' : 'Contar win'}</button> : null}
        {puedeBorrar ? <button type="button" role="menuitem" className="is-peligro" onClick={hacer(onBorrar)}>Eliminar</button> : null}
        <button type="button" className="msj-hoja__cancelar" onClick={onCerrar}>Cancelar</button>
      </div>
    </div>,
    document.body,
  )
}

function Edicion({ texto, canales, mencionar, rapidos, onGuardar, onCancelar }) {
  const [valor, setValor] = useState(texto)
  const [sugerencias, setSugerencias] = useState(null)
  const mencionados = useRef(new Map()) // marca → id del equipo (null si es del lado del cliente)
  const [verEmojis, setVerEmojis] = useState(false)
  const caja = useRef(null)
  const cerrarEmojis = useCallback(() => setVerEmojis(false), [])
  // Mete el emoji donde está el cursor (o reemplaza lo seleccionado) y deja el cursor después.
  function poner(emoji) {
    const el = caja.current
    const desde = el?.selectionStart ?? valor.length
    const hasta = el?.selectionEnd ?? valor.length
    // Pegado a otra cosa, con un espacio: "⚠️ 📓 cliente…", no "⚠️📓cliente…".
    const sigue = valor.slice(hasta, hasta + 1)
    const extra = (emoji === '--' ? '--' : emoji) + (sigue && !/\s/.test(sigue) ? ' ' : '')
    setValor((v) => `${v.slice(0, desde)}${extra}${v.slice(hasta)}`)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(desde + extra.length, desde + extra.length)
    })
  }
  function elegirCanal(c) {
    const el = caja.current
    const caret = el?.selectionStart ?? valor.length
    const marca = c.esCanal ? `#${c.etiqueta}` : mencionar.marca(c)
    if (!c.esCanal) mencionados.current.set(marca, c.esCliente ? null : c.id)
    setValor(`${valor.slice(0, sugerencias.desde)}${marca} ${valor.slice(caret)}`)
    setSugerencias(null)
    requestAnimationFrame(() => {
      const pos = sugerencias.desde + marca.length + 1
      el?.focus()
      el?.setSelectionRange(pos, pos)
    })
  }
  // Solo cuentan las etiquetas elegidas que siguen escritas.
  function guardar() {
    const ids = []
    mencionados.current.forEach((id, marca) => id && valor.includes(marca) && !ids.includes(id) && ids.push(id))
    onGuardar(valor, ids)
  }
  // Crece con el texto (como el mensaje que se está editando) hasta un tope; más allá, scroll adentro.
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight + 2, window.innerHeight * 0.6)}px`
  }, [valor])
  useEffect(() => {
    const el = caja.current
    el?.focus()
    el?.setSelectionRange(el.value.length, el.value.length)
  }, [])
  return (
    <div className="msj-edicion">
      {sugerencias?.lista[0]?.esCanal ? <SugerenciasCanal sugerencias={sugerencias} onElegir={elegirCanal} /> : null}
      {sugerencias && !sugerencias.lista[0]?.esCanal ? <SugerenciasMencion sugerencias={sugerencias} onElegir={elegirCanal} /> : null}
      <textarea
        ref={caja}
        value={valor}
        onChange={(e) => {
          setValor(e.target.value)
          const antes = e.target.value.slice(0, e.target.selectionStart)
          setSugerencias(canalesPara(antes, canales) || mencionar?.buscar(antes) || null)
        }}
        onKeyDown={(e) => {
          if (sugerencias) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const paso = e.key === 'ArrowDown' ? 1 : -1
              setSugerencias((x) => ({ ...x, indice: (x.indice + paso + x.lista.length) % x.lista.length }))
              return
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault()
              elegirCanal(sugerencias.lista[sugerencias.indice])
              return
            }
            if (e.key === 'Escape') {
              setSugerencias(null)
              return
            }
          }
          // En el celu Enter baja de línea (los updates tienen varias): se guarda con el botón.
          if (e.key === 'Enter' && !e.shiftKey && !TACTIL) {
            e.preventDefault()
            guardar()
          } else if (e.key === 'Escape') onCancelar()
        }}
        maxLength={10000}
      />
      {verEmojis ? <SelectorEmojis onElegir={poner} onCerrar={cerrarEmojis} /> : null}
      <div className="msj-edicion__emojis">
        {(rapidos || []).map((e) => (
          <button key={e} type="button" title={e === '--' ? 'Guiones' : `Poner ${e}`} onMouseDown={(ev) => ev.preventDefault()} onClick={() => poner(e)}>
            {e}
          </button>
        ))}
        <button type="button" className="msj-edicion__mas" title="Más emojis" aria-label="Más emojis" onMouseDown={(ev) => ev.preventDefault()} onClick={() => setVerEmojis((v) => !v)}>
          <CaraMas />
        </button>
      </div>
      <span>
        {TACTIL ? (
          <button type="button" onClick={onCancelar}>
            Cancelar
          </button>
        ) : (
          'Enter guarda · Esc cancela '
        )}
        <button type="button" onClick={guardar}>
          Guardar
        </button>
      </span>
    </div>
  )
}

export function CaraMas() {
  return (
    <svg className="msj-cara-mas" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 11.5a8.5 8.5 0 1 1-8-8.5" />
      <path d="M8.5 14.5a4.2 4.2 0 0 0 7 0M9 9.5h.01M15 9.5h.01M19 2.5v6M16 5.5h6" />
    </svg>
  )
}
