# ✅ Checklist de Produção - AgendaFlow

## Pré-Deployment

### Frontend (Next.js)
- [ ] Verificar versão do Node.js (mínimo 18.17)
- [ ] Rodar `npm ci` (instalar dependências exatas)
- [ ] Executar `npm run build` com sucesso
- [ ] Não há erros no build output
- [ ] Testar localmente com `npm run start`
- [ ] Limpar `.next` (cache local)

### Backend (NestJS)
- [ ] Verificar conectividade com MySQL
- [ ] Verificar conectividade com Redis
- [ ] Verificar API da Evolution
- [ ] Testar JWT token generation
- [ ] Testar CORS com frontend URL
- [ ] Verificar todas as migrations rodaram

### Infraestrutura
- [ ] Docker Desktop/Engine versão compatível
- [ ] Docker Compose versão 2.0+
- [ ] Certificados SSL/TLS válidos
- [ ] DNS apontando para servidor correto
- [ ] Portas 80, 443 abertas (não bloqueadas por firewall)
- [ ] Espaço em disco suficiente (>20GB recomendado)

---

## Build & Push

### Images Docker
```bash
# Frontend
docker build -f frontend/Dockerfile \
  --build-arg NEXT_PUBLIC_API_URL=https://agenda-flow.online/api \
  -t agenda-flow-frontend:latest \
  -t agenda-flow-frontend:v1.0.0 \
  frontend/

# Backend  
docker build -f backend/Dockerfile \
  -t agenda-flow-backend:latest \
  -t agenda-flow-backend:v1.0.0 \
  backend/

# (Opcional) Push para registry
docker push seu-registry/agenda-flow-frontend:latest
docker push seu-registry/agenda-flow-backend:latest
```

---

## Ambiente & Secrets

### Arquivo .env (NUNCA commitar!)
```bash
# Copiar do exemplo e preencher valores reais
cp .env.production.example .env.production

# Valores críticos a configurar:
NODE_ENV=production
JWT_SECRET=<gerar_com_openssl>
DATABASE_URL=<seu_mysql>
REDIS_HOST=redis
ALLOWED_ORIGINS=https://agenda-flow.online
APP_URL=https://agenda-flow.online
```

### Gerar JWT_SECRET seguro
```bash
# OpenSSL (Linux/Mac)
openssl rand -base64 32

# PowerShell (Windows)
[Convert]::ToBase64String((1..32|ForEach-Object{Get-Random -Max 256}))
```

### Verificar permissões
```bash
# .env deve ter permissões restritivas
chmod 600 .env.production
chown root:root .env.production  # root only
```

---

## Deploy (Docker Compose)

### 1. Preparar servidor
```bash
# SSH para servidor
ssh user@agenda-flow.online

# Clonar/atualizar repo
git clone <repo_url> agendaflow
cd agendaflow
git checkout main
git pull origin main
```

### 2. Rodar containers
```bash
# Com arquivo .env configurado
docker-compose -f docker-compose.prod.yml up -d

# Verificar status
docker-compose ps
docker logs frontend
docker logs backend
docker logs nginx
```

### 3. Testar endpoints
```bash
# Frontend
curl -I https://agenda-flow.online
# Response: 200 OK com headers corretos

# Backend
curl -I https://agenda-flow.online/api/health
# Response: 200 OK

# Evolution
curl -I https://agenda-flow.online/evolution/
# Response: 200 OK
```

---

## Pós-Deployment

### Verificações Imediatas
- [ ] Frontend carrega em < 3s (first contentful paint)
- [ ] Sem FOUC (flash de conteúdo sem estilo)
- [ ] Sem erros em DevTools Console (F12)
- [ ] API responde com < 200ms latência
- [ ] Certificado SSL válido (🔒 na URL)
- [ ] Redirecionamento HTTP → HTTPS funcionando

