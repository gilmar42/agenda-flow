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
  - antes do SSL: `http://app.seudominio.com`
  - depois do SSL: `https://app.seudominio.com`
  - IP: `http://SEU_IP`
  - não use `http://seu_dominio_ou_ip`; substitua pelo domínio/IP real
- `DOMAIN`: domínio sem protocolo, ex: `app.seudominio.com`
- `CERTBOT_EMAIL`: e-mail para emissão do certificado Let's Encrypt
- `NEXT_BUILD_ID`: um identificador único por deploy, ex: hash do commit ou data/hora
- `DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET`
- tokens da Evolution e Mercado Pago

## 3. Subir a stack
```bash
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build
```

O backend executa `prisma migrate deploy` ao iniciar. Isso cria a tabela `Appointment` e as demais tabelas do Prisma quando o banco ainda não foi migrado.

O frontend usa `/api` em produção, então as chamadas saem pela mesma origem do site e passam pelo Nginx. Isso evita CORS e mixed content quando o site está em HTTPS.

## 4. Ativar HTTPS
Com o DNS do domínio já apontado para a VPS e a porta 80 acessível:

```bash
chmod +x scripts/enable_https.sh
set -a && . ./.env && set +a
./scripts/enable_https.sh
```

Depois que o script concluir, altere `PUBLIC_BASE_URL` no `.env` para `https://SEU_DOMINIO` e recrie frontend/backend:

```bash
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build frontend backend nginx
```

## 5. Validar
- Frontend: `http://SEU_DOMINIO_OU_IP`
- Frontend com SSL: `https://SEU_DOMINIO`
- API: `http://SEU_DOMINIO_OU_IP/api/health`
- API com SSL: `https://SEU_DOMINIO/api/health`

Para conferir a tabela de agendamentos:

```bash
docker compose -f docker-compose.hostinger.yml exec evolution_db \
  mysql -uroot -p"$DB_ROOT_PASSWORD" "$DB_NAME" -e "SHOW TABLES LIKE 'Appointment';"
```

## 6. Produção real x Sandbox
No `.env`:
- Produção real:
  - `WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED=false`
  - `MERCADO_PAGO_SANDBOX_BYPASS=false`
- Homologação/sandbox:
  - `WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED=true`
  - `MERCADO_PAGO_SANDBOX_BYPASS=true`

## 7. Operação
- Logs: `docker compose -f docker-compose.hostinger.yml logs -f`
- Reiniciar: `docker compose -f docker-compose.hostinger.yml restart`
- Atualizar:
```bash
git pull
export NEXT_BUILD_ID=$(git rev-parse --short HEAD)
docker compose -f docker-compose.hostinger.yml --env-file .env up -d --build
```

Ao usar mais de um deploy/replica, mantenha o mesmo `NEXT_BUILD_ID` para todos os containers gerados a partir do mesmo commit. Isso evita mismatch entre o HTML servido e os assets `/_next/static` do Next.js.
