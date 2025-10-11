# 🔐 Decrypt - Minigame de Decodificação - Lucy Bot

## 🎯 **Funcionalidade Implementada**

O comando `decrypt` é um **minigame de decodificação** onde os usuários precisam decifrar códigos secretos para ganhar XP e coins, com bônus especiais para velocidade!

---

## 🎮 **Como Jogar**

### **Comandos Principais:**
```bash
l~decrypt                    # Menu principal e status
l~decrypt start             # Iniciar novo desafio
l~decrypt [sua resposta]    # Tentar resolver o código
l~decrypt stats             # Ver suas estatísticas
l~decrypt ranking           # Ver ranking do servidor
l~decrypt help              # Guia completo
```

### **Exemplo de Uso:**
```
1. Digite: l~decrypt start
2. Bot mostra: "Uifsf jt b tfdsfu dpef"
3. Você decifra: l~decrypt There is a secret code
4. ✅ Código resolvido! Ganhou coins e XP!
```

---

## 🔧 **Tipos de Cifra**

### **1. 🔤 Cifra de César**
- **Descrição**: Cada letra é deslocada no alfabeto
- **Exemplo**: `ABC` → `BCD` (deslocamento +1)
- **Dificuldades**:
  - 🟢 **Fácil**: Deslocamento de 1 posição
  - 🟡 **Médio**: Deslocamento de 3 posições  
  - 🔴 **Difícil**: Deslocamento aleatório

### **2. 🔄 Inversão**
- **Descrição**: O texto é simplesmente invertido
- **Exemplo**: `Hello` → `olleH`
- **Dica**: Leia de trás para frente

### **3. 🔀 Cifra Atbash**
- **Descrição**: A=Z, B=Y, C=X, etc.
- **Exemplo**: `ABC` → `ZYX`
- **Dica**: Substitua cada letra pela oposta no alfabeto

### **4. ⚡ Código Morse**
- **Descrição**: Pontos e traços
- **Exemplo**: `SOS` → `... --- ...`
- **Dica**: . = ponto curto, - = traço longo, / = espaço

---

## 💰 **Sistema de Recompensas**

### **Recompensas Base:**
- 🟢 **Fácil**: 15 coins + 20 XP
- 🟡 **Médio**: 25 coins + 30 XP
- 🔴 **Difícil**: 40 coins + 50 XP

### **Bônus de Velocidade:**
- ⚡ **≤ 10 segundos**: +50% de recompensas
- 🚀 **≤ 30 segundos**: +25% de recompensas
- 🐌 **> 30 segundos**: Recompensa normal

### **Exemplo de Cálculo:**
```
Desafio Difícil (40 coins) resolvido em 8 segundos:
40 coins × 1.5 (bônus velocidade) = 60 coins
```

---

## 🏆 **Sistema de Conquistas**

### **Conquistas Disponíveis:**

#### **🔓 Primeiro Código**
- **Condição**: Resolva seu primeiro desafio
- **Recompensa**: +50 coins
- **Categoria**: Jogos

#### **⚡ Decodificador Rápido**
- **Condição**: Resolva em menos de 5 segundos
- **Recompensa**: +100 coins
- **Categoria**: Jogos

#### **🔐 Mestre Decodificador**
- **Condição**: Resolva 50 desafios
- **Recompensa**: +200 coins
- **Categoria**: Jogos

---

## 📊 **Sistema de Estatísticas**

### **Dados Rastreados:**
- 🏆 **Desafios Resolvidos**: Total de códigos decifrados
- 🎯 **Tentativas Totais**: Quantas vezes jogou
- 📈 **Precisão**: Porcentagem de acertos
- 🔥 **Streak Atual**: Sequência de acertos
- ⚡ **Melhor Tempo**: Menor tempo de resolução
- 🏅 **Nível**: Baseado em desafios resolvidos

### **Níveis do Jogador:**
- 🌱 **Novato**: 0-4 resolvidos
- 📚 **Iniciante**: 5-9 resolvidos
- 🥉 **Intermediário**: 10-24 resolvidos
- 🥈 **Avançado**: 25-49 resolvidos
- 🥇 **Expert**: 50-99 resolvidos
- 🏆 **Mestre Decodificador**: 100+ resolvidos

