"""Capturas del Loom en el diagnóstico de cuello de botella (Franco, 02-11-2026): que se vea real.

Jeremy marca, debajo de lo que se habla o se prueba, una línea "[captura 03:12]" con el minuto del Loom del cliente.
El texto guarda solo esa marca; la imagen la saca el servidor del video (Loom entrega el MP4 público) y queda en
uploads/cuellos. Se piden por una dirección con el token del diagnóstico, así la hoja y el PDF las cargan sin sesión.
"""

import logging
import re
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path

import httpx

from src.storage.recursos import UPLOADS_DIR

logger = logging.getLogger(__name__)

CAPTURAS_DIR = UPLOADS_DIR / "cuellos"
MARCA = re.compile(r"^\s*\[captura\s+(\d{1,3}):(\d{2})\]\s*$", re.IGNORECASE)
# Jeremy a veces la deja pegada al final de una viñeta o en medio de un párrafo (Har Program, 02-11-2026).
EN_LINEA = re.compile(r"\s*\[captura\s+(\d{1,3}):(\d{2})\]", re.IGNORECASE)
TOPE_POR_DOCUMENTO = 8
_candados: dict[str, threading.Lock] = {}
_candado_general = threading.Lock()


def segundos(linea: str) -> int | None:
    m = MARCA.match(linea or "")
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def marcas(texto: str) -> list[int]:
    """Los minutos marcados en el documento, en orden y sin repetir, estén solos en su línea o no."""
    vistos: list[int] = []
    for m in EN_LINEA.finditer(texto or ""):
        s = int(m.group(1)) * 60 + int(m.group(2))
        if s not in vistos:
            vistos.append(s)
    return vistos[:TOPE_POR_DOCUMENTO]


def separar(texto: str) -> str:
    """Cada marca en su propia línea, debajo del párrafo o la viñeta donde estaba."""
    salida = []
    for linea in (texto or "").splitlines():
        encontradas = EN_LINEA.findall(linea)
        if not encontradas or segundos(linea) is not None:
            salida.append(linea)
            continue
        resto = EN_LINEA.sub("", linea).rstrip()
        if resto.strip():
            salida.append(resto)
        salida += [f"[captura {int(m):02d}:{sg}]" for m, sg in encontradas]
    return "\n".join(salida)


def sin_marcas(texto: str) -> str:
    """El texto sin las capturas: para medir a Jeremy y al cerebro contra Juan, una foto no es redacción."""
    return "\n".join(l for l in separar(texto).splitlines() if segundos(l) is None)


def _ffmpeg() -> str:
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # noqa: BLE001 — en la Mac alcanza con el de Homebrew
        return shutil.which("ffmpeg") or "ffmpeg"


def url_video(id_loom: str) -> tuple[str, str | None]:
    """El video del Loom para ffmpeg: (dirección, cookies). Antes Loom entregaba el MP4 por transcoded-url; desde
    diciembre-2026 responde 204 y el video sale por raw-url como HLS firmado: la lista de la variante de video y las
    firmas de CloudFront como cookies, que ffmpeg manda también a cada pedazo."""
    r = httpx.post(f"https://www.loom.com/api/campaigns/sessions/{id_loom}/transcoded-url", json={}, timeout=20)
    if r.status_code == 200 and (r.json() or {}).get("url"):
        return r.json()["url"], None
    r = httpx.post(f"https://www.loom.com/api/campaigns/sessions/{id_loom}/raw-url", json={}, timeout=20)
    r.raise_for_status()
    datos = r.json() or {}
    url, firmas = datos.get("url"), datos.get("part_credentials") or {}
    if not url:
        raise ValueError("Loom no devolvió el video.")
    if ".m3u8" not in url.split("?")[0] or not firmas:
        return url, None
    lista = httpx.get(url, timeout=20)
    lista.raise_for_status()
    variante = next((l.strip() for l in lista.text.splitlines() if l.strip() and not l.startswith("#") and "video" in l), None)
    base = url.split("?")[0].rsplit("/", 1)[0]
    cookies = "".join(f"CloudFront-{k}={firmas[k]}; path=/; domain=.loom.com;\n" for k in ("Policy", "Signature", "Key-Pair-Id") if firmas.get(k))
    return (f"{base}/{variante}" if variante else url), cookies


def _cuadro(video: tuple[str, str | None], segundo: float, destino: Path) -> int:
    url, cookies = video
    entrada = (["-cookies", cookies] if cookies else []) + ["-ss", f"{max(segundo, 0):.1f}", "-i", url]
    subprocess.run([_ffmpeg(), "-loglevel", "error", "-y", *entrada, "-frames:v", "1",
                    "-vf", "scale=1280:-2", "-q:v", "4", str(destino)], check=True, timeout=60, capture_output=True)
    return destino.stat().st_size if destino.exists() else 0


