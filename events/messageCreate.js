// MessageCreate Event - KISS: Processamento de comandos
const { getCommand, hasCommand } = require('../handlers/commands');
const { logCommand } = require('../utils/database');
const { giveXP } = require('../utils/xpSystem');
const { handleBotMention } = require('../utils/mentionHandler');
const builtinCommands = require('../commands/builtin');

// Função para obter prefixo dinâmico
function getPrefix() {
  return process.env.PREFIX || 'l~';
}


module.exports = {
  name: 'messageCreate',
  execute: async (message) => {
    // Ignorar bots
    if (message.author.bot) return;
    
    const PREFIX = getPrefix();
    
    // Dar XP por mensagem (não comando)
    if (!message.content.startsWith(PREFIX)) {
      try {
        const xpResult = await giveXP(message.author.id, message.guild?.id);
        
        if (xpResult && xpResult.leveledUp) {
          const levelUpMsg = await message.channel.send({
            embeds: [{
              title: 'Level Up!',
              description: `${message.author.username} chegou ao Level ${xpResult.level}!`,
              color: 0x00ff00,
              thumbnail: { url: message.author.displayAvatarURL() },
              footer: { text: 'Continue enviando mensagens para ganhar mais XP!' }
            }]
          });
          
          setTimeout(() => levelUpMsg.delete().catch(() => {}), 10000);
        }
      } catch (error) {
        console.log('Erro no sistema XP:', error.message);
      }
      
      return;
    }

    // Caso seja uma menção ao bot em uma conversa qualquer tentar pegar algum contexto e responder
    if (await handleBotMention(message)) {
      return;
    }

    
    // Extrair comando e argumentos
    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    try {
      // Tentar comando externo primeiro
      if (hasCommand(commandName)) {
        await logCommand(message.author.id, message.guild?.id, commandName);
        const command = getCommand(commandName);
        return await command.execute(message, args);
      }
      
      // Tentar comando built-in
      if (builtinCommands[commandName]) {
        return await builtinCommands[commandName](message, args, message.client, PREFIX);
      }
      
      // Aliases para built-ins
      if (commandName === 'ajuda') {
        return await builtinCommands.help(message, args, message.client, PREFIX);
      }
      
      if (commandName === 'servidor') {
        return await builtinCommands.info(message, args, message.client, PREFIX);
      }
      
      if (commandName === 'usuario') {
        return await builtinCommands.user(message, args, message.client, PREFIX);
      }
      
      if (commandName === 'quemousou') {
        return await builtinCommands.whoami(message, args, message.client, PREFIX);
      }
      
      if (commandName === 'estatisticas') {
        return await builtinCommands.stats(message, args, message.client, PREFIX);
      }
      
      // Comando não encontrado
      if (commandName) {
        return message.reply(`Comando ${PREFIX}${commandName} não encontrado. Use ${PREFIX}help para ver comandos disponíveis.`);
      }
      
    } catch (error) {
      console.log(`Erro no comando ${commandName}:`, error.message);
      return message.reply(`Erro ao executar comando: ${error.message}`);
    }
  }
};