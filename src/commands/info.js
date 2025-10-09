const { createEmbed } = require('../utils');

class InfoCommand {
  constructor() {
    this.name = 'info';
    this.description = 'Mostra informações sobre o bot';
    this.category = 'utility';
    this.aliases = ['botinfo', 'about'];
    this.cooldown = 5000;
    this.permissions = [];
    this.supportsPrefixExecution = true;
  }

  async executePrefix(message) {
    try {
      const client = message.client;
      const prefix = process.env.PREFIX || 'l~';
      
      // Calcular tempo online
      const uptime = this._formatUptime(client.uptime);
      
      // Calcular uso de memória
      const memoryUsage = process.memoryUsage();
      const memoryUsed = Math.round(memoryUsage.heapUsed / 1024 / 1024);

      const embed = createEmbed({
        title: '🤖 Informações do Lucy Bot',
        description: 'Bot modular da comunidade Dev\'s Cafe',
        color: 'primary',
        thumbnail: client.user.displayAvatarURL({ size: 256 }),
        fields: [
          {
            name: '📊 Estatísticas',
            value: [
              `**Servidores:** ${client.guilds.cache.size}`,
              `**Usuários:** ${client.users.cache.size}`,
              `**Comandos:** ${client.commands.size}`,
              `**Ping:** ${client.ws.ping}ms`
            ].join('\n'),
            inline: true
          },
          {
            name: '⚙️ Sistema',
            value: [
              `**Node.js:** ${process.version}`,
              `**Discord.js:** v14`,
              `**Memória:** ${memoryUsed}MB`,
              `**Tempo Online:** ${uptime}`
            ].join('\n'),
            inline: true
          },
          {
            name: '🔧 Configurações',
            value: [
              `**Prefixo:** \`${prefix}\``,
              `**ID:** ${client.user.id}`,
              `**Desenvolvido:** Dev's Cafe Community`
            ].join('\n'),
            inline: false
          }
        ],
        footer: {
          text: `Solicitado por ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL()
        },
        timestamp: true
      });

      await message.reply({ embeds: [embed] });

    } catch (error) {
      console.error('Erro no comando info:', error);
      
      try {
        await message.reply({
          content: '❌ Ocorreu um erro ao obter informações do bot.'
        });
      } catch (fallbackError) {
        console.error('Erro no fallback do comando info:', fallbackError);
      }
    }
  }

  _formatUptime(uptime) {
    if (!uptime) return 'Menos de 1 segundo';
    
    const totalSeconds = Math.floor(uptime / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const parts = [];
    
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0 && parts.length < 2) parts.push(`${seconds}s`);

    return parts.join(' ') || 'Menos de 1 segundo';
  }
}

module.exports = InfoCommand;