def sacar(id_loom: str, token: str, segundo: int, video: tuple[str, str | None] | None = None) -> Path:
    """El cuadro de ese minuto. Saca tres alrededor y se queda con el de más detalle: un cuadro con la página todavía
    cargando o en blanco pesa mucho menos que uno con contenido."""
    destino = CAPTURAS_DIR / f"{token}-{segundo}.jpg"
    if destino.exists():
        return destino
    with _candado_general:
        candado = _candados.setdefault(destino.name, threading.Lock())
    with candado:
        if destino.exists():
            return destino
        CAPTURAS_DIR.mkdir(parents=True, exist_ok=True)
        video = video or url_video(id_loom)
        with tempfile.TemporaryDirectory() as tmp:
            mejor, peso = None, -1
            for i, s in enumerate((segundo, segundo - 1.5, segundo + 2)):
                p = Path(tmp) / f"{i}.jpg"
                try:
                    tam = _cuadro(video, s, p)
                except Exception:  # noqa: BLE001 — si un cuadro falla, valen los otros
                    continue
                if tam > peso:
                    mejor, peso = p, tam
            if mejor is None:
                raise ValueError("No se pudo sacar la captura del Loom.")
            shutil.move(str(mejor), destino)
    return destino


def preparar(id_loom: str | None, token: str, texto: str) -> None:
    """Saca de antemano las capturas que marcó Jeremy, así la hoja abre con las imágenes listas."""
    if not id_loom:
        return
    try:
        video = None
        for s in marcas(texto):
            if not (CAPTURAS_DIR / f"{token}-{s}.jpg").exists():
                video = video or url_video(id_loom)
                sacar(id_loom, token, s, video)
    except Exception:  # noqa: BLE001 — la hoja las vuelve a pedir al abrir
        logger.exception("Cuello %s: no se pudieron preparar las capturas", token[:6])


# ---------- qué cuadro va (Franco, 14-12-2026) ----------
# Jeremy elige el minuto por lo que el cliente DICE (lee la transcripción, no ve el video): en el Loom de Julian Lucero
# las cuatro capturas eran el mismo Google Doc. Mirar solo ±45 s del minuto marcado dejó una foto de cuatro (el perfil
# de Instagram estaba en otro minuto). Ahora la IA ve el Loom entero, un cuadro cada 15 s, y a cada párrafo que Jeremy
# marcó le asigna la pantalla que lo muestra, sin repetir; si ninguna lo muestra, la captura se saca. El texto no cambia.

PASO = 15  # segundos entre cuadros
TOPE_CUADROS = 96
POR_HOJA = 16  # 4 x 4

CONSIGNA_ELEGIR = """Te paso el Loom de un cliente como hojas de cuadros numerados (#número y minuto), de principio a fin. Abajo van párrafos de un diagnóstico que se le manda; debajo de cada uno va una captura del Loom.

Para cada párrafo elegí el cuadro donde en pantalla SE VE lo que dice el párrafo: el perfil o las historias si habla de eso, el reel, el anuncio, la planilla o el tablero con esos números, el chat, la landing. Un documento de notas sirve solo si lo que dice el párrafo está escrito y visible en ese documento.
- No repitas pantallas: dos párrafos no pueden llevar el mismo cuadro ni dos cuadros casi iguales.
- Si ningún cuadro muestra lo del párrafo, poné null. Es mejor sin foto que una foto que no tiene que ver.

Párrafos:
{parrafos}

Respondé solo JSON, una clave por párrafo: {{"P1": número de cuadro o null, "P2": ...}}"""


CONSIGNA_VERIFICAR = """Esta es una captura del Loom de un cliente. Va debajo de este párrafo de su diagnóstico:

"{parrafo}"

¿En la pantalla se ve concretamente algo de lo que dice el párrafo (el perfil, la historia, el reel, el anuncio, la planilla o el tablero con esos números, el chat, o el texto citado escrito y legible en un documento)? Una pantalla genérica (un documento de notas que no muestra eso, la cara, un menú) no cuenta.
Respondé solo JSON: {{"muestra": true o false}}"""


def _verificar(p: Path, parrafo: str, ver) -> bool:
    """La captura elegida, en grande: si no muestra lo del párrafo, no va."""
    import json

    try:
        resp = ver([p.read_bytes()], CONSIGNA_VERIFICAR.format(parrafo=parrafo[:800]))
        m = re.search(r"\{.*\}", resp or "", re.S)
        return bool(m and json.loads(m.group(0)).get("muestra") is True)
    except Exception:  # noqa: BLE001 — si no se puede verificar, mejor sin foto
        logger.exception("Capturas: no se pudo verificar la captura")
        return False


def duracion(video: tuple[str, str | None]) -> float:
    """Cuánto dura el Loom, de lo que informa ffmpeg al abrirlo."""
    url, cookies = video
    r = subprocess.run([_ffmpeg(), *(["-cookies", cookies] if cookies else []), "-i", url], capture_output=True, text=True, timeout=60)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", r.stderr or "")
    if not m:
        raise ValueError("No se pudo leer cuánto dura el Loom.")
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def _parrafo(lineas: list[str], i: int) -> str:
    """El renglón con texto de arriba de la marca: es lo que la captura tiene que mostrar."""
    for k in range(i - 1, -1, -1):
        if lineas[k].strip() and segundos(lineas[k]) is None and not lineas[k].lstrip().startswith("#"):
            return lineas[k].strip()
    return ""


