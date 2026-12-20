import { conEmojis } from '../utils/emojis'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { fetchSenas } from '../api/altas'
import { pedirCartelPausa } from '../components/Pausa'
import { NotificacionesCartel } from '../components/Notificaciones'
import Seguimiento from '../components/mensajes/Seguimiento'
import { fetchAccesoSeguimiento } from '../api/seguimiento'
import { abrirDirecto, abrirDm, abrirPrivado, buscarClientes, cambiarPlan, fetchCanales, fetchEquipoChat, marcarGracia, marcarInactivo, marcarPausa, marcarSena, marcarVencido, ordenarCanales } from '../api/mensajes'
import NuevoCanal from '../components/mensajes/NuevoCanal'
import AppHeader from '../components/AppHeader'
import Alerta from '../components/mensajes/Alerta'
import Alertas from '../components/mensajes/Alertas'
import CampanaAlertas from '../components/mensajes/CampanaAlertas'
import AccionesRapidas from '../components/mensajes/AccionesRapidas'
import JuanAI from '../components/mensajes/JuanAI'
import BotonQuePenso from '../components/mensajes/BotonQuePenso'
import Avatar from '../components/mensajes/Avatar'
import EquipoApilado from '../components/mensajes/EquipoApilado'
import { ordenarEquipo } from '../utils/equipo'
import RoadmapCliente from '../components/mensajes/RoadmapCliente'
import Conversacion from '../components/mensajes/Conversacion'
import { useEscritorio } from '../context/EscritorioContext'
import NuevoCliente from '../components/mensajes/NuevoCliente'
import { useAuth } from '../context/AuthContext'
import { useMensajeria } from '../context/MensajeriaContext'
import { cuandoCorto, haceCuanto, normal } from '../utils/mensajes'
import { fetchUltimaConexion } from '../api/clientes'
import '../styles/mensajes.css'
import IconoCanal from '../components/mensajes/IconoCanal'
import { esCanalWins, nombreVisible } from '../utils/canales'
import ContextoCliente from '../components/mensajes/ContextoCliente'
import '../styles/contexto.css'
import '../styles/rediseno.css'
import { ponerMigas } from '../utils/migas'

// "martin zuniga" encuentra "Martín Zúñiga": sin tildes, sin ñ y sin mayúsculas.
const sinTildes = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Como las categorías de Discord: un grupo por plan, en este orden.
const GRUPOS = [
  // planes[0] es el que se le pone en la ficha al soltar ahí un chat de otro plan.
  { id: 'high', nombre: 'High Level', planes: ['high', 'advantage'] },
  { id: 'dfy', nombre: 'DFY', planes: ['dfy'] },
  { id: 'boost', nombre: 'Boost', planes: ['boost'] },
  { id: 'mid', nombre: 'Mid level', planes: ['mid'] },
  { id: 'entry', nombre: 'Entry level', planes: ['entry'] },
  { id: 'mentoria', nombre: 'Mentoria', planes: ['mentoria'] },
  { id: '2k', nombre: '2K', planes: ['2k'] },
]
function agrupar(lista) {
  const grupos = GRUPOS.map((g) => ({ ...g, canales: [] }))
  const sinPlan = { id: 'otros', nombre: 'Sin plan', canales: [] }
  // Los que el equipo arrastró a Inactivos van ahí, sea cual sea su plan. El grupo está siempre
  // (aunque vacío) para poder soltar chats encima.
  const inactivos = { id: 'inactivos', nombre: 'Inactivos', canales: [], fijo: true }
  // Pausa: como Inactivos, pero corta el acceso del cliente (solo lee su canal) hasta que lo reanuden.
  const pausa = { id: 'pausa', nombre: 'Pausa', canales: [], fijo: true }
  // Vencidos: solo ordena la bandeja (el acceso lo decide la fecha de la ficha en atv-clients).
  const vencidos = { id: 'vencidos', nombre: 'Vencidos', canales: [], fijo: true }
  for (const c of lista) {
    const plan = (c.cliente?.plan || '').toLowerCase()
    if (c.pausa) pausa.canales.push(c)
    else if (c.vencido) vencidos.canales.push(c)
    else if (c.inactivo) inactivos.canales.push(c)
    else (grupos.find((g) => g.planes.includes(plan)) || sinPlan).canales.push(c)
  }
  return [...grupos, sinPlan].filter((g) => g.canales.length).concat(pausa, vencidos, inactivos)
}

const comparar = (x, y) => (x < y ? -1 : x > y ? 1 : 0)
const fechaUltimo = (c) => c.ultimo?.creado_en || ''

function recorte(texto, largo) {
  const t = texto.split(/\s+/).filter(Boolean).join(' ')
  return t.length <= largo ? t : `${t.slice(0, largo - 1)}…`
}

// El mismo orden que arma el servidor (listar_canales): anuncios y grupos como estén, los directos
// con movimiento arriba y los clientes de la A a la Z. Se aplica también al cargar, no solo con cada mensaje.
function ordenarBandeja(lista) {
  const anuncios = lista.filter((c) => c.tipo === 'anuncios' || c.tipo === 'grupo')
  const directos = lista.filter((c) => ['directo', 'privado', 'dm'].includes(c.tipo)).sort((a, b) => comparar(fechaUltimo(b), fechaUltimo(a)))
  // Los clientes, de la A a la Z dentro de cada grupo: lo que espera respuesta se ve por el punto, no por el orden.
  const clientes = lista
    .filter((c) => c.tipo === 'cliente')
    .sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' }))
  // Chats viejos de Discord (dentro de Inactivos): el que se cerró más tarde arriba, como los manda el servidor.
  const archivos = lista.filter((c) => c.tipo === 'archivo').sort((a, b) => comparar(fechaUltimo(b), fechaUltimo(a)))
  return [...anuncios, ...directos, ...clientes, ...archivos]
}

// Un mensaje nuevo cambia su fila (último mensaje, sin leer, si espera respuesta) y el orden: se
// arma acá con lo que trae el aviso, sin volver a pedir la bandeja entera al servidor.
function conMensaje(lista, m, { mio, aLaVista }) {
  const i = lista.findIndex((c) => c.id === m.canal_id)
  if (i < 0) return lista
  const c = lista[i]
  const deCliente = m.autor?.tipo === 'cliente'
  const copia = [...lista]
  copia[i] = {
    ...c,
    ultimo: c.bloqueado
      ? c.ultimo
      : { texto: m.texto ? recorte(m.texto, 90) : '📎 Archivo adjunto', autor_nombre: m.autor?.nombre, de: deCliente ? 'cliente' : 'equipo', creado_en: m.creado_en },
    // Al escribir, el servidor da por leído el canal hasta ese mensaje.
    no_leidos: mio ? 0 : aLaVista || c.bloqueado ? c.no_leidos : c.no_leidos + 1,
    menciones: mio ? 0 : c.menciones,
    esperando_desde: deCliente ? c.esperando_desde || m.creado_en : null,
  }
  return ordenarBandeja(copia)
}

// Fila como un canal de Discord: el nombre; en negrita con un punto si hay mensajes sin leer,
// y un círculo rojo con la cantidad si te etiquetaron.
// Cliente en pausa: los canales de la comunidad se ven con candado y sin un solo mensaje.
function CanalBloqueado({ item }) {
  const { user } = useAuth()
  const inactiva = user?.motivo_pausa === 'inactivo'
  const vencida = user?.motivo_pausa === 'vencido'
  useEffect(() => {
    pedirCartelPausa()
  }, [item.id])
  return (
    <div className="msj-bloqueado">
      <span className="msj-bloqueado__icono" aria-hidden="true">
        <svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7" rx="1.6" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </span>
      <b>#{item.nombre} está bloqueado</b>
      <p>{vencida ? 'Tu acceso venció' : inactiva ? 'Tu cuenta está inactiva' : 'Tu programa está en pausa'}: mientras tanto no podés ver lo que se habla en la comunidad.</p>
      <button type="button" className="msj-bloqueado__boton" onClick={pedirCartelPausa}>{vencida ? 'Ver cómo extenderlo' : inactiva ? 'Ver cómo reactivarla' : 'Ver cómo reanudarlo'}</button>
    </div>
  )
}

// Buscar a otro cliente para escribirle: no muestra nada hasta 3 letras y trae como mucho 5 (el servidor solo
// devuelve gente que escribió en un canal que vos ves). Nunca la lista de clientes.
function BuscarCliente({ onElegir }) {
  const [q, setQ] = useState('')
  const [lista, setLista] = useState([])
  useEffect(() => {
    const texto = q.trim()
    if (texto.length < 3) {
      setLista([])
      return undefined
    }
    let vivo = true
    const t = setTimeout(() => {
      buscarClientes(texto).then((r) => vivo && setLista(r)).catch(() => vivo && setLista([]))
    }, 250)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [q])
  return (
    <div className="msj-buscar-cliente">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscá a otro cliente de ATV…" aria-label="Buscar a otro cliente de ATV por nombre" />
      {lista.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => {
            setQ('')
            setLista([])
            onElegir(c)
          }}
        >
          <Avatar persona={{ tipo: 'cliente', nombre: c.nombre }} size={20} />
          <span>{c.nombre}</span>
        </button>
      ))}
      {q.trim().length >= 3 && !lista.length ? (
        <p className="msj-privados__vacio">
          No encontramos a otro cliente con ese nombre. Aparecen los que escribieron en los canales; al equipo de ATV le escribís en Mi canal.
        </p>
      ) : null}
    </div>
  )
}

