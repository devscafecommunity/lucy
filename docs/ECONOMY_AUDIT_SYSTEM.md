# 🔍 Sistema de Auditoria Econômica - Lucy Bot

## 🎯 Visão Geral

O comando `reverse-economy-backlog` é um **sistema avançado de auditoria** da economia do bot, projetado para detectar abusos, investigar problemas e permitir restaurações seguras.

---

## 🔒 **Categoria Hidden Admin**

Este comando pertence à categoria especial `hidden_admin` que:
- ✅ **Nunca aparece no help público ou administrativo**
- ✅ **Requer permissões de ADMINISTRATOR**
- ✅ **É completamente invisível para usuários normais**
- ✅ **Funciona apenas para administradores com máximo nível**

---

## 📋 **Funcionalidades Disponíveis**

### 🌍 **Relatórios Globais**
```bash
l~reverse-economy-backlog global [dias]
```
**O que faz:**
- Analisa economia geral do servidor
- Mostra usuário mais rico
- Estatísticas de atividade recente
- Distribuição de coins entre usuários

### 👤 **Análise Individual**
```bash
l~reverse-economy-backlog user @usuário [dias]
```
**O que faz:**
- Histórico completo de um usuário específico
- Comandos econômicos executados
- Ganhos de jogos (hack, etc.)
- Timeline de atividades

### 🚨 **Detecção de Abusos**
```bash
l~reverse-economy-backlog suspicious [dias]
```
**O que detecta:**
- Usuários com quantias suspeitas (>50k coins)
- Hiperatividade de comandos (>100 em X dias)
- Padrões anômalos de comportamento
- Possíveis explorações de bugs

### 🔄 **Sistema de Restauração**
```bash
l~reverse-economy-backlog restore @usuário
```
**O que faz:**
- Cria backup automático do estado atual
- Restaura usuário para valor "seguro"
- Valor baseado no nível do usuário
- Sistema de confirmação com reações

### 📊 **Estatísticas Consolidadas**
```bash
l~reverse-economy-backlog stats
```
**O que mostra:**
- Distribuição de riqueza por faixas
- Estatísticas agregadas (média, máximo, mínimo)
- Dados consolidados do servidor

---

## 🛠️ **Casos de Uso Práticos**

### **1. Investigação de Bug Report**
```bash
# Usuário reclama que perdeu coins
l~reverse-economy-backlog user @usuário 30
# Analisa últimos 30 dias do usuário
```

### **2. Detecção de Exploração**
```bash
# Verificar atividades suspeitas
l~reverse-economy-backlog suspicious 7
# Mostra usuários com comportamento anômalo
```

### **3. Auditoria Geral**
```bash
# Relatório geral da economia
l~reverse-economy-backlog global 14
l~reverse-economy-backlog stats
```

### **4. Restauração de Emergência**
```bash
# Restaurar usuário afetado por bug
l~reverse-economy-backlog restore @usuário
# Valor seguro baseado no level
```

---

## 🔐 **Segurança e Logs**

### **Sistema de Backup Automático**
- Toda restauração cria backup no `CommandLog`
- Formato: `BACKUP_timestamp`
- Rastreabilidade completa de ações

### **Confirmação de Segurança**
- Restaurações requerem confirmação por reação
- Timeout de 30 segundos
- Ação irreversível com aviso claro

### **Cálculo de Valor Seguro**
```javascript
// Fórmula de restauração
const safeAmount = Math.max(100, userLevel * 50);
// Mínimo: 100 coins
// Baseado no nível: Level × 50 coins
```

---

## 📈 **Análise de Dados**

### **Métricas Rastreadas**
- 💰 Saldo atual de coins
- 📅 Último daily coletado
- 🎮 Ganhos de jogos (hack, codegolf, etc.)
- 🔄 Histórico de comandos econômicos
- ⏰ Timeline de atividades

### **Comandos Monitorados**
- `daily` - Coleta diária
- `enviar` - Transferências
- `hack` - Ganhos de puzzles
- `roubar` - Tentativas de roubo
- `apostar` - Jogos de azar
- `loja` - Compras na loja
- `usar` - Uso de itens

---

## 🎯 **Critérios de Suspeição**

### **Usuários Ricos Demais**
- Threshold: > 50.000 coins
- Pode indicar exploração ou acúmulo anormal

### **Hiperatividade**
- Threshold: > 100 comandos em X dias
- Pode indicar automação ou abuso

### **Padrões Anômalos**
- Ganhos muito rápidos
- Atividade fora do padrão normal
- Inconsistências no histórico

---

## 🚀 **Vantagens do Sistema**

✅ **Detecção Proativa** - Identifica problemas antes que se tornem grandes  
✅ **Rastreabilidade Total** - Histórico completo de todas as ações  
✅ **Restauração Segura** - Sistema de backup e restauração confiável  
✅ **Interface Intuitiva** - Embeds claros e organizados  
✅ **Invisibilidade** - Completamente oculto de usuários normais  
✅ **Fail-Safe** - Sistema de confirmação para ações críticas  

---

## 🔧 **Uso Administrativo**

### **Rotina de Auditoria Semanal**
```bash
1. l~reverse-economy-backlog stats
2. l~reverse-economy-backlog suspicious 7
3. l~reverse-economy-backlog global 7
```

### **Investigação de Problema**
```bash
1. l~reverse-economy-backlog user @usuário
2. Analisar dados retornados
3. Se necessário: restore @usuário
```

### **Monitoramento Contínuo**
- Verificar relatórios semanalmente
- Investigar usuários suspeitos
- Manter economia equilibrada

---

**🎯 Este sistema transforma a administração da economia de reativa para proativa, permitindo detectar e resolver problemas antes que afetem a experiência dos usuários!**