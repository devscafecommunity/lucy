# 🧠 Agente Técnico Inteligente - Lucy Bot

## 📋 Visão Geral

O Agente Técnico é um sistema inteligente que detecta dúvidas técnicas nas menções e busca automaticamente soluções em fontes confiáveis como StackOverflow e GitHub.

## 🚀 Como Funciona

### Fluxo Completo:
```
Menção → Detecção Técnica → Extração de Contexto → Busca Online → Resposta Formatada
```

### 🎯 Detecção Automática
O sistema identifica dúvidas técnicas através de:

- **Palavras-chave técnicas**: erro, bug, exception, null, javascript, python, etc.
- **Padrões de ajuda**: "me ajuda", "como", "por que", "não funciona"
- **Sistema de confiança**: Mínimo 60% de certeza para ativar busca

### 🧹 Limpeza Inteligente
Remove automaticamente:
- Menções ao bot (@Lucy)
- Frases sociais ("por favor", "obrigado", "poderia")
- Pontuação excessiva
- Mantém apenas o contexto técnico relevante

### 🔍 Fontes de Busca

#### 1. StackOverflow
- API oficial com filtros de relevância
- Prioriza perguntas já respondidas
- Mostra score e tags da pergunta

#### 2. GitHub
- Busca repositórios por relevância
- Mostra stars, linguagem e descrição
- Foca em projetos mais populares

### 📊 Sistema de Cache
- **Duração**: 30 minutos por consulta
- **Limpeza**: Automática a cada 5 minutos
- **Benefício**: Evita requisições duplicadas

## 💬 Exemplos de Uso

### ✅ Dúvidas que o sistema detecta:

```
@Lucy meu código JavaScript está dando erro de null exception
@Lucy como resolver problema de connection timeout
@Lucy preciso de ajuda com array em Python
@Lucy erro de syntax no meu HTML
@Lucy por que minha API não funciona?
```

### ❌ Mensagens que NÃO ativam o agente:

```
@Lucy oi como vai?
@Lucy obrigado pela ajuda
@Lucy qual seu comando de ping?
@Lucy eae tudo bem?
```

## 🎨 Tipos de Resposta

### StackOverflow:
```
Olha @usuario, pesquisei rapidinho e encontrei isso no StackOverflow 👇
**Como resolver NullPointerException em Java**
🔗 https://stackoverflow.com/q/218384

✅ Essa pergunta já foi respondida!
```

### GitHub:
```
Encontrei esse repositório que pode te interessar, @usuario 🚀
**awesome-javascript/awesome-javascript**
https://github.com/sorrycc/awesome-javascript

⭐ 28.5k stars | 💻 JavaScript
```

### Sem Resultados:
```
Tentei procurar mas não encontrei nada específico, @usuario... ☕😅 
Que tal reformular a pergunta?
```

## ⚙️ Configurações Técnicas

### Parâmetros Principais:
- **Confiança mínima**: 60%
- **Cache**: 30 minutos
- **Query máxima**: 100 caracteres
- **Timeout**: 10 segundos por API

### Keywords Técnicas (85+ termos):
```javascript
// Problemas
"erro", "bug", "exception", "crash", "null", "undefined"

// Linguagens  
"javascript", "python", "java", "php", "html", "css"

// Tecnologias
"react", "node", "api", "database", "json"

// Pedidos
"ajuda", "como", "resolver", "corrigir"
```

## 🛠️ Debug e Monitoramento

### Ativar Debug:
```javascript
// No arquivo technicalAgent.js
const CONFIG = {
  DEBUG: true // Ativa logs detalhados
};
```

### Logs Disponíveis:
- Detecção de intenção técnica
- Contexto extraído da mensagem
- URLs de busca nas APIs
- Resultados encontrados
- Erros de conexão

### Stats do Cache:
```javascript
const { getCacheStats } = require('./utils/technicalAgent');
console.log(getCacheStats());
// { size: 5, keys: ['javascript error', 'python list', ...] }
```

## 🔧 APIs Utilizadas

### StackOverflow API:
- **Endpoint**: `api.stackexchange.com/2.3/search/advanced`
- **Rate Limit**: 300 requests/day (sem key)
- **Filtros**: Relevância, com body, site stackoverflow

### GitHub API:
- **Endpoint**: `api.github.com/search/repositories`  
- **Rate Limit**: 60 requests/hour (sem auth)
- **Filtros**: Stars, ordem descendente

## 📈 Expansões Futuras Sugeridas

### 🔮 Funcionalidades Planejadas:
1. **Detecção de linguagem** - "em JavaScript", "no Python"
2. **MDN para JS/CSS** - Documentação oficial
3. **Reddit r/programming** - Discussões da comunidade
4. **Cache persistente** - Banco de dados
5. **Feedback dos usuários** - Melhoria contínua
6. **Contexto de erro** - Parse de stack traces

### 🧠 Melhorias de IA:
1. **NLP leve** - Biblioteca `compromise` para parsing
2. **Classificação** - Detectar tipo de problema
3. **Ranking inteligente** - Combinar múltiplas métricas
4. **Contexto histórico** - Lembrar preferências do usuário

## ✅ Status Atual

- ✅ **Detecção técnica** funcionando
- ✅ **Limpeza de contexto** implementada  
- ✅ **StackOverflow API** integrada
- ✅ **GitHub API** integrada
- ✅ **Sistema de cache** ativo
- ✅ **Respostas formatadas** com personalidade Lucy
- ✅ **Debug completo** disponível
- ✅ **Integração perfeita** com sistema de menções

## 🎊 Resultado

A Lucy agora é um **agente inteligente** que:
- 🔍 **Detecta automaticamente** dúvidas técnicas
- 🧹 **Extrai contexto relevante** da mensagem
- 🌐 **Busca soluções online** em tempo real
- 💬 **Responde naturalmente** mantendo sua personalidade
- ⚡ **Performance otimizada** com cache inteligente

**O bot evoluiu de conversacional para assistente técnico!** ☕💙✨