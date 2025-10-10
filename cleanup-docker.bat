@echo off
REM Script de limpeza Docker - Lucy Bot (Windows)
REM Metodologia KISS: Limpeza segura e eficiente

echo 🧹 Limpando ambiente Docker...

REM Parar todos os containers do Lucy
echo 🛑 Parando containers Lucy...
docker-compose -f docker-compose.prod.yml down >nul 2>&1
docker-compose -f docker-compose.yml down >nul 2>&1

REM Remover containers órfãos
echo 🗑️ Removendo containers órfãos...
docker container prune -f

REM Remover redes não utilizadas
echo 🌐 Limpando redes não utilizadas...
docker network prune -f

REM Remover imagens antigas do Lucy
echo 🖼️ Removendo imagens antigas do Lucy...
docker image prune -f

REM Mostrar status final
echo 📊 Status final:
docker ps -a --filter "name=lucy"
docker network ls --filter "name=lucy"

echo ✅ Limpeza concluída! Agora você pode fazer o deploy novamente.
echo 💡 Execute: .\deploy.bat production
pause