def _hojas(cuadros: list[tuple[int, int, Path]]) -> list[bytes]:
    """Los cuadros (número, segundo, archivo) en hojas de 4 x 4, cada uno con su número y su minuto."""
    import io

    from PIL import Image, ImageDraw

    ancho, alto = 384, 216
    salida = []
    for a in range(0, len(cuadros), POR_HOJA):
        tanda = cuadros[a:a + POR_HOJA]
        hoja = Image.new("RGB", (4 * (ancho + 8), ((len(tanda) + 3) // 4) * (alto + 26)), "white")
        dibujo = ImageDraw.Draw(hoja)
        for k, (n, s, p) in enumerate(tanda):
            x, y = (k % 4) * (ancho + 8), (k // 4) * (alto + 26)
            hoja.paste(Image.open(p).convert("RGB").resize((ancho, alto)), (x, y + 22))
            dibujo.rectangle([x, y, x + 120, y + 20], fill="black")
            dibujo.text((x + 5, y + 4), f"#{n}  {s // 60:02d}:{s % 60:02d}", fill="white")
        buf = io.BytesIO()
        hoja.save(buf, "JPEG", quality=82)
        salida.append(buf.getvalue())
    return salida


def elegir(id_loom: str, texto: str, ver) -> str:
    """El documento con cada [captura] en el cuadro del Loom que muestra lo de su párrafo, o sin ella.
    `ver(hojas_jpeg, consigna)` devuelve lo que contesta la IA. Si algo falla, el texto queda como vino."""
    import json
    from concurrent.futures import ThreadPoolExecutor

    lineas = separar(texto).splitlines()
    marcas_ = [(i, segundos(l)) for i, l in enumerate(lineas) if segundos(l) is not None]
    if not marcas_:
        return texto
    video = url_video(id_loom)
    largo = duracion(video)
    paso = max(PASO, int(largo // TOPE_CUADROS) + 1)
    pedidos = sorted(set(range(2, max(int(largo) - 1, 3), paso)) | {s for _, s in marcas_ if s < largo})
    with tempfile.TemporaryDirectory() as tmp:
        def uno(s):
            p = Path(tmp) / f"{s}.jpg"
            try:
                return s, p if _cuadro(video, s, p) > 3000 else None
            except Exception:  # noqa: BLE001
                return s, None

        with ThreadPoolExecutor(max_workers=6) as pool:
            hechos = [(s, p) for s, p in pool.map(uno, pedidos) if p]
        if not hechos:
            return texto
        cuadros = [(n + 1, s, p) for n, (s, p) in enumerate(hechos)]
        por_numero = {n: s for n, s, _ in cuadros}
        # Párrafos: uno por marca (si dos marcas quedan bajo el mismo párrafo, cuentan una vez).
        parrafos: dict[str, int] = {}  # P1 → línea de la primera marca de ese párrafo
        clave_de: dict[str, str] = {}  # texto del párrafo → P1
        de_marca: dict[int, str] = {}
        for i, _ in marcas_:
            par = _parrafo(lineas, i) or f"(sin texto {i})"
            if par not in clave_de:
                clave_de[par] = f"P{len(clave_de) + 1}"
                parrafos[clave_de[par]] = i
            de_marca[i] = clave_de[par]
        lista = "\n".join(f"{k}: {_parrafo(lineas, i)[:600]}" for k, i in parrafos.items())
        resp = ver(_hojas(cuadros), CONSIGNA_ELEGIR.format(parrafos=lista))
        m = re.search(r"\{.*\}", resp or "", re.S)
        if not m:
            raise ValueError("La IA no devolvió qué cuadro va en cada captura.")
        crudo = json.loads(m.group(0))
        archivo = {n: p for n, _, p in cuadros}
        elegidos = {}
        for clave, n in crudo.items():
            if isinstance(n, int) and n in archivo and clave in parrafos and _verificar(archivo[n], _parrafo(lineas, parrafos[clave]), ver):
                elegidos[clave] = n
    usados: set[int] = set()
    salida, vistos = [], set()
    for i, l in enumerate(lineas):
        if i not in de_marca:
            salida.append(l)
            continue
        clave = de_marca[i]
        if clave in vistos:  # una sola captura por párrafo
            continue
        vistos.add(clave)
        n = elegidos.get(clave)
        s = por_numero.get(n) if isinstance(n, int) else None
        if s is not None and s not in usados:
            usados.add(s)
            salida.append(f"[captura {s // 60:02d}:{s % 60:02d}]")
    # Sin la captura no quedan renglones en blanco de más.
    return re.sub(r"\n{3,}", "\n\n", "\n".join(salida))
