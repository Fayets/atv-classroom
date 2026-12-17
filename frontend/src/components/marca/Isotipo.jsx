// Isotipo "Ø" del Brand System de ATV (Cáscara): dos piezas en L inclinadas. Toma el color del texto
// (currentColor): en carbón sobre fondos claros, en hueso sobre oscuros.
import { TRAZOS_ISOTIPO } from './trazosIsotipo'

export default function Isotipo({ className = '', titulo = '' }) {
  return (
    <svg className={className} viewBox="0 0 205 281" role={titulo ? 'img' : undefined} aria-label={titulo || undefined} aria-hidden={titulo ? undefined : true} fill="currentColor">
      {TRAZOS_ISOTIPO.map((d) => <path key={d} d={d} />)}
    </svg>
  )
}
