import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiError, fetchProgramas, fetchSopsClassroom } from '../api/client'
import AppHeader from '../components/AppHeader'
import ArchivoModulos from '../components/clase/ArchivoModulos'
import Miniatura from '../components/clase/Miniatura'
import IconoRecurso from '../components/IconoRecurso'
import { Chevron } from '../components/frentes/piezas'
import { tipoRecurso, tituloLindo, urlRecurso } from '../utils/frentes'
import { getModuloCoverUrl } from '../utils/modules'
import '../styles/frentes.css'
import '../styles/material.css'
import '../styles/classroom-rediseno.css'

// Todo el material, módulo por módulo. Al día a día se entra por la guía del inicio.
export default function ProgramasGridPage() {
  const [params, setParams] = useSearchParams()
  const vista = params.get('vista') === 'sops' ? 'sops' : 'modulos'
  const [programas, setProgramas] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelado = false
    fetchProgramas()
      .then((data) => {
        if (!cancelado) setProgramas(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (cancelado || (err instanceof ApiError && err.status === 401)) return
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los módulos.')
      })
    return () => {
      cancelado = true
    }
  }, [])

  // El avance de todo el material: clases implementadas de los módulos abiertos.
  const resumen = useMemo(() => {
    const abiertos = (programas || []).filter((m) => !m.bloqueado && m.total_clases)
    const total = abiertos.reduce((n, m) => n + m.total_clases, 0)
    const hechas = abiertos.reduce((n, m) => n + Math.round((m.total_clases * (m.porcentaje_progreso ?? 0)) / 100), 0)
    return { modulos: abiertos.length, total, hechas, pct: total ? Math.round((100 * hechas) / total) : 0 }
  }, [programas])

  return (
    <div className="app-shell im-root cr-root">
      <AppHeader />
      <main className="mt-grid-page">
        <header className="mt-grid-head">
          <Link to="/" className="im-back">
            <Chevron dir="left" /> Inicio
          </Link>
          <h1>Todo el material</h1>
          {programas && resumen.total ? (
            <div className="cr-resumen">
              <p>
                <b className="num">{resumen.hechas}</b> de <span className="num">{resumen.total}</span> clases implementadas
                <span className="cr-resumen__sep" aria-hidden="true">·</span>
                <span className="num">{resumen.modulos}</span> módulos abiertos
              </p>
              <span className="cr-resumen__barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={resumen.pct} aria-label="Avance de todo el material">
                <i style={{ transform: `scaleX(${resumen.pct / 100})` }} />
              </span>
            </div>
          ) : null}
          <div className="mt-vistas" role="tablist" aria-label="Ver por">
            {[['modulos', 'Módulos'], ['sops', 'SOPs']].map(([v, label]) => (
              <button key={v} type="button" role="tab" aria-selected={vista === v} className={vista === v ? 'is-on' : ''}
                onClick={() => setParams(v === 'sops' ? { vista: 'sops' } : {}, { replace: true })}>
                {label}
              </button>
            ))}
          </div>
        </header>

        {vista === 'sops' ? <VistaSops programas={programas} /> : error ? (
          <p className="im-error">{error}</p>
        ) : !programas ? (
          <p className="pc-loading">Cargando módulos…</p>
        ) : (
          <ArchivoModulos modulos={programas} />
        )}
      </main>
    </div>
  )
}

