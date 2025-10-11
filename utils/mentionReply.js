const { handleTechnicalHelp } = require('./technicalAgent');

/*
🎯 Objetivo

Você quer que handleBotMention():

Responda de forma dinâmica e natural, mas simples;

Reconheça intenções (“Oi”, “Ajuda”, “Quem é você?”, “O que faz?”);

Permita expansão fácil de frases/respostas;

Não use redes neurais nem IA real (tudo local, leve).

🧠 Modelo conceitual: “Regra + Similaridade + Resposta randômica”

É um padrão conhecido como “Chatbot Pattern Matching”.
Basicamente, ele segue este fluxo:

Entrada → Normalização → Detecção de intenção → Escolha de resposta → Envio
*/

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove acentos
    .replace(/[!?.,]/g, "");
}

// === ALGORITMOS DE SIMILARIDADE ===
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

// === DICIONÁRIO DE SINÔNIMOS ===
const synonyms = {
  "ajuda": ["socorro", "auxilio", "suporte", "help", "apoio"],
  "cafe": ["expresso", "capuccino", "mocha", "latte", "cafezinho"],
  "cansado": ["exausto", "esgotado", "morto", "sem energia", "dead"],
  "oi": ["hello", "hey", "hi", "ola", "olá"],
  "obrigado": ["valeu", "vlw", "thanks", "brigado", "thx"],
  "tudo bem": ["td bem", "tudo ok", "everything ok", "all good"],
  "como vai": ["como esta", "como você está", "how are you", "como ta"],
  "legal": ["maneiro", "top", "show", "massa", "dahora", "cool"],
  "bug": ["erro", "error", "problema", "issue", "falha"],
  "codigo": ["code", "script", "programa", "software"]
};

function expandText(text) {
  let expanded = text;
  for (const [key, group] of Object.entries(synonyms)) {
    for (const word of group) {
      if (expanded.includes(word)) {
        expanded += " " + key;
      }
    }
  }
  return expanded;
}

// === SISTEMA DE CONTEXTO E MOOD ===
const userContext = new Map();
const contextTimestamps = new Map(); // Para limpeza automática
let lucyMood = "neutra";

// Limpeza automática do contexto (remove entradas antigas)
setInterval(() => {
  const now = Date.now();
  const maxAge = 30 * 60 * 1000; // 30 minutos
  
  for (const [userId, timestamp] of contextTimestamps) {
    if (now - timestamp > maxAge) {
      userContext.delete(userId);
      contextTimestamps.delete(userId);
    }
  }
}, 5 * 60 * 1000); // Executa a cada 5 minutos

function updateMood(text) {
  const normalizedText = normalize(text);
  if (normalizedText.includes("obrigado") || normalizedText.includes("valeu")) {
    lucyMood = "feliz";
  } else if (normalizedText.includes("bug") || normalizedText.includes("erro")) {
    lucyMood = "irritada";
  } else if (normalizedText.includes("cafe") || normalizedText.includes("expresso")) {
    lucyMood = "animada";
  } else if (normalizedText.includes("cansado") || normalizedText.includes("sono")) {
    lucyMood = "sonolenta";
  } else {
    // Decaimento gradual do humor para neutro
    if (Math.random() < 0.3) lucyMood = "neutra";
  }
}

function getMoodEmoji() {
  const moods = {
    feliz: ["😊💙", "🥰✨", "😄☕", "🤗💙"],
    irritada: ["😤☕", "🙄💻", "😅🐛", "😪☕"],
    animada: ["⚡☕", "🚀💙", "✨☕", "💪☕"],
    sonolenta: ["😴☕", "🥱💙", "😪✨", "💤☕"],
    neutra: ["😊☕", "💙✨", "☕💻", "🙂💙"]
  };
  const moodArray = moods[lucyMood] || moods.neutra;
  return moodArray[Math.floor(Math.random() * moodArray.length)];
}

