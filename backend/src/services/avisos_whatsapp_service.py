"""Avisos por WhatsApp de los pendientes de #updates.

Cada persona del equipo tiene UNA lista: los renglones sin tildar del último update donde Mauri la nombró
("@Juampi" y abajo sus renglones). El classroom decide qué mandar y cuándo; un script del VPS
(deploy/theo/avisos-updates.py) pide la cola cada minuto, lo manda por el número de Theo y avisa cómo le fue.

Reglas:
- El estado de cada renglón es el tilde. Tildado sale del próximo aviso al instante; destildado vuelve.
- Si la lista cambia (un update nuevo o editado), se espera `espera_min` sin cambios antes de mandar la versión
  nueva. La espera no corre el horario de los recordatorios.
- Un primer mensaje por día (solo si hay pendientes) y después un recordatorio cada `intervalo_min`, dentro del
  horario y los días elegidos, con tope diario. Lo que no salió no se acumula: después de un corte sale uno solo.
- Para recibir: número verificado con un código, aceptar los avisos y no estar en pausa (ni la pausa general).
"""

import hashlib
import hmac
import json
import logging
import re
import secrets
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from decouple import config
from fastapi import HTTPException
from pony.orm import db_session

from src.db import DB_SCHEMA, db
from src.models import Admin, AvisoAjustes, AvisoEnvio, AvisoEvento, AvisoPersona
from src.services.updates_service import _clientes_por_slug, _equipo_por_nombre, desarmar, nucleo

logger = logging.getLogger(__name__)

CLASSROOM_URL = config("CLASSROOM_URL", default="https://classroom.atvos.io").rstrip("/")
DIAS_ATRAS = 4  # updates que se miran para armar las listas
REINTENTOS = 3
CODIGO_MINUTOS = 15

AJUSTES_BASE = {
    "primero": "Buen día {nombre}. Tenés {cantidad} pendientes en #updates:\n\n{lista}",
    "recordatorio": "{nombre}, siguen {cantidad} pendientes sin tildar:\n\n{lista}",
    "renglon": "{n}. {prioridad}{cliente} · {tipo}: {mision}\n{link}",
    "inicio": "09:00",
    "fin": "21:00",
    "intervalo_min": 120,
    "dias": [0, 1, 2, 3, 4],  # lunes = 0
    "zona": "America/Argentina/Buenos_Aires",
    "espera_min": 10,
    "tope_dia": 6,
    "pausa_general": False,
    "copia_a": [1078],  # a quién le llega una copia de cada aviso que sale (Mauri)
}


# ---------- Ajustes ----------


def ajustes() -> dict:
    fila = AvisoAjustes.get(id=1)
    datos = dict(AJUSTES_BASE)
    if fila is not None:
        try:
            datos.update(json.loads(fila.datos_json))
        except ValueError:
            pass
    return datos


def _hora(t: str) -> tuple[int, int]:
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", (t or "").strip())
    if not m or int(m.group(1)) > 23 or int(m.group(2)) > 59:
        raise HTTPException(status_code=422, detail=f"Hora inválida: {t}")
    return int(m.group(1)), int(m.group(2))


