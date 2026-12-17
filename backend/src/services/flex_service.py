"""Monday Flex: las wins que los clientes comparten en #wins suben su rango.

- Cuentan los mensajes de clientes en el canal de la comunidad que se llama "wins" (no #wins-personales) desde el
  1 de diciembre de 2026. Lo que escribe el equipo del cliente suma a la cuenta del cliente (es su negocio).
- Cada mensaje lo lee la IA con las reglas de la presentación ("Qué cuenta como win") y decide si suma; el equipo
  lo puede corregir a mano y esa decisión ya no la pisa la IA.
- El rango va por cantidad de wins: 1 Rookie · 3 Rising Star · 5 Winner · 10 Elite Winner · 20 ATV Legend.
  Un mensaje borrado deja de contar.

Las funciones de arriba (rangos, nombre del canal, armado del prompt y lectura de la respuesta) no tocan la base:
se prueban sin Postgres."""

import json
import logging
import re
import threading
import time
from datetime import datetime

from decouple import config

logger = logging.getLogger("flex")

# 00:00 del 1 de diciembre en Argentina (UTC-3): lo que se compartió desde ahí cuenta.
DESDE = datetime(2026, 12, 1, 3, 0, 0)
MODELO = config("FLEX_MODEL", default="claude-haiku-5-5")
LOTE = 25  # mensajes por llamada a la IA
# Versión de la regla para varias wins en un mensaje. Al subirla, lo que la IA contó como varias con una regla
# anterior se relee una vez (sin descontar la win). 2 = cada punto tiene que ser un logro concreto y ya hecho.
REGLA = 2

RANGOS = [
    {"clave": "rookie", "nombre": "Rookie", "wins": 1},
    {"clave": "rising_star", "nombre": "Rising Star", "wins": 3},
    {"clave": "winner", "nombre": "Winner", "wins": 5},
    {"clave": "elite_winner", "nombre": "Elite Winner", "wins": 10},
    {"clave": "atv_legend", "nombre": "ATV Legend", "wins": 20},
]


def insignia(wins: int) -> dict | None:
    """El rango para una cantidad de wins (None sin ninguna) y cuánto falta para el próximo."""
    wins = max(0, int(wins or 0))
    actual = None
    for r in RANGOS:
        if wins >= r["wins"]:
            actual = r
    if actual is None:
        return None
    i = RANGOS.index(actual)
    siguiente = RANGOS[i + 1] if i + 1 < len(RANGOS) else None
    return {
        "wins": wins,
        "rango": actual["clave"],
        "nombre": actual["nombre"],
        "nivel": i + 1,
        "siguiente": {"clave": siguiente["clave"], "nombre": siguiente["nombre"], "wins": siguiente["wins"]} if siguiente else None,
        "faltan": siguiente["wins"] - wins if siguiente else 0,
    }


MAX_POR_MENSAJE = 10  # tope de wins que puede sumar un solo mensaje


def cantidad_de(cuenta, cantidad) -> int:
    """Cuántas wins suma un mensaje: 0 si no cuenta; si cuenta y todavía no se sabe cuántas trae, 1."""
    if not cuenta:
        return 0
    return max(1, int(cantidad or 1))


def es_nombre_wins(nombre: str | None) -> bool:
    """"🏆︙wins" sí; "🙌︙wins-personales" no."""
    return re.sub(r"[^a-z]", "", (nombre or "").lower()) == "wins"


