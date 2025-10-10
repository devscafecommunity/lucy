// Comando xpmanage simples (metodologia KISS)
module.exports = {
  name: 'xpmanage',
  description: 'Gerenciar XP de usuários (Admin apenas)',
  category: 'admin',
  adminOnly: true,
  permissions: ['MANAGE_GUILD'],
  
  async execute(message, args) {
    // Verificar permissões
    if (!message.member.permissions.has('MANAGE_GUILD')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Servidor" para usar este comando.');
    }
    
    if (args.length < 2) {
      return message.reply({
        embeds: [{
          title: '📝 Como usar o XP Manage',
          description: 'Comandos disponíveis para gerenciar XP:',
          fields: [
            { name: '➕ Dar XP', value: `\`l~xpmanage give @user 100\``, inline: false },
            { name: '➖ Remover XP', value: `\`l~xpmanage remove @user 50\``, inline: false },
            { name: '🔄 Resetar XP', value: `\`l~xpmanage reset @user\``, inline: false },
            { name: '📊 Ver Configurações', value: `\`l~xpmanage config\``, inline: false }
          ],
          color: 0x0099ff,
          footer: { text: 'Use com responsabilidade!' }
        }]
      });
    }
    
    const action = args[0].toLowerCase();
    
    switch (action) {
      case 'give':
        return this.giveXP(message, args);
      case 'remove':
        return this.removeXP(message, args);
      case 'reset':
        return this.resetXP(message, args);
      case 'config':
        return this.showConfig(message);
      default:
        return message.reply('❌ Ação inválida. Use: `give`, `remove`, `reset`, `config`');
    }
  },
  
  async giveXP(message, args) {
    const user = message.mentions.users.first();
    const amount = parseInt(args[2]);
    
    if (!user || !amount || amount < 1) {
      return message.reply('❌ Uso: `l~xpmanage give @usuário quantidade`');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const { getLevelFromXP } = require('../utils/xpSystem');
      const prisma = new PrismaClient();
      
      // Atualizar XP
      const userLevel = await prisma.userLevel.upsert({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        },
        update: {
          xp: { increment: amount }
        },
        create: {
          userId: user.id,
          guildId: message.guild.id,
          xp: amount,
          level: 0,
          messages: 0
        }
      });
      
      // Calcular novo level
      const newLevel = getLevelFromXP(userLevel.xp);
      
      if (newLevel !== userLevel.level) {
        await prisma.userLevel.update({
          where: {
            userId_guildId: {
              userId: user.id,
              guildId: message.guild.id
            }
          },
          data: { level: newLevel }
        });
      }
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '✅ XP Adicionado',
          fields: [
            { name: '👤 Usuário', value: user.username, inline: true },
            { name: '➕ XP Dado', value: amount.toString(), inline: true },
            { name: '📊 Novo Level', value: newLevel.toString(), inline: true }
          ],
          color: 0x00ff00,
          footer: { text: `Administrado por ${message.author.username}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao dar XP:', error.message);
      return message.reply('❌ Erro ao dar XP.');
    }
  },
  
  async removeXP(message, args) {
    const user = message.mentions.users.first();
    const amount = parseInt(args[2]);
    
    if (!user || !amount || amount < 1) {
      return message.reply('❌ Uso: `l~xpmanage remove @usuário quantidade`');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const { getLevelFromXP } = require('../utils/xpSystem');
      const prisma = new PrismaClient();
      
      const userLevel = await prisma.userLevel.findUnique({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        }
      });
      
      if (!userLevel) {
        return message.reply('❌ Usuário não possui XP neste servidor.');
      }
      
      const newXP = Math.max(0, userLevel.xp - amount);
      const newLevel = getLevelFromXP(newXP);
      
      await prisma.userLevel.update({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        },
        data: { 
          xp: newXP,
          level: newLevel
        }
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '✅ XP Removido',
          fields: [
            { name: '👤 Usuário', value: user.username, inline: true },
            { name: '➖ XP Removido', value: amount.toString(), inline: true },
            { name: '📊 Novo Level', value: newLevel.toString(), inline: true }
          ],
          color: 0xff6b6b,
          footer: { text: `Administrado por ${message.author.username}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao remover XP:', error.message);
      return message.reply('❌ Erro ao remover XP.');
    }
  },
  
  async resetXP(message, args) {
    const user = message.mentions.users.first();
    
    if (!user) {
      return message.reply('❌ Uso: `l~xpmanage reset @usuário`');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      await prisma.userLevel.upsert({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        },
        update: {
          xp: 0,
          level: 0,
          messages: 0
        },
        create: {
          userId: user.id,
          guildId: message.guild.id,
          xp: 0,
          level: 0,
          messages: 0
        }
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '🔄 XP Resetado',
          description: `XP de ${user.username} foi resetado para 0.`,
          color: 0xffa500,
          footer: { text: `Administrado por ${message.author.username}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao resetar XP:', error.message);
      return message.reply('❌ Erro ao resetar XP.');
    }
  },
  
  async showConfig(message) {
    const { XP_CONFIG } = require('../utils/xpSystem');
    
    return message.reply({
      embeds: [{
        title: '⚙️ Configurações do Sistema XP',
        fields: [
          { name: '🎯 XP Base por Mensagem', value: `${XP_CONFIG.baseXP}`, inline: true },
          { name: '🎲 XP Aleatório', value: `0-${XP_CONFIG.randomXP}`, inline: true },
          { name: '⏰ Cooldown', value: `${XP_CONFIG.cooldown / 1000}s`, inline: true },
          { name: '📊 XP para Level 1', value: `${XP_CONFIG.baseLevel}`, inline: true },
          { name: '📈 Multiplicador', value: `x${XP_CONFIG.multiplier}`, inline: true },
          { name: '🎮 Sistema', value: 'Automático', inline: true }
        ],
        color: 0x9932cc,
        footer: { text: 'Sistema XP - Metodologia KISS' }
      }]
    });
  }
};