def guardar_ajustes(cambios: dict, admin_id: int) -> dict:
    with db_session:
        datos = ajustes()
        for k in ("primero", "recordatorio", "renglon"):
            if k in cambios:
                texto = str(cambios[k] or "").strip()
                if not texto or len(texto) > 2000:
                    raise HTTPException(status_code=422, detail="La plantilla no puede quedar vacía ni pasar los 2000 caracteres.")
                if k != "renglon" and "{lista}" not in texto:
                    raise HTTPException(status_code=422, detail="La plantilla tiene que llevar {lista}.")
                datos[k] = texto
        for k in ("inicio", "fin"):
            if k in cambios:
                _hora(cambios[k])
                datos[k] = cambios[k].strip()
        if _hora(datos["inicio"]) >= _hora(datos["fin"]):
            raise HTTPException(status_code=422, detail="La hora de inicio tiene que ser antes que la de fin.")
        limites = {"intervalo_min": (15, 720), "espera_min": (0, 120), "tope_dia": (1, 30)}
        for k, (lo, hi) in limites.items():
            if k in cambios:
                v = int(cambios[k])
                if not lo <= v <= hi:
                    raise HTTPException(status_code=422, detail=f"{k} tiene que estar entre {lo} y {hi}.")
                datos[k] = v
        if "dias" in cambios:
            dias = sorted({int(d) for d in cambios["dias"] if 0 <= int(d) <= 6})
            if not dias:
                raise HTTPException(status_code=422, detail="Elegí al menos un día.")
            datos["dias"] = dias
        if "zona" in cambios:
            try:
                ZoneInfo(cambios["zona"])
            except Exception:
                raise HTTPException(status_code=422, detail="Zona horaria inválida.")
            datos["zona"] = cambios["zona"]
        if "pausa_general" in cambios:
            datos["pausa_general"] = bool(cambios["pausa_general"])
        if "copia_a" in cambios:
            datos["copia_a"] = sorted({int(x) for x in (cambios["copia_a"] or [])})
        fila = AvisoAjustes.get(id=1)
        if fila is None:
            AvisoAjustes(id=1, datos_json=json.dumps(datos, ensure_ascii=False), actualizado_por=admin_id)
        else:
            fila.datos_json = json.dumps(datos, ensure_ascii=False)
            fila.actualizado_por = admin_id
            fila.actualizado_en = datetime.utcnow()
        if "pausa_general" in cambios:
            AvisoEvento(admin_id=admin_id, evento="pausa_general" if datos["pausa_general"] else "reanuda_general")
        return datos


# ---------- Las listas de pendientes ----------


def _espera(horas: float | None) -> str:
    if not horas:
        return ""
    d, h = divmod(int(round(horas)), 24)
    return f"{d}d {h}h" if d else f"{h}h"


def listas() -> dict[int, list[dict]]:
    """Por persona del equipo, sus renglones sin tildar del último update que la nombra."""
    canales = [int(i) for i in db.select(f'SELECT id FROM "{DB_SCHEMA}"."canales" WHERE tipo = \'grupo\' AND nombre ILIKE \'%updates%\'')]
    if not canales:
        return {}
    lista_c = ",".join(str(i) for i in canales)
    desde = datetime.utcnow() - timedelta(days=DIAS_ATRAS)
    mensajes = db.select(
        f'SELECT id, texto FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal IN ({lista_c}) AND autor_tipo = \'admin\' '
        "AND NOT borrado AND creado_en > $desde ORDER BY creado_en DESC, id DESC"
    )
    if not mensajes:
        return {}
    ids = ",".join(str(int(m[0])) for m in mensajes)
    tildes: dict[int, set[str]] = {}
    for mid, clave in db.select(f'SELECT mensaje_id, clave FROM "{DB_SCHEMA}"."mensajes_tildes" WHERE mensaje_id IN ({ids})'):
        tildes.setdefault(int(mid), set()).add(nucleo(clave))
    equipo, clientes = _equipo_por_nombre(), _clientes_por_slug()
    salida: dict[int, list[dict]] = {}
    vistos: set[int] = set()
    for mid, texto in mensajes:
        hechos = tildes.get(int(mid), set())
        en_este: dict[int, list[dict]] = {}
        for r in desarmar(texto):
            nombre = r["responsable"].lower()
            aid = equipo.get(nombre) or equipo.get(nombre.split(" ")[0])
            if not aid or aid in vistos:
                continue
            item = {**r, "mensaje_id": int(mid), "hecho": r["clave"] in hechos}
            canal = clientes.get(r["slug"] or "", (None, None))[1]
            item["canal_id"] = canal
            en_este.setdefault(aid, []).append(item)
        for aid, items in en_este.items():
            vistos.add(aid)
            pendientes = [i for i in items if not i["hecho"]]
            # Prioridad: ⚠️ primero, después lo que más espera, después el orden en que Mauri lo puso.
            pendientes.sort(key=lambda i: (not i["alerta"], -(i["espera_horas"] or 0)))
            salida[aid] = pendientes
    return salida