const normal = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Todos los SOPs como una mesa de documentos: cada SOP es una hoja (una pila si trae varios documentos),
// con el tipo de cada documento como pestaña de carpeta. Arriba, el buscador y un filtro por módulo.
// Al tocar una hoja se abre el lector al costado, con los documentos y el video.
function VistaSops({ programas }) {
  const [modulos, setModulos] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [modulo, setModulo] = useState(null) // programa_id elegido en el filtro; null = todos
  const [abierta, setAbierta] = useState(null) // { sop, modulo }
  const [filtros, setFiltros] = useState(false) // celular y tablet: los chips de módulo viven en un desplegable
  // En el celular el buscador es angosto: el texto de ayuda queda en la pregunta, sin "Hay N SOPs".
  const [angosto, setAngosto] = useState(() => window.matchMedia('(max-width: 720px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const cambiar = () => setAngosto(mq.matches)
    mq.addEventListener('change', cambiar)
    return () => mq.removeEventListener('change', cambiar)
  }, [])

  useEffect(() => {
    let cancelado = false
    fetchSopsClassroom()
      .then((d) => !cancelado && setModulos(Array.isArray(d) ? d : []))
      .catch((err) => {
        if (cancelado || (err instanceof ApiError && (err.status === 401 || err.status === 423))) return
        setError('No se pudieron cargar los SOPs.')
      })
    return () => {
      cancelado = true
    }
  }, [])

  const filtrados = useMemo(() => {
    if (!modulos) return null
    const palabras = normal(q).split(/\s+/).filter(Boolean)
    return modulos
      .filter((m) => modulo == null || m.programa_id === modulo)
      .map((m) => ({
        ...m,
        sops: palabras.length
          ? m.sops.filter((s) => {
              const texto = normal(`${s.titulo} ${s.seccion} ${m.modulo} ${s.documentos.map((d) => d.titulo).join(' ')}`)
              return palabras.every((p) => texto.includes(p))
            })
          : m.sops,
      }))
      .filter((m) => m.sops.length)
  }, [modulos, q, modulo])

  if (error) return <p className="im-error">{error}</p>
  if (!filtrados) return <p className="pc-loading">Cargando SOPs…</p>
  const total = modulos.reduce((n, m) => n + m.sops.length, 0)
  const visibles = filtrados.reduce((n, m) => n + m.sops.length, 0)

  return (
    <div className="cr-mesa">
      <div className="cr-mesa__buscar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={angosto ? '¿Qué proceso buscás?' : `¿Qué proceso buscás? Hay ${total} SOPs`}
          aria-label="Buscar SOP"
          autoComplete="off"
        />
        {q || modulo != null ? <span className="cr-mesa__cuenta num">{visibles} de {total}</span> : null}
        <button
          type="button"
          className={`cr-mesa__filtros${filtros ? ' is-on' : ''}`}
          onClick={() => setFiltros((f) => !f)}
          aria-expanded={filtros}
          aria-controls="cr-mesa-filtro"
          aria-label={modulo != null ? 'Filtros: 1 módulo elegido' : 'Filtros'}
          title="Filtrar por módulo"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
          {modulo != null ? <i aria-hidden="true" /> : null}
        </button>
      </div>

      <div id="cr-mesa-filtro" className={`cr-mesa__filtro${filtros ? ' is-abierto' : ''}`} role="group" aria-label="Filtrar por módulo">
        <p className="cr-mesa__filtro-titulo">Filtrar por módulo</p>
        <button type="button" className={modulo == null ? 'is-on' : ''} aria-pressed={modulo == null} onClick={() => {
            setModulo(null)
            setFiltros(false)
          }}>
          Todos <span className="num">{total}</span>
        </button>
        {modulos.map((m) => (
          <button
            key={m.programa_id}
            type="button"
            className={modulo === m.programa_id ? 'is-on' : ''}
            aria-pressed={modulo === m.programa_id}
            onClick={() => {
              setModulo(modulo === m.programa_id ? null : m.programa_id)
              setFiltros(false)
            }}
          >
            {m.modulo} <span className="num">{m.sops.length}</span>
          </button>
        ))}
      </div>

      {filtrados.length ? (
        filtrados.map((m) => (
          <CarruselSops key={m.programa_id} titulo={m.modulo} cantidad={m.sops.length}>
            {m.sops.map((s, i) => (
              <li key={s.clase_id} style={{ '--i': i }}>
                <Hoja sop={s} portada={getModuloCoverUrl(programas?.find((p) => p.id === m.programa_id))} activa={abierta?.sop.clase_id === s.clase_id} onAbrir={() => setAbierta({ sop: s, modulo: m })} />
              </li>
            ))}
          </CarruselSops>
        ))
      ) : (
        <p className="mt-sops__vacio">
          <img className="marca-foto-vacio" src="/marca/fotos/estatua.webp" alt="" />
          No hay un SOP con eso. <Link to="/">Pedilo desde el inicio</Link> y te lo armamos.
        </p>
      )}

      {abierta ? <LectorSop sop={abierta.sop} modulo={abierta.modulo} onCerrar={() => setAbierta(null)} /> : null}
    </div>
  )
}

