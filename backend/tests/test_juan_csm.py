"""Juan AI como CSM del classroom: el botón del chat deja un pedido, la app de Juan AI de esa persona lo toma con su
clave personal y deja la respuesta como borrador del piloto a su nombre.

No tocan ninguna base: JuanPedido, Canal y las claves se reemplazan por listas en memoria, db_session por un contexto
vacío, y el aviso en vivo por una lista."""

import contextlib
import hashlib
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from src.services import juan_service as js
from src.services import leverage_service as lev
from tests.test_leverage import ESTADO, VUELTA, _codigo_de, _sin_aviso_en_vivo, _Tabla

T0 = datetime(2026, 11, 29, 15, 0, 0)


class _Pedidos(_Tabla):
    """JuanPedido en memoria: select_by_sql devuelve todo del más nuevo al más viejo (el servicio filtra)."""

    def select_by_sql(self, sql, globals=None, locals=None):
        return sorted(self.filas, key=lambda f: f.id, reverse=True)


@pytest.fixture
def mundo(monkeypatch):
    pedidos = _Pedidos(modo="borrador", origen="boton", estado="pendiente", borrador_id=None, error=None, tomado_en=None, listo_en=None)
    canales = _Tabla()
    canales(tipo="cliente", nombre="Martina P.")
    canales(tipo="grupo", nombre="Comunidad")
    vistos = []
    monkeypatch.setattr(js, "JuanPedido", pedidos)
    monkeypatch.setattr(js, "Canal", canales)
    monkeypatch.setattr(js, "db_session", contextlib.nullcontext())
    from src.services import mensajeria_service

    monkeypatch.setattr(mensajeria_service, "_canal_visible", lambda sesion, canal_id: vistos.append((sesion["usuario_id"], canal_id)))
    return SimpleNamespace(pedidos=pedidos, vistos=vistos)


FRANCO = {"rol": "admin", "usuario_id": 1}
NICK = {"rol": "coach", "usuario_id": 2}


def test_el_boton_deja_un_pedido_y_tocarlo_dos_veces_es_uno_solo(mundo):
    a = js.pedir(FRANCO, 1, "borrador", ahora=T0)
    b = js.pedir(FRANCO, 1, "borrador", ahora=T0 + timedelta(minutes=2))
    assert a["id"] == b["id"] and a["estado"] == "pendiente"
    assert mundo.vistos == [(1, 1), (1, 1)]
    # Abrir en Juan AI es otro pedido; y cada persona tiene el suyo.
    assert js.pedir(FRANCO, 1, "abrir", ahora=T0)["id"] != a["id"]
    assert js.pedir(NICK, 1, "borrador", ahora=T0)["admin_id"] == 2
    assert js.del_canal(FRANCO, 1, ahora=T0)["modo"] == "abrir"


def test_solo_el_equipo_y_solo_en_chats_de_clientes(mundo):
    with pytest.raises(HTTPException) as e:
        js.pedir({"rol": "cliente", "usuario_id": 9}, 1, "borrador")
    assert e.value.status_code == 403
    with pytest.raises(HTTPException) as e:
        js.pedir(FRANCO, 2, "borrador")
    assert e.value.status_code == 404
    with pytest.raises(HTTPException) as e:
        js.pedir(FRANCO, 1, "otra-cosa")
    assert e.value.status_code == 422