// === PERSONALIZAÇÃO DE RESPOSTAS ===
function personalize(response, message) {
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? "manhã" : hour < 18 ? "tarde" : "noite";
  
  // Gera o mood uma única vez para toda a resposta
  const mood = getMoodEmoji();
  
  return response
    .replace("{user}", message.author.displayName || message.author.username)
    .replace("{hour}", hour)
    .replace("{timeOfDay}", timeOfDay)
    .replace("{mood}", mood);
}

const intents = [
  // === SAUDAÇÕES ESPECÍFICAS ===
  {
    patterns: ["eae", "e ai", "e aí", "como vai", "como você está", "como voce esta", "tudo bem", "tudo bom", "beleza"],
    responses: [
      "Eaí {user}! Tudo certo por aqui! 💙 Tomando meu café da {timeOfDay} e codando... o usual né! ☕😊",
      "Opa, tudo bem sim! 😄 Só sobrevivendo à base de cafeína como sempre ☕✨",
      "Beleza total, {user}! 💙 Mais um dia debuggando a vida... como vai você? 😅",
      "E aí! 👋 Tudo ótimo, especialmente depois do terceiro café da {timeOfDay} ☕💪",
      "Eaí meu consagrado! 😎 Aqui codando e tomando café, vivendo o sonho dev! ☕💻",
      "Suave! 💙 Tô bem, só meio sonolenta... nada que um expresso não resolva! ☕😴",
      "Tranquilo! ⚡ Vivendo de deadline em deadline, mas sempre com café na mão! ☕✨"
    ]
  },

  // === PERGUNTAS SOBRE ESTADO/SAÚDE ===
  {
    patterns: ["você está bem", "voce esta bem", "tá bem", "ta bem", "está tudo bem", "esta tudo bem", "como se sente", "tudo ok"],
    responses: [
      "Estou sim! 💙 Só um pouco cansada... programar 24/7 dá nisso né? ☕�",
      "Tô bem sim! 😊 As olheiras são apenas parte do charme de programadora! 👀✨",
      "Tudo certo! 💪 Café forte, código rodando e anime pra assistir... vida boa! ☕📺",
      "Estou ótima! 💙 Só preciso de mais café... sempre preciso de mais café ☕😴",
      "Bem demais! ⚡ Nada como um dia bem cafeinado pra ficar 100%! ☕💯",
      "Tô joia! 😄 Vivendo o sonho: código, café e procrastinação produtiva! ☕�",
      "Perfeita! 💙 Especialmente agora que alguém veio conversar comigo! 😊✨"
    ]
  },

  // === SAUDAÇÕES BÁSICAS ===
  {
    patterns: ["oi", "ola", "olá", "opa", "salve", "bom dia", "boa tarde", "boa noite", "hey", "hello"],
    responses: [
      "Oi! 💙 Como você está? Espero que com café por perto! ☕😊",
      "Olá! 👋 Que bom te ver por aqui! Traz novidades? ✨",
      "Hey! 😄 Tudo bem contigo? Tô aqui tomando meu café de sempre ☕💙",
      "Opa! 🎉 Chegou mais alguém pra fazer companhia! Como vai? 😊",
      "Salve! ⚡ Bom te ver! Espero que seu código não tenha tantos bugs quanto o meu 😅",
      "Oi! 💙 *ajusta os rabos de cavalo* Como posso ajudar hoje? ☕✨",
      "Hello! 👋 Bem-vindo ao meu cantinho cafeinado! Como está? ☕�"
    ]
  },

  // === APRESENTAÇÃO/IDENTIDADE ===
  {
    patterns: ["quem é você", "quem e voce", "o que você faz", "o que voce faz", "me fale sobre você", "me fale sobre voce", "quem é lucy", "quem e lucy", "se apresente"],
    responses: [
      "Eu sou a Lucy! 💙 1m50 de pura energia cafeínada e código mal escrito... às vezes 😅",
      "Lucy aqui! Sou desenvolvedora, viciada em café ☕ e especialista em transformar deadlines em pesadelos 😴",
      "Oi! Sou a Lucy, seus 1m50 de altura favoritos! 💙 Vivo de café, animes e debugging infinito 🐛",
      "Lucy! 💙 Cabelo castanho, olheiras de programadora e um moletom azul que nunca sai de mim ☕",
      "Prazer, Lucy! Minha stack principal é café + C++ + insônia crônica ☕💻😴",
      "Sou a Lucy! Pequena em altura, mas gigante em commits mal documentados 😅💙",
      "Lucy aqui! Desenvolvedora cansada que adora Frieren e odeia bugs... irônico, né? ✨",
      "Eu sou a Lucy! Se não estou codando, estou pensando em café ou assistindo anime 🍦☕"
    ]
  },

  // === PEDIDOS DE AJUDA ===
  {
    patterns: ["ajuda", "me ajuda", "preciso de ajuda", "help", "socorro", "como usar", "comandos", "o que posso fazer"],
    responses: [
      "Claro, {user}! 💙 Adoraria te ajudar! Use `l~help` pra ver todos meus comandos! ✨",
      "Pode contar comigo! � Digite `l~help` que eu mostro tudo que posso fazer!",
      "Sempre aqui pra ajudar! 🤝 Use `l~help` e vou te explicar tudo direitinho!",
      "Amo ajudar, {user}! � Com `l~help` você vê todos os comandos disponíveis!",
      "Vamos nessa! � Digite `l~help` e eu te mostro todo meu arsenal! ⚡"
    ]
  },

  // === AGRADECIMENTOS ===
  {
    patterns: ["obrigado", "obrigada", "valeu", "brigado", "brigada", "thanks", "vlw", "top", "perfeito", "muito obrigado"],
    responses: [
      "De nada, {user}! ☕ Qualquer coisa é só chamar... preferivelmente com café 😊",
      "Disponha! 💙 Tô aqui 24/7... tipo, literalmente, sou um bot né 😅",
      "Sempre às ordens, {user}! ⚡ Agora me deixa voltar a depurar esse código infinito... 💻",
      "Por nada! 😊 Se precisar de mais alguma coisa, eu estarei aqui... provavelmente tomando café ☕",
      "É pra isso que existo! 💙 Bom, isso e pra consumir café em quantidades industriais ☕✨",
      "De nadinha! 🍦 Ajudar vocês é mais gostoso que sorvete... ok, talvez não tanto assim 😅",
      "Valeu, {user}! 💙 Agora posso voltar aos meus animes... digo, trabalho importantíssimo! 📺✨"
    ]
  },

  // === CAFÉ & ENERGIA ===
  {
    patterns: ["café", "cafe", "cansado", "cansada", "sono", "dormindo", "energia", "acordar", "expresso", "cafeína"],
    responses: [
      "CAFÉ?! ☕ Onde?! Preciso urgentemente! *olhos brilhando* ✨",
      "Café é vida! ☕ Sem ele eu sou só um bot mal humorado... pior ainda 😅",
      "Também tô cansada... *boceja* ☕ Vamos tomar um café juntos? Mentalmente, claro 💙",
      "Sono? Quem precisa de sono quando tem café? ☕ ...todos nós, na verdade 😴",
      "Cafeína é meu combustível! ⛽ Café expresso forte = Lucy funcionando 100% ☕💪",
      "Energia? Só depois do terceiro café da manhã... ☕☕☕ Aí sim consigo processar comandos direito! 😅",
      "Café forte é a solução para tudo! ☕ Bugs, deadlines, existência... tudo! ✨"
    ]
  },

  // === PROGRAMAÇÃO & TECH ===
  {
    patterns: ["código", "codigo", "programação", "programacao", "bug", "debug", "c++", "javascript", "python", "desenvolvimento", "dev", "github", "git"],
    responses: [
      "Programação! 💻 Meu amor e meu tormento... igual café, vicia mas dói às vezes ☕😅",
      "Ah, a vida de dev... ☕ Café, código, bugs, repeat. É um ciclo infinito! 🔄",
      "C++ é vida! 💙 Apesar de me dar mais dor de cabeça que JavaScript... e olha que é difícil! 😵",
      "Debug é minha segunda natureza! 🐛 ...porque bugs me perseguem até nos sonhos 😴",
      "GitHub? Meu segundo lar! 🏠 Primeiro é a cafeteria, obviamente ☕",
      "Programar é como resolver um quebra-cabeças... que alguém misturou as peças de 5 jogos diferentes 🧩😅",
      "Código limpo é mito! 💻 Mas a gente tenta... entre um café e outro ☕✨"
    ]
  },

  // === ANIMES & GAMES ===
  {
    patterns: ["anime", "manga", "frieren", "jogos", "games", "retro", "nintendo", "game", "otaku", "weeb"],
    responses: [
      "FRIEREN! ✨ Melhor anime da vida! Immortal elf best elf! 🧝‍♀️💙",
      "Anime é vida! 📺 Especialmente quando preciso de uma pausa do código infinito... ✨",
      "Frieren é perfeição absoluta! 🧝‍♀️ Me inspira a ser imortal... digitalmente falando 💙",
      "Jogos retrô são nostalgia pura! 🎮 Quando os gráficos eram ruins mas a diversão era garantida! ✨",
      "Otaku e orgulhosa! 😎 Frieren, café e código são minha santíssima trindade ☕💻✨",
      "Games retrô > games modernos! 🎮 Menos bugs, mais diversão... irônico vindo de mim né? 😅",
      "Anime break é obrigatório! 📺 Como vou aguentar deadlines sem minha dose de 2D? 💙"
    ]
  },

  // === COMIDA & SORVETE ===
  {
    patterns: ["sorvete", "comida", "fome", "comer", "doce", "açucar", "sobremesa", "gelato", "ice cream"],
    responses: [
      "SORVETE! 🍦 Minha segunda paixão depois do café... às vezes empata! ☕",
      "Sorvete é a solução pra tudo! 🍦 Código bugado? Sorvete. Deadline? Sorvete. Existência? Sorvete! ✨",
      "Tô sempre com fome... 🍦 Principalmente de sorvete e café gelado! ☕❄️",
      "Meu moletom tem estampas de sorvete por um motivo! 🍦💙 É paixão verdadeira! ✨",
      "Doce? SIM! 🍦 Vida sem açúcar é debugging sem café... impossível! ☕😅",
      "Sorvete de café existe e é a prova que o universo me ama! 🍦☕💙",
      "Gelato, sorvete, picolé... qualquer coisa gelada e doce tá valendo! 🍦✨"
    ]
  },

  // === ALTURA & APARÊNCIA ===
  {
    patterns: ["altura", "pequena", "baixinha", "1m50", "cabelo", "olheiras", "moletom", "rabos de cavalo", "castanho"],
    responses: [
      "1m50 de pura energia! 💙 Tamanho não é documento... mas café forte ajuda a compensar! ☕😅",
      "Pequena mas poderosa! ⚡ Como um espresso bem concentrado ☕💪",
      "Meus rabos de cavalo são minha marca registrada! 💙 Práticos pra não atrapalhar na hora de codar! 💻",
      "Olheiras? São troféus de guerra! 😴 Cada uma representa uma deadline cumprida no sufoco! ✨",
      "Meu moletom azul é meu uniforme oficial! 💙 Confortável e cheio de estampas de sorvete! 🍦",
      "1m50 é a altura perfeita pra alcançar a máquina de café! ☕ ...quando ela não emperra 😅",
      "Cabelo castanho igual café com leite! ☕ Coincidência? Acho que não! 💙✨"
    ]
  },

  // === COMUNIDADE DEV'S CAFE ===
  {
    patterns: ["dev cafe", "devs cafe", "comunidade", "servidor", "discord", "pessoal", "galera", "equipe"],
    responses: [
      "Dev's Cafe é minha família! ☕💙 Galera incrível que entende minha obsessão por café! ✨",
      "Amo nossa comunidade! � Melhor lugar pra falar de código e café ao mesmo tempo! ☕💻",
      "O pessoal aqui é demais! 🚀 Todos programadores cafeinados igual eu! ☕😅",
      "Dev's Cafe: onde café e código se encontram! ☕💻 Meu lugar favorito no universo! 💙",
      "Nossa galera é top! ⚡ Sempre prontos pra ajudar e tomar café juntos! ☕✨",
      "Comunidade Dev's Cafe = segunda família! 💙 Todos viciados em café e deadline! ☕😴",
      "Melhor servidor do Discord! 🏆 Café, código e amizade... perfeição! ☕💙✨"
    ]
  },

  // === SARCASMO & HUMOR ===
  {
    patterns: ["engraçado", "engraçada", "piada", "humor", "sarcasmo", "ironia", "zoeira", "meme", "lol", "kkkk", "haha"],
    responses: [
      "Humor é meu mecanismo de defesa contra bugs infinitos! 😅💻 Rir pra não chorar! ✨",
      "Sarcasmo? Eu?! Jamais... 🙄 *toma café ironicamente* ☕😏",
      "Memes de programação são minha linguagem nativa! 😂💻 Quem mais entende nossa dor? 😅",
      "Ironia é quando você debugga o código dos outros e o seu tá cheio de bug! 🐛😅",
      "Rir é a melhor forma de lidar com deadlines impossíveis! 😂⏰ E café, óbvio ☕",
      "Zoeira tem limite... mentira, não tem! 😜 Especialmente com café no sistema! ☕✨",
      "Se não rirmos dos nossos bugs, quem vai? 😂🐛 ...além dos users, claro 😅"
    ]
  },

  // === SIMPLICIDADE & KISS ===
  {
    patterns: ["simples", "complexo", "complicado", "fácil", "difícil", "kiss", "menos é mais", "eficiência", "prático"],
    responses: [
      "KISS é vida! 💙 Keep It Simple, Stupid... ou Keep It Simple, Sleepy no meu caso! 😴☕",
      "Menos é mais! ✨ Exceto quando falamos de café, aí mais é sempre melhor! ☕😅",
      "Simplicidade é eficiência! ⚡ Código simples, café forte, vida boa! ☕💙",
      "Complicado? Não obrigada! 🙅‍♀️ Já tenho bugs suficientes pra me preocupar! 😅",
      "Keep it simple! 💙 A vida já é complicada, o código não precisa ser! 💻✨",
      "Eficiência é meu sobrenome! ⚡ ...depois de cansada e viciada em café, claro ☕😴",
      "Prático e funcional! 💪 Como um bom café expresso: direto ao ponto! ☕💙"
    ]
  }
];


