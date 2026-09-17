# Guia de Deploy - AgendaFlow na Hostinger VPS com Docker

> Este projeto deve ser publicado em uma **VPS** usando Docker Compose. Não use a opção de deploy de aplicação por **Nixpacks** do hPanel: ela tenta executar `npm run build` no diretório raiz como se este fosse um único serviço e não inicia a stack obrigatória (MySQL, Redis, Evolution API e Nginx).

O frontend usa Webpack no build de produção para evitar a restrição de criação de processos/portas do Turbopack em alguns builders Docker/Nixpacks. É necessário Node.js 20.9 ou superior.

Este guia usa o arquivo dedicado `docker-compose.hostinger.yml`.

## 1. Requisitos
- VPS Linux com Docker + Docker Compose.
- Domínio apontado para a VPS (ou acesso por IP).

## 2. Preparação
```bash
git clone https://github.com/gilmar42/agendaInteligente.git
cd agendaInteligente
nano .env
```

No `.env`, preencha principalmente:
- `PUBLIC_BASE_URL=https://agenda-flow.online`
- `DOMAIN`: domínio sem protocolo, ex: `app.seudominio.com`
- `CERTBOT_EMAIL`: e-mail para emissão do certificado Let's Encrypt
- `NEXT_BUILD_ID`: um identificador único por deploy, ex: data/hora ou hash do commit
- `DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET`, `EVOLUTION_API_TOKEN`, `EVOLUTION_WEBHOOK_TOKEN`, `EVOLUTION_WEBHOOK_SECRET`
- `MERCADO_PAGO_ACCESS_TOKEN` produtivo iniciado por `APP_USR-`, `MERCADO_PAGO_WEBHOOK_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET`

Antes de subir, aponte o DNS do domínio para o IP da VPS Hostinger:
- registro `A` para `agenda-flow.online`
- opcional: registro `A` para `www.agenda-flow.online`

## 3. Subir a stack
```bash
chmod +x scripts/check_production_env.sh scripts/deploy_hostinger.sh scripts/enable_https.sh scripts/renew_https.sh
./scripts/check_production_env.sh
./scripts/deploy_hostinger.sh
```

O backend sincroniza o schema com `prisma db push` ao iniciar. O banco é compartilhado com a Evolution API, que mantém suas próprias migrations; executar `prisma migrate deploy` nesse banco tentaria reaplicar tabelas da Evolution e poderia derrubar o backend.

O frontend usa `/api` em produção, então as chamadas saem pela mesma origem do site e passam pelo Nginx. Isso evita CORS e mixed content quando o site está em HTTPS.

O proxy interno do Next (`INTERNAL_API_URL=http://backend:3001`) também é
passado como argumento de *build* pelo Docker Compose. Ele não deve ser
removido nem configurado como `localhost`: os rewrites do Next são definidos
durante a compilação e `localhost` apontaria para o container do frontend,
causando erro 500 em `/api/auth/register`, login e health check.

## 4. Ativar HTTPS
Com o DNS do domínio já apontado para a VPS e a porta 80 acessível:

```bash
set -a && . ./.env && set +a
./scripts/enable_https.sh
```

Depois que o script concluir, recrie os containers para garantir que frontend/backend usam a URL HTTPS:

```bash
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build frontend backend nginx
```

Para renovar certificados manualmente:

```bash
./scripts/renew_https.sh
```

## 5. Validar
- Frontend: `http://SEU_DOMINIO_OU_IP`
- Frontend com SSL: `https://SEU_DOMINIO`
- API: `http://SEU_DOMINIO/api/health`
- API com SSL: `https://SEU_DOMINIO/api/health`
- Nginx: `https://SEU_DOMINIO/health`

Para conferir a tabela de agendamentos:

```bash
docker compose -f docker-compose.hostinger.yml exec evolution_db \
  mysql -uroot -p"$DB_ROOT_PASSWORD" "$DB_NAME" -e "SHOW TABLES LIKE 'Appointment';"
```

Uma resposta `text/html` em `https://SEU_DOMINIO/api/health` indica que o
dominio esta encaminhando `/api` ao frontend. Refaça o deploy da stack para
aplicar o proxy da API e confirme que a resposta possui `content-type:
application/json`.

## 6. Produção real
No `.env`, mantenha `WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED=false`.

O checkout de planos sempre usa a API real do Mercado Pago. Não há bypass de assinatura simulada em produção.

Para Mercado Pago em produção:
- `MERCADO_PAGO_SANDBOX_BYPASS=false`
- `MERCADO_PAGO_ACCESS_TOKEN` deve ser credencial produtiva `APP_USR-...`
- `APP_URL` deve ser `https://SEU_DOMINIO`
- `BACKEND_URL` deve ser `https://SEU_DOMINIO/api`
- Webhook no painel: `https://SEU_DOMINIO/api/billing/webhook?token=SEU_MERCADO_PAGO_WEBHOOK_TOKEN`
- Configure a assinatura secreta do webhook no painel e copie o mesmo valor para `MERCADO_PAGO_WEBHOOK_SECRET`

## 7. Operação
- Logs: `docker compose -f docker-compose.hostinger.yml logs -f`
- Reiniciar: `docker compose -f docker-compose.hostinger.yml restart`
- Status: `docker compose -f docker-compose.hostinger.yml --env-file .env ps`
- Atualizar:
```bash
git pull
export NEXT_BUILD_ID=$(git rev-parse --short HEAD)
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build
```

Ao usar mais de um deploy/replica, mantenha o mesmo `NEXT_BUILD_ID` para todos os containers gerados a partir do mesmo commit. Isso evita mismatch entre o HTML servido e os assets `/_next/static` do Next.js.
