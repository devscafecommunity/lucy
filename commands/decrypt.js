// Comando decrypt - Minigame de decodificação (metodologia KISS)
module.exports = {
  name: 'decrypt',
  description: 'Minigame de decodificação - decifre códigos e ganhe recompensas!',
  category: 'games',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      if (args.length === 0) {
        return this.showMain(message, prisma);
      }
      
      const action = args[0].toLowerCase();
      
      switch (action) {
        case 'start':
        case 'novo':
          return this.startNewChallenge(message, prisma);
        case 'stats':
        case 'estatisticas':
          return this.showStats(message, prisma);
        case 'ranking':
        case 'rank':
          return this.showRanking(message, prisma);
        case 'help':
        case 'ajuda':
          return this.showHelp(message);
        default:
          // Se não é um subcomando, tratar como tentativa de resposta
          return this.checkAnswer(message, args.join(' '), prisma);
      }
      
    } catch (error) {
      console.error('Erro no comando decrypt:', error);
      return message.reply('❌ Erro interno do sistema de decodificação.');
    }
  },
  
  async showMain(message, prisma) {
    // Verificar se já existe um desafio ativo para o usuário
    const activeChallenge = await this.getActiveChallenge(message.author.id, message.guild.id, prisma);
    const userStats = await this.getUserStats(message.author.id, message.guild.id, prisma);
    
    const embed = {
      title: '🔐 Decrypt - Minigame de Decodificação',
      description: '**Decifre códigos secretos e ganhe recompensas!**\n\n🎯 **Como Jogar:**\n• Use `l~decrypt start` para começar um novo desafio\n• Digite `l~decrypt [sua resposta]` para tentar decifrar\n• Resolva rápido para ganhar bônus!',
      fields: [
        {
          name: '📊 Suas Estatísticas',
          value: `🏆 **Resolvidos:** ${userStats.solved}\n⚡ **Streak:** ${userStats.streak}\n💎 **Melhor Tempo:** ${userStats.bestTime > 0 ? userStats.bestTime + 's' : 'N/A'}\n📈 **Precisão:** ${userStats.accuracy}%`,
          inline: true
        },
        {
          name: '💰 Recompensas',
          value: '🪙 **Coins:** 10-50\n⭐ **XP:** 15-30\n⚡ **Bônus Velocidade:** +50%\n🔥 **Streak Bonus:** +25%',
          inline: true
        }
      ],
      color: 0x9932cc,
      footer: { text: 'Use l~decrypt help para ver todos os comandos' }
    };
    
    if (activeChallenge) {
      embed.fields.unshift({
        name: '🔴 Desafio Ativo',
        value: `**Código:** \`${activeChallenge.encrypted}\`\n**Tipo:** ${this.getCipherName(activeChallenge.cipher)}\n**Tempo:** ${Math.floor((Date.now() - activeChallenge.startTime) / 1000)}s`,
        inline: false
      });
      embed.description += '\n\n**⚠️ Você já tem um desafio ativo! Digite sua resposta para tentar resolver.**';
    }
    
    await prisma.$disconnect();
    return message.reply({ embeds: [embed] });
  },
  
  async startNewChallenge(message, prisma) {
    // Verificar se já tem desafio ativo
    const existingChallenge = await this.getActiveChallenge(message.author.id, message.guild.id, prisma);
    
    if (existingChallenge) {
      await prisma.$disconnect();
      return message.reply({
        embeds: [{
          title: '⚠️ Desafio Já Ativo',
          description: `Você já tem um desafio em andamento!\n\n**Código:** \`${existingChallenge.encrypted}\`\n**Tipo:** ${this.getCipherName(existingChallenge.cipher)}\n\nTermine este desafio primeiro ou use \`l~decrypt start\` para cancelar e começar um novo.`,
          color: 0xffa500
        }]
      });
    }
    
    // Gerar novo desafio
    const challenge = this.generateChallenge();
    const startTime = Date.now();
    
    // Salvar no banco
    await prisma.decryptChallenge.create({
      data: {
        userId: message.author.id,
        guildId: message.guild.id,
        original: challenge.original,
        encrypted: challenge.encrypted,
        cipher: challenge.cipher,
        difficulty: challenge.difficulty,
        startTime: new Date(startTime)
      }
    });
    
    await prisma.$disconnect();
    
    return message.reply({
      embeds: [{
        title: '🔐 Novo Desafio de Decodificação',
        description: `**Decifre este código:**\n\n\`\`\`\n${challenge.encrypted}\n\`\`\``,
        fields: [
          { name: '🔧 Tipo de Cifra', value: this.getCipherName(challenge.cipher), inline: true },
          { name: '📊 Dificuldade', value: this.getDifficultyDisplay(challenge.difficulty), inline: true },
          { name: '💡 Dica', value: challenge.hint, inline: false }
        ],
        color: 0x9932cc,
        footer: { text: 'Digite l~decrypt [sua resposta] para tentar resolver' }
      }]
    });
  },
  
  async checkAnswer(message, userAnswer, prisma) {
    const activeChallenge = await this.getActiveChallenge(message.author.id, message.guild.id, prisma);
    
    if (!activeChallenge) {
      await prisma.$disconnect();
      return message.reply('❌ Você não tem nenhum desafio ativo! Use `l~decrypt start` para começar.');
    }
    
    const timeElapsed = Math.floor((Date.now() - activeChallenge.startTime.getTime()) / 1000);
    const isCorrect = userAnswer.toLowerCase().trim() === activeChallenge.original.toLowerCase().trim();
    
    if (isCorrect) {
      // Calcular recompensas
      const rewards = this.calculateRewards(activeChallenge.difficulty, timeElapsed);
      const userStats = await this.getUserStats(message.author.id, message.guild.id, prisma);
      
      // Atualizar estatísticas
      await this.updateUserStats(message.author.id, message.guild.id, true, timeElapsed, prisma);
      
      // Dar recompensas
      await this.giveRewards(message.author.id, message.guild.id, rewards, prisma);
      
      // Verificar conquistas desbloqueadas
      let achievementNotification = '';
      try {
        const achievementsModule = require('./achievements');
        const userData = await achievementsModule.getUserCompleteData(message.author.id, message.guild.id, prisma);
        const unlockedAchievements = await achievementsModule.checkAchievements(userData);
        
        // Filtrar conquistas relacionadas ao decrypt
        const decryptAchievements = unlockedAchievements.filter(a => 
          ['first_decrypt', 'speed_decoder', 'decrypt_master'].includes(a.id)
        );
        
        if (decryptAchievements.length > 0) {
          setTimeout(async () => {
            try {
              const embed = {
                color: 0x00ff00,
                title: '🎉 Nova Conquista Desbloqueada!',
                description: `**${message.author.username}** desbloqueou: ${decryptAchievements[0].emoji} **${decryptAchievements[0].name}**`,
                timestamp: new Date(),
                footer: { text: 'Use l~achievements para ver todas suas conquistas!' }
              };
              await message.channel.send({ embeds: [embed] });
            } catch (error) {
              console.log('Erro enviando notificação de conquista:', error.message);
            }
          }, 1000);
          
          await achievementsModule.giveRewards(message.author.id, message.guild.id, decryptAchievements, prisma);
        }
      } catch (error) {
        console.log('Erro verificando conquistas decrypt:', error.message);
      }
      
      // Remover desafio
      await prisma.decryptChallenge.deleteMany({
        where: {
          userId: message.author.id,
          guildId: message.guild.id
        }
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '🎉 Código Decifrado!',
          description: `**Parabéns! Você decifrou o código corretamente!**\n\n**Resposta:** ${activeChallenge.original}\n**Seu Tempo:** ${timeElapsed}s`,
          fields: [
            { name: '💰 Recompensas', value: `🪙 **+${rewards.coins}** coins\n⭐ **+${rewards.xp}** XP`, inline: true },
            { name: '🔥 Bônus', value: rewards.bonusText, inline: true },
            { name: '📊 Nova Streak', value: `${userStats.streak + 1} desafios`, inline: true }
          ],
          color: 0x00ff00,
          footer: { text: 'Use l~decrypt start para um novo desafio!' }
        }]
      });
    } else {
      // Resposta incorreta
      await this.updateUserStats(message.author.id, message.guild.id, false, timeElapsed, prisma);
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '❌ Resposta Incorreta',
          description: `**Tente novamente!**\n\n**Código:** \`${activeChallenge.encrypted}\`\n**Sua Resposta:** ${userAnswer}\n**Tempo Decorrido:** ${timeElapsed}s`,
          fields: [
            { name: '💡 Dica', value: this.getHintForCipher(activeChallenge.cipher), inline: false }
          ],
          color: 0xff4444,
          footer: { text: 'Continue tentando! Use l~decrypt start para um novo desafio.' }
        }]
      });
    }
  },
  
  generateChallenge() {
    const phrases = [
      'Hello World',
      'This is a secret message',
      'Coding is fun',
      'Decrypt this code',
      'Lucy Bot rocks',
      'Programming challenge',
      'Security through obscurity',
      'The quick brown fox',
      'Data encryption works',
      'Algorithms are powerful',
      'Binary code rules',
      'Cyber security matters',
      'Open source rocks',
      'Machine learning',
      'Artificial intelligence',
      'Software development',
      'Computer science',
      'Information technology',
      'Digital transformation',
      'Technology innovation'
    ];
    
    const ciphers = ['caesar', 'reverse', 'atbash', 'morse'];
    const difficulties = ['easy', 'medium', 'hard'];
    
    const original = phrases[Math.floor(Math.random() * phrases.length)];
    const cipher = ciphers[Math.floor(Math.random() * ciphers.length)];
    const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
    
    let encrypted;
    let hint;
    
    switch (cipher) {
      case 'caesar':
        const shift = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 3 : Math.floor(Math.random() * 25) + 1;
        encrypted = this.caesarCipher(original, shift);
        hint = difficulty === 'easy' ? 'Cada letra foi deslocada 1 posição no alfabeto' : 
               difficulty === 'medium' ? 'Cifra de César com deslocamento 3' : 
               'Cifra de César com deslocamento aleatório';
        break;
        
      case 'reverse':
        encrypted = original.split('').reverse().join('');
        hint = 'O texto foi invertido';
        break;
        
      case 'atbash':
        encrypted = this.atbashCipher(original);
        hint = 'Cifra Atbash: A=Z, B=Y, C=X...';
        break;
        
      case 'morse':
        encrypted = this.morseCode(original);
        hint = 'Código Morse: pontos e traços';
        break;
        
      default:
        encrypted = this.caesarCipher(original, 1);
        hint = 'Cada letra foi deslocada 1 posição';
    }
    
    return { original, encrypted, cipher, difficulty, hint };
  },
  
  caesarCipher(text, shift) {
    return text.split('').map(char => {
      if (char.match(/[a-z]/i)) {
        const base = char.charCodeAt(0) >= 65 && char.charCodeAt(0) <= 90 ? 65 : 97;
        return String.fromCharCode(((char.charCodeAt(0) - base + shift) % 26) + base);
      }
      return char;
    }).join('');
  },
  
  atbashCipher(text) {
    return text.split('').map(char => {
      if (char.match(/[a-z]/i)) {
        const base = char.charCodeAt(0) >= 65 && char.charCodeAt(0) <= 90 ? 65 : 97;
        return String.fromCharCode((25 - (char.charCodeAt(0) - base)) + base);
      }
      return char;
    }).join('');
  },
  
  morseCode(text) {
    const morseMap = {
      'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
      'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
      'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
      'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
      'Y': '-.--', 'Z': '--..', ' ': '/'
    };
    
    return text.toUpperCase().split('').map(char => morseMap[char] || char).join(' ');
  },
  
  calculateRewards(difficulty, timeElapsed) {
    let baseCoins = difficulty === 'easy' ? 15 : difficulty === 'medium' ? 25 : 40;
    let baseXP = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 30 : 50;
    
    // Bônus de velocidade
    let speedBonus = 1;
    let bonusText = 'Nenhum bônus';
    
    if (timeElapsed <= 10) {
      speedBonus = 1.5;
      bonusText = '⚡ Bônus de Velocidade (+50%)';
    } else if (timeElapsed <= 30) {
      speedBonus = 1.25;
      bonusText = '🚀 Bônus Rápido (+25%)';
    }
    
    return {
      coins: Math.floor(baseCoins * speedBonus),
      xp: Math.floor(baseXP * speedBonus),
      bonusText
    };
  },
  
  async giveRewards(userId, guildId, rewards, prisma) {
    // Dar coins
    await prisma.economy.upsert({
      where: { userId_guildId: { userId, guildId } },
      update: { coins: { increment: rewards.coins } },
      create: { userId, guildId, coins: rewards.coins + 100 }
    });
    
    // Dar XP
    const { giveXP } = require('../utils/xpSystem');
    await giveXP(userId, guildId, 1); // XP base do sistema
  },
  
  async getUserStats(userId, guildId, prisma) {
    let stats = await prisma.decryptStats.findUnique({
      where: { userId_guildId: { userId, guildId } }
    });
    
    if (!stats) {
      stats = await prisma.decryptStats.create({
        data: {
          userId,
          guildId,
          solved: 0,
          attempted: 0,
          streak: 0,
          bestTime: 0
        }
      });
    }
    
    const accuracy = stats.attempted > 0 ? Math.round((stats.solved / stats.attempted) * 100) : 0;
    return { ...stats, accuracy };
  },
  
  async updateUserStats(userId, guildId, success, timeElapsed, prisma) {
    const stats = await this.getUserStats(userId, guildId, prisma);
    
    const updateData = {
      attempted: { increment: 1 },
      streak: success ? { increment: 1 } : 0
    };
    
    if (success) {
      updateData.solved = { increment: 1 };
      if (stats.bestTime === 0 || timeElapsed < stats.bestTime) {
        updateData.bestTime = timeElapsed;
      }
    }
    
    await prisma.decryptStats.update({
      where: { userId_guildId: { userId, guildId } },
      data: updateData
    });
  },
  
  async getActiveChallenge(userId, guildId, prisma) {
    return await prisma.decryptChallenge.findFirst({
      where: { userId, guildId }
    });
  },
  
  async showStats(message, prisma) {
    const user = message.mentions.users.first() || message.author;
    const stats = await this.getUserStats(user.id, message.guild.id, prisma);
    
    await prisma.$disconnect();
    
    return message.reply({
      embeds: [{
        title: `📊 Estatísticas de Decrypt - ${user.username}`,
        fields: [
          { name: '🏆 Desafios Resolvidos', value: stats.solved.toString(), inline: true },
          { name: '🎯 Tentativas Totais', value: stats.attempted.toString(), inline: true },
          { name: '📈 Precisão', value: `${stats.accuracy}%`, inline: true },
          { name: '🔥 Streak Atual', value: stats.streak.toString(), inline: true },
          { name: '⚡ Melhor Tempo', value: stats.bestTime > 0 ? `${stats.bestTime}s` : 'N/A', inline: true },
          { name: '🏅 Nível', value: this.calculateLevel(stats.solved), inline: true }
        ],
        color: 0x9932cc,
        thumbnail: { url: user.displayAvatarURL() }
      }]
    });
  },
  
  async showRanking(message, prisma) {
    const topUsers = await prisma.decryptStats.findMany({
      where: { guildId: message.guild.id },
      orderBy: [
        { solved: 'desc' },
        { bestTime: 'asc' }
      ],
      take: 10
    });
    
    await prisma.$disconnect();
    
    if (topUsers.length === 0) {
      return message.reply('📊 Ainda não há estatísticas de decrypt neste servidor!');
    }
    
    const rankingText = await Promise.all(
      topUsers.map(async (stats, index) => {
        try {
          const user = await message.client.users.fetch(stats.userId);
          const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
          const accuracy = stats.attempted > 0 ? Math.round((stats.solved / stats.attempted) * 100) : 0;
          return `${medal} **${user.username}** - ${stats.solved} resolvidos (${accuracy}% precisão)`;
        } catch (error) {
          return `${index + 1}. Usuário Desconhecido - ${stats.solved} resolvidos`;
        }
      })
    );
    
    return message.reply({
      embeds: [{
        title: '🏆 Ranking de Decrypt',
        description: rankingText.join('\n'),
        color: 0xffd700,
        footer: { text: 'Top 10 melhores decodificadores' }
      }]
    });
  },
  
  async showHelp(message) {
    return message.reply({
      embeds: [{
        title: '🔐 Decrypt - Guia Completo',
        description: '**Minigame de decodificação de códigos secretos!**',
        fields: [
          {
            name: '🎮 Comandos Principais',
            value: '`l~decrypt` - Menu principal\n`l~decrypt start` - Novo desafio\n`l~decrypt [resposta]` - Tentar resolver\n`l~decrypt stats` - Suas estatísticas\n`l~decrypt ranking` - Top 10 do servidor',
            inline: false
          },
          {
            name: '🔧 Tipos de Cifra',
            value: '**Caesar:** Deslocamento de letras\n**Reverse:** Texto invertido\n**Atbash:** A=Z, B=Y, etc.\n**Morse:** Pontos e traços',
            inline: false
          },
          {
            name: '💰 Sistema de Recompensas',
            value: '🪙 **10-50 coins** por acerto\n⭐ **15-30 XP** por acerto\n⚡ **Bônus de velocidade** até +50%\n🔥 **Streak bonus** por sequências',
            inline: false
          },
          {
            name: '🏅 Dificuldades',
            value: '🟢 **Fácil:** Caesar +1, recompensa básica\n🟡 **Médio:** Caesar +3, recompensa maior\n🔴 **Difícil:** Deslocamento aleatório, máxima recompensa',
            inline: false
          }
        ],
        color: 0x9932cc,
        footer: { text: 'Dica: Resolva rápido para ganhar bônus!' }
      }]
    });
  },
  
  getCipherName(cipher) {
    const names = {
      'caesar': 'Cifra de César',
      'reverse': 'Inversão',
      'atbash': 'Cifra Atbash',
      'morse': 'Código Morse'
    };
    return names[cipher] || 'Desconhecido';
  },
  
  getDifficultyDisplay(difficulty) {
    const displays = {
      'easy': '🟢 Fácil',
      'medium': '🟡 Médio',
      'hard': '🔴 Difícil'
    };
    return displays[difficulty] || '❓ Desconhecido';
  },
  
  getHintForCipher(cipher) {
    const hints = {
      'caesar': 'Dica: Tente deslocar as letras para trás no alfabeto',
      'reverse': 'Dica: Leia o texto de trás para frente',
      'atbash': 'Dica: A=Z, B=Y, C=X... substitua as letras',
      'morse': 'Dica: . = ponto curto, - = traço longo, / = espaço'
    };
    return hints[cipher] || 'Analise o padrão do código';
  },
  
  calculateLevel(solved) {
    if (solved >= 100) return '🏆 Mestre Decodificador';
    if (solved >= 50) return '🥇 Expert';
    if (solved >= 25) return '🥈 Avançado';
    if (solved >= 10) return '🥉 Intermediário';
    if (solved >= 5) return '📚 Iniciante';
    return '🌱 Novato';
  }
};