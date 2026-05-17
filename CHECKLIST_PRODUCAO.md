# 🏁 Checklist de Produção: AgendaFlow SaaS

Este guia consolida as configurações obrigatórias para um deploy estável.

## 1. Infraestrutura (Backend NestJS)
- [x] **Bind Host:** Configurado em `app.listen(port, '0.0.0.0')` em `main.ts`.
- [x] **Dynamic Port:** Usando `process.env.PORT`.
- [x] **Build Script:** `npm run build` gerando pasta `dist/`.
- [x] **Start Prod:** `node dist/main` configurado.

## 2. Variáveis de Ambiente (.env)
- [ ] **NEXT_PUBLIC_API_URL:** (Frontend) Substituir `localhost` pelo domínio real da API.
- [ ] **BACKEND_URL:** (Backend) Deve ser a URL pública para webhooks.
- [ ] **DATABASE_URL:** Usar o IP/Host de produção do MySQL.
- [ ] **EVOLUTION_API_URL:** URL pública ou IP interno da Evolution API.

## 3. Segurança e Performance
- [ ] **JWT_SECRET:** Alterar para uma string longa e aleatória.
- [ ] **CORS:** Configuração atual está no modo "Reflect", ideal para múltiplos domínios.
- [ ] **Prisma:** Garantir `npx prisma db push` no servidor antes do start para criar o banco real.

## 4. Serviços de Fundo (Workers)
- [ ] **Redis:** Garantir que o Redis esteja acessível para o BullMQ processar os agendamentos.
- [ ] **Persistência:** Garantir que os volumes da Evolution API no Docker (`evolution_instances`) tenham backup.
