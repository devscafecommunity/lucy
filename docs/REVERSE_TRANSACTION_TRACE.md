# 🔍 Sistema de Reverse Transaction Trace - Lucy Bot

## 🎯 Funcionalidade Implementada

O comando `reverse-economy-backlog list @usuário` realiza um **trace completo e reverso** de todas as transações de um usuário, detectando automaticamente origens suspeitas e criando um relatório detalhado.

---

## 🔄 **Como Funciona o Reverse Trace**

### **1. Coleta de Dados**
```javascript
// Busca todas as transações do usuário em ordem cronológica reversa
const transactions = await prisma.economyTransaction.findMany({
  where: { userId: user.id, guildId: message.guild.id },
  orderBy: { createdAt: 'desc' }
});
```

### **2. Análise de Origem para Cada Transação**

#### **🎁 Daily Rewards**
- **Origem**: Sistema automático
- **Segurança**: ✅ Sempre seguro
- **Registro**: `type: 'daily'`

#### **🤝 Transferências Recebidas**
- **Origem**: Outro usuário
- **Verificação**: Verifica se o remetente tinha fundos suficientes
- **Suspeição**: ⚠️ Se remetente não tinha saldo nas últimas 2 movimentações

#### **🎮 Ganhos de Jogos**
- **Origem**: Sistema de jogos (hack, codegolf, bughunt)
- **Segurança**: ✅ Sempre seguro
- **Registro**: `type: 'hack_earnings', 'codegolf_win', 'bughunt_reward'`

#### **💸 Gastos/Transferências Enviadas**
- **Origem**: Saída de dinheiro
- **Tipo**: Movimento negativo
- **Registro**: `type: 'transfer_sent', 'shop_purchase'`

### **3. Detecção de Suspeições**

#### **Critérios de Suspeição:**
1. **Transferência sem remetente identificado**
2. **Remetente sem fundos suficientes** na data da transação
3. **Tipo de transação desconhecido**
4. **Inconsistências no histórico**

### **4. Verificação de Fundos do Remetente**
```javascript
async checkSourceUserFunds(sourceUserId, guildId, transactionDate, amount) {
  // Busca últimas 5 transações do remetente ANTES da transferência
  const previousTransactions = await prisma.economyTransaction.findMany({
    where: {
      userId: sourceUserId,
      guildId: guildId,
      createdAt: { lt: transactionDate } // Antes da data da transferência
    },
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  
  // Verifica se o saldo era suficiente
  const lastTransaction = previousTransactions[0];
  return lastTransaction.balanceAfter >= amount;
}
```

---

## 📊 **Relatório Gerado**

### **🖼️ Embed Resumo**
- **Estatísticas Gerais**: Total de transações, transações suspeitas, período
- **Análise Financeira**: Saldo atual, maior transação, total movimentado
- **Origem das Transações**: Breakdown por tipo de origem

### **📄 Arquivo Detalhado (.txt)**
```
REVERSE TRANSACTION TRACE REPORT
=====================================

Usuário: username (user_id)
Data do Relatório: 11/10/2025 13:30:21
Total de Transações: 25

[1] TRANSAÇÃO ID: TXN-ABC123
Data: 11/10/2025 13:25:15
Tipo: transfer_received
Valor: +500 coins
Saldo Antes: 1000 coins
Saldo Depois: 1500 coins
Origem: transfer
Fonte: <@123456789>
ID da Transação de Origem: TXN-XYZ456_OUT
Remetente Tinha Fundos: SIM
Saldo do Remetente: 800 coins
--------------------------------------------------

[2] TRANSAÇÃO ID: TXN-DEF789
Data: 11/10/2025 12:00:00
Tipo: daily
Valor: +100 coins
Saldo Antes: 900 coins
Saldo Depois: 1000 coins
Origem: daily_reward
Fonte: Sistema Daily
--------------------------------------------------

⚠️ SUSPEITA: TXN-GHI123 - Remetente não possuía fundos suficientes na data da transação
```

---

