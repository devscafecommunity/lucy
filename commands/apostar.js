// Comando apostar - Jogos de aposta simples (metodologia KISS)
module.exports = {
  name: 'apostar',
  description: 'Aposte suas moedas em jogos de sorte',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    if (args.length === 0) {
      return this.showGames(message);
    }
    
    const game = args[0].toLowerCase();
    
    switch (game) {
      case 'cara':
      case 'coroa':
        return this.coinFlip(message, args);
      case 'dado':
        return this.diceRoll(message, args);
      case 'loteria':
        return this.lottery(message, args);
      default:
        return this.showGames(message);
    }
  },
  
  async showGames(message) {
    return message.reply({
      embeds: [{
        title: '🎰 Casa de Apostas - Lucy Casino',
        description: '**Teste sua sorte e ganhe coins!**\n\n🎯 **Jogos Disponíveis:**',
        fields: [
          {
            name: '🪙 Cara ou Coroa',
            value: '`l~apostar cara 50` ou `l~apostar coroa 50`\n💰 **Ganho:** 2x a aposta\n🎯 **Chance:** 50%',
            inline: false
          },
          {
            name: '🎲 Dado da Sorte',
            value: '`l~apostar dado 100`\nAdivinhe se sairá número par ou ímpar\n💰 **Ganho:** 1.8x a aposta\n🎯 **Chance:** 50%',
            inline: false
          },
          {
            name: '🎟️ Loteria',
            value: '`l~apostar loteria 200`\nEscolha um número de 1 a 6\n💰 **Ganho:** 5x a aposta\n🎯 **Chance:** 16.7%',
            inline: false
          }
        ],
        color: 0xff6b00,
        footer: { text: '⚠️ Aposte com responsabilidade! Mínimo: 10 coins | Máximo: 1000 coins' }
      }]
    });
  },
  
  async coinFlip(message, args) {
    const bet = parseInt(args[1]);
    const choice = args[0].toLowerCase(); // 'cara' ou 'coroa'
    
    // Validações
    if (!bet || bet < 10 || bet > 1000) {
      return message.reply('❌ Aposta inválida! Mínimo: 10 coins | Máximo: 1000 coins');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Verificar saldo
      const economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        }
      });
      
      if (!economy || economy.coins < bet) {
        await prisma.$disconnect();
        return message.reply(`❌ Saldo insuficiente! Você tem ${economy?.coins || 0} coins.`);
      }
      
      // Verificar efeito de sorte
      const hasLuckBoost = await this.checkLuckBoost(message.author.id, message.guild.id, prisma);
      
      // Jogar moeda (com boost de sorte se ativo)
      let chanceToWin = 0.5; // 50% normal
      if (hasLuckBoost) {
        chanceToWin = 0.6; // 60% com boost (+20% como prometido)
      }
      
      const result = Math.random() < 0.5 ? 'cara' : 'coroa';
      let won = result === choice;
      
      // Aplicar boost de sorte (segunda chance se perdeu)
      if (!won && hasLuckBoost && Math.random() < 0.2) {
        won = true; // 20% de chance extra de ganhar mesmo perdendo
      }
      
      const winAmount = won ? bet * 2 : 0;
      const netGain = won ? bet : -bet;
      
      // Atualizar saldo
      await prisma.economy.update({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        data: {
          coins: { increment: netGain }
        }
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: won ? '🎉 Você Ganhou!' : '😢 Você Perdeu!',
          description: `**Resultado:** ${result === 'cara' ? '🪙 Cara' : '👑 Coroa'}${hasLuckBoost ? '\n🍀 *Poção da Sorte ativa!*' : ''}`,
          fields: [
            { name: '🎯 Sua Escolha', value: choice === 'cara' ? '🪙 Cara' : '👑 Coroa', inline: true },
            { name: '💰 Aposta', value: `${bet} coins`, inline: true },
            { name: won ? '💵 Ganho' : '💸 Perda', value: `${Math.abs(netGain)} coins`, inline: true },
            { name: '💰 Novo Saldo', value: `${(economy.coins + netGain).toLocaleString()} coins`, inline: false }
          ],
          color: won ? 0x00ff00 : 0xff6b6b,
          footer: { text: won ? 'Parabéns pela vitória!' : 'Mais sorte na próxima!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro na aposta:', error.message);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  async diceRoll(message, args) {
    const bet = parseInt(args[1]);
    
    if (!bet || bet < 10 || bet > 1000) {
      return message.reply('❌ Aposta inválida! Mínimo: 10 coins | Máximo: 1000 coins');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        }
      });
      
      if (!economy || economy.coins < bet) {
        await prisma.$disconnect();
        return message.reply(`❌ Saldo insuficiente! Você tem ${economy?.coins || 0} coins.`);
      }
      
      // Rolar dado (1-6)
      const diceResult = Math.floor(Math.random() * 6) + 1;
      const isEven = diceResult % 2 === 0;
      
      // Perguntar par ou ímpar via reação
      const embed = {
        title: '🎲 Dado Rolando...',
        description: `Aposta: **${bet}** coins\n\nEscolha:\n🟢 = Par\n🔴 = Ímpar`,
        color: 0xffa500,
        footer: { text: 'Reaja em 10 segundos!' }
      };
      
      const msg = await message.reply({ embeds: [embed] });
      await msg.react('🟢');
      await msg.react('🔴');
      
      // Aguardar reação
      const filter = (reaction, user) => {
        return ['🟢', '🔴'].includes(reaction.emoji.name) && user.id === message.author.id;
      };
      
      try {
        const collected = await msg.awaitReactions({ filter, max: 1, time: 10000, errors: ['time'] });
        const reaction = collected.first();
        const userChoice = reaction.emoji.name === '🟢' ? 'par' : 'ímpar';
        const won = (userChoice === 'par' && isEven) || (userChoice === 'ímpar' && !isEven);
        const winAmount = won ? Math.floor(bet * 1.8) : 0;
        const netGain = won ? winAmount - bet : -bet;
        
        // Atualizar saldo
        await prisma.economy.update({
          where: {
            userId_guildId: {
              userId: message.author.id,
              guildId: message.guild.id
            }
          },
          data: {
            coins: { increment: netGain }
          }
        });
        
        await prisma.$disconnect();
        
        return msg.edit({
          embeds: [{
            title: won ? '🎉 Vitória no Dado!' : '😢 Que Azar!',
            description: `**Resultado:** 🎲 ${diceResult} (${isEven ? 'Par' : 'Ímpar'})`,
            fields: [
              { name: '🎯 Sua Escolha', value: userChoice === 'par' ? '🟢 Par' : '🔴 Ímpar', inline: true },
              { name: '💰 Aposta', value: `${bet} coins`, inline: true },
              { name: won ? '💵 Ganho' : '💸 Perda', value: `${Math.abs(netGain)} coins`, inline: true }
            ],
            color: won ? 0x00ff00 : 0xff6b6b
          }]
        });
        
      } catch (timeError) {
        await prisma.$disconnect();
        return msg.edit({
          embeds: [{
            title: '⏰ Tempo Esgotado',
            description: 'Você não reagiu a tempo! Aposta cancelada.',
            color: 0x95a5a6
          }]
        });
      }
      
    } catch (error) {
      console.log('Erro no dado:', error.message);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  async lottery(message, args) {
    const bet = parseInt(args[1]);
    
    if (!bet || bet < 50 || bet > 1000) {
      return message.reply('❌ Aposta inválida para loteria! Mínimo: 50 coins | Máximo: 1000 coins');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        }
      });
      
      if (!economy || economy.coins < bet) {
        await prisma.$disconnect();
        return message.reply(`❌ Saldo insuficiente! Você tem ${economy?.coins || 0} coins.`);
      }
      
      // Número aleatório (1-6)
      const winningNumber = Math.floor(Math.random() * 6) + 1;
      const userNumber = Math.floor(Math.random() * 6) + 1; // Número automático para simplicidade
      
      const won = userNumber === winningNumber;
      const winAmount = won ? bet * 5 : 0;
      const netGain = won ? winAmount - bet : -bet;
      
      // Atualizar saldo
      await prisma.economy.update({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        data: {
          coins: { increment: netGain }
        }
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: won ? '🎰 JACKPOT!' : '🎟️ Não Foi Desta Vez!',
          description: `**Número Sorteado:** ${winningNumber}\n**Seu Número:** ${userNumber}`,
          fields: [
            { name: '💰 Aposta', value: `${bet} coins`, inline: true },
            { name: won ? '🏆 Prêmio' : '💸 Perda', value: `${Math.abs(netGain)} coins`, inline: true },
            { name: '🎯 Chance', value: '16.7%', inline: true }
          ],
          color: won ? 0xffd700 : 0xff6b6b,
          footer: { text: won ? 'Incrível! Você acertou!' : 'Continue tentando!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro na loteria:', error.message);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  // Função auxiliar para verificar boost de sorte
  async checkLuckBoost(userId, guildId, prisma) {
    try {
      const effect = await prisma.$queryRaw`
        SELECT 1 FROM user_effects 
        WHERE user_id = ${userId} 
        AND guild_id = ${guildId} 
        AND effect_type = 'luck_boost'
        AND (expires_at IS NULL OR expires_at > NOW())
        LIMIT 1
      `;
      return effect.length > 0;
    } catch (error) {
      return false;
    }
  }
};