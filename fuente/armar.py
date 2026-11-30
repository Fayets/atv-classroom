#!/usr/bin/env python3
"""Arma index.html (un solo archivo, CSS y JS adentro).

Toma las secciones interactivas de la landing anterior (bandeja, automatizaciones,
video, anuncios, embudos, calendario, comparar, instalacion, final) y las mezcla
con las partes nuevas de .fuente/partes/*.html.

Uso:  python3 -I .fuente/armar.py   (desde la carpeta de la landing)
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ORIG = Path(__file__).resolve().parent / "index.anterior.html"
PARTES = Path(__file__).resolve().parent / "partes"
SALIDA = RAIZ / "index.html"

orig = ORIG.read_text(encoding="utf-8")
css_base = re.search(r"<style>(.*?)</style>", orig, re.S).group(1)
js_base = re.search(r"<script>(.*?)</script>", orig, re.S).group(1)

# --- secciones originales, por marcador <!-- ===== NOMBRE ===== -->
cuerpo = orig[orig.find("<main"):orig.find("</main>")]
trozos = re.split(r"<!-- ===== (.+?) ===== -->", cuerpo)
SEC = {trozos[i].strip(): trozos[i + 1].strip() for i in range(1, len(trozos) - 1, 2)}


def interior(nombre):
    """Lo que hay adentro de <section><div class="env"> ... </div></section>, sin el sec-head."""
    s = SEC[nombre]
    s = re.sub(r"^<section[^>]*>\s*<div class=\"env\">", "", s, count=1, flags=re.S)
    s = re.sub(r"</div>\s*</section>\s*$", "", s, count=1, flags=re.S)
    # saca el encabezado de la seccion vieja (lo reescriben las partes nuevas)
    ini = s.find('<div class="sec-head">')
    if ini != -1:
        # el sec-head cierra en el primer </div> que queda a nivel 0
        nivel, i = 0, ini
        for m in re.finditer(r"<div\b|</div>", s[ini:]):
            nivel += 1 if m.group(0) != "</div>" else -1
            if nivel == 0:
                i = ini + m.end()
                break
        s = s[:ini] + s[i:]
    return s.strip()


def parte(m):
    clave = m.group(1).strip()
    if clave not in SEC:
        raise SystemExit(f"No existe la seccion original: {clave}")
    return interior(clave)


html = "".join(p.read_text(encoding="utf-8") for p in sorted(PARTES.glob("*.html")))
html = re.sub(r"\{\{ORIG:(.+?)\}\}", parte, html)

AQUI = Path(__file__).resolve().parent
css_nuevo = "\n".join(p.read_text(encoding="utf-8").strip() for p in sorted((AQUI / "css").glob("*.css")))
js_nuevo = "\n\n".join(p.read_text(encoding="utf-8").strip() for p in sorted((AQUI / "js").glob("*.js")))

# Ajustes sobre lo heredado
html = html.replace(">Fatigado<", ">Quemado<").replace("<span>Sigue activo</span>", "<span>Sano · sigue activo</span>")
viejo = 'const sec = document.getElementById("anuncios"), wrap = sec.querySelector(".env");'
assert viejo in js_base
js_base = js_base.replace(viejo, 'const sec = document.getElementById("adsDemo"), wrap = sec;')

# El JS viejo asume que el indice con previews existe; lo dejamos tolerante.
js = js_base.strip() + "\n\n// ================= Secciones nuevas =================\n" + js_nuevo.strip()

html = html.replace("{{CSS}}", css_base.rstrip() + "\n\n/* =====================================================================\n   SECCIONES NUEVAS (2026-11)\n   ===================================================================== */\n" + css_nuevo.strip() + "\n")
html = html.replace("{{JS}}", js + "\n")

faltan = re.findall(r"\{\{.+?\}\}", html)
if faltan:
    raise SystemExit(f"Quedaron marcadores sin resolver: {faltan}")

SALIDA.write_text(html, encoding="utf-8")
print(f"OK -> {SALIDA.relative_to(RAIZ)}  ({len(html)/1024:.0f} KB)")
