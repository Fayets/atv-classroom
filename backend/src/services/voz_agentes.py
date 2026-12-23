"""La voz aprendida de alguien del equipo, para Juan IA en Leverage (ruta /api/agentes/voz).

Va aparte de agentes_service porque lee con Pony lo que ya arma el cerebro (voz, reglas, correcciones):
agentes_service lee solo por la conexión de solo lectura. Acá tampoco se escribe nada.
"""

import re

from pony.orm import db_session

from src.db import DB_SCHEMA as S
from src.models import ReglaVoz
from src.services import aprendizaje_service as ap
from src.services.agentes_service import _SQL_EQUIPO, _filas, _lectura, persona_de
from src.services.sugerencias_service import _describir_voz


# Cómo escribe cuando explica algo: mensajes suyos de 60 a 260 palabras a clientes, escritos a mano (no los que
# salieron de un borrador de la IA). Sin esto, la IA solo veía sus mensajes cortos y para lo largo escribía como Claude.
_SQL_LARGOS = f"""
SELECT m.id, m.texto FROM "{S}"."mensajes_canal" m JOIN "{S}"."canales" c ON c.id = m.canal
WHERE c.tipo = 'cliente' AND m.autor_tipo = 'admin' AND m.autor_id = %(pid)s AND m.id > 0 AND NOT m.borrado
  AND length(m.texto) BETWEEN 300 AND 2200
  AND NOT EXISTS (SELECT 1 FROM "{S}"."piloto_borradores" b WHERE b.mensaje_id = m.id)
ORDER BY m.id DESC LIMIT 80
"""
# Los borradores de la IA (Juan AI o el piloto) que esa persona cambió antes de mandar: lo que propuso y cómo lo dejó.
_SQL_BORRADORES = f"""
SELECT texto, texto_final, cambio_pct FROM "{S}"."piloto_borradores"
WHERE admin_id = %(pid)s AND estado = 'editado' AND texto_final IS NOT NULL AND (voz_id IS NULL OR voz_id = admin_id)
  AND coalesce(cambio_pct, 0) >= 10
ORDER BY id DESC LIMIT 6
"""
_LINK = re.compile(r"https?://\S+")


def elegir_largos(filas: list[dict], cuantos: int = 6) -> list[str]:
    """De sus mensajes largos, los que sirven de ejemplo: sin links ni formato de IA (negritas, títulos, partes
    numeradas), y no dos
    que arranquen igual (los "te dejo el doc de próximos pasos" se repiten)."""
    elegidos: list[str] = []
    vistos: set[str] = set()
    for f in filas:
        t = (f.get("texto") or "").strip()
        # Un mensaje que arranca con "3." es una parte de una respuesta de la IA pegada en pedazos, no su forma de escribir.
        if "**" in t or "##" in t or len(_LINK.findall(t)) > 1 or re.match(r"\s*\d+[.)]\s", t):
            continue
        t = _LINK.sub("(link)", t)
        if not 60 <= len(t.split()) <= 260:
            continue
        inicio = " ".join(re.sub(r"[^a-záéíóúñ ]", "", t.lower()).split()[1:5])
        if inicio in vistos:
            continue
        vistos.add(inicio)
        elegidos.append(t)
        if len(elegidos) >= cuantos:
            break
    return elegidos


def voz_de_persona(agente: dict, quien: str) -> dict:
    """Lo mismo que usa el Tab para escribir como esa persona: sus rasgos medidos en sus mensajes reales, ejemplos,
    las reglas que le dio al Tab y las correcciones recientes (lo que propuso la IA y cómo lo dejó ella)."""
    with _lectura() as cur:
        equipo = _filas(cur, _SQL_EQUIPO)
        persona = persona_de(equipo, quien)
        pid = persona["id"]
        largos = elegir_largos(_filas(cur, _SQL_LARGOS, {"pid": pid}))
        borradores = _filas(cur, _SQL_BORRADORES, {"pid": pid})
    voz = ap.voz_de(pid)
    with db_session:
        reglas = [r.texto for r in ReglaVoz.select_by_sql(f'SELECT * FROM "{S}"."cerebro_reglas_voz" WHERE voz_id = $pid ORDER BY id DESC LIMIT 40')]
    correcciones = [c for c in ap.correcciones_de(pid, 60) if 5 <= c["cambio"] <= 90][:12]
    rasgos = voz.get("rasgos") or {}
    return {
        "persona": {"id": pid, "nombre": persona["nombre"]},
        "como_escribe": _describir_voz(rasgos),
        "mensajes_medidos": rasgos.get("mensajes"),
        "ejemplos": [e for e in (voz.get("ejemplos") or []) if e][:20],
        "reglas": reglas,
        "correcciones": [{"la_ia_propuso": c["propuesto"], "mando": c["enviado"]} for c in correcciones],
        "largos": largos,
        "borradores_corregidos": [{"la_ia_propuso": b["texto"], "mando": b["texto_final"]} for b in borradores],
        "descartadas": [{"la_ia_propuso": d.get("propuesto"), "escribio": d.get("enviado")} for d in (voz.get("descartadas") or [])],
    }
