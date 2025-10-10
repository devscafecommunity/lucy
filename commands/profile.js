// Comando profile completo (metodologia KISS)
module.exports = {
  name: 'profile',
  description: 'Ver perfil completo de um usuário com badges e conquistas',
  category: 'fun',
  adminOnly: false,
  
  async execute(message, args) {
    const user = message.mentions.users.first() || message.author;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar dados do perfil
      const profileData = await this.getCompleteProfile(user.id, message.guild.id, prisma);
      
      await prisma.$disconnect();
      
      // Criar embed do perfil
      const profileEmbed = {
        title: `🎭 Perfil de ${user.username}`,
        description: this.getProfileDescription(profileData),
        fields: [
          {
            name: '📊 Estatísticas Gerais',
            value: this.getGeneralStats(profileData),
            inline: true
          },
          {
            name: '🎮 Gaming Stats',
            value: this.getGamingStats(profileData),
            inline: true
          },
          {
            name: '🏆 Badges & Conquistas',
            value: this.getBadges(profileData),
            inline: false
          },
          {
            name: '💰 Sistema de Economia',
            value: this.getEconomyStats(profileData),
            inline: true
          },
          {
            name: '📈 Progresso & Ranking',
            value: this.getProgressStats(profileData),
            inline: true
          },
          {
            name: '📅 Informações da Conta',
            value: this.getAccountInfo(user, profileData),
            inline: false
          }
        ],
        color: this.getProfileColor(profileData),
        thumbnail: { url: user.displayAvatarURL({ dynamic: true, size: 256 }) },
        footer: { 
          text: `Perfil de ${user.username} • ${this.getProfileRank(profileData)}`,
          icon_url: user.displayAvatarURL({ size: 32 })
        },
        timestamp: new Date()
      };
      
      return message.reply({ embeds: [profileEmbed] });
      
    } catch (error) {
      console.log('Erro no comando profile:', error.message);
      return message.reply('❌ Erro ao carregar perfil do usuário.');
    }
  },
  
  async getCompleteProfile(userId, guildId, prisma) {
    try {
      // Buscar dados de XP/Level
      const levelData = await prisma.userLevel.findUnique({
        where: {
          userId_guildId: { userId, guildId }
        }
      }) || { xp: 0, level: 0, messages: 0, lastXP: new Date(), createdAt: new Date() };
      
      // Buscar dados de economia
      const economyData = await prisma.economy.findUnique({
        where: {
          userId_guildId: { userId, guildId }
        }
      }) || { coins: 0, daily: null, createdAt: new Date() };
      
      // Buscar dados de hacking
      const hackingData = await prisma.hackGame.findMany({
        where: { userId, guildId }
      });
      
      // Buscar avisos
      const warnings = await prisma.warning.findMany({
        where: { userId, guildId }
      });
      
      // Calcular estatísticas de hacking
      const puzzlesSolved = hackingData.filter(h => h.type === 'puzzle' && h.success).length;
      const totalPuzzles = hackingData.filter(h => h.type === 'puzzle').length;
      const contractsCompleted = hackingData.filter(h => h.type === 'contract' && h.completed).length;
      const successRate = totalPuzzles > 0 ? Math.round((puzzlesSolved / totalPuzzles) * 100) : 0;
      
      // Calcular ganhos totais do hacking
      const hackingEarnings = hackingData
        .filter(h => h.type === 'puzzle' && h.success)
        .reduce((total, h) => {
          const data = typeof h.data === 'string' ? JSON.parse(h.data) : h.data;
          return total + (data.reward || 0);
        }, 0);
      
      return {
        level: levelData,
        economy: economyData,
        hacking: {
          puzzlesSolved,
          totalPuzzles,
          contractsCompleted,
          successRate,
          earnings: hackingEarnings
        },
        warnings: warnings.length,
        joinDate: levelData.createdAt || new Date(),
        lastActive: levelData.lastXP || new Date()
      };
      
    } catch (error) {
      console.log('Erro ao buscar perfil completo:', error.message);
      return {
        level: { xp: 0, level: 0, messages: 0, lastXP: new Date(), createdAt: new Date() },
        economy: { coins: 0, daily: null, createdAt: new Date() },
        hacking: { puzzlesSolved: 0, totalPuzzles: 0, contractsCompleted: 0, successRate: 0, earnings: 0 },
        warnings: 0,
        joinDate: new Date(),
        lastActive: new Date()
      };
    }
  },
  
  getProfileDescription(data) {
    const { calculateHackerLevel } = require('./hacker');
    const hackerLevel = calculateHackerLevel(data.hacking.puzzlesSolved);
    const userLevel = data.level.level || 0;
    
    return `**${hackerLevel}** • Level ${userLevel}\n` +
           `💬 ${data.level.messages} mensagens • 🪙 ${data.economy.coins} coins`;
  },
  
  getGeneralStats(data) {
    const totalXP = data.level.xp || 0;
    const level = data.level.level || 0;
    const messages = data.level.messages || 0;
    
    return `**Level:** ${level}\n` +
           `**XP Total:** ${totalXP.toLocaleString()}\n` +
           `**Mensagens:** ${messages.toLocaleString()}\n` +
           `**Avisos:** ${data.warnings}`;
  },
  
  getGamingStats(data) {
    const { puzzlesSolved, contractsCompleted, successRate } = data.hacking;
    
    return `**🧩 Puzzles:** ${puzzlesSolved}\n` +
           `**📋 Contratos:** ${contractsCompleted}\n` +
           `**🎯 Taxa de Sucesso:** ${successRate}%\n` +
           `**💰 Ganhos Hack:** ${data.hacking.earnings}`;
  },
  
  getBadges(data) {
    const badges = this.calculateBadges(data);
    
    if (badges.length === 0) {
      return '🆕 **Novato** - Comece a usar o bot para ganhar badges!';
    }
    
    // Mostrar até 6 badges principais
    const displayBadges = badges.slice(0, 6);
    return displayBadges.map(badge => `${badge.emoji} **${badge.name}**`).join('\n');
  },
  
  getEconomyStats(data) {
    const coins = data.economy.coins || 0;
    const hasDaily = data.economy.daily;
    const dailyStatus = hasDaily ? '✅ Coletado' : '⏰ Disponível';
    
    return `**💰 Coins:** ${coins.toLocaleString()}\n` +
           `**🎁 Daily:** ${dailyStatus}\n` +
           `**📊 Rank Econômico:** ${this.getEconomyRank(coins)}\n` +
           `**💳 Status:** ${this.getEconomyStatus(coins)}`;
  },
  
  getProgressStats(data) {
    const level = data.level.level || 0;
    const { getXPForLevel } = require('../utils/xpSystem');
    const currentLevelXP = level > 0 ? getXPForLevel(level) : 0;
    const nextLevelXP = getXPForLevel(level + 1);
    const progressXP = (data.level.xp || 0) - currentLevelXP;
    const progressPercent = Math.floor((progressXP / nextLevelXP) * 100);
    
    // Barra de progresso
    const barLength = 10;
    const filledBars = Math.floor((progressPercent / 100) * barLength);
    const progressBar = '█'.repeat(filledBars) + '░'.repeat(barLength - filledBars);
    
    return `**Próximo Level:**\n` +
           `\`${progressBar}\` ${progressPercent}%\n` +
           `${progressXP}/${nextLevelXP} XP\n` +
           `**Ranking:** Em breve...`;
  },
  
  getAccountInfo(user, data) {
    const accountAge = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const serverTime = Math.floor((Date.now() - data.joinDate.getTime()) / (1000 * 60 * 60 * 24));
    const lastActive = Math.floor((Date.now() - data.lastActive.getTime()) / (1000 * 60 * 60 * 24));
    
    return `**🆔 ID:** \`${user.id}\`\n` +
           `**📅 Conta criada:** ${accountAge} dias atrás\n` +
           `**🏠 No servidor há:** ${serverTime} dias\n` +
           `**⚡ Última atividade:** ${lastActive === 0 ? 'Hoje' : `${lastActive} dias atrás`}`;
  },
  
  calculateBadges(data) {
    const badges = [];
    
    // Badges de Level
    if (data.level.level >= 50) badges.push({ emoji: '👑', name: 'Rei do Chat' });
    else if (data.level.level >= 30) badges.push({ emoji: '⚡', name: 'Super Ativo' });
    else if (data.level.level >= 20) badges.push({ emoji: '🌟', name: 'Conversador' });
    else if (data.level.level >= 10) badges.push({ emoji: '💬', name: 'Falante' });
    else if (data.level.level >= 5) badges.push({ emoji: '🗣️', name: 'Iniciante' });
    
    // Badges de Hacking
    if (data.hacking.puzzlesSolved >= 100) badges.push({ emoji: '🔥', name: 'Master Hacker' });
    else if (data.hacking.puzzlesSolved >= 50) badges.push({ emoji: '💀', name: 'Expert Hacker' });
    else if (data.hacking.puzzlesSolved >= 20) badges.push({ emoji: '🎯', name: 'Hacker Avançado' });
    else if (data.hacking.puzzlesSolved >= 10) badges.push({ emoji: '🔧', name: 'Hacker Novato' });
    else if (data.hacking.puzzlesSolved >= 1) badges.push({ emoji: '💻', name: 'Primeira Invasão' });
    
    // Badges de Contratos
    if (data.hacking.contractsCompleted >= 10) badges.push({ emoji: '📜', name: 'Mercenário Elite' });
    else if (data.hacking.contractsCompleted >= 5) badges.push({ emoji: '🎪', name: 'Caçador de Contratos' });
    else if (data.hacking.contractsCompleted >= 1) badges.push({ emoji: '📋', name: 'Primeiro Contrato' });
    
    // Badges de Economia
    if (data.economy.coins >= 10000) badges.push({ emoji: '💎', name: 'Milionário' });
    else if (data.economy.coins >= 5000) badges.push({ emoji: '💰', name: 'Rico' });
    else if (data.economy.coins >= 1000) badges.push({ emoji: '🪙', name: 'Poupador' });
    
    // Badges de Precisão
    if (data.hacking.successRate >= 90 && data.hacking.totalPuzzles >= 10) {
      badges.push({ emoji: '🎯', name: 'Precisão Cirúrgica' });
    }
    
    // Badges Especiais
    if (data.level.messages >= 1000) badges.push({ emoji: '📢', name: 'Tagarela' });
    if (data.warnings === 0 && data.level.messages >= 100) badges.push({ emoji: '😇', name: 'Comportamento Exemplar' });
    if (data.economy.daily) badges.push({ emoji: '🎁', name: 'Coletor Diário' });
    
    return badges;
  },
  
  getEconomyRank(coins) {
    if (coins >= 10000) return 'Elite 💎';
    if (coins >= 5000) return 'Rico 💰';
    if (coins >= 1000) return 'Classe Média 🪙';
    if (coins >= 500) return 'Trabalhador 💼';
    if (coins >= 100) return 'Iniciante 🌱';
    return 'Quebrado 💸';
  },
  
  getEconomyStatus(coins) {
    if (coins >= 5000) return 'Próspero';
    if (coins >= 1000) return 'Estável';
    if (coins >= 500) return 'Crescendo';
    if (coins >= 100) return 'Lutando';
    return 'Precisando';
  },
  
  getProfileColor(data) {
    // Cor baseada no level do hacker
    if (data.hacking.puzzlesSolved >= 100) return 0xff0000; // Vermelho - Elite
    if (data.hacking.puzzlesSolved >= 50) return 0xff6b00;  // Laranja - Expert
    if (data.hacking.puzzlesSolved >= 20) return 0x9932cc;  // Roxo - Avançado
    if (data.hacking.puzzlesSolved >= 10) return 0x0099ff;  // Azul - Novato
    if (data.level.level >= 20) return 0x00ff00;           // Verde - Level alto
    return 0xffd700; // Dourado - Padrão
  },
  
  getProfileRank(data) {
    const totalScore = (data.level.level * 10) + data.hacking.puzzlesSolved + (data.economy.coins / 100);
    
    if (totalScore >= 1000) return 'Lenda do Servidor';
    if (totalScore >= 500) return 'Veterano Respeitado';
    if (totalScore >= 250) return 'Membro Ativo';
    if (totalScore >= 100) return 'Usuário Regular';
    return 'Novato Promissor';
  }
};