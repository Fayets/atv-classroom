"""#seguimiento: filtro por estado del último cierre de mes (completaron / no completaron) e imágenes en la
secuencia (pedido de Mauri, 01-12-2026). Clientes y cierre de prueba propios; base local, nunca Neon."""

import io
import json
import secrets
from datetime import date, datetime, timedelta

import pytest
from pony.orm import db_session

from src.db import db, init_db
from src.services import seguimiento_service as sv

_P = f"test-seg-estado-{secrets.token_hex(3)}"
PERIODO = "2099-03"
svc = sv.SeguimientoServices()
PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6300010000050001" "0d0a2db40000000049454e44ae426082")


@pytest.fixture(scope="module")
def mundo():
    if db.provider is None:
        init_db()
    from src.models import Admin, Canal, CierreEnvio, CierreRespuesta

    with db_session:
        admin = Admin(email=f"{_P}@atvos-prueba.com", nombre="Seg Prueba", rol="admin")
        admin.flush()
        cur = db.get_connection().cursor()
        ids = []
        for n in ("hizo", "falta"):
            cur.execute(
                "INSERT INTO clients.clientes (nombre, email, plan_actual, estado_cliente, fecha_vencimiento, canal_discord) "
                "VALUES (%s, %s, 'boost', 'vigente', %s, %s) RETURNING id",
                (f"{_P}-{n}", f"{_P}-{n}@atvos-prueba.com", date.today() + timedelta(days=30), f"#{_P}-{n}"),
            )
            ids.append(cur.fetchone()[0])
        canales = []
        for cid in ids:
            c = Canal(tipo="cliente", cliente_id=cid, nombre=f"{_P}-{cid}")
            c.flush()
            canales.append(c.id)
        CierreEnvio(periodo=PERIODO, admin_id=admin.id, enviado_en=datetime.utcnow() + timedelta(days=3650),
                    vence_en=datetime.utcnow() + timedelta(days=3653), destinatarios_json=json.dumps(ids))
        CierreRespuesta(periodo=PERIODO, cliente_id=ids[0], respuestas_json="{}")
        datos = {"sesion": {"usuario_id": admin.id, "rol": "admin", "nombre": "Seg Prueba"}, "admin": admin.id, "hizo": ids[0], "falta": ids[1], "canales": canales}
    yield datos
    from src.models import Adjunto, MensajeCanal, SeguimientoEnvio

    with db_session:
        for m in list(MensajeCanal.select(lambda m: m.canal.id in datos["canales"])):
            m.delete()
        for a in list(Adjunto.select(lambda a: a.canal_id in datos["canales"])):
            a.delete()
        for e in list(SeguimientoEnvio.select(lambda e: e.cuenta_id == datos["admin"])):
            e.delete()
        for cid in datos["canales"]:
            Canal[cid].delete()
        db.execute(f"DELETE FROM classroom.cierres_respuestas WHERE periodo = '{PERIODO}'")
        CierreEnvio[PERIODO].delete()
        db.execute(f"DELETE FROM clients.clientes WHERE id IN ({datos['hizo']}, {datos['falta']})")
        Admin[datos["admin"]].delete()


def _ids(destino):
    with db_session:
        return {c.id for _, c in svc._destinos(destino)} & {pytest.mundo["hizo"], pytest.mundo["falta"]}


def test_estado_filtra_por_el_ultimo_cierre(mundo):
    pytest.mundo = mundo
    base = {"donde": "chat", "ofertas": ["boost"], "cierre": PERIODO}
    assert _ids(base) == {mundo["hizo"], mundo["falta"]}
    assert _ids({**base, "estado": ["completo"]}) == {mundo["hizo"]}
    assert _ids({**base, "estado": ["falta"]}) == {mundo["falta"]}
    assert _ids({**base, "estado": ["completo", "falta"]}) == {mundo["hizo"], mundo["falta"]}
    # Sin grupos: el estado elige entre todos los activos, y la × de la lista los saca.
    solo = {"donde": "chat", "cierre": PERIODO, "estado": ["falta"]}
    assert _ids(solo) == {mundo["falta"]}
    assert _ids({**solo, "excluir": [mundo["falta"]]}) == set()
    assert _ids({"donde": "chat", "cierre": PERIODO}) == set()
    o = svc.opciones(mundo["sesion"])
    assert o["cierre"]["periodo"] == PERIODO
    boost = next(x for x in o["ofertas"] if x["id"] == "boost")
    estados = {c["id"]: c["cierre"] for c in boost["lista"]}
    assert estados[mundo["hizo"]] == "completo" and estados[mundo["falta"]] == "falta"


def test_imagen_sale_como_adjunto_en_cada_chat(mundo):
    img = sv.subir_imagen(mundo["sesion"], "captura.png", iter([PNG]))
    creado = svc.crear(mundo["sesion"], {
        "cuenta_id": mundo["admin"],
        "destino": {"donde": "chat", "clientes": [mundo["hizo"], mundo["falta"]], "estado": ["falta"]},
        "mensajes": ["{nombre}, te falta el cierre", {"texto": "", "imagenes": [img["id"]]}],
    })
    salida = svc.preparar(creado["id"])
    assert len(salida) == 2  # el texto y la imagen, solo al que le falta
    assert {c["id"] for _, c in salida} == {mundo["canales"][1]}
    assert salida[1][0]["adjuntos"] and salida[1][0]["adjuntos"][0]["tipo_mime"] == "image/png"


def test_solo_imagenes(mundo):
    with pytest.raises(Exception):
        sv.subir_imagen(mundo["sesion"], "nota.pdf", iter([b"%PDF"]))