SISTEMA = """Sos el que cuenta las wins del Monday Flex de ATV, una comunidad de dueños de negocios digitales \
(coaches, infoproductores, agencias). Cada lunes los clientes comparten en el canal #wins lo que lograron en la \
semana. Cada win cuenta para subir de rango. Tu trabajo: decidir, mensaje por mensaje, si es una win que cuenta.

CUENTA como win:
- Un avance real del negocio, distinto al anterior: ventas, cierres, agendas, clientes nuevos, facturación, \
seguidores, un récord, "ayer fue un día de 2k", "ya tenemos 3 agendas", "cerramos 3 chicas por cuotas".
- Una métrica que mejoró ("subí el cierre de mi closer de 12% a 30%").
- Algo que implementó o publicó por primera vez (un funnel nuevo, automatizaciones, su primer video de YouTube, \
contrató a alguien, armó un proceso).
- Su primer resultado de algo (primeras agendas con anuncios, primera venta).
- Una captura de un resultado con una frase corta. Si el mensaje dice que trae una captura y el texto la presenta \
como logro (o no tiene texto), cuenta.
- Un comentario que ayudó de verdad a otro miembro: un consejo concreto, un recurso, cómo lo resolvió él. \
No alcanza con felicitar.
No hace falta que sea plata, ni un texto largo, ni que mencione a ATV, ni un número de facturación.

NO CUENTA:
- Felicitaciones, aplausos, "vamos crack", "qué bueno", emojis, agradecimientos.
- Preguntas, dudas, pedidos de ayuda, quejas, planes a futuro ("esta semana voy a...") sin nada logrado.
- La misma win que ese cliente ya contó antes (te paso sus wins anteriores): si repite el mismo logro, no suma. \
Un logro nuevo del mismo tipo (otra venta, otra semana) sí suma.
- Varias partes de una misma win en mensajes seguidos del mismo cliente: cuenta una sola (la primera).

VARIAS WINS EN UN MISMO MENSAJE: si un mensaje trae varias wins distintas ("Win 1… Win 2…", o una lista de \
logros diferentes), cada una suma por separado: decí cuántas en "wins". Detalles o partes de un mismo logro no son \
wins distintas. Cada punto tiene que ser por sí mismo un logro concreto y ya hecho: no suman los que están en curso \
("ya estoy terminando…", "estoy armando…"), los planes, las reflexiones o aprendizajes sin un resultado ("me hizo \
más responsable", "ahora tengo más claridad") ni los que el propio cliente duda que cuenten. Si no cuenta, "wins" va en 0.

Respondé SOLO con JSON, sin texto antes ni después:
{"mensajes": [{"id": 123, "cuenta": true, "wins": 1, "resumen": "cerró 3 ventas por cuotas", "motivo": "venta nueva"}]}
- Un objeto por cada mensaje que te paso, con su id.
- wins: cuántas wins distintas trae el mensaje (1 si es una; 0 si no cuenta).
- resumen: la win en 3 a 8 palabras, en tercera persona y en castellano rioplatense (si son varias, todas \
juntas, cortas, separadas por " · "); vacío si no cuenta.
- motivo: en pocas palabras por qué cuenta o no ("felicitación a otro", "repite la win del 02-12")."""


def armar_prompt(mensajes: list[dict], anteriores: dict[int, list[str]]) -> str:
    """mensajes: [{id, cliente_id, autor, texto, imagen, adjuntos, creado_en, respuesta_a: {autor, texto}|None}]."""
    partes = []
    vistos = set()
    for m in mensajes:
        cid = m["cliente_id"]
        if cid in vistos:
            continue
        vistos.add(cid)
        previas = anteriores.get(cid) or []
        if previas:
            partes.append(f"Wins que ya le contamos a {m['autor']}:\n" + "\n".join(f"- {p}" for p in previas[-15:]))
    partes.append("Mensajes a revisar (en orden):")
    for m in mensajes:
        extra = []
        if m.get("imagen"):
            extra.append("trae una captura")
        elif m.get("adjuntos"):
            extra.append("trae un archivo")
        if m.get("respuesta_a"):
            r = m["respuesta_a"]
            extra.append(f"responde a {r.get('autor') or 'otro'}: \"{(r.get('texto') or '')[:200]}\"")
        texto = (m.get("texto") or "").strip()[:1500] or "(sin texto)"
        cabeza = f"[id {m['id']}] {m['autor']} · {m['creado_en']}" + (f" ({'; '.join(extra)})" if extra else "")
        partes.append(f"{cabeza}\n{texto}")
    return "\n\n".join(partes)


