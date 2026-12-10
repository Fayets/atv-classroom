"""Cierre de mes: el formulario que antes era un Typeform, adentro del classroom.

Un admin lo manda (carpeta "Cierres de mes" del escritorio) y desde ahí cuentan 3 días. Durante el plazo el
cliente ve un aviso; vencido, un cartel que vuelve cada pocas acciones hasta que lo complete. Como ya sabemos
quién es, no se le pide nombre, canal ni fecha; oferta y avatar solo si cambiaron (se le muestra lo del mes
anterior), y las tasas del embudo se calculan solas."""

import json
import re
from datetime import datetime, timedelta

from fastapi import HTTPException
from pony.orm import db_session

from src.db import DB_SCHEMA, db
from src.models import CierreEnvio, CierreRespuesta, ClienteExterno
from src.services.auth_service import _tiene_acceso, es_equipo, nombre_titular

PLAZO_DIAS = 3
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
CUELLOS = ["Mentalidad", "Equipo", "Marketing y Contenido", "Ventas", "Sistemas y operaciones"]
NUMEROS = ["reels", "historias", "youtube", "cta_historias", "cta_reels", "conversaciones", "agendas", "llamadas", "ventas", "cash", "facturacion"]
TEXTOS_MAX = 4000


def nombre_mes(periodo: str) -> str:
    anio, mes = periodo.split("-")
    return f"{MESES[int(mes) - 1]} {anio}"


def periodo_sugerido(hoy: datetime | None = None) -> str:
    """Desde el 20 se propone el mes en curso; antes, el que terminó."""
    hoy = hoy or datetime.utcnow()
    if hoy.day >= 20:
        return f"{hoy.year}-{hoy.month:02d}"
    previo = hoy.replace(day=1) - timedelta(days=1)
    return f"{previo.year}-{previo.month:02d}"


def _valido(periodo: str) -> str:
    try:
        anio, mes = (int(x) for x in periodo.split("-"))
        assert 2024 <= anio <= 2100 and 1 <= mes <= 12
    except (ValueError, AssertionError):
        raise HTTPException(status_code=422, detail="Mes inválido.") from None
    return f"{anio}-{mes:02d}"


def _iso(d: datetime | None) -> str | None:
    return d.isoformat(timespec="seconds") + "Z" if d else None


def tasas(r: dict) -> dict:
    """Agendamiento, asistencia y cierre, en %, a partir de los números (lo que antes se pedía escrito)."""
    def pct(a, b):
        a, b = r.get(a), r.get(b)
        return round(100 * a / b, 1) if isinstance(a, (int, float)) and isinstance(b, (int, float)) and b > 0 else None

    return {"agendamiento": pct("agendas", "conversaciones"), "asistencia": pct("llamadas", "agendas"), "cierre": pct("ventas", "llamadas")}


def _chats_fuera() -> set[int]:
    """Clientes con el chat en Inactivos o Vencidos: no les toca el cierre aunque la ficha siga vigente."""
    return set(db.select(f'SELECT cliente_id FROM "{DB_SCHEMA}"."canales" WHERE tipo = \'cliente\' AND cliente_id IS NOT NULL AND (inactivo OR vencido)'))


def _recibe(c: ClienteExterno, fuera: set[int] = frozenset()) -> bool:
    """Le toca el cierre: tiene acceso y ya hizo el onboarding (una seña todavía no tiene canal y no cuenta). El plan 2K
    no (solo consume el contenido de Skool), ni el DFY (se lo hacemos nosotros), ni quien está en Inactivos o Vencidos."""
    return (_tiene_acceso(c) and bool((c.canal_discord or "").strip()) and (c.plan_actual or "").lower() not in ("2k", "dfy")
            and c.id not in fuera and not (c.email or "").endswith("@atvos-prueba.com"))


def _nombre(c: ClienteExterno) -> str:
    return nombre_titular(c.id) or c.nombre or c.email or f"Cliente {c.id}"


def _creador(texto) -> str:
    return " ".join(str(texto or "").split())[:80]


