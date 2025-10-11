# Sistema de Ranking do Agente Técnico

## Visão Geral
O agente técnico da Lucy utiliza um sistema avançado de ranking multi-fonte para fornecer as respostas mais relevantes para perguntas técnicas.

## Algoritmo de Pontuação

### Fórmula de Relevância
```javascript
relevanceScore = (titleSimilarity * 0.5) + (tagMatch * 0.3) + (descriptionMatch * 0.2) + bonuses
```

### Componentes da Pontuação

#### 1. Similaridade de Título (50% do peso)
- Utiliza distância de Levenshtein normalizada
- Compara o título da resposta com a query do usuário
- Peso maior devido à importância do título para relevância

#### 2. Correspondência de Tags (30% do peso)
- Procura por tags relacionadas à linguagem/tecnologia mencionada
- Bonus para tags exatas (JavaScript, Python, etc.)
- Sistema fuzzy para variações (js → javascript)

#### 3. Correspondência de Descrição (20% do peso)
- Analisa a descrição/corpo da resposta
- Procura por palavras-chave da query
- Menor peso para evitar falsos positivos

### Sistema de Bonificações

#### StackOverflow
- **+0.2**: Resposta aceita (✅)
- **+0.1**: Score alto (>10)
- **+0.05**: Múltiplas respostas

#### GitHub
- **+0.15**: Repositório popular (>100 stars)
- **+0.1**: Repositório muito popular (>1000 stars)
- **+0.05**: Descrição detalhada

#### DuckDuckGo
- **+0.1**: Domínio oficial (docs, MDN, etc.)
- **+0.05**: Site conhecido (Stack Overflow, GitHub)

## Fontes de Busca

### 1. StackOverflow API
- **Endpoint**: `/search`
- **Parâmetros**: `intitle`, `tagged`, `sort=relevance`
- **Processamento**: Extração de título, tags, corpo da pergunta

### 2. GitHub API
- **Endpoint**: `/search/repositories`
- **Parâmetros**: `q`, `sort=stars`
- **Processamento**: Nome, descrição, linguagem, stars

### 3. DuckDuckGo API
- **Endpoint**: Instant Answer API
- **Tipo**: Busca web geral
- **Processamento**: Título, snippet, URL

## Filtros de Qualidade

### Limiar Mínimo
- Score base ≥ 30% para aparecer nos resultados
- Evita respostas completamente irrelevantes

### Detecção de Relevância
- Algoritmo detecta linguagens/tecnologias específicas
- Filtra resultados de tecnologias diferentes
- Ex: query sobre JavaScript não retorna resultados Java

### Limite de Resultados
- Máximo 3 resultados por fonte
- Total máximo de 5 resultados finais
- Prioriza qualidade sobre quantidade

## Tratamento de Casos Especiais

### Nenhum Resultado Encontrado
```javascript
if (rankedResults.length === 0) {
    // Mensagem com sugestões úteis
    // Links para documentação oficial
    // Dicas de reformulação da pergunta
}
```

### Query Muito Genérica
- Detecta perguntas muito amplas
- Sugere especificação de linguagem/contexto
- Oferece refinamento da busca

### Timeout/Erro de API
- Fallback gracioso
- Cache local como backup
- Mensagem informativa sobre indisponibilidade

## Métricas e Monitoramento

### Debug Mode
- Logs detalhados de pontuação
- Análise de performance por fonte
- Estatísticas de relevância

### Cache Performance
- Hit rate do cache
- Tempo de resposta médio
- Frequência de limpeza

### Feedback do Usuário
- Tracking de satisfação implícita
- Monitoramento de re-perguntas
- Ajustes baseados em padrões de uso

## Configuração

### Parâmetros Ajustáveis
```javascript
const CONFIG = {
    MIN_CONFIDENCE: 0.6,        // Confiança mínima para detecção técnica
    MIN_RELEVANCE_SCORE: 0.3,   // Score mínimo para resultado
    MAX_QUERY_LENGTH: 100,      // Tamanho máximo da query
    API_TIMEOUT: 10000,         // Timeout das APIs (ms)
    CACHE_DURATION: 30 * 60 * 1000  // Duração do cache (30min)
};
```

### Pesos dos Componentes
```javascript
const WEIGHTS = {
    TITLE: 0.5,      // 50% - Similaridade do título
    TAGS: 0.3,       // 30% - Correspondência de tags
    DESCRIPTION: 0.2  // 20% - Correspondência de descrição
};
```

## Exemplo de Funcionamento

### Query: "como fazer loop em javascript"

1. **Detecção**: Identificada como pergunta técnica (90% confiança)
2. **Busca Paralela**:
   - StackOverflow: "javascript loop for while"
   - GitHub: "javascript loop examples"
   - DuckDuckGo: "javascript loop tutorial"

3. **Pontuação**:
   - Resultado A: `for loop javascript` → Score: 0.85
   - Resultado B: `javascript array methods` → Score: 0.45
   - Resultado C: `loops in programming` → Score: 0.30

4. **Ranking Final**: A > B > C (apenas A e B passam no filtro)

## Melhorias Futuras

### Planejadas
- [ ] Machine Learning para ajuste automático de pesos
- [ ] Análise de sentimento para detectar frustração
- [ ] Integração com mais fontes (MDN, W3Schools)
- [ ] Sistema de feedback explícito do usuário

### Consideradas
- [ ] Personalização baseada no histórico do usuário
- [ ] Cache inteligente com predição de perguntas
- [ ] Análise de context temporal (tecnologias atuais vs. antigas)