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
