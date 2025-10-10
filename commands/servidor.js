// Comando servidor detalhado (metodologia KISS)
module.exports = {
  name: 'servidor',
  description: 'Informações detalhadas do servidor',
  category: 'fun',
  adminOnly: false,
  
  async execute(message) {
    const guild = message.guild;
    
    // Contagens básicas
    const totalMembers = guild.memberCount;
    const onlineMembers = guild.members.cache.filter(member => 
      member.presence?.status !== 'offline' && member.presence?.status !== undefined
    ).size;
    
    const textChannels = guild.channels.cache.filter(channel => channel.type === 0).size;
    const voiceChannels = guild.channels.cache.filter(channel => channel.type === 2).size;
    const roles = guild.roles.cache.size;
    
    return message.reply({
      embeds: [{
        title: `🏰 ${guild.name}`,
        description: guild.description || 'Sem descrição',
        fields: [
          { name: '👥 Membros', value: `${totalMembers} (${onlineMembers} online)`, inline: true },
          { name: '💬 Canais de Texto', value: textChannels.toString(), inline: true },
          { name: '🔊 Canais de Voz', value: voiceChannels.toString(), inline: true },
          { name: '🎭 Cargos', value: roles.toString(), inline: true },
          { name: '👑 Dono', value: `<@${guild.ownerId}>`, inline: true },
          { name: '🛡️ Nível de Verificação', value: guild.verificationLevel.toString(), inline: true },
          { name: '📅 Criado em', value: guild.createdAt.toLocaleDateString('pt-BR'), inline: false },
          { name: '🆔 ID do Servidor', value: `\`${guild.id}\``, inline: false }
        ],
        color: 0x0099ff,
        thumbnail: { url: guild.iconURL({ dynamic: true }) || null },
        footer: { text: 'Informações do servidor' }
      }]
    });
  }
};