def cierres_de_cliente(cliente_id: int) -> list[dict]:
    """Los cierres de mes que se le mandaron a un cliente, del más nuevo al más viejo: si lo completó, con sus
    respuestas (una por creador), en el mismo formato que la carpeta "Cierres de mes". Para su ficha."""
    with db_session:
        envios = [e for e in list(CierreEnvio.select()) if cliente_id in json.loads(e.destinatarios_json or "[]")]
        if not envios:
            return []
        resp: dict[str, list] = {}
        for r in CierreRespuesta.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cliente_id'):
            resp.setdefault(r.periodo, []).append(r)
        c = ClienteExterno.get(id=cliente_id)
        nombre = _nombre(c) if c else f"Cliente {cliente_id}"
        salida = []
        for e in sorted(envios, key=lambda e: e.periodo, reverse=True):
            items = []
            for x in sorted(resp.get(e.periodo, []), key=lambda x: x.completado_en):
                r = json.loads(x.respuestas_json)
                items.append({"id": x.id, "cliente_id": cliente_id, "nombre": nombre, "creador": x.creador or None, "plan": c.plan_actual if c else None,
                              "completado_en": _iso(x.completado_en), "respuestas": r, "tasas": tasas(r)})
            salida.append({"periodo": e.periodo, "mes": nombre_mes(e.periodo), "vence_en": _iso(e.vence_en), "vencido": datetime.utcnow() > e.vence_en,
                           "importado": e.importado, "completado_en": items[0]["completado_en"] if items else None, "items": items})
        return salida


_REMITE = re.compile(r"\b(el mismo|la misma|los mismos|las mismas|mismo de|igual que|igual al|sigue igual|no cambi)", re.I)


def _anterior(cliente_id: int, creador: str = "") -> dict | None:
    """La oferta y el avatar que contó antes para ese creador (para no volver a pedírselos si no cambiaron). De cada
    uno, el último que describe algo: si el último dice "los mismos", va el anterior completo."""
    clave = creador.lower()
    textos: dict[str, list[str]] = {"oferta": [], "avatar": []}
    for creador_previo, texto in db.select(
        f'SELECT creador, respuestas_json FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cliente_id ORDER BY completado_en DESC LIMIT 30'
    ):
        if (creador_previo or "").lower() != clave:
            continue
        r = json.loads(texto or "{}")
        for campo in textos:
            if (r.get(campo) or "").strip():
                textos[campo].append(r[campo].strip())
    if not textos["oferta"] and not textos["avatar"]:
        return None
    elegir = lambda lista: next((t for t in lista if len(t) >= 60 and not _REMITE.search(t)), lista[0] if lista else "")  # noqa: E731
    return {"oferta": elegir(textos["oferta"]), "avatar": elegir(textos["avatar"])}


def _conformidad(r: dict) -> str | None:
    """La conformidad en los 4 tramos del Typeform, para poder comparar con los meses en que se pedía así."""
    s = r.get("satisfaccion")
    if isinstance(s, (int, float)) and not isinstance(s, bool):
        return "diez" if s >= 10 else "muy" if s >= 7 else "conforme" if s >= 4 else "no"
    rango = (r.get("satisfaccion_rango") or "").lower()
    return "diez" if "pedir" in rango else "muy" if "muy" in rango else "no" if "no estoy" in rango else "conforme" if "estoy" in rango else None


