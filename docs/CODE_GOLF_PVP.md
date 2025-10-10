# ⚔️ Code Golf PvP - Sistema de Duelos de Código

## 🎯 Funcionalidades KISS

Sistema de duelos PvP onde players competem para resolver problemas de programação com o **menor número de caracteres** possível.

### ✨ Características Principais:

#### ⚔️ **Sistema de Duelos**
- **Desafios 1v1** entre players
- **Problemas aleatórios** de programação
- **Validação automática** de soluções
- **Ranking PvP** separado da economia

#### 🔒 **Segurança em Sandboxing**
- **JavaScript puro** apenas
- **Bloqueio de I/O** (console, fs, http, etc.)
- **Sem imports/requires** externos
- **Proteção contra loops infinitos**
- **Validação de código** antes da execução

#### 🏆 **Sistema de Ranking**
- **Pontuação**: +10 vitória, -3 derrota, +1 empate
- **Estatísticas completas**: W/L ratio, total de duelos
- **Ranking por servidor** independente
- **Histórico de duelos** detalhado

### 🎮 Como Jogar:

#### 1️⃣ **Criar Duelo**
```
l~codegolf challenge @player
```
- Desafia outro player
- Sistema gera problema aleatório
- Oponente tem 5 minutos para aceitar

#### 2️⃣ **Aceitar Duelo**
```
l~codegolf accept <ID>
```
- Aceita desafio pendente
- Duelo fica ativo por 10 minutos
- Ambos podem enviar soluções

#### 3️⃣ **Enviar Solução**
```
l~codegolf submit <ID> x=>x.reduce((a,b)=>a+b)
```
- Código em JavaScript válido
- Quanto menor, melhor!
- Validação automática com casos de teste

#### 4️⃣ **Vitória**
- **Menor código vence**
- **Empate** se mesmo número de caracteres
- **Atualização automática** do ranking

### 📊 Tipos de Problemas:

#### 🔢 **Matemáticos**
- Soma de array: `[1,2,3,4] → 10`
- Fatorial: `5 → 120`
- Fibonacci: `6 → 8`

#### 📝 **Strings**
- Reverter: `"hello" → "olleh"`
- Contar vogais: `"hello" → 2`
- Palíndromo: `"racecar" → true`

#### 🎯 **Arrays**
- Maior número: `[1,5,3] → 5`
- Número par: `4 → true`

### ⚡ Comandos Disponíveis:

#### 🎮 **Duelos**
```bash
l~codegolf challenge @player  # Desafiar
l~codegolf accept <ID>        # Aceitar
l~codegolf submit <ID> <code> # Enviar solução
```

#### 📊 **Informações**
```bash
l~codegolf active             # Duelos ativos
l~codegolf ranking            # Top 10 ranking
l~codegolf history [@user]    # Histórico de duelos
l~codegolf help               # Ajuda completa
```

### 🔒 Regras de Segurança:

#### ❌ **Proibido**
- `require()`, `import`
- `console.*`, `process.*`
- `eval()`, `Function()`
- I/O operations (fs, http, etc.)
- Timers (setTimeout, setInterval)
- Loops infinitos

#### ✅ **Permitido**
- JavaScript ES6+ puro
- Array methods (map, reduce, filter, etc.)
- String methods
- Math operations
- Operadores ternários
- Arrow functions

### 🏆 Sistema de Pontos:

| Resultado | Pontos |
|-----------|--------|
| 🏆 Vitória | +10    |
| 💀 Derrota | -3     |
| 🤝 Empate  | +1     |

### 📈 Exemplo de Duelo:

**Problema:** Soma de Array
```javascript
// Entrada: [1, 2, 3, 4]
// Saída esperada: 10

// Solução Player 1 (23 chars):
x=>x.reduce((a,b)=>a+b)

// Solução Player 2 (15 chars):  
x=>eval(x.join`+`)

// 🏆 Player 2 vence!
```

### 🎯 Características Técnicas:

#### 🚀 **Performance**
- **Validação rápida** com casos de teste
- **Timeout protection** (10 minutos por duelo)
- **Banco de dados otimizado** com índices

#### 🛡️ **Segurança**
- **Regex validation** para patterns perigosos
- **Function wrapper** para execução isolada
- **Error handling** robusto

#### 📊 **Escalabilidade**
- **Por servidor** - rankings separados
- **Stateless** - sem memory leaks
- **Thread-safe** - pronto para Docker/Linux

---

## 🎮 Status: IMPLEMENTADO ✅

- ✅ **Sistema de duelos** completo
- ✅ **Validação de segurança** robusta  
- ✅ **Ranking PvP** funcional
- ✅ **8 tipos de problemas** diferentes
- ✅ **Integrado ao help system** do bot
- ✅ **Database migration** aplicada
- ✅ **Pronto para produção** Linux/Docker

**Comando principal:** `l~codegolf`

**Diversão garantida sem afetar a economia do bot!** 🎯