import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { fetchSessionProfile } from '../api/client'
import { prepararFoto, subirFoto } from '../api/cuenta'
import { useAuth } from '../context/AuthContext'
import '../styles/foto-obligatoria.css'

// Los clientes (el titular y la gente de su equipo) tienen que tener foto de perfil: sin ella, esta pantalla tapa
// la app hasta que suben una. Al equipo de ATV no se le pide.
//
// Si falta o no se pregunta SIEMPRE al servidor: la sesión recién iniciada puede traer foto_url vacío aunque la
// persona ya tenga foto. Si no se puede preguntar, no se bloquea. A quien está en pausa no se le pide: el servidor
// no lo deja subir archivos y quedaría trabado.
export default function FotoObligatoria() {
  const { isAuthenticated, isEquipo, token, user } = useAuth()
  const { pathname } = useLocation()
  const cliente = isAuthenticated && !isEquipo
  const [faltaEn, setFaltaEn] = useState(null) // el token de la sesión a la que le falta la foto

  useEffect(() => {
    if (!cliente) return undefined
    let vigente = true
    fetchSessionProfile()
      .then((p) => vigente && setFaltaEn(!p.foto_url && !p.pausa ? token : null))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [cliente, token])

  const abierto = cliente && faltaEn === token && !user?.foto_url && !user?.pausa
    && !pathname.startsWith('/login') && !pathname.startsWith('/leverage')

  return abierto ? createPortal(<Pantalla />, document.body) : null
}

function Pantalla() {
  const { user, actualizarUsuario, logout } = useAuth()
  const [elegida, setElegida] = useState(null) // { blob, url }
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  const cajaRef = useRef(null)
  const nombre = (user?.nombre || '').trim().split(/\s+/)[0]

  // Mientras está, no se puede usar nada de atrás (ni con el teclado).
  useEffect(() => {
    const raiz = document.getElementById('root')
    const antes = document.body.style.overflow
    if (raiz) raiz.inert = true
    document.body.style.overflow = 'hidden'
    cajaRef.current?.focus()
    return () => {
      if (raiz) raiz.inert = false
      document.body.style.overflow = antes
    }
  }, [])

  useEffect(() => () => {
    if (elegida) URL.revokeObjectURL(elegida.url)
  }, [elegida])

  const elegir = async (e) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    setError('')
    try {
      const blob = await prepararFoto(archivo)
      setElegida({ blob, url: URL.createObjectURL(blob) })
    } catch (err) {
      setError(err.message || 'No se pudo leer la foto.')
    }
  }

  const guardar = async () => {
    setSubiendo(true)
    setError('')
    try {
      const { foto_url } = await subirFoto(elegida.blob)
      actualizarUsuario({ foto_url })
    } catch (err) {
      setError(err.message || 'No se pudo subir la foto. Probá de nuevo.')
      setSubiendo(false)
    }
  }

  return (
    <div className="fo-fondo">
      <div className="fo-ficha" role="dialog" aria-modal="true" aria-labelledby="fo-titulo" aria-describedby="fo-texto" tabIndex={-1} ref={cajaRef}>
        <p className="fo-rotulo">Último paso</p>
        <h2 id="fo-titulo">{nombre ? `${nombre}, sumá tu foto` : 'Sumá tu foto'}</h2>
        <p id="fo-texto" className="fo-texto">Para entrar necesitás una foto de perfil. Así tu coach y el equipo saben con quién hablan.</p>

        <label className={`fo-circulo${elegida ? ' con-foto' : ''}`}>
          {elegida ? (
            <img src={elegida.url} alt="Vista previa de tu foto" />
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-1.8a1 1 0 0 1 .83-.45h4.94a1 1 0 0 1 .83.45L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
              <circle cx="12" cy="12.8" r="3.4" />
            </svg>
          )}
          <input type="file" accept="image/*,.heic,.heif" onChange={elegir} disabled={subiendo} aria-label={elegida ? 'Cambiar la foto' : 'Elegir una foto'} />
        </label>
        <p className="fo-ayuda">Que se te vea la cara, de frente y con buena luz.</p>

        {error && <p className="fo-error" role="alert">{error}</p>}

        {elegida ? (
          <>
            <button type="button" className="fo-boton" onClick={guardar} disabled={subiendo}>
              {subiendo ? 'Subiendo…' : 'Usar esta foto'}
            </button>
            <label className="fo-otra">
              Elegir otra
              <input type="file" accept="image/*,.heic,.heif" onChange={elegir} disabled={subiendo} />
            </label>
          </>
        ) : (
          <label className="fo-boton">
            Elegir foto
            <input type="file" accept="image/*,.heic,.heif" onChange={elegir} />
          </label>
        )}

        <button type="button" className="fo-salir" onClick={logout}>Cerrar sesión</button>
      </div>
    </div>
  )
}
