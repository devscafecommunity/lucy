// Comando roubar - Sistema de roubo com cooldown (metodologia KISS)
module.exports = {
  name: 'roubar',
  description: 'Tente roubar coins de outro usuário (com risco!)',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    if (args.length === 0) {
      return this.showHelp(message);
    }
    
    const target = message.mentions.users.first();
    
    if (!target) {
      return message.reply('❌ Você precisa mencionar alguém para roubar! Ex: `l~roubar @lucy`');
    }
    
    if (target.id === message.author.id) {
      return message.reply('❌ Você não pode roubar de si mesmo! 🤦‍♂️');
    }
    
    if (target.bot) {
      return message.reply('❌ Bots não podem ser roubados! Eles são protegidos pela matrix. 🤖');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Verificar cooldown (1 hora)
      const cooldownMs = 60 * 60 * 1000; // 1 hora
      const lastRobbery = await this.getLastRobbery(message.author.id, message.guild.id, prisma);
      
      if (lastRobbery && (Date.now() - lastRobbery.getTime()) < cooldownMs) {
        const timeLeft = cooldownMs - (Date.now() - lastRobbery.getTime());
        const minutesLeft = Math.ceil(timeLeft / (1000 * 60));
        
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '⏰ Cooldown Ativo',
            description: `Você precisa esperar **${minutesLeft} minutos** antes de tentar outro roubo!`,
            fields: [
              { name: '🕐 Último Roubo', value: lastRobbery.toLocaleTimeString('pt-BR'), inline: true },
              { name: '⏳ Cooldown', value: '1 hora', inline: true },
              { name: '💡 Dica', value: 'Use l~apostar para ganhar coins!', inline: true }
            ],
            color: 0xff6b6b,
            footer: { text: 'Paciência, jovem ladino...' }
          }]
        });
      }
      
      // Buscar economia dos usuários
      const [thiefEconomy, victimEconomy] = await Promise.all([
        prisma.economy.findUnique({
          where: {
            userId_guildId: {
              userId: message.author.id,
              guildId: message.guild.id
            }
          }
        }),
        prisma.economy.findUnique({
          where: {
            userId_guildId: {
              userId: target.id,
              guildId: message.guild.id
            }
          }
        })
      ]);
      
      // Verificar se vítima tem coins
      if (!victimEconomy || victimEconomy.coins < 100) {
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '💸 Alvo Pobre',
            description: `${target.username} tem menos de 100 coins! Não vale a pena roubar...`,
            color: 0x95a5a6,
            footer: { text: 'Procure alvos mais ricos!' }
          }]
        });
      }
      
      // Verificar se ladrão tem pelo menos 50 coins (fiança)
      if (!thiefEconomy || thiefEconomy.coins < 50) {
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '💰 Sem Fiança',
            description: 'Você precisa de pelo menos **50 coins** para tentar um roubo!\n\n*Caso seja pego, perderá 50 coins.*',
            color: 0xff6b6b,
            footer: { text: 'Crime não compensa sem capital inicial!' }
          }]
        });
      }
      
      // Calcular chance de sucesso
      const thievesGuild = await this.getThievesGuildLevel(message.author.id, message.guild.id, prisma);
      const baseChance = 30; // 30% chance base
      const guildBonus = thievesGuild * 5; // +5% por nível na guilda
      const successChance = Math.min(baseChance + guildBonus, 60); // Máximo 60%
      
      // Tentar roubo
      const success = Math.random() * 100 < successChance;
      const maxSteal = Math.floor(victimEconomy.coins * 0.15); // Máximo 15% dos coins da vítima
      const stolenAmount = success ? Math.floor(Math.random() * maxSteal) + 10 : 0;
      const fine = success ? 0 : 50; // Multa se for pego
      
      // Executar transação
      await prisma.$transaction(async (tx) => {
        if (success) {
          // Roubo bem-sucedido
          await tx.economy.update({
            where: {
              userId_guildId: {
                userId: message.author.id,
                guildId: message.guild.id
              }
            },
            data: {
              coins: { increment: stolenAmount }
            }
          });
          
          await tx.economy.update({
            where: {
              userId_guildId: {
                userId: target.id,
                guildId: message.guild.id
              }
            },
            data: {
              coins: { decrement: stolenAmount }
            }
          });
        } else {
          // Pego em flagrante - pagar multa
          await tx.economy.update({
            where: {
              userId_guildId: {
                userId: message.author.id,
                guildId: message.guild.id
              }
            },
            data: {
              coins: { decrement: fine }
            }
          });
        }
        
        // Registrar tentativa para cooldown
        await this.recordRobbery(message.author.id, message.guild.id, success, tx);
      });
      
      await prisma.$disconnect();
      
      if (success) {
        return message.reply({
          embeds: [{
            title: '🎭 Roubo Bem-Sucedido!',
            description: `Você conseguiu roubar **${stolenAmount}** coins de ${target.username}!`,
            fields: [
              { name: '💰 Ganho', value: `${stolenAmount} coins`, inline: true },
              { name: '🎯 Chance', value: `${successChance}%`, inline: true },
              { name: '🏴‍☠️ Nível Ladrão', value: thievesGuild, inline: true },
              { name: '🕐 Próximo Roubo', value: 'Em 1 hora', inline: false }
            ],
            color: 0x00ff00,
            footer: { text: '🎉 Parabéns, mestre ladrão!' }
          }]
        });
      } else {
        return message.reply({
          embeds: [{
            title: '🚔 Pego em Flagrante!',
            description: `Você foi pego tentando roubar ${target.username} e pagou **${fine}** coins de multa!`,
            fields: [
              { name: '💸 Multa', value: `${fine} coins`, inline: true },
              { name: '🎯 Chance Era', value: `${successChance}%`, inline: true },
              { name: '😤 Resultado', value: 'Azarado!', inline: true },
              { name: '💡 Dica', value: 'Tente novamente em 1 hora', inline: false }
            ],
            color: 0xff6b6b,
            footer: { text: '🚨 Crime não compensa... sempre!' }
          }]
        });
      }
      
    } catch (error) {
      console.log('Erro no roubo:', error.message);
      return message.reply('❌ Erro interno. Os seguranças intervieram!');
    }
  },
  
  async showHelp(message) {
    return message.reply({
      embeds: [{
        title: '🎭 Guilda dos Ladrões',
        description: '**Bem-vindo ao submundo do crime!**\n\nRoube coins de outros usuários, mas cuidado para não ser pego!',
        fields: [
          {
            name: '🕵️ Como Funciona',
            value: '• `l~roubar @usuário` - Tentar roubar\n• Chance base: 30%\n• Máximo: 15% dos coins da vítima\n• Cooldown: 1 hora',
            inline: false
          },
          {
            name: '⚖️ Regras',
            value: '• Vítima deve ter 100+ coins\n• Você precisa de 50+ coins (fiança)\n• Se for pego: perde 50 coins\n• Não pode roubar bots',
            inline: false
          },
          {
            name: '🏴‍☠️ Sistema de Níveis',
            value: '• Cada roubo bem-sucedido aumenta sua habilidade\n• Níveis mais altos = maior chance de sucesso\n• Máximo: 60% de chance',
            inline: false
          }
        ],
        color: 0x663399,
        footer: { text: '⚠️ Use com responsabilidade! Crime não compensa... sempre 😏' }
      }]
    });
  },
  
  async getLastRobbery(userId, guildId, prisma) {
    try {
      // Procurar na tabela de transações por um registro de roubo
      const lastAttempt = await prisma.commandLog.findFirst({
        where: {
          userId,
          guildId,
          command: 'roubar'
        },
        orderBy: { createdAt: 'desc' }
      });
      
      return lastAttempt ? lastAttempt.createdAt : null;
    } catch (error) {
      return null;
    }
  },
  
  async recordRobbery(userId, guildId, success, tx) {
    try {
      await tx.commandLog.create({
        data: {
          userId,
          guildId,
          command: 'roubar'
        }
      });
    } catch (error) {
      // Falha silenciosa para não quebrar o sistema principal
      console.log('Erro ao registrar roubo:', error.message);
    }
  },
  
  async getThievesGuildLevel(userId, guildId, prisma) {
    try {
      // Contar roubos bem-sucedidos (implementação simples)
      const robberies = await prisma.commandLog.count({
        where: {
          userId,
          guildId,
          command: 'roubar'
        }
      });
      
      // A cada 5 tentativas = 1 nível (até máximo 6)
      return Math.min(Math.floor(robberies / 5), 6);
    } catch (error) {
      return 0;
    }
  }
};