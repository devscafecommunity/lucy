# 🚀 Guia de Deploy - Lucy Discord Bot

## Fluxo Recomendado para Produção

### 1️⃣ Primeira Configuração

```bash
# Inicializar banco de dados (apenas primeira vez)
make db-init
```

### 2️⃣ Deploy do Bot

```bash
# Deploy inicial do bot
make bot-deploy
```

### 3️⃣ Atualizações de Código

```bash
# Para atualizações do código (sem mexer no DB)
make bot-restart
```

## Comandos Disponíveis

### 🗄️ Gerenciamento do Banco

- `make db-init` - Inicializa PostgreSQL + migrações
- `make db-stop` - Para apenas o banco
- `make db-restart` - Reinicia apenas o banco

### 🤖 Gerenciamento do Bot

- `make bot-deploy` - Deploy do bot (requer DB rodando)
- `make bot-stop` - Para apenas o bot
- `make bot-restart` - Reinicia apenas o bot

### 🛠️ Utilitários

- `make status` - Status de todos os containers
- `make backup` - Backup do banco de dados
- `make clean` - Limpeza completa

## Vantagens do Deploy Separado

✅ **Atualizações sem downtime do DB**
✅ **Deploy granular e controlado**
✅ **Ideal para updates frequentes**
✅ **Menor risco de perda de dados**

## Troubleshooting

### Erro "PostgreSQL não está rodando"
```bash
make db-init
```

### Bot não conecta no banco
```bash
make db-restart
make bot-restart
```

### Resetar tudo
```bash
make clean
make db-init
make bot-deploy
```