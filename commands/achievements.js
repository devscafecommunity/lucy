// Comando achievements - Sistema de conquistas desbloqueáveis (metodologia KISS)
module.exports = {
  name: 'achievements',
  description: 'Ver suas conquistas desbloqueadas e progresso',
  category: 'social',
  adminOnly: false,
  
  async execute(message, args) {
    const user = message.mentions.users.first() || message.author;
    
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const subcommand = args[0]?.toLowerCase();
      
      switch (subcommand) {
        case 'list':
        case 'todas':
          return await this.showAllAchievements(message, user, prisma);
        case 'progress':
        case 'progresso':
          return await this.showProgress(message, user, prisma);
        case 'leaderboard':
        case 'ranking':
          return await this.showLeaderboard(message, prisma);
        case 'hidden':
        case 'secretas':
          return await this.showHiddenAchievements(message, user, prisma);
        default:
          return await this.showUserAchievements(message, user, prisma);
      }
      
    } catch (error) {
      console.error('Erro no comando achievements:', error);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  async showUserAchievements(message, user, prisma) {
    // Buscar dados completos do usuário
    const userData = await this.getUserCompleteData(user.id, message.guild.id, prisma);
    
    // Verificar quais conquistas foram desbloqueadas
    const unlockedAchievements = await this.checkAchievements(userData);
    
    // Calcular estatísticas
    const totalAchievements = this.getAllAchievements().length;
    const unlockedCount = unlockedAchievements.length;
    const progressPercent = Math.round((unlockedCount / totalAchievements) * 100);
    
    // Separar por categorias
    const categories = this.groupAchievementsByCategory(unlockedAchievements);
    
    const embed = {
      color: unlockedCount > 0 ? 0x00ff00 : 0x666666,
      title: `🏆 Conquistas de ${user.username}`,
      description: `**${unlockedCount}/${totalAchievements}** conquistas desbloqueadas (${progressPercent}%)`,
      fields: [],
      thumbnail: {
        url: user.displayAvatarURL()
      },
      footer: {
        text: `Use "l~achievements list" para ver todas • "l~achievements leaderboard" para ranking • "l~achievements hidden" para secretas`
      }
    };
    
    // Adicionar conquistas por categoria
    for (const [category, achievements] of Object.entries(categories)) {
      if (achievements.length > 0) {
        const achievementList = achievements.map(achievement => 
          `${achievement.emoji} **${achievement.name}**\n└ *${achievement.description}*`
        ).join('\n\n');
        
        embed.fields.push({
          name: `${this.getCategoryEmoji(category)} ${this.getCategoryName(category)}`,
          value: achievementList,
          inline: false
        });
      }
    }
    
    if (unlockedCount === 0) {
      embed.fields.push({
        name: '🌟 Comece sua jornada!',
        value: 'Você ainda não desbloqueou nenhuma conquista.\nUse comandos do bot para começar a desbloquear!',
        inline: false
      });
    }
    
    return message.reply({ embeds: [embed] });
  },
  
  async showAllAchievements(message, user, prisma) {
    const userData = await this.getUserCompleteData(user.id, message.guild.id, prisma);
    const unlockedAchievements = await this.checkAchievements(userData);
    const unlockedIds = unlockedAchievements.map(a => a.id);
    
    // Filtrar conquistas ocultas (só mostrar se desbloqueadas)
    const allAchievements = this.getAllAchievements().filter(achievement => 
      !achievement.hidden || unlockedIds.includes(achievement.id)
    );
    const categories = this.groupAllAchievementsByCategory(allAchievements, unlockedIds);
    
    const embed = {
      color: 0x4ecdc4,
      title: `🏆 Todas as Conquistas Disponíveis`,
      description: `Lista completa de conquistas do bot`,
      fields: [],
      footer: {
        text: `✅ = Desbloqueada • ❌ = Bloqueada • Use "l~achievements hidden" para ver conquistas secretas`
      }
    };
    
    for (const [category, achievements] of Object.entries(categories)) {
      const achievementList = achievements.map(achievement => {
        const status = unlockedIds.includes(achievement.id) ? '✅' : '❌';
        const reward = achievement.reward ? ` (+${achievement.reward.amount} coins)` : '';
        return `${status} ${achievement.emoji} **${achievement.name}**${reward}\n└ *${achievement.description}*`;
      }).join('\n\n');
      
      embed.fields.push({
        name: `${this.getCategoryEmoji(category)} ${this.getCategoryName(category)}`,
        value: achievementList,
        inline: false
      });
    }
    
    return message.reply({ embeds: [embed] });
  },

  async showHiddenAchievements(message, user, prisma) {
    const userData = await this.getUserCompleteData(user.id, message.guild.id, prisma);
    const unlockedAchievements = await this.checkAchievements(userData);
    const unlockedIds = unlockedAchievements.map(a => a.id);
    
    const hiddenAchievements = this.getAllAchievements().filter(achievement => achievement.hidden);
    const unlockedHidden = hiddenAchievements.filter(achievement => unlockedIds.includes(achievement.id));
    
    const embed = {
      color: 0x9b59b6,
      title: '🌟 Conquistas Secretas',
      description: unlockedHidden.length > 0 
        ? `Você descobriu ${unlockedHidden.length}/${hiddenAchievements.length} conquistas secretas!`
        : 'Você ainda não descobriu nenhuma conquista secreta...',
      fields: [],
      footer: {
        text: 'Conquistas secretas são desbloqueadas de formas especiais! Continue explorando.'
      }
    };
    
    if (unlockedHidden.length > 0) {
      const achievementList = unlockedHidden.map(achievement => {
        const reward = achievement.reward ? ` (+${achievement.reward.amount} coins)` : '';
        return `✅ ${achievement.emoji} **${achievement.name}**${reward}\n└ *${achievement.description}*`;
      }).join('\n\n');
      
      embed.fields.push({
        name: '🎭 Conquistas Descobertas',
        value: achievementList,
        inline: false
      });
    }
    
    embed.fields.push({
      name: '🔍 Dicas para Descobrir Mais',
      value: '• Use comandos em horários diferentes\n• Explore todas as funcionalidades do bot\n• Seja persistente e criativo\n• Algumas são baseadas em tempo ou eventos especiais',
      inline: false
    });
    
    return message.reply({ embeds: [embed] });
  },
  
  async showProgress(message, user, prisma) {
    const userData = await this.getUserCompleteData(user.id, message.guild.id, prisma);
    
    const embed = {
      color: 0x9b59b6,
      title: `📊 Progresso de Conquistas - ${user.username}`,
      description: `Seu progresso detalhado para desbloquear conquistas`,
      fields: [
        {
          name: '💰 Economia',
          value: `💰 Coins: **${userData.coins || 0}**\n🎰 Apostas vencidas: **${userData.apostasVencidas || 0}**\n💎 Itens comprados: **${userData.itensComprados || 0}**`,
          inline: true
        },
        {
          name: '🎮 Jogos',
          value: `🧠 Bug Hunts resolvidos: **${userData.bugHuntsResolvidos || 0}**\n⚔️ Code Golfs vencidos: **${userData.codeGolfsVencidos || 0}**\n🏴‍☠️ Hack puzzles resolvidos: **${userData.hackPuzzlesResolvidos || 0}**`,
          inline: true
        },
        {
          name: '📈 Social',
          value: `📊 Level: **${userData.level || 0}**\n📝 Mensagens enviadas: **${userData.messages || 0}**\n⭐ XP total: **${userData.xp || 0}**`,
          inline: true
        }
      ],
      thumbnail: {
        url: user.displayAvatarURL()
      },
      footer: {
        text: 'Continue usando os comandos para aumentar seu progresso!'
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async getUserCompleteData(userId, guildId, prisma) {
    // Buscar todos os dados necessários do usuário
    const [economy, userLevel, bugHuntStats, codeGolfStats, hackStats, transferStats, commandStats, decryptStats] = await Promise.all([
      // Economia
      prisma.economy.findFirst({
        where: { userId, guildId }
      }),
      // Level
      prisma.userLevel.findFirst({
        where: { userId, guildId }
      }),
      // Bug Hunt - contar modificações bem-sucedidas
      prisma.bugHuntModification.count({
        where: { userId, guildId, success: true }
      }),
      // Code Golf - contar vitórias
      prisma.codeGolf.count({
        where: {
          OR: [
            { challengerId: userId, result: 'challenger_wins' },
            { opponentId: userId, result: 'opponent_wins' }
          ],
          guildId
        }
      }),
      // Hack Game - contar puzzles resolvidos
      prisma.hackGame.count({
        where: { userId, guildId, success: true }
      }),
      // Estatísticas de transferências (se existir tabela)
      this.getTransferStats(userId, guildId, prisma),
      // Estatísticas de comandos únicos
      this.getCommandStats(userId, guildId, prisma),
      // Estatísticas de decrypt
      this.getDecryptStats(userId, guildId, prisma)
    ]);
    
    return {
      coins: economy?.coins || 0,
      level: userLevel?.level || 0,
      xp: userLevel?.xp || 0,
      messages: userLevel?.messages || 0,
      bugHuntsResolvidos: bugHuntStats,
      codeGolfsVencidos: codeGolfStats,
      hackPuzzlesResolvidos: hackStats,
      
      // Novos dados para conquistas expandidas
      dailyStreak: await this.getDailyStreak(userId, guildId, prisma),
      transfersSent: transferStats.count || 0,
      totalTransfersSent: transferStats.total || 0,
      uniqueCommands: commandStats.unique || 0,
      customizationCommands: commandStats.customization || 0,
      searchCommands: commandStats.search || 0,
      firstCommand: commandStats.firstCommand || null,
      midnightCommands: commandStats.midnight || 0,
      achievementChecks: await this.getAchievementChecks(userId, guildId, prisma),
      decrypt: decryptStats || { solved: 0, attempted: 0, streak: 0, bestTime: 0 }
    };
  },
  
  async checkAchievements(userData) {
    const allAchievements = this.getAllAchievements();
    const unlockedAchievements = [];
    
    for (const achievement of allAchievements) {
      if (achievement.condition(userData)) {
        unlockedAchievements.push(achievement);
      }
    }
    
    return unlockedAchievements;
  },
  
  getAllAchievements() {
    return [
      // Conquistas de Economia
      {
        id: 'first_coins',
        name: 'Primeiras Moedas',
        description: 'Ganhe suas primeiras 100 moedas',
        emoji: '💰',
        category: 'economy',
        reward: { type: 'coins', amount: 50 },
        condition: (data) => data.coins >= 100
      },
      {
        id: 'coin_collector',
        name: 'Colecionador',
        description: 'Acumule 1.000 moedas',
        emoji: '💎',
        category: 'economy',
        reward: { type: 'coins', amount: 200 },
        condition: (data) => data.coins >= 1000
      },
      {
        id: 'millionaire',
        name: 'Milionário',
        description: 'Acumule 1.000.000 moedas',
        emoji: '🏆',
        category: 'economy',
        reward: { type: 'coins', amount: 10000 },
        condition: (data) => data.coins >= 1000000
      },
      
      // Conquistas de Level/XP
      {
        id: 'first_level',
        name: 'Primeiro Nível',
        description: 'Alcance o nível 1',
        emoji: '🌟',
        category: 'leveling',
        reward: { type: 'coins', amount: 25 },
        condition: (data) => data.level >= 1
      },
      {
        id: 'veteran',
        name: 'Veterano',
        description: 'Alcance o nível 10',
        emoji: '🎖️',
        category: 'leveling',
        reward: { type: 'coins', amount: 100 },
        condition: (data) => data.level >= 10
      },
      {
        id: 'master',
        name: 'Mestre',
        description: 'Alcance o nível 25',
        emoji: '👑',
        category: 'leveling',
        reward: { type: 'coins', amount: 500 },
        condition: (data) => data.level >= 25
      },
      {
        id: 'chatterbox',
        name: 'Tagarela',
        description: 'Envie 1.000 mensagens',
        emoji: '💬',
        category: 'leveling',
        reward: { type: 'coins', amount: 150 },
        condition: (data) => data.messages >= 1000
      },
      
      // Conquistas de Jogos
      {
        id: 'first_bug_hunt',
        name: 'Caçador de Bugs',
        description: 'Resolva seu primeiro Bug Hunt',
        emoji: '🐛',
        category: 'games',
        reward: { type: 'coins', amount: 100 },
        condition: (data) => data.bugHuntsResolvidos >= 1
      },
      {
        id: 'bug_master',
        name: 'Mestre dos Bugs',
        description: 'Resolva 10 Bug Hunts',
        emoji: '🧠',
        category: 'games',
        reward: { type: 'coins', amount: 500 },
        condition: (data) => data.bugHuntsResolvidos >= 10
      },
      {
        id: 'first_code_golf',
        name: 'Golfista',
        description: 'Vença seu primeiro Code Golf',
        emoji: '⛳',
        category: 'games',
        reward: { type: 'coins', amount: 75 },
        condition: (data) => data.codeGolfsVencidos >= 1
      },
      {
        id: 'code_golf_master',
        name: 'Mestre do Golf',
        description: 'Vença 5 Code Golfs',
        emoji: '🏌️‍♂️',
        category: 'games',
        reward: { type: 'coins', amount: 300 },
        condition: (data) => data.codeGolfsVencidos >= 5
      },
      {
        id: 'first_hack',
        name: 'Hacker Iniciante',
        description: 'Resolva seu primeiro puzzle de hack',
        emoji: '💻',
        category: 'games',
        reward: { type: 'coins', amount: 50 },
        condition: (data) => data.hackPuzzlesResolvidos >= 1
      },
      {
        id: 'elite_hacker',
        name: 'Hacker Elite',
        description: 'Resolva 15 puzzles de hack',
        emoji: '🕴️',
        category: 'games',
        reward: { type: 'coins', amount: 750 },
        condition: (data) => data.hackPuzzlesResolvidos >= 15
      },
      {
        id: 'first_decrypt',
        name: 'Primeiro Código',
        description: 'Resolva seu primeiro desafio de decrypt',
        emoji: '🔓',
        category: 'games',
        reward: { type: 'coins', amount: 50 },
        condition: (data) => data.decrypt && data.decrypt.solved >= 1
      },
      {
        id: 'speed_decoder',
        name: 'Decodificador Rápido',
        description: 'Resolva um desafio de decrypt em menos de 5 segundos',
        emoji: '⚡',
        category: 'games',
        reward: { type: 'coins', amount: 100 },
        condition: (data) => data.decrypt && data.decrypt.bestTime > 0 && data.decrypt.bestTime <= 5
      },
      {
        id: 'decrypt_master',
        name: 'Mestre Decodificador',
        description: 'Resolva 50 desafios de decrypt',
        emoji: '🔐',
        category: 'games',
        reward: { type: 'coins', amount: 200 },
        condition: (data) => data.decrypt && data.decrypt.solved >= 50
      },
      
      // 🎯 Conquistas de Streaks
      {
        id: 'daily_streak_3',
        name: 'Dedicado',
        description: 'Colete daily por 3 dias seguidos',
        emoji: '🎯',
        category: 'streaks',
        reward: { type: 'coins', amount: 100 },
        condition: (data) => data.dailyStreak >= 3
      },
      {
        id: 'daily_streak_7',
        name: 'Persistente',
        description: 'Colete daily por 7 dias seguidos',
        emoji: '🔥',
        category: 'streaks',
        reward: { type: 'coins', amount: 300 },
        condition: (data) => data.dailyStreak >= 7
      },
      {
        id: 'daily_streak_30',
        name: 'Viciado em Daily',
        description: 'Colete daily por 30 dias seguidos',
        emoji: '⚡',
        category: 'streaks',
        reward: { type: 'coins', amount: 1000 },
        condition: (data) => data.dailyStreak >= 30
      },
      
      // 🤝 Conquistas Sociais
      {
        id: 'first_transfer',
        name: 'Generoso',
        description: 'Envie moedas para outro usuário',
        emoji: '🤝',
        category: 'social',
        reward: { type: 'coins', amount: 50 },
        condition: (data) => data.transfersSent >= 1
      },
      {
        id: 'social_butterfly',
        name: 'Borboleta Social',
        description: 'Interaja com 10 comandos diferentes',
        emoji: '🦋',
        category: 'social',
        reward: { type: 'coins', amount: 200 },
        condition: (data) => data.uniqueCommands >= 10
      },
      {
        id: 'helping_hand',
        name: 'Mão Amiga',
        description: 'Ajude outros usuários transferindo 5.000 moedas',
        emoji: '🤲',
        category: 'social',
        reward: { type: 'coins', amount: 500 },
        condition: (data) => data.totalTransfersSent >= 5000
      },
      
      // 🎨 Conquistas Criativas
      {
        id: 'profile_customizer',
        name: 'Personalizado',
        description: 'Use comandos de personalização (avatar, profile)',
        emoji: '🎨',
        category: 'creative',
        reward: { type: 'coins', amount: 75 },
        condition: (data) => data.customizationCommands >= 3
      },
      {
        id: 'explorer',
        name: 'Explorador',
        description: 'Use comandos de pesquisa (github, stackoverflow)',
        emoji: '🔍',
        category: 'creative',
        reward: { type: 'coins', amount: 100 },
        condition: (data) => data.searchCommands >= 5
      },
      {
        id: 'power_user',
        name: 'Usuário Avançado',
        description: 'Use 20 comandos diferentes',
        emoji: '⚙️',
        category: 'creative',
        reward: { type: 'coins', amount: 300 },
        condition: (data) => data.uniqueCommands >= 20
      },
      
      // 🔥 Conquistas Épicas
      {
        id: 'legend',
        name: 'Lenda do Servidor',
        description: 'Alcance o nível 50',
        emoji: '🔥',
        category: 'epic',
        reward: { type: 'coins', amount: 2000 },
        condition: (data) => data.level >= 50
      },
      {
        id: 'gaming_god',
        name: 'Deus dos Jogos',
        description: 'Domine todos os jogos (10 Bug Hunts, 10 Code Golfs, 20 Hacks)',
        emoji: '⚔️',
        category: 'epic',
        reward: { type: 'coins', amount: 3000 },
        condition: (data) => data.bugHuntsResolvidos >= 10 && data.codeGolfsVencidos >= 10 && data.hackPuzzlesResolvidos >= 20
      },
      {
        id: 'completionist',
        name: 'Completista',
        description: 'Desbloqueie 80% das conquistas',
        emoji: '🎯',
        category: 'epic',
        reward: { type: 'coins', amount: 5000 },
        condition: (data) => false // Será calculado dinamicamente
      },
      
      // 🌟 Conquistas Sazonais/Secretas
      {
        id: 'early_adopter',
        name: 'Pioneiro',
        description: 'Use o bot nos primeiros dias de lançamento',
        emoji: '🌟',
        category: 'seasonal',
        reward: { type: 'coins', amount: 1000 },
        hidden: true,
        condition: (data) => data.firstCommand && new Date(data.firstCommand) < new Date('2025-01-15')
      },
      {
        id: 'midnight_warrior',
        name: 'Guerreiro da Madrugada',
        description: 'Use comandos entre 2h e 6h da manhã',
        emoji: '🌙',
        category: 'seasonal',
        reward: { type: 'coins', amount: 150 },
        hidden: true,
        condition: (data) => data.midnightCommands >= 10
      },
      {
        id: 'achievement_hunter',
        name: 'Caçador de Conquistas',
        description: 'Descubra esta conquista secreta verificando suas conquistas 50 vezes',
        emoji: '🏹',
        category: 'seasonal',
        reward: { type: 'coins', amount: 500 },
        hidden: true,
        condition: (data) => data.achievementChecks >= 50
      }
    ];
  },
  
  groupAchievementsByCategory(achievements) {
    const categories = {};
    for (const achievement of achievements) {
      if (!categories[achievement.category]) {
        categories[achievement.category] = [];
      }
      categories[achievement.category].push(achievement);
    }
    return categories;
  },
  
  groupAllAchievementsByCategory(achievements, unlockedIds) {
    const categories = {};
    for (const achievement of achievements) {
      if (!categories[achievement.category]) {
        categories[achievement.category] = [];
      }
      categories[achievement.category].push(achievement);
    }
    return categories;
  },
  
  getCategoryEmoji(category) {
    const emojis = {
      economy: '💰',
      leveling: '📈',
      games: '🎮',
      streaks: '🎯',
      social: '🤝',
      creative: '🎨',
      epic: '🔥',
      seasonal: '🌟'
    };
    return emojis[category] || '📋';
  },
  
  getCategoryName(category) {
    const names = {
      economy: 'Economia',
      leveling: 'Progressão',
      games: 'Jogos',
      streaks: 'Sequências',
      social: 'Sociais',
      creative: 'Criativas',
      epic: 'Épicas',
      seasonal: 'Especiais/Secretas'
    };
    return names[category] || 'Outras';
  },
  
  // Função auxiliar para verificar e notificar conquistas sem duplicação
  async checkAndNotifyAchievementsSafe(userId, guildId, achievementIds, prisma, message) {
    try {
      const userData = await this.getUserCompleteData(userId, guildId, prisma);
      const unlockedAchievements = await this.checkAchievements(userData);
      
      // Filtrar apenas as conquistas solicitadas
      const targetAchievements = unlockedAchievements.filter(a => 
        achievementIds.includes(a.id)
      );
      
      const newAchievements = [];
      
      for (const achievement of targetAchievements) {
        // Verificar se já foi notificada nos últimos 7 dias
        const recentNotification = await prisma.commandLog.findFirst({
          where: {
            userId,
            guildId,
            command: `achievement_${achievement.id}`,
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 dias atrás
            }
          }
        });
        
        if (!recentNotification) {
          newAchievements.push(achievement);
          
          // Registrar que foi notificada
          await prisma.commandLog.create({
            data: {
              userId,
              guildId,
              command: `achievement_${achievement.id}`
            }
          });
        }
      }
      
      // Notificar e dar recompensas para novas conquistas
      if (newAchievements.length > 0 && message) {
        await message.channel.send({
          embeds: [{
            title: `🏆 Conquista${newAchievements.length > 1 ? 's' : ''} Desbloqueada${newAchievements.length > 1 ? 's' : ''}!`,
            description: newAchievements.map(a => `${a.emoji} **${a.name}**`).join('\n'),
            color: 0xffd700,
            footer: { text: 'Use l~achievements para ver todas suas conquistas!' }
          }]
        });
        
        await this.giveRewards(userId, guildId, newAchievements, prisma);
      }
      
      return newAchievements;
    } catch (error) {
      console.error('Erro ao verificar conquistas:', error);
      return [];
    }
  },

  // Função para outros comandos verificarem e notificarem conquistas desbloqueadas
  async checkAndNotifyAchievements(userId, guildId, prisma, channel) {
    try {
      const userData = await this.getUserCompleteData(userId, guildId, prisma);
      const unlockedAchievements = await this.checkAchievements(userData);
      
      // Filtrar conquistas já notificadas usando logs de comando
      const newAchievements = [];
      
      for (const achievement of unlockedAchievements) {
        // Verificar se já foi notificada nos últimos 7 dias (evita spam)
        const recentNotification = await prisma.commandLog.findFirst({
          where: {
            userId,
            guildId,
            command: `achievement_${achievement.id}`,
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 dias atrás
            }
          }
        });
        
        if (!recentNotification) {
          newAchievements.push(achievement);
          
          // Registrar que foi notificada
          await prisma.commandLog.create({
            data: {
              userId,
              guildId,
              command: `achievement_${achievement.id}`
            }
          });
        }
      }
      
      return newAchievements;
    } catch (error) {
      console.error('Erro ao verificar conquistas:', error);
      return [];
    }
  },

  // Métodos auxiliares para novos dados
  async getDailyStreak(userId, guildId, prisma) {
    try {
      // Buscar streak na tabela economy (campo daily)
      const economy = await prisma.economy.findFirst({
        where: { userId, guildId },
        select: { daily: true }
      });
      
      if (!economy || !economy.daily) return 0;
      
      // Calcular streak baseado na última coleta
      const lastDaily = new Date(economy.daily);
      const now = new Date();
      const diffDays = Math.floor((now - lastDaily) / (1000 * 60 * 60 * 24));
      
      // Se coletou ontem ou hoje, tem streak
      if (diffDays <= 1) {
        // TODO: Implementar lógica de streak real com tabela específica
        return 1; // Por enquanto, retorna 1 se coletou recentemente
      }
      
      return 0;
    } catch (error) {
      return 0;
    }
  },

  async getTransferStats(userId, guildId, prisma) {
    try {
      // TODO: Implementar quando tivermos tabela de transferências
      // Por enquanto, simular dados baseados em comandos
      const commands = await prisma.commandLog.findMany({
        where: { userId, guildId, command: 'enviar' }
      });
      
      return {
        count: commands.length,
        total: commands.length * 100 // Estimativa baseada em transferências médias
      };
    } catch (error) {
      return { count: 0, total: 0 };
    }
  },

  async getCommandStats(userId, guildId, prisma) {
    try {
      const commands = await prisma.commandLog.findMany({
        where: { userId, guildId },
        select: { command: true, createdAt: true }
      });
      
      const uniqueCommands = new Set(commands.map(c => c.command)).size;
      
      const customizationCommands = commands.filter(c => 
        ['avatar', 'profile', 'servidor'].includes(c.command)
      ).length;
      
      const searchCommands = commands.filter(c => 
        ['github', 'stackoverflow'].includes(c.command)
      ).length;
      
      const firstCommand = commands.length > 0 
        ? commands.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))[0].createdAt
        : null;
        
      const midnightCommands = commands.filter(c => {
        const hour = new Date(c.createdAt).getHours();
        return hour >= 2 && hour <= 6;
      }).length;
      
      return {
        unique: uniqueCommands,
        customization: customizationCommands,
        search: searchCommands,
        firstCommand,
        midnight: midnightCommands
      };
    } catch (error) {
      return {
        unique: 0,
        customization: 0,
        search: 0,
        firstCommand: null,
        midnight: 0
      };
    }
  },

  async getAchievementChecks(userId, guildId, prisma) {
    try {
      // Contar quantas vezes o usuário verificou conquistas
      const checks = await prisma.commandLog.count({
        where: { 
          userId, 
          guildId, 
          command: 'achievements' 
        }
      });
      
      return checks;
    } catch (error) {
      return 0;
    }
  },

  // Sistema de notificações automáticas
  async notifyNewAchievements(message, newAchievements, prisma) {
    if (newAchievements.length === 0) return;
    
    let totalRewards = 0;
    const achievementList = newAchievements.map(achievement => {
      if (achievement.reward && achievement.reward.type === 'coins') {
        totalRewards += achievement.reward.amount;
      }
      return `${achievement.emoji} **${achievement.name}**`;
    }).join('\n');
    
    const embed = {
      color: 0xffd700,
      title: '🏆 Conquista(s) Desbloqueada(s)!',
      description: achievementList,
      fields: [],
      footer: {
        text: 'Parabéns! Use l~achievements para ver todas suas conquistas.'
      }
    };
    
    if (totalRewards > 0) {
      // Dar recompensas em coins
      await this.giveRewards(message.author.id, message.guild.id, totalRewards, prisma);
      
      embed.fields.push({
        name: '💰 Recompensas',
        value: `Você ganhou **${totalRewards} moedas** pelas conquistas!`,
        inline: false
      });
    }
    
    return message.reply({ embeds: [embed] });
  },

  async giveRewards(userId, guildId, achievementsOrCoins, prisma) {
    try {
      let totalCoins = 0;
      
      // Se for um array de achievements, calcular total de coins
      if (Array.isArray(achievementsOrCoins)) {
        totalCoins = achievementsOrCoins.reduce((total, achievement) => {
          if (achievement.reward && achievement.reward.type === 'coins') {
            return total + achievement.reward.amount;
          }
          return total;
        }, 0);
      } else {
        // Se for um número direto de coins
        totalCoins = achievementsOrCoins;
      }
      
      if (totalCoins > 0) {
        await prisma.economy.upsert({
          where: {
            userId_guildId: {
              userId,
              guildId
            }
          },
          update: {
            coins: {
              increment: totalCoins
            }
          },
          create: {
            userId,
            guildId,
            coins: totalCoins + 100 // 100 coins iniciais + recompensa
          }
        });
      }
    } catch (error) {
      console.error('Erro ao dar recompensas:', error);
    }
  },

  // Leaderboard de conquistas
  async showLeaderboard(message, prisma) {
    try {
      // Buscar todos os usuários do servidor
      const users = await prisma.userLevel.findMany({
        where: { guildId: message.guild.id },
        select: { userId: true }
      });
      
      const userAchievements = [];
      
      for (const user of users.slice(0, 10)) { // Limitar a 10 para performance
        const userData = await this.getUserCompleteData(user.userId, message.guild.id, prisma);
        const unlockedAchievements = await this.checkAchievements(userData);
        
        userAchievements.push({
          userId: user.userId,
          count: unlockedAchievements.length,
          percentage: Math.round((unlockedAchievements.length / this.getAllAchievements().length) * 100)
        });
      }
      
      // Ordenar por número de conquistas
      userAchievements.sort((a, b) => b.count - a.count);
      
      const leaderboardText = userAchievements.slice(0, 10).map((user, index) => {
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
        return `${medal} <@${user.userId}> - **${user.count}** conquistas (${user.percentage}%)`;
      }).join('\n');
      
      const embed = {
        color: 0x4ecdc4,
        title: '🏆 Leaderboard de Conquistas',
        description: leaderboardText || 'Nenhum dado disponível ainda.',
        footer: {
          text: 'Use l~achievements para ver suas conquistas!'
        }
      };
      
      return message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro no leaderboard:', error);
      return message.reply('❌ Erro ao buscar leaderboard.');
    }
  },

  async getDecryptStats(userId, guildId, prisma) {
    try {
      const stats = await prisma.decryptStats.findUnique({
        where: { userId_guildId: { userId, guildId } }
      });
      return stats || { solved: 0, attempted: 0, streak: 0, bestTime: 0 };
    } catch (error) {
      console.error('Erro ao buscar stats decrypt:', error);
      return { solved: 0, attempted: 0, streak: 0, bestTime: 0 };
    }
  }
};