#!/bin/bash

# --- CONFIGURAÇÕES ---
DOMAIN=$1
if [ -z "$DOMAIN" ]; then
    echo "ERRO: Você precisa passar o seu domínio como argumento."
    echo "Exemplo: ./setup_servidor.sh meuapp.com"
    exit 1
fi

echo "🚀 Iniciando Setup do Servidor para $DOMAIN..."

# 1. Atualizar Sistema
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git certbot python3-certbot-nginx nginx

# 2. Instalar Docker
if ! command -v docker &> /dev/null; then
    echo "🐳 Instalando Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
fi

# 3. Instalar Node.js (via NVM)
if ! command -v node &> /dev/null; then
    echo "🟢 Instalando Node.js via NVM..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    nvm install --lts
fi

# 4. Configurar Nginx (Proxy Reverso)
echo "🌐 Configurando Nginx..."
sudo tee /etc/nginx/sites-available/$DOMAIN <<EOF
server {
    server_name $DOMAIN;

    # Frontend (Next.js)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

    # Backend (NestJS API) 
    location /api {
        proxy_pass http://localhost:3001/api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx

# 5. Iniciar Infraestrutura Docker
echo "⚙️  Subindo Banco de Dados e Evolution API..."
docker compose up -d

# 6. Build da Aplicação
echo "🏗️  Executando Build da Aplicação..."
npm install
npm run build

echo "✅ SETUP CONCLUÍDO!"
echo "Certifique-se de configurar seu arquivo .env com o domínio $DOMAIN"
echo "Para SSL, execute: sudo certbot --nginx -d $DOMAIN"
