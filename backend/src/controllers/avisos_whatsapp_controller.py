from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from src.controllers.admin_controller import requerir_admin
from src.services.auth_service import es_equipo, obtener_sesion_desde_request
from src.services.avisos_whatsapp_service import AvisosWhatsappServices as AvisosServices

# Avisos por WhatsApp de los pendientes de #updates (ver avisos_service).
router = APIRouter(prefix="/api/avisos-whatsapp", tags=["avisos-whatsapp"])
service = AvisosServices()


def sesion_equipo(sesion: dict = Depends(obtener_sesion_desde_request)) -> dict:
    if not es_equipo(sesion) or sesion.get("miembro_id"):
        raise HTTPException(status_code=403, detail="Solo el equipo de ATV.")
    return sesion


def script_vps(x_avisos_key: str = Header(default="")) -> None:
    if not service.clave_valida(x_avisos_key):
        raise HTTPException(status_code=401, detail="Clave inválida.")


class Ajustes(BaseModel):
    primero: str | None = None
    recordatorio: str | None = None
    renglon: str | None = None
    inicio: str | None = None
    fin: str | None = None
    intervalo_min: int | None = None
    dias: list[int] | None = None
    zona: str | None = None
    espera_min: int | None = None
    tope_dia: int | None = None
    pausa_general: bool | None = None
    copia_a: list[int] | None = None


class Pausa(BaseModel):
    pausado: bool


class Resultado(BaseModel):
    ok: bool
    error: str | None = Field(default=None, max_length=2000)


class Numero(BaseModel):
    numero: str = Field(min_length=6, max_length=30)


class Codigo(BaseModel):
    codigo: str = Field(min_length=4, max_length=10)


class Acepta(BaseModel):
    acepta: bool


# ---- Panel (admin)

@router.get("/panel")
async def panel(_s: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.panel)


@router.get("/historial")
async def historial(_s: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.historial)


@router.put("/ajustes")
async def guardar_ajustes(body: Ajustes, sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.guardar_ajustes, body.model_dump(exclude_none=True), sesion["usuario_id"])


@router.put("/personas/{admin_id}/pausa")
async def pausar(admin_id: int, body: Pausa, sesion: dict = Depends(requerir_admin)):
    return await run_in_threadpool(service.pausar, admin_id, body.pausado, sesion["usuario_id"])


# ---- Mi número (cualquiera del equipo)

@router.get("/mi-whatsapp")
async def mi_whatsapp(sesion: dict = Depends(sesion_equipo)):
    return await run_in_threadpool(service.mi_whatsapp, sesion)


@router.post("/mi-whatsapp/codigo")
async def pedir_codigo(body: Numero, sesion: dict = Depends(sesion_equipo)):
    return await run_in_threadpool(service.pedir_codigo, sesion, body.numero)


@router.post("/mi-whatsapp/verificar")
async def verificar(body: Codigo, sesion: dict = Depends(sesion_equipo)):
    return await run_in_threadpool(service.verificar, sesion, body.codigo)


@router.put("/mi-whatsapp/acepta")
async def aceptar(body: Acepta, sesion: dict = Depends(sesion_equipo)):
    return await run_in_threadpool(service.aceptar, sesion, body.acepta)


@router.delete("/mi-whatsapp")
async def desconectar(sesion: dict = Depends(sesion_equipo)):
    return await run_in_threadpool(service.desconectar, sesion)


# ---- Script del VPS (manda por el número de Theo)

@router.get("/cola", dependencies=[Depends(script_vps)])
async def cola():
    return {"mensajes": await run_in_threadpool(service.cola)}


@router.post("/cola/{envio_id}/resultado", dependencies=[Depends(script_vps)])
async def resultado(envio_id: int, body: Resultado):
    return await run_in_threadpool(service.resultado, envio_id, body.ok, body.error)
