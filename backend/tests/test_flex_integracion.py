"""Monday Flex de punta a punta: la IA (falsa) lee #wins, el equipo corrige, el rango aparece en el chat, la vista
de cada cliente, la tabla del equipo, los permisos de la API y el aviso en vivo.

SOLO corre contra un Postgres local (DB_HOST localhost/127.0.0.1): nunca contra Neon. Los clientes son ids
ficticios (999999301…) y todo lo creado se borra al final."""

import re
import secrets
import time
from datetime import datetime, timedelta

import pytest
from decouple import config
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pony.orm import db_session

if config("DB_HOST", default="") not in ("localhost", "127.0.0.1"):
    pytest.skip("Las pruebas del Monday Flex con base corren solo contra un Postgres local.", allow_module_level=True)

from src.db import db, init_db  # noqa: E402
from src.services import flex_service as fx  # noqa: E402
from src.services import mensajeria_service as ms  # noqa: E402
from src.services.mensajeria_service import MensajeriaServices  # noqa: E402

_P = f"test-flex-{secrets.token_hex(3)}"
svc = MensajeriaServices()
A, B, C = 999999301, 999999302, 999999303  # A y B boost (ven #wins); C es 2K (no ve la comunidad)
D = 999999304  # boost, solo para las wins múltiples (no toca los conteos de A y B)
IDS = (A, B, C, D)


def _cli(cid, rol="boost", **extra):
    return {"usuario_id": cid, "nombre": f"Cliente {cid}", "email": f"{cid}@flex-prueba.com", "rol": rol, "tipo": "cliente", **extra}


@pytest.fixture(scope="module", autouse=True)
def _base():
    import psycopg2

    from src.db import _psycopg2_connect_kwargs

    conn = psycopg2.connect(**_psycopg2_connect_kwargs())
    with conn, conn.cursor() as cur:
        cur.execute('CREATE SCHEMA IF NOT EXISTS "clients"')
    conn.close()
    if db.provider is None:
        init_db()
    from src.models import ClienteExterno, MiembroCliente

    with db_session:
        for cid, plan in ((A, "boost"), (B, "boost"), (C, "2k"), (D, "boost")):
            if ClienteExterno.get(id=cid) is None:
                ClienteExterno(id=cid, nombre=f"Cliente {cid}", email=f"{cid}@flex-prueba.com", plan_actual=plan, estado_cliente="activo")
        MiembroCliente(cliente_id=A, email=f"{_P}-setter@flex-prueba.com", nombre="Setter de A", rol="setter")
    fx._cache["canales"] = None
    fx.invalidar()
    yield
    from src.models import Admin, Adjunto, Canal, FlexWin, LecturaCanal, Mencion, MensajeCanal, Reaccion, SesionGuardada

    with db_session:
        canales = [c for c in list(Canal.select()) if c.nombre.startswith(_P) or "wins" in c.nombre and c.creado_por in
                   {a.id for a in Admin.select() if a.email.startswith(_P)} or (c.cliente_id or 0) in IDS]
        ids = {c.id for c in canales}
        aids = {a.id for a in list(Admin.select()) if a.email.startswith(_P)}
        mids = {m.id for m in list(MensajeCanal.select()) if m.canal.id in ids}
        for f in list(FlexWin.select()):
            if f.mensaje_id in mids or f.cliente_id in IDS:
                f.delete()
        for r in list(Reaccion.select()):
            if getattr(r, "mensaje_id", None) in mids:
                r.delete()
        for x in list(Mencion.select()):
            if x.canal_id in ids:
                x.delete()
        for x in list(Adjunto.select()):
            if x.canal_id in ids:
                x.delete()
        for m in list(MensajeCanal.select()):
            if m.id in mids:
                m.delete()
        for l in list(LecturaCanal.select()):
            if l.canal_id in ids:
                l.delete()
        for c in canales:
            c.delete()
        for s in list(SesionGuardada.select()):
            if (s.tipo == "admin" and s.usuario_id in aids) or (s.tipo == "cliente" and s.usuario_id in IDS):
                s.delete()
        for a in list(Admin.select()):
            if a.id in aids:
                a.delete()
        for m in list(MiembroCliente.select()):
            if m.cliente_id in IDS:
                m.delete()
        for c in list(ClienteExterno.select()):
            if c.id in IDS:
                c.delete()
    fx._cache["canales"] = None
    fx.invalidar()


