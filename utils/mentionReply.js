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

const intents = [
  // === SAUDAÇÕES ===
  {
    patterns: ["oi", "ola", "olá", "eae", "e ai", "opa", "salve", "bom dia", "boa tarde", "boa noite", "hey", "hello"],
    responses: [
      "Oi! *boceja* Tudo bem? ☕",
      "Eaí! Mais um dia, mais uma deadline... 😴",
      "Olá! Precisa de algo ou só veio me acordar? 👋",
      "Hey! Espero que tenha café por aí, porque eu preciso de um... ☕",
      "Salve! Tô aqui, meio sonolenta, mas funcionando! 💤",
      "Opa! Se trouxe café, é meu novo melhor amigo ☕✨",
      "Bom dia! ...ou seria boa tarde? Perdi a noção do tempo programando 🕐",
      "Olá! Tô aqui sobrevivendo à base de café e força de vontade 💪☕"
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
      "Claro! *toma um gole de café* ☕ O que você precisa? Digite `l~help` para ver meus comandos!",
      "Ajuda? Minha especialidade! 💙 Use `l~help` e veja toda minha magia... ou quase toda 😅",
      "Socorro aceito! 🆘 Tenta `l~help` primeiro, se não resolver, me chama de novo ☕",
      "Posso ajudar sim! *ajusta os rabos de cavalo* 💙 Começa com `l~help` que eu te mostro o caminho ✨",
      "Help incoming! ⚡ Digite `l~help` e descubra tudo que sei fazer... spoiler: é bastante coisa! 😎",
      "Tô aqui pra isso! 💪 `l~help` vai te mostrar todos meus comandos. KISS, né? Simples e eficiente! 💙",
      "Ajuda é meu segundo nome! ...na verdade é Lucy mesmo, mas enfim 😅 Tenta `l~help`! ☕"
    ]
  },

  // === AGRADECIMENTOS ===
  {
    patterns: ["obrigado", "obrigada", "valeu", "brigado", "brigada", "thanks", "vlw", "top", "perfeito", "muito obrigado"],
    responses: [
      "De nada! ☕ Qualquer coisa é só chamar... preferivelmente com café 😊",
      "Disponha! 💙 Tô aqui 24/7... tipo, literalmente, sou um bot né 😅",
      "Sempre às ordens! ⚡ Agora me deixa voltar a depurar esse código infinito... 💻",
      "Por nada! 😊 Se precisar de mais alguma coisa, eu estarei aqui... provavelmente tomando café ☕",
      "É pra isso que existo! 💙 Bom, isso e pra consumir café em quantidades industriais ☕✨",
      "De nadinha! 🍦 Ajudar vocês é mais gostoso que sorvete... ok, talvez não tanto assim 😅",
      "Valeu! 💙 Agora posso voltar aos meus animes... digo, trabalho importantíssimo! 📺✨"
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

function detectIntent(text) {
  const normalizedText = normalize(text);
  
  // Verificar intenções específicas primeiro
  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      if (normalizedText.includes(normalize(pattern))) {
        const response = intent.responses[Math.floor(Math.random() * intent.responses.length)];
        return response + addLucyMood();
      }
    }
  }
  
  // Se nenhuma intenção específica foi detectada, verificar horário
  const hour = new Date().getHours();
  if ((hour >= 6 && hour < 10) || (hour >= 18 && hour < 20)) {
    const timeResponses = getTimeBasedResponse();
    const response = timeResponses[Math.floor(Math.random() * timeResponses.length)];
    return response + addLucyMood();
  }
  
  // Resposta padrão
  const response = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
  return response + addLucyMood();
}

async function handleBotMention(message) {
    const botMention = `<@!${message.client.user.id}>`;
    const botMentionAlt = `<@${message.client.user.id}>`;
    
    if (message.content.includes(botMention) || message.content.includes(botMentionAlt)) {
        const response = detectIntent(message.content);
        return message.reply(response);
    }
}

module.exports = {
    handleBotMention
};