import { useCallback, useEffect, useState } from 'react'
import { fetchHistorialAvisos, fetchPanelAvisos, guardarAjustesAvisos, pausarAvisos } from '../api/avisosWhatsapp'
import AppHeader from '../components/AppHeader'
import '../styles/avisos-whatsapp.css'

const ESTADOS = {
  activo: ['Activo', 'ok'],
  estabilizando: ['Esperando cambios', 'espera'],
  sin_pendientes: ['Sin pendientes', 'gris'],
  fuera_de_horario: ['Fuera de horario', 'gris'],
  tope: ['Tope del día', 'gris'],
  pausado: ['Pausado a mano', 'gris'],
  pausa_general: ['Pausa general', 'gris'],
  sin_numero: ['No se puede avisar · sin número', 'mal'],
  sin_verificar: ['Falta verificar el número', 'espera'],
  invalido: ['Número inválido', 'mal'],
  sin_aceptar: ['No aceptó los avisos', 'espera'],
}
const TIPOS = { primero: 'Primero del día', recordatorio: 'Recordatorio', codigo: 'Código de verificación', copia: 'Copia a Mauri' }
const ESTADO_ENVIO = { enviado: ['Entregado', 'ok'], fallido: ['No salió', 'mal'], enviando: ['Saliendo', 'espera'], pendiente: ['En cola', 'espera'], cancelado: ['Cancelado', 'gris'] }
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const hora = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  const hoy = new Date()
  const hm = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  return d.toDateString() === hoy.toDateString() ? hm : `${d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })} ${hm}`
}

