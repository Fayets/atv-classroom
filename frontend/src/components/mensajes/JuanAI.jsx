import { useCallback, useEffect, useState } from 'react'
import { fetchPedidoJuan, pedirJuan } from '../../api/juan'

// Juan AI como CSM, en el panel del chat de un cliente (solo el equipo). "Que conteste" deja un borrador a tu nombre
// arriba de donde escribís; "Abrir en Juan AI" abre la charla en la app de tu Mac con todo el contexto.
const VIVO = ['pendiente', 'tomado']
// Si en este tiempo la app no lo tomó, casi seguro está cerrada.
const SIN_TOMAR_MS = 20000

function estadoTexto(p, demorado) {
  if (!p) return null
  const abrir = p.modo === 'abrir'
  if (p.estado === 'pendiente') return demorado ? 'Abrí Juan AI en tu Mac: lo toma apenas se conecte.' : 'Esperando a tu Juan AI…'
  if (p.estado === 'tomado') return abrir ? 'Abriendo en tu Juan AI…' : 'Juan AI está leyendo el chat…'
  if (p.estado === 'listo') return abrir ? 'Abierto en tu Juan AI.' : 'Listo: el borrador está arriba de donde escribís.'
  if (p.estado === 'error') return p.error || 'Juan AI no pudo. Probá de nuevo.'
  return null
}

export default function JuanAI({ canalId }) {
  const [pedido, setPedido] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [demorado, setDemorado] = useState(false)

  const cargar = useCallback(() => fetchPedidoJuan(canalId).then((r) => setPedido(r?.pedido || null)).catch(() => null), [canalId])

  useEffect(() => {
    setPedido(null)
    setError('')
    cargar()
  }, [cargar])

  const vivo = pedido && VIVO.includes(pedido.estado)
  useEffect(() => {
    if (!vivo) return undefined
    const t = setInterval(cargar, 3000)
    return () => clearInterval(t)
  }, [vivo, cargar])

  useEffect(() => {
    setDemorado(false)
    if (pedido?.estado !== 'pendiente') return undefined
    const pasado = Date.now() - new Date(pedido.creado_en).getTime()
    const t = setTimeout(() => setDemorado(true), Math.max(0, SIN_TOMAR_MS - pasado))
    return () => clearTimeout(t)
  }, [pedido?.id, pedido?.estado, pedido?.creado_en])

  async function pedir(modo) {
    setOcupado(true)
    setError('')
    try {
      setPedido(await pedirJuan(canalId, modo))
    } catch (e) {
      setError(e?.message || 'No se pudo pedir.')
    } finally {
      setOcupado(false)
    }
  }

  const texto = error || estadoTexto(pedido, demorado)
  const mal = Boolean(error) || pedido?.estado === 'error'
  return (
    <section className="msj-juan" aria-label="Juan AI">
      <div className="msj-juan__cab">
        <span className="msj-juan__logo" aria-hidden="true">J</span>
        <b>Juan AI</b>
        <span>lee el chat, el plan y las llamadas</span>
      </div>
      <div className="msj-juan__botones">
        <button type="button" className="is-principal" disabled={ocupado || vivo} onClick={() => pedir('borrador')}>
          Que conteste Juan AI
        </button>
        <button type="button" disabled={ocupado || vivo} onClick={() => pedir('abrir')}>
          Abrir en Juan AI
        </button>
      </div>
      {texto ? (
        <p className={`msj-juan__estado${mal ? ' is-error' : ''}${vivo ? ' is-vivo' : ''}`} role={mal ? 'alert' : 'status'}>
          {texto}
        </p>
      ) : null}
    </section>
  )
}
