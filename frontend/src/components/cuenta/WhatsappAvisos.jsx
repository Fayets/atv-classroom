import { useEffect, useState } from 'react'
import { aceptarAvisos, desconectarWhatsapp, fetchMiWhatsapp, pedirCodigoWhatsapp, verificarWhatsapp } from '../../api/avisosWhatsapp'

const ESTADO = {
  conectado: ['Conectado', 'is-ok'],
  sin_verificar: ['Falta verificar', 'is-espera'],
  invalido: ['Número inválido', 'is-mal'],
  desconectado: ['Desconectado', ''],
}

// Mi cuenta (equipo): el WhatsApp donde le llegan sus pendientes de #updates. Se verifica con un código que
// manda Theo; cambiar el número frena los avisos hasta verificar el nuevo. Los pendientes no se tocan.
export default function WhatsappAvisos() {
  const [estado, setEstado] = useState(null)
  const [numero, setNumero] = useState('')
  const [codigo, setCodigo] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchMiWhatsapp().then((e) => { setEstado(e); setNumero(e.whatsapp || '') }).catch((e) => setError(e.message || 'No se pudo cargar.'))
  }, [])

  async function hacer(que, fn) {
    setOcupado(que)
    setError('')
    try {
      const e = await fn()
      setEstado(e)
      if (que === 'verificar') setCodigo('')
    } catch (e) {
      setError(e.message || 'No se pudo.')
    } finally {
      setOcupado('')
    }
  }

  if (!estado) return <p className="cuenta__cargando">{error || 'Cargando…'}</p>
  const [txt, tono] = ESTADO[estado.estado] || ESTADO.desconectado
  const cambio = numero.replace(/\D/g, '') !== (estado.whatsapp || '').replace(/\D/g, '')
  return (
    <div className="wa-avisos">
      <p className="cuenta-equipo__ayuda">Te llegan tus pendientes de #updates por WhatsApp, desde el número de Theo, hasta que los tildes.</p>
      <p className={`wa-avisos__estado ${tono}`}>{txt}</p>
      <form className="fathom-cuenta__fila" onSubmit={(e) => { e.preventDefault(); hacer('codigo', () => pedirCodigoWhatsapp(numero)) }}>
        <input type="tel" inputMode="tel" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="+54 9 381 555 1234" aria-label="Tu número de WhatsApp" autoComplete="tel" />
        <button type="submit" className="cuenta-boton is-suave" disabled={Boolean(ocupado) || numero.replace(/\D/g, '').length < 10 || (!cambio && estado.estado === 'conectado')}>
          {ocupado === 'codigo' ? 'Mandando…' : estado.codigo_enviado ? 'Mandar otro código' : 'Mandar código'}
        </button>
      </form>
      {estado.codigo_enviado ? (
        <form className="fathom-cuenta__fila" onSubmit={(e) => { e.preventDefault(); hacer('verificar', () => verificarWhatsapp(codigo)) }}>
          <input inputMode="numeric" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código de 4 números" aria-label="Código que te llegó por WhatsApp" maxLength={6} />
          <button type="submit" className="cuenta-boton is-primario" disabled={Boolean(ocupado) || codigo.replace(/\D/g, '').length < 4}>{ocupado === 'verificar' ? 'Verificando…' : 'Verificar'}</button>
        </form>
      ) : null}
      <label className="wa-avisos__acepto">
        <input type="checkbox" checked={estado.acepta} disabled={Boolean(ocupado)} onChange={(e) => hacer('acepta', () => aceptarAvisos(e.target.checked))} />
        Acepto recibir estos avisos por WhatsApp
      </label>
      {estado.whatsapp ? (
        <button type="button" className="cuenta-boton is-peligro" disabled={Boolean(ocupado)} onClick={() => hacer('salir', desconectarWhatsapp)}>Desconectar</button>
      ) : null}
      {error ? <p className="cuenta-error" role="alert">{error}</p> : null}
    </div>
  )
}