// Una categoría de SOPs como carrusel: una sola fila que se desliza con el dedo, el trackpad, las flechas o
// arrastrando con el mouse. Las flechas van a los costados de las hojas, solo si los SOPs no entran a lo ancho,
// y cada una se va cuando llegás a su punta. En tablet y celular los bordes se funden del lado donde hay más.
function CarruselSops({ titulo, cantidad, children }) {
  const fila = useRef(null)
  const [puntas, setPuntas] = useState({ desborda: false, inicio: true, fin: true })

  useEffect(() => {
    const el = fila.current
    if (!el) return undefined
    const medir = () => {
      const max = el.scrollWidth - el.clientWidth
      const x = Math.abs(el.scrollLeft)
      const nuevo = { desborda: max > 2, inicio: x <= 2, fin: x >= max - 2 }
      setPuntas((p) => (p.desborda === nuevo.desborda && p.inicio === nuevo.inicio && p.fin === nuevo.fin ? p : nuevo))
      // Celular: la hoja del centro queda un poco más grande que las de los costados (CSS .is-centro).
      const hojas = [...el.querySelectorAll(':scope > li')]
      const medio = el.getBoundingClientRect().left + el.clientWidth / 2
      let centro = null
      if (window.matchMedia('(max-width: 720px)').matches) {
        let cerca = Infinity
        for (const li of hojas) {
          const r = li.getBoundingClientRect()
          const d = Math.abs(r.left + r.width / 2 - medio)
          if (d < cerca) [cerca, centro] = [d, li]
        }
      }
      for (const li of hojas) li.classList.toggle('is-centro', li === centro)
    }
    // Las flechas van a la altura del centro de la hoja; como quedan sobre lo fundido, no tapan SOPs enteros.
    const ubicarFlechas = () => {
      const mini = el.querySelector('.cr-hoja__papel') // al centro de la hoja (el SOP), a lo alto
      if (!mini || !el.parentElement) return
      const r = mini.getBoundingClientRect()
      const caja = el.parentElement.getBoundingClientRect()
      const lift = mini.closest('.cr-hoja')?.matches(':hover') ? 6 : 0
      const estilo = el.parentElement.style
      estilo.setProperty('--flecha-y', `${Math.round(r.top + lift + r.height / 2 - caja.top)}px`)
      // En PC la fila sale por los costados hasta 10 px del borde de la página (como mucho 150 px): ahí asoma el
      // SOP de al lado, fundiéndose en el fondo, y las flechas van en la punta de afuera. Si al costado hay poco
      // lugar (laptops), parte de lo que asoma entra dentro del ancho del contenido, para que siempre se vea un poco
      // (FUNDIDO px en total) y la flecha no tape hojas enteras. En tablet y celular lo arma el CSS.
      const zona = el.closest('.app-shell')?.getBoundingClientRect()
      const propias = ['--canal', '--asoma', '--fundido-izq', '--fundido-der', '--lado-izq', '--lado-der']
      if (zona && window.matchMedia('(min-width: 1025px)').matches) {
        const FUNDIDO = 120
        // .app-shell ya deja afuera la barra de scroll; a la derecha la fila tiene 14 px de más para la pila de hojas
        const lugar = Math.min(caja.left - zona.left - 4, zona.right - caja.right - 14)
        const canal = Math.max(0, Math.min(150, Math.round(lugar - 10)))
        const g = parseFloat(getComputedStyle(el).columnGap) || 26
        const asoma = canal >= FUNDIDO ? 0 : FUNDIDO - canal
        el.dataset.asoma = asoma ? asoma + g : 0
        estilo.setProperty('--canal', `${canal}px`)
        estilo.setProperty('--asoma', `${asoma ? asoma + g : 0}px`)
        estilo.setProperty('--fundido-izq', `${4 + canal + asoma}px`)
        estilo.setProperty('--fundido-der', `${14 + canal + asoma}px`)
        estilo.setProperty('--lado-izq', `${-canal}px`)
        estilo.setProperty('--lado-der', `${-canal}px`)
      } else {
        propias.forEach((p) => estilo.removeProperty(p))
        // tablet: lo que asoma a la izquierda sale del CSS (imán corrido respecto del borde); celular: centrado
        const cs = getComputedStyle(el)
        const centrado = getComputedStyle(el.querySelector(':scope > li') ?? el).scrollSnapAlign.includes('center')
        el.dataset.asoma = centrado ? 0 : Math.max(0, Math.round(parseFloat(cs.scrollPaddingLeft) - parseFloat(cs.paddingLeft)))
      }
    }
    medir()
    ubicarFlechas()
    el.addEventListener('scroll', medir, { passive: true })
    el.addEventListener('animationend', ubicarFlechas) // las hojas entran subiendo: medir cuando ya llegaron
    window.addEventListener('resize', ubicarFlechas) // el lugar al costado cambia aunque la fila no
    const obs = new ResizeObserver(() => {
      medir()
      ubicarFlechas()
    })
    obs.observe(el)

    // Arrastrar con el mouse (con el dedo ya se desliza solo). Al soltar, la fila se acomoda en la hoja más cercana,
    // empujada hacia donde venías moviendo. Si hubo arrastre, el clic de al soltar no abre el SOP.
    let arrastre = null
    let soltando = 0
    const abajo = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || el.scrollWidth - el.clientWidth <= 2) return
      arrastre = { id: e.pointerId, x: e.clientX, inicio: el.scrollLeft, movio: false, ultX: e.clientX, ultT: performance.now(), vx: 0 }
    }
    const mueve = (e) => {
      if (!arrastre || e.pointerId !== arrastre.id) return
      const dx = e.clientX - arrastre.x
      if (!arrastre.movio) {
        if (Math.abs(dx) < 6) return
        arrastre.movio = true
        clearTimeout(soltando)
        el.classList.add('is-arrastrando')
        el.setPointerCapture?.(e.pointerId)
      }
      const ahora = performance.now()
      if (ahora > arrastre.ultT) arrastre.vx = (e.clientX - arrastre.ultX) / (ahora - arrastre.ultT)
      arrastre.ultX = e.clientX
      arrastre.ultT = ahora
      el.scrollLeft = arrastre.inicio - dx
    }
    const suelta = () => {
      if (!arrastre) return
      const { movio, vx } = arrastre
      arrastre = null
      if (!movio) return
      const tragar = (ev) => {
        ev.preventDefault()
        ev.stopPropagation()
      }
      el.addEventListener('click', tragar, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', tragar, { capture: true }), 0)
      // como en el celular: un tirón rápido lleva más lejos (hasta dos hojas de más)
      const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const paso = pasoDe(el)
      const empuje = Math.max(-2 * paso, Math.min(2 * paso, vx * 220))
      el.scrollTo({ left: posicionDe(el, indiceDe(el, el.scrollLeft - empuje)), behavior: quieto ? 'auto' : 'smooth' })
      soltando = setTimeout(() => el.classList.remove('is-arrastrando'), quieto ? 0 : 450)
    }
    const sinArrastrarImagen = (e) => e.preventDefault()
    el.addEventListener('pointerdown', abajo)
    el.addEventListener('pointermove', mueve)
    el.addEventListener('pointerup', suelta)
    el.addEventListener('pointercancel', suelta)
    el.addEventListener('dragstart', sinArrastrarImagen)
    return () => {
      clearTimeout(soltando)
      el.removeEventListener('scroll', medir)
      el.removeEventListener('animationend', ubicarFlechas)
      window.removeEventListener('resize', ubicarFlechas)
      el.removeEventListener('pointerdown', abajo)
      el.removeEventListener('pointermove', mueve)
      el.removeEventListener('pointerup', suelta)
      el.removeEventListener('pointercancel', suelta)
      el.removeEventListener('dragstart', sinArrastrarImagen)
      obs.disconnect()
    }
  }, [cantidad])

  // Avanza de a una "página": los SOPs que se ven enteros, menos uno para no perder de vista dónde estabas.
  const mover = (dir) => {
    const el = fila.current
    if (!el) return
    const paso = pasoDe(el)
    const entran = Math.max(1, Math.floor((el.clientWidth + 1) / paso))
    const salto = Math.max(1, entran - (entran > 2 ? 1 : 0))
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: posicionDe(el, indiceDe(el, el.scrollLeft) + dir * salto), behavior: quieto ? 'auto' : 'smooth' })
  }

  return (
    <section className="cr-mesa__grupo" aria-label={titulo}>
      <div className="cr-mesa__grupo-cab">
        <h2>
          {titulo} <span className="num">{cantidad}</span>
        </h2>
      </div>
      <div className={`cr-carrusel${puntas.desborda && !puntas.inicio ? ' hay-antes' : ''}${puntas.desborda && !puntas.fin ? ' hay-despues' : ''}`}>
        <ul className="cr-hojas cr-hojas--fila" ref={fila}>
          {children}
        </ul>
        {puntas.desborda ? (
          <>
            <button type="button" className="cr-carrusel__flecha is-antes" onClick={() => mover(-1)} disabled={puntas.inicio} aria-label={`SOPs anteriores de ${titulo}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button type="button" className="cr-carrusel__flecha is-despues" onClick={() => mover(1)} disabled={puntas.fin} aria-label={`Más SOPs de ${titulo}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </>
        ) : null}
      </div>
    </section>
  )
}

