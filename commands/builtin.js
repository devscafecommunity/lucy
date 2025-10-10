// Built-in Commands - KISS: Comandos essenciais do bot
const { formatUptime, logCommand, saveUser, saveGuild, getStats } = require('../utils/database');
const { generateHelpEmbed, getCommandHelp } = require('../utils/helpSystem');

const builtinCommands = {
  // Comando ping - essencial para verificar funcionamento
  async ping(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'ping');
    const sent = await message.reply('Calculando ping...');
    const timeTaken = sent.createdTimestamp - message.createdTimestamp;
    return sent.edit(`Pong! Latência: ${timeTaken}ms | API: ${Math.round(client.ws.ping)}ms`);
  },

  // Comando help - listar comandos
  async help(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'help');
    
    // Se especificou um comando, mostrar ajuda específica
    if (args.length > 0) {
      const commandName = args[0].toLowerCase();
      const commandHelpEmbed = getCommandHelp(commandName, PREFIX);
      return message.reply({ embeds: [commandHelpEmbed] });
    }
    
    // Mostrar help geral dinâmico com permissões do usuário
    const userPermissions = message.member ? message.member.permissions : null;
    const helpEmbed = generateHelpEmbed(PREFIX, userPermissions);
    return message.reply({ embeds: [helpEmbed] });
  },

  // Comando info do servidor
  async info(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'info');
    const guild = message.guild;
    return message.reply({
      embeds: [{
        title: `Informações de ${guild.name}`,
        fields: [
          { name: 'Membros', value: guild.memberCount.toString(), inline: true },
          { name: 'Criado em', value: guild.createdAt.toLocaleDateString('pt-BR'), inline: true },
          { name: 'Dono', value: `<@${guild.ownerId}>`, inline: true }
        ],
        color: 0x0099ff,
        thumbnail: { url: guild.iconURL() }
      }]
    });
  },

  // Comando user - informações do usuário
  async user(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'user');
    const user = message.author;
    const member = message.member;
    
    await saveUser(user);
    
    return message.reply({
      embeds: [{
        title: `Informações de ${user.username}`,
        fields: [
          { name: 'ID', value: user.id, inline: true },
          { name: 'Conta criada', value: user.createdAt.toLocaleDateString('pt-BR'), inline: true },
          { name: 'Entrou no servidor', value: member.joinedAt.toLocaleDateString('pt-BR'), inline: true }
        ],
        color: 0xff9900,
        thumbnail: { url: user.displayAvatarURL() }
      }]
    });
  },

  // Comando stats - estatísticas do bot
  async stats(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'stats');
    
    await saveGuild(message.guild);
    const stats = await getStats();
    
    if (!stats) {
      return message.reply('Erro ao buscar estatísticas. Banco de dados pode não estar disponível.');
    }

    return message.reply({
      embeds: [{
        title: 'Estatísticas do Lucy Bot',
        fields: [
          { name: 'Usuários únicos', value: stats.totalUsers.toString(), inline: true },
          { name: 'Servidores', value: stats.totalGuilds.toString(), inline: true },
          { name: 'Comandos hoje', value: stats.totalCommands.toString(), inline: true },
          { name: 'Uptime', value: formatUptime(client.uptime), inline: true },
          { name: 'Memória', value: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`, inline: true },
          { name: 'Latência', value: `${client.ws.ping}ms`, inline: true }
        ],
        color: 0x0099ff,
        footer: { text: 'Metodologia KISS - Simples e eficaz!' }
      }]
    });
  },

  // Comando whoami - informações rápidas
  async whoami(message, args, client, PREFIX) {
    await logCommand(message.author.id, message.guild?.id, 'whoami');
    const user = message.author;
    
    return message.reply({
      embeds: [{
        title: 'Quem é você?',
        description: `**${user.username}**`,
        fields: [
          { name: 'ID', value: `\`${user.id}\``, inline: true },
          { name: 'Avatar', value: user.avatar ? 'Tem' : 'Padrão', inline: true },
          { name: 'Bot', value: user.bot ? 'Sim' : 'Não', inline: true }
        ],
        color: 0xffa500,
        thumbnail: { url: user.displayAvatarURL({ size: 128 }) },
        footer: { text: `Solicitado por ${user.username}` }
      }]
    });
  }
};

module.exports = builtinCommands;