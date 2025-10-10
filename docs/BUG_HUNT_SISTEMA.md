# 🧠 Bug Hunt — Sistema de Caça ao Bug Colaborativo

## 🎯 Visão Geral

O **Bug Hunt** é um sistema de colaboração onde os usuários trabalham em equipe para corrigir código JavaScript bugado. O sistema executa automaticamente à meia-noite, distribui XP baseado na participação e no sucesso do grupo.

---

## 🎮 Como Funciona

### 📅 **Ciclo do Desafio**

1. **🚨 Início**: Bot cria um desafio com código bugado
2. **🔧 Colaboração**: Usuários enviam correções durante o dia
3. **⏰ Execução**: À meia-noite, código é executado automaticamente
4. **🎁 Recompensas**: XP distribuído baseado no resultado
5. **🔄 Renovação**: Novo desafio criado automaticamente

### ⏰ **Cronograma Automático**

| Horário | Ação |
|---------|------|
| **00:00** | Execução automática + Início de novo desafio |
| **22:00** | Lembrete de 2 horas antes da execução |
| **A cada 30min** | Verificação de status (futuro) |

---

## 🎮 Comandos Disponíveis

### 🧠 **l~bughunt**
Mostra o desafio atual com código, dicas e status.

**Exemplo de uso:**
```
l~bughunt
```

**Saída:**
- 📝 Código atual com numeração de linhas
- 💡 Dicas para correção
- ⏰ Tempo restante até execução
- 📊 Número de modificações já feitas

---

### 🔧 **l~bughunt fix `<linha>` `<código>`**
Envia uma correção para uma linha específica.

**Exemplo de uso:**
```
l~bughunt fix 2 if (b === 0) return "Erro!";
```

**Limitações:**
- ⏰ **1 modificação por hora** por usuário
- 📏 **Máximo 200 caracteres** por correção
- 🔒 **Whitelist de caracteres** por segurança

---

### 📊 **l~bughunt status**
Mostra o código atual com todas as modificações aplicadas.

**Exemplo de uso:**
```
l~bughunt status
```

**Saída:**
- 📝 Código numerado com modificações
- 🔄 Histórico das últimas modificações
- 👥 Quem fez cada modificação

---

### 🏆 **l~bughunt rank**
Ranking dos participantes mais ativos.

**Exemplo de uso:**
```
l~bughunt rank
```

**Critérios:**
- 🥇 Número de modificações totais
- 🎯 XP ganho em desafios bem-sucedidos

---

### 🔧 **l~bughunt admin** (Admin apenas)
Controles administrativos do sistema.

**Subcomandos:**
- `l~bughunt admin start` - Iniciar novo desafio
- `l~bughunt admin end` - Finalizar desafio atual
- `l~bughunt admin reset` - Resetar sistema

---

## 🎁 Sistema de Recompensas XP

### 💰 **Distribuição Automática**

| Ação | XP Ganho |
|------|----------|
| **Participar** | +10 XP base |
| **Código funcionou** | +50 XP bônus |
| **Por modificação** | +5 XP (máx 25) |

### 🏆 **Exemplo de Recompensa**

Usuário que fez 3 modificações em desafio bem-sucedido:
```
10 (base) + 50 (sucesso) + 15 (3 × 5) = 75 XP
```

---

## 🛡️ Segurança

### 🔒 **Execução Segura**
- **isolated-vm**: Sandbox isolado com limite de memória
- **Timeout**: 5 segundos máximo de execução
- **Sem I/O**: Código não pode acessar sistema de arquivos

### 🚫 **Validações**
- **Whitelist de caracteres**: `[a-zA-Z0-9(){}=+\-*/.;,<>\s'"_$[\]!&|?:]+`
- **Limite de tamanho**: 200 caracteres por correção
- **Cooldown**: 1 hora entre modificações

---

## 🧩 Desafios Disponíveis

### 1. **Divisão Segura**
```javascript
function divide(a, b) {
  return a / b;
}
console.log(divide(10, 0));
```
**Objetivo:** Evitar divisão por zero

### 2. **Array Seguro**
```javascript
function getItem(arr, index) {
  return arr[index].toUpperCase();
}
console.log(getItem(['a', 'b'], 5));
```
**Objetivo:** Tratar índices inexistentes

### 3. **Loop Infinito**
```javascript
let i = 0;
while (i < 10) {
  console.log(i);
}
console.log("Fim!");
```
**Objetivo:** Adicionar incremento no loop

### 4. **Null Reference**
```javascript
function getName(user) {
  return user.name.toUpperCase();
}
console.log(getName(null));
```
**Objetivo:** Validar entrada nula

### 5. **Parse Error**
```javascript
function parseData(json) {
  return JSON.parse(json).value;
}
console.log(parseData("invalid json"));
```
**Objetivo:** Tratar exceções de parsing