@pytest.fixture(autouse=True)
def _ia_falsa(monkeypatch):
    """La IA de mentira: cuenta todo salvo felicitaciones y preguntas. Guarda los prompts que recibió."""
    monkeypatch.setattr(ms, "_TOPE_POR_MINUTO", 1000)
    monkeypatch.setattr(ms, "_TOPE_EQUIPO_POR_MINUTO", 1000, raising=False)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "clave-de-prueba")
    monkeypatch.setenv("MENSAJES_CLIENTES", "1")  # como en producción: los clientes ya usan la mensajería
    prompts = []

    def responder(usuario):
        prompts.append(usuario)
        salida = []
        for mid, texto in re.findall(r"\[id (\d+)\][^\n]*\n([^\n]*)", usuario):
            t = texto.lower()
            cuenta = not ("felicit" in t or "?" in t)
            n = (len(re.findall(r"win \d", t)) or 1) if cuenta else 0  # "Win 1… Win 2…" = varias wins
            salida.append(f'{{"id": {mid}, "cuenta": {str(cuenta).lower()}, "wins": {n}, "resumen": "{texto[:25] if cuenta else ""}", "motivo": "{"logro" if cuenta else "felicitación"}"}}')
        return '{"mensajes": [' + ",".join(salida) + "]}"

    monkeypatch.setattr(fx, "_preguntar", responder)
    return prompts


@pytest.fixture(scope="module")
def equipo():
    from src.models import Admin

    with db_session:
        admin = Admin(email=f"{_P}-admin@atvos-prueba.com", nombre="Admin Flex", rol="admin", area="ventas")
        coach = Admin(email=f"{_P}-coach@atvos-prueba.com", nombre="Coach Flex", rol="coach", area="ventas")
        db.flush()
        hacer = lambda a: {"usuario_id": a.id, "nombre": a.nombre, "email": a.email, "rol": a.rol, "tipo": "admin"}
        return {"admin": hacer(admin), "coach": hacer(coach)}


@pytest.fixture(scope="module")
def canales(equipo):
    wins = svc.crear_canal_grupo(equipo["admin"], "🏆┊wins", None, ["equipo", "boost"])
    personales = svc.crear_canal_grupo(equipo["admin"], "🏅┊wins-personales", None, ["equipo", "boost"])
    general = svc.crear_canal_grupo(equipo["admin"], f"{_P}-general", None, ["equipo", "boost"])
    fx._cache["canales"] = None
    return {"wins": wins["id"], "personales": personales["id"], "general": general["id"]}


def _enviar(sesion, canal, texto, respuesta_a=None):
    m, _ = svc.enviar(sesion, canal, texto, respuesta_a)
    return m["id"]


def _win(mid):
    from src.models import FlexWin

    with db_session:
        f = FlexWin.get(mensaje_id=mid)
        return None if f is None else {"cuenta": f.cuenta, "origen": f.origen, "resumen": f.resumen, "motivo": f.motivo}


def _wins(cid):
    with db_session:
        fx.invalidar()
        return fx.wins_por_cliente().get(cid, 0)


# --- Detección ---------------------------------------------------------------------------------------------------

def test_solo_el_canal_wins_cuenta(canales):
    with db_session:
        ids = fx.canales_wins()
    assert canales["wins"] in ids
    assert canales["personales"] not in ids and canales["general"] not in ids
    assert fx.es_de_wins(canales["wins"]) and not fx.es_de_wins(canales["personales"])


def test_la_ia_cuenta_lo_que_es_win_y_descarta_lo_que_no(canales, equipo, _ia_falsa):
    venta = _enviar(_cli(A), canales["wins"], "Cerré 3 ventas por cuotas esta semana")
    felicita = _enviar(_cli(B), canales["wins"], "Felicitaciones crack!!", venta)
    otro_canal = _enviar(_cli(A), canales["personales"], "Otra venta más")
    del_equipo = _enviar(equipo["coach"], canales["wins"], "Vamos que se puede, compartan sus wins")
    cambios = fx.revisar()
    revisados = {c["mensaje_id"] for c in cambios}
    assert revisados == {venta, felicita}, "solo mensajes de clientes en #wins"
    assert otro_canal not in revisados and del_equipo not in revisados
    assert _win(venta)["cuenta"] is True and _win(venta)["origen"] == "ia" and _win(venta)["resumen"]
    assert _win(felicita)["cuenta"] is False and _win(felicita)["resumen"] is None and _win(felicita)["motivo"]
    assert _wins(A) == 1 and _wins(B) == 0
    with db_session:
        assert fx.insignia_de(A)["rango"] == "rookie"
        assert fx.insignia_de(B) is None
    # La respuesta a otro llega al prompt con el texto citado.
    assert any('responde a' in p and "Cerré 3 ventas" in p for p in _ia_falsa)
    # Una segunda vuelta no vuelve a pagar la IA por lo ya leído.
    antes = len(_ia_falsa)
    assert fx.revisar() == [] and len(_ia_falsa) == antes