### Monitoramento
```bash
# Verificar logs em tempo real
docker logs -f frontend
docker logs -f backend
docker logs -f nginx

# Procurar por erros críticos
docker logs backend 2>&1 | grep -i error
docker logs nginx 2>&1 | grep -i error

# Usar script de verificação
bash check_errors.sh https://agenda-flow.online
```

### Performance Baseline
```bash
# Google Lighthouse (requer Chrome/Chromium)
lighthouse https://agenda-flow.online --view

# Métricas esperadas:
# - Performance: ≥ 80
# - Accessibility: ≥ 90
# - Best Practices: ≥ 90
# - SEO: ≥ 90

# Ou testar com curl
curl -I https://agenda-flow.online | grep -E "Cache-Control|Server|Content-Type"
```

### Health Checks Essenciais
```bash
# 1. Frontend disponível
curl -s https://agenda-flow.online | head -20

# 2. API disponível
curl -s https://agenda-flow.online/api/health

# 3. Database conectado (teste com requisição autenticada)
curl -H "Authorization: Bearer $JWT_TOKEN" \
  https://agenda-flow.online/api/users

# 4. Evolution disponível
curl -s https://agenda-flow.online/evolution/instance
```

---

## Troubleshooting Rápido

### Erro: "Connection refused"
```bash
# Verificar se containers estão rodando
docker-compose ps

# Se não estão:
docker-compose -f docker-compose.prod.yml logs backend
```

### Erro: FOUC (flash de conteúdo sem estilo)
```bash
# Limpar cache nginx
docker exec nginx nginx -s reload

# Verificar headers
curl -I https://agenda-flow.online | grep Cache-Control
```

### Erro: "502 Bad Gateway"
```bash
# Verificar se frontend está respondendo
docker logs frontend

# Se não estiver:
docker-compose restart frontend
```

### Erro: MaxListenersExceededWarning
```bash
# Verificar arquivo main.ts (deve ter setMaxListeners)
grep -n "setMaxListeners" backend/src/main.ts

# Se não tiver, procurar por:
docker logs backend 2>&1 | grep -i maxlisteners
```

---

## Scaling & Otimização (Futuro)

- [ ] CDN para assets estáticos (_next/static/)
- [ ] Redis para session caching
- [ ] Load balancer para múltiplas instâncias
- [ ] Automated backups do MySQL
- [ ] Monitoring com Prometheus/Grafana
- [ ] Log aggregation com ELK/Loki

---

## Backup & Disaster Recovery

### Backup de dados
```bash
# MySQL dump
docker exec mysql mysqldump -uroot -p$MYSQL_ROOT_PASSWORD agendaflow \
  > backup_$(date +%Y%m%d_%H%M%S).sql

# Volume persist
docker cp mysql:/var/lib/mysql evolution_mysqldata_backup/
```

### Restore
```bash
# Do arquivo SQL
docker exec -i mysql mysql -uroot -p$MYSQL_ROOT_PASSWORD agendaflow \
  < backup_20260604_120000.sql
```

---

## Rollback Plan

```bash
# Se algo der errado:

# 1. Verificar última versão boa
git log --oneline | head -5

# 2. Fazer rollback
git revert HEAD

# 3. Reconstruir
docker-compose down
docker-compose up -d --build

# 4. Verificar
docker-compose ps
docker logs backend
```

---

## Notificações & Alertas

### Setup recomendado
- [ ] Email alerts para erro 500
- [ ] Slack integration para deploy notifications
- [ ] Uptime monitoring (UptimeRobot, StatusPage)
- [ ] Error tracking (Sentry)
- [ ] Performance monitoring (New Relic, Datadog)

---

## Documentação Final

- [ ] Atualizar README com instruções de deploy
- [ ] Documentar secrets em local seguro (1Password, AWS Secrets Manager)
- [ ] Criar runbook para operações comuns
- [ ] Treinar team em troubleshooting básico

---

**Data de Última Atualização**: 2026-06-04
**Versão de Deploy**: 2.0
**Aprovação Necessária**: DevOps Lead
