// Comando coins simples (metodologia KISS)
module.exports = {
  name: 'coins',
  description: 'Ver suas moedas ou de outro usuário',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    const user = message.mentions.users.first() || message.author;
    
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar ou criar economia do usuário
      let economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        }
      });
      
      // Se não existe, criar com 100 moedas iniciais
      if (!economy) {
        economy = await prisma.economy.create({
          data: {
            userId: user.id,
            guildId: message.guild.id,
            coins: 100 // Moedas iniciais
          }
        });
      }
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '🪙 Carteira Virtual',
          description: `${user.username} possui **${economy.coins}** moedas`,
          fields: [
            { name: '💰 Saldo', value: `${economy.coins} moedas`, inline: true },
            { name: '📅 Conta criada', value: economy.createdAt.toLocaleDateString('pt-BR'), inline: true }
          ],
          color: 0xffd700,
          thumbnail: { url: user.displayAvatarURL() },
          footer: { text: 'Use l~daily para ganhar moedas diárias!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao buscar economia:', error.message);
      return message.reply('❌ Erro ao acessar sistema de economia.');
    }
  }
};