def test_lo_de_antes_del_1_de_diciembre_no_cuenta(canales, equipo):
    from src.models import MensajeCanal

    viejo = _enviar(_cli(B), canales["wins"], "Mi primera venta de noviembre")
    with db_session:
        MensajeCanal[viejo].creado_en = datetime(2026, 11, 28, 15, 0)
    assert viejo not in {c["mensaje_id"] for c in fx.revisar()}
    assert _win(viejo) is None
    with pytest.raises(HTTPException) as e:
        fx.corregir(viejo, True, equipo["admin"]["usuario_id"])
    assert e.value.status_code == 422


def test_lo_que_publica_el_equipo_del_cliente_suma_al_cliente(canales):
    from src.models import MiembroCliente

    with db_session:
        setter = MiembroCliente.get(email=f"{_P}-setter@flex-prueba.com")
    sesion = _cli(A, miembro_id=setter.id, nombre="Setter de A")
    mid = _enviar(sesion, canales["wins"], "Agendé 9 llamadas para A esta semana")
    cambios = fx.revisar()
    assert any(c["mensaje_id"] == mid and c["cliente_id"] == A for c in cambios)
    assert _wins(A) == 2


def test_la_ia_recibe_las_wins_anteriores_para_no_contar_repetidas(canales, _ia_falsa):
    _enviar(_cli(A), canales["wins"], "Cerré 3 ventas por cuotas esta semana (de nuevo)")
    fx.revisar()
    ultimo = _ia_falsa[-1]
    assert "Wins que ya le contamos a" in ultimo and "Cerré 3 ventas" in ultimo.split("Mensajes a revisar")[0]


def test_editar_una_win_la_vuelve_a_leer(canales):
    mid = _enviar(_cli(B), canales["wins"], "Hoy no hice nada?")
    fx.revisar()
    assert _win(mid)["cuenta"] is False
    time.sleep(0.05)  # en Windows el reloj puede dar la misma hora a la lectura y a la edición si van seguidas
    svc.editar(_cli(B), mid, "Hoy cerré mi primer cliente con el setter")
    with db_session:
        assert any(m.id == mid for m in fx._pendientes(100))
    fx.revisar()
    assert _win(mid)["cuenta"] is True
    with db_session:
        assert not any(m.id == mid for m in fx._pendientes(100))


def test_varias_wins_en_un_mensaje_suman_por_separado(canales, equipo):
    antes = _wins(D)
    mid = _enviar(_cli(D), canales["wins"], "Les tiro wins. Win 1: cerré 2 clientes. Win 2: subí el precio. Win 3: contraté setter")
    cambios = fx.revisar()
    assert any(c["mensaje_id"] == mid and c["win"]["cantidad"] == 3 for c in cambios)
    assert _wins(D) == antes + 3
    with db_session:
        assert fx.wins_de_mensajes([mid])[mid]["cantidad"] == 3
    d = fx.detalle(equipo["admin"], D)
    assert d["insignia"]["wins"] == antes + 3
    assert next(w for w in d["wins"] if w["mensaje_id"] == mid)["cantidad"] == 3
    # El equipo la saca: resta las 3; la vuelve a contar: suman las 3 otra vez.
    fx.corregir(mid, False, equipo["admin"]["usuario_id"])
    assert _wins(D) == antes
    fx.corregir(mid, True, equipo["admin"]["usuario_id"])
    assert _wins(D) == antes + 3


