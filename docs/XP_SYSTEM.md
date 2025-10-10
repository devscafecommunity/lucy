# Lucy Bot - Sistema de XP e Leveling 📊

## 🎯 Funcionalidades KISS

Sistema de XP automático e simples que recompensa usuários por participação no servidor.

### ✨ Características Principais:

#### 🔄 **XP Automático**
- **15-25 XP** por mensagem (base + aleatório)
- **Cooldown de 1 minuto** entre XP
- **Não funciona em comandos** (apenas mensagens normais)
- **System anti-spam** automático

#### 📈 **Sistema de Levels**
- **Level 1**: 100 XP
- **Level 2**: 150 XP  
- **Level 3**: 225 XP
- **Multiplicador**: 1.5x por level
- **Notificação automática** de level up

#### 🏆 **Leaderboard**
- **Top 10** usuários por servidor
- **Ranking automático** por level e XP
- **Posição do usuário** no ranking
- **Estatísticas detalhadas**

## 🎮 Comandos Disponíveis:

### 👤 **Para Usuários:**
```bash
l~level                 # Ver seu nível
l~level @usuário        # Ver nível de alguém
l~leaderboard          # Ver ranking do servidor
```

### 🛡️ **Para Administradores:**
```bash
l~xpmanage give @user 100      # Dar XP
l~xpmanage remove @user 50     # Remover XP  
l~xpmanage reset @user         # Resetar XP
l~xpmanage config              # Ver configurações
```

## 📋 Como Funciona:

### 🔍 **Ganho de XP**
1. **Envie mensagens normais** (não comandos)
2. **Ganhe 15-25 XP** por mensagem
3. **Aguarde 1 minuto** para ganhar XP novamente
4. **Receba notificação** quando subir de level

### 📊 **Cálculo de Level**
```
Level 1: 100 XP
Level 2: 150 XP (100 + 150 = 250 total)
Level 3: 225 XP (250 + 225 = 475 total)
Level 4: 337 XP (475 + 337 = 812 total)
...
```

### 🎯 **Sistema de Progresso**
- **Barra visual** de progresso
- **XP atual / XP necessário** para próximo level
- **Porcentagem** de progresso
- **Total de mensagens** enviadas

## 🎨 Interface do Usuário:

### 📊 **Comando `l~level`**
```
📊 Level de Username
Level 5 • 1,250 XP total

📈 Progresso para Level 6
██████████░░░░░░░░░░ 50%
250/500 XP

💬 Mensagens: 123
⚡ XP para próximo: 250
🎯 Rank no servidor: #5
```

### 🏆 **Comando `l~leaderboard`**
```
🏆 Leaderboard de Níveis

🥇 1. Username1
   Level 10 • 5,000 XP • 456 msgs

🥈 2. Username2  
   Level 8 • 3,200 XP • 234 msgs

🥉 3. Username3
   Level 7 • 2,100 XP • 198 msgs

📍 Sua Posição: #5
👥 Total de Usuários: 15
🎯 Meta: Continue conversando!
```

## ⚙️ Configurações (KISS):

### 🎯 **Valores Padrão:**
- **XP Base**: 15 por mensagem
- **XP Aleatório**: 0-10 adicional
- **Cooldown**: 60 segundos
- **XP Level 1**: 100 XP
- **Multiplicador**: 1.5x

### 🔧 **Personalizações:**
- ✅ **XP por mensagem** configurável
- ✅ **Cooldown** ajustável  
- ✅ **Multiplicador** personalizável
- ✅ **Gerenciamento manual** de XP
- ✅ **Reset individual** ou em massa

## 🛡️ Sistema Anti-Abuse:

### 🚫 **Proteções Automáticas:**
- **Cooldown obrigatório** entre XP
- **Apenas mensagens normais** geram XP
- **Bots são ignorados** automaticamente
- **Comandos não geram XP**

### 👮 **Controles de Admin:**
- **Dar/remover XP** manualmente
- **Resetar usuários** específicos
- **Ver todas as configurações**
- **Logs automáticos** de alterações

## 📊 Estatísticas Integradas:

### 📈 **Dados Coletados:**
- **XP total** por usuário
- **Level atual** calculado automaticamente
- **Mensagens enviadas** contador
- **Última atividade** para cooldown
- **Posição no ranking** dinâmica

### 🎯 **Benefícios:**
- **Engajamento** aumentado no servidor
- **Competição saudável** entre membros
- **Reconhecimento automático** por participação
- **Sistema justo** e transparente

## 🎮 Exemplo de Uso:

### 1. **Usuário Novo:**
```
- Envia primeira mensagem → Ganha 20 XP
- Level 0 → Precisa de 100 XP para Level 1
- Barra: ████░░░░░░░░░░░░░░░░ 20%
```

### 2. **Usuário Ativo:**
```
- Level 5 com 1,250 XP total
- Próximo level em 250 XP
- #3 no leaderboard do servidor
- 89 mensagens enviadas
```

### 3. **Level Up:**
```
🎉 Level Up!
Username chegou ao Level 6!
Continue enviando mensagens para ganhar mais XP!
```

---

**Resultado**: Sistema de gamificação **simples e eficaz** que incentiva participação! 🎯

## 🎨 Metodologia KISS Aplicada:

- ✅ **Automático**: XP é dado automaticamente
- ✅ **Simples**: Regras claras e diretas
- ✅ **Visual**: Barras de progresso intuitivas
- ✅ **Justo**: Cooldown previne spam
- ✅ **Flexível**: Admins podem ajustar conforme necessário
- ✅ **Performático**: Apenas operações essenciais no banco