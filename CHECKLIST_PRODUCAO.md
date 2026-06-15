# Checklist de Producao - AgendaFlow

## Obrigatorio antes de abrir para clientes
- [ ] Confirmar DNS do dominio `agenda-flow.online`
- [ ] Preencher `CERTBOT_EMAIL` no `.env`
- [ ] Rodar `./scripts/deploy_hostinger.sh`
- [ ] Rodar `./scripts/enable_https.sh`
- [ ] Validar `https://agenda-flow.online/api/health`
- [ ] Configurar webhook da Evolution API no startup do backend
- [ ] Configurar webhook do Mercado Pago:
  `https://agenda-flow.online/api/billing/webhook?token=SEU_MERCADO_PAGO_WEBHOOK_TOKEN`
- [ ] Configurar assinatura secreta do webhook Mercado Pago igual a `MERCADO_PAGO_WEBHOOK_SECRET`
- [ ] Usar token produtivo Mercado Pago `APP_USR-...`
- [ ] Garantir `MERCADO_PAGO_SANDBOX_BYPASS=false`

## Seguranca
- [x] `JWT_SECRET` forte
- [x] Senhas fortes de MySQL
- [x] Tokens separados para API e webhooks
- [x] CORS restrito a `PUBLIC_BASE_URL` no Docker de producao
- [x] Nginx com headers basicos de seguranca em HTTPS
- [ ] Rotacionar chaves que ja foram expostas fora do servidor, se aplicavel

## Operacao
- [x] Dados persistidos em volumes Docker
- [x] Migrations Prisma aplicadas automaticamente no start do backend
- [x] Certbot configurado por volume compartilhado
- [ ] Agendar renovacao mensal ou semanal:
  `cd /caminho/do/projeto && ./scripts/renew_https.sh`
