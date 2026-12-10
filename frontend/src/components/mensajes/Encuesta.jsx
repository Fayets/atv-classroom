import { useEffect, useRef, useState } from 'react'

const DURACIONES = [
  { dias: 1, nombre: '1 día' },
  { dias: 3, nombre: '3 días' },
  { dias: 7, nombre: '1 semana' },
  { dias: null, nombre: 'Sin cierre' },
]

function cuandoCierra(encuesta) {
  if (encuesta.cerrada) return 'cerrada'
  if (!encuesta.cierra_en) return null
  const ms = new Date(encuesta.cierra_en) - Date.now()
  const horas = Math.round(ms / 3600000)
  if (horas < 1) return 'cierra en minutos'
  if (horas < 24) return `cierra en ${horas} h`
  const dias = Math.round(horas / 24)
  return `cierra en ${dias} ${dias === 1 ? 'día' : 'días'}`
}

// La encuesta de un mensaje (opción A): barras con porcentaje en vivo, una opción por persona.
export function EncuestaMensaje({ encuesta, yo, onVotar }) {
  const total = encuesta.total || 0
  const mia = encuesta.opciones.findIndex((o) => o.quienes.includes(yo))
  const cierre = cuandoCierra(encuesta)
  return (
    <div className={`msj-encuesta${encuesta.cerrada ? ' is-cerrada' : ''}`}>
      <div className="msj-encuesta__opciones" role="group" aria-label="Opciones de la encuesta">
        {encuesta.opciones.map((o, i) => {
          const pct = total ? Math.round((100 * o.votos) / total) : 0
          return (
            <button
              key={i}
              type="button"
              className={`msj-encuesta__opcion${i === mia ? ' is-mia' : ''}`}
              aria-pressed={i === mia}
              disabled={encuesta.cerrada}
              onClick={() => onVotar(i)}
            >
              <span className="msj-encuesta__barra" style={{ transform: `scaleX(${pct / 100})` }} aria-hidden="true" />
              <span className="msj-encuesta__texto">
                {i === mia ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                ) : null}
                {o.texto}
              </span>
              <span className="msj-encuesta__cuenta">
                {pct}% · {o.votos}
              </span>
            </button>
          )
        })}
      </div>
      <p className="msj-encuesta__pie">
        {total} {total === 1 ? 'voto' : 'votos'}
        {cierre ? ` · ${cierre}` : ''}
        {!encuesta.cerrada ? (mia >= 0 ? ' · tocá otra para cambiar tu voto' : ' · elegí una') : ''}
      </p>
    </div>
  )
}

// Panel para armar una encuesta, arriba de la caja de texto (solo el equipo, en la comunidad).
export function CrearEncuesta({ onCrear, onCerrar }) {
  const [pregunta, setPregunta] = useState('')
  const [opciones, setOpciones] = useState(['', ''])
  const [dias, setDias] = useState(3)
  const [error, setError] = useState('')
  const [mandando, setMandando] = useState(false)
  const filas = useRef([])
  const enfocar = useRef(null) // la opción recién sumada recibe el cursor
  useEffect(() => {
    if (enfocar.current == null) return
    filas.current[enfocar.current]?.focus()
    enfocar.current = null
  }, [opciones.length])
  const sumar = () => {
    enfocar.current = opciones.length
    setOpciones((l) => [...l, ''])
  }

  const cambiar = (i, valor) => {
    setError('')
    setOpciones((l) => l.map((x, j) => (j === i ? valor : x)))
  }

  // No es un <form>: vive adentro del formulario del chat y un form anidado mandaría el de afuera.
  async function crear() {
    const limpias = opciones.map((o) => o.trim()).filter(Boolean)
    if (!pregunta.trim()) return setError('Escribí la pregunta.')
    if (limpias.length < 2) return setError('Poné al menos dos opciones.')
    if (new Set(limpias.map((o) => o.toLowerCase())).size !== limpias.length) return setError('Hay dos opciones iguales.')
    setMandando(true)
    try {
      await onCrear(pregunta.trim(), limpias, dias)
    } catch (err) {
      setError(err.message || 'No se pudo crear la encuesta.')
      setMandando(false)
    }
  }

  return (
    <div className="msj-crear-encuesta" role="group" aria-label="Nueva encuesta">
      <div className="msj-crear-encuesta__cabeza">
        <span>Nueva encuesta</span>
        <button type="button" className="msj-crear-encuesta__cerrar" onClick={onCerrar} aria-label="Cerrar">
          ✕
        </button>
      </div>
      <input
        className="msj-crear-encuesta__pregunta"
        value={pregunta}
        onChange={(e) => {
          setError('')
          setPregunta(e.target.value)
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        placeholder="¿Qué día les queda mejor la clase en vivo?"
        maxLength={300}
        autoFocus
        aria-label="Pregunta"
      />
      {opciones.map((o, i) => (
        <div className="msj-crear-encuesta__fila" key={i}>
          <input
            ref={(el) => (filas.current[i] = el)}
            value={o}
            onChange={(e) => cambiar(i, e.target.value)}
            placeholder={`Opción ${i + 1}`}
            maxLength={80}
            aria-label={`Opción ${i + 1}`}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault() // sin esto, Enter manda el formulario del chat
              if (i < opciones.length - 1) filas.current[i + 1]?.focus()
              else if (o.trim() && opciones.length < 10) sumar()
            }}
          />
          {opciones.length > 2 ? (
            <button type="button" onClick={() => setOpciones((l) => l.filter((_, j) => j !== i))} aria-label={`Quitar opción ${i + 1}`}>
              ✕
            </button>
          ) : null}
        </div>
      ))}
      {opciones.length < 10 ? (
        <button type="button" className="msj-crear-encuesta__sumar" onClick={sumar}>
          + Agregar opción
        </button>
      ) : null}
      <div className="msj-crear-encuesta__pie">
        <div className="msj-crear-encuesta__dias" role="radiogroup" aria-label="Duración">
          {DURACIONES.map((d) => (
            <button key={d.nombre} type="button" role="radio" aria-checked={dias === d.dias} className={dias === d.dias ? 'is-on' : ''} onClick={() => setDias(d.dias)}>
              {d.nombre}
            </button>
          ))}
        </div>
        <button type="button" className="msj-crear-encuesta__crear" disabled={mandando} onClick={crear}>
          {mandando ? 'Publicando…' : 'Publicar encuesta'}
        </button>
      </div>
      {error ? <p className="msj-crear-encuesta__error">{error}</p> : null}
    </div>
  )
}
