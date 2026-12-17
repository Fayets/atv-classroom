import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import Avatar from '../components/mensajes/Avatar'
import Podio from '../components/flex/Podio'
import { ConContador, EtiquetaFlex, resumenWin } from '../components/mensajes/InsigniaFlex'
import { FLEX_CAMBIO, RANGOS, corregirWin, fetchFlexCliente, fetchFlexMio, fetchFlexTabla, revisarWins } from '../api/flex'
import { useAuth } from '../context/AuthContext'
import { conEmojis } from '../utils/emojis'
import '../styles/flex.css'

// Monday Flex (presentación de ATV): cada win compartida en #wins suma, y con las wins se sube de rango.
//   /flex          el ranking: podio en 3D y la tabla de todos. El cliente lo ve igual, con su fila marcada, y tiene
//                  al lado "Mis wins" con lo suyo.
//   /flex/:id      las wins de un cliente (desde la tarjeta de perfil del chat).
// Cuenta desde el 1 de diciembre. Lo lee la IA y el equipo corrige.

const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')

function Escalera({ wins }) {
  return (
    <ol className="flex-escalera" aria-label="Rangos del Monday Flex">
      {RANGOS.map((r, i) => {
        const hecho = wins >= r.wins
        const proximo = !hecho && (i === 0 || wins >= RANGOS[i - 1].wins)
        return (
          <li key={r.clave} className={`flex-escalon flex-escalon--${r.clave}${hecho ? ' is-hecho' : ''}${proximo ? ' is-proximo' : ''}`}>
            <span className="flex-escalon__n num">{r.wins}</span>
            <b>{r.nombre}</b>
            <small>{r.wins === 1 ? '1 win' : `${r.wins} wins`}</small>
          </li>
        )
      })}
    </ol>
  )
}

function Win({ w, equipo, onCambiar, descartada }) {
  return (
    <li className={`flex-win${descartada ? ' is-descartada' : ''}`}>
      <div className="flex-win__cabeza">
        <time dateTime={w.creado_en}>{fecha(w.creado_en)}</time>
        {w.autor_nombre ? <span>{w.autor_nombre}</span> : null}
        {!descartada && w.cantidad === 0 ? <span className="flex-win__origen">va con la win anterior</span> : null}
        {w.origen === 'equipo' ? <span className="flex-win__origen">{descartada ? 'sacada por el equipo' : 'contada por el equipo'}</span> : null}
      </div>
      {resumenWin(w.resumen, w.texto) ? <b className="flex-win__resumen">{w.resumen}</b> : null}
      {w.texto ? <p className="flex-win__texto">{conEmojis(w.texto)}</p> : null}
      {descartada && w.motivo ? <p className="flex-win__motivo">Por qué no: {w.motivo}</p> : null}
      <div className="flex-win__acciones">
        <Link to={`/mensajes?c=${w.canal_id}&m=${w.mensaje_id}`}>Ver en #wins</Link>
        {equipo ? (
          <button type="button" onClick={() => onCambiar(w, descartada)}>
            {descartada ? 'Contar win' : 'No contar'}
          </button>
        ) : null}
      </div>
    </li>
  )
}

