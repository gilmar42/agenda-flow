#!/bin/sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.hostinger.yml}"

if [ ! -f .env ]; then
  echo "ERRO: arquivo .env nao encontrado na raiz do projeto."
  exit 1
fi

sh scripts/check_production_env.sh

set -a
. ./.env
set +a

if [ -z "${DOMAIN:-}" ] || [ "$DOMAIN" = "SEU_DOMINIO_OU_IP" ]; then
  echo "ERRO: configure DOMAIN no .env, exemplo: agenda-flow.online"
  exit 1
fi

if [ -z "${PUBLIC_BASE_URL:-}" ]; then
  echo "ERRO: configure PUBLIC_BASE_URL no .env."
  exit 1
fi

mkdir -p certbot/conf certbot/www

docker compose -f "$COMPOSE_FILE" --env-file .env pull
docker compose -f "$COMPOSE_FILE" --env-file .env up -d --build --wait --wait-timeout 180

echo "Deploy iniciado."
echo "Status:"
docker compose -f "$COMPOSE_FILE" --env-file .env ps