def test_lo_contado_antes_se_relee_una_vez_para_saber_cuantas_trae(canales, equipo, _ia_falsa):
    from src.models import FlexWin

    mid = _enviar(_cli(D), canales["wins"], "Dos wins juntas: win 1 vendí un upsell, win 2 sumé closer")
    no_cuenta = _enviar(_cli(D), canales["wins"], "Felicitaciones a todos")
    a_mano = _enviar(_cli(D), canales["wins"], "Win 1 armé el VSL, win 2 lancé ads")
    fx.revisar()
    fx.corregir(a_mano, True, equipo["admin"]["usuario_id"])
    # Como quedaron las filas de antes del cambio: contadas sin cantidad.
    with db_session:
        for i in (mid, a_mano):
            FlexWin[i].cantidad = None
        FlexWin[no_cuenta].cantidad = None
    antes = _wins(D)
    with db_session:
        pend = {m.id for m in fx._pendientes(100)}
    assert mid in pend, "la contada por la IA se relee"
    assert no_cuenta not in pend, "la que no contó no hace falta releerla"
    assert a_mano not in pend, "lo que decidió el equipo no lo toca la IA"
    fx.revisar()
    prompt = _ia_falsa[-1]
    assert "Dos wins juntas" in prompt.split("Mensajes a revisar")[1]
    assert "Dos wins juntas" not in prompt.split("Mensajes a revisar")[0], "no se ve a sí misma como repetida"
    assert _wins(D) == antes + 1  # pasó de valer 1 a valer 2
    with db_session:
        assert FlexWin[mid].cantidad == 2 and FlexWin[mid].cuenta is True
        assert not any(m.id == mid for m in fx._pendientes(100)), "se relee una sola vez"


def test_si_al_releer_la_ia_dice_que_no_cuenta_igual_sigue_contando(canales, monkeypatch):
    from src.models import FlexWin

    mid = _enviar(_cli(D), canales["wins"], "Cerré mi primer high ticket")
    fx.revisar()
    with db_session:
        FlexWin[mid].cantidad = None
    antes = _wins(D)
    monkeypatch.setattr(fx, "_preguntar", lambda u: '{"mensajes": [%s]}' % ",".join(
        f'{{"id": {i}, "cuenta": false, "wins": 0, "resumen": "", "motivo": "x"}}' for i in re.findall(r"\[id (\d+)\]", u)))
    fx.revisar()
    with db_session:
        assert FlexWin[mid].cuenta is True and FlexWin[mid].cantidad == 1
    assert _wins(D) == antes


def test_las_multiples_de_una_regla_anterior_se_releen_una_vez(canales, monkeypatch):
    from src.models import FlexWin

    mid = _enviar(_cli(D), canales["wins"], "win 1 cerré cliente, win 2 estoy terminando el VSL, win 3 me siento mejor")
    uno = _enviar(_cli(D), canales["wins"], "Cerré otro cliente hoy")
    fx.revisar()
    with db_session:
        assert FlexWin[mid].cantidad == 3 and FlexWin[mid].regla == fx.REGLA
        # Como quedaron las contadas antes de la regla nueva.
        FlexWin[mid].regla = None
        FlexWin[uno].regla = None
        pend = {m.id for m in fx._pendientes(100)}
    assert mid in pend and uno not in pend, "solo se releen las que valían varias"
    antes = _wins(D)
    monkeypatch.setattr(fx, "_preguntar", lambda u: '{"mensajes": [%s]}' % ",".join(
        f'{{"id": {i}, "cuenta": true, "wins": 1, "resumen": "cerró cliente", "motivo": "x"}}' for i in re.findall(r"\[id (\d+)\]", u)))
    fx.revisar()
    with db_session:
        assert FlexWin[mid].cantidad == 1 and FlexWin[mid].cuenta is True and FlexWin[mid].regla == fx.REGLA
        assert not any(m.id == mid for m in fx._pendientes(100)), "una sola vez"
    assert _wins(D) == antes - 2


# --- Corrección del equipo -------------------------------------------------------------------------------------------

