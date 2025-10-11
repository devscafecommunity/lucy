// Comando enviar - Transferir coins entre usuários (metodologia KISS)
module.exports = {
  name: 'enviar',
  description: 'Enviar moedas para outro usuário',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    // Verificar argumentos
    if (args.length < 2) {
      return message.reply({
        embeds: [{
          title: '💸 Como Enviar Coins',
          description: '**Uso:** `l~enviar @usuário quantidade`\n\n**Exemplo:** `l~enviar @lucy 50`',
          fields: [
            { name: '💰 Valor Mínimo', value: '1 coin', inline: true },
            { name: '🚫 Taxa', value: 'Sem taxa!', inline: true },
            { name: '⚡ Instantâneo', value: 'Transferência imediata', inline: true }
          ],
          color: 0x00ff00,
          footer: { text: 'Use l~coins para ver seu saldo' }
        }]
      });
    }
    
    const recipient = message.mentions.users.first();
    const amount = parseInt(args[1]);
    
    // Validações básicas
    if (!recipient) {
      return message.reply('❌ Você precisa mencionar um usuário! Ex: `l~enviar @lucy 50`');
    }
    
    if (recipient.id === message.author.id) {
      return message.reply('❌ Você não pode enviar coins para si mesmo!');
    }
    
    if (recipient.bot) {
      return message.reply('❌ Você não pode enviar coins para bots!');
    }
    
    if (!amount || amount < 1) {
      return message.reply('❌ Quantidade inválida! Mínimo: 1 coin');
    }
    
    if (amount > 10000) {
      return message.reply('❌ Quantidade muito alta! Máximo: 10.000 coins por transação');
    }
    
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar economia do remetente
      const senderEconomy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        }
      });
      
      // Verificar se tem coins suficientes
      if (!senderEconomy || senderEconomy.coins < amount) {
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '💸 Saldo Insuficiente',
            description: `Você precisa de **${amount}** coins mas tem apenas **${senderEconomy?.coins || 0}**`,
            fields: [
              { name: '💰 Seu Saldo', value: `${senderEconomy?.coins || 0} coins`, inline: true },
              { name: '💸 Tentou Enviar', value: `${amount} coins`, inline: true },
              { name: '❌ Faltam', value: `${amount - (senderEconomy?.coins || 0)} coins`, inline: true }
            ],
            color: 0xff6b6b,
            footer: { text: 'Use l~daily para ganhar mais coins!' }
          }]
        });
      }
      
      // Transação (KISS - simples e segura)
      const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}`;
      let senderNewBalance, recipientNewBalance;
      
      await prisma.$transaction(async (tx) => {
        // Remover coins do remetente
        const senderUpdate = await tx.economy.update({
          where: {
            userId_guildId: {
              userId: message.author.id,
              guildId: message.guild.id
            }
          },
          data: {
            coins: { decrement: amount }
          }
        });
        senderNewBalance = senderUpdate.coins;
        
        // Adicionar coins ao destinatário (criar se não existe)
        const recipientUpdate = await tx.economy.upsert({
          where: {
            userId_guildId: {
              userId: recipient.id,
              guildId: message.guild.id
            }
          },
          update: {
            coins: { increment: amount }
          },
          create: {
            userId: recipient.id,
            guildId: message.guild.id,
            coins: amount + 100 // 100 coins iniciais + valor enviado
          }
        });
        recipientNewBalance = recipientUpdate.coins;
        
        // Registrar transação do remetente (gasto)
        await tx.economyTransaction.create({
          data: {
            userId: message.author.id,
            guildId: message.guild.id,
            transactionId: transactionId + '_OUT',
            type: 'transfer_sent',
            amount: -amount,
            balanceBefore: senderEconomy.coins,
            balanceAfter: senderNewBalance,
            targetUserId: recipient.id,
            metadata: JSON.stringify({ 
              command: 'enviar', 
              recipient: recipient.username,
              originalTransactionId: transactionId
            })
          }
        });
        
        // Registrar transação do destinatário (recebimento)
        await tx.economyTransaction.create({
          data: {
            userId: recipient.id,
            guildId: message.guild.id,
            transactionId: transactionId + '_IN',
            type: 'transfer_received',
            amount: amount,
            balanceBefore: recipientNewBalance - amount,
            balanceAfter: recipientNewBalance,
            sourceUserId: message.author.id,
            sourceTransactionId: transactionId + '_OUT',
            metadata: JSON.stringify({ 
              command: 'enviar', 
              sender: message.author.username,
              originalTransactionId: transactionId
            })
          }
        });
      });
      
      await prisma.$disconnect();
      
      // Verificar conquistas relacionadas a transferências
      let achievementNotification = '';
      try {
        const achievementsModule = require('./achievements');
        const userData = await achievementsModule.getUserCompleteData(message.author.id, message.guild.id, prisma);
        const unlockedAchievements = await achievementsModule.checkAchievements(userData);
        
        // Verificar conquistas sociais
        const socialAchievements = unlockedAchievements.filter(a => 
          ['generous', 'helping_hand'].includes(a.id)
        );
        
        if (socialAchievements.length > 0) {
          achievementNotification = `\n\n🏆 **Conquista desbloqueada!** ${socialAchievements[0].emoji} ${socialAchievements[0].name}`;
          await achievementsModule.giveRewards(message.author.id, message.guild.id, socialAchievements, prisma);
        }
      } catch (error) {
        console.log('Erro verificando conquistas de transferência:', error.message);
      }
      
      // Confirmação da transferência
      return message.reply({
        embeds: [{
          title: '✅ Transferência Realizada!',
          description: `**${amount}** coins enviados com sucesso!${achievementNotification}`,
          fields: [
            { name: '💸 De', value: `${message.author.username}`, inline: true },
            { name: '💰 Para', value: `${recipient.username}`, inline: true },
            { name: '💵 Quantidade', value: `${amount} coins`, inline: true },
            { name: '🆔 ID da Transação', value: transactionId, inline: false }
          ],
          color: 0x00ff00,
          footer: { text: 'Transferência instantânea • Sem taxas • Use l~achievements para ver suas conquistas' },
          timestamp: new Date()
        }]
      });
      
    } catch (error) {
      console.log('Erro ao transferir coins:', error.message);
      return message.reply('❌ Erro interno. Tente novamente em alguns segundos.');
    }
  }
};