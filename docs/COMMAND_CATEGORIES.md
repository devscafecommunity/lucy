# Lucy Bot - Sistema de Categorias de Comandos 🏷️

## 🎯 Funcionalidades KISS

Sistema inteligente de categorização que **oculta comandos administrativos** do help público, mantendo a segurança e organização.

### ✨ Características Principais:

#### 🔒 **Controle de Visibilidade**
- **Comandos administrativos** ocultos para usuários normais
- **Help público** mostra apenas comandos permitidos
- **Help administrativo** mostra todos os comandos
- **Verificação automática** de permissões

#### 📂 **Categorização Automática**
- **6 categorias** bem definidas
- **Comandos organizados** por função
- **Permissões integradas** ao sistema
- **Flexibilidade** para novos comandos

## 📋 Categorias Disponíveis:

### 📝 **Comandos Básicos** (Todos)
- `ping` - Verificar latência
- `help` - Ajuda pública
- `info` - Informações do servidor  
- `user` - Dados do usuário
- `whoami` - Informações rápidas
- `stats` - Estatísticas do bot

### 🛡️ **Moderação** (Moderadores)
- `warn` - Dar avisos
- `warnings` - Ver avisos
- `clear` - Deletar mensagens
- **Requer**: `MODERATE_MEMBERS` ou `MANAGE_MESSAGES`

### 💰 **Economia** (Todos)
- `coins` - Ver moedas
- `daily` - Coletar daily

### 📊 **Sistema de Níveis** (Todos)
- `level` - Ver nível
- `leaderboard` - Ranking

### 🎮 **Diversão** (Todos)
- `avatar` - Avatar de usuário
- `servidor` - Info detalhada do servidor
- `teste` - Comando de demonstração

### 👑 **Administração** (Administradores)
- `config` - Configurações do servidor
- `helpconfig` - Gerenciar sistema de help
- `xpmanage` - Gerenciar XP
- `adminhelp` - Help completo para admins
- **Requer**: `MANAGE_GUILD`

## 🎮 Comandos Help:

### 👤 **Para Usuários Normais:**
```bash
l~help                  # Ver comandos públicos organizados
```

### 👑 **Para Administradores:**
```bash
l~help                  # Ver comandos permitidos por permissão
l~adminhelp             # Ver TODOS os comandos (modo admin)
```

## 🔧 Como Funciona:

### 🔍 **Sistema de Detecção**
1. **Comando executado** → Verifica permissões do usuário
2. **Help solicitado** → Filtra comandos por permissão
3. **Lista gerada** → Mostra apenas comandos acessíveis
4. **Organização automática** → Agrupa por categoria

### 🛡️ **Verificação de Permissões**
```javascript
// Estrutura de comando com categorias
module.exports = {
  name: 'exemplo',
  description: 'Comando de exemplo',
  category: 'admin',           // Categoria do comando
  adminOnly: true,             // Se é só para admins
  permissions: ['MANAGE_GUILD'], // Permissões necessárias
  // ...
};
```

### 📊 **Filtros Aplicados**
- **adminOnly: true** → Oculto para usuários normais
- **permissions: []** → Verifica permissões específicas
- **category** → Organiza na seção correta

## 🎨 Interface Visual:

### 👤 **Help Público** (`l~help`)
```
🤖 Lucy Bot - Comandos Disponíveis

📝 Comandos Básicos
l~ping - Verificar latência do bot
l~help - Mostrar esta ajuda
l~info - Informações do servidor
l~user - Suas informações detalhadas
l~whoami - Informações rápidas
l~stats - Estatísticas do bot

💰 Economia
l~coins - Ver suas moedas ou de outro usuário
l~daily - Receber moedas diárias (100 moedas)

📊 Sistema de Níveis
l~level - Ver seu nível ou de outro usuário
l~leaderboard - Ver ranking de níveis do servidor

🎮 Diversão
l~avatar - Mostra o avatar de um usuário
l~servidor - Informações detalhadas do servidor
l~teste - Comando de teste para demonstrar sistema dinâmico

Total: 12 comandos | Prefixo: l~
```

