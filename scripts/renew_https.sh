#!/bin/sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.hostinger.yml}"

docker compose -f "$COMPOSE_FILE" --env-file .env run --rm certbot renew --webroot --webroot-path /var/www/certbot
docker compose -f "$COMPOSE_FILE" --env-file .env exec nginx nginx -s reload || docker compose -f "$COMPOSE_FILE" --env-file .env restart nginx