def test_el_equipo_corrige_y_la_ia_no_lo_pisa(canales, equipo):
    mid = _enviar(_cli(B), canales["wins"], "Felicitaciones a todos, igual armé mi primer funnel")
    fx.revisar()
    assert _win(mid)["cuenta"] is False
    antes = _wins(B)
    cambio = fx.corregir(mid, True, equipo["coach"]["usuario_id"])
    assert cambio["win"]["cuenta"] is True and cambio["win"]["origen"] == "equipo" and cambio["cliente_id"] == B
    assert _wins(B) == antes + 1
    # Aunque lo edite, lo que decidió el equipo queda.
    svc.editar(_cli(B), mid, "Felicitaciones a todos!!")
    fx.revisar()
    assert _win(mid)["cuenta"] is True and _win(mid)["origen"] == "equipo"
    # Y lo puede sacar.
    fx.corregir(mid, False, equipo["coach"]["usuario_id"])
    assert _wins(B) == antes


def test_corregir_un_mensaje_sin_revisar_crea_la_fila(canales, equipo):
    mid = _enviar(_cli(A), canales["wins"], "Subí el cierre de 12% a 30%")
    cambio = fx.corregir(mid, True, equipo["admin"]["usuario_id"])
    assert cambio["win"]["origen"] == "equipo" and _win(mid)["resumen"]
    assert mid not in {c["mensaje_id"] for c in fx.revisar()}


def test_corregir_valida_canal_autor_y_borrado(canales, equipo):
    adm = equipo["admin"]["usuario_id"]
    del_equipo = _enviar(equipo["coach"], canales["wins"], "Buen lunes!")
    en_personales = _enviar(_cli(A), canales["personales"], "Otra venta")
    with pytest.raises(HTTPException) as e:
        fx.corregir(del_equipo, True, adm)
    assert e.value.status_code == 422
    with pytest.raises(HTTPException) as e:
        fx.corregir(en_personales, True, adm)
    assert e.value.status_code == 404
    with pytest.raises(HTTPException) as e:
        fx.corregir(987654321, True, adm)
    assert e.value.status_code == 404
    borrado = _enviar(_cli(A), canales["wins"], "Esto lo borro")
    svc.borrar(_cli(A), borrado)
    with pytest.raises(HTTPException) as e:
        fx.corregir(borrado, True, adm)
    assert e.value.status_code == 404


def test_una_win_borrada_deja_de_contar(canales):
    mid = _enviar(_cli(A), canales["wins"], "Facturé 2k ayer")
    fx.revisar()
    antes = _wins(A)
    svc.borrar(_cli(A), mid)
    assert _wins(A) == antes - 1
    with db_session:
        assert not any(m.id == mid for m in fx._pendientes(100))


def test_si_la_ia_contesta_a_medias_lo_que_falta_queda_pendiente(canales, monkeypatch):
    uno = _enviar(_cli(A), canales["wins"], "Contraté a mi primer editor")
    dos = _enviar(_cli(A), canales["wins"], "Lancé mi primer webinar")
    monkeypatch.setattr(fx, "_preguntar", lambda _u: f'{{"mensajes": [{{"id": {uno}, "cuenta": true, "resumen": "contrató editor"}}]}}')
    cambios = fx.revisar()
    assert [c["mensaje_id"] for c in cambios] == [uno]
    assert _win(dos) is None


def test_si_la_ia_falla_no_se_escribe_nada(canales, monkeypatch):
    mid = _enviar(_cli(B), canales["wins"], "Primeras 5 agendas con anuncios")

    def caida(_u):
        raise RuntimeError("timeout")

    monkeypatch.setattr(fx, "_preguntar", caida)
    assert fx.revisar() == []
    assert _win(mid) is None
    monkeypatch.setattr(fx, "_preguntar", lambda _u: "no puedo ayudar con eso")
    assert fx.revisar() == [] and _win(mid) is None


def test_sin_clave_de_anthropic_no_hace_nada(canales, monkeypatch):
    _enviar(_cli(B), canales["wins"], "Cerré una venta grande")
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setattr(fx, "config", lambda clave, default=None, **_k: "" if clave == "ANTHROPIC_API_KEY" else default)
    assert fx.revisar() == []


# --- En el chat, la vista y la tabla ------------------------------------------------------------------------------