def test_la_app_toma_trabaja_y_termina_y_lo_viejo_vence_o_vuelve(mundo):
    p = js.pedir(FRANCO, 1, "borrador", ahora=T0)
    assert [x["id"] for x in js.pendientes(1, ahora=T0)] == [p["id"]]
    assert js.pendientes(2, ahora=T0) == []
    assert js.tomar(1, p["id"], ahora=T0)["estado"] == "tomado"
    with pytest.raises(HTTPException) as e:
        js.tomar(1, p["id"])
    assert e.value.status_code == 409
    # Otra persona no puede tocar el pedido.
    with pytest.raises(HTTPException) as e:
        js.terminar(2, p["id"], borrador_id=5)
    assert e.value.status_code == 404
    # Tomado y abandonado (la app se cerró): a los 10 minutos vuelve a la fila.
    assert [x["id"] for x in js.pendientes(1, ahora=T0 + timedelta(minutes=11))] == [p["id"]]
    js.tomar(1, p["id"], ahora=T0 + timedelta(minutes=12))
    fin = js.terminar(1, p["id"], borrador_id=77, ahora=T0 + timedelta(minutes=13))
    assert fin["estado"] == "listo" and fin["borrador_id"] == 77
    # Uno que nadie tomó en un día, vence.
    viejo = js.pedir(FRANCO, 1, "borrador", ahora=T0)
    assert js.pendientes(1, ahora=T0 + timedelta(hours=25)) == []
    assert mundo.pedidos.get(id=viejo["id"]).estado == "vencido"
    error = js.pedir(FRANCO, 1, "borrador", ahora=T0 + timedelta(hours=26))
    assert js.terminar(1, error["id"], error="Claude no respondió")["estado"] == "error"


def test_la_app_de_juan_ai_usa_la_clave_personal_y_deja_el_borrador_como_de_juan_ai(mundo, monkeypatch):
    from tests.test_leverage import base as _base  # noqa: F401  (misma tabla de personas que Leverage)
    from src.controllers.agentes_controller import router
    from src.services import agentes_service, piloto_service

    admins = _Tabla()
    admins(nombre="Franco", email="franco@atv.com", rol="admin", area="sistemas", activo=True, borrado=False)
    monkeypatch.setattr(lev, "Admin", admins)
    monkeypatch.setattr(lev, "CodigoLeverage", _Tabla(creado_en=datetime.utcnow(), usado_en=None))
    monkeypatch.setattr(lev, "ClaveLeverage", _Tabla(usada_en=None, revocada_en=None))
    monkeypatch.setattr(lev, "db_session", contextlib.nullcontext())
    monkeypatch.setattr(agentes_service, "_claves", lambda: {"general": {"sha256": "x" * 64, "scopes": ["lectura", "piloto"]}})
    avisos = _sin_aviso_en_vivo(monkeypatch)
    dejados = []
    monkeypatch.setattr(piloto_service, "preparar_por_persona", lambda *a: dejados.append(a) or {"id": 31, "estado": "pendiente", "canal_id": a[2]})
    clave = lev.canjear(_codigo_de(lev.autorizar(FRANCO, VUELTA, ESTADO)["url"]), VUELTA)["clave"]
    app = FastAPI()
    app.include_router(router)
    http = TestClient(app)
    h = {"X-Agente-Key": clave}

    p = js.pedir(FRANCO, 1, "borrador")
    lista = http.get("/api/agentes/juan/pedidos", headers=h).json()["pedidos"]
    assert [x["id"] for x in lista] == [p["id"]]
    assert http.post(f"/api/agentes/juan/pedidos/{p['id']}/tomar", headers=h).json()["estado"] == "tomado"
    r = http.post("/api/agentes/piloto/borradores", headers=h, json={"canal_id": 1, "texto": "martu, escuché la llamada…", "origen": "juan", "fuentes": ["14 mensajes", "su llamada del jueves"]})
    assert r.status_code == 200
    assert dejados == [(1, "martu, escuché la llamada…", 1, None, "juan", ["14 mensajes", "su llamada del jueves"])]
    fin = http.post(f"/api/agentes/juan/pedidos/{p['id']}/terminar", headers=h, json={"borrador_id": 31})
    assert fin.json()["estado"] == "listo"
    # El chat abierto se entera dos veces: llegó el borrador y terminó el pedido.
    assert avisos == [{"tipo": "piloto", "canal_id": 1}, {"tipo": "piloto", "canal_id": 1}]
    # La clave general (de nadie) no puede tomar pedidos de una persona.
    assert http.get("/api/agentes/juan/pedidos", headers={"X-Agente-Key": "no-es-de-nadie"}).status_code == 401
    assert http.post("/api/agentes/piloto/borradores", headers=h, json={"canal_id": 1, "texto": "x", "origen": "otro"}).status_code == 422
