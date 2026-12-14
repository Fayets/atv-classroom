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
# las cuatro capturas eran el mismo Google Doc. Acá se miran los cuadros alrededor de cada minuto y la IA elige el que
# MUESTRA lo del párrafo; si ninguno lo muestra, la captura se saca. Solo cambia el minuto de la marca: el texto no.

DESPLAZAMIENTOS = (-45, -30, -20, -10, 0, 10, 20, 30, 45)

CONSIGNA_ELEGIR = """Estos son cuadros del Loom de un cliente, marcados con letras. En un diagnóstico, debajo de este párrafo va una captura:

"{parrafo}"

Elegí el cuadro donde en pantalla SE VE lo que dice el párrafo (el perfil, la historia, el reel, el anuncio, la planilla, el chat o el número del que habla). Si en todos se ve lo mismo genérico (un documento de notas, la cara) y nada muestra lo del párrafo, respondé NINGUNO. Evitá repetir una pantalla igual a las ya elegidas en otras capturas ({ya}).
Respondé solo JSON: {{"letra": "A".."I" o "NINGUNO", "por_que": "una frase"}}"""


def _parrafo(lineas: list[str], i: int) -> str:
    """El renglón con texto de arriba de la marca: es lo que la captura tiene que mostrar."""
    for k in range(i - 1, -1, -1):
        if lineas[k].strip() and segundos(lineas[k]) is None and not lineas[k].lstrip().startswith("#"):
            return lineas[k].strip()
    return ""


def _hoja(cuadros: list[tuple[int, Path]]) -> bytes:
    """Los cuadros en una sola imagen, con su letra y su minuto."""
    import io

    from PIL import Image, ImageDraw

    hoja = Image.new("RGB", (3 * 480, 3 * 290), "white")
    for k, (s, p) in enumerate(cuadros):
        x, y = (k % 3) * 480, (k // 3) * 290
        hoja.paste(Image.open(p).convert("RGB").resize((470, 264)), (x, y + 22))
        ImageDraw.Draw(hoja).text((x + 4, y + 4), f"{chr(65 + k)}  ({s // 60:02d}:{s % 60:02d})", fill="black")
    buf = io.BytesIO()
    hoja.save(buf, "JPEG", quality=80)
    return buf.getvalue()


def elegir(id_loom: str, texto: str, ver) -> str:
    """El documento con cada [captura] en el minuto que muestra lo de su párrafo, o sin ella. `ver(jpeg, consigna)`
    devuelve lo que contesta la IA. Si algo falla con una marca, esa queda como la puso Jeremy."""
    import json
    from concurrent.futures import ThreadPoolExecutor

    lineas = separar(texto).splitlines()
    marcas_ = [(i, segundos(l)) for i, l in enumerate(lineas) if segundos(l) is not None]
    if not marcas_:
        return texto
    video = url_video(id_loom)
    pedidos = sorted({max(s + d, 0) for _, s in marcas_ for d in DESPLAZAMIENTOS})
    with tempfile.TemporaryDirectory() as tmp:
        def uno(s):
            p = Path(tmp) / f"{s}.jpg"
            try:
                return s, p if _cuadro(video, s, p) > 3000 else None
            except Exception:  # noqa: BLE001 — pasado el final del video no hay cuadro
                return s, None

        with ThreadPoolExecutor(max_workers=4) as pool:
            cuadros = {s: p for s, p in pool.map(uno, pedidos) if p}
        elegidos: list[int] = []
        nuevas: dict[int, int | None] = {}
        for i, seg in marcas_:
            cands = [(s, cuadros[s]) for s in dict.fromkeys(max(seg + d, 0) for d in DESPLAZAMIENTOS) if s in cuadros]
            if not cands:
                continue
            try:
                ya = ", ".join(f"{s // 60:02d}:{s % 60:02d}" for s in elegidos) or "ninguna"
                resp = ver(_hoja(cands), CONSIGNA_ELEGIR.format(parrafo=_parrafo(lineas, i), ya=ya))
                m = re.search(r"\{.*\}", resp or "", re.S)
                letra = str((json.loads(m.group(0)) if m else {}).get("letra", "")).strip().upper()
            except Exception:  # noqa: BLE001
                logger.exception("Capturas: no se pudo elegir el cuadro del %s", seg)
                continue
            if letra == "NINGUNO":
                nuevas[i] = None
            elif len(letra) == 1 and 0 <= ord(letra) - 65 < len(cands):
                nuevas[i] = cands[ord(letra) - 65][0]
                elegidos.append(nuevas[i])
    salida = []
    for i, l in enumerate(lineas):
        if i not in nuevas:
            salida.append(l)
        elif nuevas[i] is not None:
            salida.append(f"[captura {nuevas[i] // 60:02d}:{nuevas[i] % 60:02d}]")
    return "\n".join(salida)