### 6. **Type Confusion**
```javascript
function sum(a, b) {
  return a + b;
}
console.log(sum("5", 3));
```
**Objetivo:** Converter tipos corretamente

### 7. **Memory Leak**
```javascript
function setupButton() {
  document.addEventListener('click', handler);
}
function handler() { console.log('clicked'); }
setupButton();
```
**Objetivo:** Gerenciar event listeners

### 8. **Race Condition**
```javascript
let data = null;
fetch('/api/data').then(res => data = res);
console.log(data.value);
```
**Objetivo:** Lidar com operações assíncronas

---

## 📊 Database Schema

### **bug_hunt_challenges**
```sql
CREATE TABLE bug_hunt_challenges (
  id SERIAL PRIMARY KEY,
  guild_id VARCHAR(20) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  base_code TEXT NOT NULL,
  current_code TEXT NOT NULL,
  expected_output TEXT,
  hints TEXT,
  deadline TIMESTAMP,
  success BOOLEAN DEFAULT NULL,
  result_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  ended_at TIMESTAMP DEFAULT NULL
);
```

### **bug_hunt_modifications**
```sql
CREATE TABLE bug_hunt_modifications (
  id SERIAL PRIMARY KEY,
  challenge_id INTEGER REFERENCES bug_hunt_challenges(id),
  user_id VARCHAR(20) NOT NULL,
  guild_id VARCHAR(20) NOT NULL,
  line_number INTEGER NOT NULL,
  new_code TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🔄 Fluxo de Execução Automática

### 🌙 **À Meia-noite (00:00)**

1. **🔍 Buscar** desafios ativos que expiraram
2. **⚡ Executar** código final em sandbox seguro
3. **🎁 Distribuir** XP para participantes
4. **📝 Marcar** desafio como finalizado
5. **🚨 Criar** novo desafio automaticamente
6. **📢 Anunciar** resultado e novo desafio

### ⏰ **2 Horas Antes (22:00)**

1. **📣 Enviar** lembrete para guilds ativas
2. **📊 Mostrar** status atual do desafio
3. **💡 Incentivar** participação de última hora

---

## 🎯 Experiência do Usuário

### 📱 **Notificações Automáticas**

```
🚨 NOVO BUG HUNT AUTOMÁTICO!
Divisão Segura
Corrija o código para que ele não quebre com divisões por zero.

📝 Código Bugado:
function divide(a, b) {
  return a / b;
}
console.log(divide(10, 0));

💡 Dicas:
• Verifique divisões por zero
• Use ifs ou try/catch
• Considere retornar uma mensagem de erro

⏰ Deadline Automática: Amanhã às 00:00
Use l~bughunt fix <linha> <código> para participar!
```

### 🎉 **Resultado Automático**

```
🌙 Bug Hunt "Divisão Segura" - Resultado Automático
✅ Código executou com sucesso!
Output: Erro!

📊 Estatísticas Finais:
👥 5 participantes
🎁 375 XP distribuído total
🎉 Sucesso!

🔄 Um novo desafio será criado automaticamente!
```

---

## 🚀 Implementação Técnica

### 📦 **Dependências**
- `isolated-vm`: Execução segura de JavaScript
- `node-cron`: Agendamento automático
- `@prisma/client`: Database ORM

### 🏗️ **Arquitetura**
- **Comando Principal**: `/commands/bughunt.js`
- **Scheduler**: `/utils/bugHuntScheduler.js`
- **Integração XP**: `/utils/xpSystem.js`

### 🔧 **Configuração**
Sistema funciona automaticamente após inicialização do bot. Nenhuma configuração adicional necessária.

---

## 🎮 Gameplay Emergente

### 🤝 **Colaboração Natural**
- Usuários discutem soluções no chat antes de enviar
- Estratégias surgem naturalmente (quem foca em qual linha)
- Pressão do tempo cria urgência colaborativa

### 😈 **Sabotagem Divertida**
- Usuários podem "sabotar" (parte da diversão)
- Sistema de "reputação" baseado em sucessos passados
- Aprendizado através de tentativa e erro

### 🏆 **Competição Saudável**
- Ranking incentiva participação
- XP motiva qualidade das contribuições
- Sucessos do grupo beneficiam todos

---

## 🎯 **Status de Implementação**

✅ **Sistema de comandos completo**  
✅ **Banco de dados automatizado**  
✅ **8 desafios pré-definidos**  
✅ **Execução segura com isolated-vm**  
✅ **Agendamento automático**  
✅ **Integração com sistema XP**  
✅ **Validações de segurança**  
✅ **Cooldown por usuário**  
✅ **Notificações automáticas**  

---

**🤖 Bug Hunt — Programação colaborativa em tempo real!**