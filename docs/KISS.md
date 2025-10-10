# Lucy Bot - Metodologia KISS 🤖

Este projeto segue a metodologia **KISS (Keep It Simple, Stupid)** para evitar over-engineering.

## 🎯 Filosofia KISS Aplicada

- **Um arquivo principal**: `index.js` contém toda a lógica core
- **Docker simplificado**: Apenas PostgreSQL + Bot
- **Comandos opcionais**: Pasta `commands/` para extensibilidade mínima
- **Zero Kubernetes**: Removido toda complexidade desnecessária
- **Dependencies mínimas**: Apenas o essencial para funcionar

## 🚀 Quick Start

```bash
# Instalar dependências
npm install

# Configurar database
npx prisma generate
npx prisma migrate dev --name init

# Rodar bot
npm start

# ou usar script de dev (Windows)
dev.bat
```

## 📝 Comandos Disponíveis

### Built-in (no index.js):
- `l~ping` - Pong!
- `l~help` - Lista comandos
- `l~info` - Info do bot
- `l~user @user` - Info do usuário
- `l~stats` - Stats do servidor
- `l~whoami` - Seus dados

### Externos (pasta commands/):
- `l~avatar @user` - Avatar do usuário
- `l~servidor` - Info do servidor
- `l~clear N` - Deletar N mensagens

## 🔧 Estrutura KISS

```
lucy/
├── index.js              # ⭐ Arquivo principal ultra-limpo
├── handlers/             # 🔧 Handlers essenciais
│   ├── commands.js       # - Sistema de comandos
│   └── events.js         # - Sistema de eventos
├── events/               # ⚡ Eventos separados
│   ├── ready.js          # - Bot iniciado
│   └── messageCreate.js  # - Processamento de mensagens
├── commands/             # 📦 Comandos do bot
│   ├── builtin.js        # - Comandos essenciais
│   ├── avatar.js         # - Comandos opcionais
│   ├── clear.js          # - (podem ser removidos)
│   ├── help.js           # - sem afetar o core
│   ├── ping.js           #
│   └── servidor.js       #
├── utils/                # 🛠️ Utilitários simples
│   └── database.js       # - Funções de banco
├── package.json          # Mínimo necessário
├── docker-compose.yml    # Só PostgreSQL
├── prisma/schema.prisma  # 3 tabelas simples
└── dev.bat              # Script de desenvolvimento
```

## 🐛 Debug

O bot loga automaticamente no console e no banco:
- Comandos executados
- Usuários que usaram
- Servidores onde foi usado

## 📊 Monitoramento Minimalista

Use os comandos built-in:
- `l~stats` para ver atividade
- Logs no console
- Banco de dados para histórico

---

**Princípio KISS**: Se não é absolutamente necessário, não adicione!