import { request } from './client'

// Juan AI como CSM: el botón del chat deja un pedido; lo toma la app de Juan AI de quien lo pidió.
export const pedirJuan = (canalId, modo = 'borrador') =>
  request('/api/juan/pedidos', { method: 'POST', body: JSON.stringify({ canal_id: canalId, modo }) })

export const fetchPedidoJuan = (canalId) => request(`/api/juan/pedidos?canal_id=${canalId}`)