function FilaCanal({ c, activo, onAbrir, escribe, hash = false, onEditar, arrastrable = false }) {
  const nuevo = c.no_leidos > 0 && !activo
  const ultimo = c.ultimo ? `${c.ultimo.autor_nombre}: ${conEmojis(c.ultimo.texto)}` : 'Sin mensajes todavía'
  // Lo que antes era la sección "Esperan respuesta" ahora va en el tooltip, sin sacar el chat de su grupo.
  const titulo = c.esperando_desde ? `Espera respuesta · ${haceCuanto(c.esperando_desde)}\n${ultimo}` : ultimo
  return (
    <button
      type="button"
      className={`msj-fila${activo ? ' is-activo' : ''}${nuevo ? ' is-nuevo' : ''}${hash && esCanalWins(c.nombre) ? ' is-wins' : ''}`}
      onClick={() => onAbrir(c.id)}
      title={arrastrable ? `${titulo}\n\nArrastralo a Inactivos para archivarlo` : titulo}
      draggable={arrastrable}
      onDragStart={arrastrable ? (e) => {
        e.dataTransfer.setData('application/x-atv-canal', String(c.id))
        e.dataTransfer.effectAllowed = 'move'
      } : undefined}
    >
      <span className="msj-fila__nombre">
        {hash ? (
          c.bloqueado ? (
            <em className="msj-fila__hash is-candado" aria-label="Bloqueado">
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.6" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            </em>
          ) : <IconoCanal nombre={c.nombre} />
        ) : <Avatar persona={{ tipo: 'cliente', nombre: c.nombre }} size={20} />}
        <span className="msj-fila__texto">{hash ? nombreVisible(c.nombre) : c.nombre}</span>
      </span>
      {escribe ? <span className="msj-fila__escribe" aria-label={`${escribe} está escribiendo`}><i /><i /><i /></span> : null}
      {onEditar && c.puede_administrar ? (
        <span
          role="button"
          tabIndex={0}
          className="msj-fila__editar"
          title="Editar canal"
          aria-label={`Editar #${c.nombre}`}
          onClick={(e) => {
            e.stopPropagation()
            onEditar(c)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.stopPropagation()
              onEditar(c)
            }
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm6.2 1.6-1.3-.3a5 5 0 0 0-.5-1.2l.7-1.1-1.4-1.4-1.1.7a5 5 0 0 0-1.2-.5L9.1 1.8H6.9l-.3 1.3a5 5 0 0 0-1.2.5l-1.1-.7-1.4 1.4.7 1.1a5 5 0 0 0-.5 1.2l-1.3.3v2.2l1.3.3c.1.4.3.8.5 1.2l-.7 1.1 1.4 1.4 1.1-.7c.4.2.8.4 1.2.5l.3 1.3h2.2l.3-1.3c.4-.1.8-.3 1.2-.5l1.1.7 1.4-1.4-.7-1.1c.2-.4.4-.8.5-1.2l1.3-.3z" fill="currentColor" />
          </svg>
        </span>
      ) : null}
      {/* Unread messages in this channel; a leading @ means you were mentioned. */}
      {c.menciones > 0 || nuevo ? (
        <b className="msj-fila__n" aria-label={`${c.no_leidos || c.menciones} sin leer${c.menciones > 0 ? ', te etiquetaron' : ''}`}>
          {c.menciones > 0 ? '@ ' : ''}{(c.no_leidos || c.menciones) > 99 ? '99+' : c.no_leidos || c.menciones}
        </b>
      ) : null}
    </button>
  )
}

function ItemCanal({ c, activo, onAbrir, isEquipo, escribe }) {
  const privado = c.tipo === 'cliente'
  const titulo = privado && isEquipo ? c.cliente?.nombre || c.nombre : privado ? 'Mi canal' : nombreVisible(c.nombre)
  // The client's own channel shows the faces of the team that answers there.
  const delCliente = privado && !isEquipo
  const [equipo, setEquipo] = useState([])
  useEffect(() => {
    if (!delCliente) return undefined
    let vivo = true
    fetchEquipoChat()
      .then((l) => vivo && setEquipo(l || []))
      .catch(() => null)
    return () => {
      vivo = false
    }
  }, [delCliente])
  const caras = delCliente ? ordenarEquipo(equipo, c.ultimo?.de === 'equipo' ? [c.ultimo.autor_nombre] : []) : []
  return (
    <button type="button" className={`msj-item${delCliente ? ' msj-item--equipo' : ''}${activo ? ' is-on' : ''}${c.no_leidos ? ' is-nuevo' : ''}`} onClick={() => onAbrir(c.id)}>
      {privado && isEquipo ? (
        <Avatar persona={{ tipo: 'cliente', nombre: titulo }} size={34} />
      ) : delCliente && caras.length ? (
        <EquipoApilado personas={caras} size={26} />
      ) : (
        <span className={`msj-item__hash${!privado && esCanalWins(c.nombre) ? ' is-wins' : ''}`} aria-hidden="true">
          {privado ? '#' : <IconoCanal nombre={c.nombre} className="msj-item__icono" />}
        </span>
      )}
      <span className="msj-item__txt">
        <span className="msj-item__fila">
          <b>{titulo}</b>
          <time>{c.ultimo ? cuandoCorto(c.ultimo.creado_en) : ''}</time>
        </span>
        <span className="msj-item__sub">
          {escribe ? (
            <em className="is-escribiendo">{isEquipo ? `${escribe.split(' ')[0]} está escribiendo…` : 'escribiendo…'}</em>
          ) : isEquipo && c.esperando_desde ? (
            <em>Espera respuesta · {haceCuanto(c.esperando_desde)}</em>
          ) : c.ultimo ? (
            `${c.ultimo.autor_nombre.split(' ')[0]}: ${conEmojis(c.ultimo.texto)}`
          ) : (
            'Sin mensajes todavía'
          )}
        </span>
      </span>
      {c.no_leidos ? <span className="msj-cuenta">{c.no_leidos > 99 ? '99+' : c.no_leidos}</span> : null}
    </button>
  )
}

// Señas: quienes pagaron la seña y todavía no tienen onboarding. No tienen chat (no tienen mail ni
// clave): son pendientes. Desde acá se arranca su onboarding con la seña ya elegida.
const DIAS_ALERTA = 7
const usd = (n) => `USD ${Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`
const hace = (d) => (d == null ? '' : d === 0 ? 'hoy' : d === 1 ? 'hace 1 día' : `hace ${d} días`)

function SeccionSenas({ senas, abierta, alAlternar, activa, alAbrir, zona, soltando }) {
  // Vacía igual se muestra mientras se arrastra un chat, para poder soltarlo acá.
  if (!senas?.length && !soltando) return null
  const lista = senas || []
  const atrasadas = lista.filter((x) => (x.dias ?? 0) > DIAS_ALERTA).length
  const visibles = abierta ? lista : lista.filter((x) => x.id === activa)
  return (
    <section className={`msj-grupo is-senas${soltando === 'senas' ? ' is-soltar' : ''}`} aria-label="Señas" {...zona}>
      <button type="button" className={`msj-grupo__titulo${abierta ? ' is-abierto' : ''}${!abierta && atrasadas ? ' con-novedades' : ''}`} onClick={alAlternar} aria-expanded={abierta}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M3 2l4 3-4 3z" fill="currentColor" />
        </svg>
        <span>Señas</span>
        <small>{lista.length || ''}</small>
      </button>
      {!lista.length ? <p className="msj-grupo__vacio">Soltalo acá: pasa a Señas</p> : null}
      {visibles.map((x) => (
        <button
          key={x.id}
          type="button"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/x-atv-sena', String(x.id))
            e.dataTransfer.effectAllowed = 'move'
          }}
          className={`msj-fila msj-sena${x.id === activa ? ' is-activo' : ''}${(x.dias ?? 0) > DIAS_ALERTA ? ' is-atrasada' : ''}`}
          onClick={() => alAbrir(x.id)}
          title={`${x.nombre} · ${x.plan || 'sin programa'}${x.monto ? ` · ${usd(x.monto)}` : ''} · seña ${hace(x.dias)}\n\nArrastralo a otro grupo para sacarlo de Señas`}
        >
          <span className="msj-fila__nombre">
            <Avatar persona={{ tipo: 'cliente', nombre: x.nombre }} size={20} />
            <span className="msj-fila__texto">{x.nombre}</span>
          </span>
          <small className="msj-sena__dias">{x.monto ? `${usd(x.monto)} · ` : ''}{hace(x.dias)}</small>
        </button>
      ))}
    </section>
  )
}

