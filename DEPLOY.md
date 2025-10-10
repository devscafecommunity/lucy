# 🚀 Lucy Bot - Guia Completo de Deploy

## 📋 Índice

- [Pré-requisitos](#-pré-requisitos)
- [Deploy Rápido](#-deploy-rápido)
- [Configuração Detalhada](#-configuração-detalhada)
- [Deploy em Produção](#-deploy-em-produção)
- [Monitoramento](#-monitoramento)
- [Troubleshooting](#-troubleshooting)
- [Backup e Restauração](#-backup-e-restauração)

## ⚡ Pré-requisitos

### 🐳 Docker
- **Docker Desktop** (Windows/Mac) ou **Docker Engine** (Linux)
- **Docker Compose** v2.0+

### 🔑 Credenciais Discord
1. Acesse [Discord Developer Portal](https://discord.com/developers/applications)
2. Crie uma nova aplicação
3. Vá em **Bot** → **Token** (copie o token)
4. Anote o **Application ID** (Client ID)

### 💾 Sistema
- **4GB RAM** mínimo (8GB recomendado para produção)
- **10GB** de espaço em disco
- **Portas livres**: 5432 (PostgreSQL), 3001 (API)

## 🚀 Deploy Rápido

### 1️⃣ Clone e Configure

```bash
# Clone o repositório
git clone https://github.com/devscafecommunity/lucy.git
cd lucy

# Copie o arquivo de configuração
cp .env.example .env
```

### 2️⃣ Configure Variáveis Essenciais

Edite o arquivo `.env`:

```env
DISCORD_TOKEN=seu_token_aqui
CLIENT_ID=seu_client_id_aqui
GUILD_ID=seu_guild_id_aqui
POSTGRES_PASSWORD=senha_forte_123
```

### 3️⃣ Deploy Automático

**Windows:**
```cmd
deploy.bat development
```

**Linux/Mac:**
```bash
chmod +x deploy.sh
./deploy.sh development
```

### 4️⃣ Verificar

- Bot online no Discord ✅
- Painel admin em http://localhost:3001 ✅

## ⚙️ Configuração Detalhada

### 📝 Variáveis de Ambiente

#### Essenciais
```env
# Discord Bot
DISCORD_TOKEN=MTEzODk4NjM2MjU2NjEwMzEwMA.GP__jk.xxx
CLIENT_ID=1138986362566103100
GUILD_ID=1043678401413795850

# Banco de Dados
POSTGRES_PASSWORD=senha_muito_forte_para_producao
DATABASE_URL=postgresql://lucy:senha_muito_forte_para_producao@postgres:5432/lucydb
```

#### Opcionais
```env
# Bot Personalização
PREFIX=l~
NODE_ENV=production

# Painel Admin
ENABLE_ADMIN_PANEL=true
API_PORT=3001

# Recursos (Produção)
POSTGRES_DATA_PATH=./data/postgres
```

### 🐳 Configurações Docker

#### Desenvolvimento
- Arquivo: `docker-compose.yml`
- Healthchecks básicos
- Rebuild automático
- Logs detalhados

#### Produção
- Arquivo: `docker-compose.prod.yml`
- Multi-stage build otimizado
- Usuário não-root
- Limites de recursos
- Logs rotativos
- Rede isolada

## 🏭 Deploy em Produção

### 1️⃣ Configuração de Produção

```bash
# Copie configurações de produção
cp .env.production .env

# Edite as variáveis de produção
nano .env
```

### 2️⃣ Deploy Seguro

```bash
# Linux/Mac
./deploy.sh production

# Windows
deploy.bat production
```

### 3️⃣ Configurações Adicionais

#### 🔒 Nginx (Proxy Reverso)
```nginx
server {
    listen 80;
    server_name seu-dominio.com;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 🔥 Firewall
```bash
# Permitir apenas portas necessárias
ufw allow ssh
ufw allow 80
ufw allow 443
ufw deny 3001  # API apenas local
ufw deny 5432  # Banco apenas local
ufw enable
```

### 4️⃣ SSL/HTTPS
```bash
# Certbot (Let's Encrypt)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d seu-dominio.com
```

## 📊 Monitoramento

### 🏥 Health Checks

```bash
# Status geral
curl http://localhost:3001/api/health

# Status do bot
curl http://localhost:3001/api/status

# Logs em tempo real
docker-compose -f docker-compose.prod.yml logs -f bot
```

### 📈 Métricas

#### Container Status
```bash
docker-compose -f docker-compose.prod.yml ps
docker stats lucy-bot-prod lucy-postgres-prod
```

#### Recursos do Sistema
```bash
# Uso de CPU/Memória
docker exec lucy-bot-prod node -e "
  console.log('Memory:', process.memoryUsage());
  console.log('Uptime:', process.uptime());
"
```

### 🔔 Alertas (Opcional)

#### Monitoramento com cron
```bash
# Adicione ao crontab
*/5 * * * * curl -f http://localhost:3001/api/health || echo "Lucy Bot DOWN!" | mail admin@exemplo.com
```

## 🛠️ Troubleshooting

### ❌ Problemas Comuns

#### Bot não conecta
```bash
# Verificar token
docker-compose logs bot | grep -i token

# Verificar conexão com Discord
docker exec lucy-bot-prod node -e "console.log(process.env.DISCORD_TOKEN)"
```

#### Banco não conecta
```bash
# Status do PostgreSQL
docker-compose ps postgres

# Logs do banco
docker-compose logs postgres

# Teste de conexão
docker exec lucy-postgres-prod pg_isready -U lucy
```

#### Problemas de memória
```bash
# Verificar uso
docker stats --no-stream

# Restart do bot
docker-compose restart bot
```

### 🔧 Comandos Úteis

```bash
# Restart completo
docker-compose -f docker-compose.prod.yml restart

# Rebuild sem cache
docker-compose -f docker-compose.prod.yml build --no-cache bot

# Limpar logs
docker-compose -f docker-compose.prod.yml down
docker system prune -f

# Backup do banco
docker exec lucy-postgres-prod pg_dump -U lucy lucydb > backup-$(date +%Y%m%d).sql
```

## 💾 Backup e Restauração

### 📦 Backup Completo

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p $BACKUP_DIR

# Backup do banco
docker exec lucy-postgres-prod pg_dump -U lucy lucydb > $BACKUP_DIR/database.sql

# Backup dos dados persistentes
cp -r data/ $BACKUP_DIR/
cp .env $BACKUP_DIR/

# Compactar
tar -czf $BACKUP_DIR.tar.gz $BACKUP_DIR/
rm -rf $BACKUP_DIR/

echo "Backup criado: $BACKUP_DIR.tar.gz"
```

### 📥 Restauração

```bash
#!/bin/bash
# restore.sh

BACKUP_FILE=$1

# Extrair backup
tar -xzf $BACKUP_FILE

# Parar containers
docker-compose down

# Restaurar dados
cp -r backup_data/* data/

# Restaurar banco
docker-compose up -d postgres
sleep 10
docker exec -i lucy-postgres-prod psql -U lucy lucydb < database.sql

# Restart completo
docker-compose up -d
```

## 🎯 Resumo de Comandos

### Deploy Inicial
```bash
# Desenvolvimento
./deploy.sh development

# Produção
./deploy.sh production
```

### Operações Diárias
```bash
# Status
docker-compose ps

# Logs
docker-compose logs -f bot

# Restart
docker-compose restart bot

# Backup
./backup.sh
```

### Manutenção
```bash
# Atualizar código
git pull origin main
docker-compose build --no-cache bot
docker-compose up -d

# Limpeza
docker system prune -f
docker volume prune -f
```

---

## 🆘 Suporte

- **GitHub Issues**: [lucy/issues](https://github.com/devscafecommunity/lucy/issues)
- **Discord**: Dev's Cafe Community
- **Documentação**: [README.md](./README.md)

**Metodologia KISS: Deploy simples que funciona! 🚀**