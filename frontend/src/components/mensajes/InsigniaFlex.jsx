import '../../styles/flex.css'

// Monday Flex, como un rol de Discord: la etiqueta del rango al lado del nombre y el número de wins sobre la
// foto. Solo los clientes con al menos una win contada (desde el 1 de diciembre) la llevan.

export function EtiquetaFlex({ flex, onClick }) {
  if (!flex) return null
  const titulo = `${flex.nombre} · ${flex.wins} ${flex.wins === 1 ? 'win' : 'wins'} en el Monday Flex`
  return (
    <span
      className={`flex-tag flex-tag--${flex.rango}`}
      title={titulo}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick(e) : undefined}
    >
      <i aria-hidden="true" />
      {flex.nombre}
    </span>
  )
}

// El resumen de la win, salvo que sea el mismo texto del mensaje (cuando la cuenta el equipo a mano, el servidor
// guarda el comienzo del texto como resumen para que la IA detecte repetidas).
export function resumenWin(resumen, texto) {
  if (!resumen) return null
  const limpio = (s) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim()
  return limpio(texto).startsWith(limpio(resumen)) ? null : resumen
}

// El avatar con el contador de wins abajo a la derecha (el circulito del rol).
export function ConContador({ flex, children }) {
  if (!flex) return children
  return (
    <span className="flex-av">
      {children}
      <span className={`flex-av__n flex-av__n--${flex.rango}`} aria-label={`${flex.wins} wins`}>
        {flex.wins > 99 ? '99+' : flex.wins}
      </span>
    </span>
  )
}
