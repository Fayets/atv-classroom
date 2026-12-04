import { Fragment, useEffect, useRef, useState } from 'react'
import { conEmojis } from '../../utils/emojis'
import { normal } from '../../utils/mensajes'
import { nombreVisible } from '../../utils/canales'
import { comoHecho, nucleo, ordenar } from '../../utils/updates'

const URL = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g
const NEGRITA = /\*\*([^*\n]+?)\*\*/g // **texto**, como en Discord (lo traído de allá y los anuncios del equipo)

// Con puntos adentro: hay canales como "biblio.info" o "nico.grimaldo" (el punto final de una oración no entra).
const PALABRA = /([A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ.-]*[A-Za-z0-9À-ÿ](?:…|\.\.\.)?)/g

// El canal de un cliente nombrado como en los updates ("kilian-gabi", o cortado: "la-biblia-de-los-productos-digi…").
function canalDe(palabra, canales) {
  const p = normal(palabra)
  if (canales.has(p)) return canales.get(p)
  const corte = p.match(/^(.+?)(?:…|\.\.\.)$/)
  if (!corte || corte[1].length < 8) return null
  const hits = [...canales.keys()].filter((s) => s.startsWith(corte[1]))
  return hits.length === 1 ? canales.get(hits[0]) : null
}

function ConCanales({ texto, canales, onAbrirCanal }) {
  if (!canales?.size || !onAbrirCanal) return texto
  const partes = texto.split(PALABRA)
  // Los de la comunidad ("general", "equipo", "clases") son palabras comunes: solo valen escritos como "#nombre".
  const canalesDe = partes.map((parte, i) => {
    if (i % 2 === 0) return null
    const c = canalDe(parte, canales)
    return c && (!c.comunidad || (partes[i - 1] || '').endsWith('#')) ? c : null
  })
  return partes.map((parte, i) => {
    const canal = canalesDe[i]
    // El link ya lleva su "#": si se escribió "#slug" (o salió del autocompletado), no se repite.
    if (!canal) return <Fragment key={i}>{canalesDe[i + 1] && parte.endsWith('#') ? parte.slice(0, -1) : parte}</Fragment>
    return (
      <button key={i} type="button" className="msj-canal" title={`Abrir el chat de ${nombreVisible(canal.nombre)}`} onClick={() => onAbrirCanal(canal.id)}>
        {canal.etiqueta || parte}
      </button>
    )
  })
}

const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Etiquetas con nombre completo ("@Franco Ascurra") primero, después las de una palabra.
function patronDe(personas) {
  const completos = [...new Set((personas || []).map((p) => (p.nombre || '').trim()).filter((n) => n.includes(' ')))]
  completos.sort((a, b) => b.length - a.length)
  const alternativas = [...completos.map(escapar), '[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+']
  return new RegExp(`(@(?:${alternativas.join('|')}))`, 'gi')
}

function ConMenciones({ texto, nombres, personas, yo, canales, onAbrirCanal }) {
  if (!nombres?.size && !/@(everyone|todos)/i.test(texto)) return <ConCanales texto={texto} canales={canales} onAbrirCanal={onAbrirCanal} />
  const tipoDe = new Map((personas || []).map((p) => [normal(p.nombre || ''), p.tipo]))
  const tiposPorNombre = new Map()
  for (const p of personas || []) {
    const n = normal((p.nombre || '').split(/\s+/)[0])
    tiposPorNombre.set(n, new Set([...(tiposPorNombre.get(n) || []), p.tipo]))
  }
  return texto.split(patronDe(personas)).map((parte, i) => {
    const quien = i % 2 === 1 ? normal(parte.slice(1)) : ''
    const todos = quien === 'everyone' || quien === 'todos'
    if (i % 2 === 1 && (todos || nombres.has(quien) || tipoDe.has(quien))) {
      // yo solo llega cuando la etiqueta es mía: vale con el primer nombre o con el completo.
      const esYo = todos || Boolean(yo && quien.split(' ')[0] === normal(yo))
      // Cliente o equipo: por el nombre completo, o por el primero si no se repite entre los dos lados.
      const tipos = tipoDe.has(quien) ? new Set([tipoDe.get(quien)]) : tiposPorNombre.get(quien) || new Set()
      const deCliente = !esYo && tipos.size === 1 && tipos.has('cliente')
      return (
        <span key={i} className={`msj-mencion${esYo ? ' is-yo' : ''}${deCliente ? ' is-cliente' : ''}`} title={deCliente ? 'Cliente' : tipos.has('equipo') && tipos.size === 1 ? 'Equipo ATV' : undefined}>
          {parte}
        </span>
      )
    }
    return <ConCanales key={i} texto={parte} canales={canales} onAbrirCanal={onAbrirCanal} />
  })
}

// Pasa los :atajos: a emoji, respeta los saltos de línea, convierte los links en enlaces, pone en negrita lo que va
// entre ** y resalta las @menciones y los canales de clientes nombrados por su slug (sin HTML del usuario).
// Con `secciones` (canal #updates) cada párrafo que arranca con "@Persona" va con una barra a la izquierda y,
// con `onTildar`, cada renglón lleva su casilla: tildado pasa al final del bloque con ✅; destildado vuelve a su lugar.
// El link a /roadmap que el coach le pasa al cliente no dice de quién es: el cliente ve el suyo. Si lo abre
// alguien del equipo desde el chat de ese cliente, se le suma ?cliente= y ve el tablero como lo ve el cliente.
function hrefPara(url, clienteId) {
  if (!clienteId) return url
  try {
    const u = new window.URL(url)
    const propio = u.origin === window.location.origin || u.hostname === 'classroom.atvos.io'
    if (!propio || u.pathname.replace(/\/+$/, '') !== '/roadmap' || u.searchParams.has('cliente')) return url
    u.searchParams.set('cliente', clienteId)
    return u.origin === window.location.origin ? u.toString() : `${window.location.origin}${u.pathname}${u.search}${u.hash}`
  } catch {
    return url
  }
}