def test_el_chat_lleva_la_win_y_el_rango_del_autor(canales):
    fx.revisar()
    datos = svc.mensajes(_cli(B), canales["wins"])
    de_a = [m for m in datos["mensajes"] if m["autor"]["tipo"] == "cliente" and m["autor"]["id"] == A]
    assert de_a and all(m["autor"]["flex"]["wins"] == _wins(A) for m in de_a)
    contada = next(m for m in de_a if m["texto"].startswith("Cerré 3 ventas por cuotas esta semana") and not m["borrado"])
    assert contada["win"]["cuenta"] is True
    del_equipo = [m for m in datos["mensajes"] if m["autor"]["tipo"] == "equipo"]
    assert del_equipo and all(m["autor"].get("flex") is None for m in del_equipo)
    # En otro canal el mensaje no trae "win", pero el autor sí trae su rango.
    otro = svc.mensajes(_cli(A), canales["personales"])["mensajes"]
    assert otro and all(m["win"] is None for m in otro)
    assert all(m["autor"]["flex"]["wins"] == _wins(A) for m in otro if m["autor"]["tipo"] == "cliente" and m["autor"]["id"] == A)


def test_la_vista_de_un_cliente(canales, equipo):
    vista = fx.detalle(_cli(B), A)
    assert vista["cliente"]["id"] == A and vista["insignia"]["wins"] == _wins(A) == len(vista["wins"])
    assert vista["descartadas"] is None, "un cliente no ve lo que no contó de otro"
    assert vista["canal_id"] == canales["wins"] and len(vista["rangos"]) == 5
    assert all(w["creado_en"].endswith("Z") for w in vista["wins"])
    del_equipo = fx.detalle(equipo["coach"], B)
    assert del_equipo["descartadas"] and all(d["motivo"] is not None or d["origen"] == "equipo" for d in del_equipo["descartadas"])
    # Un 2K no ve la comunidad: tampoco el Monday Flex.
    with pytest.raises(HTTPException) as e:
        fx.detalle(_cli(C, rol="2k"), A)
    assert e.value.status_code in (403, 404)
    with pytest.raises(HTTPException) as e:
        fx.detalle(equipo["coach"], 999999399)
    assert e.value.status_code == 404


def test_la_tabla_del_equipo(canales, equipo):
    t = fx.tabla(equipo["coach"])
    filas = {f["cliente_id"]: f for f in t["clientes"]}
    assert filas[A]["insignia"]["wins"] == _wins(A)
    orden = [f["insignia"]["wins"] for f in t["clientes"]]
    assert orden == sorted(orden, reverse=True)
    assert C not in filas
    assert t["ia"] is True and isinstance(t["pendientes"], int)


def test_el_ranking_que_ve_un_cliente(canales, equipo):
    t = fx.tabla(_cli(A))
    assert [f["cliente_id"] for f in t["clientes"]] == [f["cliente_id"] for f in fx.tabla(equipo["coach"])["clientes"]]
    assert t["yo"] == A and t["canal_id"] == canales["wins"]
    # Lo interno no viaja: ni el plan, ni lo que falta leer, ni un mail.
    assert "pendientes" not in t and "ia" not in t
    assert all(set(f) == {"cliente_id", "nombre", "foto_url", "insignia", "ultima"} for f in t["clientes"])
    assert not any("@" in f["nombre"] for f in t["clientes"])
    # El 2K no ve la comunidad: tampoco el ranking.
    with pytest.raises(HTTPException) as e:
        fx.tabla(_cli(C, rol="2k"))
    assert e.value.status_code in (403, 404)


def test_con_las_mismas_wins_va_primero_quien_llego_antes():
    f = lambda nombre, wins, ultima: {"nombre": nombre, "insignia": {"wins": wins}, "ultima": ultima}
    orden = fx.ordenar([f("Ana", 1, "2026-12-15T10:00:00Z"), f("Zoe", 1, "2026-12-07T10:00:00Z"), f("Leo", 4, "2026-12-16T10:00:00Z")])
    assert [x["nombre"] for x in orden] == ["Leo", "Zoe", "Ana"]


def test_veinte_wins_es_atv_legend(canales, equipo):
    adm = equipo["admin"]["usuario_id"]
    faltan = 20 - _wins(B)
    for i in range(faltan):
        fx.corregir(_enviar(_cli(B), canales["wins"], f"Win número {i}"), True, adm)
    with db_session:
        fx.invalidar()
        ins = fx.insignia_de(B)
    assert ins["wins"] == 20 and ins["rango"] == "atv_legend" and ins["siguiente"] is None


# --- API, permisos y tiempo real ----------------------------------------------------------------------------------

@pytest.fixture(scope="module")
def http():
    import main

    return TestClient(main.app)


