#!/bin/bash
echo "🔧 Ajustando permissões do Docker e instalando docker-compose-plugin..."
apt-get update
apt-get install -y docker-compose-plugin
chmod 666 /var/run/docker.sock
echo "✅ Pronto! Docker configurado com sucesso."
