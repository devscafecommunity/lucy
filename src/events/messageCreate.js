class MessageCreateEvent {
  constructor() {
    this.name = 'messageCreate';
    this.once = false;
    this.type = 'discord';
    this.description = 'Processa mensagens para comandos com prefixo';
  }

  async execute(message, client) {
    try {
      // Ignorar bots e DMs
      if (message.author.bot || !message.guild) return;

      const prefix = process.env.PREFIX || 'l~';
      
      // Verificar se a mensagem começa com o prefixo
      if (!message.content.startsWith(prefix)) return;

      // Extrair comando e argumentos
      const args = message.content.slice(prefix.length).trim().split(/ +/);
      const commandName = args.shift().toLowerCase();

      // Procurar comando por nome ou alias
      const command = this.findCommand(client, commandName);
      if (!command) return;

      // Verificar se o comando suporta execução por prefixo
      if (!command.supportsPrefixExecution) {
        await message.reply({
          content: `❌ O comando \`${commandName}\` só está disponível como comando slash.\nUse \`/${commandName}\` em vez de \`${prefix}${commandName}\`.`
        });
        return;
      }

      // Verificar cooldown
      const cooldownKey = `${command.name}-${message.author.id}`;
      const now = Date.now();
      const cooldownAmount = command.cooldown || 3000;

      if (client.cooldowns && client.cooldowns.has(cooldownKey)) {
        const expirationTime = client.cooldowns.get(cooldownKey) + cooldownAmount;
        
        if (now < expirationTime) {
          const timeLeft = (expirationTime - now) / 1000;
          await message.reply({
            content: `⏰ Aguarde ${timeLeft.toFixed(1)} segundos antes de usar \`${command.name}\` novamente.`
          });
          return;
        }
      }

      // Verificar permissões
      if (command.permissions && command.permissions.length > 0) {
        const missingPermissions = command.permissions.filter(
          permission => !message.member.permissions.has(permission)
        );

        if (missingPermissions.length > 0) {
          await message.reply({
            content: `❌ Você não tem permissão para usar este comando.\nPermissões necessárias: ${missingPermissions.join(', ')}`
          });
          return;
        }
      }

      // Executar comando
      await command.executePrefix(message, args);

      // Definir cooldown
      if (!client.cooldowns) client.cooldowns = new Map();
      client.cooldowns.set(cooldownKey, now);

      // Limpar cooldown após expirar
      setTimeout(() => {
        client.cooldowns.delete(cooldownKey);
      }, cooldownAmount);

    } catch (error) {
      console.error('Erro no processamento de comando por prefixo:', error);
      
      try {
        await message.reply({
          content: '❌ Ocorreu um erro ao executar este comando.'
        });
      } catch (replyError) {
        console.error('Erro ao enviar resposta de erro:', replyError);
      }
    }
  }

  findCommand(client, commandName) {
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
}

module.exports = MessageCreateEvent;