---

## 🎯 **Estratégias e Dicas**

### **Para Cifra de César:**
```
Se você vê: "Ifmmp"
Tente deslocar cada letra:
I → H, F → E, M → L, M → L, P → O
Resultado: "Hello"
```

### **Para Inversão:**
```
Se você vê: "edocsid"
Leia de trás para frente: "discord"
```

### **Para Atbash:**
```
Se você vê: "SVOOL"
Substitua: S→H, V→E, O→L, O→L, L→O
Resultado: "HELLO"
```

### **Para Morse:**
```
Se você vê: ".... . .-.. .-.. ---"
Traduza: H E L L O
```

---

## 📈 **Ranking e Competição**

### **Sistema de Ranking:**
1. **Ordenação Primária**: Número de desafios resolvidos
2. **Ordenação Secundária**: Melhor tempo (menor é melhor)
3. **Exibição**: Top 10 do servidor

### **Formato do Ranking:**
```
🏆 Ranking de Decrypt

🥇 username1 - 47 resolvidos (94% precisão)
🥈 username2 - 42 resolvidos (89% precisão)  
🥉 username3 - 38 resolvidos (92% precisão)
4. username4 - 35 resolvidos (87% precisão)
```

---

## 🛠️ **Estrutura Técnica**

### **Tabelas do Banco de Dados:**

#### **DecryptChallenge** (Desafios Ativos)
```sql
- userId: ID do usuário
- guildId: ID do servidor
- original: Texto original
- encrypted: Texto criptografado
- cipher: Tipo de cifra usado
- difficulty: Nível de dificuldade
- startTime: Quando o desafio começou
```

#### **DecryptStats** (Estatísticas)
```sql
- userId: ID do usuário
- guildId: ID do servidor  
- solved: Desafios resolvidos
- attempted: Tentativas totais
- streak: Sequência atual
- bestTime: Melhor tempo em segundos
```

### **Integração com Outros Sistemas:**
- ✅ **Sistema de XP**: Ganho automático de XP
- ✅ **Sistema de Economia**: Coins adicionados automaticamente
- ✅ **Sistema de Conquistas**: Verificação automática de achievements
- ✅ **Sistema de Help**: Comando aparece na categoria Jogos

---

## 🎪 **Exemplos de Jogo**

### **Exemplo 1 - Cifra de César Fácil:**
```
🔐 Novo Desafio de Decodificação

Tbdi jtabtu hpu

🔧 Tipo de Cifra: Cifra de César
📊 Dificuldade: 🟢 Fácil
💡 Dica: Cada letra foi deslocada 1 posição no alfabeto

Resposta: l~decrypt Lucy rocks bot
```

### **Exemplo 2 - Código Morse:**
```
🔐 Novo Desafio de Decodificação

.... . .-.. .-.. --- / .-- --- .-. .-.. -..

🔧 Tipo de Cifra: Código Morse
📊 Dificuldade: 🟡 Médio  
💡 Dica: Código Morse: pontos e traços

Resposta: l~decrypt hello world
```

---

## 🎉 **Status da Implementação**

### **✅ Funcionalidades Completadas:**
- [x] Sistema de cifras múltiplas (César, Inversão, Atbash, Morse)
- [x] Três níveis de dificuldade
- [x] Sistema de recompensas com bônus de velocidade
- [x] Estatísticas completas e ranking
- [x] Integração com sistema de conquistas
- [x] Banco de dados com duas tabelas
- [x] Sistema de desafios ativos por usuário
- [x] Comandos de help e stats
- [x] Notificações de conquistas automáticas

### **🎯 Features Principais:**
- **Minigame Completo**: Sistema de jogo funcional
- **4 Tipos de Cifra**: Variedade de desafios
- **Sistema de Bônus**: Incentivo para velocidade
- **Estatísticas Detalhadas**: Tracking completo do progresso
- **Conquistas Integradas**: 3 novas conquistas específicas
- **Ranking Competitivo**: Sistema de leaderboard

---

**🎮 O comando `l~decrypt` está 100% funcional e pronto para uso! Os usuários agora podem se divertir decifrando códigos secretos e competindo por rankings enquanto ganham recompensas!**