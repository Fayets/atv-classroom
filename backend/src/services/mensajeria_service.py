"""Mensajería del classroom: un canal privado por cliente con todo el equipo, más canales
de anuncios que leen todos y donde escribe solo el equipo.

Autores y lectores se identifican por (tipo, id): "cliente" es clients.clientes y "admin" es
cualquier miembro del equipo (tabla admins, con rol admin o coach)."""

import json
import re
import time
import unicodedata
from types import SimpleNamespace
from collections import defaultdict, deque
from datetime import datetime, timedelta

from decouple import config
from fastapi import HTTPException
from pony.orm import db_session

from src.db import DB_SCHEMA, db
from src.models import Adjunto, Admin, Canal, ClienteExterno, Encuesta, EncuestaVoto, LecturaCanal, Mencion, MensajeCanal, MensajeSupport, MensajeTilde, Reaccion
from src.storage import adjuntos as almacen
from src.services.auth_service import _emails_del_cliente, _tiene_acceso, actualizar_plan_en_sesiones, es_equipo, ve_plata
from src.services.cuenta_service import foto_de, fotos_de
from src.services import flex_service
from src.services.roles_canal import validar_roles
from src.services.tiempo_real import puede_ver

MAX_TEXTO = 10000
MAX_ADJUNTOS = 10


def _mails_de_prueba() -> set[str]:
    crudo = str(config("MENSAJES_PRUEBA", default="") or "")
    return {m.strip().lower() for m in crudo.split(",") if m.strip()}


def habilitada_para(sesion: dict) -> bool:
    """El equipo siempre la usa; los clientes, recién cuando MENSAJES_CLIENTES=1 (lanzamiento).
    Antes del lanzamiento, los mails de MENSAJES_PRUEBA (separados por coma) ya la ven, para probar."""
    if es_equipo(sesion) or config("MENSAJES_CLIENTES", default=False, cast=bool):
        return True
    prueba = _mails_de_prueba()
    if not prueba:
        return False
    if (sesion.get("email") or "").strip().lower() in prueba:
        return True
    # El cliente puede haber entrado con un mail secundario de su ficha: se miran todos.
    with db_session:
        cliente = ClienteExterno.get(id=sesion["usuario_id"])
        return bool(cliente) and bool(_emails_del_cliente(cliente) & prueba)


def clientes_habilitados() -> bool:
    return config("MENSAJES_CLIENTES", default=False, cast=bool)
_PAGINA = 50
_RECUPERO_MAX = 200
_TOPE_POR_MINUTO = 20  # clientes: frena el spam
_TOPE_EQUIPO_POR_MINUTO = 120  # el equipo contesta a muchos clientes seguidos
_envios_recientes: dict[tuple, deque] = defaultdict(deque)


def _alfabetico(nombre: str | None) -> str:
    """Para ordenar como en la bandeja: sin tildes ni mayúsculas ("Álvaro" va con la A)."""
    t = unicodedata.normalize("NFD", (nombre or "").casefold())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def _iso(momento: datetime | None) -> str | None:
    return momento.isoformat(timespec="seconds") + "Z" if momento else None


def _yo(sesion: dict) -> tuple[str, int]:
    return ("admin" if es_equipo(sesion) else "cliente", sesion["usuario_id"])


def _es_mio(m, sesion: dict) -> bool:
    """El cliente y cada persona de su equipo comparten cuenta, pero cada uno edita solo lo suyo."""
    return (m.autor_tipo, m.autor_id) == _yo(sesion) and (getattr(m, "miembro_id", None) or None) == (sesion.get("miembro_id") or None)


def _roles_de(canal: Canal) -> list[str]:
    try:
        return list(json.loads(canal.roles_json or "[]"))
    except ValueError:
        return []


def _participantes(canal: Canal) -> list[int]:
    try:
        return [int(x) for x in json.loads(canal.participantes_json or "[]")]
    except (ValueError, TypeError):
        return []


def _info(canal: Canal) -> dict:
    return {
        "id": canal.id, "tipo": canal.tipo, "cliente_id": canal.cliente_id, "roles": _roles_de(canal), "creado_por": canal.creado_por,
        "participantes": _participantes(canal) if canal.tipo in ("directo", "privado", "dm") else None,
    }


_EVERYONE = re.compile(r"@(everyone|todos)\b", re.I)


def _equipo_que_ve(canal: Canal, autor_id: int) -> set[int]:
    """Quiénes del equipo reciben un @everyone en este canal: los admins y los coaches que ya lo ven."""
    ids = set()
    info = _info(canal)
    for a in list(Admin.select()):
        if not a.activo or a.id == autor_id:
            continue
        # Con la sesión de cada uno: en un mensaje directo, ni un admin que no participa lo recibe.
        if _ve({"rol": a.rol or "admin", "usuario_id": a.id}, info):
            ids.add(a.id)
    return ids


def canales_de_coach(admin_id: int) -> set[int]:
    """Los chats de clientes que ve un coach: donde lo etiquetaron, los de los clientes que dio de alta
    y los de los clientes con los que tuvo una llamada (su Fathom), para armarles el roadmap."""
    filas = db.select(f'SELECT DISTINCT canal_id FROM "{DB_SCHEMA}"."menciones" WHERE admin_id = $admin_id')
    altas = db.select(
        f'SELECT c.id FROM "{DB_SCHEMA}"."canales" c JOIN "{DB_SCHEMA}"."altas_clientes" a ON a.cliente_id = c.cliente_id '
        "WHERE a.creado_por = $admin_id"
    )
    llamadas = db.select(
        f'SELECT c.id FROM "{DB_SCHEMA}"."canales" c JOIN "{DB_SCHEMA}"."llamadas" l ON l.cliente_id = c.cliente_id '
        "WHERE l.admin_id = $admin_id"
    )
    return {int(f) for f in filas} | {int(f) for f in altas} | {int(f) for f in llamadas}


def _ve(sesion: dict, canal: dict) -> bool:
    if sesion.get("rol") == "coach" and "canales_coach" not in sesion:
        sesion["canales_coach"] = canales_de_coach(sesion["usuario_id"])
    return puede_ver(sesion, canal)


def _canal_visible(sesion: dict, canal_id: int) -> Canal:
    canal = Canal.get(id=canal_id)
    if canal is None or not _ve(sesion, _info(canal)):
        # Mismo error exista o no: no se revela qué canales hay.
        raise HTTPException(status_code=404, detail="Canal no encontrado.")
    return canal


def _frenar_rafaga(clave: tuple) -> None:
    ahora = time.time()
    envios = _envios_recientes[clave]
    while envios and ahora - envios[0] > 60:
        envios.popleft()
    tope = _TOPE_EQUIPO_POR_MINUTO if "admin" in clave else _TOPE_POR_MINUTO
    if len(envios) >= tope:
        raise HTTPException(status_code=429, detail="Estás mandando muchos mensajes seguidos. Esperá un momento.")
    envios.append(ahora)


class _Autores:
    """Nombres y fotos de quienes escriben, buscados una vez por pedido."""

    def __init__(self) -> None:
        self._cache: dict[tuple, dict] = {}

    def de(self, tipo: str, autor_id: int) -> dict:
        clave = (tipo, autor_id)
        if clave not in self._cache:
            if tipo == "admin":
                a = Admin.get(id=autor_id)
                self._cache[clave] = {
                    "tipo": "equipo",
                    "id": autor_id,
                    "nombre": (a.nombre or a.email) if a else "Equipo ATV",
                    "foto_url": foto_de("admin", autor_id, a.foto_url if a else None),
                    "rol": (a.rol or "admin") if a else None,
                    "area": a.area if a else None,
                }
            else:
                c = ClienteExterno.get(id=autor_id)
                self._cache[clave] = {
                    "tipo": "cliente",
                    "id": autor_id,
                    "nombre": (c.nombre or c.email) if c else "Cliente",
                    "foto_url": foto_de("cliente", autor_id),
                    "rol": None,
                    "area": None,
                    # Monday Flex: el rango por wins en #wins (lo del equipo del cliente suma a la cuenta).
                    "flex": flex_service.insignia_de(autor_id) if c else None,
                }
        return self._cache[clave]

    def miembro(self, miembro_id: int, nombre: str | None) -> dict:
        """Alguien del equipo del cliente: su nombre, su foto y su rol ("Setter")."""
        clave = ("miembro", miembro_id)
        if clave not in self._cache:
            from src.models import MiembroCliente
            from src.services.equipo_cliente_service import nombre_rol

            mc = MiembroCliente.get(id=miembro_id)
            self._cache[clave] = {
                "nombre": (mc.nombre if mc else None) or nombre or "Equipo del cliente",
                "foto_url": foto_de("miembro", miembro_id),
                "miembro": {"id": miembro_id, "rol": mc.rol if mc else None, "rol_nombre": nombre_rol(mc.rol) if mc else "Equipo"},
            }
        return self._cache[clave]


def _recorte(texto: str, largo: int = 140) -> str:
    texto = " ".join(texto.split())
    return texto if len(texto) <= largo else texto[: largo - 1] + "…"


def _adjunto_dict(a: Adjunto) -> dict:
    return {"id": a.id, "nombre": a.nombre, "tipo_mime": a.tipo_mime, "tamano": a.tamano, "url": almacen.firmar(a.id)}


