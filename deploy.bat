@echo off
REM Script de Deploy Automático - Lucy Bot (Windows)
REM Metodologia KISS: Deploy simples e eficiente

setlocal enabledelayedexpansion

echo 🚀 Iniciando deploy do Lucy Bot...

REM Configurações
set ENV=%1
if "%ENV%"=="" set ENV=production

set COMPOSE_FILE=""
if "%ENV%"=="production" (
    set COMPOSE_FILE=docker-compose.prod.yml
    echo 📦 Deploy em PRODUÇÃO
) else if "%ENV%"=="development" (
    set COMPOSE_FILE=docker-compose.yml
    echo 🔧 Deploy em DESENVOLVIMENTO
) else (
    echo ❌ Ambiente inválido. Use: production ou development
    exit /b 1
)

REM Verificar se .env existe
if not exist .env (
    echo ❌ Arquivo .env não encontrado!
    echo 💡 Copie .env.example para .env e configure suas variáveis
    exit /b 1
)

REM Verificar Docker
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker não encontrado. Instale o Docker Desktop primeiro.
    exit /b 1
)

docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose não encontrado.
    exit /b 1
)

echo ✅ Configurações verificadas

REM Criar diretórios necessários
echo 📁 Criando diretórios...
if not exist logs mkdir logs
if not exist data mkdir data
if not exist data\postgres mkdir data\postgres
if not exist docker mkdir docker
if not exist docker\postgres mkdir docker\postgres
if not exist docker\postgres\init mkdir docker\postgres\init

REM Build da imagem
echo 🏗️ Fazendo build da aplicação...
if "%ENV%"=="production" (
    docker-compose -f %COMPOSE_FILE% build --no-cache bot
) else (
    docker-compose -f %COMPOSE_FILE% build bot
)

if errorlevel 1 (
    echo ❌ Erro no build da aplicação
    exit /b 1
)

REM Parar containers existentes
echo 🛑 Parando containers existentes...
docker-compose -f %COMPOSE_FILE% down

REM Iniciar banco primeiro
echo 🗄️ Iniciando banco de dados...
docker-compose -f %COMPOSE_FILE% up -d postgres

REM Aguardar banco ficar pronto
echo ⏳ Aguardando banco de dados...
timeout /t 15 /nobreak >nul

REM Executar migrações
echo 🔄 Executando migrações do banco...
docker-compose -f %COMPOSE_FILE% run --rm bot npx prisma migrate deploy

if errorlevel 1 (
    echo ❌ Erro nas migrações do banco
    exit /b 1
)

REM Iniciar todos os serviços
echo 🎯 Iniciando todos os serviços...
docker-compose -f %COMPOSE_FILE% up -d

if errorlevel 1 (
    echo ❌ Erro ao iniciar serviços
    exit /b 1
)

REM Verificar status
echo 🔍 Verificando status dos containers...
timeout /t 5 /nobreak >nul
docker-compose -f %COMPOSE_FILE% ps

REM Mostrar logs iniciais
echo 📋 Logs iniciais do bot:
docker-compose -f %COMPOSE_FILE% logs --tail=20 bot

echo.
echo ✅ Deploy concluído!
echo.
echo 📊 Comandos úteis:
echo   docker-compose -f %COMPOSE_FILE% logs -f bot     # Ver logs em tempo real
echo   docker-compose -f %COMPOSE_FILE% ps              # Status dos containers
echo   docker-compose -f %COMPOSE_FILE% down            # Parar tudo
echo   docker-compose -f %COMPOSE_FILE% restart bot     # Reiniciar apenas o bot

if "%ENV%"=="production" (
    echo.
    echo 🌐 Painel Admin: http://localhost:3050
    echo 🔒 Certifique-se de configurar um proxy reverso ^(nginx^) para produção!
)

pause