def leer_respuesta(texto: str, ids: list[int]) -> dict[int, dict]:
    """Lo que dijo el modelo, solo para los ids que se le pasaron. Lo que no vino bien queda sin revisar."""
    texto = re.sub(r"^```(?:json)?|```$", "", (texto or "").strip()).strip()
    inicio = texto.find("{")
    if inicio < 0:
        return {}
    try:
        objeto, _ = json.JSONDecoder().raw_decode(texto[inicio:])
    except ValueError:
        return {}
    pedidos = set(ids)
    salida = {}
    for x in (objeto.get("mensajes") if isinstance(objeto, dict) else None) or []:
        if not isinstance(x, dict):
            continue
        try:
            mid = int(x.get("id"))
        except (TypeError, ValueError):
            continue
        if mid not in pedidos or not isinstance(x.get("cuenta"), bool):
            continue
        try:
            cantidad = int(x.get("wins") or 1)
        except (TypeError, ValueError):
            cantidad = 1
        salida[mid] = {
            "cuenta": x["cuenta"],
            # Una win que cuenta vale al menos 1; el tope evita que un número disparatado infle el rango.
            "cantidad": min(max(cantidad, 1), MAX_POR_MENSAJE) if x["cuenta"] else 0,
            "resumen": " ".join(str(x.get("resumen") or "").split())[:140] or None,
            "motivo": " ".join(str(x.get("motivo") or "").split())[:200] or None,
        }
    return salida


# --- Con la base ---------------------------------------------------------------------------------------------

_cache_lock = threading.Lock()
_cache = {"hasta": 0.0, "wins": {}, "canales": None, "canales_hasta": 0.0}
_CACHE_SEG = 60


def invalidar() -> None:
    with _cache_lock:
        _cache["hasta"] = 0.0


def canales_wins() -> set[int]:
    """Los ids de los canales #wins (normalmente uno). Se guarda unos minutos: casi nunca cambia."""
    from src.db import DB_SCHEMA, db

    ahora = time.time()
    if _cache["canales"] is not None and ahora < _cache["canales_hasta"]:
        return _cache["canales"]
    filas = db.select(f'SELECT id, nombre FROM "{DB_SCHEMA}"."canales" WHERE tipo = \'grupo\'')
    ids = {int(i) for i, nombre in filas if es_nombre_wins(nombre)}
    _cache["canales"], _cache["canales_hasta"] = ids, ahora + 600
    return ids


def wins_por_cliente() -> dict[int, int]:
    """Cuántas wins le cuentan a cada cliente (una consulta, guardada un minuto)."""
    from src.db import DB_SCHEMA, db

    with _cache_lock:
        if time.time() < _cache["hasta"]:
            return _cache["wins"]
    filas = db.select(
        f'SELECT f.cliente_id, sum(greatest(coalesce(f.cantidad, 1), 1)) FROM "{DB_SCHEMA}"."flex_wins" f JOIN "{DB_SCHEMA}"."mensajes_canal" m ON m.id = f.mensaje_id '
        "WHERE f.cuenta AND NOT m.borrado AND m.creado_en >= $desde GROUP BY f.cliente_id",
        {"desde": DESDE},
    )
    wins = {int(c): int(n) for c, n in filas}
    with _cache_lock:
        _cache["wins"], _cache["hasta"] = wins, time.time() + _CACHE_SEG
    return wins


def insignia_de(cliente_id: int | None) -> dict | None:
    """Para el autor de cada mensaje (necesita una db_session abierta, como el resto de _Autores)."""
    if not cliente_id or cliente_id <= 0:
        return None
    try:
        return insignia(wins_por_cliente().get(int(cliente_id), 0))
    except Exception:  # la tabla todavía no existe o la base no respondió: el chat sigue andando sin rango
        logger.exception("Flex: no se pudo leer el rango")
        return None


def wins_de_mensajes(mensaje_ids: list[int]) -> dict[int, dict]:
    """Para pintar en el chat qué mensajes de #wins cuentan: {mensaje_id: {cuenta, origen, resumen}}."""
    from src.db import DB_SCHEMA, db

    ids = [int(i) for i in mensaje_ids if i and int(i) > 0]
    if not ids:
        return {}
    try:
        filas = db.select(
            f'SELECT mensaje_id, cuenta, origen, resumen, cantidad FROM "{DB_SCHEMA}"."flex_wins" WHERE mensaje_id IN ({",".join(map(str, ids))})'
        )
    except Exception:
        logger.exception("Flex: no se pudieron leer las wins de los mensajes")
        return {}
    return {int(mid): {"cuenta": bool(c), "origen": o, "resumen": r, "cantidad": cantidad_de(c, n)} for mid, c, o, r, n in filas}