class CierreServices:
    # ---------- cliente ----------
    @db_session
    def pendiente(self, sesion: dict) -> dict:
        if es_equipo(sesion):
            return {"pendiente": None}
        cid = sesion["usuario_id"]
        envios = sorted((e for e in list(CierreEnvio.select()) if not e.importado and cid in json.loads(e.destinatarios_json)), key=lambda e: e.enviado_en, reverse=True)
        hechos = set(db.select(f'SELECT periodo FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cid'))  # una columna: Pony da los valores
        e = next((x for x in envios if x.periodo not in hechos), None)
        if e is None:
            return {"pendiente": None}
        return {"pendiente": self._para_completar(cid, e)}

    def _para_completar(self, cid: int, e: CierreEnvio, creador: str = "") -> dict:
        creadores = sorted({c for c in db.select(f'SELECT DISTINCT creador FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cid') if c})
        hechos = [c for c in db.select(f'SELECT creador FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cid AND periodo = $p', {"cid": cid, "p": e.periodo})]
        return {
            "periodo": e.periodo, "mes": nombre_mes(e.periodo), "vence_en": _iso(e.vence_en), "vencido": datetime.utcnow() > e.vence_en,
            "anterior": _anterior(cid, creador), "anteriores": {c: _anterior(cid, c) for c in creadores},
            "creadores": creadores, "hechos": hechos, "cuellos": CUELLOS,
        }

    @db_session
    def otro_creador(self, sesion: dict, periodo: str) -> dict:
        """Para completar el mismo mes con otro creador (después del primero ya no queda pendiente)."""
        periodo, cid = _valido(periodo), sesion["usuario_id"]
        e = CierreEnvio.get(periodo=periodo)
        if es_equipo(sesion) or e is None or e.importado or cid not in json.loads(e.destinatarios_json):
            raise HTTPException(status_code=404, detail="No hay un cierre de ese mes para vos.")
        return self._para_completar(cid, e)

    @db_session
    def responder(self, sesion: dict, periodo: str, datos: dict) -> dict:
        if es_equipo(sesion):
            raise HTTPException(status_code=403, detail="El cierre de mes lo completa el cliente.")
        periodo, cid = _valido(periodo), sesion["usuario_id"]
        envio = CierreEnvio.get(periodo=periodo)
        if envio is None or envio.importado or cid not in json.loads(envio.destinatarios_json):
            raise HTTPException(status_code=404, detail="No hay un cierre de ese mes para vos.")
        creador = _creador(datos.get("creador"))
        hechos = [c.lower() for c in db.select(f'SELECT creador FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE cliente_id = $cid AND periodo = $periodo')]
        if creador.lower() in hechos:
            raise HTTPException(status_code=409, detail=f"Ya completaste el cierre de {creador}." if creador else "Ya completaste este cierre.")
        if hechos and not creador:
            raise HTTPException(status_code=422, detail="Escribí de qué creador es este cierre.")
        anterior = _anterior(cid, creador)
        limpio: dict = {}
        cambios = [c for c in (datos.get("cambios") or []) if c in ("oferta", "avatar")]
        for campo in ("oferta", "avatar"):
            # Sin cierre anterior se pide sí o sí; después, solo si marcó que cambió (si no, sigue la de antes).
            if campo in cambios or not anterior:
                texto = str(datos.get(campo) or "").strip()[:TEXTOS_MAX]
                if not texto:
                    raise HTTPException(status_code=422, detail=f"Contanos tu {campo}.")
                limpio[campo] = texto
            else:
                limpio[campo] = anterior.get(campo, "")
        limpio["cambios"] = cambios
        for campo in NUMEROS:
            v = datos.get(campo)
            try:
                n = float(v)
                assert n >= 0
            except (TypeError, ValueError, AssertionError):
                raise HTTPException(status_code=422, detail="Completá todos los números (0 si no hubo).") from None
            limpio[campo] = int(n) if n == int(n) else n
        if datos.get("cuello") not in CUELLOS:
            raise HTTPException(status_code=422, detail="Elegí tu principal cuello de botella.")
        limpio["cuello"] = datos["cuello"]
        try:
            nota = int(datos.get("satisfaccion"))
            assert 1 <= nota <= 10
        except (TypeError, ValueError, AssertionError):
            raise HTTPException(status_code=422, detail="Calificá el servicio del 1 al 10.") from None
        limpio["satisfaccion"] = nota
        for campo, falta in (("cuello_por_que", "Contanos el porqué."), ("satisfaccion_por_que", "Contanos el porqué."), ("propuesta", "Contanos qué podríamos agregar o implementar de nuevo en ATV.")):
            texto = str(datos.get(campo) or "").strip()[:TEXTOS_MAX]
            if not texto:
                raise HTTPException(status_code=422, detail=falta)
            limpio[campo] = texto
        CierreRespuesta(periodo=periodo, cliente_id=cid, miembro_id=sesion.get("miembro_id"), creador=creador, respuestas_json=json.dumps(limpio, ensure_ascii=False))
        return {"ok": True, "tasas": tasas(limpio)}

    # ---------- admin ----------
    @db_session
    def meses(self) -> dict:
        respondieron: dict[str, int] = {}
        for p, n in db.select(f'SELECT periodo, count(DISTINCT cliente_id) FROM "{DB_SCHEMA}"."cierres_respuestas" GROUP BY periodo'):
            respondieron[p] = int(n)
        salida = []
        for e in sorted(CierreEnvio.select(), key=lambda x: x.periodo, reverse=True):
            total = len(json.loads(e.destinatarios_json))
            salida.append({"periodo": e.periodo, "mes": nombre_mes(e.periodo), "enviado_en": _iso(e.enviado_en), "vence_en": _iso(e.vence_en),
                           "total": total, "completaron": respondieron.get(e.periodo, 0), "importado": e.importado})
        fuera = _chats_fuera()
        activos = sum(1 for c in list(ClienteExterno.select()) if _recibe(c, fuera))
        sugerido = periodo_sugerido()
        return {"meses": salida, "sugerido": sugerido, "sugerido_mes": nombre_mes(sugerido), "activos": activos}

    @db_session
    def metricas(self) -> dict:
        """Los números de cada mes, para compararlos: cuántos respondieron, qué tan conformes están, dónde se traban y
        la suma de lo que cargaron. De los meses del Typeform solo cuentan los números que vinieron limpios (eran texto
        libre), por eso cada suma dice sobre cuántos."""
        por_mes: dict[str, list[tuple[int, dict]]] = {}
        for r in CierreRespuesta.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."cierres_respuestas"'):
            por_mes.setdefault(r.periodo, []).append((r.cliente_id, json.loads(r.respuestas_json)))
        ahora = datetime.utcnow()
        salida = []
        for e in sorted(CierreEnvio.select(), key=lambda x: x.periodo):
            filas = por_mes.get(e.periodo, [])
            conformidad = {"diez": 0, "muy": 0, "conforme": 0, "no": 0}
            cuellos = {c: 0 for c in CUELLOS}
            numeros = {}
            for _, r in filas:
                b = _conformidad(r)
                if b:
                    conformidad[b] += 1
                if r.get("cuello") in cuellos:
                    cuellos[r["cuello"]] += 1
            for campo in NUMEROS:
                v = [float(r[campo]) for _, r in filas if isinstance(r.get(campo), (int, float)) and not isinstance(r.get(campo), bool)]
                numeros[campo] = {"suma": round(sum(v), 2), "cargaron": len(v)} if v else None
            salida.append({"periodo": e.periodo, "mes": nombre_mes(e.periodo), "importado": e.importado,
                           "en_curso": not e.importado and ahora <= e.vence_en, "total": len(json.loads(e.destinatarios_json)),
                           "respondieron": len({c for c, _ in filas}), "respuestas": len(filas),
                           "conformidad": conformidad, "cuellos": cuellos, "numeros": numeros})
        return {"meses": salida, "cuellos": CUELLOS}

    @db_session
    def mes(self, periodo: str) -> dict:
        periodo = _valido(periodo)
        e = CierreEnvio.get(periodo=periodo)
        if e is None:
            raise HTTPException(status_code=404, detail="Ese mes no se envió.")
        ids = json.loads(e.destinatarios_json)
        resp: dict[int, list] = {}
        for r in CierreRespuesta.select_by_sql(f'SELECT * FROM "{DB_SCHEMA}"."cierres_respuestas" WHERE periodo = $periodo ORDER BY completado_en'):
            resp.setdefault(r.cliente_id, []).append(r)
        buscados = set(ids)
        clientes = {c.id: c for c in list(ClienteExterno.select()) if c.id in buscados}
        completaron, faltan = [], []
        for cid in ids:
            c = clientes.get(cid)
            if c is None and cid not in resp:
                continue  # ficha borrada en atv-clients (ej. un duplicado): no hay a quién pedírselo
            nombre = _nombre(c) if c else f"Cliente {cid}"
            if cid in resp:
                for x in resp[cid]:
                    r = json.loads(x.respuestas_json)
                    # Los traídos del Typeform se muestran con el nombre que escribieron ahí.
                    tf = r.get("typeform") if isinstance(r.get("typeform"), list) else None
                    visible = tf[0][1] if tf and tf[0][0].lower().startswith("nombre") and tf[0][1] else nombre
                    completaron.append({"id": x.id, "cliente_id": cid, "nombre": visible, "ficha": nombre, "creador": x.creador or None, "plan": c.plan_actual if c else None,
                                        "completado_en": _iso(x.completado_en), "respuestas": r, "tasas": tasas(r)})
            else:
                faltan.append({"cliente_id": cid, "nombre": nombre, "plan": c.plan_actual if c else None})
        orden = lambda x: x["nombre"].lower()  # noqa: E731
        return {"periodo": periodo, "mes": nombre_mes(periodo), "enviado_en": _iso(e.enviado_en), "vence_en": _iso(e.vence_en),
                "vencido": datetime.utcnow() > e.vence_en, "importado": e.importado, "completaron": sorted(completaron, key=orden), "faltan": sorted(faltan, key=orden)}

    @db_session
    def enviar(self, sesion: dict, periodo: str) -> dict:
        """Lo manda a todos los clientes con acceso que ya hicieron el onboarding (las señas no). Si el mes ya se envió,
        suma a los clientes nuevos."""
        periodo = _valido(periodo)
        fuera = _chats_fuera()
        activos = [c.id for c in list(ClienteExterno.select()) if _recibe(c, fuera)]
        e = CierreEnvio.get(periodo=periodo)
        ahora = datetime.utcnow()
        if e is not None and e.importado:
            raise HTTPException(status_code=409, detail="Ese mes se trajo del Typeform: no se vuelve a enviar.")
        if e is None:
            CierreEnvio(periodo=periodo, admin_id=sesion["usuario_id"], enviado_en=ahora, vence_en=ahora + timedelta(days=PLAZO_DIAS), destinatarios_json=json.dumps(sorted(activos)))
            return {"periodo": periodo, "mes": nombre_mes(periodo), "enviados": len(activos), "nuevos": len(activos)}
        previos = set(json.loads(e.destinatarios_json))
        nuevos = [i for i in activos if i not in previos]
        e.destinatarios_json = json.dumps(sorted(previos | set(nuevos)))
        return {"periodo": periodo, "mes": nombre_mes(periodo), "enviados": len(previos) + len(nuevos), "nuevos": len(nuevos)}
