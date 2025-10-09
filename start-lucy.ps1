# Script PowerShell para iniciar o Lucy Bot e Painel Administrativo
# Uso: .\start-lucy.ps1 [dev|prod|stop|status|logs|install|help]

param(
    [string]$Command = ""
)

# Funcoes de logging
function Write-Log {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')] $Message" -ForegroundColor Green
}

function Write-Error-Custom {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')] ERROR: $Message" -ForegroundColor Red
}

function Write-Warning-Custom {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')] WARNING: $Message" -ForegroundColor Yellow
}

function Write-Info {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')] INFO: $Message" -ForegroundColor Blue
}

# Logo do Lucy Bot
function Show-Logo {
    Write-Host ""
    Write-Host "+-----------------------------------------------------+" -ForegroundColor Cyan
    Write-Host "|                   LUCY BOT                          |" -ForegroundColor Cyan
    Write-Host "|              Bot Discord + Painel Admin             |" -ForegroundColor Cyan  
    Write-Host "|          Desenvolvido pela Dev's Cafe Community     |" -ForegroundColor Cyan
    Write-Host "+-----------------------------------------------------+" -ForegroundColor Cyan
    Write-Host ""
}

# Verificar Node.js
function Test-NodeJS {
    try {
        $null = node --version
        Write-Log "Node.js detectado"
        return $true
    }
    catch {
        Write-Error-Custom "Node.js nao encontrado. Instale o Node.js 16.9.0 ou superior."
        Write-Host "Download em: https://nodejs.org/" -ForegroundColor Yellow
        return $false
    }
}

# Modo desenvolvimento
function Start-Development {
    Show-Logo
    Write-Log "Iniciando Lucy Bot + Painel Administrativo (Desenvolvimento)"
    
    if (-not (Test-NodeJS)) { return }
    
    # Criar diretorio de logs
    if (-not (Test-Path "logs")) {
        New-Item -ItemType Directory -Path "logs" | Out-Null
    }
    
    Write-Info "Iniciando Bot Principal..."
    Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev > logs\bot.log 2>&1" -WindowStyle Hidden
    
    Start-Sleep -Seconds 3
    
    Write-Info "Iniciando Backend do Painel..."
    Push-Location "admin-panel\backend"
    Start-Process -FilePath "cmd" -ArgumentList "/c", "node simple-server.js > ..\..\logs\admin-backend.log 2>&1" -WindowStyle Hidden
    Pop-Location
    
    Start-Sleep -Seconds 2
    
    Write-Info "Iniciando Frontend do Painel..."
    Push-Location "admin-panel\frontend"
    Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev > ..\..\logs\admin-frontend.log 2>&1" -WindowStyle Hidden
    Pop-Location
    
    Start-Sleep -Seconds 5
    
    Write-Log "Todos os servicos iniciados!"
    Write-Host ""
    Write-Host "=====================================================" -ForegroundColor Green
    Write-Host " BOT DISCORD" -ForegroundColor White
    Write-Host "   Status: Verificar logs em logs\bot.log" -ForegroundColor Gray
    Write-Host ""
    Write-Host " PAINEL ADMINISTRATIVO" -ForegroundColor White
    Write-Host "   Frontend: http://localhost:3001" -ForegroundColor Cyan
    Write-Host "   Backend:  http://localhost:3000/api" -ForegroundColor Cyan
    Write-Host "   Login:    admin / password123" -ForegroundColor Yellow
    Write-Host ""
    Write-Host " LOGS" -ForegroundColor White
    Write-Host "   Bot:              logs\bot.log" -ForegroundColor Gray
    Write-Host "   Painel Backend:   logs\admin-backend.log" -ForegroundColor Gray
    Write-Host "   Painel Frontend:  logs\admin-frontend.log" -ForegroundColor Gray
    Write-Host "=====================================================" -ForegroundColor Green
    Write-Host ""
    Write-Log "Use '.\start-lucy.ps1 stop' para parar os servicos"
}

# Parar servicos
function Stop-Services {
    Write-Log "Parando todos os servicos do Lucy Bot..."
    
    # Parar processos Node.js
    Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
    Get-Process -Name "npm" -ErrorAction SilentlyContinue | Stop-Process -Force
    
    Write-Log "Todos os servicos parados"
}

# Mostrar status
function Show-Status {
    Write-Log "Status dos servicos Lucy Bot:"
    
    $nodeProcesses = Get-Process -Name "node" -ErrorAction SilentlyContinue
    if ($nodeProcesses) {
        Write-Log "Processos Node.js: Rodando ($($nodeProcesses.Count) processo(s))"
        $nodeProcesses | ForEach-Object { 
            Write-Host "  PID: $($_.Id) - $($_.ProcessName)" -ForegroundColor Gray 
        }
    } else {
        Write-Warning-Custom "Processos Node.js: Nao encontrados"
    }
}

# Mostrar ajuda
function Show-Help {
    Show-Logo
    Write-Host "Gerenciador do Lucy Bot Discord + Painel Administrativo" -ForegroundColor Green
    Write-Host ""
    Write-Host "Uso: .\start-lucy.ps1 <comando>" -ForegroundColor Blue
    Write-Host ""
    Write-Host "Comandos disponiveis:" -ForegroundColor Yellow
    Write-Host "  dev      - Iniciar em modo desenvolvimento (bot + painel)" -ForegroundColor Cyan
    Write-Host "  stop     - Parar todos os servicos" -ForegroundColor Cyan
    Write-Host "  status   - Mostrar status de todos os servicos" -ForegroundColor Cyan
    Write-Host "  help     - Mostrar esta ajuda" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Exemplos:" -ForegroundColor Yellow
    Write-Host "  .\start-lucy.ps1 dev                    # Iniciar tudo em desenvolvimento" -ForegroundColor Gray
    Write-Host "  .\start-lucy.ps1 stop                   # Parar todos os servicos" -ForegroundColor Gray
    Write-Host "  .\start-lucy.ps1 status                 # Ver status de tudo" -ForegroundColor Gray
    Write-Host ""
    Write-Host "URLs de Acesso:" -ForegroundColor Green
    Write-Host "  Painel Admin:  http://localhost:3001" -ForegroundColor Cyan
    Write-Host "  API Backend:   http://localhost:3000/api" -ForegroundColor Cyan
    Write-Host "  Login Painel:  admin / password123" -ForegroundColor Yellow
    Write-Host ""
}

# Main - Processar argumentos
switch ($Command.ToLower()) {
    "" { Show-Help }
    "dev" { Start-Development }
    "stop" { Stop-Services }
    "status" { Show-Status }
    "help" { Show-Help }
    "-h" { Show-Help }
    "--help" { Show-Help }
    default { 
        Write-Error-Custom "Comando desconhecido: $Command"
        Show-Help
    }
}