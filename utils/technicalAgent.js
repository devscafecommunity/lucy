/**
 * 🧠 Agente Inteligente Lucy - Sistema de Ajuda Técnica
 * 
 * Detecta dúvidas técnicas, extrai contexto útil e pesquisa soluções online
 * Integra com StackOverflow, GitHub e outras APIs para fornecer respostas relevantes
 */

const fetch = require('node-fetch');

// === CONFIGURAÇÕES ===
const CONFIG = {
  DEBUG: false, // Debug desativado - sistema funcionando corretamente
  MAX_QUERY_LENGTH: 100, // Máximo de caracteres na query
  CACHE_DURATION: 30 * 60 * 1000, // 30 minutos de cache
  MIN_CONFIDENCE: 0.8, // Confiança mais alta para evitar falsos positivos sociais
  MIN_RESULT_SCORE: 0.35, // Score mínimo equilibrado (não muito alto nem muito baixo)
};

// === CACHE SIMPLES ===
const searchCache = new Map();
const cacheTimestamps = new Map();

// Limpeza automática do cache
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of cacheTimestamps) {
    if (now - timestamp > CONFIG.CACHE_DURATION) {
      searchCache.delete(key);
      cacheTimestamps.delete(key);
    }
  }
}, 5 * 60 * 1000); // Executa a cada 5 minutos

