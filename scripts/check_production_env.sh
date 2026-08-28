#!/bin/sh
set -eu

ENV_FILE="${ENV_FILE:-.env}"

if [ ! -f "$ENV_FILE" ]; then
  echo "ERRO: $ENV_FILE nao encontrado."
  exit 1
fi

invalid_keys="$(grep -nEv '^[[:space:]]*($|#|export[[:space:]]+)?[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" || true)"
if [ -n "$invalid_keys" ]; then
  echo "ERRO: $ENV_FILE contem linhas fora do formato CHAVE=valor:"
  echo "$invalid_keys"
  exit 1
fi

set -a
case "$ENV_FILE" in
  */*) . "$ENV_FILE" ;;
  *) . "./$ENV_FILE" ;;
esac
set +a

if [ -z "${NEXT_BUILD_ID:-}" ]; then
  NEXT_BUILD_ID="$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)"
  export NEXT_BUILD_ID
  echo "AVISO: NEXT_BUILD_ID nao definido; usando valor gerado: $NEXT_BUILD_ID"
fi

fail() {
  echo "ERRO: $1"
  exit 1
}

warn() {
  echo "AVISO: $1"
}

require() {
  name="$1"
  eval "value=\${$name:-}"
  [ -n "$value" ] || fail "$name esta vazio ou ausente."
}

for key in \
  NODE_ENV PORT PUBLIC_BASE_URL APP_URL BACKEND_URL ALLOWED_ORIGINS DOMAIN \
  NEXT_BUILD_ID TZ JWT_SECRET DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD \
  DB_ROOT_PASSWORD DATABASE_URL EVOLUTION_API_URL EVOLUTION_API_TOKEN \
  EVOLUTION_WEBHOOK_TOKEN EVOLUTION_WEBHOOK_SECRET WHATSAPP_ENABLED \
  WHATSAPP_INSTANCE WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED REDIS_URL \
  REDIS_HOST REDIS_PORT MERCADO_PAGO_ACCESS_TOKEN MERCADO_PAGO_PUBLIC_KEY \
  DATABASE_ENABLED DATABASE_PROVIDER DATABASE_CONNECTION_URI \
  CACHE_REDIS_ENABLED CACHE_REDIS_URI CACHE_REDIS_PREFIX_KEY CACHE_LOCAL_ENABLED \
  MERCADO_PAGO_WEBHOOK_TOKEN MERCADO_PAGO_WEBHOOK_SECRET \
  MERCADO_PAGO_SANDBOX_BYPASS
do
  require "$key"
done

[ "$NODE_ENV" = "production" ] || fail "NODE_ENV deve ser production."
[ "$PORT" = "3001" ] || fail "PORT deve ser 3001 para o backend Docker."
[ "$PUBLIC_BASE_URL" = "https://$DOMAIN" ] || fail "PUBLIC_BASE_URL deve ser https://$DOMAIN."
[ "$APP_URL" = "$PUBLIC_BASE_URL" ] || fail "APP_URL deve ser igual a PUBLIC_BASE_URL."
[ "$BACKEND_URL" = "$PUBLIC_BASE_URL/api" ] || fail "BACKEND_URL deve ser $PUBLIC_BASE_URL/api."
[ "$EVOLUTION_API_URL" = "http://evolution_api:8080" ] || fail "EVOLUTION_API_URL deve usar o servico Docker evolution_api."
[ "$REDIS_HOST" = "evolution_redis" ] || fail "REDIS_HOST deve ser evolution_redis."
[ "$REDIS_URL" = "redis://evolution_redis:6379" ] || fail "REDIS_URL deve ser redis://evolution_redis:6379."

case "$PUBLIC_BASE_URL" in
  http://*) fail "PUBLIC_BASE_URL deve usar HTTPS em producao." ;;
esac

case "$WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED" in
  true|false) ;;
  *) fail "WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED deve ser true ou false." ;;
esac

case "$MERCADO_PAGO_SANDBOX_BYPASS" in
  false) ;;
  true) fail "MERCADO_PAGO_SANDBOX_BYPASS deve ser false em producao." ;;
  *) fail "MERCADO_PAGO_SANDBOX_BYPASS deve ser true ou false." ;;
esac

case "$MERCADO_PAGO_ACCESS_TOKEN" in
  APP_USR-*) ;;
  *) fail "MERCADO_PAGO_ACCESS_TOKEN deve ser uma credencial produtiva APP_USR em producao." ;;
esac

case "$DATABASE_URL" in
  mysql://root:*@evolution_db:3306/"$DB_NAME") ;;
  *) fail "DATABASE_URL deve apontar para root@evolution_db:3306/$DB_NAME." ;;
esac

if grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" | cut -d= -f2- | grep -Eiq 'troque|change_me|seudominio|seu_dominio|placeholder|root_pass|agendaflow_token'; then
  fail "$ENV_FILE ainda contem placeholder ou valor fraco conhecido."
fi

if [ -z "${CERTBOT_EMAIL:-}" ]; then
  warn "CERTBOT_EMAIL esta vazio. O deploy sobe em HTTP, mas enable_https.sh vai falhar ate preencher esse e-mail."
else
  case "$CERTBOT_EMAIL" in
    *@*.*) ;;
    *) fail "CERTBOT_EMAIL nao parece ser um e-mail valido." ;;
  esac
fi

duplicates="$(grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" | cut -d= -f1 | sort | uniq -d | tr '\n' ' ')"
[ -z "$duplicates" ] || fail "Chaves duplicadas no $ENV_FILE: $duplicates"

echo "OK: $ENV_FILE valido para Docker/Hostinger."