def _pendientes(limite: int) -> list:
    """Mensajes de clientes en #wins desde DESDE que la IA todavía no leyó (o que se editaron después de leerlos)."""
    from src.db import DB_SCHEMA
    from src.models import MensajeCanal

    canales = canales_wins()
    if not canales:
        return []
    lista = ",".join(str(i) for i in canales)
    return list(MensajeCanal.select_by_sql(
        f'SELECT m.* FROM "{DB_SCHEMA}"."mensajes_canal" m LEFT JOIN "{DB_SCHEMA}"."flex_wins" f ON f.mensaje_id = m.id '
        f"WHERE m.canal IN ({lista}) AND m.autor_tipo = 'cliente' AND m.autor_id > 0 AND m.id > 0 AND NOT m.borrado "
        "AND m.creado_en >= $desde AND (f.mensaje_id IS NULL OR (f.origen = 'ia' AND m.editado_en IS NOT NULL AND m.editado_en > f.revisado_en) "
        # Contadas antes de que existiera "cantidad": una relectura para saber cuántas wins trae cada una.
        "OR (f.origen = 'ia' AND f.cuenta AND f.cantidad IS NULL) "
        # Varias wins contadas con una regla anterior: se releen una vez con la regla de ahora.
        "OR (f.origen = 'ia' AND f.cuenta AND f.cantidad > 1 AND coalesce(f.regla, 1) < $regla)) "
        "ORDER BY m.creado_en, m.id LIMIT $limite",
        {"desde": DESDE, "limite": int(limite), "regla": REGLA},
    ))


def _anteriores(cliente_ids: set[int], salvo: set[int]) -> dict[int, list[str]]:
    from src.db import DB_SCHEMA, db

    if not cliente_ids:
        return {}
    filas = db.select(
        f'SELECT f.cliente_id, f.resumen, m.creado_en FROM "{DB_SCHEMA}"."flex_wins" f JOIN "{DB_SCHEMA}"."mensajes_canal" m ON m.id = f.mensaje_id '
        f"WHERE f.cuenta AND NOT m.borrado AND m.creado_en >= $desde AND f.cliente_id IN ({','.join(map(str, cliente_ids))}) "
        # Sin los que se están leyendo ahora: si no, al releer uno la IA lo vería como repetido de sí mismo.
        + (f"AND f.mensaje_id NOT IN ({','.join(map(str, salvo))}) " if salvo else "")
        + "ORDER BY m.creado_en",
        {"desde": DESDE},
    )
    salida: dict[int, list[str]] = {}
    for cid, resumen, cuando, *_ in filas:
        salida.setdefault(int(cid), []).append(f"{cuando:%d-%m}: {resumen or 'win'}")
    return salida


def _como_prompt(mensajes: list) -> list[dict]:
    from src.db import DB_SCHEMA, db
    from src.models import MensajeCanal
    from src.services.mensajeria_service import _Autores, _autor

    autores = _Autores()
    ids = ",".join(str(m.id) for m in mensajes)
    adjuntos: dict[int, list[str]] = {}
    for mid, tipo in db.select(f'SELECT mensaje_id, tipo_mime FROM "{DB_SCHEMA}"."adjuntos" WHERE mensaje_id IN ({ids})'):
        adjuntos.setdefault(int(mid), []).append(tipo or "")
    salida = []
    for m in mensajes:
        respuesta = None
        if m.respuesta_a:
            o = MensajeCanal.get(id=m.respuesta_a)
            if o is not None and not o.borrado:
                respuesta = {"autor": _autor(o, autores)["nombre"], "texto": o.texto}
        tipos = adjuntos.get(m.id, [])
        salida.append({
            "id": m.id, "cliente_id": m.autor_id, "autor": _autor(m, autores)["nombre"], "texto": m.texto,
            "imagen": any(t.startswith("image/") for t in tipos), "adjuntos": bool(tipos),
            "creado_en": f"{m.creado_en:%d-%m %H:%M}", "respuesta_a": respuesta,
        })
    return salida