def _adjuntos_de(mensaje_ids: list[int]) -> dict[int, list[dict]]:
    """Los adjuntos de varios mensajes en una sola consulta."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    por_mensaje: dict[int, list[dict]] = defaultdict(list)
    for a in list(Adjunto.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."adjuntos" WHERE mensaje_id IN ({ids}) ORDER BY id')):
        por_mensaje[a.mensaje_id].append(_adjunto_dict(a))
    return por_mensaje


_MAX_EMOJIS_POR_MENSAJE = 20


def _quien(sesion: dict) -> str:
    """Quién reacciona: cada persona del equipo del cliente por su lado, aunque compartan cuenta."""
    if es_equipo(sesion):
        return f"equipo:{sesion['usuario_id']}"
    if sesion.get("miembro_id"):
        return f"miembro:{sesion['miembro_id']}"
    return f"cliente:{sesion['usuario_id']}"


def _nombre_de_quien(quien: str, autores: _Autores) -> str:
    tipo, _, ident = quien.partition(":")
    if tipo == "miembro":
        return autores.miembro(int(ident), None)["nombre"]
    return autores.de("admin" if tipo == "equipo" else "cliente", int(ident))["nombre"]


def _reacciones_de(mensaje_ids: list[int], autores: _Autores) -> dict[int, list[dict]]:
    """Las reacciones de varios mensajes en una sola consulta, agrupadas por emoji en el orden en que aparecieron."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    por_mensaje: dict[int, dict[str, dict]] = defaultdict(dict)
    for r in list(Reaccion.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."reacciones" WHERE mensaje_id IN ({ids}) ORDER BY id')):
        grupo = por_mensaje[r.mensaje_id].setdefault(r.emoji, {"emoji": r.emoji, "quienes": [], "nombres": [], "completos": []})
        grupo["quienes"].append(r.quien)
        completo = _nombre_de_quien(r.quien, autores)
        grupo["nombres"].append(completo.split(" ")[0])
        # El nombre entero, para la lista de quién reaccionó.
        grupo["completos"].append(completo)
    return {mid: list(grupos.values()) for mid, grupos in por_mensaje.items()}


def _tildes_de(mensaje_ids: list[int]) -> dict[int, list[str]]:
    """Los renglones tildados de varios mensajes (updates) en una sola consulta."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    por_mensaje: dict[int, list[str]] = defaultdict(list)
    for mid, clave in db.select(f'SELECT mensaje_id, clave FROM "{DB_SCHEMA}"."mensajes_tildes" WHERE mensaje_id IN ({ids}) ORDER BY id'):
        por_mensaje[int(mid)].append(clave)
    return dict(por_mensaje)


MAX_OPCIONES_ENCUESTA = 10
MAX_TEXTO_OPCION = 80


def _encuestas_de(mensaje_ids: list[int]) -> dict[int, dict]:
    """Las encuestas de varios mensajes con sus votos, en dos consultas. Cada opción lleva quiénes la votaron
    (las mismas claves que las reacciones) para que cada uno vea la suya marcada."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    encuestas = list(Encuesta.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."encuestas" WHERE mensaje_id IN ({ids})'))
    if not encuestas:
        return {}
    votos: dict[int, list] = defaultdict(list)
    for mid, quien, opcion in db.select(f'SELECT mensaje_id, quien, opcion FROM "{DB_SCHEMA}"."encuestas_votos" WHERE mensaje_id IN ({ids}) ORDER BY id'):
        votos[int(mid)].append((quien, int(opcion)))
    ahora = datetime.utcnow()
    salida = {}
    for e in encuestas:
        textos = json.loads(e.opciones_json)
        opciones = [{"texto": t, "votos": 0, "quienes": []} for t in textos]
        for quien, i in votos.get(e.mensaje_id, []):
            if 0 <= i < len(opciones):
                opciones[i]["votos"] += 1
                opciones[i]["quienes"].append(quien)
        salida[e.mensaje_id] = {
            "opciones": opciones,
            "total": sum(o["votos"] for o in opciones),
            "cierra_en": _iso(e.cierra_en),
            "cerrada": bool(e.cierra_en and ahora >= e.cierra_en),
        }
    return salida


def _supports_de(mensaje_ids: list[int]) -> dict[int, list[dict]]:
    """Los supports de varios updates: qué renglón, quién lo respondió por el responsable."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    por_mensaje: dict[int, list[dict]] = defaultdict(list)
    filas = db.select(
        f'SELECT s.mensaje_id, s.clave, s.admin_id, a.nombre FROM "{DB_SCHEMA}"."mensajes_supports" s '
        f'LEFT JOIN "{DB_SCHEMA}"."admins" a ON a.id = s.admin_id WHERE s.mensaje_id IN ({ids}) ORDER BY s.id'
    )
    for mid, clave, admin_id, nombre in filas:
        por_mensaje[int(mid)].append({"clave": clave, "admin_id": int(admin_id), "nombre": nombre or "Equipo"})
    return dict(por_mensaje)


def _autor(m, autores: _Autores) -> dict:
    """Quién escribió. En el historial de Discord manda el nombre que tenía allá (puede no tener cuenta)."""
    base = autores.de(m.autor_tipo, m.autor_id)
    if getattr(m, "miembro_id", None):
        return {**base, **autores.miembro(m.miembro_id, m.autor_nombre)}
    nombre = getattr(m, "autor_nombre", None)
    if nombre and (m.autor_tipo == "cliente" or not m.autor_id):
        # Lo traído de Discord (id negativo) pudo escribirlo otra persona: sin foto. El titular que firma con
        # el nombre de Mi cuenta es él mismo, así que lleva su foto.
        return {**base, "nombre": nombre, "foto_url": base["foto_url"] if (m.id or 0) > 0 and m.autor_id else None}
    return base


def _mensaje_dict(m: MensajeCanal, autores: _Autores, adjuntos: dict[int, list[dict]] | None = None, reacciones: dict[int, list[dict]] | None = None, menciones: dict[int, list[int]] | None = None, tildes: dict[int, list[str]] | None = None, supports: dict[int, list[dict]] | None = None, encuestas: dict[int, dict] | None = None, wins: dict[int, dict] | None = None) -> dict:
    respuesta = None
    if m.respuesta_a:
        original = MensajeCanal.get(id=m.respuesta_a)
        if original is not None:
            respuesta = {
                "id": original.id,
                "autor_nombre": _autor(original, autores)["nombre"],
                "texto": None if original.borrado else (_recorte(original.texto) if original.texto else "📎 Archivo adjunto"),
            }
    return {
        "id": m.id,
        "canal_id": m.canal.id,
        "autor": _autor(m, autores),
        "texto": None if m.borrado else m.texto,
        "adjuntos": [] if m.borrado else (adjuntos if adjuntos is not None else _adjuntos_de([m.id])).get(m.id, []),
        "borrado": m.borrado,
        "editado": m.editado_en is not None,
        "respuesta_a": respuesta,
        "reacciones": [] if m.borrado else (reacciones if reacciones is not None else _reacciones_de([m.id], autores)).get(m.id, []),
        "creado_en": _iso(m.creado_en),
        "origen": "discord" if m.id < 0 else None,
        "menciones": (menciones if menciones is not None else _menciones_de([m.id])).get(m.id, []),
        "tildes": [] if m.borrado else (tildes if tildes is not None else _tildes_de([m.id])).get(m.id, []),
        "supports": [] if m.borrado else (supports if supports is not None else _supports_de([m.id])).get(m.id, []),
        "encuesta": None if m.borrado else (encuestas if encuestas is not None else _encuestas_de([m.id])).get(m.id),
        # Monday Flex: en #wins, si este mensaje ya se revisó y si suma (None: no es de #wins o falta revisarlo).
        "win": None if m.borrado else (wins if wins is not None else _wins_si_corresponde(m)).get(m.id),
    }


def _wins_si_corresponde(m: MensajeCanal) -> dict[int, dict]:
    """Para un mensaje suelto (enviar, editar): solo se consulta si es de #wins."""
    try:
        return flex_service.wins_de_mensajes([m.id]) if m.canal.id in flex_service.canales_wins() else {}
    except Exception:
        return {}


def _nombre_de_canal(nombre: str) -> str:
    """Como Discord hoy: minúsculas y guiones en vez de espacios, pero con emojis, tildes y separadores
    decorativos ("🏠┊general"). Solo se sacan los caracteres de control y los que rompen menciones y
    links (# @ < > / \\ `)."""
    n = "".join(c for c in (nombre or "").strip().lower() if unicodedata.category(c) != "Cc")
    n = re.sub(r"\s+", "-", n)
    n = re.sub(r"[#@<>/\\`]+", "", n)
    n = re.sub(r"-{2,}", "-", n).strip("-")[:60]
    if not n:
        raise HTTPException(status_code=422, detail="Poné un nombre para el canal.")
    return n


def _nombre_canal(cliente: ClienteExterno) -> str:
    return (cliente.nombre or cliente.email or f"cliente-{cliente.id}").strip()


_ultimo_aseguro = 0.0


def _asegurar_canales_de_clientes() -> None:
    """Cada cliente con acceso tiene su canal; se crea la primera vez que alguien lo necesita.
    Recorre todos los canales y clientes: como mucho una vez por minuto, no en cada bandeja."""
    global _ultimo_aseguro
    if time.monotonic() - _ultimo_aseguro < 60:
        return
    _ultimo_aseguro = time.monotonic()
    con_canal = set()
    for canal in Canal.select()[:]:
        if canal.cliente_id is not None:
            con_canal.add(canal.cliente_id)
    for cliente in ClienteExterno.select()[:]:
        # Las fichas sin canal de Discord son señas (todavía sin onboarding): no tienen chat.
        if cliente.id not in con_canal and _tiene_acceso(cliente) and (cliente.canal_discord or "").strip():
            Canal(tipo="cliente", cliente_id=cliente.id, nombre=_nombre_canal(cliente))


def _canal_del_cliente(cliente_id: int) -> Canal:
    canal = Canal.get(cliente_id=cliente_id)
    if canal is None:
        cliente = ClienteExterno.get(id=cliente_id)
        canal = Canal(tipo="cliente", cliente_id=cliente_id, nombre=_nombre_canal(cliente) if cliente else "Mi canal")
        db.flush()
    return canal


def _resumen_canales(lector: tuple[str, int], canal_ids: list[int]) -> dict[int, dict]:
    """Una sola consulta para toda la bandeja: por canal, el último mensaje, los no leídos del
    lector y desde cuándo espera respuesta el cliente (su primer mensaje después del último del equipo).
    Solo sobre los canales que ve el lector: un cliente ve ~5 de cientos (22 ms → 1 ms)."""
    if not canal_ids:
        return {}
    s = DB_SCHEMA
    lector_tipo, lector_id = lector
    ids = ",".join(str(int(i)) for i in canal_ids)
    filas = db.select(
        f"""SELECT c.id, u.id, u.texto, u.autor_tipo, u.autor_id, u.creado_en, u.autor_nombre,
          (SELECT count(*) FROM "{s}"."mensajes_canal" m
             WHERE m.canal = c.id AND NOT m.borrado
               AND m.id > COALESCE(l.ultimo_leido_id, 0)
               AND NOT (m.autor_tipo = $lector_tipo AND m.autor_id = $lector_id)),
          (SELECT count(*) FROM "{s}"."menciones" mn
             JOIN "{s}"."mensajes_canal" mm ON mm.id = mn.mensaje_id AND NOT mm.borrado
             WHERE mn.canal_id = c.id AND $lector_tipo = 'admin' AND mn.admin_id = $lector_id
               AND mn.mensaje_id > COALESCE(l.ultimo_leido_id, 0)),
          (SELECT min(m.creado_en) FROM "{s}"."mensajes_canal" m
             WHERE m.canal = c.id AND NOT m.borrado AND m.autor_tipo = 'cliente' AND m.id > 0
               AND m.id > COALESCE((SELECT max(t.id) FROM "{s}"."mensajes_canal" t
                                    WHERE t.canal = c.id AND NOT t.borrado AND t.autor_tipo = 'admin'), 0))
        FROM "{s}"."canales" c
        LEFT JOIN "{s}"."lecturas_canal" l
          ON l.canal_id = c.id AND l.lector_tipo = $lector_tipo AND l.lector_id = $lector_id
        LEFT JOIN LATERAL (
          SELECT m.id, m.texto, m.autor_tipo, m.autor_id, m.creado_en, m.autor_nombre FROM "{s}"."mensajes_canal" m
          WHERE m.canal = c.id AND NOT m.borrado ORDER BY m.id DESC LIMIT 1
        ) u ON TRUE
        WHERE c.id IN ({ids})"""
    )
    resumen = {}
    for canal_id, u_id, u_texto, u_tipo, u_autor, u_fecha, u_nombre, no_leidos, menciones, espera in filas:
        resumen[canal_id] = {
            "ultimo": {"id": u_id, "texto": u_texto, "autor_tipo": u_tipo, "autor_id": u_autor, "creado_en": u_fecha, "autor_nombre": u_nombre}
            if u_id
            else None,
            "no_leidos": int(no_leidos or 0),
            "menciones": int(menciones or 0),  # etiquetas a quien mira la bandeja, sin leer (como en Discord)
            "esperando_desde": espera,
        }
    return resumen


def _normal(texto: str) -> str:
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in sin_tildes if unicodedata.category(c) != "Mn")


