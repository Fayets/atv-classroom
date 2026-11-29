from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from src.controllers.mensajeria_controller import sesion_mensajes
from src.services import juan_service

# Juan AI como CSM: el botón del chat de un cliente (solo el equipo). La respuesta la escribe la app de Juan AI de quien
# lo pidió y la deja como borrador del piloto (ver juan_service y /api/agentes/juan/*).
router = APIRouter(prefix="/api/juan", tags=["juan"])


class Pedido(BaseModel):
    canal_id: int
    modo: str = "borrador"


@router.post("/pedidos")
def pedir(body: Pedido, sesion: dict = Depends(sesion_mensajes)):
    return juan_service.pedir(sesion, body.canal_id, body.modo)


@router.get("/pedidos")
def del_canal(canal_id: int = Query(...), sesion: dict = Depends(sesion_mensajes)):
    return {"pedido": juan_service.del_canal(sesion, canal_id)}
