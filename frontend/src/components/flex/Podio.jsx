import { useEffect, useRef, useState } from 'react'
import Avatar from '../mensajes/Avatar'
import { EtiquetaFlex } from '../mensajes/InsigniaFlex'

// El podio: los tres primeros en 3D, cada uno con su foto. Cada columna entera es un botón a sus wins.
// Sin WebGL (o si no cargó el 3D) queda el mismo podio plano, con los avatares.
export default function Podio({ clientes, yo, onAbrir }) {
  const tres = clientes.slice(0, 3)
  const lienzo = useRef(null)
  const [plano, setPlano] = useState(false)
  const clave = JSON.stringify(tres.map((c, i) => ({ puesto: i + 1, nombre: c.nombre, foto_url: c.foto_url })))

  useEffect(() => {
    if (plano) return undefined
    let vivo = true
    let desmontar = null
    import('./escenaPodio')
      .then(({ montarPodio }) => {
        if (!vivo || !lienzo.current) return
        desmontar = montarPodio(lienzo.current, JSON.parse(clave), { quieto: window.matchMedia('(prefers-reduced-motion: reduce)').matches })
      })
      .catch(() => vivo && setPlano(true))
    return () => {
      vivo = false
      desmontar?.()
    }
  }, [clave, plano])

  return (
    <section className={`flex-podio${plano ? ' is-plano' : ''}`} aria-label="Podio">
      {plano ? null : <canvas ref={lienzo} className="flex-podio__3d" aria-hidden="true" />}
      <ol>
        {tres.map((c, i) => (
          <li key={c.cliente_id} className={`flex-podio__puesto flex-podio__puesto--${i + 1}`}>
            <button type="button" onClick={() => onAbrir(c.cliente_id)} aria-label={`Puesto ${i + 1}: ${c.nombre}, ${c.insignia.wins} ${c.insignia.wins === 1 ? 'win' : 'wins'}`}>
              <span className="flex-podio__escena">
                {plano ? (
                  <>
                    <Avatar persona={{ tipo: 'cliente', nombre: c.nombre, foto_url: c.foto_url }} size={i ? 64 : 80} />
                    <span className="flex-podio__bloque num">{i + 1}</span>
                  </>
                ) : null}
              </span>
              <b className="flex-podio__nombre">{c.nombre}{c.cliente_id === yo ? <em> (vos)</em> : null}</b>
              <span className="flex-podio__wins num">{c.insignia.wins} {c.insignia.wins === 1 ? 'win' : 'wins'}</span>
              <EtiquetaFlex flex={c.insignia} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
