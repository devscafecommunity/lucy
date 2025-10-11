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
        
        const userData = await achievementsModule.getUserCompleteData(message.author.id, message.guild.id, prisma);
        const unlockedAchievements = await achievementsModule.checkAchievements(userData);
        
        // Verificar conquistas criativas
        const creativeAchievements = unlockedAchievements.filter(a => 
          a.id === 'creative'
        );
        
        if (creativeAchievements.length > 0) {
          setTimeout(async () => {
            try {
              await message.channel.send({
                embeds: [{
                  title: '🏆 Conquista Desbloqueada!',
                  description: `**${message.author.username}** desbloqueou: ${creativeAchievements[0].emoji} **${creativeAchievements[0].name}**`,
                  color: 0xffd700,
                  footer: { text: 'Use l~achievements para ver todas suas conquistas!' }
                }]
              });
              
              await achievementsModule.giveRewards(message.author.id, message.guild.id, creativeAchievements, prisma);
            } catch (error) {
              console.log('Erro notificando conquista criativa:', error.message);
            }
          }, 1000);
        }
        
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