function PanelSena({ sena, alHacerOnboarding }) {
  if (!sena) return <div className="msj-vacio">Esa seña ya no está pendiente.</div>
  const atrasada = (sena.dias ?? 0) > DIAS_ALERTA
  return (
    <div className="msj-sena-panel">
      <p className="msj-sena-panel__eyebrow">Seña sin onboarding</p>
      <h2>{sena.nombre}</h2>
      <dl>
        <div><dt>Programa</dt><dd>{sena.plan || '—'}</dd></div>
        {sena.monto ? <div><dt>Seña</dt><dd>{usd(sena.monto)}</dd></div> : null}
        <div><dt>Cobrada</dt><dd className={atrasada ? 'is-atrasada' : ''}>{sena.fecha ? new Date(`${sena.fecha}T00:00:00`).toLocaleDateString('es-AR') : '—'} · {hace(sena.dias)}</dd></div>
      </dl>
      {sena.notas ? (
        <div className="msj-sena-panel__notas">
          <span>Notas de la caja</span>
          <p>{sena.notas}</p>
        </div>
      ) : null}
      <p className="msj-sena-panel__ayuda">Todavía no tiene chat ni acceso: los recibe cuando le hagas el onboarding. Completás su mail real y la modalidad de pago; la seña ya queda elegida.</p>
      <button type="button" className="msj-sena-panel__boton" onClick={alHacerOnboarding}>Hacer onboarding</button>
    </div>
  )
}

