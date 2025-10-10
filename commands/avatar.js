// Comando avatar simples (metodologia KISS)
module.exports = {
  name: 'avatar',
  description: 'Mostra o avatar de um usuário',
  category: 'fun',
  adminOnly: false,
  
  async execute(message, args) {
    // Se mencionou alguém, mostrar avatar dessa pessoa
    const user = message.mentions.users.first() || message.author;
    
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