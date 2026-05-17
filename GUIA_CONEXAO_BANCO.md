# Guia de Conexão com Banco de Dados - AgendaFlow

Este documento descreve as configurações de conexão para o ambiente de desenvolvimento utilizando Docker.

## 1. Credenciais do Docker (MySQL 8.0)

As configurações abaixo estão definidas no seu `docker-compose.yml`:

| Parâmetro | Valor |
| :--- | :--- |
| **Host** | `127.0.0.1` |
| **Porta** | `3306` |
| **Root Password** | `root_pass` |
| **Usuário Evolution** | `evolution` |
| **Senha Evolution** | `evolution_pass` |

## 2. Strings de Conexão (Prisma / .env)

### Backend AgendaFlow
Adicione ou verifique no seu arquivo `backend/.env`:
```env
DATABASE_URL="mysql://root:root_pass@127.0.0.1:3306/agendaflow"
```

### Evolution API
Configurado automaticamente via environment no `docker-compose.yml`:
```env
DATABASE_CONNECTION_URI=mysql://evolution:evolution_pass@evolution_db:3306/evolution_api
```

## 3. Comandos Úteis

### Criar o banco de dados manualmente (se necessário)
Se o banco `agendaflow` não existir, você pode criá-lo via terminal:
```powershell
docker exec -it evolution_db mysql -u root -p'root_pass' -e "CREATE DATABASE IF NOT EXISTS agendaflow;"
```

### Sincronizar Prisma (Migration)
No diretório `backend`:
```powershell
npx prisma db push
```
