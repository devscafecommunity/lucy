// Comando adminhelp simples (metodologia KISS)
module.exports = {
  name: 'adminhelp',
  description: 'Ver todos os comandos incluindo os de administração',
  category: 'admin',
  adminOnly: true,
  permissions: ['MANAGE_GUILD'],
  
  async execute(message, args) {
    try {
      const { generateHelpEmbed } = require('../utils/helpSystem');
      const PREFIX = process.env.PREFIX || 'l~';
      
      // Mostrar todos os comandos (sem filtro de permissões)
      const helpEmbed = generateHelpEmbed(PREFIX, null);
      
      // Modificar título para indicar que é o help completo
      helpEmbed.title = '👑 Lucy Bot - Todos os Comandos (Admin)';
      helpEmbed.description = '**Modo Administrador:** Todos os comandos visíveis!\n**Metodologia KISS:** Simples e funcional! 🎯';
      helpEmbed.color = 0xff6b00; // Cor diferente para admin
      
      // Adicionar aviso no footer
      helpEmbed.footer.text += ' | 👑 Modo Admin - Comandos restritos incluídos';
      
      return message.reply({ embeds: [helpEmbed] });
      
    } catch (error) {
      console.log('Erro no adminhelp:', error.message);
      return message.reply('❌ Erro ao carregar help administrativo.');
    }
  }
};