### 👑 **Help Administrativo** (`l~adminhelp`)
```
👑 Lucy Bot - Todos os Comandos (Admin)
Modo Administrador: Todos os comandos visíveis!

[Todas as categorias anteriores +]

🛡️ Moderação
l~warn - Dar um aviso a um usuário
l~warnings - Ver avisos de um usuário
l~clear - Remove mensagens do canal (máximo 10)

👑 Administração
l~config - Configurar o bot no servidor
l~helpconfig - Configurar categorias do sistema de help
l~xpmanage - Gerenciar XP de usuários (Admin apenas)
l~adminhelp - Ver todos os comandos incluindo os de administração

Total: 19 comandos | Prefixo: l~ | 👑 Modo Admin - Comandos restritos incluídos
```

## ⚙️ Configuração de Comandos:

### 🔧 **Propriedades Obrigatórias:**
```javascript
module.exports = {
  name: 'comando',              // Nome único
  description: 'O que faz',     // Descrição para help
  category: 'basic',            // Categoria (basic, moderation, economy, etc.)
  adminOnly: false,             // true = só admins veem
  permissions: [],              // Array de permissões Discord
  
  async execute(message, args) {
    // Lógica do comando
  }
};
```

### 📂 **Categorias Disponíveis:**
- `basic` - Comandos básicos (todos)
- `moderation` - Moderação (moderadores)
- `economy` - Sistema de economia (todos)
- `leveling` - Sistema de níveis (todos)
- `fun` - Comandos de diversão (todos)
- `admin` - Administração (administradores)

### 🛡️ **Permissões Discord:**
- `MANAGE_GUILD` - Gerenciar servidor
- `MODERATE_MEMBERS` - Moderar membros
- `MANAGE_MESSAGES` - Gerenciar mensagens
- `ADMINISTRATOR` - Administrador total

## 🎯 Benefícios:

### ✅ **Para Usuários:**
- **Help limpo** sem comandos inacessíveis
- **Organização clara** por função
- **Sem confusão** sobre o que podem usar

### ✅ **Para Moderadores:**
- **Comandos de moderação** visíveis
- **Permissões claras** para cada função
- **Acesso apropriado** por nível

### ✅ **Para Administradores:**
- **Controle total** com `adminhelp`
- **Visão completa** de todos os comandos
- **Gerenciamento fácil** de permissões

### ✅ **Para Desenvolvedores:**
- **Sistema automático** de categorização
- **Fácil adição** de novos comandos
- **Manutenção simplificada**

## 🚀 Exemplo de Uso:

### 1. **Usuário Normal executa `l~help`:**
- Vê apenas: básicos, economia, níveis, diversão
- **NÃO vê**: moderação, administração

### 2. **Moderador executa `l~help`:**
- Vê tudo do usuário normal +
- **Comandos de moderação** (warn, warnings, clear)

### 3. **Administrador executa `l~help`:**
- Vê tudo do moderador +
- **Comandos de administração** (config, xpmanage, etc.)

### 4. **Administrador executa `l~adminhelp`:**
- **Vê TODOS os comandos** sem filtros
- **Modo especial** para debug/administração

---

**Resultado**: Help **inteligente e seguro** que se adapta ao usuário! 🎯

## 🎨 Metodologia KISS Aplicada:

- ✅ **Automático**: Categorização baseada em propriedades simples
- ✅ **Seguro**: Comandos sensíveis ocultos automaticamente  
- ✅ **Flexível**: Fácil adicionar comandos e categorias
- ✅ **Intuitivo**: Help se adapta às permissões do usuário
- ✅ **Organizado**: Categorias claras e bem definidas
- ✅ **Simples**: Sistema baseado em propriedades dos comandos