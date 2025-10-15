// MessageCreate Event - KISS: Processamento de comandos
const { getCommand, hasCommand } = require('../handlers/commands');
const { logCommand } = require('../utils/database');
const { giveXP } = require('../utils/xpSystem');
const { handleBotMention } = require('../utils/mentionReply');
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
    
    // Verificar menções ao bot PRIMEIRO (antes de qualquer processamento)
    try {
      const handled = await handleBotMention(message);
      if (handled) return; // Se a menção foi processada, parar aqui
    } catch (error) {
      console.log('Erro no handleBotMention:', error.message);
    }
    
    // Dar XP por mensagem (não comando)
    if (!message.content.startsWith(PREFIX)) {
      try {
        const xpResult = await giveXP(message.author.id, message.guild?.id);
        
        // Verificar conquistas de mensagens
        if (Math.random() < 0.1) { // 10% de chance para não sobrecarregar
          try {
            const achievementsModule = require('../commands/achievements');
            const { PrismaClient } = require('@prisma/client');
            const prisma = new PrismaClient();
            
            // Usar a função auxiliar para notificar sem duplicação
            await achievementsModule.checkAndNotifyAchievementsSafe(
              message.author.id,
              message.guild.id,
              ['chatterbox'],
              prisma,
              message
            );
            
            await prisma.$disconnect();
          } catch (error) {
            console.log('Erro verificando conquistas de mensagem:', error.message);
          }
        }
        
        if (xpResult && xpResult.leveledUp) {
          // Verificar conquistas de leveling
          let achievementNotification = '';
          try {
            const achievementsModule = require('../commands/achievements');
            const { PrismaClient } = require('@prisma/client');
            const prisma = new PrismaClient();
            
            const userData = await achievementsModule.getUserCompleteData(message.author.id, message.guild.id, prisma);
            const unlockedAchievements = await achievementsModule.checkAchievements(userData);
            
            // Verificar conquistas relacionadas a level - apenas se não foram notificadas recentemente
            const levelAchievements = unlockedAchievements.filter(a => 
              ['first_level', 'veteran', 'master', 'server_legend'].includes(a.id)
            );
            
            if (levelAchievements.length > 0) {
              // Verificar se já foi notificada nos últimos 7 dias
              const recentNotification = await prisma.commandLog.findFirst({
                where: {
                  userId: message.author.id,
                  guildId: message.guild.id,
                  command: `achievement_${levelAchievements[0].id}`,
                  createdAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 dias atrás
                  }
                }
              });
              
              if (!recentNotification) {
                achievementNotification = `\n\n🏆 **Conquista desbloqueada!** ${levelAchievements[0].emoji} ${levelAchievements[0].name}`;
                
                // Dar recompensas das conquistas
                await achievementsModule.giveRewards(message.author.id, message.guild.id, levelAchievements, prisma);
                
                // Registrar que foi notificada
                await prisma.commandLog.create({
                  data: {
                    userId: message.author.id,
                    guildId: message.guild.id,
                    command: `achievement_${levelAchievements[0].id}`
                  }
                });
              }
            }
            
            await prisma.$disconnect();
          } catch (error) {
            console.log('Erro verificando conquistas de level:', error.message);
          }
          
          const levelUpMsg = await message.channel.send({
            embeds: [{
              title: 'Level Up!',
              description: `${message.author.username} chegou ao Level ${xpResult.level}!${achievementNotification}`,
              color: 0x00ff00,
              thumbnail: { url: message.author.displayAvatarURL() },
              footer: { text: 'Continue enviando mensagens para ganhar mais XP! • Use l~achievements para ver suas conquistas' }
            }]
          });
          
          setTimeout(() => levelUpMsg.delete().catch(() => {}), 15000);
        }
      } catch (error) {
        console.log('Erro no sistema XP:', error.message);
      }
      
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
        
        // Verificar achievements relacionados a comandos após execução
        try {
          await command.execute(message, args);
          
          // Verificar conquistas relacionadas a uso de comandos
          const achievementsModule = require('../commands/achievements');
          const { PrismaClient } = require('@prisma/client');
          const prisma = new PrismaClient();
          
          // Usar a função auxiliar para notificar sem duplicação
          await achievementsModule.checkAndNotifyAchievementsSafe(
            message.author.id,
            message.guild.id,
            ['social_butterfly', 'creative', 'explorer', 'advanced_user'],
            prisma,
            message
          );
          
          await prisma.$disconnect();
        } catch (error) {
          console.log('Erro verificando conquistas de comando:', error.message);
        }
        
        return;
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