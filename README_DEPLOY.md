# Guia de Deploy - AgendaFlow (Hostinger VPS)

Este guia orienta como realizar o deploy do sistema AgendaFlow em uma VPS Linux utilizando Docker.

## 1. Requisitos Próximos
- VPS Linux (Ubuntu 22.04 recomendado) com Docker e Docker Compose instalados.
- Domínio apontado para o IP da VPS (registros A).

## 2. Preparação na VPS

### Clonar o Repositório
```bash
git clone https://github.com/gilmar42/agendaInteligente.git
cd agendaInteligente
```

### Configurar Variáveis de Ambiente
Crie o arquivo `.env` baseado no exemplo:
```bash
cp .env.prod.example .env
nano .env
```
*Preencha todos os campos, especialmente `DOMAIN`, `DB_ROOT_PASSWORD` e `MERCADO_PAGO_ACCESS_TOKEN`.*

## 3. Deploy com Docker

Execute o comando para subir todos os serviços:
```bash
sudo docker compose -f docker-compose.prod.yml up -d --build
```

## 4. Configuração de SSL (HTTPS)
Para habilitar o HTTPS, recomendamos o uso do Certbot. Como o Nginx já está configurado para mapear os volumes do Certbot:

```bash
sudo apt-get update
sudo apt-get install certbot
sudo certbot certonly --webroot -w ./certbot/www -d seu-dominio.com
```

*Após gerar os certificados, você precisará atualizar o `nginx/nginx.conf` para apontar para os arquivos `.pem` gerados e reiniciar o container nginx.*

## 5. Manutenção e Logs
- **Ver logs**: `sudo docker compose -f docker-compose.prod.yml logs -f`
- **Parar sistema**: `sudo docker compose -f docker-compose.prod.yml down`
- **Atualizar sistema**: `git pull && sudo docker compose -f docker-compose.prod.yml up -d --build`

---
### Dica Hostinger
Se estiver usando o painel da Hostinger, você pode subir o arquivo `docker-compose.prod.yml` diretamente no gerenciador de Docker da VPS para facilitar o gerenciamento visual dos containers.
