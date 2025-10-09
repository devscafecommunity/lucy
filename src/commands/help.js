const { createEmbed } = require('../utils');

class HelpCommand {
  constructor() {
    this.name = 'help';
    this.description = 'Mostra lista de comandos disponíveis';
    this.category = 'utility';
    this.aliases = ['ajuda', 'h'];
    this.cooldown = 5000;
    this.permissions = [];
    this.supportsPrefixExecution = true;
  }

  async executePrefix(message, args) {
    const prefix = process.env.PREFIX || 'l~';
    
    if (args.length > 0) {
      return await this._showSpecificHelp(message, args[0], prefix);
    }

    await this._showGeneralHelp(message, prefix);
  }

  /**
   * Mostra ajuda geral com todos os comandos
   * @param {Message} message - Mensagem do Discord
   * @param {string} prefix - Prefixo do bot
   */
  async _showGeneralHelp(message, prefix) {
    const client = message.client;
    
    // Agrupar comandos por categoria
    const categories = {};
    
    for (const [, command] of client.commands) {
      if (!command.supportsPrefixExecution) continue;
      
      const category = command.category || 'outros';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(command);
    }

    const embed = createEmbed({
      title: '📖 Comandos Disponíveis',
      description: [
        `**Prefixo:** \`${prefix}\``,
        `**Exemplo:** \`${prefix}ping\``,
        '',
        `Use \`${prefix}help <comando>\` para ver detalhes específicos.`
      ].join('\n'),
      color: 'primary'
    });

    // Adicionar campos para cada categoria
    for (const [categoryName, commands] of Object.entries(categories)) {
      const categoryDisplay = this._getCategoryDisplay(categoryName);
      const commandsList = commands
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(command => {
          return `\`${prefix}${command.name}\` - ${command.description}`;
        })
        .join('\n');

      if (commandsList.length > 0) {
        embed.addFields({
          name: categoryDisplay,
          value: commandsList.length > 1024 ? commandsList.substring(0, 1021) + '...' : commandsList,
          inline: false
        });
      }
    }

    await message.reply({ embeds: [embed] });
  }

  /**
   * Mostra ajuda específica para um comando
   * @param {Message} message - Mensagem do Discord
   * @param {string} commandName - Nome do comando
   * @param {string} prefix - Prefixo do bot
   */
  async _showSpecificHelp(message, commandName, prefix) {
    const client = message.client;
    const command = this._findCommand(client, commandName);

    if (!command || !command.supportsPrefixExecution) {
      const embed = createEmbed({
        title: '❌ Comando não encontrado',
        description: `O comando \`${commandName}\` não existe ou não está disponível via prefixo.\nUse \`${prefix}help\` para ver todos os comandos disponíveis.`,
        color: 'error'
      });

      return await message.reply({ embeds: [embed] });
    }

    const embed = createEmbed({
      title: `📖 Ajuda: ${prefix}${command.name}`,
      description: command.description,
      color: 'primary'
    });

    // Informações básicas
    embed.addFields({
      name: '📝 Informações',
      value: [
        `**Categoria:** ${this._getCategoryDisplay(command.category)}`,
        `**Cooldown:** ${this._formatDuration(command.cooldown)}`,
        `**Permissões:** ${command.permissions && command.permissions.length > 0 ? command.permissions.join(', ') : 'Nenhuma'}`
      ].join('\n'),
      inline: false
    });

    // Aliases
    if (command.aliases && command.aliases.length > 0) {
      embed.addFields({
        name: '🔀 Aliases',
        value: command.aliases.map(alias => `\`${prefix}${alias}\``).join(', '),
        inline: false
      });
    }

    await message.reply({ embeds: [embed] });
  }

  _findCommand(client, commandName) {
    // Procurar por nome
    const command = client.commands.get(commandName);
    if (command) return command;

    // Procurar por aliases
    for (const [, cmd] of client.commands) {
      if (cmd.aliases && cmd.aliases.includes(commandName)) {
        return cmd;
      }
    }

    return null;
  }

  _getCategoryDisplay(category) {
    const categories = {
      'utility': '🔧 Utilidades',
      'moderation': '🛡️ Moderação',
      'fun': '🎉 Diversão',
      'music': '🎵 Música',
      'economy': '💰 Economia',
      'admin': '⚙️ Administração',
      'outros': '📂 Outros'
    };

    return categories[category] || '📂 Outros';
  }

  _formatDuration(ms) {
    if (!ms) return 'Nenhum';
    
    const seconds = ms / 1000;
    if (seconds < 60) {
      return `${seconds}s`;
    }
    
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (remainingSeconds === 0) {
      return `${minutes}m`;
    }
    
    return `${minutes}m ${remainingSeconds}s`;
  }
}

module.exports = HelpCommand;