def equipo_para_mencionar() -> list[dict]:
    """El equipo activo, para el autocompletado de @ (lo ven también los clientes)."""
    equipo = []
    subidas = fotos_de("admin")
    for a in list(Admin.select()):
        if a.activo and a.nombre:
            equipo.append({"id": a.id, "nombre": a.nombre, "area": a.area, "rol": a.rol or "admin", "foto_url": subidas.get(a.id) or a.foto_url})
    equipo.sort(key=lambda m: m["nombre"].lower())
    return equipo


def _detectar_menciones(texto: str, ids_enviados: list[int] | None, ambiguos: set[str] | None = None) -> set[int]:
    """Los ids que marcó el autocompletado (si siguen escritos) más cualquier @Nombre que coincida
    con un solo miembro activo del equipo, por nombre completo o por primer nombre.
    ambiguos: primeros nombres de gente del lado del cliente en ese chat ("@Franco" puede ser el cliente
    Franco Ascurra): esos solo cuentan si se eligieron del autocompletado."""
    ambiguos = ambiguos or set()
    equipo = equipo_para_mencionar()
    texto_n = _normal(texto)
    ids = set()
    validos = {m["id"]: m for m in equipo}
    for i in ids_enviados or []:
        if i in validos:
            ids.add(i)
    por_primer_nombre = defaultdict(list)
    for m in equipo:
        por_primer_nombre[_normal(m["nombre"].split()[0])].append(m["id"])
        if f"@{_normal(m['nombre'])}" in texto_n and len(m["nombre"].split()) > 1:
            ids.add(m["id"])
    for palabra in re.findall(r"@([\w]+)", texto_n):
        if palabra in ambiguos:
            continue
        candidatos = por_primer_nombre.get(palabra, [])
        if len(candidatos) == 1:
            ids.add(candidatos[0])
    return ids


def _compacto(nombre: str) -> str:
    """'PedroGámez' y 'Pedro Gamez' son lo mismo: sin tildes, sin espacios ni signos."""
    return re.sub(r"[^a-z0-9]", "", _normal(nombre or ""))


def _mismo_nombre(a: str, b: str) -> bool:
    """La misma persona escrita distinto (Carlos Gonzales / Carlos González, PedroGámez / Pedro Gamez)."""
    from difflib import SequenceMatcher

    ca, cb = _compacto(a), _compacto(b)
    return bool(ca and cb) and (ca == cb or SequenceMatcher(None, ca, cb).ratio() >= 0.88)


def _nombres_del_cliente(canal: Canal) -> set[str]:
    """Primeros nombres de quienes escriben del lado del cliente en este chat: el titular (y el nombre que se
    puso) y su equipo; en un canal de la comunidad, los clientes que escribieron ahí."""
    from src.models import MiembroCliente, NombreTitular

    nombres = []
    if canal.tipo == "cliente" and canal.cliente_id:
        c = ClienteExterno.get(id=canal.cliente_id)
        t = NombreTitular.get(cliente_id=canal.cliente_id)
        nombres += [c.nombre if c else None, t.nombre if t else None]
        nombres += [m.nombre for m in list(MiembroCliente.select()) if m.cliente_id == canal.cliente_id]
    elif canal.tipo == "grupo":
        ids = db.select(
            f'SELECT DISTINCT autor_id FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal = $c AND autor_tipo = \'cliente\'', {"c": canal.id}
        )
        nombres += [(ClienteExterno.get(id=i) or SimpleNamespace(nombre=None)).nombre for i in ids]
    return {_normal(n.split()[0]) for n in nombres if n and n.strip()}


def _menciones_de(mensaje_ids: list[int]) -> dict[int, list[int]]:
    """A quién del equipo etiqueta cada mensaje (lo que guardó el servidor, no la coincidencia de nombre)."""
    if not mensaje_ids:
        return {}
    ids = ",".join(str(int(i)) for i in mensaje_ids)
    salida: dict[int, list[int]] = defaultdict(list)
    for mid, admin_id in db.select(f'SELECT mensaje_id, admin_id FROM "{DB_SCHEMA}"."menciones" WHERE mensaje_id IN ({ids})'):
        salida[mid].append(admin_id)
    return salida


