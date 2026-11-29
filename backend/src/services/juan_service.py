"""Juan AI como CSM del classroom.

Alguien del equipo toca, en el chat de un cliente, "Que conteste Juan AI" (modo "borrador") o "Abrir en Juan AI"
(modo "abrir"). Queda un pedido en fila a su nombre. Lo toma su Juan AI (la app de su compu, entrando con su clave
personal, la misma de "Entrar con el classroom"): lee el resumen del cliente y su voz, busca en el método de Juan y
deja la respuesta como borrador del piloto a nombre de esa persona (no sale hasta que la manda). Si la app está
cerrada, el pedido espera; pasado un día, vence.
"""

from datetime import datetime, timedelta

from fastapi import HTTPException
from pony.orm import db_session

from src.db import DB_SCHEMA
from src.models import Canal, JuanPedido
from src.services.auth_service import es_equipo

MODOS = ("borrador", "abrir")
ORIGENES = ("boton", "sin_respuesta")
VENCE = timedelta(hours=24)
# El mismo pedido dos veces seguidas (doble clic, o tocar de nuevo mientras escribe) es uno solo.
REPETIDO = timedelta(minutes=10)
# Lo que la app tomó y no terminó (se cerró a la mitad) vuelve a la fila.
TOMADO_SIN_TERMINAR = timedelta(minutes=10)
# Lo que la caja del chat muestra: el último pedido de quien mira, si es reciente.
RECIENTE = timedelta(hours=2)


def _iso(d: datetime | None) -> str | None:
    return d.isoformat() + "Z" if d else None


def _dict(p: JuanPedido) -> dict:
    return {
        "id": p.id, "canal_id": p.canal_id, "admin_id": p.admin_id, "modo": p.modo, "origen": p.origen,
        "estado": p.estado, "borrador_id": p.borrador_id, "error": p.error,
        "creado_en": _iso(p.creado_en), "tomado_en": _iso(p.tomado_en), "listo_en": _iso(p.listo_en),
    }


def _del_admin(admin_id: int, *, canal_id: int | None = None, estados: tuple[str, ...] | None = None, desde: datetime | None = None) -> list:
    """Los pedidos de una persona, del más nuevo al más viejo (filtrados en Python: son pocos)."""
    filas = JuanPedido.select_by_sql(
        f'SELECT * FROM "{DB_SCHEMA}"."juan_pedidos" WHERE admin_id = $admin_id ORDER BY id DESC LIMIT 200'
    )
    return [
        p for p in filas
        if p.admin_id == admin_id
        and (canal_id is None or p.canal_id == canal_id)
        and (estados is None or p.estado in estados)
        and (desde is None or p.creado_en >= desde)
    ]


def pedir(sesion: dict, canal_id: int, modo: str, origen: str = "boton", ahora: datetime | None = None) -> dict:
    """El botón del chat. Solo el equipo, solo en chats de clientes que esa persona ve."""
    if not es_equipo(sesion):
        raise HTTPException(status_code=403, detail="Juan AI en el classroom es solo para el equipo.")
    if modo not in MODOS or origen not in ORIGENES:
        raise HTTPException(status_code=422, detail="Pedido no válido.")
    ahora = ahora or datetime.utcnow()
    admin_id = sesion["usuario_id"]
    from src.services.mensajeria_service import _canal_visible

    with db_session:
        _canal_visible(sesion, canal_id)
        canal = Canal.get(id=canal_id)
        if canal is None or canal.tipo != "cliente":
            raise HTTPException(status_code=404, detail="Juan AI contesta en los chats de clientes.")
        abierto = next(iter(_del_admin(admin_id, canal_id=canal_id, estados=("pendiente", "tomado"), desde=ahora - REPETIDO)), None)
        if abierto is not None and abierto.modo == modo:
            return _dict(abierto)
        return _dict(JuanPedido(canal_id=canal_id, admin_id=admin_id, modo=modo, origen=origen, creado_en=ahora))


def del_canal(sesion: dict, canal_id: int, ahora: datetime | None = None) -> dict | None:
    """El último pedido de quien mira en este chat, si es reciente: para la caja de Juan AI."""
    if not es_equipo(sesion):
        raise HTTPException(status_code=403, detail="Juan AI en el classroom es solo para el equipo.")
    ahora = ahora or datetime.utcnow()
    with db_session:
        p = next(iter(_del_admin(sesion["usuario_id"], canal_id=canal_id, desde=ahora - RECIENTE)), None)
        return _dict(p) if p else None


def pendientes(admin_id: int, ahora: datetime | None = None) -> list[dict]:
    """Lo que tiene que hacer el Juan AI de esta persona, el más viejo primero. Lo viejo vence; lo que quedó tomado
    a la mitad (se cerró la app) vuelve a la fila."""
    ahora = ahora or datetime.utcnow()
    with db_session:
        vivos = []
        for p in _del_admin(admin_id, estados=("pendiente", "tomado")):
            if ahora - p.creado_en > VENCE:
                p.estado = "vencido"
            elif p.estado == "tomado" and p.tomado_en and ahora - p.tomado_en > TOMADO_SIN_TERMINAR:
                p.estado = "pendiente"
                vivos.append(p)
            elif p.estado == "pendiente":
                vivos.append(p)
        return [_dict(p) for p in sorted(vivos, key=lambda x: x.id)]


def _suyo(admin_id: int, pedido_id: int) -> JuanPedido:
    p = JuanPedido.get(id=pedido_id)
    if p is None or p.admin_id != admin_id:
        raise HTTPException(status_code=404, detail="Ese pedido no existe.")
    return p


def tomar(admin_id: int, pedido_id: int, ahora: datetime | None = None) -> dict:
    """La app lo toma antes de trabajar: si dos compus de la misma persona miran a la vez, lo hace una sola."""
    with db_session:
        p = _suyo(admin_id, pedido_id)
        if p.estado != "pendiente":
            raise HTTPException(status_code=409, detail="Ese pedido ya lo tomó otra compu o ya está listo.")
        p.estado = "tomado"
        p.tomado_en = ahora or datetime.utcnow()
        return _dict(p)


def terminar(admin_id: int, pedido_id: int, borrador_id: int | None = None, error: str | None = None, ahora: datetime | None = None) -> dict:
    with db_session:
        p = _suyo(admin_id, pedido_id)
        if p.estado not in ("pendiente", "tomado"):
            raise HTTPException(status_code=409, detail="Ese pedido ya estaba cerrado.")
        p.estado = "error" if error else "listo"
        p.error = (error or "")[:500] or None
        p.borrador_id = borrador_id
        p.listo_en = ahora or datetime.utcnow()
        return _dict(p)
