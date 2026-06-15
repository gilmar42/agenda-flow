# Checklist Deploy - Hostinger VPS Docker

## Infraestrutura
- [x] Docker Compose dedicado: `docker-compose.hostinger.yml`
- [x] MySQL, Redis, Evolution API, backend, frontend, Nginx e Certbot na mesma stack
- [x] Volumes persistentes para MySQL e instancias da Evolution API
- [x] Healthchecks para MySQL, Redis, backend, frontend e Nginx
- [x] Backend sem porta publica direta; acesso via Nginx em `/api`

## Ambiente
- [x] `.env` unico na raiz do projeto
- [x] Segredos fortes para JWT, banco e webhooks
- [x] `PUBLIC_BASE_URL=https://agenda-flow.online`
- [x] `DOMAIN=agenda-flow.online`
- [ ] Preencher `CERTBOT_EMAIL` antes de emitir SSL
- [ ] Conferir/rotacionar tokens reais de OpenAI e Mercado Pago no painel dos provedores
- [ ] Usar `MERCADO_PAGO_ACCESS_TOKEN` produtivo iniciado por `APP_USR-`
- [ ] Manter `MERCADO_PAGO_SANDBOX_BYPASS=false`

## Deploy
- [x] Script principal: `scripts/deploy_hostinger.sh`
- [x] Script SSL: `scripts/enable_https.sh`
- [x] Script renovacao SSL: `scripts/renew_https.sh`
- [x] Backend executa `prisma migrate deploy` ao iniciar
- [x] Frontend usa `NEXT_PUBLIC_API_URL=/api`

## Validacao no servidor
- [ ] DNS `A` de `agenda-flow.online` apontando para o IP da VPS
- [ ] Portas 80 e 443 liberadas no firewall Hostinger
- [ ] `docker compose -f docker-compose.hostinger.yml --env-file .env ps`
- [ ] `https://agenda-flow.online/health`
- [ ] `https://agenda-flow.online/api/health`
- [ ] WhatsApp conectado pela tela de QR Code
- [ ] Webhook Mercado Pago apontando para `https://agenda-flow.online/api/billing/webhook?token=SEU_MERCADO_PAGO_WEBHOOK_TOKEN`
- [ ] Assinatura secreta do webhook Mercado Pago igual a `MERCADO_PAGO_WEBHOOK_SECRET`
