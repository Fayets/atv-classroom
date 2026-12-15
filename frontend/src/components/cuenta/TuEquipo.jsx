import { useEffect, useState } from 'react'
import { fetchEquipo } from '../../api/equipo'
import { getUserInitials } from '../../utils/user'

// El cliente ve quiénes de su equipo entran al chat. Sumar o sacar a alguien lo hace ATV: el cliente lo pide por el
// chat o por WhatsApp (pedido de Franco, 15-12-2026).
export default function TuEquipo() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchEquipo()
      .then(setDatos)
      .catch((e) => setError(e.message || 'No se pudo cargar tu equipo.'))
  }, [])

  if (!datos) return error ? <p className="cuenta-equipo__error">{error}</p> : <p className="cuenta__cargando">Cargando…</p>

  return (
    <div className="cuenta-equipo">
      <p className="cuenta-equipo__ayuda">
        Cada uno entra con <b>su mail</b> y <b>tu misma clave</b>. Para sumar o sacar a alguien, escribinos por el chat o por WhatsApp y lo hacemos nosotros.
      </p>
      {datos.miembros.length ? (
        <ul className="cuenta-equipo__lista">
          {datos.miembros.map((m) => (
            <li key={m.id}>
              <span className="cuenta-equipo__avatar">{getUserInitials(m.nombre)}</span>
              <span className="cuenta-equipo__quien">
                <b>{m.nombre}</b>
                <small>{m.email}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cuenta-equipo__ayuda">Todavía no hay nadie de tu equipo en el chat.</p>
      )}
    </div>
  )
}
