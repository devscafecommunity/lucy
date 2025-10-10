#!/bin/bash
# Script de limpeza Docker - Lucy Bot
# Metodologia KISS: Limpeza segura e eficiente

echo "🧹 Limpando ambiente Docker..."

# Parar todos os containers do Lucy
echo "🛑 Parando containers Lucy..."
docker-compose -f docker-compose.prod.yml down || true
docker-compose -f docker-compose.yml down || true

# Remover containers órfãos
echo "🗑️ Removendo containers órfãos..."
docker container prune -f

# Remover redes não utilizadas
echo "🌐 Limpando redes não utilizadas..."
docker network prune -f

# Remover imagens antigas do Lucy
echo "🖼️ Removendo imagens antigas do Lucy..."
docker image prune -f

# Mostrar status final
echo "📊 Status final:"
docker ps -a --filter "name=lucy"
docker network ls --filter "name=lucy"

echo "✅ Limpeza concluída! Agora você pode fazer o deploy novamente."
echo "💡 Execute: make prod"