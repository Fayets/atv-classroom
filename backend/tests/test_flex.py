"""Monday Flex: rangos, canal #wins y lectura de lo que devuelve la IA. Sin base."""

from src.services import flex_service as fx


def test_rangos_por_cantidad_de_wins():
    assert fx.insignia(0) is None
    assert fx.insignia(1)["nombre"] == "Rookie"
    assert fx.insignia(2)["nombre"] == "Rookie"
    assert fx.insignia(3)["nombre"] == "Rising Star"
    assert fx.insignia(5)["nombre"] == "Winner"
    assert fx.insignia(9)["nombre"] == "Winner"
    assert fx.insignia(10)["nombre"] == "Elite Winner"
    assert fx.insignia(20)["nombre"] == "ATV Legend"
    assert fx.insignia(57)["nombre"] == "ATV Legend"


def test_lo_que_falta_para_el_proximo():
    r = fx.insignia(6)
    assert r["siguiente"]["nombre"] == "Elite Winner" and r["faltan"] == 4 and r["nivel"] == 3
    tope = fx.insignia(25)
    assert tope["siguiente"] is None and tope["faltan"] == 0 and tope["nivel"] == 5


def test_solo_el_canal_wins():
    assert fx.es_nombre_wins("🏆︙wins")
    assert fx.es_nombre_wins("🏆┊wins")
    assert fx.es_nombre_wins("wins")
    assert not fx.es_nombre_wins("🙌︙wins-personales")
    assert not fx.es_nombre_wins("🏅┊wins-personales")
    assert not fx.es_nombre_wins("general")
    assert not fx.es_nombre_wins(None)


def test_leer_respuesta_toma_solo_los_ids_pedidos():
    texto = """```json
{"mensajes": [
  {"id": 10, "cuenta": true, "resumen": "cerró 3 ventas por cuotas", "motivo": "venta nueva"},
  {"id": 11, "cuenta": false, "resumen": "", "motivo": "felicitación a otro"},
  {"id": 99, "cuenta": true, "resumen": "no se pidió"},
  {"id": "12", "cuenta": "sí"},
  {"id": 13, "cuenta": true}
]}
```"""
    r = fx.leer_respuesta(texto, [10, 11, 12, 13])
    assert set(r) == {10, 11, 13}
    assert r[10] == {"cuenta": True, "cantidad": 1, "resumen": "cerró 3 ventas por cuotas", "motivo": "venta nueva"}
    assert r[11]["cuenta"] is False and r[11]["resumen"] is None
    assert r[13]["resumen"] is None


def test_leer_respuesta_rota_no_revisa_nada():
    assert fx.leer_respuesta("no puedo ayudar con eso", [1]) == {}
    assert fx.leer_respuesta('{"mensajes": [', [1]) == {}
    assert fx.leer_respuesta('{"otra": 1}', [1]) == {}


def test_el_prompt_lleva_las_wins_anteriores_y_el_contexto():
    mensajes = [
        {"id": 5, "cliente_id": 7, "autor": "Juli Setting", "texto": "ayer fue un dia de 2k", "imagen": True,
         "adjuntos": True, "creado_en": "08-12 10:00", "respuesta_a": None},
        {"id": 6, "cliente_id": 8, "autor": "Ana", "texto": "felicitaciones!!", "imagen": False, "adjuntos": False,
         "creado_en": "08-12 10:05", "respuesta_a": {"autor": "Juli Setting", "texto": "ayer fue un dia de 2k"}},
    ]
    p = fx.armar_prompt(mensajes, {7: ["01-12: cerró su primera venta"]})
    assert "Wins que ya le contamos a Juli Setting" in p and "cerró su primera venta" in p
    assert "[id 5] Juli Setting" in p and "trae una captura" in p
    assert "[id 6] Ana" in p and 'responde a Juli Setting: "ayer fue un dia de 2k"' in p
    assert p.index("[id 5]") < p.index("[id 6]")


def test_desde_el_primero_de_diciembre_en_argentina():
    assert fx.DESDE.isoformat() == "2026-12-01T03:00:00"


def test_varias_wins_en_un_mensaje():
    from src.services.flex_service import MAX_POR_MENSAJE, cantidad_de, leer_respuesta

    r = leer_respuesta(
        '{"mensajes": [{"id": 1, "cuenta": true, "wins": 3}, {"id": 2, "cuenta": true}, {"id": 3, "cuenta": false, "wins": 2},'
        ' {"id": 4, "cuenta": true, "wins": 0}, {"id": 5, "cuenta": true, "wins": 99}, {"id": 6, "cuenta": true, "wins": "dos"}]}',
        [1, 2, 3, 4, 5, 6],
    )
    assert [r[i]["cantidad"] for i in range(1, 7)] == [3, 1, 0, 1, MAX_POR_MENSAJE, 1]
    assert cantidad_de(False, 3) == 0 and cantidad_de(True, None) == 1 and cantidad_de(True, 2) == 2
