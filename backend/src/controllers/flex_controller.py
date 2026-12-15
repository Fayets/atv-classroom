"""Monday Flex: rango por wins compartidas en #wins (ver flex_service)."""

import asyncio
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from src.controllers.mensajeria_controller import sesion_mensajes
from src.services import flex_service
from src.services.auth_service import es_equipo
from src.services.tiempo_real import hub

router = APIRouter(prefix="/api/flex", tags=["flex"])
logger = logging.getLogger("flex")

_tareas: set = set()


class Correccion(BaseModel):
    cuenta: bool


async def _info_canal(canal_id: int) -> dict:
    from pony.orm import db_session

    from src.models import Canal
    from src.services.mensajeria_service import _info

    def leer():
        with db_session:
            return _info(Canal[canal_id])

    return await run_in_threadpool(leer)


async def avisar(cambios: list[dict]) -> None:
    """Cada cambio va al canal #wins: el mensaje se marca y el rango del autor se actualiza en todos lados."""
    for cambio in cambios:
        ev = await run_in_threadpool(flex_service.evento, cambio)
        await hub.emitir(ev, await _info_canal(cambio["canal_id"]))


async def revisar_y_avisar() -> int:
    cambios = await run_in_threadpool(flex_service.revisar)
    await avisar(cambios)
    return len(cambios)


def revisar_en_segundo_plano(canal_id: int) -> None:
    """Después de publicar o editar en #wins: la IA lo lee enseguida, sin hacer esperar a quien escribe."""
    async def correr():
        try:
            if await run_in_threadpool(flex_service.es_de_wins, canal_id):
                await asyncio.sleep(3)  # si manda la captura y la frase en dos mensajes, van juntos
                await revisar_y_avisar()
        except Exception:
            logger.exception("Flex: falló la revisión al publicar")

    tarea = asyncio.create_task(correr())
    _tareas.add(tarea)
    tarea.add_done_callback(_tareas.discard)


def avisar_borrado(mensaje: dict, canal_id: int) -> None:
    """Un mensaje borrado en #wins deja de contar: el rango del autor baja para todos."""
    autor = mensaje.get("autor") or {}
    if autor.get("tipo") != "cliente" or not autor.get("id"):
        return

    async def correr():
        try:
            if await run_in_threadpool(flex_service.es_de_wins, canal_id):
                flex_service.invalidar()
                await avisar([{"mensaje_id": mensaje["id"], "canal_id": canal_id, "cliente_id": autor["id"], "win": None}])
        except Exception:
            logger.exception("Flex: falló el aviso de borrado")

    tarea = asyncio.create_task(correr())
    _tareas.add(tarea)
    tarea.add_done_callback(_tareas.discard)


@router.get("/rangos")
def rangos(_sesion: dict = Depends(sesion_mensajes)):
    return {"rangos": flex_service.RANGOS, "desde": flex_service.DESDE.isoformat(timespec="seconds") + "Z"}


@router.get("/tabla")
def tabla(sesion: dict = Depends(sesion_mensajes)):
    if not es_equipo(sesion) or sesion.get("miembro_id"):
        raise HTTPException(status_code=403, detail="Solo para el equipo.")
    return flex_service.tabla()


@router.get("/yo")
def mio(sesion: dict = Depends(sesion_mensajes)):
    if es_equipo(sesion) and not sesion.get("miembro_id"):
        raise HTTPException(status_code=404, detail="El Monday Flex es de los clientes.")
    return flex_service.detalle(sesion, sesion["usuario_id"])


@router.get("/clientes/{cliente_id}")
def de_cliente(cliente_id: int, sesion: dict = Depends(sesion_mensajes)):
    return flex_service.detalle(sesion, cliente_id)


@router.put("/mensajes/{mensaje_id}")
async def corregir(mensaje_id: int, body: Correccion, sesion: dict = Depends(sesion_mensajes)):
    if not es_equipo(sesion) or sesion.get("miembro_id"):
        raise HTTPException(status_code=403, detail="Solo el equipo de ATV corrige las wins.")
    cambio = await run_in_threadpool(flex_service.corregir, mensaje_id, body.cuenta, sesion["usuario_id"])
    await avisar([cambio])
    return await run_in_threadpool(flex_service.evento, cambio)


@router.post("/revisar")
async def revisar(sesion: dict = Depends(sesion_mensajes)):
    """Para el admin: que la IA lea ya lo que falta (la primera vez, todo lo compartido desde el 1 de diciembre)."""
    if sesion.get("rol") != "admin" or sesion.get("miembro_id"):
        raise HTTPException(status_code=403, detail="Solo admins.")
    return {"revisados": await revisar_y_avisar()}
