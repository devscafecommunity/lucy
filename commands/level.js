// Comando level simples (metodologia KISS)
module.exports = {
  name: 'level',
  description: 'Ver seu nível ou de outro usuário',
  category: 'leveling',
  adminOnly: false,
  
  async execute(message, args) {
    const user = message.mentions.users.first() || message.author;
    
    try {
      const { getUserLevel } = require('../utils/xpSystem');
      const levelData = await getUserLevel(user.id, message.guild.id);
      
      if (!levelData) {
        return message.reply('❌ Erro ao buscar dados de nível.');
      }
      
      // Calcular barra de progresso simples (KISS)
      const { getXPForLevel } = require('../utils/xpSystem');
      const currentLevelXP = levelData.level > 0 ? getXPForLevel(levelData.level) : 0;
      const nextLevelXP = getXPForLevel(levelData.level + 1);
      const progressXP = levelData.xp - currentLevelXP;
      const progressPercent = Math.floor((progressXP / nextLevelXP) * 100);
      
      // Barra de progresso visual
      const barLength = 20;
      const filledBars = Math.floor((progressPercent / 100) * barLength);
      const progressBar = '█'.repeat(filledBars) + '░'.repeat(barLength - filledBars);
      
      return message.reply({
        embeds: [{
          title: `📊 Level de ${user.username}`,
          description: `**Level ${levelData.level}** • ${levelData.xp} XP total`,
          fields: [
            { 
              name: '📈 Progresso para Level ' + (levelData.level + 1), 
              value: `\`${progressBar}\` ${progressPercent}%\n${progressXP}/${nextLevelXP} XP`, 
              inline: false 
            },
            { name: '💬 Mensagens', value: levelData.messages.toString(), inline: true },
            { name: '⚡ XP para próximo', value: levelData.xpToNext.toString(), inline: true },
            { name: '🎯 Rank no servidor', value: 'Em breve...', inline: true }
          ],
          color: 0x9932cc,
          thumbnail: { url: user.displayAvatarURL({ dynamic: true }) },
          footer: { text: 'Continue enviando mensagens para ganhar XP!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro no comando level:', error.message);
      return message.reply('❌ Erro ao buscar informações de nível.');
    }
  }
};