// Comando hacker - Perfil completo do hacker (metodologia KISS)
module.exports = {
  name: 'hacker',
  description: 'Ver perfil completo de hacker de um usuário',
  category: 'games',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Usuário alvo (mencionado ou autor)
      const targetUser = message.mentions.users.first() || message.author;
      
      // Buscar dados do hacker
      const hackerData = await this.getHackerProfile(targetUser.id, message.guild.id, prisma);
      
      if (hackerData.totalPuzzles === 0) {
        return message.reply({
          embeds: [{
            title: '👤 Perfil de Hacker',
            description: `${targetUser.username} ainda não começou sua jornada no KaliHack!\n\nUse \`l~hack\` para começar a hackear! 💻`,
            color: 0x666666,
            thumbnail: { url: targetUser.displayAvatarURL() }
          }]
        });
      }
      
      // Criar badge baseado no nível
      const badge = this.getHackerBadge(hackerData.level);
      
      // Criar barra de progresso para próximo nível
      const progressBar = this.createProgressBar(hackerData.puzzlesSolved, hackerData.nextLevelRequirement);
      
      return message.reply({
        embeds: [{
          title: `💻 Perfil de Hacker: ${targetUser.username}`,
          description: `${badge} **${hackerData.level}**\n\n${progressBar}`,
          fields: [
            { 
              name: '💰 Economia', 
              value: `🪙 Coins: ${hackerData.coins}\n� Ganhos do Hack: $${hackerData.hackEarnings}\n📈 Total Ganho: ${hackerData.totalEarnings} coins`,
              inline: true 
            },
            { 
              name: '🧩 Puzzles', 
              value: `✅ Resolvidos: ${hackerData.puzzlesSolved}\n❌ Falhados: ${hackerData.puzzlesFailed}\n📊 Taxa: ${hackerData.successRate}%`,
              inline: true 
            },
            { 
              name: '📋 Contratos', 
              value: `✅ Completos: ${hackerData.contractsCompleted}\n💼 Ativos: ${hackerData.activeContracts}\n⭐ Reputação: ${hackerData.reputation}`,
              inline: true 
            },
            { 
              name: '🏆 Ranking', 
              value: `🥇 Posição: #${hackerData.serverRank}\n🌟 Pontuação: ${hackerData.score} pts`,
              inline: true 
            },
            { 
              name: '📈 Estatísticas', 
              value: `⚡ Velocidade média: ${hackerData.avgSpeed}s\n🎯 Dificuldade favorita: ${hackerData.favDifficulty}\n🔥 Streak atual: ${hackerData.currentStreak}`,
              inline: true 
            },
            { 
              name: '🎖️ Conquistas', 
              value: hackerData.achievements.length > 0 ? hackerData.achievements.join(' ') : 'Nenhuma conquista ainda',
              inline: true 
            }
          ],
          color: this.getLevelColor(hackerData.level),
          thumbnail: { url: targetUser.displayAvatarURL() },
          footer: { 
            text: `Hacker desde ${hackerData.joinDate} | ${hackerData.daysActive} dias ativo` 
          }
        }]
      });
      
    } catch (error) {
      console.error('Erro no perfil hacker:', error);
      return message.reply('❌ Erro ao carregar perfil de hacker.');
    }
  },
  
  async getHackerProfile(userId, guildId, prisma) {
    try {
      // Buscar todos os dados do usuário
      const allData = await prisma.hackGame.findMany({
        where: { userId, guildId },
        orderBy: { createdAt: 'asc' }
      });
      
      // Buscar coins do sistema de economia
      const economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: userId,
            guildId: guildId
          }
        }
      });
      
      if (allData.length === 0) {
        return { 
          totalPuzzles: 0,
          coins: economy?.coins || 0,
          hackEarnings: 0,
          totalEarnings: economy?.coins || 0
        };
      }
      
      const puzzles = allData.filter(d => d.type === 'puzzle');
      const contracts = allData.filter(d => d.type === 'contract');
      
      const puzzlesSolved = puzzles.filter(p => p.success).length;
      const puzzlesFailed = puzzles.filter(p => !p.success).length;
      const contractsCompleted = contracts.filter(c => c.completed).length;
      const activeContracts = contracts.filter(c => !c.completed).length;
      
      // Calcular dinheiro ganho apenas do hack game
      let hackEarnings = 0;
      puzzles.filter(p => p.success).forEach(p => {
        const data = JSON.parse(p.data || '{}');
        hackEarnings += data.reward || 0;
      });
      contracts.filter(c => c.completed).forEach(c => {
        const data = JSON.parse(c.data || '{}');
        hackEarnings += data.payment || 0;
      });
      
      // Calcular estatísticas avançadas
      const successRate = puzzles.length > 0 ? Math.round((puzzlesSolved / puzzles.length) * 100) : 0;
      const level = this.calculateHackerLevel(puzzlesSolved);
      const nextLevelRequirement = this.getNextLevelRequirement(level);
      
      // Calcular ranking
      const serverRank = await this.calculateServerRank(userId, guildId, prisma);
      
      // Velocidade média (simulada)
      const avgSpeed = Math.floor(Math.random() * 30) + 15;
      
      // Dificuldade favorita
      const difficulties = puzzles.map(p => {
        const data = JSON.parse(p.data || '{}');
        return data.difficulty;
      });
      const favDifficulty = this.getMostFrequent(difficulties) || 'N/A';
      
      // Streak atual (simulado)
      const currentStreak = Math.floor(Math.random() * 10) + 1;
      
      // Conquistas
      const achievements = this.calculateAchievements(puzzlesSolved, contractsCompleted, successRate);
      
      // Score total
      const score = puzzlesSolved * 10 + contractsCompleted * 50 + Math.floor(successRate / 10);
      
      return {
        coins: economy?.coins || 0,
        hackEarnings,
        totalEarnings: economy?.coins || 0,
        puzzlesSolved,
        puzzlesFailed,
        contractsCompleted,
        activeContracts,
        totalPuzzles: puzzles.length,
        successRate,
        level,
        nextLevelRequirement,
        serverRank,
        avgSpeed,
        favDifficulty,
        currentStreak,
        achievements,
        score,
        reputation: this.calculateReputation(successRate, contractsCompleted),
        joinDate: allData[0].createdAt.toLocaleDateString('pt-BR'),
        daysActive: Math.floor((Date.now() - allData[0].createdAt.getTime()) / (1000 * 60 * 60 * 24))
      };
      
    } catch (error) {
      console.error('Erro ao buscar perfil:', error);
      return { totalPuzzles: 0 };
    }
  },
  
  calculateHackerLevel(puzzlesSolved) {
    if (puzzlesSolved >= 100) return 'Elite Hacker';
    if (puzzlesSolved >= 75) return 'Master Hacker';
    if (puzzlesSolved >= 50) return 'Expert';
    if (puzzlesSolved >= 30) return 'Advanced';
    if (puzzlesSolved >= 20) return 'Intermediate';
    if (puzzlesSolved >= 10) return 'Novice';
    if (puzzlesSolved >= 5) return 'Beginner';
    return 'Script Kiddie';
  },
  
  getNextLevelRequirement(currentLevel) {
    const requirements = {
      'Script Kiddie': 5,
      'Beginner': 10,
      'Novice': 20,
      'Intermediate': 30,
      'Advanced': 50,
      'Expert': 75,
      'Master Hacker': 100,
      'Elite Hacker': 150
    };
    return requirements[currentLevel] || 200;
  },
  
  getHackerBadge(level) {
    const badges = {
      'Elite Hacker': '👑',
      'Master Hacker': '🔥',
      'Expert': '⚡',
      'Advanced': '💀',
      'Intermediate': '🎯',
      'Novice': '🌟',
      'Beginner': '📱',
      'Script Kiddie': '👶'
    };
    return badges[level] || '🆕';
  },
  
  getLevelColor(level) {
    const colors = {
      'Elite Hacker': 0xff0000,
      'Master Hacker': 0xff6b00,
      'Expert': 0xffa500,
      'Advanced': 0x9932cc,
      'Intermediate': 0x0099ff,
      'Novice': 0x00ff00,
      'Beginner': 0x00ffff,
      'Script Kiddie': 0x888888
    };
    return colors[level] || 0x666666;
  },
  
  createProgressBar(current, target) {
    const progress = Math.min(current / target, 1);
    const barLength = 20;
    const filledLength = Math.floor(progress * barLength);
    const emptyLength = barLength - filledLength;
    
    const bar = '█'.repeat(filledLength) + '░'.repeat(emptyLength);
    const percentage = Math.floor(progress * 100);
    
    return `**Progresso para próximo nível:**\n\`${bar}\` ${percentage}% (${current}/${target})`;
  },
  
  async calculateServerRank(userId, guildId, prisma) {
    try {
      const allUsers = await prisma.hackGame.findMany({
        where: { guildId },
        select: { userId: true, data: true, success: true, type: true }
      });
      
      const userScores = {};
      
      allUsers.forEach(record => {
        if (!userScores[record.userId]) {
          userScores[record.userId] = { puzzles: 0, contracts: 0 };
        }
        
        if (record.success && record.type === 'puzzle') {
          userScores[record.userId].puzzles++;
        } else if (record.completed && record.type === 'contract') {
          userScores[record.userId].contracts++;
        }
      });
      
      const sortedUsers = Object.entries(userScores)
        .map(([uid, data]) => ({
          userId: uid,
          score: data.puzzles * 10 + data.contracts * 50
        }))
        .sort((a, b) => b.score - a.score);
      
      const userRank = sortedUsers.findIndex(u => u.userId === userId) + 1;
      return userRank || 1;
      
    } catch (error) {
      return 1;
    }
  },
  
  getMostFrequent(array) {
    if (array.length === 0) return null;
    
    const frequency = {};
    array.forEach(item => {
      frequency[item] = (frequency[item] || 0) + 1;
    });
    
    return Object.keys(frequency).reduce((a, b) => 
      frequency[a] > frequency[b] ? a : b
    );
  },
  
  calculateAchievements(puzzlesSolved, contractsCompleted, successRate) {
    const achievements = [];
    
    if (puzzlesSolved >= 1) achievements.push('🎯');
    if (puzzlesSolved >= 10) achievements.push('🏆');
    if (puzzlesSolved >= 50) achievements.push('💎');
    if (puzzlesSolved >= 100) achievements.push('👑');
    
    if (contractsCompleted >= 1) achievements.push('📋');
    if (contractsCompleted >= 5) achievements.push('💼');
    if (contractsCompleted >= 20) achievements.push('🏢');
    
    if (successRate >= 80) achievements.push('🔥');
    if (successRate >= 95) achievements.push('⚡');
    if (successRate === 100) achievements.push('💯');
    
    return achievements;
  },
  
  calculateReputation(successRate, contractsCompleted) {
    const base = Math.floor(successRate / 10);
    const contractBonus = contractsCompleted * 2;
    const total = base + contractBonus;
    
    if (total >= 50) return '⭐⭐⭐⭐⭐';
    if (total >= 40) return '⭐⭐⭐⭐';
    if (total >= 30) return '⭐⭐⭐';
    if (total >= 20) return '⭐⭐';
    if (total >= 10) return '⭐';
    return '☆';
  }
};