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
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '🎁 Daily Coletado!',
          description: `Você recebeu **${dailyCoins}** moedas!`,
          fields: [
            { name: '💰 Saldo Atual', value: `${economy.coins} moedas`, inline: true },
            { name: '🎯 Próximo Daily', value: 'Em 24 horas', inline: true }
          ],
          color: 0x00ff00,
          footer: { text: 'Volte amanhã para mais moedas!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro no daily:', error.message);
      return message.reply('❌ Erro ao coletar daily.');
    }
  }
};