def _preguntar(usuario: str) -> str:
    from anthropic import Anthropic

    r = Anthropic(api_key=config("ANTHROPIC_API_KEY", default=""), timeout=90).messages.create(
        model=MODELO, max_tokens=3000, thinking={"type": "disabled"}, system=SISTEMA, messages=[{"role": "user", "content": usuario}],
    )
    try:
        from src.services import gasto_ia

        gasto_ia.registrar("flex", r.usage)
    except Exception:
        pass
    return "".join(b.text for b in r.content if getattr(b, "type", "") == "text")


def revisar(limite: int = LOTE * 4) -> list[dict]:
    """Lee con la IA los mensajes pendientes de #wins, de a LOTE. Devuelve los cambios para avisar en vivo:
    [{mensaje_id, canal_id, cliente_id, win}]. Sin clave de Anthropic no hace nada."""
    if not config("ANTHROPIC_API_KEY", default=""):
        return []
    # De a una revisión por vez (al publicar, la vuelta periódica y el botón del admin): la segunda encuentra
    # hecho lo que hizo la primera y no se pisan creando la misma fila.
    with _revisando:
        return _revisar(limite)


_revisando = threading.Lock()


def _revisar(limite: int) -> list[dict]:
    from pony.orm import db_session

    from src.models import FlexWin

    cambios = []
    while limite > 0:
        with db_session:
            pendientes = _pendientes(min(LOTE, limite))
            if not pendientes:
                break
            datos = _como_prompt(pendientes)
            anteriores = _anteriores({m.autor_id for m in pendientes}, {m.id for m in pendientes})
            canal_de = {m.id: m.canal.id for m in pendientes}
            # Editado después de leerlo: se decide todo de nuevo (no es solo una relectura para la cantidad).
            leidos = {f.mensaje_id: f.revisado_en for f in FlexWin.select(lambda f: f.mensaje_id in list(canal_de))}
            editado = {m.id: bool(m.editado_en and leidos.get(m.id) and m.editado_en > leidos[m.id]) for m in pendientes}
        limite -= len(pendientes)
        try:
            respuesta = leer_respuesta(_preguntar(armar_prompt(datos, anteriores)), [d["id"] for d in datos])
        except Exception:
            logger.exception("Flex: falló la IA")
            break
        if not respuesta:
            logger.warning("Flex: la IA no devolvió nada usable para %s mensajes", len(datos))
            break
        with db_session:
            for d in datos:
                r = respuesta.get(d["id"])
                if r is None:
                    continue
                f = FlexWin.get(mensaje_id=d["id"])
                if f is not None and f.origen != "ia":
                    continue  # el equipo ya decidió mientras tanto
                if f is not None and f.cuenta and not editado.get(d["id"]):
                    # Relectura solo para saber cuántas wins trae (cantidad vacía, o varias contadas con una regla
                    # anterior): lo que ya contaba sigue contando (vale al menos 1).
                    f.cantidad = r["cantidad"] if r["cuenta"] else 1
                    if r["cuenta"] and r["resumen"]:
                        f.resumen = r["resumen"]
                    f.revisado_en = datetime.utcnow()
                else:
                    if f is None:
                        f = FlexWin(mensaje_id=d["id"], cliente_id=d["cliente_id"], cuenta=r["cuenta"])
                    f.cuenta, f.resumen, f.motivo, f.revisado_en = r["cuenta"], r["resumen"] if r["cuenta"] else None, r["motivo"], datetime.utcnow()
                    f.cantidad = r["cantidad"]
                f.regla = REGLA
                cambios.append({"mensaje_id": d["id"], "canal_id": canal_de[d["id"]], "cliente_id": d["cliente_id"],
                                "win": {"cuenta": f.cuenta, "origen": f.origen, "resumen": f.resumen, "cantidad": cantidad_de(f.cuenta, f.cantidad)}})
        if len(respuesta) < len(datos):
            break  # lo que faltó se reintenta en la próxima vuelta, no ahora en bucle
    if cambios:
        invalidar()
    return cambios