function Equipo({ equipo, alPausar, ocupado }) {
  return (
    <div className="av-caja av-tabla">
      <table>
        <thead>
          <tr><th>Responsable</th><th>WhatsApp</th><th>Pendientes</th><th>Estado del aviso</th><th>Último envío</th><th>Próximo</th><th>Avisos</th></tr>
        </thead>
        <tbody>
          {equipo.map((p) => {
            const [txt, tono] = ESTADOS[p.estado] || [p.estado, 'gris']
            const etiqueta = p.estado === 'estabilizando' && p.espera_min ? `${txt} · ${p.espera_min} min` : txt
            return (
              <tr key={p.id}>
                <td className="av-nombre" title={p.items.map((i) => `${i.cliente || ''} · ${i.tipo || ''}: ${i.mision}`).join('\n')}>{p.nombre}</td>
                <td>{p.whatsapp ? <>{p.whatsapp} <span className={`av-mini is-${p.conexion === 'conectado' ? 'ok' : 'espera'}`}>· {p.conexion === 'conectado' ? 'verificado' : 'falta verificar'}</span></> : <span className="av-mini is-mal">Sin número</span>}</td>
                <td className={p.pendientes ? 'av-num' : 'av-num is-cero'}>{p.pendientes}</td>
                <td><span className={`av-chip is-${tono}`}>{etiqueta}</span></td>
                <td className="av-gris">{hora(p.ultimo)}</td>
                <td>{p.proximo && ['activo', 'estabilizando'].includes(p.estado) ? hora(p.proximo) : <span className="av-gris">—</span>}</td>
                <td>
                  <button type="button" className={`av-boton${p.pausado ? ' is-rojo' : ''}`} disabled={ocupado === p.id} onClick={() => alPausar(p)}>
                    {p.pausado ? 'Reanudar' : 'Pausar'}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Ajustes({ ajustes, alGuardar }) {
  const [f, setF] = useState(ajustes)
  const [estado, setEstado] = useState('')
  useEffect(() => setF(ajustes), [ajustes])
  const campo = (k) => (e) => setF({ ...f, [k]: e.target.value })
  async function guardar(e) {
    e.preventDefault()
    setEstado('Guardando…')
    try {
      await alGuardar({ ...f, intervalo_min: Number(f.intervalo_min), espera_min: Number(f.espera_min), tope_dia: Number(f.tope_dia) })
      setEstado('Guardado')
    } catch (err) {
      setEstado(err.message || 'No se pudo guardar')
    }
  }
  const dia = (i) => setF({ ...f, dias: f.dias.includes(i) ? f.dias.filter((d) => d !== i) : [...f.dias, i].sort() })
  return (
    <form className="av-ajustes" onSubmit={guardar}>
      <div className="av-caja av-col">
        <h2>Mensaje</h2>
        <label>Primer mensaje del día<textarea rows={4} value={f.primero} onChange={campo('primero')} /></label>
        <label>Recordatorio<textarea rows={3} value={f.recordatorio} onChange={campo('recordatorio')} /></label>
        <label>Cada pendiente de la lista<textarea rows={2} value={f.renglon} onChange={campo('renglon')} /></label>
        <p className="av-ayuda">Variables: {'{nombre} {cantidad} {lista}'} · en cada pendiente {'{n} {prioridad} {cliente} {tipo} {mision} {link}'}. Van ordenados por prioridad y después por antigüedad.</p>
      </div>
      <div className="av-caja av-grilla">
        <h2>Horarios</h2>
        <label>Empieza<input type="time" value={f.inicio} onChange={campo('inicio')} /></label>
        <label>Termina<input type="time" value={f.fin} onChange={campo('fin')} /></label>
        <label>Cada (minutos)<input type="number" min={15} max={720} value={f.intervalo_min} onChange={campo('intervalo_min')} /></label>
        <label>Espera tras editar (min)<input type="number" min={0} max={120} value={f.espera_min} onChange={campo('espera_min')} /></label>
        <label>Tope por día<input type="number" min={1} max={30} value={f.tope_dia} onChange={campo('tope_dia')} /></label>
        <label>Zona horaria<input value={f.zona} onChange={campo('zona')} /></label>
        <div className="av-dias">
          <span>Días</span>
          <div>
            {DIAS.map((d, i) => (
              <button type="button" key={d} className={f.dias.includes(i) ? 'is-on' : ''} aria-pressed={f.dias.includes(i)} onClick={() => dia(i)}>{d}</button>
            ))}
          </div>
        </div>
        <div className="av-guardar">
          <button type="submit" className="av-boton is-lleno">Guardar</button>
          {estado ? <span role="status">{estado}</span> : null}
        </div>
      </div>
    </form>
  )
}

function Historial({ envios }) {
  if (!envios.length) return <p className="av-gris">Todavía no salió ningún aviso.</p>
  return (
    <div className="av-caja av-tabla">
      <table>
        <thead><tr><th>Cuándo</th><th>A quién</th><th>Tipo</th><th>Pendientes</th><th>Estado</th></tr></thead>
        <tbody>
          {envios.map((e) => {
            const [txt, tono] = ESTADO_ENVIO[e.estado] || [e.estado, 'gris']
            return (
              <tr key={e.id}>
                <td className="av-gris">{hora(e.cuando)}</td>
                <td>{e.persona}</td>
                <td>{TIPOS[e.tipo] || e.tipo}</td>
                <td>{e.tipo === 'codigo' ? '—' : e.cantidad}</td>
                <td className={`av-estado is-${tono}`} title={e.error || ''}>{txt}{e.intentos > 1 ? ` · ${e.intentos} intentos` : ''}{e.error && e.estado === 'fallido' ? ` · ${e.error}` : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function AvisosPage() {
  const [pestana, setPestana] = useState('equipo')
  const [panel, setPanel] = useState(null)
  const [envios, setEnvios] = useState([])
  const [ocupado, setOcupado] = useState(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const [p, h] = await Promise.all([fetchPanelAvisos(), fetchHistorialAvisos()])
      setPanel(p)
      setEnvios(h)
      setError('')
    } catch (e) {
      setError(e.message || 'No se pudo cargar.')
    }
  }, [])

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, 60000)
    return () => clearInterval(t)
  }, [cargar])

  async function pausar(p) {
    setOcupado(p.id)
    try {
      await pausarAvisos(p.id, !p.pausado)
      await cargar()
    } finally {
      setOcupado(null)
    }
  }

  async function pausaGeneral() {
    await guardarAjustesAvisos({ pausa_general: !panel.ajustes.pausa_general })
    await cargar()
  }

  async function guardar(datos) {
    await guardarAjustesAvisos(datos)
    await cargar()
  }

  const general = panel?.ajustes?.pausa_general
  return (
    <div className="app-shell admin-page">
      <AppHeader />
      <main className="admin-page__main av-main">
        <header className="av-cabeza">
          <div>
            <h1 className="admin-page__title">Avisos por WhatsApp</h1>
            <p className="av-gris">Los pendientes de #updates de cada responsable, por el número de Theo</p>
          </div>
          {panel ? (
            <button type="button" className={`av-boton${general ? ' is-rojo' : ''}`} onClick={pausaGeneral}>
              {general ? 'Reanudar todos los avisos' : 'Pausar todos los avisos'}
            </button>
          ) : null}
        </header>
        <div className="av-pestanas" role="tablist">
          {[['equipo', 'Equipo'], ['ajustes', 'Mensaje y horarios'], ['historial', 'Historial']].map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={pestana === k} className={pestana === k ? 'is-on' : ''} onClick={() => setPestana(k)}>{t}</button>
          ))}
        </div>
        {error ? <p className="av-error" role="alert">{error}</p> : null}
        {!panel ? <p className="av-gris">Cargando…</p> : null}
        {panel && pestana === 'equipo' ? <Equipo equipo={panel.equipo} alPausar={pausar} ocupado={ocupado} /> : null}
        {panel && pestana === 'ajustes' ? <Ajustes ajustes={panel.ajustes} alGuardar={guardar} /> : null}
        {panel && pestana === 'historial' ? <Historial envios={envios} /> : null}
      </main>
    </div>
  )
}
