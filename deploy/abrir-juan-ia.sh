#!/usr/bin/env bash
# Abre https://juan-ia.atvos.io para la landing de Juan IA (v3 de Lau con el formulario de los Roadmaps).
# Se corre UNA vez como root en la consola de srv1519252 (31.97.26.165), DESPUÉS de cargar el registro DNS
# A `juan-ia` → 31.97.26.165 en Hostinger. Crea la carpeta /var/www/juan-ia (del usuario leverage, para subir la
# landing sin root), el sitio de nginx y el certificado HTTPS. No toca los otros sitios.
set -euo pipefail
DOMINIO=juan-ia.atvos.io
RAIZ=/var/www/juan-ia
SITIO=/etc/nginx/sites-available/$DOMINIO
ENLACE=/etc/nginx/sites-enabled/$DOMINIO.conf

if [ "$(hostname)" != "srv1519252" ] && ! ip -4 addr | grep -q "31.97.26.165"; then
	echo "Este no es el servidor de Leverage: estás en $(hostname). Abrí la consola de srv1519252 (31.97.26.165). No se cambió nada."
	exit 1
fi
IP=$(getent ahostsv4 "$DOMINIO" | awk 'NR==1{print $1}')
if [ "$IP" != "31.97.26.165" ]; then
	echo "$DOMINIO todavía no apunta a este servidor (da: ${IP:-nada}). Cargá el registro A en Hostinger, esperá unos minutos y volvé a correrlo. No se cambió nada."
	exit 1
fi
if [ -e "$SITIO" ]; then
	echo "El sitio $DOMINIO ya existía. No hacía falta nada."
	exit 0
fi

mkdir -p "$RAIZ"
chown leverage:leverage "$RAIZ"
chmod 755 "$RAIZ"
[ -f "$RAIZ/index.html" ] || echo '<!doctype html><meta charset="utf-8"><title>Juan IA</title>' > "$RAIZ/index.html"
chown leverage:leverage "$RAIZ/index.html"

cat > "$SITIO" <<'NGINX'
server {
    listen 80;
    server_name juan-ia.atvos.io;
    root /var/www/juan-ia;
    index index.html;

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-Frame-Options "SAMEORIGIN" always;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml text/plain;

    location / {
        limit_except GET HEAD { deny all; }
        try_files $uri $uri/ $uri.html =404;
    }
    location /_next/static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    error_page 404 /404.html;
}
NGINX
ln -s "$SITIO" "$ENLACE"

if ! nginx -t 2>&1 | grep -q successful; then
	rm -f "$ENLACE" "$SITIO"
	nginx -t || true
	echo "La configuración falló: se sacó el sitio nuevo y nginx quedó como estaba."
	exit 1
fi
systemctl reload nginx

# Certificado (igual que consu.atvos.io: certbot con el complemento de nginx, que también agrega el redirect a https).
if ! certbot --nginx -d "$DOMINIO" --non-interactive --redirect; then
	echo "No se pudo sacar el certificado. El sitio quedó solo en http. Pasale este mensaje a Claude."
	exit 1
fi
nginx -t && systemctl reload nginx
echo "Listo: https://$DOMINIO abierto. La landing se sube aparte, sin root."