def corregir(mensaje_id: int, cuenta: bool, admin_id: int) -> dict:
    """El equipo decide a mano si un mensaje de #wins suma. Devuelve el cambio para avisar en vivo."""
    from pony.orm import TransactionIntegrityError

    for intento in range(2):
        try:
            return _corregir(mensaje_id, cuenta, admin_id)
        except TransactionIntegrityError:
            # La IA creó la fila en el mismo momento: la segunda vuelta la encuentra y la corrige.
            if intento:
                raise


def _corregir(mensaje_id: int, cuenta: bool, admin_id: int) -> dict:
    from fastapi import HTTPException
    from pony.orm import db_session

    from src.models import FlexWin, MensajeCanal

    with db_session:
        m = MensajeCanal.get(id=mensaje_id)
        if m is None or m.borrado or m.canal.id not in canales_wins():
            raise HTTPException(status_code=404, detail="Ese mensaje no está en #wins.")
        if m.autor_tipo != "cliente" or not m.autor_id or m.autor_id <= 0:
            raise HTTPException(status_code=422, detail="Solo suman las wins de clientes con cuenta en el classroom.")
        if m.creado_en < DESDE:
            raise HTTPException(status_code=422, detail="Monday Flex cuenta las wins desde el 1 de diciembre.")
        f = FlexWin.get(mensaje_id=mensaje_id) or FlexWin(mensaje_id=mensaje_id, cliente_id=m.autor_id)
        f.cuenta, f.origen, f.decidido_por, f.revisado_en = bool(cuenta), "equipo", admin_id, datetime.utcnow()
        if cuenta and not f.resumen:
            f.resumen = " ".join((m.texto or "Captura").split())[:80]
        if cuenta and not f.cantidad:
            f.cantidad = 1  # la IA la había descartado (0) o no la leyó: el equipo la cuenta como una

        cambio = {"mensaje_id": m.id, "canal_id": m.canal.id, "cliente_id": m.autor_id,
                  "win": {"cuenta": f.cuenta, "origen": f.origen, "resumen": f.resumen, "cantidad": cantidad_de(f.cuenta, f.cantidad)}}
    invalidar()
    return cambio


def evento(cambio: dict) -> dict:
    """El aviso en vivo para el canal: el mensaje y el rango nuevo de su autor."""
    from pony.orm import db_session

    with db_session:
        flex = insignia_de(cambio["cliente_id"])
    return {"tipo": "win", "canal_id": cambio["canal_id"], "mensaje_id": cambio["mensaje_id"],
            "cliente_id": cambio["cliente_id"], "win": cambio.get("win"), "flex": flex}


def es_de_wins(canal_id: int) -> bool:
    from pony.orm import db_session

    with db_session:
        return int(canal_id) in canales_wins()


def ordenar(filas: list[dict]) -> list[dict]:
    """El ranking: más wins primero; con las mismas wins, va adelante quien llegó antes a ese número."""
    return sorted(filas, key=lambda f: (-f["insignia"]["wins"], f["ultima"] or "9999", f["nombre"].lower()))