export default function TextoMensaje({ texto, nombres, personas, yo, canales, onAbrirCanal, secciones = false, tildes = [], onTildar, supports = [], equipo = [], onSupport, clienteId = null }) {
  const limpio = conEmojis(texto)
  const linea = (t) => <Linea texto={t} nombres={nombres} personas={personas} yo={yo} canales={canales} onAbrirCanal={onAbrirCanal} clienteId={clienteId} />
  if (!secciones || !/(^|\n)@/.test(limpio)) return <p className="msj-texto">{linea(limpio)}</p>
  // La clave de un tilde es el renglón sin sus marcas (cliente + tarea), tal como está escrito: si Mauri edita el
  // update y cambia el contador o el ícono, lo tildado sigue tildado.
  const parrafos = texto.split(/\n{2,}/)
  const hechos = new Set(tildes.map(nucleo))
  const supportsDe = (clave) => (supports || []).filter((x) => nucleo(x.clave) === clave)
  return (
    <div className="msj-texto msj-texto--secciones">
      {parrafos.map((par, i) => {
        const [cabeza, ...renglones] = par.split('\n')
        if (!cabeza.trimStart().startsWith('@') || !renglones.length) {
          return (
            <p key={i} className={par.trimStart().startsWith('@') ? 'msj-texto__bloque' : undefined}>
              {linea(conEmojis(par))}
            </p>
          )
        }
        const orden = ordenar(renglones, hechos)
        return (
          <div key={i} className="msj-texto__bloque">
            <div>{linea(conEmojis(cabeza))}</div>
            {orden.map((x) => (
              <Renglon
                key={x.clave}
                x={x}
                texto={linea(conEmojis(x.hecho ? comoHecho(x.r) : x.r))}
                onTildar={onTildar}
                supports={supportsDe(x.clave)}
                equipo={equipo}
                onSupport={onSupport}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}


// Un renglón de un update: su tilde y, debajo, los supports (quién lo respondió por el responsable), cada uno con
// su subcheck en verde. Click derecho (o el botón que aparece al pasar) abre el menú para marcar un support.
function Renglon({ x, texto, onTildar, supports, equipo, onSupport }) {
  const [menu, setMenu] = useState(false)
  const caja = useRef(null)
  useEffect(() => {
    if (!menu) return undefined
    const fuera = (e) => !caja.current?.contains(e.target) && setMenu(false)
    const tecla = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [menu])
  const marcados = new Set(supports.map((s) => s.admin_id))
  return (
    <div ref={caja} className="msj-renglon">
      <div
        className={`msj-texto__item${x.hecho ? ' is-hecho' : ''}`}
        onContextMenu={onSupport ? (e) => { e.preventDefault(); setMenu(true) } : undefined}
      >
        <span>{texto}</span>
        {onSupport ? (
          <button type="button" className="msj-support-btn" onClick={() => setMenu((v) => !v)} aria-label="Support" title="Support">
            Support
          </button>
        ) : null}
        {onTildar ? (
          <input
            type="checkbox"
            className="msj-tilde"
            checked={x.hecho}
            onChange={(e) => onTildar(x.clave, e.target.checked)}
            aria-label={x.hecho ? 'Marcar como pendiente' : 'Marcar como hecho'}
          />
        ) : null}
      </div>
      {supports.map((s) => (
        <div key={s.admin_id} className="msj-support">
          <span aria-hidden="true">↳</span>
          <input
            type="checkbox"
            className="msj-tilde msj-tilde--support"
            checked
            disabled={!onSupport}
            onChange={() => onSupport?.(x.clave, { id: s.admin_id, nombre: s.nombre }, false)}
            aria-label={`Sacar el support de ${s.nombre}`}
            title="Sacar el support"
          />
          <span>Support · {primerNombreDe(s.nombre)}</span>
        </div>
      ))}
      {menu ? (
        <div className="msj-support-menu" role="menu">
          <div className="msj-support-menu__titulo">Support — ¿quién lo respondió?</div>
          {equipo.map((p) => (
            <button
              key={p.id}
              type="button"
              role="menuitemcheckbox"
              aria-checked={marcados.has(p.id)}
              className={marcados.has(p.id) ? 'is-on' : undefined}
              onClick={() => {
                onSupport(x.clave, p, !marcados.has(p.id))
                setMenu(false)
              }}
            >
              <span>{p.nombre}</span>
              {marcados.has(p.id) ? <span aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const primerNombreDe = (n) => (n || '').trim().split(/\s+/)[0]

function Linea({ texto, nombres, personas, yo, canales, onAbrirCanal, clienteId }) {
  const partes = texto.split(URL)
  return partes.map((parte, i) =>
    i % 2 === 1 ? (
      <a key={i} href={hrefPara(parte, clienteId)} target="_blank" rel="noopener noreferrer">
        {parte}
      </a>
    ) : (
      parte.split(NEGRITA).map((trozo, j) =>
        j % 2 === 1 ? (
          <strong key={`${i}-${j}`}>
            <ConMenciones texto={trozo} nombres={nombres} personas={personas} yo={yo} canales={canales} onAbrirCanal={onAbrirCanal} />
          </strong>
        ) : (
          <ConMenciones key={`${i}-${j}`} texto={trozo} nombres={nombres} personas={personas} yo={yo} canales={canales} onAbrirCanal={onAbrirCanal} />
        ),
      )
    ),
  )
}
