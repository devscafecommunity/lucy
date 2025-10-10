// Comando helpconfig - Configurar sistema de help dinamicamente (metodologia KISS)
module.exports = {
  name: 'helpconfig',
  description: 'Configurar categorias do sistema de help',
  category: 'admin',
  adminOnly: true,
  permissions: ['MANAGE_GUILD'],
  
  async execute(message, args) {
    // Verificar permissões
    if (!message.member.permissions.has('MANAGE_GUILD')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Servidor" para usar este comando.');
    }
    
    if (args.length === 0) {
      return this.showCategories(message);
    }
    
    const action = args[0].toLowerCase();
    
    switch (action) {
      case 'add':
        return this.addCommand(message, args);
      case 'remove':
        return this.removeCommand(message, args);
      case 'categories':
        return this.showCategories(message);
      case 'reload':
        return this.reloadHelp(message);
      default:
        return message.reply('❌ Ações disponíveis: `add`, `remove`, `categories`, `reload`');
    }
  },
  
  async showCategories(message) {
    const { generateDynamicHelp } = require('../utils/helpSystem');
    const PREFIX = process.env.PREFIX || 'l~';
    
    try {
      const helpSections = generateDynamicHelp(PREFIX);
      
      return message.reply({
        embeds: [{
          title: '📚 Categorias do Help',
          description: 'Sistema dinâmico de categorização de comandos',
          fields: helpSections.map(section => ({
            name: section.name,
            value: `${section.value.split('\n').length} comandos`,
            inline: true
          })),
          color: 0x9932cc,
          footer: { text: 'Use l~helpconfig add/remove para gerenciar' }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao mostrar categorias:', error.message);
      return message.reply('❌ Erro ao carregar categorias do help.');
    }
  },
  
  async reloadHelp(message) {
    try {
      // Clear cache do sistema de help (KISS)
      const helpSystemPath = require.resolve('../utils/helpSystem');
      delete require.cache[helpSystemPath];
      
      // Clear cache do commands handler
      const commandsHandlerPath = require.resolve('../handlers/commands');
      delete require.cache[commandsHandlerPath];
      
      // Recarregar comandos
      const { loadCommands } = require('../handlers/commands');
      loadCommands();
      
      return message.reply({
        embeds: [{
          title: '🔄 Help Recarregado!',
          description: 'Sistema de help e comandos foram recarregados com sucesso.',
          color: 0x00ff00,
          footer: { text: 'Teste com l~help para ver as mudanças' }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao recarregar help:', error.message);
      return message.reply('❌ Erro ao recarregar sistema de help.');
    }
  },
  
  async addCommand(message, args) {
    // Funcionalidade futura para adicionar comandos dinamicamente
    return message.reply({
      embeds: [{
        title: '🚧 Em Desenvolvimento',
        description: 'Funcionalidade de adicionar comandos dinamicamente em breve!',
        color: 0xffa500,
        footer: { text: 'Metodologia KISS - features incrementais' }
      }]
    });
  },
  
  async removeCommand(message, args) {
    // Funcionalidade futura para remover comandos dinamicamente
    return message.reply({
      embeds: [{
        title: '🚧 Em Desenvolvimento',
        description: 'Funcionalidade de remover comandos dinamicamente em breve!',
        color: 0xffa500,
        footer: { text: 'Metodologia KISS - features incrementais' }
      }]
    });
  }
};