// Última vez que el cliente usó el classroom: solo la ve el equipo. Verde hasta 7 días, amarillo hasta 30, rojo después o nunca.
// El panel queda armado aunque esté cerrado: se vuelve a pedir al abrirlo, con cada mensaje nuevo y cada minuto.
function UltimaConexion({ clienteId, abierto, ultimoMensaje }) {
  const [dato, setDato] = useState(undefined)
  useEffect(() => setDato(undefined), [clienteId])
  useEffect(() => {
    if (!abierto) return undefined
    let vivo = true
    const pedir = () => fetchUltimaConexion(clienteId).then((d) => vivo && setDato(d?.ultima ?? null)).catch(() => {})
    pedir()
    const t = setInterval(pedir, 60_000)
    return () => { vivo = false; clearInterval(t) }
  }, [clienteId, abierto, ultimoMensaje])
  if (dato === undefined) return null
  const dias = dato ? (Date.now() - new Date(dato).getTime()) / 86400000 : Infinity
  const nivel = dias <= 7 ? 'is-al-dia' : dias <= 30 ? 'is-tibio' : 'is-frio'
  const fecha = dato ? new Date(dato).toLocaleString('es-AR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null
  return (
    <p className={`msj-panel__conexion ${nivel}`} title={fecha ? `Última conexión: ${fecha}` : 'Nunca entró al classroom'}>
      <i aria-hidden="true" />
      {dato ? `Última conexión ${haceCuanto(dato)}` : 'Nunca entró al classroom'}
    </p>
  )
}

// Datos, contexto y acciones del cliente: un cajón que se abre desde su nombre en el chat.
// Queda armado aunque esté cerrado, así el roadmap y lo que pensó el Tab siguen al día.
function PanelCliente({ item, abierto = false, alCerrar, alVerFicha, llamadaId = null, onLlamadaUsada, onGracia }) {
  const [pedidoRoadmap, setPedidoRoadmap] = useState(0)
  const [contexto, setContexto] = useState(false)
  const cerrarContexto = useCallback(() => setContexto(false), [])
  // Al cambiar de chat, el contexto del cliente anterior se cierra.
  useEffect(() => setContexto(false), [item?.cliente?.id])
  useEffect(() => {
    if (!abierto) return undefined
    const esc = (e) => e.key === 'Escape' && !contexto && alCerrar?.()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [abierto, contexto, alCerrar])
  const cliente = item?.cliente
  if (!cliente) return null
  const vence = cliente.vence ? new Date(`${cliente.vence}T00:00:00`).toLocaleDateString('es-AR') : 'Sin fecha'
  // Vencido: sigue en su grupo, pero el equipo lo ve marcado (él ya no puede entrar).
  const hoy = new Date().toLocaleDateString('en-CA')
  const vencido = Boolean(cliente.vence) && cliente.vence < hoy
  return (
    <>
    <div className={`msj-cajon-fondo${abierto ? ' is-abierto' : ''}`} onClick={alCerrar} aria-hidden="true" />
    <aside className={`msj-panel msj-cajon${abierto ? ' is-abierto' : ''}`} aria-label="Datos del cliente" aria-hidden={!abierto} inert={!abierto}>
      <div className="msj-cajon__cab">
        <p className="msj-seccion">Cliente</p>
        <button type="button" className="msj-cajon__cerrar" onClick={alCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {vencido ? (
        <div className={`msj-panel__vencido${cliente.gracia ? ' is-gracia' : ''}`} role="status">
          <b>Acceso vencido</b>
          <span>
            Desde el {vence}.{' '}
            {cliente.gracia ? 'Igual lo dejamos entrar al classroom.' : 'No puede escribir hasta que se le extienda la fecha o lo dejes entrar.'}
          </span>
          {onGracia ? (
            <label className="msj-panel__gracia">
              <input type="checkbox" checked={Boolean(cliente.gracia)} onChange={(e) => onGracia(cliente.id, e.target.checked)} />
              Dejarlo entrar igual
            </label>
          ) : null}
        </div>
      ) : null}
      {alVerFicha ? (
        <button type="button" className="msj-panel__quien is-link" onClick={() => alVerFicha(cliente.id)} title="Ver su ficha en la carpeta Clientes">
          <Avatar persona={{ tipo: 'cliente', nombre: cliente.nombre }} size={44} />
          <b>{cliente.nombre}</b>
          <small>Ver ficha →</small>
        </button>
      ) : (
        <div className="msj-panel__quien">
          <Avatar persona={{ tipo: 'cliente', nombre: cliente.nombre }} size={44} />
          <b>{cliente.nombre}</b>
        </div>
      )}
      <UltimaConexion clienteId={cliente.id} abierto={abierto} ultimoMensaje={item.ultimo?.creado_en} />
      <dl className="msj-panel__datos">
        <div>
          <dt>Plan</dt>
          <dd>{cliente.plan || '—'}</dd>
        </div>
        <div>
          <dt>Acceso hasta</dt>
          <dd className={vencido ? 'is-vencido' : ''}>{vence}</dd>
        </div>
        <div>
          <dt>Responsable</dt>
          <dd>{cliente.responsable || '—'}</dd>
        </div>
        {item.esperando_desde ? (
          <div>
            <dt>Espera respuesta</dt>
            <dd className="is-alerta">{haceCuanto(item.esperando_desde)}</dd>
          </div>
        ) : null}
      </dl>
      <button type="button" className="msj-panel__contexto" onClick={() => setContexto(true)} title="Qué pasó con este cliente: pendientes, llamadas, roadmaps, wins y chat, antes de tu llamada">
        <span>Ver contexto</span>
        <em>Timeline</em>
      </button>
      <JuanAI canalId={item.id} />
      <AccionesRapidas canalId={item.id} clienteId={cliente.id} cliente={cliente.nombre} plan={cliente.plan} alCrearRoadmap={() => setPedidoRoadmap((n) => n + 1)} />
      <ContextoCliente clienteId={cliente.id} abierto={contexto} alCerrar={cerrarContexto} />
      <RoadmapCliente key={cliente.id} clienteId={cliente.id} canalId={item.id} cliente={cliente.nombre.split(' ')[0]} pedido={pedidoRoadmap} llamadaId={llamadaId} onLlamadaUsada={onLlamadaUsada} />
    </aside>
    </>
  )
}

// "En vivo" con la conexión andando. Si se corta (casi siempre un deploy), un recuadro amarillo de
// mantenimiento; se espera unos segundos para no mostrarlo en cada arranque mientras se conecta.
function EstadoConexion({ conectado }) {
  const [caido, setCaido] = useState(false)
  const [sinInternet, setSinInternet] = useState(!navigator.onLine)
  useEffect(() => {
    if (conectado) {
      setCaido(false)
      return undefined
    }
    const t = setTimeout(() => setCaido(true), 4000)
    return () => clearTimeout(t)
  }, [conectado])
  useEffect(() => {
    const cambio = () => setSinInternet(!navigator.onLine)
    window.addEventListener('online', cambio)
    window.addEventListener('offline', cambio)
    return () => {
      window.removeEventListener('online', cambio)
      window.removeEventListener('offline', cambio)
    }
  }, [])
  if (conectado) return <span className="msj-estado is-on">En vivo</span>
  if (sinInternet) return <span className="msj-estado is-caido">Sin internet</span>
  if (caido) return <span className="msj-estado is-caido">Mantenimiento</span>
  return <span className="msj-estado">Conectando…</span>
}

export default function MensajesPage() {
  const { isEquipo, isAdmin } = useAuth()
  const escritorio = useEscritorio()
  const { suscribir, conectado, canalAbierto, esMio, informarDirectos } = useMensajeria()
  const [params, setParams] = useSearchParams()
  const [canales, setCanales] = useState(null)
  const [error, setError] = useState('')
  // Aparte de `error`: se borra sola cuando la bandeja vuelve a cargar y no tapa una lista que ya está.
  const [errorCarga, setErrorCarga] = useState('')
  const [buscar, setBuscar] = useState('')
  const [buscando, setBuscando] = useState(false) // el buscador se abre desde la lupa
  const [soloNoLeidos, setSoloNoLeidos] = useState(false) // filtro "Todos / No leídos"
  const [perfilAbierto, setPerfilAbierto] = useState(false) // el cajón con datos y acciones del cliente
  const [pensamiento, setPensamiento] = useState(null) // lo que pensó el Tab: el botón "Qué pensó" arriba del chat
  const recarga = useRef(null)
  const { user } = useAuth()
  const [escriben, setEscriben] = useState({})
  // En el escritorio esta página queda armada aunque estés en otra app: ahí no lee ni toca la URL.
  const { pathname } = useLocation()
  const enMensajes = pathname.startsWith('/mensajes')
  const activoUrl = Number(params.get('c')) || null
  const vistaUrl = params.get('v')
  const guardado = useRef({ activo: activoUrl, vista: vistaUrl })
  if (enMensajes) guardado.current = { activo: activoUrl, vista: vistaUrl }
  const activo = enMensajes ? activoUrl : guardado.current.activo
  // Todo el equipo (admin y coach) elige entre la bandeja de clientes y sus alertas.
  // Los mensajes directos viven aparte: se llega con el avión de papel de arriba de la lista (?v=directos),
  // la lista de Mensajes se cierra y una flecha vuelve. Vale para el equipo y para los miembros.
  const vistaPedida = enMensajes ? vistaUrl : guardado.current.vista
  const vista = vistaPedida === 'alertas' || vistaPedida === 'directos' ? vistaPedida : 'bandeja'

  const [senas, setSenas] = useState(null)
  const [senasAbiertas, setSenasAbiertas] = useState(false)
  const [onboardingDe, setOnboardingDe] = useState(null)
  const senaActiva = enMensajes ? Number(params.get('s')) || null : null
  // #seguimiento: la pantalla de Mauri para recordar las clases a nombre de otra cuenta.
  const enSeguimiento = enMensajes && params.get('seg') === '1'
  const [puedeSeguimiento, setPuedeSeguimiento] = useState(false)
  // Nunca dos cargas a la vez: si piden otra mientras tanto, se hace una más al terminar.
  const cargando = useRef(false)
  const otraCarga = useRef(false)
  const cargarRef = useRef(null)
  const reintento = useRef(null)
  const cargar = useCallback(() => {
    if (cargando.current) {
      otraCarga.current = true
      return
    }
    cargando.current = true
    const pedidos = [
      fetchCanales()
        .then((l) => {
          setCanales(ordenarBandeja(l || []))
          setErrorCarga('')
        })
        .catch((err) => {
          setErrorCarga(err.message || 'No se pudieron cargar los canales.')
          clearTimeout(reintento.current)
          reintento.current = setTimeout(() => cargarRef.current(), 5000)
        }),
    ]
    if (isEquipo) pedidos.push(fetchSenas().then(setSenas).catch(() => null))
    Promise.all(pedidos).finally(() => {
      cargando.current = false
      if (otraCarga.current) {
        otraCarga.current = false
        cargarRef.current()
      }
    })
  }, [isEquipo])
  cargarRef.current = cargar
  const canalesRef = useRef(canales)
  canalesRef.current = canales

  useEffect(() => {
    cargar()
    return () => clearTimeout(reintento.current)
  }, [cargar])

  // Un mensaje se suma a su fila acá mismo. Antes cada aviso (y cada "leído" de cualquiera)
  // hacía que todas las pestañas pidieran la bandeja entera: con todos conectados, el servidor
  // no daba abasto. Solo lo que no se puede armar acá recarga, agrupando ráfagas.
  useEffect(
    () =>
      suscribir((ev) => {
        if (ev.tipo === 'mensaje' && canalesRef.current?.some((c) => c.id === ev.mensaje.canal_id)) {
          const m = ev.mensaje
          const opciones = { mio: esMio(m), aLaVista: canalAbierto.current === m.canal_id && !document.hidden }
          setCanales((l) => (l ? conMensaje(l, m, opciones) : l))
          return
        }
        if (ev.tipo === 'leido-propio') {
          setCanales((l) => l && l.map((c) => (c.id === ev.canal_id ? { ...c, no_leidos: 0, menciones: 0 } : c)))
          return
        }
        if (!['mensaje', 'borrado', 'reconectado', 'mencion', 'canal'].includes(ev.tipo)) return
        clearTimeout(recarga.current)
        recarga.current = setTimeout(cargar, 600 + Math.random() * 1500)
      }),
    [suscribir, cargar, esMio, canalAbierto],
  )

  // Por las dudas, la bandeja se confirma con el servidor cada tanto aunque no pase nada raro.
  useEffect(() => {
    if (!conectado) return undefined
    const t = setInterval(cargar, 180000 + Math.random() * 60000)
    return () => clearInterval(t)
  }, [conectado, cargar])

  // "escribiendo…" en la lista de chats, como en WhatsApp: se apaga a los 5 s o cuando llega el mensaje.
  useEffect(
    () =>
      suscribir((ev) => {
        if (ev.tipo === 'escribiendo' && ev.nombre !== user?.nombre) {
          setEscriben((e) => {
            const copia = { ...e }
            if (ev.activo === false) delete copia[ev.canal_id]
            else copia[ev.canal_id] = { nombre: ev.nombre, cuando: Date.now() }
            return copia
          })
        } else if (ev.tipo === 'mensaje') {
          setEscriben((e) => {
            if (!e[ev.mensaje.canal_id]) return e
            const copia = { ...e }
            delete copia[ev.mensaje.canal_id]
            return copia
          })
        }
      }),
    [suscribir, user],
  )

  useEffect(() => {
    if (!Object.keys(escriben).length) return undefined
    const t = setInterval(() => {
      setEscriben((e) => {
        const vigentes = Object.fromEntries(Object.entries(e).filter(([, v]) => Date.now() - v.cuando < 5000))
        return Object.keys(vigentes).length === Object.keys(e).length ? e : vigentes
      })
    }, 1000)
    return () => clearInterval(t)
  }, [escriben])

  // Sin conexión en vivo, la bandeja se refresca sola cada 30 segundos.
  useEffect(() => {
    if (conectado) return undefined
    const t = setInterval(cargar, 30000)
    return () => clearInterval(t)
  }, [conectado, cargar])

  // El cliente entra directo a su canal (una sola vez: si después vuelve a la lista con la flecha, se queda
  // en la lista); en escritorio el equipo abre el primero de la bandeja.
  const yaEntro = useRef(false)
  useEffect(() => {
    if (activo) yaEntro.current = true // entró a un chat (también desde una notificación): ya no se lo lleva solo
    if (!enMensajes || activo || senaActiva || enSeguimiento || !canales?.length) return
    if (!isEquipo) {
      if (yaEntro.current) return
      yaEntro.current = true
      const propio = canales.find((c) => c.tipo === 'cliente')
      if (propio) setParams({ c: String(propio.id) }, { replace: true })
    } else if (vista === 'bandeja' && window.matchMedia('(min-width: 900px)').matches) {
      const primero = canales.find((c) => c.tipo === 'cliente') || canales[0]
      setParams({ c: String(primero.id) }, { replace: true })
    }
  }, [enMensajes, activo, canales, isEquipo, vista, setParams, senaActiva, enSeguimiento])

  const filtrados = useMemo(() => {
    if (!canales) return []
    const q = sinTildes(buscar.trim())
    return canales.filter(
      (c) =>
        (!q || sinTildes(`${c.nombre} ${c.cliente?.nombre || ''}`).includes(q)) &&
        (!soloNoLeidos || c.no_leidos > 0 || c.menciones > 0 || c.id === activo),
    )
  }, [canales, buscar, soloNoLeidos, activo])
  // Buscando o con "No leídos", los grupos se muestran abiertos con lo que quedó.
  const filtrando = Boolean(buscar.trim()) || soloNoLeidos

  const canalesGrupo = filtrados.filter((c) => c.tipo === 'anuncios' || c.tipo === 'grupo')
  // Como en Discord: todo cliente vive en su grupo; lo urgente se ve por el punto y el contador.
  const resto = filtrados.filter((c) => c.tipo === 'cliente')
  const grupos = useMemo(() => (isEquipo ? agrupar(resto) : []), [isEquipo, resto])
  // Chats viejos traídos de Discord, por su categoría ("❌ Canales inactivos 5" → "5"): van dentro de Inactivos.
  const archivos = useMemo(() => {
    const porNumero = new Map()
    for (const c of filtrados) {
      if (c.tipo !== 'archivo') continue
      const n = String(c.archivo || '1')
      if (!porNumero.has(n)) porNumero.set(n, [])
      porNumero.get(n).push(c)
    }
    return [...porNumero.entries()].sort((a, b) => Number(b[0]) - Number(a[0])).map(([n, canales]) => ({ id: `inactivos-${n}`, nombre: `Inactivos ${n}`, canales }))
  }, [filtrados])
  // Como en Discord: los grupos arrancan cerrados; cerrados igual muestran lo que tiene novedades.
  const [abiertos, setAbiertos] = useState([])
  const [creando, setCreando] = useState(false)
  const [editando, setEditando] = useState(null)

  // Si otro borra el canal que estás mirando, salís de él (como en Discord).
  useEffect(
    () =>
      suscribir((ev) => {
        if (ev.tipo === 'canal' && ev.borrado && String(ev.canal_id) === params.get('c')) setParams({})
      }),
    [suscribir, params, setParams],
  )
  const alternarGrupo = (id) => setAbiertos((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  // Arrastrar un chat a "Inactivos" lo archiva; a "Pausa" le corta el acceso al cliente (solo lee su
  // canal); soltarlo en cualquier otro grupo lo devuelve a la normalidad.
  const [soltandoEn, setSoltandoEn] = useState(null)
  // Arrastrando un chat cerca del borde de arriba o de abajo, la barra se desplaza sola (pedido de Mauri):
  // así se llega a Pausa, Vencidos o Inactivos aunque estén fuera de la vista. Con refs y rAF, sin re-render.
  const lateral = useRef(null)
  const desplazar = useRef({ vel: 0, cuadro: 0, ultimo: 0 })
  const frenarDesplazamiento = useCallback(() => {
    desplazar.current.vel = 0
    cancelAnimationFrame(desplazar.current.cuadro)
    desplazar.current.cuadro = 0
  }, [])
  const alArrastrarEnLateral = useCallback((e) => {
    const el = lateral.current
    if (!el || (!e.dataTransfer.types.includes('application/x-atv-canal') && !e.dataTransfer.types.includes('application/x-atv-sena'))) return
    const r = el.getBoundingClientRect()
    const borde = Math.min(90, r.height / 4)
    const y = e.clientY
    const vel = y < r.top + borde ? -Math.ceil(((r.top + borde - y) / borde) * 22) : y > r.bottom - borde ? Math.ceil(((y - (r.bottom - borde)) / borde) * 22) : 0
    desplazar.current.vel = vel
    desplazar.current.ultimo = performance.now()
    if (!vel || desplazar.current.cuadro) return
    const paso = () => {
      const v = desplazar.current.vel
      // El navegador manda dragover todo el tiempo mientras se arrastra; si dejan de llegar (se fue de la ventana), se frena.
      if (!v || !lateral.current || performance.now() - desplazar.current.ultimo > 300) {
        desplazar.current.vel = 0
        desplazar.current.cuadro = 0
        return
      }
      lateral.current.scrollTop += v
      desplazar.current.cuadro = requestAnimationFrame(paso)
    }
    desplazar.current.cuadro = requestAnimationFrame(paso)
  }, [])
  // Mientras se arrastra un chat, Señas se muestra aunque esté vacía (para poder soltarlo ahí).
  const [arrastrando, setArrastrando] = useState(false)
  useEffect(() => {
    const empieza = (e) => e.dataTransfer?.types?.includes('application/x-atv-canal') && setArrastrando(true)
    const termina = () => setArrastrando(false)
    document.addEventListener('dragstart', empieza)
    document.addEventListener('dragend', termina)
    document.addEventListener('drop', termina)
    return () => {
      document.removeEventListener('dragstart', empieza)
      document.removeEventListener('dragend', termina)
      document.removeEventListener('drop', termina)
    }
  }, [])
  useEffect(() => {
    document.addEventListener('dragend', frenarDesplazamiento)
    document.addEventListener('drop', frenarDesplazamiento)
    return () => {
      document.removeEventListener('dragend', frenarDesplazamiento)
      document.removeEventListener('drop', frenarDesplazamiento)
      frenarDesplazamiento()
    }
  }, [frenarDesplazamiento])
  const [cambioPlan, setCambioPlan] = useState(null) // { canal, grupo }: se confirma antes de tocar la ficha
  // Casilla del panel derecho: el cliente vencido entra igual (se ve al instante, si falla vuelve atrás).
  async function cambiarGracia(clienteId, permitir) {
    const tocar = (valor) => setCanales((l) => l.map((c) => (c.cliente?.id === clienteId ? { ...c, cliente: { ...c.cliente, gracia: valor } } : c)))
    tocar(permitir)
    try {
      await marcarGracia(clienteId, permitir)
    } catch (err) {
      tocar(!permitir)
      setError(err.message || 'No se pudo cambiar el acceso.')
    }
  }

  async function soltar(e, grupoId) {
    e.preventDefault()
    setSoltandoEn(null)
    // Una seña soltada en cualquier otro grupo sale de Señas y va al grupo de su plan.
    const senaId = Number(e.dataTransfer.getData('application/x-atv-sena'))
    if (senaId) {
      if (grupoId === 'senas') return
      try {
        await marcarSena(senaId, false)
        cargar()
      } catch (err) {
        setError(err.message || 'No se pudo sacar de Señas.')
      }
      return
    }
    const id = Number(e.dataTransfer.getData('application/x-atv-canal'))
    const canal = canales?.find((c) => c.id === id)
    if (!canal) return
    // Un chat soltado en Señas va a Señas (a mano): sale de su grupo.
    if (grupoId === 'senas') {
      if (!canal.cliente) return
      setCanales((l) => l.filter((c) => c.id !== id))
      try {
        await marcarSena(canal.cliente.id, true)
      } catch (err) {
        setError(err.message || 'No se pudo pasar a Señas.')
      }
      cargar()
      return
    }
    // Soltarlo en el grupo de otro plan le cambia el plan en la ficha (y lo que puede ver): se pregunta antes.
    const grupo = GRUPOS.find((g) => g.id === grupoId)
    if (grupo && canal.cliente && !grupo.planes.includes((canal.cliente.plan || '').toLowerCase())) {
      setCambioPlan({ canal, grupo })
      return
    }
    const pausa = grupoId === 'pausa'
    const inactivo = grupoId === 'inactivos'
    const vencido = grupoId === 'vencidos'
    if (Boolean(canal.pausa) === pausa && Boolean(canal.inactivo) === inactivo && Boolean(canal.vencido) === vencido) return
    const antes = { pausa: Boolean(canal.pausa), inactivo: Boolean(canal.inactivo), vencido: Boolean(canal.vencido) }
    setCanales((l) => l.map((c) => (c.id === id ? { ...c, pausa, inactivo, vencido } : c)))
    try {
      // Primero se apaga el grupo de antes y después se prende el nuevo (el servidor deja uno solo).
      if (antes.pausa && !pausa) await marcarPausa(id, false)
      if (antes.inactivo && !inactivo) await marcarInactivo(id, false)
      if (antes.vencido && !vencido) await marcarVencido(id, false)
      if (pausa && !antes.pausa) await marcarPausa(id, true)
      if (inactivo && !antes.inactivo) await marcarInactivo(id, true)
      if (vencido && !antes.vencido) await marcarVencido(id, true)
    } catch (err) {
      setCanales((l) => l.map((c) => (c.id === id ? { ...c, ...antes } : c)))
      setError(err.message || 'No se pudo mover el chat.')
    }
  }
  async function confirmarPlan() {
    const { canal, grupo } = cambioPlan
    setCambioPlan(null)
    const plan = grupo.planes[0]
    const antes = { pausa: canal.pausa, inactivo: canal.inactivo, vencido: canal.vencido, cliente: canal.cliente }
    setCanales((l) => l.map((c) => (c.id === canal.id ? { ...c, pausa: false, inactivo: false, vencido: false, cliente: { ...c.cliente, plan } } : c)))
    try {
      await cambiarPlan(canal.id, plan)
    } catch (err) {
      setCanales((l) => l.map((c) => (c.id === canal.id ? { ...c, ...antes } : c)))
      setError(err.message || 'No se pudo cambiar el plan.')
    }
  }
  const zonaDeSoltar = (grupoId) => ({
    onDragOver: (e) => {
      if (!e.dataTransfer.types.includes('application/x-atv-canal') && !e.dataTransfer.types.includes('application/x-atv-sena')) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (soltandoEn !== grupoId) setSoltandoEn(grupoId)
    },
    onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setSoltandoEn(null),
    onDrop: (e) => soltar(e, grupoId),
  })
  const item = canales?.find((c) => c.id === activo)
  // Migas del encabezado: el chat abierto va como último nivel ("ATV › Mensajes › Alan Klein").
  const nombreChat = !item
    ? null
    : item.tipo === 'cliente'
      ? isEquipo ? item.cliente?.nombre || item.nombre : 'Mi canal'
      : item.tipo === 'grupo' || item.tipo === 'anuncios'
        ? `#${nombreVisible(item.nombre)}`
        : item.nombre
  useEffect(() => {
    ponerMigas(nombreChat ? [{ label: nombreChat }] : [])
    return () => ponerMigas([])
  }, [nombreChat])
  // Lo que se puede nombrar con "#": los chats de clientes por su slug y los canales de la comunidad por su nombre sin
  // emoji ni tildes ("👋︙presentación" → presentacion). Estos últimos solo se vuelven link con el "#" adelante.
  const porSlug = useMemo(() => {
    const mapa = new Map((canales || []).filter((c) => c.cliente?.slug).map((c) => [c.cliente.slug, { id: c.id, nombre: c.nombre }]))
    for (const c of canales || []) {
      if (c.tipo !== 'grupo' && c.tipo !== 'anuncios') continue
      // El nombre tal cual, sin el emoji ni el separador: "presentación" (la clave va sin tildes para encontrarlo igual).
      const etiqueta = c.nombre.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '').trim().replace(/\s+/g, '-')
      const slug = normal(etiqueta)
      if (slug && !mapa.has(slug)) mapa.set(slug, { id: c.id, nombre: c.nombre, etiqueta, comunidad: true })
    }
    return mapa
  }, [canales])
  // Al pasar de vista (chats, alertas, directos) la búsqueda arranca vacía: si no, quedaría filtrando
  // una lista donde la lupa no está.
  useEffect(() => {
    setBuscar('')
    setBuscando(false)
  }, [vista])
  const cerrarPerfil = useCallback(() => setPerfilAbierto(false), [])
  // Al cambiar de chat, el cajón del cliente anterior se cierra.
  useEffect(() => setPerfilAbierto(false), [activo])
  const abrir = (id) => setParams(vista === 'bandeja' ? { c: String(id) } : { v: vista, c: String(id) })
  const cambiarVista = (v) => setParams(v === 'bandeja' ? {} : { v })

  // Un grupo de clientes de la bandeja (por plan, o Inactivos), con su zona para soltar chats.
  // Una carpeta dentro de Inactivos: "Del classroom" o "Inactivos N" de Discord.
  const subcarpeta = (sc, arrastrable) => {
    const abierta = filtrando || abiertos.includes(sc.id)
    const visibles = abierta ? sc.canales : sc.canales.filter((c) => c.id === activo)
    return (
      <div key={sc.id} className="msj-subgrupo">
        <button type="button" className={`msj-subgrupo__titulo${abierta ? ' is-abierto' : ''}`} onClick={() => alternarGrupo(sc.id)} aria-expanded={abierta}>
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M3 2l4 3-4 3z" fill="currentColor" />
          </svg>
          <span>{sc.nombre}</span>
          <small>{sc.canales.length || ''}</small>
        </button>
        {visibles.map((c) => (
          <FilaCanal key={c.id} c={c} activo={c.id === activo} onAbrir={abrir} escribe={escriben[c.id]?.nombre} hash={!arrastrable} arrastrable={arrastrable} />
        ))}
      </div>
    )
  }

  const grupoDe = (g) => {
    const abierto = filtrando || abiertos.includes(g.id)
    const conArchivo = g.id === 'inactivos' && archivos.length > 0
    const visibles = abierto ? g.canales : g.canales.filter((c) => c.id === activo || c.no_leidos > 0 || c.menciones > 0 || escriben[c.id])
    const novedades = g.canales.filter((c) => c.no_leidos > 0).length
    const total = g.canales.length + (conArchivo ? archivos.reduce((n, a) => n + a.canales.length, 0) : 0)
    return (
      <section key={g.id} className={`msj-grupo${g.id === 'inactivos' ? ' is-inactivos' : ''}${g.id === 'pausa' ? ' is-pausa' : ''}${g.id === 'vencidos' ? ' is-vencidos' : ''}${soltandoEn === g.id ? ' is-soltar' : ''}`} aria-label={g.nombre} {...zonaDeSoltar(g.id)}>
        <button type="button" className={`msj-grupo__titulo${abierto ? ' is-abierto' : ''}${novedades ? ' con-novedades' : ''}`} onClick={() => alternarGrupo(g.id)} aria-expanded={abierto}>
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M3 2l4 3-4 3z" fill="currentColor" />
          </svg>
          <span>{g.nombre}</span>
          {novedades ? <i className="msj-grupo__punto" aria-label={`${novedades} con mensajes sin leer`} /> : null}
          <small>{total || ''}</small>
        </button>
        {conArchivo ? (
          abierto ? (
            <>
              {g.canales.length ? subcarpeta({ id: 'inactivos-classroom', nombre: 'Del classroom', canales: g.canales }, true) : null}
              {archivos.map((a) => subcarpeta(a, false))}
            </>
          ) : (
            [...visibles, ...archivos.flatMap((a) => a.canales.filter((c) => c.id === activo))].map((c) => (
              <FilaCanal key={c.id} c={c} activo={c.id === activo} onAbrir={abrir} escribe={escriben[c.id]?.nombre} arrastrable={c.tipo !== 'archivo'} hash={c.tipo === 'archivo'} />
            ))
          )
        ) : visibles.map((c) => (
          <FilaCanal key={c.id} c={c} activo={c.id === activo} onAbrir={abrir} escribe={escriben[c.id]?.nombre} arrastrable />
        ))}
        {g.id === 'inactivos' && !g.canales.length && soltandoEn === g.id ? <p className="msj-grupo__vacio">Soltalo acá: queda inactivo y solo va a poder leer su canal</p> : null}
        {g.id === 'pausa' && !g.canales.length && soltandoEn === g.id ? <p className="msj-grupo__vacio">Soltalo acá: solo va a poder leer su canal</p> : null}
        {g.id === 'vencidos' && !g.canales.length && soltandoEn === g.id ? <p className="msj-grupo__vacio">Soltalo acá: se ordena con los vencidos</p> : null}
      </section>
    )
  }

  const abrirSena = (id) => setParams({ s: String(id) })
  const seccionSenas = isEquipo && !soloNoLeidos ? (
    <SeccionSenas key="senas" senas={buscar.trim() ? senas?.filter((x) => sinTildes(x.nombre).includes(sinTildes(buscar.trim()))) : senas} abierta={senasAbiertas || Boolean(buscar.trim())} alAlternar={() => setSenasAbiertas((a) => !a)} activa={senaActiva} alAbrir={abrirSena} zona={zonaDeSoltar('senas')} soltando={arrastrando ? soltandoEn || 'algo' : null} />
  ) : null
  const sena = senas?.find((x) => x.id === senaActiva)

  // Mensajes directos entre el equipo, como en Discord: cada persona con su punto de sin leer.
  const [delEquipo, setDelEquipo] = useState([])
  useEffect(() => {
    if (isEquipo) fetchEquipoChat().then((l) => setDelEquipo(l || [])).catch(() => null)
  }, [isEquipo])
  useEffect(() => {
    if (!isEquipo) return undefined
    // Si falla (por ejemplo, la página se recargó sola en un deploy con el servidor todavía arrancando) se reintenta:
    // con un solo intento #seguimiento desaparecía hasta recargar (Mauri, 01-12-2026).
    let vivo = true
    let espera = null
    const pedir = (intento = 0) =>
      fetchAccesoSeguimiento()
        .then((r) => vivo && setPuedeSeguimiento(Boolean(r?.puede)))
        .catch(() => {
          if (vivo && intento < 6) espera = setTimeout(() => pedir(intento + 1), 5000 * (intento + 1))
        })
    pedir()
    return () => {
      vivo = false
      clearTimeout(espera)
    }
  }, [isEquipo])
  const directos = (canales || []).filter((c) => c.tipo === 'directo')
  const personas = delEquipo
    .filter((m) => m.id !== user?.usuario_id)
    .map((m) => ({ ...m, canal: directos.find((c) => c.con?.id === m.id) || null }))
    .filter((m) => !buscar.trim() || sinTildes(m.nombre).includes(sinTildes(buscar.trim())))
    .filter((m) => !soloNoLeidos || vista === 'directos' || (m.canal && (m.canal.no_leidos > 0 || m.canal.id === activo)))
    .sort((x, y) => (y.canal?.ultimo?.creado_en || '').localeCompare(x.canal?.ultimo?.creado_en || '') || x.nombre.localeCompare(y.nombre))
  async function abrirCon(persona) {
    if (persona.canal) return abrir(persona.canal.id)
    try {
      const d = await abrirDirecto(persona.id)
      cargar()
      abrir(d.id)
    } catch (err) {
      setError(err.message || 'No se pudo abrir el mensaje directo.')
    }
  }
  // Cerrada como los grupos de planes: cerrada muestra solo lo que tiene novedades (o el que tenés abierto).
  const directosAbiertos = vista === 'directos' || filtrando || abiertos.includes('directos')
  const personasVisibles = directosAbiertos
    ? personas
    : personas.filter((p) => p.canal && (p.canal.id === activo || p.canal.no_leidos > 0 || escriben[p.canal.id]))
  // Privados del equipo con clientes (dm): van en la misma sección, como en Discord.
  const conClientes = (canales || [])
    .filter((c) => c.tipo === 'dm' && (!buscar.trim() || sinTildes(c.nombre).includes(sinTildes(buscar.trim()))))
    .filter((c) => !soloNoLeidos || vista === 'directos' || c.no_leidos > 0 || c.id === activo)
    .sort((x, y) => (y.ultimo?.creado_en || '').localeCompare(x.ultimo?.creado_en || ''))
  const conClientesVisibles = directosAbiertos ? conClientes : conClientes.filter((c) => c.id === activo || c.no_leidos > 0 || escriben[c.id])
  // Directos sin leer, contados sobre todos los canales (sin el filtro ni la búsqueda de la barra).
  const directosNuevos = (canales || []).filter((c) => (c.tipo === 'directo' || c.tipo === 'dm') && c.no_leidos > 0).length
  // El punto del avión de papel: chats directos con algo sin leer (del miembro, también sus privados con otros clientes).
  const directosConNuevos = isEquipo
    ? directosNuevos
    : (canales || []).filter((c) => (c.tipo === 'privado' || c.tipo === 'dm') && c.no_leidos > 0).length
  useEffect(() => {
    if (isEquipo) informarDirectos(directosNuevos)
  }, [isEquipo, directosNuevos, informarDirectos])
  async function escribirACliente(clienteId) {
    const ya = conClientes.find((c) => c.con?.id === clienteId) || (canales || []).find((c) => c.tipo === 'dm' && c.con?.id === clienteId)
    if (ya) return abrir(ya.id)
    try {
      const d = await abrirDm(clienteId)
      cargar()
      abrir(d.id)
    } catch (err) {
      setError(err.message || 'No se pudo abrir el mensaje privado.')
    }
  }
  const seccionDirectos =
    isEquipo && personas.length ? (
      <section className="msj-grupo msj-directos" aria-label="Mensajes directos">
        {vista === 'directos' && personasVisibles.length && conClientesVisibles.length ? <p className="msj-directos__rotulo">Equipo</p> : null}
        {personasVisibles.map((p) => {
          const nuevo = p.canal && p.canal.no_leidos > 0 && p.canal.id !== activo
          return (
            <button
              key={p.id}
              type="button"
              className={`msj-fila msj-fila--persona${p.canal && p.canal.id === activo ? ' is-activo' : ''}${nuevo ? ' is-nuevo' : ''}`}
              onClick={() => abrirCon(p)}
              title={p.canal?.ultimo ? `${p.canal.ultimo.autor_nombre}: ${p.canal.ultimo.texto}` : `Escribile a ${p.nombre}`}
            >
              {nuevo ? <i className="msj-fila__punto" aria-label="Mensajes sin leer" /> : null}
              <Avatar persona={{ tipo: 'equipo', nombre: p.nombre, foto_url: p.foto_url }} size={20} />
              <span className="msj-fila__nombre">{p.nombre}</span>
              {p.canal && escriben[p.canal.id] ? <span className="msj-fila__escribe" aria-label={`${p.nombre} está escribiendo`}><i /><i /><i /></span> : null}
            </button>
          )
        })}
        {vista === 'directos' && personasVisibles.length && conClientesVisibles.length ? <p className="msj-directos__rotulo">Clientes</p> : null}
        {conClientesVisibles.map((c) => {
          const nuevo = c.no_leidos > 0 && c.id !== activo
          return (
            <button
              key={c.id}
              type="button"
              className={`msj-fila msj-fila--persona${c.id === activo ? ' is-activo' : ''}${nuevo ? ' is-nuevo' : ''}`}
              onClick={() => abrir(c.id)}
              title={c.ultimo ? `${c.ultimo.autor_nombre}: ${c.ultimo.texto}` : `Escribile a ${c.nombre}`}
            >
              {nuevo ? <i className="msj-fila__punto" aria-label="Mensajes sin leer" /> : null}
              <Avatar persona={{ tipo: 'cliente', nombre: c.nombre, foto_url: c.con?.foto_url }} size={20} />
              <span className="msj-fila__nombre">{c.nombre}</span>
              {escriben[c.id] ? <span className="msj-fila__escribe" aria-label={`${c.nombre} está escribiendo`}><i /><i /><i /></span> : null}
            </button>
          )
        })}
      </section>
    ) : null

  // Privados entre clientes: cada cliente le escribe a otro. Los ven solo ellos dos.
  // Del lado del cliente también van acá los privados que le abrió alguien del equipo (dm).
  const privados = (canales || []).filter((c) => (c.tipo === 'privado' || c.tipo === 'dm') && (!buscar.trim() || sinTildes(c.nombre).includes(sinTildes(buscar.trim()))))
  async function escribirA(cliente) {
    const ya = privados.find((c) => c.tipo === 'privado' && c.con?.id === cliente.id)
    if (ya) return abrir(ya.id)
    try {
      const d = await abrirPrivado(cliente.id)
      cargar()
      abrir(d.id)
    } catch (err) {
      setError(err.message || 'No se pudo abrir el chat.')
    }
  }
  // Lo que ofrece la tarjeta de perfil al tocar a alguien en un chat: al equipo, escribirle por privado o abrir
  // el chat de ese cliente; a un cliente, su privado con otro cliente (al equipo no se le escribe por privado).
  function perfilDe(a) {
    // Lo traído del Discord de alguien sin cuenta ni ficha (id 0) no tiene a quién escribirle.
    if (!a || !a.id) return null
    if (isEquipo) {
      if (a.tipo === 'equipo') {
        if (a.id === user?.usuario_id) return null
        return { acciones: [{ texto: 'Enviar mensaje', hacer: () => abrirCon(personas.find((p) => p.id === a.id) || { id: a.id, canal: directos.find((c) => c.con?.id === a.id) || null }) }] }
      }
      const c = (canales || []).find((x) => x.tipo === 'cliente' && x.cliente?.id === a.id)
      const plan = c?.cliente?.plan ? `Cliente · ${c.cliente.plan}` : null
      return {
        detalle: a.miembro && c ? `Equipo de ${c.cliente.nombre}` : plan,
        acciones: [
          { texto: 'Enviar mensaje', hacer: () => escribirACliente(a.id) },
          ...(c ? [{ texto: 'Abrir su chat', hacer: () => abrir(c.id), secundaria: true }] : []),
        ],
      }
    }
    if (a.tipo === 'cliente' && a.id !== user?.usuario_id && !user?.pausa) return { acciones: [{ texto: 'Enviar mensaje', hacer: () => escribirA({ id: a.id }) }] }
    // Al equipo el cliente no le abre privados; si alguien del equipo ya le escribió, lo lleva a ese chat.
    const dm = a.tipo === 'equipo' ? (canales || []).find((x) => x.tipo === 'dm' && x.con?.id === a.id) : null
    return dm ? { acciones: [{ texto: 'Enviar mensaje', hacer: () => abrir(dm.id) }] } : null
  }

  const seccionPrivados =
    !isEquipo && !user?.pausa ? (
      <section className="msj-grupo msj-directos" aria-label="Mensajes directos">
        {privados.length ? null : (
          <p className="msj-grupo__vacio">Todavía no tenés mensajes directos. Buscá a otro cliente de ATV para escribirle.</p>
        )}
        {privados.map((c) => {
          const nuevo = c.no_leidos > 0 && c.id !== activo
          return (
            <button
              key={c.id}
              type="button"
              className={`msj-fila msj-fila--persona${c.id === activo ? ' is-activo' : ''}${nuevo ? ' is-nuevo' : ''}`}
              onClick={() => abrir(c.id)}
              title={c.ultimo ? `${c.ultimo.autor_nombre}: ${c.ultimo.texto}` : `Escribile a ${c.nombre}`}
            >
              {nuevo ? <i className="msj-fila__punto" aria-label="Mensajes sin leer" /> : null}
              <Avatar persona={{ tipo: c.con?.tipo === 'equipo' ? 'equipo' : 'cliente', nombre: c.nombre, foto_url: c.con?.foto_url }} size={20} />
              <span className="msj-fila__nombre">{c.nombre}</span>
              {escriben[c.id] ? <span className="msj-fila__escribe" aria-label={`${c.nombre} está escribiendo`}><i /><i /><i /></span> : null}
            </button>
          )
        })}
        <BuscarCliente onElegir={escribirA} />
      </section>
    ) : null

  // Como en Discord, un admin acomoda los canales manteniéndolos apretados y arrastrándolos.
  const [moviendoCanal, setMoviendoCanal] = useState(null)
  const [soltarCanal, setSoltarCanal] = useState(null) // { id, lado: 'arriba' | 'abajo' }
  async function soltarOrden(e, destino) {
    e.preventDefault()
    const origen = Number(e.dataTransfer.getData('application/x-atv-orden'))
    const lado = soltarCanal?.lado
    setMoviendoCanal(null)
    setSoltarCanal(null)
    if (!origen || origen === destino) return
    const ids = canalesGrupo.map((c) => c.id).filter((id) => id !== origen)
    ids.splice(ids.indexOf(destino) + (lado === 'abajo' ? 1 : 0), 0, origen)
    const pos = new Map(ids.map((id, i) => [id, i]))
    const esGrupo = (c) => pos.has(c.id)
    setCanales((prev) => {
      const ordenados = prev.filter(esGrupo).sort((x, y) => pos.get(x.id) - pos.get(y.id))
      let k = 0
      return prev.map((c) => (esGrupo(c) ? ordenados[k++] : c))
    })
    try {
      await ordenarCanales(ids)
    } catch (err) {
      setError(err.message || 'No se pudo guardar el orden.')
      cargar()
    }
  }

  // Canales grupales (y anuncios), arriba de todo como en Discord. El equipo los crea con el +.
  const seccionCanales =
    canales && (isEquipo || canalesGrupo.length) ? (
      <section className="msj-grupo" aria-label="Canales">
        <div className="msj-grupo__titulo is-abierto is-fijo">
          <span>Canales</span>
          {isEquipo ? (
            <button type="button" className="msj-grupo__mas" onClick={() => setCreando(true)} aria-label="Crear canal" title="Crear canal">
              +
            </button>
          ) : null}
        </div>
        {canalesGrupo.map((c) => (
          <div
            key={c.id}
            className={`msj-orden${moviendoCanal === c.id ? ' is-moviendo' : ''}${soltarCanal?.id === c.id ? ` is-soltar-${soltarCanal.lado}` : ''}`}
            draggable={isAdmin && canalesGrupo.length > 1}
            onDragStart={(e) => {
              e.dataTransfer.setData('application/x-atv-orden', String(c.id))
              e.dataTransfer.effectAllowed = 'move'
              setMoviendoCanal(c.id)
            }}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes('application/x-atv-orden')) return
              e.preventDefault()
              const r = e.currentTarget.getBoundingClientRect()
              const lado = e.clientY < r.top + r.height / 2 ? 'arriba' : 'abajo'
              if (soltarCanal?.id !== c.id || soltarCanal?.lado !== lado) setSoltarCanal({ id: c.id, lado })
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSoltarCanal(null)}
            onDrop={(e) => soltarOrden(e, c.id)}
            onDragEnd={() => {
              setMoviendoCanal(null)
              setSoltarCanal(null)
            }}
          >
            <FilaCanal c={c} activo={c.id === activo} onAbrir={abrir} escribe={escriben[c.id]?.nombre} hash onEditar={setEditando} />
          </div>
        ))}
        {puedeSeguimiento ? (
          <button type="button" className={`msj-fila${enSeguimiento ? ' is-activo' : ''}`} onClick={() => setParams({ seg: '1' })} title="Recordar las clases a nombre de otra cuenta">
            <span className="msj-fila__nombre"><IconoCanal nombre="seguimiento" /><span className="msj-fila__texto">seguimiento</span></span>
          </button>
        ) : null}
        {isEquipo && !canalesGrupo.length ? <p className="msj-grupo__vacio">Todavía no hay canales. Creá uno con el +.</p> : null}
      </section>
    ) : null

  return (
    <div className={`app-shell msj-root${isEquipo ? ' is-mac' : ''}`}>
      <AppHeader />
      <NotificacionesCartel />
      <div className={`msj-layout${activo || senaActiva || enSeguimiento ? ' ver-conv' : ' ver-lista'}`}>
        <aside
          className="msj-lateral"
          aria-label="Canales"
          ref={lateral}
          onDragOverCapture={alArrastrarEnLateral}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && frenarDesplazamiento()}
        >
          <div className="msj-lateral__head">
            <div className="msj-lateral__marca">
              {vista === 'directos' ? (
                <button type="button" className="msj-lateral__volver" onClick={() => cambiarVista('bandeja')} aria-label="Volver a los chats" title="Volver a los chats">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
              ) : null}
              <h1>{vista === 'alertas' ? 'Mis alertas' : vista === 'directos' ? 'Mensajes directos' : 'Mensajes'}</h1>
              {vista === 'directos' ? null : <EstadoConexion conectado={conectado} />}
            </div>
            {vista !== 'directos' ? (
              <div className="msj-lateral__acciones">
                <button
                  type="button"
                  className="msj-lateral__directos"
                  onClick={() => cambiarVista('directos')}
                  title={directosConNuevos ? `Mensajes directos · ${directosConNuevos} sin leer` : 'Mensajes directos'}
                  aria-label={directosConNuevos ? `Mensajes directos, ${directosConNuevos} sin leer` : 'Mensajes directos'}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4z" /></svg>
                  {directosConNuevos ? <i className="msj-lateral__punto" aria-hidden="true" /> : null}
                </button>
                {/* Los miembros: las alertas de la app (cierre de mes pendiente). El equipo tiene "Mis alertas". */}
                {!isEquipo ? <CampanaAlertas /> : null}
                {vista === 'bandeja' && isEquipo ? (
                  <button
                    type="button"
                    className={buscando || buscar ? 'is-on' : ''}
                    aria-pressed={buscando || Boolean(buscar)}
                    onClick={() => {
                      if (buscando) setBuscar('')
                      setBuscando((b) => !b)
                    }}
                    title="Buscar cliente"
                    aria-label="Buscar cliente"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  </button>
                ) : null}
                {isEquipo ? (
                <button
                  type="button"
                  className={vista === 'alertas' ? 'is-on' : ''}
                  aria-pressed={vista === 'alertas'}
                  onClick={() => cambiarVista(vista === 'alertas' ? 'bandeja' : 'alertas')}
                  title={vista === 'alertas' ? 'Volver a los chats' : 'Mis alertas'}
                  aria-label={vista === 'alertas' ? 'Volver a los chats' : 'Mis alertas'}
                >
                  {vista === 'alertas' ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v10H8l-4 3z" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                  )}
                </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {vista === 'alertas' ? <Alertas activo={activo} onAbrir={abrir} /> : null}
          {vista === 'directos' && isEquipo ? (
            seccionDirectos || <p className="msj-grupo__vacio">Todavía no hay nadie del equipo para escribirle.</p>
          ) : null}
          {vista === 'directos' && !isEquipo ? (
            seccionPrivados || <p className="msj-grupo__vacio">Tu cuenta está en pausa: los mensajes directos vuelven cuando se reactive.</p>
          ) : null}
          {vista === 'bandeja' && isEquipo && (buscando || buscar) ? (
            <input
              className="msj-buscar"
              type="search"
              placeholder="Buscar cliente"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setBuscar('')
                  setBuscando(false)
                }
              }}
              aria-label="Buscar cliente"
              autoFocus
            />
          ) : null}
          {vista === 'bandeja' && isEquipo ? (
            <div className="msj-filtro" role="group" aria-label="Filtrar chats">
              <button type="button" className={!soloNoLeidos ? 'is-on' : ''} aria-pressed={!soloNoLeidos} onClick={() => setSoloNoLeidos(false)}>
                Todos
              </button>
              <button type="button" className={soloNoLeidos ? 'is-on' : ''} aria-pressed={soloNoLeidos} onClick={() => setSoloNoLeidos(true)}>
                <i aria-hidden="true" />
                No leídos
              </button>
            </div>
          ) : null}
          {vista === 'bandeja' ? (
          <>
          {error || (!canales && errorCarga) ? <p className="msj-error">{error || errorCarga}</p> : null}
          {cambioPlan ? (
            <Alerta
              titulo={`¿Pasar a ${cambioPlan.canal.cliente.nombre || cambioPlan.canal.nombre} a ${cambioPlan.grupo.nombre}?`}
              texto={`Le cambia el plan en su ficha (de ${GRUPOS.find((g) => g.planes.includes((cambioPlan.canal.cliente.plan || '').toLowerCase()))?.nombre || 'sin plan'} a ${cambioPlan.grupo.nombre}) y con eso lo que puede ver en el classroom.`}
              confirmar="Cambiar plan"
              onConfirmar={confirmarPlan}
              onCancelar={() => setCambioPlan(null)}
            />
          ) : null}
          {!canales ? <p className="msj-vacio">Cargando…</p> : null}

          {/* The client's channel with the team is what matters most: it goes first, above the community. */}
          {!isEquipo && resto.length ? (
            <div className="msj-tu-equipo">
              <p className="msj-seccion">Tu equipo de ATV</p>
              {resto.map((c) => (
                <ItemCanal key={c.id} c={c} activo={c.id === activo} onAbrir={abrir} isEquipo={isEquipo} escribe={escriben[c.id]?.nombre} />
              ))}
            </div>
          ) : null}

          {seccionCanales}

          {isEquipo
            ? grupos.flatMap((g) => (g.id === 'inactivos' ? [seccionSenas, grupoDe(g)] : [grupoDe(g)]))
            : null}

          </>
          ) : null}
          {editando ? (
            <NuevoCanal
              canal={editando}
              onCerrar={() => setEditando(null)}
              onCreado={() => {
                setEditando(null)
                cargar()
              }}
              onBorrado={(c) => {
                setEditando(null)
                if (activo === c.id) setParams({})
                cargar()
              }}
            />
          ) : null}
          {creando ? (
            <NuevoCanal
              onCerrar={() => setCreando(false)}
              onCreado={(c) => {
                setCreando(false)
                cargar()
                abrir(c.id)
              }}
            />
          ) : null}
        </aside>

        <main className="msj-centro">
          {enSeguimiento && puedeSeguimiento ? (
            <Seguimiento onVolver={() => setParams({})} />
          ) : senaActiva && isEquipo ? (
            <PanelSena sena={sena} alHacerOnboarding={() => setOnboardingDe(sena)} />
          ) : activo && item?.bloqueado ? (
            <CanalBloqueado item={item} />
          ) : activo ? (
            <Conversacion key={activo} canalId={activo} item={item} oculta={!enMensajes} canales={porSlug} perfilDe={perfilDe} onAbrirCanal={(id) => setParams({ c: String(id) })} onVolver={() => setParams(vista === 'bandeja' ? {} : { v: vista })} alPensar={isEquipo ? setPensamiento : undefined} alAbrirPerfil={isEquipo && item?.cliente && !senaActiva ? () => setPerfilAbierto(true) : undefined} extraBarra={isEquipo ? <BotonQuePenso info={pensamiento} /> : null} />
          ) : (
            <div className="msj-vacio">
              {vista === 'alertas'
                ? 'Elegí una alerta para ir a la conversación.'
                : vista === 'directos'
                  ? 'Elegí a alguien para escribirle.'
                  : 'Elegí un canal para ver la conversación.'}
            </div>
          )}
        </main>

        {isEquipo && item?.cliente && !senaActiva ? <PanelCliente
            abierto={perfilAbierto || Boolean(enMensajes && params.get('roadmap'))}
            alCerrar={cerrarPerfil}
            item={item}
            alVerFicha={isAdmin ? (escritorio ? escritorio.verFicha : window.matchMedia('(min-width: 721px)').matches ? (id) => window.dispatchEvent(new CustomEvent('atv:ficha', { detail: id })) : null) : null}
            llamadaId={enMensajes ? Number(params.get('roadmap')) || null : null}
            onLlamadaUsada={() => setParams({ c: String(item.id) }, { replace: true })}
            onGracia={isAdmin ? cambiarGracia : null}
          /> : null}
        {onboardingDe ? (
          <NuevoCliente
            sena={onboardingDe}
            onCerrar={() => {
              setOnboardingDe(null)
              cargar()
            }}
            onAbrirChat={(canalId) => {
              setOnboardingDe(null)
              cargar()
              if (canalId) setParams({ c: String(canalId) })
            }}
          />
        ) : null}
      </div>
    </div>
  )
}

