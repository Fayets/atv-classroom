import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchEquipoDeCliente, sacarDelEquipo, sumarAlEquipo } from '../../api/equipo'

// Acción rápida del chat del cliente: el equipo de ATV suma o saca gente del equipo del cliente (socios, setters,
// closers). Entran con su mail y la clave del cliente. El cliente ya no lo hace solo (Franco, 15-12-2026).
export default function EquipoClienteModal({ clienteId, cliente, alCambiar, alCerrar }) {
  const [datos, setDatos] = useState(null)
  const [form, setForm] = useState({ nombre: '', email: '' })
  const [confirmar, setConfirmar] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchEquipoDeCliente(clienteId).then(setDatos).catch((e) => setError(e.message || 'No se pudo cargar.'))
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [clienteId, alCerrar])

  async function sumar(e) {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      const m = await sumarAlEquipo(clienteId, { ...form, rol: 'otro' })
      setDatos((d) => ({ ...d, miembros: [...d.miembros, m] }))
      setForm({ nombre: '', email: '' })
      alCambiar?.()
    } catch (err) {
      setError(err.message || 'No se pudo sumar.')
    } finally {
      setOcupado(false)
    }
  }

  async function sacar(m) {
    setConfirmar(null)
    setError('')
    try {
      await sacarDelEquipo(clienteId, m.id)
      setDatos((d) => ({ ...d, miembros: d.miembros.filter((x) => x.id !== m.id) }))
      alCambiar?.()
    } catch (err) {
      setError(err.message || 'No se pudo sacar.')
    }
  }

  const lleno = datos && datos.miembros.length >= datos.maximo
  return createPortal(
    <div className="msj-modal__fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="msj-modal oem" role="dialog" aria-modal="true" aria-labelledby="eqc-titulo">
        <h2 id="eqc-titulo">Equipo de {cliente}</h2>
        <p className="msj-modal__ayuda">Entran con su mail y la clave del cliente. Ven su chat y todo el classroom.</p>
        {error ? <p className="msj-modal__error" role="alert">{error}</p> : null}
        {!datos ? (
          <p className="msj-modal__ayuda">Cargando…</p>
        ) : (
          <>
            {datos.miembros.length ? (
              <ul className="oem-lista">
                {datos.miembros.map((m) => (
                  <li key={m.id}>
                    <span>
                      <b>{m.nombre}</b>
                      <small>{m.email}</small>
                    </span>
                    {confirmar === m.id ? (
                      <span className="oem-pedido">
                        <button type="button" onClick={() => sacar(m)}>Sí, sacar</button>
                        <button type="button" onClick={() => setConfirmar(null)}>No</button>
                      </span>
                    ) : (
                      <button type="button" className="oem-ver" onClick={() => setConfirmar(m.id)}>Sacar</button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="msj-modal__ayuda">Todavía no sumó a nadie.</p>
            )}
            {lleno ? (
              <p className="msj-modal__ayuda">Equipo completo: {datos.maximo} de {datos.maximo} lugares de su plan.</p>
            ) : (
              <form className="eqc-form" onSubmit={sumar}>
                <input type="text" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Nombre" maxLength={80} aria-label="Nombre" required />
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Mail" autoComplete="off" aria-label="Mail" required />
                <button type="submit" className="oem-pedir" disabled={ocupado}>{ocupado ? 'Sumando…' : 'Sumar'}</button>
              </form>
            )}
            <small className="msj-modal__ayuda">{datos.miembros.length} de {datos.maximo} lugares</small>
          </>
        )}
        <div className="msj-modal__botones">
          <button type="button" onClick={alCerrar}>Cerrar</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