// Dónde queda acomodada la hoja k (lo mismo que hace el imán): en PC, con lo que asoma a la izquierda adentro del
// contenido (data-asoma); en celular y tablet, cada hoja a un paso de la anterior. La primera, siempre al principio.
function posicionDe(fila, k) {
  const max = fila.scrollWidth - fila.clientWidth
  if (k <= 0) return 0
  return Math.min(max, Math.max(0, k * pasoDe(fila) - (Number(fila.dataset.asoma) || 0)))
}
function indiceDe(fila, x) {
  if (x <= 1) return 0
  const n = fila.querySelectorAll(':scope > li').length
  return Math.min(n - 1, Math.max(0, Math.round((x + (Number(fila.dataset.asoma) || 0)) / pasoDe(fila))))
}

// Lo que ocupa una hoja del carrusel, con su separación.
function pasoDe(fila) {
  const hoja = fila.querySelector(':scope > li')
  return hoja ? hoja.getBoundingClientRect().width + (parseFloat(getComputedStyle(fila).columnGap) || 0) : fila.clientWidth
}

// A SOP card: the class thumbnail, its title and the platforms of its documents. With more than one
// document the stack shows behind.
function Hoja({ sop, portada, activa, onAbrir }) {
  const documentos = [...new Map(sop.documentos.map((d) => [tipoRecurso(d).tag, d])).values()]
  const pila = Math.min(sop.documentos.length, 3)
  return (
    <button type="button" className={`cr-hoja${activa ? ' is-activa' : ''}`} data-pila={pila} onClick={onAbrir} aria-haspopup="dialog">
      <span className="cr-hoja__papel">
        <Miniatura titulo={sop.titulo} portada={portada} clase={sop} />
        <b className="cr-hoja__titulo">{tituloLindo(sop.titulo)}</b>
        <small className="cr-hoja__seccion">{tituloLindo(sop.seccion)}</small>
        <span className="cr-hoja__pie">
          <span className="cr-hoja__iconos">
            {documentos.map((d) => (
              <IconoRecurso key={d.id} tag={tipoRecurso(d).tag} size={18} title={tipoRecurso(d).label} />
            ))}
          </span>
          {sop.con_video === false ? null : <span>Con video</span>}
        </span>
      </span>
    </button>
  )
}

