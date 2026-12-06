#!/usr/bin/env python3
"""
Manda por WhatsApp (el número de Theo, vía OpenClaw) los avisos de pendientes de #updates del classroom.

    /opt/atv-classroom/deploy/theo/avisos-updates.py             # manda lo que toca
    /opt/atv-classroom/deploy/theo/avisos-updates.py --simulacro # muestra y no manda

Cron (cada minuto, como root, en el VPS donde está OpenClaw):
    * * * * * /usr/bin/python3 /opt/atv-classroom/deploy/theo/avisos-updates.py >> /var/log/avisos-updates.log 2>&1

No usa ningún modelo: el classroom decide a quién, cuándo y arma el texto (con los links a cada chat);
acá solo se mueve y se avisa cómo salió. Lo que falla vuelve a la cola hasta tres veces.
"""

import json
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

CLASSROOM = "http://127.0.0.1:8009"
ENV = Path("/opt/atv-classroom/backend/.env")


def salir(motivo: str, codigo: int = 1):
    print(motivo, file=sys.stderr)
    raise SystemExit(codigo)


def clave() -> str:
    try:
        for linea in ENV.read_text().splitlines():
            if linea.startswith("AVISOS_KEY="):
                valor = linea.split("=", 1)[1].strip().strip('"').strip("'")
                if valor:
                    return valor
    except OSError as e:
        salir(f"No se pudo leer {ENV}: {e}")
    salir(f"Falta AVISOS_KEY en {ENV}.")


def pedir(ruta: str, llave: str, cuerpo: dict | None = None) -> dict:
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    pedido = urllib.request.Request(
        f"{CLASSROOM}{ruta}", data=datos, method="POST" if datos else "GET",
        headers={"X-Avisos-Key": llave, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(pedido, timeout=30) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        salir(f"{ruta} respondió {e.code}: {e.read()[:200].decode(errors='replace')}")
    except Exception as e:  # noqa: BLE001
        salir(f"No se pudo hablar con el classroom en {ruta}: {str(e)[:160]}")


def destino(numero: str) -> str:
    numero = (numero or "").strip()
    return numero if numero.startswith("+") or "@" in numero else f"+{numero}"


def mandar(a: str, texto: str) -> str | None:
    """None si se entregó; si no, el motivo."""
    try:
        r = subprocess.run(
            ["openclaw", "message", "send", "--channel", "whatsapp", "--target", a, "--message", texto],
            capture_output=True, text=True, timeout=120,
        )
    except Exception as e:  # noqa: BLE001
        return f"No se pudo ejecutar openclaw: {str(e)[:160]}"
    if r.returncode != 0:
        return f"openclaw devolvió {r.returncode}: {(r.stderr or r.stdout)[:300]}"
    return None


def main() -> None:
    simulacro = "--simulacro" in sys.argv
    llave = clave()
    if simulacro:
        print("Simulacro: la cola marca como 'enviando' lo que muestra; a los 10 min vuelve a ofrecerse.")
    for m in pedir("/api/avisos-whatsapp/cola", llave).get("mensajes") or []:
        a = destino(m["destino"])
        if simulacro:
            print(f"#{m['id']} ({m['tipo']}) → {a}\n{m['texto']}\n")
            continue
        error = mandar(a, m["texto"])
        pedir(f"/api/avisos-whatsapp/cola/{m['id']}/resultado", llave, {"ok": error is None, "error": error})
        print(f"#{m['id']} {m['tipo']}: {'enviado' if error is None else error}")


if __name__ == "__main__":
    main()