def _link(item: dict, admin: Admin, canales_coach: set[int] | None) -> str:
    canal = item.get("canal_id")
    if not canal:
        return ""
    if admin.rol == "coach" and canales_coach is not None and canal not in canales_coach:
        return ""  # no lo puede abrir: mejor sin link que uno que rebota
    return f"{CLASSROOM_URL}/mensajes?c={canal}"


def _renglon(plantilla: str, n: int, item: dict, link: str) -> str:
    prioridad = "URGENTE · " if item["alerta"] else (f"ESPERANDO {_espera(item['espera_horas'])} · " if item["espera_horas"] else "")
    texto = plantilla
    for k, v in {"n": str(n), "prioridad": prioridad, "cliente": item["slug"] or "", "tipo": item["tipo"] or "Pendiente",
                 "mision": item["tarea"] or item["clave"], "link": link}.items():
        texto = texto.replace("{" + k + "}", v)
    return texto.strip()


def armar_texto(tipo: str, admin: Admin, items: list[dict], aj: dict) -> str:
    from src.services.mensajeria_service import canales_de_coach

    coach = canales_de_coach(admin.id) if admin.rol == "coach" else None
    lineas = [_renglon(aj["renglon"], i + 1, it, _link(it, admin, coach)) for i, it in enumerate(items)]
    nombre = (admin.nombre or "").strip().split(" ")[0] or "Hola"
    texto = aj[tipo]
    for k, v in {"nombre": nombre, "cantidad": str(len(items)), "lista": "\n\n".join(lineas)}.items():
        texto = texto.replace("{" + k + "}", v)
    return texto.strip()


# ---------- El reloj de cada persona ----------


def _ahora_local(aj: dict, ahora: datetime) -> datetime:
    return ahora.replace(tzinfo=ZoneInfo("UTC")).astimezone(ZoneInfo(aj["zona"]))


def _en_horario(aj: dict, local: datetime) -> bool:
    if local.weekday() not in aj["dias"]:
        return False
    hm = (local.hour, local.minute)
    return _hora(aj["inicio"]) <= hm < _hora(aj["fin"])


def _hash(items: list[dict]) -> str:
    return hashlib.sha256("\n".join(sorted(i["clave"] for i in items)).encode()).hexdigest()