def tabla(sesion: dict) -> dict:
    """El ranking: todos los que ya tienen wins, de más a menos. Lo ve el equipo y cualquier cliente que vea #wins;
    el plan y lo que falta leer son solo del equipo."""
    from fastapi import HTTPException
    from pony.orm import db_session

    from src.db import DB_SCHEMA, db
    from src.models import ClienteExterno
    from src.services.auth_service import es_equipo, nombre_titular
    from src.services.cuenta_service import fotos_de
    from src.services.mensajeria_service import _canal_visible

    equipo = es_equipo(sesion) and not sesion.get("miembro_id")
    with db_session:
        if equipo:
            invalidar()
        else:
            # Quien no ve #wins (2K, sin comunidad) tampoco ve el ranking.
            canales = sorted(canales_wins())
            if not canales:
                raise HTTPException(status_code=404, detail="No hay canal de wins.")
            _canal_visible(sesion, canales[0])
        wins = wins_por_cliente()
        ultimas = {int(c): cuando for c, cuando in db.select(
            f'SELECT f.cliente_id, max(m.creado_en) FROM "{DB_SCHEMA}"."flex_wins" f JOIN "{DB_SCHEMA}"."mensajes_canal" m ON m.id = f.mensaje_id '
            "WHERE f.cuenta AND NOT m.borrado AND m.creado_en >= $desde GROUP BY f.cliente_id",
            {"desde": DESDE},
        )}
        fotos = fotos_de("cliente", list(wins))
        filas = []
        for cid, n in wins.items():
            c = ClienteExterno.get(id=cid)
            if c is None:
                continue
            fila = {"cliente_id": cid, "foto_url": fotos.get(cid), "insignia": insignia(n),
                    # A otro cliente nunca se le muestra un mail.
                    "nombre": nombre_titular(cid) or c.nombre or (c.email if equipo else "Cliente"),
                    "ultima": ultimas[cid].isoformat(timespec="seconds") + "Z" if ultimas.get(cid) else None}
            if equipo:
                fila["plan"] = c.plan_actual
            filas.append(fila)
        pendientes = len(_pendientes(1000)) if equipo else 0
    salida = {"clientes": ordenar(filas), "rangos": RANGOS, "desde": DESDE.isoformat(timespec="seconds") + "Z"}
    if equipo:
        return {**salida, "pendientes": pendientes, "ia": bool(config("ANTHROPIC_API_KEY", default=""))}
    return {**salida, "yo": sesion["usuario_id"], "canal_id": canales[0]}


def detalle(sesion: dict, cliente_id: int) -> dict:
    """La vista de un cliente: su rango, la escalera y qué wins le contaron (el equipo ve también las descartadas
    y el motivo). Un cliente ve la de cualquiera que comparta en #wins: es lo mismo que ya ve en el canal."""
    from fastapi import HTTPException
    from pony.orm import db_session

    from src.db import DB_SCHEMA, db
    from src.models import ClienteExterno
    from src.services.auth_service import es_equipo, nombre_titular
    from src.services.cuenta_service import foto_de
    from src.services.mensajeria_service import _canal_visible

    equipo = es_equipo(sesion) and not sesion.get("miembro_id")
    with db_session:
        canales = sorted(canales_wins())
        if not equipo:
            # Quien no ve #wins (2K, sin comunidad) no ve el Monday Flex de nadie.
            if not canales:
                raise HTTPException(status_code=404, detail="No hay canal de wins.")
            _canal_visible(sesion, canales[0])
        c = ClienteExterno.get(id=cliente_id)
        if c is None:
            raise HTTPException(status_code=404, detail="Cliente no encontrado.")
        filas = db.select(
            f'SELECT m.id, m.canal, m.texto, m.creado_en, m.autor_nombre, f.cuenta, f.resumen, f.motivo, f.origen, f.cantidad '
            f'FROM "{DB_SCHEMA}"."flex_wins" f JOIN "{DB_SCHEMA}"."mensajes_canal" m ON m.id = f.mensaje_id '
            "WHERE f.cliente_id = $cid AND NOT m.borrado AND m.creado_en >= $desde ORDER BY m.creado_en DESC",
            {"cid": cliente_id, "desde": DESDE},
        )
        wins, descartadas = [], []
        for mid, canal, texto, cuando, autor_nombre, cuenta, resumen, motivo, origen, cantidad in filas:
            item = {"mensaje_id": int(mid), "canal_id": int(canal), "texto": texto, "resumen": resumen,
                    "creado_en": cuando.isoformat(timespec="seconds") + "Z", "origen": origen, "autor_nombre": autor_nombre,
                    "cantidad": cantidad_de(cuenta, cantidad)}
            if cuenta:
                wins.append(item)
            elif equipo:
                descartadas.append({**item, "motivo": motivo})
        total = sum(w["cantidad"] for w in wins)
        return {
            "cliente": {"id": c.id, "nombre": nombre_titular(c.id) or c.nombre or c.email, "foto_url": foto_de("cliente", c.id)},
            "insignia": insignia(total),
            "rangos": RANGOS,
            "desde": DESDE.isoformat(timespec="seconds") + "Z",
            "wins": wins,
            "descartadas": descartadas if equipo else None,
            "canal_id": canales[0] if canales else None,
        }
