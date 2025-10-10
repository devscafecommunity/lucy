#!/bin/bash
# Script de Deploy Automático - Lucy Bot
# Metodologia KISS: Deploy simples e eficiente

set -e  # Para na primeira falha

echo "🚀 Iniciando deploy do Lucy Bot..."

# Configurações
ENV=${1:-production}
COMPOSE_FILE=""

if [ "$ENV" = "production" ]; then
    COMPOSE_FILE="docker-compose.prod.yml"
    echo "📦 Deploy em PRODUÇÃO"
elif [ "$ENV" = "development" ]; then
    COMPOSE_FILE="docker-compose.yml"
    echo "🔧 Deploy em DESENVOLVIMENTO"
else
    echo "❌ Ambiente inválido. Use: production ou development"
    exit 1
fi

# Verificar se .env existe
if [ ! -f .env ]; then
    echo "❌ Arquivo .env não encontrado!"
    echo "💡 Copie .env.example para .env e configure suas variáveis"
    exit 1
fi

# Verificar variáveis essenciais
source .env
if [ -z "$DISCORD_TOKEN" ]; then
    echo "❌ DISCORD_TOKEN não configurado no .env"
    exit 1
fi

if [ -z "$POSTGRES_PASSWORD" ] && [ "$ENV" = "production" ]; then
    echo "❌ POSTGRES_PASSWORD obrigatório em produção"
    exit 1
fi

echo "✅ Configurações verificadas"

# Criar diretórios necessários
echo "📁 Criando diretórios..."
mkdir -p logs
mkdir -p data/postgres
mkdir -p docker/postgres/init

# Build da imagem
echo "🏗️ Fazendo build da aplicação..."
if [ "$ENV" = "production" ]; then
    docker-compose -f $COMPOSE_FILE build --no-cache bot
else
    docker-compose -f $COMPOSE_FILE build bot
fi

# Parar containers existentes
echo "🛑 Parando containers existentes..."
docker-compose -f $COMPOSE_FILE down || true

# Iniciar banco primeiro
echo "🗄️ Iniciando banco de dados..."
docker-compose -f $COMPOSE_FILE up -d postgres

# Aguardar banco ficar pronto
echo "⏳ Aguardando banco de dados..."
sleep 10

# Executar migrações
echo "🔄 Executando migrações do banco..."
docker-compose -f $COMPOSE_FILE run --rm bot npx prisma migrate deploy

# Iniciar todos os serviços
echo "🎯 Iniciando todos os serviços..."
docker-compose -f $COMPOSE_FILE up -d

# Verificar status
echo "🔍 Verificando status dos containers..."
sleep 5
docker-compose -f $COMPOSE_FILE ps

# Mostrar logs iniciais
echo "📋 Logs iniciais do bot:"
docker-compose -f $COMPOSE_FILE logs --tail=20 bot

echo "✅ Deploy concluído!"
echo ""
echo "📊 Comandos úteis:"
echo "  docker-compose -f $COMPOSE_FILE logs -f bot     # Ver logs em tempo real"
echo "  docker-compose -f $COMPOSE_FILE ps              # Status dos containers"
echo "  docker-compose -f $COMPOSE_FILE down            # Parar tudo"
echo "  docker-compose -f $COMPOSE_FILE restart bot     # Reiniciar apenas o bot"

if [ "$ENV" = "production" ]; then
    echo ""
    echo "🌐 Painel Admin: http://localhost:3050"
    echo "🔒 Certifique-se de configurar um proxy reverso (nginx) para produção!"
fi