// === ALGORITMOS DE SIMILARIDADE PARA RANKING ===
function levenshtein(a, b) {
  const matrix = [];
  let i, j;
  for (i = 0; i <= b.length; i++) matrix[i] = [i];
  for (j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (i = 1; i <= b.length; i++) {
    for (j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function similarity(a, b) {
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  const longerLength = longer.length;
  if (longerLength === 0) return 1.0;
  const editDistance = levenshtein(a, b);
  return (longerLength - editDistance) / parseFloat(longerLength);
}

function calculateRelevanceScore(result, query) {
  const normalizedQuery = query.toLowerCase();
  const title = (result.title || '').toLowerCase();
  const tags = (result.tags || []).join(' ').toLowerCase();
  const description = (result.description || '').toLowerCase();
  
  // Detectar linguagem específica na query
  const languageMap = {
    javascript: ['javascript', 'js', 'node', 'react', 'vue', 'angular'],
    python: ['python', 'py', 'django', 'flask', 'pandas'],
    java: ['java', 'spring', 'hibernate'],
    php: ['php', 'laravel', 'symfony'],
    csharp: ['c#', 'csharp', '.net', 'dotnet'],
    cpp: ['c++', 'cpp'],
    ruby: ['ruby', 'rails'],
    go: ['golang', 'go'],
    rust: ['rust'],
    swift: ['swift', 'ios'],
    kotlin: ['kotlin', 'android']
  };
  
  let queryLanguage = null;
  for (const [lang, keywords] of Object.entries(languageMap)) {
    if (keywords.some(keyword => normalizedQuery.includes(keyword))) {
      queryLanguage = lang;
      break;
    }
  }
  
  // Score baseado em similaridade do título
  const titleScore = similarity(normalizedQuery, title) * 0.5;
  
  // Score baseado em tags - com verificação de linguagem
  let tagsScore = 0;
  if (result.tags) {
    // Bonus para tags que correspondem à query
    const hasRelevantTag = result.tags.some(tag => 
      normalizedQuery.includes(tag.toLowerCase())
    );
    
    if (hasRelevantTag) {
      tagsScore = 0.3;
      
      // Penalização severa se a linguagem for incompatível
      if (queryLanguage) {
        const resultLanguages = result.tags.map(tag => tag.toLowerCase());
        const queryKeywords = languageMap[queryLanguage];
        
        // Verifica se tem a linguagem correta
        const hasCorrectLanguage = queryKeywords.some(keyword => 
          resultLanguages.includes(keyword)
        );
        
        // Verifica se tem linguagem conflitante
        const hasConflictingLanguage = Object.entries(languageMap)
          .filter(([lang]) => lang !== queryLanguage)
          .some(([_, keywords]) => 
            keywords.some(keyword => resultLanguages.includes(keyword))
          );
        
        if (hasConflictingLanguage && !hasCorrectLanguage) {
          tagsScore -= 0.6; // Penalização MUITO pesada para linguagem errada (aumentado de 0.4)
        }
        
        // Penalização extra para conflitos óbvios (Java vs JavaScript)
        if (queryLanguage === 'javascript' && resultLanguages.includes('java') && !resultLanguages.includes('javascript')) {
          tagsScore -= 0.8; // Penalização EXTREMA para Java quando query é JavaScript
        }
        if (queryLanguage === 'java' && resultLanguages.includes('javascript') && !resultLanguages.includes('java')) {
          tagsScore -= 0.8; // Penalização EXTREMA para JavaScript quando query é Java
        }
      }
    }
  }
  
  // Score baseado em descrição
  const descScore = similarity(normalizedQuery, description) * 0.2;
  
  // Bonus para respostas aceitas/respondidas
  const answeredBonus = result.isAnswered ? 0.2 : 0;
  const starsBonus = result.stars ? Math.min(result.stars / 1000, 0.1) : 0;
  
  const totalScore = Math.max(0, titleScore + tagsScore + descScore + answeredBonus + starsBonus);
  
  return totalScore;
}

// === DETECÇÃO DE AJUDA TÉCNICA ===
const technicalKeywords = [
  // Palavras de problema
  "erro", "error", "bug", "problema", "falha", "exception", "crash", "quebrou", "parou",
  "null", "undefined", "syntax", "reference", "index", "timeout", "connection",
  "aggregateerror", "promise", "async", "await", "reject", "resolve",
  
  // Pedidos de ajuda
  "ajuda", "help", "socorro", "duvida", "dúvida", "como", "porque", "por que",
  "resolver", "solucionar", "corrigir", "fixar", "consertar",
  
  // Linguagens e tecnologias
  "javascript", "python", "java", "c#", "php", "html", "css", "sql", "node",
  "react", "vue", "angular", "express", "django", "flask", "spring",
  
  // Termos técnicos
  "api", "database", "servidor", "client", "request", "response", "json",
  "array", "object", "function", "method", "class", "variable", "loop"
];

const socialPhrases = [
  "lucy", "poderia", "pode", "consegue", "me ajuda", "me ajude", "por favor",
  "pfv", "pf", "obrigado", "valeu", "muito obrigado", "desde já", "agradeço",
  "oi", "olá", "hey", "eae", "e aí", "opa", "salve"
];

function isTechnicalHelpRequest(text) {
  const normalized = text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  
  // Filtrar mensagens claramente sociais/casuais primeiro
  const socialPatterns = [
    /\b(oi|olá|hey|eae|e aí|opa|salve)\b.*\b(como vai|como está|tudo bem|beleza|suave)\b/i,
    /\b(bom dia|boa tarde|boa noite)\b/i,
    /\b(obrigado|valeu|brigado|thanks)\b(?!.*\b(ajuda|help|problema|erro)\b)/i,
    /\b(tchau|bye|até|falou)\b/i,
    /^\s*(oi|olá|hey|eae|e aí|opa|salve)\s*[?!.]*\s*$/i, // Só cumprimentos
    /^\s*(como vai|como está|tudo bem|beleza|suave)\s*[?!.]*\s*$/i, // Só perguntas sociais
    /\b(legal|massa|show|top|maneiro|dahora)\b(?!.*\b(erro|bug|problema|ajuda)\b)/i
  ];
  
  // Se é claramente social, NÃO é técnico
  const isSocial = socialPatterns.some(pattern => pattern.test(normalized));
  if (isSocial) {
    return false;
  }
  
  // Contar hits de palavras técnicas
  const techHits = technicalKeywords.filter(keyword => 
    normalized.includes(keyword)
  ).length;
  
  // Verificar padrões de ajuda TÉCNICA específicos
  const technicalHelpPatterns = [
    /\b(erro|error|bug|exception)\b.*\b(javascript|python|java|php|css|html|sql|node|react)\b/i,
    /\b(javascript|python|java|php|css|html|sql|node|react)\b.*\b(erro|error|bug|exception)\b/i,
    /\b(como|help|ajuda)\b.*\b(resolver|consertar|corrigir|fixar)\b.*\b(erro|bug|problema)\b/i,
    /\b(não|nao|not)\s+(funciona|working|works)\b.*\b(código|code|script|função|function)\b/i,
    /\b(aggregateerror|typeerror|referenceerror|syntaxerror|nullpointerexception)\b/i,
    /\b(promise|async|await)\b.*\b(rejeitada|rejected|error|erro)\b/i
  ];
  
  const hasTechnicalHelpPattern = technicalHelpPatterns.some(pattern => pattern.test(normalized));
  
  // Calcular confiança - agora mais restritiva
  // Necessita pelo menos 2 keywords técnicas OU um padrão técnico específico
  const confidence = (techHits >= 2 ? techHits * 0.3 : 0) + (hasTechnicalHelpPattern ? 0.8 : 0);
  
  return confidence >= CONFIG.MIN_CONFIDENCE;
}

// === EXTRAÇÃO DE CONTEXTO ===
function extractTechnicalContext(text) {
  let cleaned = text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  
  // Remover menções ao bot
  cleaned = cleaned.replace(/@lucy/gi, "");
  
  // Remover frases sociais comuns
  for (const phrase of socialPhrases) {
    const regex = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    cleaned = cleaned.replace(regex, "");
  }
  
  // Traduzir termos portugueses para inglês (APIs funcionam melhor em inglês)
  cleaned = cleaned
    .replace(/ erro /gi, ' error ')
    .replace(/ erro$/gi, ' error')
    .replace(/^erro /gi, 'error ')
    .replace(/ problema /gi, ' problem ')
    .replace(/ falha /gi, ' failure ')
    .replace(/ nulo /gi, ' null ')
    .replace(/ vazio /gi, ' empty ');
  
  // Remover pontuação excessiva e normalizar espaços
  cleaned = cleaned
    .replace(/[!?.,;:()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  
  // Melhorar extração de contexto - focar em termos técnicos específicos
  const words = cleaned.split(" ");
  const relevantWords = words.filter(word => {
    return word.length > 2 && (
      technicalKeywords.includes(word) ||
      /^(error|bug|exception|null|undefined|function|method|class|object|array|promise|async|await)$/.test(word) ||
      /^(aggregateerror|typeerror|referenceerror|syntaxerror|any|resolved)$/.test(word)
    );
  });
  
  // Para erros específicos como AggregateError, usar estratégia diferente
  const hasSpecificError = /aggregateerror|promise\.any|typeerror|referenceerror|syntaxerror/i.test(cleaned);
  
  if (hasSpecificError) {
    // Para erros específicos, usar termos mais genéricos que tenham mais resultados
    const specificTerms = [];
    if (/aggregateerror/i.test(cleaned)) specificTerms.push('javascript', 'promise', 'error', 'rejected');
    if (/promise\.any/i.test(cleaned)) specificTerms.push('javascript', 'promise', 'any', 'resolved');
    if (/null.*exception/i.test(cleaned)) specificTerms.push('javascript', 'null', 'exception', 'error');
    
    const context = specificTerms.join(" ").substring(0, CONFIG.MAX_QUERY_LENGTH);
    
    return context;
  }
  
  // Capturar nomes de erros específicos (AggregateError, TypeError, etc.)
  const errorPattern = /\b([A-Z][a-z]*Error|Exception)\b/g;
  const errorMatches = cleaned.match(errorPattern) || [];
  
  // Combinar palavras relevantes com erros específicos
  const allRelevant = [...relevantWords, ...errorMatches.map(e => e.toLowerCase())];
  
  // Remover duplicatas e limitar tamanho
  const uniqueTerms = [...new Set(allRelevant)];
  const context = uniqueTerms.join(" ").substring(0, CONFIG.MAX_QUERY_LENGTH);
  
  return context || cleaned.substring(0, CONFIG.MAX_QUERY_LENGTH);
}

// === BUSCA NO STACKOVERFLOW ===
async function searchStackOverflow(query) {
  try {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodedQuery}&site=stackoverflow&filter=withbody`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.items && data.items.length > 0) {
      const bestResult = data.items[0];
      return {
        source: 'StackOverflow',
        title: bestResult.title,
        link: bestResult.link,
        score: bestResult.score,
        isAnswered: bestResult.is_answered,
        tags: bestResult.tags,
        excerpt: bestResult.body ? bestResult.body.substring(0, 200) : null
      };
    }
  } catch (error) {
    console.error('Erro no StackOverflow:', error.message);
  }
  
  return null;
}

// === BUSCA NO GITHUB ===
async function searchGitHub(query) {
  try {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://api.github.com/search/repositories?q=${encodedQuery}&sort=stars&order=desc&per_page=1`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.items && data.items.length > 0) {
      const bestResult = data.items[0];
      return {
        source: 'GitHub',
        title: bestResult.full_name,
        link: bestResult.html_url,
        description: bestResult.description,
        stars: bestResult.stargazers_count,
        language: bestResult.language
      };
    }
  } catch (error) {
    console.error('Erro no GitHub:', error.message);
  }
  
  return null;
}

// === BUSCA NO DUCKDUCKGO ===
async function searchDuckDuckGo(query) {
  try {
    // DuckDuckGo Instant Answer API
    const encodedQuery = encodeURIComponent(query + ' programming solution');
    const url = `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_html=1&skip_disambig=1`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    // DuckDuckGo pode retornar resultados em diferentes campos
    if (data.AbstractText && data.AbstractURL) {
      return {
        source: 'DuckDuckGo',
        title: data.Heading || 'Solução Encontrada',
        link: data.AbstractURL,
        description: data.AbstractText,
        abstract: data.Abstract
      };
    }
    
    // Se não tem abstract, tentar os related topics
    if (data.RelatedTopics && data.RelatedTopics.length > 0) {
      const firstTopic = data.RelatedTopics[0];
      if (firstTopic.FirstURL && firstTopic.Text) {
        return {
          source: 'DuckDuckGo',
          title: firstTopic.Result || 'Tópico Relacionado',
          link: firstTopic.FirstURL,
          description: firstTopic.Text
        };
      }
    }
    
  } catch (error) {
    console.error('Erro no DuckDuckGo:', error.message);
  }
  
  return null;
}

// === BUSCA INTELIGENTE COMBINADA ===
async function smartSearch(query) {
  // Verificar cache primeiro
  const cacheKey = query.toLowerCase();
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }
  
  // Buscar em múltiplas fontes simultaneamente
  const searches = [
    searchStackOverflow(query),
    searchGitHub(query),
    searchDuckDuckGo(query)
  ];
  
  try {
    const results = await Promise.allSettled(searches);
    const validResults = results
      .filter(r => r.status === 'fulfilled' && r.value)
      .map(r => r.value);
    
    if (validResults.length > 0) {
      // Calcular score de relevância para cada resultado
      const scoredResults = validResults.map(result => ({
        ...result,
        relevanceScore: calculateRelevanceScore(result, query)
      }));
      
      // Filtrar resultados com score mínimo
      const qualityResults = scoredResults.filter(r => r.relevanceScore >= CONFIG.MIN_RESULT_SCORE);
      
      if (qualityResults.length > 0) {
        // Ordenar por score decrescente
        qualityResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
        
        const bestResult = qualityResults[0];
        
        // Armazenar no cache
        searchCache.set(cacheKey, bestResult);
        cacheTimestamps.set(cacheKey, Date.now());
        
        return bestResult;
      }
    }
  } catch (error) {
    console.error('Erro na busca combinada:', error.message);
  }
  
  return null;
}

// === FORMATAÇÃO DE RESPOSTAS ===
function buildIntelligentResponse(result, user) {
  if (!result) {
    const noResultTemplates = [
      `Tentei procurar em várias fontes (StackOverflow, GitHub, DuckDuckGo) mas não encontrei nada relevante para "${user}"... ☕😅\n\n💡 **Dicas:**\n• Tenta ser mais específico sobre o erro\n• Inclui a linguagem de programação\n• Menciona a tecnologia que está usando`,
      `Hmm, pesquisei no StackOverflow, GitHub e DuckDuckGo mas não achei uma resposta boa 🤔\n\n**Que tal reformular?** Inclua:\n• Nome do erro específico\n• Linguagem/framework\n• O que você estava tentando fazer`,
      `Opa ${user}, não consegui encontrar algo relevante nas minhas fontes... ☕\n\n**Para me ajudar a ajudar você:**\n• Seja mais descritivo sobre o problema\n• Inclua detalhes técnicos específicos\n• Mencione o contexto (web, mobile, desktop)`,
      `Busquei em StackOverflow, GitHub e DuckDuckGo mas não rolou desta vez... 😅\n\n**Sugestões:**\n• Use termos mais técnicos\n• Inclua a stack tecnológica\n• Descreva o comportamento esperado vs atual`
    ];
    return noResultTemplates[Math.floor(Math.random() * noResultTemplates.length)];
  }
  
  const templates = {
    StackOverflow: [
      `Olha ${user}, encontrei isso no StackOverflow (score: ${result.relevanceScore?.toFixed(2)}) 👇\n**${result.title}**\n🔗 ${result.link}\n\n${result.isAnswered ? '✅ Pergunta já respondida!' : '⏳ Ainda aguardando resposta'}\n${result.tags ? `📋 **Tags:** ${result.tags.join(', ')}` : ''}`,
      `Achei algo promissor no StackOverflow ☕\n**${result.title}**\n${result.link}\n\n💡 **Score:** ${result.score || 'N/A'} pontos | ${result.isAnswered ? '✅ Respondida' : '❓ Sem resposta ainda'}\n${result.tags ? `🏷️ ${result.tags.join(' • ')}` : ''}`,
      `Parece que isso pode resolver, ${user} 💙\n**${result.title}**\n${result.link}\n\n${result.isAnswered ? '🎯 Essa pergunta tem resposta aceita!' : '🤔 Pergunta em aberto'}\n${result.tags ? `📌 **Relacionado a:** ${result.tags.join(', ')}` : ''}`
    ],
    GitHub: [
      `Encontrei este repositório que pode ajudar, ${user} 🚀\n**${result.title}**\n${result.link}\n\n⭐ **${result.stars || 0}** stars | 💻 **${result.language || 'Multi-linguagem'}**\n${result.description ? `📄 ${result.description}` : ''}`,
      `Olha esse projeto no GitHub ☕\n**${result.title}** (${result.stars || 0}⭐)\n${result.description || 'Repositório relevante para sua busca'}\n🔗 ${result.link}\n\n${result.language ? `🏷️ **Linguagem principal:** ${result.language}` : ''}`,
      `Repo interessante que encontrei 💙\n**${result.title}**\n${result.link}\n\n📊 **Popularidade:** ${result.stars || 0} stars\n${result.description ? `ℹ️ **Sobre:** ${result.description.substring(0, 100)}${result.description.length > 100 ? '...' : ''}` : ''}`
    ],
    DuckDuckGo: [
      `Encontrei isso no DuckDuckGo que pode ser útil, ${user} 🦆\n**${result.title}**\n${result.link}\n\n${result.description ? `📝 **Resumo:** ${result.description.substring(0, 150)}${result.description.length > 150 ? '...' : ''}` : ''}`,
      `DuckDuckGo trouxe este resultado ☕\n**${result.title}**\n${result.link}\n\n${result.abstract ? `💡 **Info:** ${result.abstract.substring(0, 120)}${result.abstract.length > 120 ? '...' : ''}` : ''}`,
      `Achei essa fonte no DuckDuckGo 💙\n**${result.title}**\n${result.link}\n\n${result.description ? `📖 ${result.description.substring(0, 130)}${result.description.length > 130 ? '...' : ''}` : ''}`
    ]
  };
  
  const sourceTemplates = templates[result.source] || templates.StackOverflow;
  const template = sourceTemplates[Math.floor(Math.random() * sourceTemplates.length)];
  
  return template;
}

// === FUNÇÃO PRINCIPAL ===
async function handleTechnicalHelp(message) {
  const content = message.content;
  
  // Verificar se é uma solicitação de ajuda técnica
  if (!isTechnicalHelpRequest(content)) {
    return false; // Não é uma dúvida técnica
  }
  
  debugLog('Processando ajuda técnica para:', message.author.username);
  
  try {
    // Extrair contexto técnico
    const query = extractTechnicalContext(content);
    
    if (!query || query.trim().length < 3) {
      await message.reply(`${message.author.username}, não consegui entender bem sua dúvida... ☕😅 Pode explicar melhor o problema?`);
      return true;
    }
    
    // Buscar solução
    const result = await smartSearch(query);
    
    // Formar resposta
    const response = buildIntelligentResponse(result, message.author.username);
    
    await message.reply(response);
    return true;
    
  } catch (error) {
    debugLog('Erro ao processar ajuda técnica:', error);
    await message.reply(`Opa, deu um erro interno aqui... 🐛☕ Tenta de novo em alguns segundos?`);
    return true;
  }
}

// === UTILITÁRIOS ===
function debugLog(message, data = null) {
  if (CONFIG.DEBUG) {
    console.log(`[TECH AGENT] ${message}`, data || '');
  }
}

// === CONFIGURAÇÃO PÚBLICA ===
function setDebugMode(enabled) {
  CONFIG.DEBUG = enabled;
}

function getCacheStats() {
  return {
    size: searchCache.size,
    keys: Array.from(searchCache.keys()).slice(0, 5) // Primeiras 5 chaves
  };
}

function clearCache() {
  const clearedSize = searchCache.size;
  searchCache.clear();
  cacheTimestamps.clear();
  debugLog('Cache limpo:', `${clearedSize} entradas removidas`);
  return clearedSize;
}

module.exports = {
  handleTechnicalHelp,
  isTechnicalHelpRequest,
  extractTechnicalContext,
  smartSearch,
  setDebugMode,
  getCacheStats,
  clearCache,
  // Funções de teste/utilitárias
  levenshtein,
  similarity,
  calculateRelevanceScore
};