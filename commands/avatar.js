// Comando avatar simples (metodologia KISS)
module.exports = {
  name: 'avatar',
  description: 'Mostra o avatar de um usuário',
  category: 'fun',
  adminOnly: false,
  
  async execute(message, args) {
    // Se mencionou alguém, mostrar avatar dessa pessoa
    const user = message.mentions.users.first() || message.author;
    
    // Verificar conquistas criativas (apenas para quem executou o comando)
    if (user.id === message.author.id) {
      try {
        const achievementsModule = require('./achievements');
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        
        // Usar a função auxiliar para notificar sem duplicação
        setTimeout(async () => {
          try {
            await achievementsModule.checkAndNotifyAchievementsSafe(
              message.author.id,
              message.guild.id,
              ['creative'],
              prisma,
              message
            );
          } catch (error) {
            console.log('Erro notificando conquista criativa:', error.message);
          }
        }, 1000);
        
        await prisma.$disconnect();
      } catch (error) {
        console.log('Erro verificando conquistas criativas:', error.message);
      }
    }
    
    return message.reply({
      embeds: [{
        title: `🖼️ Avatar de ${user.username}`,
        image: { url: user.displayAvatarURL({ dynamic: true, size: 512 }) },
        color: 0x9932cc,
        footer: { 
          text: `Solicitado por ${message.author.username}`,
          icon_url: message.author.displayAvatarURL({ size: 32 })
        }
      }]
    });
  }
};