def _mencion_dict(men: Mencion, autores: "_Autores", ahora: datetime) -> dict | None:
    m = MensajeCanal.get(id=men.mensaje_id)
    canal = Canal.get(id=men.canal_id)
    if m is None or canal is None or m.borrado:
        return None
    hasta = men.respondida_en or ahora
    return {
        "id": men.id,
        "canal_id": canal.id,
        "canal_nombre": canal.nombre,
        "mensaje_id": m.id,
        "autor": autores.de(m.autor_tipo, m.autor_id),
        "texto": _recorte(m.texto, 220) if m.texto else "📎 Archivo adjunto",
        "creado_en": _iso(men.creado_en),
        "respondida_en": _iso(men.respondida_en),
        "estado": "respondida" if men.respondida_en else "pendiente",
        "minutos": max(0, int((hasta - men.creado_en).total_seconds() // 60)),
    }


def _nombre_cuenta(cliente_id: int, cache: dict) -> str:
    c = cache.get(cliente_id) or ClienteExterno.get(id=cliente_id)
    return ((c.nombre or c.email) if c else None) or "Cliente"


BUSCAR_MIN_LETRAS = 3
BUSCAR_MAX = 5


def _escribio_donde_lo_ves(sesion: dict, cliente_id: int) -> bool:
    """Si ese cliente escribió en algún canal de la comunidad que esta sesión ve (general, presentaciones…)."""
    canales = db.select(
        f'SELECT DISTINCT m.canal FROM "{DB_SCHEMA}"."mensajes_canal" m JOIN "{DB_SCHEMA}"."canales" c ON c.id = m.canal '
        "WHERE m.autor_tipo = 'cliente' AND m.autor_id = $cid AND NOT m.borrado AND c.tipo IN ('grupo', 'anuncios')",
        {"cid": int(cliente_id)},
    )
    return any((c := Canal.get(id=i)) is not None and _ve(sesion, _info(c)) for i in canales)


def _canales_visibles(sesion: dict, equipo: bool, del_equipo: dict[int, dict]) -> list[tuple]:
    """Los canales que van en la bandeja de esta sesión, con la otra persona (directos) y el cliente."""
    clientes = {c.id: c for c in list(ClienteExterno.select())} if equipo else {}
    visibles = []
    for canal in list(Canal.select()):
        if not _ve(sesion, _info(canal)):
            continue
        otro = None
        if canal.tipo == "directo":
            otro_id = next((i for i in _participantes(canal) if i != sesion["usuario_id"]), None)
            otro = del_equipo.get(otro_id)
            if otro is None:
                continue  # la otra persona ya no está en el equipo
        elif canal.tipo == "dm":
            # Alguien del equipo con un cliente: [admin_id, cliente_id]. Cada uno ve al otro.
            ids = _participantes(canal)
            if len(ids) != 2:
                continue
            if equipo:
                otro = {"id": ids[1], "nombre": _nombre_cuenta(ids[1], clientes), "foto_url": foto_de("cliente", ids[1]), "tipo": "cliente"}
            else:
                otro = {**_Autores().de("admin", ids[0]), "tipo": "equipo"}
        elif canal.tipo == "privado":
            # Entre clientes: al cliente se le muestra el otro; al equipo, los dos.
            ids = _participantes(canal)
            nombres = {i: _nombre_cuenta(i, clientes) for i in ids}
            if equipo:
                otro = {"id": None, "nombre": " ↔ ".join(nombres[i] for i in ids), "clientes": ids}
            else:
                otro_id = next((i for i in ids if i != sesion["usuario_id"]), None)
                otro = {"id": otro_id, "nombre": nombres.get(otro_id) or "Cliente", "foto_url": foto_de("cliente", otro_id) if otro_id else None}
        cliente = clientes.get(canal.cliente_id) if canal.cliente_id else None
        # Un cliente con el acceso vencido sigue en su grupo, con el cartel "Acceso vencido" en el panel derecho
        # (Franco, 01-12-2026: antes desaparecía de la bandeja y nadie sabía dónde estaba). Los que están
        # "inactivo" en atv-clients van solos al grupo Inactivos (09-11-2026).
        if equipo and canal.tipo == "cliente" and cliente is None:
            continue
        visibles.append((canal, otro, cliente))
    return visibles


# Los planes que acepta la ficha (CHECK de clients.clientes).
PLANES_FICHA = {"entry", "mid", "high", "mentoria", "boost", "advantage", "2k", "dfy"}


class MensajeriaServices:
    def listar_canales(self, sesion: dict) -> list[dict]:
        equipo = es_equipo(sesion)
        with db_session:
            if equipo:
                _asegurar_canales_de_clientes()
            elif not equipo:
                _canal_del_cliente(sesion["usuario_id"])
            db.flush()
            autores = _Autores()
            # Con quién es cada mensaje directo (nombre y foto de la otra persona).
            del_equipo = {m["id"]: m for m in equipo_para_mencionar()} if equipo else {}
            visibles = _canales_visibles(sesion, equipo, del_equipo)
            resumen = _resumen_canales(_yo(sesion), [canal.id for canal, _, _ in visibles])
            items = []
            for canal, otro, cliente in visibles:
                datos = resumen.get(canal.id, {})
                ultimo = datos.get("ultimo")
                if equipo and canal.tipo == "cliente" and (
                    canal.sena is True or (canal.sena is not False and not (cliente.canal_discord or "").strip() and not ultimo)
                ):
                    continue  # en el grupo Señas (solo, o porque el equipo lo puso ahí): no como chat en su plan
                items.append(
                    {
                        "id": canal.id,
                        "tipo": canal.tipo,
                        "nombre": otro["nombre"] if otro else canal.nombre,
                        "con": otro,
                        "descripcion": canal.descripcion,
                        "cliente": {
                            "id": cliente.id,
                            "nombre": cliente.nombre or cliente.email,
                            "plan": cliente.plan_actual,
                            "responsable": cliente.responsable,
                            "vence": cliente.fecha_vencimiento.isoformat() if cliente.fecha_vencimiento else None,
                            "gracia": bool(canal.gracia) if equipo else False,
                            # El nombre del canal de Discord: así lo nombra el equipo en los updates.
                            "slug": (cliente.canal_discord or "").strip().lstrip("#").lower() or None if equipo else None,
                        }
                        if cliente is not None
                        else None,
                        "bloqueado": bool(sesion.get("pausa")) and canal.tipo != "cliente",
                        "ultimo": None if sesion.get("pausa") and canal.tipo != "cliente" else {
                            "texto": _recorte(ultimo["texto"], 90) if ultimo["texto"] else "📎 Archivo adjunto",
                            "autor_nombre": (ultimo.get("autor_nombre") if ultimo.get("autor_nombre") and (ultimo["autor_tipo"] == "cliente" or not ultimo["autor_id"]) else autores.de(ultimo["autor_tipo"], ultimo["autor_id"])["nombre"]),
                            "de": "cliente" if ultimo["autor_tipo"] == "cliente" else "equipo",
                            "creado_en": _iso(ultimo["creado_en"]),
                        }
                        if ultimo
                        else None,
                        "no_leidos": 0 if sesion.get("pausa") and canal.tipo != "cliente" else datos.get("no_leidos", 0),
                        "menciones": datos.get("menciones", 0),
                        "esperando_desde": _iso(datos.get("esperando_desde")),
                        # Quién ve el canal es cosa del equipo: al cliente no se le manda.
                        "roles": _roles_de(canal) if canal.tipo == "grupo" and equipo else None,
                        "creado_por": canal.creado_por if equipo else None,
                        "orden": canal.orden,
                        "inactivo": bool(canal.inactivo or (cliente is not None and cliente.estado_cliente == "inactivo")) if equipo else False,
                        "pausa": bool(canal.pausa) if equipo else False,
                        "vencido": bool(canal.vencido) if equipo else False,
                        "archivo": canal.archivo if canal.tipo == "archivo" else None,
                        "puede_administrar": self._puede_administrar(sesion, canal),
                    }
                )
        # Anuncios arriba, después los directos y los clientes de la A a la Z (lo que espera respuesta se ve por el
        # punto, no por el orden): lo mismo que ordenarBandeja en MensajesPage.
        anuncios = [c for c in items if c["tipo"] in ("anuncios", "grupo")]
        # El orden que les dio un admin arrastrándolos; los que no tienen orden van al final, como antes.
        anuncios.sort(key=lambda c: (c["orden"] is None, c["orden"] or 0, c["tipo"] != "anuncios", c["nombre"]))
        clientes = [c for c in items if c["tipo"] == "cliente"]
        clientes.sort(key=lambda c: _alfabetico(c["nombre"]))
        # Mensajes directos: el último con movimiento arriba, como en Discord.
        directos = [c for c in items if c["tipo"] in ("directo", "privado", "dm")]
        directos.sort(key=lambda c: c["ultimo"]["creado_en"] if c["ultimo"] else "", reverse=True)
        # Chats viejos de Discord (Inactivos 1…7): como en Discord, el que se cerró más tarde arriba.
        archivos = [c for c in items if c["tipo"] == "archivo"]
        archivos.sort(key=lambda c: c["ultimo"]["creado_en"] if c["ultimo"] else "", reverse=True)
        return anuncios + directos + clientes + archivos

    def mensajes(self, sesion: dict, canal_id: int, antes_de: int | None = None, despues_de: int | None = None, hasta_id: int | None = None) -> dict:
        # SQL directo: Pony no puede descompilar lambdas en Python 3.13.
        tabla = f'"{DB_SCHEMA}"."mensajes_canal"'
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if sesion.get("pausa") and canal.tipo != "cliente":
                # En pausa, de la comunidad solo ve el candado: los mensajes no salen del servidor.
                from src.services.auth_service import mensaje_pausa

                raise HTTPException(status_code=423, detail=mensaje_pausa(sesion.get("motivo"), sesion.get("plan")))
            cid = canal.id
            hay_mas = False
            if despues_de is not None:
                # Recupero tras una reconexión: lo nuevo, en orden, con tope. Por hora y no por id: si el último
                # mensaje era de Discord (id negativo), "id > último" traía 200 mensajes de cualquier fecha y el
                # scroll quedaba con huecos (Cris, 03-12-2026: bajando desde el 20-11 saltaba a otra fecha).
                desde = int(despues_de)
                tope = _RECUPERO_MAX
                cursor = MensajeCanal.get(id=desde) if desde else None
                if cursor is not None and cursor.canal.id == cid:
                    t = cursor.creado_en
                    lista = list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado AND (creado_en, id) > ($t, $desde) "
                        "ORDER BY creado_en, id LIMIT $tope"
                    ))
                elif not desde:
                    # Canal vacío en el cliente: lo primero que entre.
                    lista = list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado ORDER BY creado_en, id LIMIT $tope"
                    ))
                else:
                    lista = []
            else:
                # Por hora y no por id: lo que se importa de Discord tiene ids negativos y puede ser más nuevo
                # que lo escrito en el classroom (cuando se escribe en los dos lados durante la migración).
                tope = _PAGINA + 1
                cursor = MensajeCanal.get(id=int(antes_de)) if antes_de is not None else None
                destino = MensajeCanal.get(id=int(hasta_id)) if hasta_id is not None else None
                if cursor is not None and destino is not None and destino.canal.id == cid:
                    # Ir a un mensaje viejo (buscador, citas): todo lo que falta hasta él y una página más atrás,
                    # sin huecos, para que el scroll siga andando.
                    t, hasta, td, hd = cursor.creado_en, cursor.id, destino.creado_en, destino.id
                    tramo = list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado AND (creado_en, id) < ($t, $hasta) "
                        "AND (creado_en, id) >= ($td, $hd) ORDER BY creado_en DESC, id DESC LIMIT 6000"
                    ))
                    lista = tramo + list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado AND (creado_en, id) < ($td, $hd) "
                        "ORDER BY creado_en DESC, id DESC LIMIT $tope"
                    ))
                    hay_mas = len(lista) > len(tramo) + _PAGINA
                    lista = list(reversed(lista[:len(tramo) + _PAGINA]))
                elif cursor is not None:
                    t, hasta = cursor.creado_en, cursor.id
                    lista = list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado AND (creado_en, id) < ($t, $hasta) "
                        "ORDER BY creado_en DESC, id DESC LIMIT $tope"
                    ))
                else:
                    lista = list(MensajeCanal.select_by_sql(
                        f"SELECT * FROM {tabla} WHERE canal = $cid AND NOT borrado ORDER BY creado_en DESC, id DESC LIMIT $tope"
                    ))
                if destino is None or cursor is None or destino.canal.id != cid:
                    hay_mas = len(lista) > _PAGINA
                    lista = list(reversed(lista[:_PAGINA]))
            autores = _Autores()
            adjuntos = _adjuntos_de([m.id for m in lista])
            reacciones = _reacciones_de([m.id for m in lista], autores)
            menciones = _menciones_de([m.id for m in lista])
            tildes = _tildes_de([m.id for m in lista])
            supports = _supports_de([m.id for m in lista])
            encuestas = _encuestas_de([m.id for m in lista])
            wins = flex_service.wins_de_mensajes([m.id for m in lista]) if canal.id in flex_service.canales_wins() else {}
            salida = []
            for m in lista:
                salida.append(_mensaje_dict(m, autores, adjuntos, reacciones, menciones, tildes, supports, encuestas, wins))
            return {
                "canal": {"id": canal.id, "tipo": canal.tipo, "nombre": canal.nombre, "descripcion": canal.descripcion},
                "mensajes": salida,
                "hay_mas": hay_mas,
                "lecturas": self._lecturas(canal),
                "puede_escribir": self._puede_escribir(sesion, canal),
            }

    def buscar(self, sesion: dict, canal_id: int, q: str) -> dict:
        """Busca en todo el canal, sin importar mayúsculas ni tildes. Lo más nuevo primero, con tope."""
        q = (q or "").strip()
        if len(q) < 2:
            return {"resultados": [], "total": 0}
        patron = "%" + _normal(q).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        tabla = f'"{DB_SCHEMA}"."mensajes_canal"'
        limpio = "translate(lower(texto), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun')"
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if sesion.get("pausa") and canal.tipo != "cliente":
                from src.services.auth_service import mensaje_pausa

                raise HTTPException(status_code=423, detail=mensaje_pausa(sesion.get("motivo"), sesion.get("plan")))
            cid = canal.id
            donde = f"canal = $cid AND NOT borrado AND {limpio} LIKE $patron"
            total = int(db.select(f"SELECT count(*) FROM {tabla} WHERE {donde}")[0])
            lista = list(MensajeCanal.select_by_sql(f"SELECT * FROM {tabla} WHERE {donde} ORDER BY creado_en DESC, id DESC LIMIT 50"))
            autores = _Autores()
            return {"total": total, "resultados": [
                {"id": d["id"], "texto": d["texto"], "autor": d["autor"], "creado_en": d["creado_en"]}
                for d in (_mensaje_dict(m, autores, {}, {}, {}, {}, {}, {}, {}) for m in lista)
            ]}

    def texto_completo(self, sesion: dict, canal_id: int) -> dict:
        """Toda la conversación del canal en texto plano, para que el coach la descargue (Acciones rápidas)."""
        from zoneinfo import ZoneInfo

        if not es_equipo(sesion):
            raise HTTPException(status_code=403, detail="Solo para el equipo.")
        ar, utc = ZoneInfo("America/Argentina/Buenos_Aires"), ZoneInfo("UTC")
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            cid = canal.id
            lista = list(MensajeCanal.select_by_sql(
                f'SELECT * FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal = $cid AND NOT borrado ORDER BY creado_en, id'
            ))
            autores = _Autores()
            adjuntos = _adjuntos_de([m.id for m in lista])
            lineas = []
            for m in lista:
                autor = _autor(m, autores)
                cuando = m.creado_en.replace(tzinfo=utc).astimezone(ar).strftime("%d/%m/%Y %H:%M")
                quien = autor["nombre"] + (" (ATV)" if autor.get("tipo") == "equipo" else "")
                partes = [m.texto.strip()] if (m.texto or "").strip() else []
                partes += [f"[adjunto: {a.get('nombre') or 'archivo'}]" for a in adjuntos.get(m.id, [])]
                lineas.append(f"[{cuando}] {quien}: " + "\n".join(partes))
            nombre = canal.nombre or f"canal-{cid}"
        cabecera = f"Conversación: {nombre}\nMensajes: {len(lineas)}\n\n"
        return {"nombre": nombre, "texto": cabecera + "\n\n".join(lineas) + "\n"}

    def _lecturas(self, canal: Canal) -> dict:
        """Hasta dónde leyó el cliente y hasta dónde leyó alguien del equipo (para el "visto")."""
        cid = canal.id
        filas = db.select(
            f'SELECT lector_tipo, max(ultimo_leido_id) FROM "{DB_SCHEMA}"."lecturas_canal" '
            "WHERE canal_id = $cid GROUP BY lector_tipo"
        )
        lecturas = {"cliente": 0, "equipo": 0}
        for tipo, ultimo in filas:
            lecturas["cliente" if tipo == "cliente" else "equipo"] = int(ultimo or 0)
        return lecturas

    @staticmethod
    def _puede_escribir(sesion: dict, canal: Canal) -> bool:
        if canal.tipo == "archivo":
            return False  # chat viejo de Discord: se lee, no se escribe
        if es_equipo(sesion):
            return True
        if canal.tipo == "grupo":
            return True  # si llegó acá es porque lo ve (ver _canal_visible)
        if canal.tipo == "privado":
            from src.services.permisos_service import permite

            return sesion["usuario_id"] in _participantes(canal) and permite(sesion, "chat")
        if canal.tipo == "dm":
            return _participantes(canal)[1:] == [sesion["usuario_id"]]
        if canal.tipo != "cliente" or canal.cliente_id != sesion["usuario_id"]:
            return False
        from src.services.permisos_service import permite

        return permite(sesion, "chat")

    def enviar(
        self,
        sesion: dict,
        canal_id: int,
        texto: str,
        respuesta_a: int | None,
        menciones: list[int] | None = None,
        adjuntos: list[int] | None = None,
        automatico: bool = False,
        encuesta: dict | None = None,
    ) -> tuple[dict, dict]:
        """automatico: lo manda #seguimiento a nombre de otra cuenta. Sin freno de ráfaga, no cierra las
        alertas de esa persona ni cuenta como su voz para el aprendizaje.
        encuesta: {"opciones": [...], "dias": n | None}; el texto es la pregunta. Solo el equipo, en la comunidad."""
        texto = (texto or "").strip()
        opciones_encuesta = None
        if encuesta is not None:
            if not es_equipo(sesion) or sesion.get("miembro_id"):
                raise HTTPException(status_code=403, detail="Las encuestas las crea el equipo de ATV.")
            if not texto:
                raise HTTPException(status_code=422, detail="Escribí la pregunta de la encuesta.")
            opciones_encuesta = [" ".join(str(o or "").split())[:MAX_TEXTO_OPCION] for o in (encuesta.get("opciones") or [])]
            opciones_encuesta = [o for o in opciones_encuesta if o]
            if len(opciones_encuesta) < 2 or len(opciones_encuesta) > MAX_OPCIONES_ENCUESTA:
                raise HTTPException(status_code=422, detail=f"La encuesta lleva entre 2 y {MAX_OPCIONES_ENCUESTA} opciones.")
            if len({_normal(o) for o in opciones_encuesta}) != len(opciones_encuesta):
                raise HTTPException(status_code=422, detail="Hay dos opciones iguales.")
            dias = encuesta.get("dias")
            if dias is not None and not (isinstance(dias, int) and 1 <= dias <= 30):
                raise HTTPException(status_code=422, detail="La encuesta cierra entre 1 y 30 días.")
        adjuntos = list(dict.fromkeys(adjuntos or []))
        if not texto and not adjuntos:
            raise HTTPException(status_code=422, detail="El mensaje está vacío.")
        if len(adjuntos) > MAX_ADJUNTOS:
            raise HTTPException(status_code=422, detail=f"Podés mandar hasta {MAX_ADJUNTOS} archivos por mensaje.")
        if len(texto) > MAX_TEXTO:
            raise HTTPException(status_code=422, detail=f"El mensaje supera los {MAX_TEXTO} caracteres.")
        yo = _yo(sesion)
        if not automatico:
            _frenar_rafaga(yo)
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if not self._puede_escribir(sesion, canal):
                raise HTTPException(status_code=403, detail="En este canal escribe solo el equipo.")
            if opciones_encuesta is not None and canal.tipo not in ("grupo", "anuncios"):
                raise HTTPException(status_code=422, detail="Las encuestas van en los canales de la comunidad.")
            if respuesta_a is not None:
                original = MensajeCanal.get(id=respuesta_a)
                if original is None or original.canal.id != canal.id:
                    raise HTTPException(status_code=422, detail="El mensaje al que respondés no está en este canal.")
            propios = []
            for adjunto_id in adjuntos:
                a = Adjunto.get(id=adjunto_id)
                if (
                    a is None
                    or a.canal_id != canal.id
                    or a.mensaje_id is not None
                    or (a.subido_por_tipo, a.subido_por_id) != yo
                ):
                    raise HTTPException(status_code=422, detail="Uno de los archivos no es válido. Volvé a subirlo.")
                propios.append(a)
            m = MensajeCanal(canal=canal, autor_tipo=yo[0], autor_id=yo[1], texto=texto, respuesta_a=respuesta_a)
            if sesion.get("enviado_por"):
                m.enviado_por = sesion["enviado_por"]  # VA escribiendo como otra cuenta
            if sesion.get("miembro_id"):
                # Alguien del equipo del cliente: la cuenta es la del cliente, la firma es la suya.
                m.miembro_id = sesion["miembro_id"]
                m.autor_nombre = sesion["nombre"]
            elif yo[0] == "cliente":
                # El titular firma con el nombre que se puso en Mi cuenta (si no, el de la ficha).
                from src.services.auth_service import nombre_titular

                propio = nombre_titular(yo[1])
                if propio:
                    m.autor_nombre = propio
            canal.ultimo_mensaje_en = datetime.utcnow()
            db.flush()
            if opciones_encuesta is not None:
                dias = encuesta.get("dias")
                Encuesta(mensaje_id=m.id, canal_id=canal.id, opciones_json=json.dumps(opciones_encuesta, ensure_ascii=False),
                         cierra_en=m.creado_en + timedelta(days=dias) if dias else None)
            for a in propios:
                a.mensaje_id = m.id
            self._marcar(canal.id, yo, m.id)
            if yo[0] == "admin" and not automatico:
                # Escribir en el canal responde las alertas abiertas de quien escribe.
                for abierta in list(Mencion.select_by_sql(
                    f'SELECT * FROM "{DB_SCHEMA}"."menciones" WHERE canal_id = $cid AND admin_id = $aid AND respondida_en IS NULL',
                    globals={"cid": canal.id, "aid": yo[1]},
                )):
                    abierta.respondida_en = m.creado_en
                if canal.tipo == "cliente" and texto and not sesion.get("enviado_por"):
                    # Si le había aparecido una sugerencia y escribió otra cosa, eso también es su voz.
                    # (Lo que escribe un VA a nombre de otro no es la voz de ese otro.)
                    from src.services.aprendizaje_service import registrar_descartada

                    registrar_descartada(yo[1], canal.id, m)
            nuevas = []
            # En un privado entre clientes no se etiqueta al equipo: no tiene que enterarse de esa charla.
            # #seguimiento (automatico): el @everyone es para los clientes; al equipo no le abre alertas.
            etiquetados = set() if canal.tipo in ("privado", "dm") or automatico else _detectar_menciones(texto, menciones, _nombres_del_cliente(canal))
            if es_equipo(sesion) and _EVERYONE.search(texto) and not automatico:
                etiquetados |= _equipo_que_ve(canal, sesion["usuario_id"])
            for admin_id in etiquetados:
                if yo == ("admin", admin_id):
                    continue
                nuevas.append(Mencion(mensaje_id=m.id, canal_id=canal.id, admin_id=admin_id, creado_en=m.creado_en))
            db.flush()
            datos = _mensaje_dict(m, _Autores())
            datos["menciones"] = [n.admin_id for n in nuevas]
            return datos, _info(canal)

    def editar(self, sesion: dict, mensaje_id: int, texto: str, menciones: list[int] | None = None) -> tuple[dict, dict]:
        texto = (texto or "").strip()
        if not texto or len(texto) > MAX_TEXTO:
            raise HTTPException(status_code=422, detail="Texto inválido.")
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            if not _es_mio(m, sesion) or m.borrado:
                raise HTTPException(status_code=403, detail="Solo podés editar tus propios mensajes.")
            m.texto = texto
            m.editado_en = datetime.utcnow()
            # Etiquetas que se agregaron al editar: quedan como menciones, igual que en un mensaje nuevo.
            canal = m.canal
            ya = set(_menciones_de([m.id]).get(m.id, []))
            etiquetados = set() if canal.tipo in ("privado", "dm") else _detectar_menciones(texto, menciones, _nombres_del_cliente(canal))
            if es_equipo(sesion) and _EVERYONE.search(texto):
                etiquetados |= _equipo_que_ve(canal, sesion["usuario_id"])
            yo = _yo(sesion)
            nuevas = [Mencion(mensaje_id=m.id, canal_id=canal.id, admin_id=i, creado_en=datetime.utcnow()) for i in etiquetados - ya if yo != ("admin", i)]
            db.flush()
            datos = _mensaje_dict(m, _Autores())
            datos["menciones_nuevas"] = [n.admin_id for n in nuevas]
            return datos, _info(canal)

    def borrar(self, sesion: dict, mensaje_id: int) -> tuple[dict, dict]:
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            es_mio = _es_mio(m, sesion)
            if not es_mio and sesion.get("rol") != "admin":
                raise HTTPException(status_code=403, detail="Solo podés borrar tus propios mensajes.")
            m.borrado = True  # se conserva el registro; el texto deja de mostrarse
            return _mensaje_dict(m, _Autores()), _info(m.canal)

    def reaccionar(self, sesion: dict, mensaje_id: int, emoji: str) -> tuple[dict, dict]:
        """Pone o saca un emoji, como en Discord. Reacciona cualquiera que vea el canal, también donde no
        puede escribir (en #anuncios los clientes solo reaccionan)."""
        emoji = (emoji or "").strip()
        if not emoji or len(emoji) > 16 or any(c.isascii() and c.isalnum() for c in emoji) or any(c.isspace() for c in emoji):
            raise HTTPException(status_code=422, detail="Reacción inválida.")
        quien = _quien(sesion)
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or m.borrado or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            if sesion.get("pausa") and m.canal.tipo != "cliente":
                raise HTTPException(status_code=423, detail="Tu cuenta está en pausa.")
            mid = m.id
            existente = Reaccion.get(mensaje_id=mid, quien=quien, emoji=emoji)
            if existente is not None:
                existente.delete()
            else:
                distintos = {r.emoji for r in list(Reaccion.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."reacciones" WHERE mensaje_id = $mid'))}
                if emoji not in distintos and len(distintos) >= _MAX_EMOJIS_POR_MENSAJE:
                    raise HTTPException(status_code=422, detail="Este mensaje ya tiene demasiadas reacciones distintas.")
                Reaccion(mensaje_id=mid, canal_id=m.canal.id, quien=quien, emoji=emoji)
            db.flush()
            evento = {"mensaje_id": mid, "canal_id": m.canal.id, "reacciones": _reacciones_de([mid], _Autores()).get(mid, [])}
            return evento, _info(m.canal)

    def votar(self, sesion: dict, mensaje_id: int, opcion: int) -> tuple[dict, dict]:
        """Vota una opción de una encuesta. Una por persona: votar otra la cambia y votar la misma la saca."""
        quien = _quien(sesion)
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or m.borrado or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            if sesion.get("pausa"):
                raise HTTPException(status_code=423, detail="Tu cuenta está en pausa.")
            e = Encuesta.get(mensaje_id=m.id)
            if e is None:
                raise HTTPException(status_code=404, detail="Ese mensaje no es una encuesta.")
            if e.cierra_en and datetime.utcnow() >= e.cierra_en:
                raise HTTPException(status_code=409, detail="La encuesta ya cerró.")
            if not 0 <= opcion < len(json.loads(e.opciones_json)):
                raise HTTPException(status_code=422, detail="Opción inválida.")
            previo = EncuestaVoto.get(mensaje_id=m.id, quien=quien)
            if previo is not None and previo.opcion == opcion:
                previo.delete()
            elif previo is not None:
                previo.opcion = opcion
                previo.creado_en = datetime.utcnow()
            else:
                EncuestaVoto(mensaje_id=m.id, quien=quien, opcion=opcion)
            db.flush()
            mid = m.id
            return {"mensaje_id": mid, "canal_id": m.canal.id, "encuesta": _encuestas_de([mid]).get(mid)}, _info(m.canal)

    def tildar(self, sesion: dict, mensaje_id: int, clave: str, hecho: bool) -> tuple[dict, dict]:
        """Tilda (o destilda) un renglón de un update. Solo el equipo de ATV; lo ven todos en vivo."""
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            raise HTTPException(status_code=403, detail="Solo el equipo de ATV tilda los updates.")
        clave = clave.strip()
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or m.borrado or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            if not clave or clave not in (m.texto or ""):
                raise HTTPException(status_code=422, detail="Ese renglón no está en el mensaje.")
            mid = m.id
            # La clave es el renglón sin íconos ni contador; los primeros tildes guardaron el renglón entero.
            mismos = [t for t in list(MensajeTilde.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."mensajes_tildes" WHERE mensaje_id = $mid'))
                      if t.clave == clave or t.clave.endswith(clave)]
            if hecho and not mismos:
                MensajeTilde(mensaje_id=mid, canal_id=m.canal.id, clave=clave, admin_id=sesion["usuario_id"])
            elif not hecho:
                for t in mismos:
                    t.delete()
            db.flush()
            evento = {"mensaje_id": mid, "canal_id": m.canal.id, "tildes": _tildes_de([mid]).get(mid, [])}
            return evento, _info(m.canal)

    def support(self, sesion: dict, mensaje_id: int, clave: str, admin_id: int, activo: bool) -> tuple[dict, dict]:
        """Anota (o saca) que alguien del equipo respondió un renglón por el responsable. No toca el tilde."""
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            raise HTTPException(status_code=403, detail="Solo el equipo de ATV marca supports.")
        clave = clave.strip()
        with db_session:
            m = MensajeCanal.get(id=mensaje_id)
            if m is None or m.borrado or not _ve(sesion, _info(m.canal)):
                raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
            if not clave or clave not in (m.texto or ""):
                raise HTTPException(status_code=422, detail="Ese renglón no está en el mensaje.")
            quien = Admin.get(id=admin_id)
            if quien is None or not quien.activo:
                raise HTTPException(status_code=422, detail="Esa persona no está en el equipo.")
            mid = m.id
            ya = MensajeSupport.get(mensaje_id=mid, clave=clave, admin_id=admin_id)
            if activo and ya is None:
                MensajeSupport(mensaje_id=mid, canal_id=m.canal.id, clave=clave, admin_id=admin_id, marcado_por=sesion["usuario_id"])
            elif not activo and ya is not None:
                ya.delete()
            db.flush()
            evento = {"mensaje_id": mid, "canal_id": m.canal.id, "supports": _supports_de([mid]).get(mid, [])}
            return evento, _info(m.canal)

    @staticmethod
    def _marcar(canal_id: int, lector: tuple[str, int], ultimo_id: int) -> None:
        # Directo en la base y solo hacia adelante: con dos pestañas de la misma persona marcando
        # a la vez, el chequeo optimista de Pony hacía fallar a una con un 500.
        lector_tipo, lector_id = lector
        cursor = db.execute(
            f'UPDATE "{DB_SCHEMA}"."lecturas_canal" SET ultimo_leido_id = GREATEST(ultimo_leido_id, $ultimo_id) '
            "WHERE canal_id = $canal_id AND lector_tipo = $lector_tipo AND lector_id = $lector_id"
        )
        if cursor.rowcount == 0:
            LecturaCanal(canal_id=canal_id, lector_tipo=lector_tipo, lector_id=lector_id, ultimo_leido_id=ultimo_id)

    # Si las dos pestañas crean la lectura a la vez, una choca con la clave única: se reintenta.
    @db_session(retry=2)
    def marcar_leido(self, sesion: dict, canal_id: int, ultimo_id: int) -> tuple[dict, dict]:
        canal = _canal_visible(sesion, canal_id)
        cid = canal.id
        tope = db.select(f'SELECT COALESCE(max(id), 0) FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal = $cid')[0] or 0
        self._marcar(canal.id, _yo(sesion), min(ultimo_id, tope))
        evento = {"canal_id": canal.id, "lector": "cliente" if _yo(sesion)[0] == "cliente" else "equipo", "ultimo_id": min(ultimo_id, tope)}
        return evento, _info(canal)

    @db_session
    def vistos(self, sesion: dict, mensaje_id: int) -> dict:
        """Quiénes leyeron un mensaje y quiénes no ("te clavaron el visto"), entre todos los que pueden ver
        ese canal: el equipo y los clientes con acceso vigente. Para el equipo de ATV (admins y coaches, cada uno
        en los canales que ve). Del lado del cliente la lectura es de la cuenta: si la abrió alguien de su equipo,
        cuenta como vista."""
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            raise HTTPException(status_code=403, detail="Solo el equipo de ATV ve quién leyó un mensaje.")
        m = MensajeCanal.get(id=mensaje_id)
        if m is None or m.borrado:
            raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
        canal = _canal_visible(sesion, m.canal.id)
        info, cid, mid = _info(canal), canal.id, m.id
        leyeron = {
            ("cliente" if t == "cliente" else "admin", int(i))
            for t, i in db.select(
                f'SELECT lector_tipo, lector_id FROM "{DB_SCHEMA}"."lecturas_canal" WHERE canal_id = $cid AND ultimo_leido_id >= $mid'
            )
        }
        autor = (m.autor_tipo, m.autor_id)
        gente: list[tuple[tuple[str, int], str, str | None]] = []  # (clave, nombre, foto de Google)

        def sumar(clave: tuple[str, int], nombre: str, google: str | None = None) -> None:
            if clave != autor:
                gente.append((clave, nombre, google))

        # Los canales propios de cada coach (tres consultas por persona) solo hacen falta en un grupo cerrado al equipo.
        hace_falta = canal.tipo == "grupo" and "equipo" not in info["roles"]
        for a in list(Admin.select()):
            if not a.activo or a.borrado:
                continue
            quien = {"rol": a.rol or "admin", "usuario_id": a.id}
            if a.rol == "coach":
                quien["canales_coach"] = canales_de_coach(a.id) if hace_falta else set()
            if puede_ver(quien, info):
                sumar(("admin", a.id), a.nombre or a.email, a.foto_url)
        for c in list(ClienteExterno.select()):
            if _tiene_acceso(c) and puede_ver({"rol": c.plan_actual or "mentoria", "usuario_id": c.id, "tipo": "cliente"}, info):
                sumar(("cliente", c.id), c.nombre or c.email)
        # Las fotos de todos juntos: una consulta por tipo y no una por persona.
        fotos = {t: fotos_de(t, [k[1] for k, _, _ in gente if k[0] == t]) for t in ("admin", "cliente")}
        vieron, faltan = [], []
        for (tipo, uid), nombre, google in gente:
            persona = {"tipo": "cliente" if tipo == "cliente" else "equipo", "id": uid, "nombre": nombre, "foto_url": fotos[tipo].get(uid) or google}
            (vieron if (tipo, uid) in leyeron else faltan).append(persona)
        orden = lambda p: (p["tipo"] != "cliente", (p["nombre"] or "").lower())  # noqa: E731
        return {"mensaje_id": mid, "vieron": sorted(vieron, key=orden), "faltan": sorted(faltan, key=orden)}

    def no_leidos(self, sesion: dict) -> dict:
        """Los mismos totales que suma la bandeja, sin armarla: es lo que más se consulta."""
        equipo = es_equipo(sesion)
        pausa = bool(sesion.get("pausa"))
        total = 0
        esperando = 0
        with db_session:
            del_equipo = {a.id: True for a in list(Admin.select()) if a.activo and a.nombre} if equipo else {}
            visibles = _canales_visibles(sesion, equipo, del_equipo)
            resumen = _resumen_canales(_yo(sesion), [canal.id for canal, _, _ in visibles])
            for canal, _, _ in visibles:
                datos = resumen.get(canal.id, {})
                if not (pausa and canal.tipo != "cliente"):
                    total += datos.get("no_leidos", 0)
                if datos.get("esperando_desde"):
                    esperando += 1
        return {"no_leidos": total, "esperando": esperando if equipo else 0}

    def abrir_directo(self, sesion: dict, admin_id: int) -> dict:
        """El mensaje directo con otra persona del equipo, como un DM de Discord: si no existe, se crea.
        Lo ven solo ellos dos (ver puede_ver)."""
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            raise HTTPException(status_code=403, detail="Los mensajes directos son entre el equipo.")
        yo = sesion["usuario_id"]
        if admin_id == yo:
            raise HTTPException(status_code=422, detail="Elegí a otra persona del equipo.")
        with db_session:
            otro = Admin.get(id=admin_id)
            if otro is None or not otro.activo or getattr(otro, "borrado", False):
                raise HTTPException(status_code=404, detail="No existe esa persona en el equipo.")
            a, b = sorted((yo, admin_id))
            clave = f"dm:{a}:{b}"
            canal = Canal.get(tipo="directo", nombre=clave)
            if canal is None:
                canal = Canal(tipo="directo", nombre=clave, participantes_json=json.dumps([a, b]), creado_por=yo)
                canal.flush()
            return {"id": canal.id, "tipo": "directo", "con": admin_id}

    def abrir_dm(self, sesion: dict, cliente_id: int) -> dict:
        """Mensaje privado de alguien del equipo con un cliente (se crea la primera vez). Lo ven solo ellos dos:
        ni el resto del equipo ni el canal del cliente."""
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            raise HTTPException(status_code=403, detail="El mensaje privado con un cliente lo abre el equipo.")
        yo = sesion["usuario_id"]
        with db_session:
            cliente = ClienteExterno.get(id=cliente_id)
            if cliente is None:
                raise HTTPException(status_code=404, detail="No encontramos a ese cliente.")
            clave = f"dm:{yo}:{cliente_id}"
            canal = Canal.get(tipo="dm", nombre=clave)
            if canal is None:
                canal = Canal(tipo="dm", nombre=clave, participantes_json=json.dumps([yo, cliente_id]), creado_por=yo)
                canal.flush()
            return {"id": canal.id, "tipo": "dm", "con": cliente_id}

    def abrir_privado(self, sesion: dict, cliente_id: int) -> dict:
        """El chat privado con otro cliente (se crea la primera vez). Lo ven solo ellos dos: el equipo de ATV no."""
        from src.services.permisos_service import permite

        if es_equipo(sesion):
            raise HTTPException(status_code=403, detail="Los privados entre clientes los abren los clientes.")
        yo = sesion["usuario_id"]
        if cliente_id == yo:
            raise HTTPException(status_code=422, detail="Elegí a otro cliente.")
        if sesion.get("pausa") or not permite(sesion, "chat"):
            raise HTTPException(status_code=403, detail="Tu plan no incluye mensajes con otros clientes.")
        with db_session:
            otro = ClienteExterno.get(id=cliente_id)
            if otro is None or not _tiene_acceso(otro):
                raise HTTPException(status_code=404, detail="No encontramos a ese cliente.")
            a, b = sorted((yo, cliente_id))
            clave = f"dmc:{a}:{b}"
            canal = Canal.get(tipo="privado", nombre=clave)
            # Solo a quien se ve en la comunidad: así nadie puede recorrer la lista de clientes de ATV.
            if canal is None and not _escribio_donde_lo_ves(sesion, cliente_id):
                raise HTTPException(status_code=404, detail="No encontramos a ese cliente.")
            if canal is None:
                canal = Canal(tipo="privado", nombre=clave, participantes_json=json.dumps([a, b]), creado_por=yo)
                canal.flush()
            return {"id": canal.id, "tipo": "privado", "con": cliente_id}

    def buscar_clientes(self, sesion: dict, q: str) -> list[dict]:
        """Para abrir un privado: clientes que escribieron en un canal de la comunidad que esta sesión ve, por
        nombre. Nunca la lista entera: desde 3 letras y hasta 5 resultados."""
        if es_equipo(sesion):
            raise HTTPException(status_code=403, detail="Esto es para clientes.")
        buscado = _normal(q or "").strip()
        if len(buscado) < BUSCAR_MIN_LETRAS:
            return []
        yo = sesion["usuario_id"]
        with db_session:
            vistos = [c.id for c in list(Canal.select()) if c.tipo in ("grupo", "anuncios") and _ve(sesion, _info(c))]
            if not vistos:
                return []
            autores = db.select(
                f'SELECT DISTINCT autor_id FROM "{DB_SCHEMA}"."mensajes_canal" WHERE autor_tipo = \'cliente\' AND NOT borrado '
                f"AND canal IN ({','.join(str(int(i)) for i in vistos)})"
            )
            salida = []
            for cid in autores:
                if cid == yo:
                    continue
                c = ClienteExterno.get(id=cid)
                nombre = ((c.nombre or "") if c else "").strip()
                if c and nombre and _tiene_acceso(c) and buscado in _normal(nombre):
                    salida.append({"id": c.id, "nombre": nombre})
        salida.sort(key=lambda x: (not _normal(x["nombre"]).startswith(buscado), x["nombre"].lower()))
        return salida[:BUSCAR_MAX]

    def crear_canal_grupo(self, sesion: dict, nombre: str, descripcion: str | None, roles: list[str] | None) -> dict:
        """Cualquiera del equipo crea un canal grupal, como en Discord: nombre y roles que lo ven."""
        if not es_equipo(sesion):
            raise HTTPException(status_code=403, detail="Solo el equipo crea canales.")
        nombre = _nombre_de_canal(nombre)
        roles_ok = validar_roles(roles)
        if not roles_ok:
            raise HTTPException(status_code=422, detail="Elegí al menos un rol que vea el canal.")
        with db_session:
            if any(c.nombre == nombre and c.tipo in ("grupo", "anuncios") for c in list(Canal.select())):
                raise HTTPException(status_code=409, detail="Ya hay un canal con ese nombre.")
            canal = Canal(tipo="grupo", nombre=nombre, descripcion=(descripcion or "").strip()[:300] or None, roles_json=json.dumps(roles_ok), creado_por=sesion["usuario_id"])
            db.flush()
            return {"id": canal.id, "tipo": canal.tipo, "nombre": canal.nombre, "descripcion": canal.descripcion, "roles": roles_ok, "creado_por": canal.creado_por, "info": _info(canal)}

    @staticmethod
    def _puede_administrar(sesion: dict, canal: Canal) -> bool:
        """Como "Gestionar canal" en Discord: un admin cualquiera; un coach, solo los grupos que creó."""
        if sesion.get("rol") == "admin":
            return canal.tipo in ("grupo", "anuncios")
        return canal.tipo == "grupo" and es_equipo(sesion) and canal.creado_por == sesion["usuario_id"]

    def editar_canal(self, sesion: dict, canal_id: int, nombre: str | None, descripcion: str | None, roles: list[str] | None) -> tuple[dict, dict, dict]:
        """Cambia nombre, descripción y roles. Devuelve el canal y su visibilidad antes y después
        (para avisar en vivo tanto a quien lo pierde como a quien lo gana)."""
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if not self._puede_administrar(sesion, canal):
                raise HTTPException(status_code=403, detail="Solo quien creó el canal o un admin lo puede editar.")
            antes = _info(canal)
            if nombre is not None:
                nuevo = _nombre_de_canal(nombre)
                if nuevo != canal.nombre and any(c.id != canal.id and c.nombre == nuevo and c.tipo in ("grupo", "anuncios") for c in list(Canal.select())):
                    raise HTTPException(status_code=409, detail="Ya hay un canal con ese nombre.")
                canal.nombre = nuevo
            if descripcion is not None:
                canal.descripcion = descripcion.strip()[:300] or None
            if roles is not None and canal.tipo == "grupo":
                roles_ok = validar_roles(roles)
                if not roles_ok:
                    raise HTTPException(status_code=422, detail="Elegí al menos un rol que vea el canal.")
                canal.roles_json = json.dumps(roles_ok)
            db.flush()
            return (
                {"id": canal.id, "tipo": canal.tipo, "nombre": canal.nombre, "descripcion": canal.descripcion, "roles": _roles_de(canal), "creado_por": canal.creado_por},
                antes,
                _info(canal),
            )

    def ordenar_canales(self, sesion: dict, ids: list[int]) -> None:
        """Como en Discord: un admin acomoda los canales arrastrándolos y el orden queda para todos."""
        if sesion.get("rol") != "admin":
            raise HTTPException(status_code=403, detail="Solo un admin acomoda los canales.")
        with db_session:
            canales = {c.id: c for c in list(Canal.select()) if c.tipo in ("grupo", "anuncios")}
            for i, cid in enumerate(dict.fromkeys(ids)):
                if cid in canales:
                    canales[cid].orden = i

    # ---------- VA: enviar como otra cuenta del equipo ----------

    @staticmethod
    def _es_va(sesion: dict) -> bool:
        if not es_equipo(sesion) or sesion.get("miembro_id"):
            return False
        with db_session:
            a = Admin.get(id=sesion["usuario_id"])
            return bool(a and a.activo and (a.area or "").lower() == "va")

    def cuentas_enviar_como(self, sesion: dict) -> list[dict]:
        """Solo para el área VA: las cuentas del equipo a nombre de las que puede escribir (la suya primero)."""
        if not self._es_va(sesion):
            return []
        with db_session:
            cuentas = [a for a in list(Admin.select()) if a.activo and not a.borrado and a.nombre]
            cuentas.sort(key=lambda a: (a.id != sesion["usuario_id"], (a.nombre or "").lower()))
            return [{"id": a.id, "nombre": a.nombre, "foto_url": a.foto_url} for a in cuentas]

    def sesion_como(self, sesion: dict, como: int | None, canal_id: int | None = None) -> dict:
        """La sesión con la que sale el mensaje: la propia, o la de otra cuenta si quien escribe es VA.
        Solo en chats de clientes y canales: un mensaje directo es entre dos personas, ahí sale siempre como uno."""
        if not como or como == sesion.get("usuario_id"):
            return sesion
        if not self._es_va(sesion):
            raise HTTPException(status_code=403, detail="Solo el área VA puede escribir a nombre de otra cuenta.")
        with db_session:
            if canal_id is not None:
                canal = Canal.get(id=canal_id)
                if canal is None or canal.tipo not in ("cliente", "grupo", "anuncios"):
                    return sesion
            otra = Admin.get(id=int(como))
            if otra is None or not otra.activo or otra.borrado:
                raise HTTPException(status_code=422, detail="Esa cuenta no está activa.")
            # Ve lo mismo que quien escribe (VA es admin): un coach elegido no ve todos los canales y fallaba.
            return {"rol": "admin", "usuario_id": otra.id, "nombre": otra.nombre, "email": otra.email,
                    "enviado_por": sesion["usuario_id"]}

    def marcar_gracia(self, sesion: dict, cliente_id: int, permitir: bool) -> dict:
        """Casilla del panel derecho: el cliente vencido entra igual al classroom (o deja de entrar)."""
        if not ve_plata(sesion):
            raise HTTPException(status_code=403, detail="Solo admins, Ventas o Sistemas cambian el acceso de un cliente.")
        from src.services.auth_service import olvidar_gracia

        with db_session:
            if ClienteExterno.get(id=cliente_id) is None:
                raise HTTPException(status_code=404, detail="No existe ese cliente.")
            canal = _canal_del_cliente(cliente_id)
            canal.gracia = bool(permitir)
            info = _info(canal)
        olvidar_gracia()
        return info

    def marcar_sena(self, sesion: dict, cliente_id: int, sena: bool) -> dict:
        """Mueve a mano un cliente al grupo Señas (sena=True) o lo saca (False): Señas se arma solo, pero
        el equipo tiene que poder corregirlo. Del lado del cliente no cambia nada (ni acceso ni chat)."""
        if not es_equipo(sesion):
            raise HTTPException(status_code=403, detail="Solo el equipo ordena la bandeja.")
        with db_session:
            if ClienteExterno.get(id=cliente_id) is None:
                raise HTTPException(status_code=404, detail="No existe ese cliente.")
            canal = _canal_del_cliente(cliente_id)
            canal.sena = bool(sena)
            if sena:
                canal.pausa = canal.inactivo = canal.vencido = False  # está en un solo grupo a la vez
            return {"canal_id": canal.id, "cliente_id": cliente_id, "sena": bool(sena)}

    def marcar_inactivo(self, sesion: dict, canal_id: int, inactivo: bool) -> dict:
        """Pasa el chat de un cliente a "Inactivos" (o lo saca). Como Pausa, le corta el acceso (solo lee su
        canal) con un cartel de cuenta inactiva; por eso lo mueven los mismos que pausan."""
        if not ve_plata(sesion):
            raise HTTPException(status_code=403, detail="Solo admins, Ventas o Sistemas pasan a un cliente a Inactivos.")
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if canal.tipo != "cliente":
                raise HTTPException(status_code=422, detail="Solo los chats de clientes van a Inactivos.")
            canal.inactivo = bool(inactivo)
            if inactivo:
                canal.pausa = canal.vencido = False  # está en un solo grupo a la vez
            return _info(canal)

    def marcar_vencido(self, sesion: dict, canal_id: int, vencido: bool) -> dict:
        """Pasa el chat de un cliente a "Vencidos" (o lo saca). Solo ordena la bandeja: el acceso lo sigue
        decidiendo la fecha de la ficha en atv-clients. Lo mueven los mismos que pausan."""
        if not ve_plata(sesion):
            raise HTTPException(status_code=403, detail="Solo admins, Ventas o Sistemas pasan a un cliente a Vencidos.")
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if canal.tipo != "cliente":
                raise HTTPException(status_code=422, detail="Solo los chats de clientes van a Vencidos.")
            canal.vencido = bool(vencido)
            if vencido:
                canal.pausa = canal.inactivo = False  # está en un solo grupo a la vez
            return _info(canal)

    def cambiar_plan(self, sesion: dict, canal_id: int, plan: str) -> dict:
        """Arrastrar el chat de un cliente a otro grupo de la bandeja le cambia el plan en su ficha de atv-clients
        (y con eso lo que puede ver). Lo hacen los mismos que pausan. Si estaba en Pausa/Inactivos/Vencidos, vuelve."""
        if not ve_plata(sesion):
            raise HTTPException(status_code=403, detail="Solo admins, Ventas o Sistemas cambian el plan de un cliente.")
        plan = (plan or "").strip().lower()
        if plan not in PLANES_FICHA:
            raise HTTPException(status_code=422, detail="Ese plan no existe.")
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if canal.tipo != "cliente" or not canal.cliente_id:
                raise HTTPException(status_code=422, detail="Solo los chats de clientes tienen plan.")
            cliente = ClienteExterno.get(id=canal.cliente_id)
            if cliente is None:
                raise HTTPException(status_code=404, detail="El cliente no tiene ficha.")
            cliente.plan_actual = plan
            canal.pausa = canal.inactivo = canal.vencido = False
            info = _info(canal)
        actualizar_plan_en_sesiones(canal.cliente_id, plan)
        return info

    def marcar_pausa(self, sesion: dict, canal_id: int, pausa: bool) -> dict:
        """Pone al cliente en pausa (o lo reanuda). A diferencia de Inactivos, esto SÍ toca su acceso: en
        pausa solo puede leer su canal. Lo hacen los admins y Ventas/Sistemas (los que hablan de plata)."""
        if not ve_plata(sesion):
            raise HTTPException(status_code=403, detail="Solo admins, Ventas o Sistemas pausan a un cliente.")
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if canal.tipo != "cliente":
                raise HTTPException(status_code=422, detail="Solo los chats de clientes van a Pausa.")
            canal.pausa = bool(pausa)
            if pausa:
                canal.inactivo = canal.vencido = False  # está en un solo grupo a la vez
            return _info(canal)

    def borrar_canal(self, sesion: dict, canal_id: int) -> dict:
        """Borra el canal con todo lo que tiene: mensajes, adjuntos, etiquetas y lecturas."""
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if not self._puede_administrar(sesion, canal):
                raise HTTPException(status_code=403, detail="Solo quien creó el canal o un admin lo puede borrar.")
            info = _info(canal)
            for a in list(Adjunto.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."adjuntos" WHERE canal_id = $canal_id')):
                ruta = almacen.ruta_de(a.archivo)
                if ruta and ruta.exists():
                    ruta.unlink()
                a.delete()
            db.execute(f'DELETE FROM "{DB_SCHEMA}"."menciones" WHERE canal_id = $canal_id')
            db.execute(f'DELETE FROM "{DB_SCHEMA}"."reacciones" WHERE canal_id = $canal_id')
            db.execute(f'DELETE FROM "{DB_SCHEMA}"."lecturas_canal" WHERE canal_id = $canal_id')
            mensajes = db.execute(f'DELETE FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal = $canal_id').rowcount
            canal.delete()
            return {"info": info, "mensajes": mensajes}

    def crear_canal_anuncios(self, nombre: str, descripcion: str | None) -> dict:
        nombre = (nombre or "").strip().lower().replace(" ", "-")
        if not nombre:
            raise HTTPException(status_code=422, detail="Poné un nombre para el canal.")
        with db_session:
            canal = Canal(tipo="anuncios", nombre=nombre, descripcion=(descripcion or "").strip() or None)
            db.flush()
            return {"id": canal.id, "tipo": canal.tipo, "nombre": canal.nombre, "descripcion": canal.descripcion}

    def canal_visible_info(self, sesion: dict, canal_id: int) -> dict | None:
        with db_session:
            try:
                return _info(_canal_visible(sesion, canal_id))
            except HTTPException:
                return None

    def menciones(self, sesion: dict, dias: int = 30) -> dict:
        """Alertas de quien pregunta: dónde lo etiquetaron en el chat privado de un cliente, hace cuánto y cuánto
        tardó en responder. Lo de los canales del equipo y la comunidad (#updates, #general, @everyone) no es una
        alerta: queda como el número rojo en ese canal."""
        admin_id = sesion["usuario_id"]
        desde = datetime.utcnow() - timedelta(days=dias)
        ahora = datetime.utcnow()
        with db_session:
            filas = list(Mencion.select_by_sql(
                f'SELECT m.* FROM "{DB_SCHEMA}"."menciones" m JOIN "{DB_SCHEMA}"."canales" c ON c.id = m.canal_id '
                "WHERE m.admin_id = $admin_id AND m.creado_en >= $desde AND c.tipo = 'cliente' ORDER BY m.id DESC"
            ))
            autores = _Autores()
            items = []
            for men in filas:
                d = _mencion_dict(men, autores, ahora)
                if d is not None:
                    items.append(d)
        pendientes = [i for i in items if i["estado"] == "pendiente"]
        pendientes.sort(key=lambda i: i["creado_en"])  # la que más espera, primero
        respondidas = [i for i in items if i["estado"] == "respondida"]
        semana = [i["minutos"] for i in respondidas if i["respondida_en"] >= _iso(ahora - timedelta(days=7))]
        return {
            "pendientes": len(pendientes),
            "promedio_minutos": round(sum(semana) / len(semana)) if semana else None,
            "respondidas_semana": len(semana),
            "alertas": pendientes + respondidas,
        }

    def resolver_mencion(self, sesion: dict, mencion_id: int) -> dict:
        with db_session:
            men = Mencion.get(id=mencion_id)
            # Los ids de clientes y de admins son de tablas distintas: un cliente con el mismo número no es el admin.
            if men is None or not es_equipo(sesion) or men.admin_id != sesion["usuario_id"]:
                raise HTTPException(status_code=404, detail="Alerta no encontrada.")
            if men.respondida_en is None:
                men.respondida_en = datetime.utcnow()
            return {"id": men.id, "respondida_en": _iso(men.respondida_en)}

    def participantes(self, sesion: dict, canal_id: int) -> list[dict]:
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if canal.tipo == "grupo":
                # En un canal de la comunidad (ej. #wins) el equipo etiqueta a los clientes que lo ven.
                # Solo el equipo: a un cliente no se le muestra la lista de los demás.
                if not es_equipo(sesion):
                    return []
                info = _info(canal)
                clientes = [
                    c for c in list(ClienteExterno.select())
                    if _tiene_acceso(c) and puede_ver({"rol": c.plan_actual or "mentoria", "usuario_id": c.id, "tipo": "cliente"}, info)
                ]
                fotos = fotos_de("cliente", [c.id for c in clientes])
                lista = [
                    {"clave": f"c{c.id}", "nombre": c.nombre or c.email, "detalle": "Cliente", "foto_url": fotos.get(c.id)}
                    for c in clientes if (c.nombre or c.email)
                ]
                # Y el equipo de cada uno (ej. Xime, la closer de Leonel Cata): ven el canal con la cuenta del cliente.
                from src.models import MiembroCliente

                de = {c.id: c for c in clientes}
                miembros = [m for m in list(MiembroCliente.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."miembros_cliente" ORDER BY id'))
                            if m.cliente_id in de and (m.nombre or "").strip()]
                fotos_m = fotos_de("miembro", [m.id for m in miembros])
                lista += [
                    {"clave": f"m{m.id}", "nombre": m.nombre.strip(), "detalle": f"Equipo de {de[m.cliente_id].nombre or de[m.cliente_id].email}", "foto_url": fotos_m.get(m.id)}
                    for m in miembros
                ]
                return sorted(lista, key=lambda p: _normal(p["nombre"]))
            if canal.tipo != "cliente" or not canal.cliente_id:
                return []
            from src.models import MiembroCliente
            from src.services.equipo_cliente_service import nombre_rol

            c = ClienteExterno.get(id=canal.cliente_id)
            lista = [{"clave": f"c{canal.cliente_id}", "nombre": (c.nombre or c.email) if c else canal.nombre, "detalle": "Cliente", "foto_url": foto_de("cliente", canal.cliente_id)}]
            for m in list(MiembroCliente.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."miembros_cliente" WHERE cliente_id = $cid ORDER BY id', {"cid": canal.cliente_id})):
                lista.append({"clave": f"m{m.id}", "nombre": m.nombre, "detalle": nombre_rol(m.rol), "foto_url": foto_de("miembro", m.id)})
            # Las personas que escriben de verdad del lado del cliente: el nombre que se puso el titular y quienes
            # escribieron en el chat (el historial de Discord trae a cada uno con su nombre, ej. Pedro Gamez en Scale Boost).
            from src.models import NombreTitular

            vistos = {x["nombre"] or "" for x in lista}
            t = NombreTitular.get(cliente_id=canal.cliente_id)
            nombres = [t.nombre] if t and t.nombre else []
            filas = db.select(
                f'SELECT autor_nombre FROM "{DB_SCHEMA}"."mensajes_canal" WHERE canal = $c AND autor_tipo = \'cliente\' '
                "AND miembro_id IS NULL AND autor_nombre IS NOT NULL AND NOT borrado GROUP BY autor_nombre ORDER BY max(creado_en) DESC LIMIT 12",
                {"c": canal.id},
            )
            nombres += list(filas)
            # Gente de ATV sin cuenta que el historial dejó con su nombre (ej. Walter Mauricio): no son del cliente.
            del_equipo = {_compacto(n) for n in db.select(
                f'SELECT DISTINCT autor_nombre FROM "{DB_SCHEMA}"."mensajes_canal" WHERE autor_tipo = \'admin\' AND autor_nombre IS NOT NULL'
            )} | {_compacto(m["nombre"]) for m in equipo_para_mencionar()}
            for i, n in enumerate(nombres):
                n = (n or "").strip()
                if not n or _compacto(n) in del_equipo or any(_mismo_nombre(n, v) for v in vistos):
                    continue
                # Solo el primer nombre de alguien que ya está (en Discord Ana Scheffer firmaba "Ana"): es la misma persona.
                if " " not in n and any(v.split() and _compacto(n) == _compacto(v.split()[0]) for v in vistos):
                    continue
                vistos.add(n)
                lista.append({"clave": f"p{canal.cliente_id}-{i}", "nombre": n, "detalle": "Cliente", "foto_url": None})
            return lista

    def subir_adjunto(self, sesion: dict, canal_id: int, nombre: str, partes) -> dict:
        """partes: iterable de bloques de bytes del archivo (se corta si pasa el tope)."""
        nombre = almacen.nombre_seguro(nombre)
        tipo = almacen.tipo_permitido(nombre)
        if tipo is None:
            raise HTTPException(
                status_code=415,
                detail="Ese tipo de archivo no se puede adjuntar. Probá con imagen, PDF, Office, audio, video o ZIP.",
            )
        if str(tipo).startswith("audio/") and not es_equipo(sesion):
            # Los clientes no mandan audios (Franco, 31-10-2026): las consultas van por escrito.
            raise HTTPException(status_code=403, detail="Los audios no están habilitados. Escribí tu consulta en el chat.")
        yo = _yo(sesion)
        _frenar_rafaga(("adjunto",) + yo)
        with db_session:
            canal = _canal_visible(sesion, canal_id)
            if not self._puede_escribir(sesion, canal):
                raise HTTPException(status_code=403, detail="En este canal escribe solo el equipo.")
        relativo, ruta = almacen.nuevo_archivo(canal_id, nombre)
        total = 0
        try:
            with open(ruta, "wb") as destino:
                for bloque in partes:
                    total += len(bloque)
                    if total > almacen.MAX_BYTES:
                        raise HTTPException(status_code=413, detail="El archivo pesa más de 500 MB.")
                    destino.write(bloque)
        except Exception:
            ruta.unlink(missing_ok=True)
            raise
        if total == 0:
            ruta.unlink(missing_ok=True)
            raise HTTPException(status_code=422, detail="El archivo está vacío.")
        with db_session:
            a = Adjunto(
                canal_id=canal_id,
                subido_por_tipo=yo[0],
                subido_por_id=yo[1],
                nombre=nombre,
                archivo=relativo,
                tipo_mime=tipo,
                tamano=total,
            )
            db.flush()
            return _adjunto_dict(a)

    def archivo_adjunto(self, adjunto_id: int, firma: str) -> tuple:
        """Para la descarga: valida el link firmado y devuelve (ruta, nombre, tipo)."""
        if not almacen.firma_valida(adjunto_id, firma):
            raise HTTPException(status_code=403, detail="El link del archivo venció. Volvé a abrir el chat.")
        with db_session:
            a = Adjunto.get(id=adjunto_id)
            if a is None:
                raise HTTPException(status_code=404, detail="Archivo no encontrado.")
            if a.mensaje_id is not None:
                m = MensajeCanal.get(id=a.mensaje_id)
                if m is None or m.borrado:
                    raise HTTPException(status_code=404, detail="Archivo no encontrado.")
            ruta = almacen.ruta_de(a.archivo)
            if ruta is None:
                raise HTTPException(status_code=404, detail="Archivo no encontrado.")
            return ruta, a.nombre, a.tipo_mime
