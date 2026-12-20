from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool

from src.controllers.admin_controller import requerir_admin
from src.services import dispositivos_service
from src.services.auth_service import es_equipo, obtener_sesion_desde_request
from src.services.clientes_service import ClientesServices

router = APIRouter(prefix="/api/admin/clientes", tags=["clientes"])
service = ClientesServices()


@router.get("")
async def carpeta(_sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.carpeta)


@router.get("/{cliente_id}/dispositivos")
async def dispositivos(cliente_id: int, _sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(dispositivos_service.de_cliente, cliente_id)


# Admins y coaches (no el cliente ni su equipo): la última conexión en el panel del chat.
def requerir_equipo(sesion: dict = Depends(obtener_sesion_desde_request)) -> dict:
    if not es_equipo(sesion) or sesion.get("miembro_id"):
        raise HTTPException(status_code=403, detail="Acceso denegado.")
    return sesion


@router.get("/{cliente_id}/ultima-conexion")
async def ultima_conexion(cliente_id: int, _sesion: dict = Depends(requerir_equipo)):
    return await run_in_threadpool(dispositivos_service.ultima_conexion, cliente_id)


@router.delete("/dispositivos/{sesion_id}")
async def cerrar_dispositivo(sesion_id: int, _sesion: dict = Depends(requerir_admin)):
    await run_in_threadpool(dispositivos_service.cerrar_de_cliente, sesion_id)
    return {"ok": True}


@router.get("/{cliente_id}")
async def ficha(cliente_id: int, _sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.ficha, cliente_id)