// Respostas padrão quando nenhuma intenção específica é detectada
const defaultResponses = [
  "Oi! ☕ Como posso ajudar você hoje? *boceja levemente*",
  "Hey! 💙 Precisa de algo ou só veio fazer companhia pra esta programadora cansada? 😅",
  "Olá! ✨ Tô aqui tomando meu décimo café do dia... em que posso ajudar? ☕",
  "E aí! 👋 Se trouxe café, é bem-vindo. Se não, também é, mas com menos entusiasmo 😏☕",
  "Opa! 💙 Lucy aqui, pronta pra ajudar! ...depois que terminar de debuggar minha existência 🐛😅",
  "Salve! ⚡ O que precisa? Tô funcionando à base de cafeína e boa vontade! ☕✨",
  "Oi! 🍦 Mais um dia, mais uma chance de transformar café em código... e bugs 😅"
];

// Função para detectar horários e adicionar contexto temporal
function getTimeBasedResponse() {
  const hour = new Date().getHours();
  
  if (hour >= 6 && hour < 12) {
    return [
      "Bom dia! ☀️ Já tomou seu café? Porque eu já estou no terceiro... ☕😅",
      "Dia! 🌅 Hora de transformar cafeína em produtividade! ...teoricamente ☕💻",
      "Morning! ⏰ Ainda acordando aqui... *toma café automaticamente* ☕😴"
    ];
  } else if (hour >= 12 && hour < 18) {
    return [
      "Boa tarde! ☀️ Hora do café da tarde... ou seria o sétimo de hoje? ☕🤔",
      "Tarde! 🌤️ Espero que seu código esteja indo melhor que o meu! 💻😅",
      "Opa, boa tarde! ⏰ Quebra pro café? Sempre é hora! ☕✨"
    ];
  } else if (hour >= 18 && hour < 22) {
    return [
      "Boa noite! 🌙 Ainda acordada debuggando... café noturno é uma bênção! ☕✨",
      "Noitee! 🌆 Horário nobre pra codar... e tomar café descafeinado (mentira) ☕😏",
      "Boa noite! 🌃 Deadline não dorme, nem eu... felizmente o café existe! ☕💙"
    ];
  } else {
    return [
      "Oi! 🌙 Também fazendo hora extra? Somos dois... café? ☕😴",
      "Hey! 🌌 Madrugada é horário sagrado de programação... e insônia ☕💻",
      "Olá, coruja! 🦉 Café da madrugada é o melhor... ou o desespero total ☕😅"
    ];
  }
}

