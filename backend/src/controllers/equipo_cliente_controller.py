from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from src.controllers.admin_controller import requerir_admin
from src.services.auth_service import es_equipo, obtener_sesion_desde_request
from src.services.equipo_cliente_service import EquipoClienteServices

router = APIRouter(tags=["equipo-cliente"])
service = EquipoClienteServices()


class Miembro(BaseModel):
    email: str
    nombre: str
    rol: str


class Limites(BaseModel):
    planes: dict[str, int]


def requerir_equipo(sesion: dict = Depends(obtener_sesion_desde_request)) -> dict:
    if not es_equipo(sesion):
        raise HTTPException(status_code=403, detail="Acceso denegado.")
    return sesion


# El cliente ve su equipo en "Mi cuenta"; sumar, editar y sacar quedó para ATV (responden 403 con el aviso).
@router.get("/api/cuenta/equipo")
async def listar(sesion: dict = Depends(obtener_sesion_desde_request)):
    return await run_in_threadpool(service.listar, sesion)


@router.post("/api/cuenta/equipo")
async def agregar(datos: Miembro, sesion: dict = Depends(obtener_sesion_desde_request)):
    return await run_in_threadpool(service.agregar, sesion, datos.email, datos.nombre, datos.rol)


@router.patch("/api/cuenta/equipo/{miembro_id}")
async def editar(miembro_id: int, datos: Miembro, sesion: dict = Depends(obtener_sesion_desde_request)):
    return await run_in_threadpool(service.editar, sesion, miembro_id, datos.email, datos.nombre, datos.rol)


@router.delete("/api/cuenta/equipo/{miembro_id}")
async def quitar(miembro_id: int, sesion: dict = Depends(obtener_sesion_desde_request)):
    return await run_in_threadpool(service.quitar, sesion, miembro_id)


# ATV decide el cupo por plan.
@router.get("/api/admin/equipos-clientes")
async def limites(_sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.limites)


@router.put("/api/admin/equipos-clientes")
async def guardar_limites(datos: Limites, _sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.guardar_limites, datos.planes)


# El equipo de ATV maneja el equipo de cada cliente (acción rápida del chat).
@router.get("/api/equipo-cliente/{cliente_id}")
async def de_cliente(cliente_id: int, _sesion: dict = Depends(requerir_equipo)):
    return await run_in_threadpool(service.de_cliente, cliente_id)


@router.post("/api/equipo-cliente/{cliente_id}")
async def sumar_a(cliente_id: int, datos: Miembro, _sesion: dict = Depends(requerir_equipo)):
    return await run_in_threadpool(service.sumar_a, cliente_id, datos.email, datos.nombre, datos.rol)


@router.delete("/api/equipo-cliente/{cliente_id}/{miembro_id}")
async def sacar_de(cliente_id: int, miembro_id: int, _sesion: dict = Depends(requerir_equipo)):
    return await run_in_threadpool(service.sacar_de, cliente_id, miembro_id)
