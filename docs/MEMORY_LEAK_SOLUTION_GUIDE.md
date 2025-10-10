# 🔧 Bug Hunt: Solucionando Memory Leak

## ❌ **Problema Atual:** Memory Leak com Event Listeners

O desafio ativo é sobre **vazamento de memória** causado por event listeners não removidos.

### 📝 **Código Atual:**
```javascript
let i = 1;
  document.addEventListener('click', handler);
}
function handler() { console.log('clicked'); }
setupButton();
```

### 🎯 **Problema Identificado:**
1. **Linha 1:** `let i = 1;` parece ser um resto de código
2. **Função `setupButton()` está incompleta**
3. **Event listener é adicionado mas nunca removido**
4. **Isso causa memory leak!**

## ✅ **Soluções Possíveis:**

### **Solução 1: Usar `{ once: true }`**
```bash
l~bughunt fix 2 document.addEventListener('click', handler, { once: true });
```

### **Solução 2: Remover explicitamente**
```bash
l~bughunt fix 1 function setupButton() {
l~bughunt fix 3 document.removeEventListener('click', handler);
```

### **Solução 3: Completar a função setupButton**
```bash
l~bughunt fix 1 function setupButton() {
```

## 🧠 **Estratégia Colaborativa:**

### **Passos Recomendados:**
1. **Primeiro:** Corrigir a linha 1 para criar função completa
2. **Segundo:** Usar `{ once: true }` para auto-limpeza
3. **Terceiro:** Ou adicionar `removeEventListener`

### **Comandos Práticos:**
```bash
# Ver código atual
l~bughunt status

# Testar sem finalizar (admin apenas)
l~bughunt test

# Finalizar quando pronto (admin)
l~bughunt admin end
```

## 🎯 **Objetivo:**
- ✅ Event listeners devem ser balanceados (adicionados = removidos)
- ✅ Sem vazamento de memória
- ✅ Código deve executar sem erros

## 💡 **Dicas Técnicas:**

### **Memory Leak Detection:**
O sistema detecta automaticamente:
- **Listeners adicionados:** Conta `addEventListener`
- **Listeners removidos:** Conta `removeEventListener`  
- **Memory Leak:** Se adicionados > removidos

### **Resultado Esperado:**
- 🚫 **Falha:** Mais listeners adicionados que removidos
- ✅ **Sucesso:** Listeners balanceados + código executa

## ⏰ **Status Atual:**
- **Tempo restante:** ~23h
- **Modificações:** 1 já aplicada
- **Próxima modificação:** Disponível após cooldown de 1 hora

---

**🔥 Trabalhem em equipe! Discutam a estratégia antes de enviar modificações!**