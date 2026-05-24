# Guia de Deploy - AgendaFlow (Hostinger VPS)

Este guia usa o arquivo dedicado `docker-compose.hostinger.yml`.

## 1. Requisitos
- VPS Linux com Docker + Docker Compose.
- Domínio apontado para a VPS (ou acesso por IP).

## 2. Preparação
```bash
git clone https://github.com/gilmar42/agendaInteligente.git
cd agendaInteligente
cp .env.hostinger.example .env
nano .env
```

No `.env`, preencha principalmente:
- `PUBLIC_BASE_URL`:
  - domínio: `http://app.seudominio.com`
  - IP: `http://SEU_IP`
- `DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET`
- tokens da Evolution e Mercado Pago

## 3. Subir a stack
```bash
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build
```

## 4. Validar
- Frontend: `http://SEU_DOMINIO_OU_IP`
- API: `http://SEU_DOMINIO_OU_IP/api/health`

## 5. Produção real x Sandbox
No `.env`:
- Produção real:
  - `WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED=false`
  - `MERCADO_PAGO_SANDBOX_BYPASS=false`
- Homologação/sandbox:
  - `WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED=true`
  - `MERCADO_PAGO_SANDBOX_BYPASS=true`

## 6. Operação
- Logs: `docker compose -f docker-compose.hostinger.yml logs -f`
- Reiniciar: `docker compose -f docker-compose.hostinger.yml restart`
- Atualizar: `git pull && docker compose -f docker-compose.hostinger.yml up -d --build`
