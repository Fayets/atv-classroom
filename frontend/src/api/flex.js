import { request } from './client'

// Monday Flex: el rango de cada cliente por las wins que compartió en #wins (desde el 1 de diciembre).
export const fetchFlexMio = () => request('/api/flex/yo')
export const fetchFlexCliente = (clienteId) => request(`/api/flex/clientes/${clienteId}`)
export const fetchFlexTabla = () => request('/api/flex/tabla')
export const corregirWin = (mensajeId, cuenta) => request(`/api/flex/mensajes/${mensajeId}`, { method: 'PUT', body: JSON.stringify({ cuenta }) })
export const revisarWins = () => request('/api/flex/revisar', { method: 'POST' })

// Los mismos rangos que el servidor, para dibujar la escalera sin esperar.
export const RANGOS = [
  { clave: 'rookie', nombre: 'Rookie', wins: 1 },
  { clave: 'rising_star', nombre: 'Rising Star', wins: 3 },
  { clave: 'winner', nombre: 'Winner', wins: 5 },
  { clave: 'elite_winner', nombre: 'Elite Winner', wins: 10 },
  { clave: 'atv_legend', nombre: 'ATV Legend', wins: 20 },
]

// Al cambiar una win (la IA la contó, el equipo la corrigió, se borró) las pantallas abiertas se enteran.
export const FLEX_CAMBIO = 'atv:flex'
