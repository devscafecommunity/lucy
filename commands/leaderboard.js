// Comando leaderboard simples (metodologia KISS)
module.exports = {
  name: 'leaderboard',
  description: 'Ver ranking de níveis do servidor',
  category: 'leveling',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { getServerLeaderboard } = require('../utils/xpSystem');
      const leaderboard = await getServerLeaderboard(message.guild.id, 10);
      
      if (leaderboard.length === 0) {
        return message.reply({
          embeds: [{
            title: '📊 Leaderboard de Níveis',
            description: 'Nenhum usuário com XP ainda. Comece a conversar para aparecer aqui!',
            color: 0xffa500
          }]
        });
      }
      
      // Criar lista do leaderboard
      const leaderboardText = await Promise.all(
        leaderboard.map(async (user, index) => {
          try {
            // Tentar buscar usuário
            const discordUser = await message.client.users.fetch(user.userId).catch(() => null);
            const username = discordUser ? discordUser.username : `Usuário ${user.userId.slice(0, 8)}`;
            
            // Emoji para posições
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅';
            
            return `${medal} **${index + 1}.** ${username}\n` +
                   `   Level ${user.level} • ${user.xp} XP • ${user.messages} msgs`;
          } catch (error) {
            return `🏅 **${index + 1}.** Usuário Desconhecido\n` +
                   `   Level ${user.level} • ${user.xp} XP • ${user.messages} msgs`;
          }
        })
      );
      
      // Encontrar posição do usuário atual
      const userPosition = leaderboard.findIndex(u => u.userId === message.author.id);
      const userRank = userPosition !== -1 ? userPosition + 1 : 'Não rankeado';
      
      return message.reply({
        embeds: [{
          title: '🏆 Leaderboard de Níveis',
          description: leaderboardText.join('\n\n'),
          fields: [
            { 
              name: '📍 Sua Posição', 
              value: `#${userRank}`, 
              inline: true 
            },
            { 
              name: '👥 Total de Usuários', 
              value: leaderboard.length.toString(), 
              inline: true 
            },
            { 
              name: '🎯 Meta', 
              value: 'Continue conversando!', 
              inline: true 
            }
          ],
          color: 0xffd700,
          footer: { text: `Top ${leaderboard.length} • Use l~level para ver seu progresso` },
          timestamp: new Date()
        }]
      });
      
    } catch (error) {
      console.log('Erro no comando leaderboard:', error.message);
      return message.reply('❌ Erro ao buscar leaderboard.');
    }
  }
};