// El lector: un panel al costado con el SOP abierto, sus documentos y el video. Esc o tocar afuera lo cierra.
function LectorSop({ sop, modulo, onCerrar }) {
  const cerrar = useRef(onCerrar)
  cerrar.current = onCerrar
  const panel = useRef(null)
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && cerrar.current()
    document.addEventListener('keydown', esc)
    panel.current?.focus()
    return () => document.removeEventListener('keydown', esc)
  }, [sop.clase_id])

  return (
    <div className="cr-lector" role="presentation">
      <div className="cr-lector__fondo" onClick={onCerrar} aria-hidden="true" />
      <aside className="cr-lector__panel" role="dialog" aria-modal="true" aria-label={tituloLindo(sop.titulo)} tabIndex={-1} ref={panel}>
        <header className="cr-lector__cab">
          <span className="cr-lector__ruta">
            {modulo.modulo} › {tituloLindo(sop.seccion)}
          </span>
          <button type="button" className="cr-lector__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <h3>{tituloLindo(sop.titulo)}</h3>

        <p className="cr-lector__eti">Documentos</p>
        <ul className="cr-lector__docs">
          {sop.documentos.map((d) => {
            const { tag, label } = tipoRecurso(d)
            return (
              <li key={d.id}>
                <a href={urlRecurso(d.url)} target="_blank" rel="noopener noreferrer">
                  <span className="cr-lector__icono"><IconoRecurso tag={tag} size={26} /></span>
                  <span className="cr-lector__doc">
                    <b>{/^(documento|planilla|formulario) google/i.test(d.titulo) ? label : d.titulo}</b>
                    {/^(documento|planilla|formulario) google/i.test(d.titulo) ? null : <small>{label}</small>}
                  </span>
                  <Chevron />
                </a>
              </li>
            )
          })}
        </ul>

        <p className="cr-lector__eti">La clase</p>
        {sop.con_video === false ? (
          <span className="cr-lector__pronto">Video próximamente</span>
        ) : (
          <Link to={`/classroom/${modulo.programa_id}?clase=${sop.clase_id}`} className="cr-lector__video">
            <span className="cr-lector__play" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            <span>
              <b>Ver el video de la clase</b>
              <small>{modulo.modulo}</small>
            </span>
            <Chevron />
          </Link>
        )}
      </aside>
    </div>
  )
}