def _token(sesion):
    from src.services.auth_service import _crear_token

    return {"Authorization": f"Bearer {_crear_token(sesion)}"}


def test_api_permisos(http, canales, equipo):
    cli, coach, admin = _token(_cli(A)), _token(equipo["coach"]), _token(equipo["admin"])
    r = http.get("/api/flex/yo", headers=cli)
    assert r.status_code == 200 and r.json()["cliente"]["id"] == A
    assert http.get("/api/flex/yo", headers=coach).status_code == 404
    assert http.get(f"/api/flex/clientes/{B}", headers=cli).status_code == 200
    assert http.get("/api/flex/tabla", headers=cli).json()["yo"] == A
    assert http.get("/api/flex/tabla", headers=_token(_cli(C, rol="2k"))).status_code in (403, 404)
    assert http.get("/api/flex/tabla", headers=coach).status_code == 200
    assert http.get("/api/flex/rangos", headers=cli).json()["rangos"][-1]["nombre"] == "ATV Legend"
    mid = _enviar(_cli(A), canales["wins"], "Mi primer reel con 10k vistas")
    assert http.put(f"/api/flex/mensajes/{mid}", json={"cuenta": True}, headers=cli).status_code == 403
    assert http.put(f"/api/flex/mensajes/{mid}", json={"cuenta": "sí"}, headers=coach).status_code == 422
    r = http.put(f"/api/flex/mensajes/{mid}", json={"cuenta": True}, headers=coach)
    assert r.status_code == 200 and r.json()["tipo"] == "win" and r.json()["flex"]["wins"] == _wins(A)
    assert http.post("/api/flex/revisar", headers=coach).status_code == 403
    assert http.post("/api/flex/revisar", headers=cli).status_code == 403
    assert http.post("/api/flex/revisar", headers=admin).status_code == 200
    assert http.get("/api/flex/yo").status_code == 401
    # El equipo de un cliente ve las wins de su cliente.
    from src.models import MiembroCliente

    with db_session:
        setter = MiembroCliente.get(email=f"{_P}-setter@flex-prueba.com")
    r = http.get("/api/flex/yo", headers=_token(_cli(A, miembro_id=setter.id, nombre="Setter de A", email=setter.email)))
    assert r.status_code == 200 and r.json()["cliente"]["id"] == A


def test_api_publicar_editar_y_borrar_en_wins_sigue_andando(http, canales):
    cli = _token(_cli(B))
    r = http.post(f"/api/mensajes/canales/{canales['wins']}/mensajes", json={"texto": "Cerré 2 clientes hoy"}, headers=cli)
    assert r.status_code == 201
    mid = r.json()["id"]
    assert "win" in r.json() and r.json()["autor"]["flex"]["rango"] == "atv_legend"
    assert http.patch(f"/api/mensajes/{mid}", json={"texto": "Cerré 3 clientes hoy"}, headers=cli).status_code == 200
    assert http.delete(f"/api/mensajes/{mid}", headers=cli).status_code == 200
    # En un canal que no es #wins también.
    r = http.post(f"/api/mensajes/canales/{canales['general']}/mensajes", json={"texto": "hola"}, headers=cli)
    assert r.status_code == 201 and r.json()["win"] is None


def test_el_cambio_llega_en_vivo_a_quien_ve_wins(http, canales, equipo):
    mid = _enviar(_cli(A), canales["wins"], "Pasé de 4 a 11 agendas")
    token = _token(_cli(B))["Authorization"].split()[1]
    with http.websocket_connect("/api/ws") as ws:
        ws.send_json({"tipo": "auth", "token": token})
        assert ws.receive_json()["tipo"] == "listo"
        r = http.put(f"/api/flex/mensajes/{mid}", json={"cuenta": True}, headers=_token(equipo["coach"]))
        assert r.status_code == 200
        for _ in range(10):
            ev = ws.receive_json()
            if ev.get("tipo") == "win":
                break
        assert ev["tipo"] == "win" and ev["mensaje_id"] == mid and ev["cliente_id"] == A
        assert ev["win"]["cuenta"] is True and ev["flex"]["wins"] == _wins(A)


def test_un_2k_no_recibe_el_aviso_ni_ve_wins(http, canales):
    r = http.get("/api/flex/yo", headers=_token(_cli(C, rol="2k")))
    assert r.status_code in (403, 404)