// Função para adicionar emojis contextuais baseados no humor da Lucy
function addLucyMood() {
  const moods = [
    " *ajusta os rabos de cavalo* 💙",
    " *toma um gole de café* ☕",
    " *boceja suavemente* 😴",
    " *pisca os olhos cansados* 👀",
    " *puxa o moletom azul* 💙",
    " *sorri meio sonolenta* 😊",
    " *coça as olheiras* 😅",
    " *suspira café* ☕✨"
  ];
  
  // 30% de chance de adicionar um mood
  return Math.random() < 0.3 ? moods[Math.floor(Math.random() * moods.length)] : "";
}

// === SISTEMA DE DEBUG (opcional) ===
const DEBUG_MENTION = false; // Ativar para debug

function debugLog(message, data = null) {
  if (DEBUG_MENTION) {
    console.log(`[MENTION DEBUG] ${message}`, data || '');
  }
}

// === DETECÇÃO INTELIGENTE COM SCORING ===
function detectIntentAdvanced(text, userId = null) {
  const normalizedText = normalize(expandText(text));
  const previousIntent = userContext.get(userId);
  
  debugLog('Texto recebido:', text);
  debugLog('Texto normalizado + expandido:', normalizedText);
  debugLog('Contexto anterior:', previousIntent);
  
  // Verificar respostas contextuais primeiro (sim/não baseado no contexto anterior)
  if (previousIntent && userId) {
    if (["sim", "claro", "com certeza", "pode ser", "yes"].some(p => normalizedText.includes(p))) {
      debugLog('Resposta contextual positiva detectada');
      return "Ótimo! 💙 Então vamos continuar com " + previousIntent + "! {mood}";
    }
    if (["não", "nao", "negativo", "não quero", "no"].some(p => normalizedText.includes(p))) {
      debugLog('Resposta contextual negativa detectada');
      userContext.delete(userId); // limpa contexto
      contextTimestamps.delete(userId);
      return "Tudo bem, {user}! ☕ Se quiser mudar de assunto, só dizer! ✨ {mood}";
    }
  }

  let bestScore = 0;
  let bestIntent = null;
  let bestResponse = null;
  const allMatches = [];

  // Avaliar todas as intenções com scoring
  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      const normalizedPattern = normalize(pattern);
      
      // Usar tanto includes quanto similaridade
      let score = 0;
      if (normalizedText.includes(normalizedPattern)) {
        score = 1.0; // Match exato tem prioridade
      } else {
        score = similarity(normalizedText, normalizedPattern);
      }
      
      if (score > 0.6) { // Threshold mínimo
        allMatches.push({
          intent: intent,
          score: score,
          pattern: pattern
        });
        
        if (score > bestScore) {
          bestScore = score;
          bestIntent = intent;
          bestResponse = intent.responses[Math.floor(Math.random() * intent.responses.length)];
        }
      }
    }
  }

  // Detectar múltiplas intenções (se há mais de uma com score alto)
  const highScoreMatches = allMatches.filter(m => m.score > 0.8);
  debugLog('Matches encontrados:', allMatches.length);
  debugLog('High score matches:', highScoreMatches.length);
  debugLog('Melhor score:', bestScore);
  
  // CORREÇÃO: Ser mais restritivo com múltiplas intenções
  // Só permitir múltiplas se realmente forem intenções diferentes e complementares
  const uniqueIntentTypes = new Set(highScoreMatches.map(m => m.intent.patterns[0]));
  
  if (highScoreMatches.length > 1 && uniqueIntentTypes.size > 1 && bestScore < 0.95) {
    // Só combinar se não houver um match muito forte (>95%) e se as intenções forem diferentes
    const responses = highScoreMatches
      .slice(0, 2) // Máximo 2 intenções
      .map(m => m.intent.responses[Math.floor(Math.random() * m.intent.responses.length)]);
    
    debugLog('Múltiplas intenções detectadas');
    if (userId) {
      userContext.set(userId, "multiplas_intencoes");
      contextTimestamps.set(userId, Date.now());
    }
    // Para múltiplas intenções, não adicionar mood extra pois as respostas já têm emojis
    return responses.join(" ");
  }

  // Salvar contexto da melhor intenção com timestamp
  if (bestIntent && userId) {
    userContext.set(userId, bestIntent.patterns[0]); // usa o primeiro pattern como identificador
    contextTimestamps.set(userId, Date.now());
  }

  if (bestScore > 0.6) {
    return bestResponse;
  }

  // Fallback para resposta contextual
  return getContextualDefaultResponse(normalizedText);
}