## 🔗 **Integração Automática**

### **Comandos que Registram Transações:**

#### **✅ Daily (`t~daily`)**
```javascript
// Registra automaticamente
{
  type: 'daily',
  amount: +100,
  balanceBefore: oldBalance,
  balanceAfter: newBalance,
  metadata: { command: 'daily', source: 'system' }
}
```

#### **✅ Enviar (`t~enviar @user amount`)**
```javascript
// Registra 2 transações: uma para remetente, uma para destinatário
// Remetente:
{
  type: 'transfer_sent',
  amount: -amount,
  targetUserId: recipient.id,
  transactionId: 'TXN-XXX_OUT'
}

// Destinatário:
{
  type: 'transfer_received',
  amount: +amount,
  sourceUserId: sender.id,
  sourceTransactionId: 'TXN-XXX_OUT',
  transactionId: 'TXN-XXX_IN'
}
```

#### **📋 Próximos a Implementar:**
- `hack` - Ganhos de puzzles
- `apostar` - Jogos de azar
- `loja` - Compras na loja
- `roubar` - Tentativas de roubo

---

## 🚨 **Detecção de Fraudes**

### **Cenários Detectados:**

#### **1. Transferência Fantasma**
```
⚠️ SUSPEITA: Transferência sem remetente identificado
```

#### **2. Remetente Sem Fundos**
```
⚠️ SUSPEITA: Remetente não possuía fundos suficientes na data da transação
Verificação: Analisa últimas 5 transações do remetente
```

#### **3. Tipo Desconhecido**
```
⚠️ SUSPEITA: Tipo de transação desconhecido
```

### **Algoritmo de Verificação:**
1. Para cada transação de entrada
2. Identifica a origem (daily, transfer, game, etc.)
3. Se for transferência, verifica fundos do remetente
4. Busca nas últimas 5 transações do remetente ANTES da data
5. Compara saldo disponível com valor transferido
6. Marca como suspeita se inconsistente

---

## 💾 **Estrutura da Tabela `EconomyTransaction`**

```sql
CREATE TABLE economy_transactions (
  id SERIAL PRIMARY KEY,
  userId VARCHAR NOT NULL,
  guildId VARCHAR NOT NULL,
  transactionId VARCHAR UNIQUE NOT NULL, -- TXN-xxxxx
  type VARCHAR NOT NULL, -- 'daily', 'transfer_received', etc.
  amount INTEGER NOT NULL, -- Positivo = entrada, Negativo = saída
  balanceBefore INTEGER NOT NULL,
  balanceAfter INTEGER NOT NULL,
  sourceUserId VARCHAR, -- Para transferências recebidas
  targetUserId VARCHAR, -- Para transferências enviadas
  sourceTransactionId VARCHAR, -- Link para transação de origem
  metadata TEXT, -- JSON com detalhes extras
  createdAt TIMESTAMP DEFAULT NOW()
);
```

---

## 🎯 **Uso Prático do Comando**

### **Sintaxe:**
```bash
t~reverse-economy-backlog list @usuário
```

### **Exemplo de Uso:**
```bash
t~reverse-economy-backlog list @João
```

### **Resultado:**
- 📊 **Embed com resumo** visual e estatísticas
- 📄 **Arquivo .txt anexado** com relatório completo
- 🚨 **Destacar transações suspeitas** em vermelho
- 📈 **Análise de padrões** e origens

---

## 🔐 **Segurança e Privacidade**

✅ **Comando completamente oculto** - Categoria `hidden_admin`  
✅ **Apenas administradores** - Permissão `ADMINISTRATOR`  
✅ **Logs detalhados** - Rastreabilidade completa  
✅ **Arquivos temporários** - Relatórios salvos em `/logs`  
✅ **Fail-safe** - Não quebra comandos principais se houver erro  

---

**🎉 Sistema de reverse trace implementado com sucesso! Agora é possível rastrear completamente a origem de qualquer transação, detectar fraudes automaticamente e gerar relatórios forenses detalhados da economia do bot!**