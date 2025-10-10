# Lucy Bot - Tabelas do Banco de Dados 🗄️

## 📊 Tabelas Criadas (Metodologia KISS)

### 🔧 Tabelas Essenciais (Core)

#### 👥 `users`
- **Propósito**: Dados básicos dos usuários
- **Campos**: id, username, discriminator, avatar, timestamps
- **Uso**: Comandos de perfil, estatísticas

#### 🏰 `guilds`
- **Propósito**: Dados básicos dos servidores
- **Campos**: id, name, prefix, timestamps
- **Uso**: Configurações por servidor

#### 📝 `command_logs`
- **Propósito**: Log de comandos executados
- **Campos**: id, userId, guildId, command, timestamp
- **Uso**: Estatísticas, debugging

### 🛡️ Moderação

#### ⚠️ `warnings`
- **Propósito**: Sistema de avisos/warns
- **Campos**: id, userId, guildId, moderatorId, reason, timestamp
- **Comandos**: `l~warn`, `l~warnings`

#### 📋 `temp_messages`
- **Propósito**: Mensagens temporárias (auto-delete)
- **Campos**: id, messageId, channelId, guildId, deleteAt, timestamp
- **Uso**: Mensagens que se autodeletam

### 💰 Economia

#### 🪙 `economy`
- **Propósito**: Sistema de moedas virtuais
- **Campos**: id, userId, guildId, coins, daily, weekly, timestamps
- **Comandos**: `l~coins`, `l~daily`

#### 🎯 `user_levels`
- **Propósito**: Sistema de XP e níveis
- **Campos**: id, userId, guildId, xp, level, messages, lastXp, timestamps
- **Uso**: Gamificação simples

### ⚙️ Configurações

#### 🔧 `guild_configs`
- **Propósito**: Configurações por servidor
- **Campos**: guildId, welcomeChannel, modLogChannel, autoRole, prefix, enables
- **Comandos**: `l~config`

## 🎮 Comandos Disponíveis

### 🛡️ Moderação:
- `l~warn @user razão` - Dar aviso
- `l~warnings @user` - Ver avisos
- `l~clear N` - Deletar mensagens

### 💰 Economia:
- `l~coins @user` - Ver moedas
- `l~daily` - Coletar daily (100 moedas)

### ⚙️ Configuração:
- `l~config` - Ver configurações
- `l~config prefix !` - Alterar prefixo
- `l~config welcome #canal` - Canal de boas-vindas
- `l~config modlog #canal` - Canal de logs

## 🎯 Princípios KISS Mantidos:

- ✅ **Tabelas simples**: Apenas campos essenciais
- ✅ **Relacionamentos mínimos**: Sem FKs complexas
- ✅ **Índices básicos**: Apenas o necessário para performance
- ✅ **Comandos diretos**: Sem abstrações complicadas
- ✅ **Imports locais**: Prisma importado onde necessário
- ✅ **Erro-handling simples**: Não quebra o bot se DB falhar

## 📈 Estatísticas Disponíveis:

- Total de usuários únicos
- Total de servidores
- Comandos executados (últimas 24h)
- Avisos dados por servidor
- Moedas em circulação
- Ranking de usuários mais ativos

---

**Resultado**: Sistema completo mas **simples** para moderação, economia e configuração! 🎯