def _estable(p: AvisoPersona, items: list[dict], aj: dict, ahora: datetime, guardar: bool) -> tuple[list[dict], int]:
    """Lo que se puede mandar ya y los minutos que faltan para que la última edición se asiente."""
    h = _hash(items)
    cand_hash, cand_en = p.candidata_hash, p.candidata_en
    estable = set(json.loads(p.estable_json or "[]"))
    if h != cand_hash:
        cand_hash, cand_en = h, ahora
    faltan = 0
    if cand_en and ahora - cand_en >= timedelta(minutes=aj["espera_min"]):
        estable = {i["clave"] for i in items}
    elif cand_en:
        faltan = max(1, int((cand_en + timedelta(minutes=aj["espera_min"]) - ahora).total_seconds() // 60) + 1)
    if guardar:
        p.candidata_hash, p.candidata_en, p.estable_json = cand_hash, cand_en, json.dumps(sorted(estable), ensure_ascii=False)
    # Lo tildado o sacado ya no está en items: sale al instante. Lo nuevo espera a asentarse.
    return [i for i in items if i["clave"] in estable], (faltan if any(i["clave"] not in estable for i in items) else 0)


def _primero(filas):
    filas = list(filas)
    return filas[0] if filas else None


def _persona(admin_id: int) -> AvisoPersona:
    p = AvisoPersona.get(admin_id=admin_id)
    return p if p is not None else AvisoPersona(admin_id=admin_id)


def _evaluar(admin: Admin, p: AvisoPersona | None, items: list[dict], aj: dict, ahora: datetime, guardar: bool) -> dict:
    """El estado del aviso de una persona y, si corresponde mandarle algo ya, qué."""
    local = _ahora_local(aj, ahora)
    dia = local.date().isoformat()
    envios_hoy = (p.envios_hoy if p and p.dia == dia else 0) if p else 0
    if guardar and p is not None and p.dia != dia:
        p.dia, p.envios_hoy = dia, 0
    listos, faltan = (_estable(p, items, aj, ahora, guardar) if p is not None else ([], aj["espera_min"] if items else 0))
    base = {"pendientes": len(items), "listos": listos, "envios_hoy": envios_hoy, "espera_min": faltan, "mandar": None, "proximo": None}
    if not items:
        return {**base, "estado": "sin_pendientes"}
    if p is None or not p.whatsapp:
        return {**base, "estado": "sin_numero"}
    if p.estado != "conectado":
        return {**base, "estado": "invalido" if p.estado == "invalido" else "sin_verificar"}
    if not p.acepta:
        return {**base, "estado": "sin_aceptar"}
    if aj["pausa_general"]:
        return {**base, "estado": "pausa_general"}
    if p.pausado:
        return {**base, "estado": "pausado"}
    if not listos:
        return {**base, "estado": "estabilizando"}
    proximo = ahora if envios_hoy == 0 else (p.ultimo_envio_en or ahora) + timedelta(minutes=aj["intervalo_min"])
    if envios_hoy >= aj["tope_dia"]:
        return {**base, "estado": "tope"}
    if not _en_horario(aj, local):
        return {**base, "estado": "fuera_de_horario"}
    estado = "estabilizando" if faltan else "activo"
    if ahora >= proximo:
        return {**base, "estado": estado, "mandar": "primero" if envios_hoy == 0 else "recordatorio", "proximo": ahora}
    return {**base, "estado": estado, "proximo": proximo}


# ---------- La cola que lee el script del VPS ----------


def cola() -> list[dict]:
    """Lo que hay que mandar ahora. Lo deja como "enviando" hasta que el script avise el resultado."""
    ahora = datetime.utcnow()
    salida = []
    with db_session:
        aj = ajustes()
        # Lo que quedó colgado (el script se cortó): se da por fallido.
        colgado = ahora - timedelta(minutes=10)
        vence_codigo = ahora - timedelta(minutes=CODIGO_MINUTOS)
        reintento_desde = ahora - timedelta(minutes=30)
        for e in list(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE estado = \'enviando\' AND creado_en < $colgado')):
            e.estado, e.error = "fallido", "Sin respuesta del script"
        # Códigos de verificación pendientes.
        for e in list(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE tipo IN (\'codigo\', \'copia\') AND estado = \'pendiente\' ORDER BY id')):
            if e.creado_en < vence_codigo:
                e.estado = "cancelado"
                continue
            e.estado, e.intentos = "enviando", e.intentos + 1
            salida.append({"id": e.id, "destino": e.destino, "texto": e.texto, "tipo": e.tipo})
        por_persona = listas()
        admins = {a.id: a for a in list(Admin.select()) if a.activo and not a.borrado}
        personas = {p.admin_id: p for p in list(AvisoPersona.select())}
        for aid, admin in admins.items():
            items = por_persona.get(aid, [])
            p = personas.get(aid)
            if p is None and not items:
                continue
            if p is None:
                p = _persona(aid)
            ev = _evaluar(admin, p, items, aj, ahora, guardar=True)
            if ev["estado"] != p.estado_flujo:
                AvisoEvento(admin_id=aid, evento=ev["estado"], detalle=f"{ev['pendientes']} pendientes")
                p.estado_flujo = ev["estado"]
            # Un reintento pendiente va antes que uno nuevo.
            ultimo = _primero(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE admin_id = $aid AND tipo IN (\'primero\', \'recordatorio\') ORDER BY id DESC LIMIT 1'))
            if ultimo is not None and ultimo.estado == "enviando":
                continue
            reintento = ultimo is not None and ultimo.estado == "fallido" and ultimo.intentos < REINTENTOS and ultimo.creado_en > reintento_desde
            if reintento and ev["listos"] and ev["estado"] in ("activo", "estabilizando"):
                e = ultimo
                e.tipo = "primero" if p.envios_hoy == 0 else "recordatorio"
            elif ev["mandar"]:
                clave = f"{p.dia}:{p.envios_hoy + 1}"
                e = AvisoEnvio.get(admin_id=aid, clave=clave)
                if e is not None:
                    if e.estado == "enviado" or e.intentos >= REINTENTOS:
                        continue
                else:
                    e = AvisoEnvio(admin_id=aid, tipo=ev["mandar"], clave=clave, destino="+" + p.whatsapp)
            else:
                continue
            # El texto se arma recién ahora, con lo que esté pendiente en este momento.
            e.texto = armar_texto(e.tipo, admin, ev["listos"], aj)
            e.items_json = json.dumps([i["clave"] for i in ev["listos"]], ensure_ascii=False)
            e.cantidad = len(ev["listos"])
            e.destino = "+" + p.whatsapp
            e.estado, e.intentos, e.error = "enviando", e.intentos + 1, None
            db.flush()
            salida.append({"id": e.id, "destino": e.destino, "texto": e.texto, "tipo": e.tipo})
    return salida


def _copiar(e) -> None:
    """Copia corta de un aviso que salió, para quien siga los avisos (ajuste copia_a: Mauri)."""
    a = Admin.get(id=e.admin_id)
    nombre = (a.nombre if a else "alguien").split()[0]
    clientes = [m.group(1).strip() for m in re.finditer(r"^\d+\.\s*(?:URGENTE · |ESPERANDO [^·]*· )?([^\n]+)", e.texto or "", re.M)]
    cuerpo = f"Theo le avisó a {nombre} ({'primer aviso del día' if e.tipo == 'primero' else 'recordatorio'}): {e.cantidad} pendientes en #updates."
    if clientes:
        cuerpo += "\n\n" + "\n".join(f"• {c}" for c in clientes[:15])
    for aid in ajustes().get("copia_a") or []:
        p = AvisoPersona.get(admin_id=int(aid))
        if aid == e.admin_id or p is None or not p.whatsapp or p.estado != "conectado" or ("+" + p.whatsapp) == e.destino:
            continue
        AvisoEnvio(admin_id=int(aid), tipo="copia", clave=f"copia:{e.id}", destino="+" + p.whatsapp, texto=cuerpo, cantidad=e.cantidad)


def resultado(envio_id: int, ok: bool, error: str | None) -> dict:
    with db_session:
        e = AvisoEnvio.get(id=envio_id)
        if e is None:
            raise HTTPException(status_code=404, detail="Envío no encontrado.")
        ahora = datetime.utcnow()
        if ok:
            e.estado, e.enviado_en, e.error = "enviado", ahora, None
            if e.tipo in ("primero", "recordatorio"):
                p = _persona(e.admin_id)
                p.envios_hoy += 1
                p.ultimo_envio_en = ahora
                _copiar(e)
        else:
            e.estado, e.error = "fallido", (error or "Error")[:500]
            if e.tipo in ("primero", "recordatorio") and e.intentos >= REINTENTOS:
                # Se rinde por este turno: el próximo intento va recién en el siguiente intervalo.
                p = _persona(e.admin_id)
                p.ultimo_envio_en = ahora
                AvisoEvento(admin_id=e.admin_id, evento="error_conexion", detalle=e.error)
        return {"ok": True}


def clave_valida(clave: str) -> bool:
    esperada = config("AVISOS_KEY", default="").strip()
    return bool(esperada) and hmac.compare_digest(clave or "", esperada)


# ---------- Panel ----------


def _enmascarar(numero: str | None) -> str | None:
    if not numero:
        return None
    return f"+{numero[:-4][:5]} ··· {numero[-4:]}" if len(numero) > 8 else "+" + numero


def panel() -> dict:
    ahora = datetime.utcnow()
    with db_session:
        aj = ajustes()
        por_persona = listas()
        personas = {p.admin_id: p for p in list(AvisoPersona.select())}
        filas = []
        for a in sorted((a for a in list(Admin.select()) if a.activo and not a.borrado and a.nombre), key=lambda a: a.nombre.lower()):
            p = personas.get(a.id)
            aid = a.id
            items = por_persona.get(a.id, [])
            ev = _evaluar(a, p, items, aj, ahora, guardar=False)
            ultimo = _primero(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE admin_id = $aid AND tipo IN (\'primero\', \'recordatorio\') AND estado = \'enviado\' ORDER BY id DESC LIMIT 1'))
            filas.append({
                "id": a.id, "nombre": a.nombre, "rol": a.rol,
                "whatsapp": _enmascarar(p.whatsapp if p else None),
                "conexion": (p.estado if p and p.whatsapp else "desconectado"),
                "acepta": bool(p and p.acepta), "pausado": bool(p and p.pausado),
                "pendientes": ev["pendientes"], "estado": ev["estado"], "espera_min": ev["espera_min"],
                "envios_hoy": ev["envios_hoy"],
                "ultimo": ultimo.enviado_en.isoformat() + "Z" if ultimo and ultimo.enviado_en else None,
                "proximo": ev["proximo"].isoformat() + "Z" if ev["proximo"] else None,
                "items": [{"cliente": i["slug"], "tipo": i["tipo"], "mision": i["tarea"], "urgente": i["alerta"], "espera": _espera(i["espera_horas"])} for i in items],
            })
        return {"ajustes": aj, "equipo": filas}


def historial(limite: int = 100) -> list[dict]:
    with db_session:
        nombres = {a.id: a.nombre for a in list(Admin.select())}
        envios = list(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" ORDER BY id DESC LIMIT $limite'))
        return [{
            "id": e.id, "persona": nombres.get(e.admin_id) or "—", "tipo": e.tipo, "cantidad": e.cantidad,
            "estado": e.estado, "error": e.error, "intentos": e.intentos,
            "cuando": (e.enviado_en or e.creado_en).isoformat() + "Z",
        } for e in envios]


def pausar(admin_id: int, pausado: bool, quien: int) -> dict:
    with db_session:
        if Admin.get(id=admin_id) is None:
            raise HTTPException(status_code=404, detail="No está en el equipo.")
        p = _persona(admin_id)
        p.pausado = pausado
        AvisoEvento(admin_id=admin_id, evento="pausa_manual" if pausado else "reanuda_manual", detalle=f"por {quien}")
        return {"ok": True}


# ---------- Mi número ----------


def _normalizar(numero: str) -> str:
    digitos = re.sub(r"\D", "", numero or "")
    if not 10 <= len(digitos) <= 15:
        raise HTTPException(status_code=422, detail="Poné el número completo, con código de país (ej: +54 9 381 555 1234).")
    return digitos


def _hash_codigo(admin_id: int, codigo: str) -> str:
    return hashlib.sha256(f"{admin_id}:{codigo}".encode()).hexdigest()


def mi_whatsapp(sesion: dict) -> dict:
    with db_session:
        p = AvisoPersona.get(admin_id=sesion["usuario_id"])
        if p is None:
            return {"whatsapp": None, "estado": "desconectado", "acepta": False, "codigo_enviado": False}
        return {
            "whatsapp": "+" + p.whatsapp if p.whatsapp else None, "estado": p.estado if p.whatsapp else "desconectado",
            "acepta": p.acepta, "codigo_enviado": bool(p.codigo_hash and p.codigo_vence and p.codigo_vence > datetime.utcnow()),
        }


def pedir_codigo(sesion: dict, numero: str) -> dict:
    digitos = _normalizar(numero)
    aid = sesion["usuario_id"]
    with db_session:
        p = _persona(aid)
        ahora = datetime.utcnow()
        hace_una_hora = ahora - timedelta(hours=1)
        recientes = len(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE admin_id = $aid AND tipo = \'codigo\' AND creado_en > $hace_una_hora'))
        if recientes >= 5:
            raise HTTPException(status_code=429, detail="Pediste muchos códigos. Probá en un rato.")
        if p.whatsapp != digitos:
            # Número nuevo: lo anterior deja de valer hasta verificar este.
            p.whatsapp, p.verificado_en = digitos, None
        p.estado = "sin_verificar"
        codigo = f"{secrets.randbelow(10000):04d}"
        p.codigo_hash, p.codigo_vence, p.codigo_intentos = _hash_codigo(aid, codigo), ahora + timedelta(minutes=CODIGO_MINUTOS), 0
        for viejo in list(AvisoEnvio.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."avisos_envios" WHERE admin_id = $aid AND tipo = \'codigo\' AND estado = \'pendiente\'')):
            viejo.estado = "cancelado"
        AvisoEnvio(admin_id=aid, tipo="codigo", clave=f"codigo:{ahora.isoformat()}", destino="+" + digitos,
                   texto=f"Tu código para recibir los avisos de #updates del classroom: {codigo}\nVence en {CODIGO_MINUTOS} minutos.")
    return mi_whatsapp(sesion)


