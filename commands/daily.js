// Comando daily simples (metodologia KISS)
module.exports = {
  name: 'daily',
  description: 'Receber moedas diárias (100 moedas)',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar economia do usuário
      let economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        }
      });
      
      // Se não existe, criar
      if (!economy) {
        economy = await prisma.economy.create({
          data: {
            userId: message.author.id,
            guildId: message.guild.id,
            coins: 0
          }
        });
      }
      
      // Verificar se já coletou hoje
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      if (economy.daily && economy.daily >= today) {
        const nextDaily = new Date(economy.daily);
        nextDaily.setDate(nextDaily.getDate() + 1);
        const timeLeft = nextDaily.getTime() - now.getTime();
        const hoursLeft = Math.ceil(timeLeft / (1000 * 60 * 60));
        
        return message.reply({
          embeds: [{
            title: '⏰ Daily já coletado!',
            description: `Você já coletou suas moedas diárias hoje.\nTente novamente em ${hoursLeft} horas.`,
            color: 0xff6b6b,
            footer: { text: 'Volte amanhã para mais moedas!' }
          }]
        });
      }
      
      // Dar moedas diárias
      const dailyCoins = 100;
      const balanceBefore = economy.coins;
      
      economy = await prisma.economy.update({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        data: {
          coins: { increment: dailyCoins },
          daily: now
        }
      });
      
      // Registrar transação para rastreamento
      try {
        const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}`;
        await prisma.economyTransaction.create({
          data: {
            userId: message.author.id,
            guildId: message.guild.id,
            transactionId: transactionId,
            type: 'daily',
            amount: dailyCoins,
            balanceBefore: balanceBefore,
            balanceAfter: economy.coins,
            metadata: JSON.stringify({ command: 'daily', source: 'system' })
          }
        });
      } catch (transactionError) {
        // Não quebrar o comando principal se houver erro no log
        console.log('Erro ao registrar transação daily:', transactionError.message);
      }
      
      await prisma.$disconnect();
      
      // Verificar se desbloqueou conquistas
      let achievementNotification = '';
      try {
        const achievementsModule = require('./achievements');
        const userData = await achievementsModule.getUserCompleteData(message.author.id, message.guild.id, prisma);
        const unlockedAchievements = await achievementsModule.checkAchievements(userData);
        
        // Verificar conquistas relacionadas a coins e daily streaks
        const allAchievements = unlockedAchievements.filter(a => 
          ['first_coins', 'coin_collector', 'millionaire', 'dedicated', 'persistent', 'daily_addict'].includes(a.id)
        );
        
        if (allAchievements.length > 0) {
          achievementNotification = `\n\n🏆 **Conquista desbloqueada!** ${allAchievements[0].emoji} ${allAchievements[0].name}`;
          await achievementsModule.giveRewards(message.author.id, message.guild.id, allAchievements, prisma);
        }
      } catch (error) {
        // Ignorar erros de conquistas para não quebrar o comando principal
        console.log('Erro verificando conquistas do daily:', error.message);
      }
      
      return message.reply({
        embeds: [{
          title: '🎁 Daily Coletado!',
          description: `Você recebeu **${dailyCoins}** moedas!${achievementNotification}`,
          fields: [
            { name: '💰 Saldo Atual', value: `${economy.coins} moedas`, inline: true },
            { name: '🎯 Próximo Daily', value: 'Em 24 horas', inline: true }
          ],
          color: 0x00ff00,
          footer: { text: 'Volte amanhã para mais moedas! • Use l~achievements para ver suas conquistas' }
        }]
      });
      
    } catch (error) {
      console.log('Erro no daily:', error.message);
      return message.reply('❌ Erro ao coletar daily.');
    }
  }
};