function Detalle({ clienteId }) {
  const { user, isEquipo } = useAuth()
  const equipo = isEquipo && !user?.miembro
  const mio = !clienteId
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const cargar = useCallback(() => {
    ;(mio ? fetchFlexMio() : fetchFlexCliente(clienteId))
      .then((d) => {
        setDatos(d)
        setError('')
      })
      .catch((e) => setError(e.message || 'No se pudo cargar el Monday Flex.'))
  }, [mio, clienteId])
  useEffect(() => {
    setDatos(null)
    cargar()
  }, [cargar])
  // Si la IA o el equipo cambian una win de este cliente mientras está abierta, se vuelve a pedir.
  useEffect(() => {
    const id = datos?.cliente?.id
    const alCambiar = (e) => id && e.detail?.cliente_id === id && cargar()
    window.addEventListener(FLEX_CAMBIO, alCambiar)
    return () => window.removeEventListener(FLEX_CAMBIO, alCambiar)
  }, [datos?.cliente?.id, cargar])

  const cambiar = async (w, descartada) => {
    try {
      await corregirWin(w.mensaje_id, descartada)
      cargar()
    } catch (e) {
      setError(e.message || 'No se pudo corregir la win.')
    }
  }

  if (error && !datos) return <p className="flex-aviso" role="alert">{error}</p>
  if (!datos) return <p className="flex-aviso">Cargando…</p>
  const ins = datos.insignia
  const wins = ins?.wins || 0
  const nombre = mio ? 'Tus wins' : datos.cliente.nombre
  const primer = (datos.cliente.nombre || '').split(' ')[0]

  return (
    <>
      {error ? <p className="flex-aviso" role="alert">{error}</p> : null}
      <header className="flex-cabeza">
        <ConContador flex={ins}>
          <Avatar persona={{ tipo: 'cliente', nombre: datos.cliente.nombre, foto_url: datos.cliente.foto_url }} size={64} />
        </ConContador>
        <div>
          <p className="flex-sobre">Monday Flex</p>
          <h1>{nombre}</h1>
          <div className="flex-cabeza__rango">
            {ins ? <EtiquetaFlex flex={ins} /> : <span className="flex-tag flex-tag--nada">Sin rango todavía</span>}
            <span className="num">
              {wins} {wins === 1 ? 'win contada' : 'wins contadas'}
            </span>
          </div>
        </div>
      </header>

      <section className="flex-progreso" aria-label="Progreso">
        {ins?.siguiente || !ins ? (
          <p>
            {mio ? 'Te ' : `A ${primer} le `}
            {(ins?.faltan ?? 1) === 1 ? 'falta 1 win' : `faltan ${ins.faltan} wins`} para <b>{ins?.siguiente?.nombre || 'Rookie'}</b>.
          </p>
        ) : (
          <p>{mio ? 'Llegaste' : `${primer} llegó`} a <b>ATV Legend</b>, el rango más alto.</p>
        )}
        <Escalera wins={wins} />
      </section>

      <section className="flex-lista" aria-label="Wins contadas">
        <h2>{mio ? 'Lo que te contamos' : 'Wins contadas'}</h2>
        {datos.wins.length ? (
          <ul>
            {datos.wins.map((w) => (
              <Win key={w.mensaje_id} w={w} equipo={equipo} onCambiar={cambiar} />
            ))}
          </ul>
        ) : (
          <p className="flex-vacio">
            {mio ? 'Todavía no hay wins contadas. Compartí la tuya en ' : 'Todavía no tiene wins contadas en '}
            {datos.canal_id ? <Link to={`/mensajes?c=${datos.canal_id}`}>#wins</Link> : '#wins'}.
          </p>
        )}
      </section>

      {equipo && datos.descartadas?.length ? (
        <section className="flex-lista is-descartadas" aria-label="Mensajes que no contaron">
          <h2>No contaron</h2>
          <ul>
            {datos.descartadas.map((w) => (
              <Win key={w.mensaje_id} w={w} equipo onCambiar={cambiar} descartada />
            ))}
          </ul>
        </section>
      ) : null}

      <aside className="flex-reglas" aria-label="Qué cuenta como win">
        <h2>Qué cuenta</h2>
        <ul>
          <li>Un avance real, distinto al anterior</li>
          <li>Una captura con una frase</li>
          <li>Una métrica que mejoró</li>
          <li>Algo que implementaste</li>
          <li>Un comentario que ayudó a otro</li>
        </ul>
        <p>No hace falta un texto largo, ni un video, ni un número de facturación. Lo que compartís junto suma una win, aunque traiga varios logros; si más tarde compartís otro distinto, suma otra. Cuenta desde el 1 de diciembre.</p>
      </aside>
    </>
  )
}

// Dónde viene el cliente en la tabla, y cuánto le falta.
function MiPuesto({ datos }) {
  const i = datos.clientes.findIndex((c) => c.cliente_id === datos.yo)
  if (i < 0) {
    return (
      <p className="flex-mipuesto">
        Todavía no estás en la tabla. Compartí tu primera win en <Link to={`/mensajes?c=${datos.canal_id}`}>#wins</Link> y entrás.
      </p>
    )
  }
  const ins = datos.clientes[i].insignia
  return (
    <p className="flex-mipuesto">
      Venís <b className="num">{i + 1}º</b> de <span className="num">{datos.clientes.length}</span>
      {ins.siguiente ? <>. Te {ins.faltan === 1 ? 'falta 1 win' : `faltan ${ins.faltan} wins`} para <b>{ins.siguiente.nombre}</b></> : null}.
    </p>
  )
}

function Tabla({ equipo }) {
  const { isAdmin } = useAuth()
  const navegar = useNavigate()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const cargar = useCallback(() => {
    fetchFlexTabla()
      .then(setDatos)
      .catch((e) => setError(e.message || 'No se pudo cargar el Monday Flex.'))
  }, [])
  useEffect(cargar, [cargar])
  useEffect(() => {
    window.addEventListener(FLEX_CAMBIO, cargar)
    return () => window.removeEventListener(FLEX_CAMBIO, cargar)
  }, [cargar])

  const leerYa = async () => {
    setLeyendo(true)
    try {
      await revisarWins()
      cargar()
    } catch (e) {
      setError(e.message || 'No se pudo leer #wins.')
    } finally {
      setLeyendo(false)
    }
  }

  if (error && !datos) return <p className="flex-aviso" role="alert">{error}</p>
  if (!datos) return <p className="flex-aviso">Cargando…</p>
  const abrir = (id) => navegar(`/flex/${id}`)
  const porRango = RANGOS.map((r) => ({ ...r, n: datos.clientes.filter((c) => c.insignia.rango === r.clave).length })).reverse()

  return (
    <>
      {error ? <p className="flex-aviso" role="alert">{error}</p> : null}
      <header className="flex-cabeza flex-cabeza--tabla">
        <div>
          <p className="flex-sobre">Monday Flex</p>
          <h1>{equipo ? 'Rangos de la comunidad' : 'Ranking de la comunidad'}</h1>
          <p className="flex-cabeza__bajada">
            <span className="num">{datos.clientes.length}</span> {datos.clientes.length === 1 ? 'cliente con wins' : 'clientes con wins'} desde el 1 de diciembre
            {datos.pendientes ? <> · <span className="num">{datos.pendientes}</span> {datos.pendientes === 1 ? 'mensaje' : 'mensajes'} de #wins sin leer</> : null}
          </p>
        </div>
        {equipo && isAdmin && datos.ia && datos.pendientes ? (
          <button type="button" className="flex-boton" onClick={leerYa} disabled={leyendo}>
            {leyendo ? 'Leyendo #wins…' : 'Leer #wins ahora'}
          </button>
        ) : null}
      </header>

      {datos.clientes.length ? <Podio clientes={datos.clientes} yo={datos.yo} onAbrir={abrir} /> : null}
      {equipo ? null : <MiPuesto datos={datos} />}

      {equipo ? (
        <div className="flex-resumen" role="list" aria-label="Clientes por rango">
          {porRango.map((r) => (
            <div key={r.clave} role="listitem" className={`flex-resumen__item flex-resumen__item--${r.clave}`}>
              <b className="num">{r.n}</b>
              <span>{r.nombre}</span>
            </div>
          ))}
        </div>
      ) : null}

      {datos.clientes.length ? (
        <ol className="flex-tabla">
          {datos.clientes.map((c, i) => (
            <li key={c.cliente_id} className={c.cliente_id === datos.yo ? 'is-yo' : undefined}>
              <button type="button" onClick={() => abrir(c.cliente_id)}>
                <span className="flex-tabla__pos num">{i + 1}</span>
                <ConContador flex={c.insignia}>
                  <Avatar persona={{ tipo: 'cliente', nombre: c.nombre, foto_url: c.foto_url }} size={34} />
                </ConContador>
                <span className="flex-tabla__nombre">{c.nombre}{c.cliente_id === datos.yo ? <em> (vos)</em> : null}</span>
                <EtiquetaFlex flex={c.insignia} />
                <span className="flex-tabla__ultima">{c.ultima ? `última ${fecha(c.ultima)}` : ''}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="flex-vacio">
          Todavía no hay wins contadas.{' '}
          {!equipo ? 'La primera que se comparta en #wins abre la tabla.' : datos.ia ? 'La IA lee #wins cada 15 minutos y apenas alguien publica.' : 'Falta la clave de la IA en el servidor: por ahora el equipo las marca a mano en #wins.'}
        </p>
      )}
    </>
  )
}

// El cliente elige entre el ranking de todos y lo suyo.
function VistaCliente() {
  const [params, setParams] = useSearchParams()
  const mias = params.get('v') === 'mias'
  return (
    <>
      <nav className="flex-vistas" aria-label="Monday Flex">
        <button type="button" aria-pressed={!mias} onClick={() => setParams({}, { replace: true })}>Ranking</button>
        <button type="button" aria-pressed={mias} onClick={() => setParams({ v: 'mias' }, { replace: true })}>Mis wins</button>
      </nav>
      {mias ? <Detalle /> : <Tabla equipo={false} />}
    </>
  )
}

export default function FlexPage() {
  const { clienteId } = useParams()
  const { user, isEquipo } = useAuth()
  const equipo = isEquipo && !user?.miembro
  const id = Number(clienteId) || null
  return (
    <div className="app-shell flex-root">
      <AppHeader />
      <main className="flex-pagina">
        {id ? (
          <Detalle key={id} clienteId={id} />
        ) : equipo ? (
          <Tabla equipo />
        ) : (
          <VistaCliente />
        )}
      </main>
    </div>
  )
}