def verificar(sesion: dict, codigo: str) -> dict:
    aid = sesion["usuario_id"]
    with db_session:
        p = AvisoPersona.get(admin_id=aid)
        if p is None or not p.codigo_hash or not p.codigo_vence or p.codigo_vence < datetime.utcnow():
            raise HTTPException(status_code=422, detail="El código venció. Pedí uno nuevo.")
        if p.codigo_intentos >= 5:
            raise HTTPException(status_code=429, detail="Demasiados intentos. Pedí un código nuevo.")
        p.codigo_intentos += 1
        if not hmac.compare_digest(p.codigo_hash, _hash_codigo(aid, re.sub(r"\D", "", codigo or ""))):
            raise HTTPException(status_code=422, detail="El código no coincide.")
        p.estado, p.verificado_en, p.codigo_hash, p.codigo_vence = "conectado", datetime.utcnow(), None, None
        AvisoEvento(admin_id=aid, evento="numero_verificado")
    return mi_whatsapp(sesion)


def aceptar(sesion: dict, acepta: bool) -> dict:
    with db_session:
        p = _persona(sesion["usuario_id"])
        p.acepta = acepta
        AvisoEvento(admin_id=p.admin_id, evento="acepta" if acepta else "no_acepta")
    return mi_whatsapp(sesion)


def desconectar(sesion: dict) -> dict:
    with db_session:
        p = AvisoPersona.get(admin_id=sesion["usuario_id"])
        if p is not None:
            p.whatsapp, p.estado, p.codigo_hash, p.codigo_vence, p.verificado_en = None, "desconectado", None, None, None
            AvisoEvento(admin_id=p.admin_id, evento="desconectado")
    return mi_whatsapp(sesion)


class AvisosWhatsappServices:
    """Lo que usan los controllers."""

    ajustes = staticmethod(lambda: ajustes())
    guardar_ajustes = staticmethod(guardar_ajustes)
    panel = staticmethod(panel)
    historial = staticmethod(historial)
    pausar = staticmethod(pausar)
    cola = staticmethod(cola)
    resultado = staticmethod(resultado)
    clave_valida = staticmethod(clave_valida)
    mi_whatsapp = staticmethod(mi_whatsapp)
    pedir_codigo = staticmethod(pedir_codigo)
    verificar = staticmethod(verificar)
    aceptar = staticmethod(aceptar)
    desconectar = staticmethod(desconectar)