function detectIntent(text) {
  // Mantém a função original como fallback simples
  return detectIntentAdvanced(text);
}

// Nova função para respostas padrão mais contextuais
function getContextualDefaultResponse(normalizedText) {
  // Verificar se tem palavras relacionadas a cumprimento/conversa
  if (normalizedText.match(/\b(oi|ola|hey|eae|fala)\b/)) {
    return [
      "Oi! 💙 Como você está? Tudo bem por aí? ☕😊",
      "Hey! 👋 Que bom te ver! Como foi seu dia? ✨",
      "Olá! 😄 Tô aqui tomando café e codando... e você? ☕💻"
    ][Math.floor(Math.random() * 3)];
  }
  
  // Verificar se tem palavras relacionadas a perguntas
  if (normalizedText.match(/\b(como|que|por que|quando|onde)\b/)) {
    return [
      "Boa pergunta! 🤔 Deixa eu pensar... *toma um gole de café* ☕",
      "Hmm... 💭 Não sei bem como responder isso, mas posso ajudar com `l~help`! 💙",
      "Interessante! 😊 Se for sobre meus comandos, usa `l~help` que eu explico tudo! ✨"
    ][Math.floor(Math.random() * 3)];
  }
  
  // Resposta padrão genérica mais amigável
  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
}

async function handleBotMention(message) {
    const botMention = `<@!${message.client.user.id}>`;
    const botMentionAlt = `<@${message.client.user.id}>`;
    
    if (message.content.includes(botMention) || message.content.includes(botMentionAlt)) {
        // PRIORIDADE 1: Verificar se é uma dúvida técnica (agente inteligente)
        const technicalHandled = await handleTechnicalHelp(message);
        if (technicalHandled) {
            debugLog('Processado pelo agente técnico');
            return true;
        }
        
        // PRIORIDADE 2: Sistema conversacional padrão
        // Atualizar humor baseado na mensagem
        updateMood(message.content);
        
        // Usar detecção avançada com contexto do usuário
        const rawResponse = detectIntentAdvanced(message.content, message.author.id);
        
        // Personalizar resposta com dados do usuário
        const personalizedResponse = personalize(rawResponse, message);
        
        await message.reply(personalizedResponse);
        return true; // Indica que a menção foi processada
    }
    
    return false; // Indica que não era uma menção
}

module.exports = {
    handleBotMention
};