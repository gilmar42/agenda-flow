#!/bin/sh
set -eu

DOMAIN="${DOMAIN:-}"
EMAIL="${CERTBOT_EMAIL:-}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.hostinger.yml}"

if [ -z "$DOMAIN" ]; then
  echo "ERRO: informe DOMAIN no .env ou execute DOMAIN=app.seudominio.com $0"
  exit 1
fi

if [ -z "$EMAIL" ]; then
  echo "ERRO: informe CERTBOT_EMAIL no .env ou execute CERTBOT_EMAIL=voce@dominio.com $0"
  exit 1
fi

docker compose -f "$COMPOSE_FILE" up -d nginx

docker compose -f "$COMPOSE_FILE" run --rm certbot certonly \
  --webroot \
  --webroot-path /var/www/certbot \
  --email "$EMAIL" \
  --agree-tos \
  --no-eff-email \
  -d "$DOMAIN"

export DOMAIN
sed "s|\${DOMAIN}|$DOMAIN|g" nginx/nginx.ssl.conf.template > nginx/nginx.conf

docker compose -f "$COMPOSE_FILE" restart nginx

echo "HTTPS ativo em https://$DOMAIN"
