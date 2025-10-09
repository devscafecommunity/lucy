const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, handleError } = require('../utils');

class PingCommand {
  constructor() {
    this.name = 'ping';
    this.description = 'Mostra o ping do bot';
    this.category = 'utility';
    this.cooldown = 3000; // 3 segundos
    this.permissions = [];
    this.supportsPrefixExecution = true;
    this.aliases = ['p', 'latency'];
    
    this.data = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description);
  }

  async execute(interaction) {
    const startTime = Date.now();
    
    try {
      await interaction.deferReply();
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      const apiLatency = interaction.client.ws.ping;

      const embed = createEmbed({
        title: '🏓 Pong!',
        color: 'success',
        fields: [
          {
            name: '⏱️ Tempo de Resposta',
            value: `${responseTime}ms`,
            inline: true
          },
          {
            name: '📡 Latência da API',
            value: `${apiLatency}ms`,
            inline: true
          },
          {
            name: '📊 Status',
            value: this._getStatusEmoji(apiLatency),
            inline: true
          }
        ],
        footer: {
          text: `Executado por ${interaction.user.username}`,
          iconURL: interaction.user.displayAvatarURL()
        },
        timestamp: true
      });

      await interaction.editReply({
        embeds: [embed]
      });
    } catch (error) {
      await handleError(error, interaction, 'ping-command');
      
      // Fallback para resposta simples
      try {
        const fallbackReply = {
          content: '🏓 Pong! (modo simples)',
          ephemeral: false
        };

        if (interaction.deferred) {
          await interaction.editReply(fallbackReply);
        } else {
          await interaction.reply(fallbackReply);
        }
      } catch (fallbackError) {
        console.error('Erro no fallback do comando ping:', fallbackError);
      }
    }
  }

  async executePrefix(message, args) {
    const startTime = Date.now();
    
    try {
      const sentMessage = await message.reply('🏓 Calculando ping...');
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      const apiLatency = message.client.ws.ping;
      
      const embed = createEmbed({
        title: '🏓 Pong!',
        color: 'success',
        fields: [
          {
            name: '📶 Latência da API',
            value: `${apiLatency}ms ${this._getStatusEmoji(apiLatency)}`,
            inline: true
          },
          {
            name: '🚀 Tempo de Resposta',
            value: `${responseTime}ms ${this._getStatusEmoji(responseTime)}`,
            inline: true
          },
          {
            name: '📊 Status',
            value: this._getOverallStatus(apiLatency, responseTime),
            inline: false
          }
        ],
        timestamp: true
      });

      await sentMessage.edit({
        content: null,
        embeds: [embed]
      });

    } catch (error) {
      console.error('Erro no comando ping (prefixo):', error);
      
      try {
        await message.reply({
          content: '❌ Ocorreu um erro ao executar o comando ping.'
        });
      } catch (fallbackError) {
        console.error('Erro no fallback do comando ping (prefixo):', fallbackError);
      }
    }
  }

  _getOverallStatus(apiLatency, responseTime) {
    const avgPing = (apiLatency + responseTime) / 2;
    
    if (avgPing < 100) {
      return '🟢 **Excelente** - Tudo funcionando perfeitamente!';
    } else if (avgPing < 200) {
      return '🟡 **Bom** - Performance adequada';
    } else if (avgPing < 300) {
      return '🟠 **Regular** - Pode haver pequenos atrasos';
    } else {
      return '🔴 **Ruim** - Conexão instável';
    }
  }

  _getStatusEmoji(ping) {
    if (ping < 100) return '🟢 Excelente';
    if (ping < 200) return '🟡 Bom';
    if (ping < 300) return '🟠 Regular';
    return '🔴 Ruim';
  }
}

module.exports = PingCommand;
