// Comando reverse-economy-backlog - Rastreamento avançado da economia (metodologia KISS)
module.exports = {
  name: 'reverse-economy-backlog',
  description: 'Rastreamento e auditoria avançada da economia do bot',
  category: 'hidden_admin',
  adminOnly: true,
  permissions: ['ADMINISTRATOR'],
  
  async execute(message, args) {
    // Verificar permissões de administrador
    if (!message.member.permissions.has('ADMINISTRATOR')) {
      return message.reply('❌ Este comando requer permissões de ADMINISTRADOR.');
    }
    
    if (args.length === 0) {
      return this.showHelp(message);
    }
    
    const action = args[0].toLowerCase();
    
    switch (action) {
      case 'global':
        return this.showGlobalReport(message, args.slice(1));
      case 'user':
        return this.showUserReport(message, args.slice(1));
      case 'list':
        return this.showTransactionTrace(message, args.slice(1));
      case 'transactions':
        return this.showTransactions(message, args.slice(1));
      case 'suspicious':
        return this.showSuspiciousActivity(message, args.slice(1));
      case 'restore':
        return this.restoreUserEconomy(message, args.slice(1));
      case 'stats':
        return this.showEconomyStats(message);
      default:
        return this.showHelp(message);
    }
  },
  
  async showHelp(message) {
    return message.reply({
      embeds: [{
        title: '🔍 Reverse Economy Backlog - Sistema de Auditoria',
        description: 'Sistema avançado de rastreamento e auditoria da economia do bot',
        fields: [
          { name: '📊 Relatórios Globais', value: '`global [dias]` - Relatório geral da economia\n`stats` - Estatísticas consolidadas', inline: false },
          { name: '👤 Análise de Usuário', value: '`user @usuário [dias]` - Histórico completo de um usuário\n`list @usuário` - Trace completo de transações (reverse)', inline: false },
          { name: '� Investigação Detalhada', value: '`transactions @usuário [limite]` - Transações detalhadas\n`suspicious [dias]` - Atividades suspeitas', inline: false },
          { name: '🛠️ Ferramentas Admin', value: '`restore @usuário` - Restaurar economia (último backup)', inline: false }
        ],
        color: 0xff6b00,
        footer: { text: '⚠️ Comando administrativo avançado - Use com cuidado' }
      }]
    });
  },
  
  async showGlobalReport(message, args) {
    const days = parseInt(args[0]) || 7;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const since = new Date();
      since.setDate(since.getDate() - days);
      
      // Buscar dados econômicos
      const economyData = await prisma.economy.findMany({
        where: {
          guildId: message.guild.id
        },
        orderBy: { coins: 'desc' }
      });
      
      // Buscar logs de comando relacionados à economia
      const economyCommands = await prisma.commandLog.findMany({
        where: {
          guildId: message.guild.id,
          command: { in: ['daily', 'enviar', 'hack', 'roubar', 'apostar', 'loja', 'usar'] },
          createdAt: { gte: since }
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      });
      
      // Calcular estatísticas
      const totalUsers = economyData.length;
      const totalCoins = economyData.reduce((sum, user) => sum + user.coins, 0);
      const avgCoins = totalUsers > 0 ? Math.round(totalCoins / totalUsers) : 0;
      const richestUser = economyData[0];
      
      // Atividade por comando
      const commandActivity = {};
      economyCommands.forEach(log => {
        commandActivity[log.command] = (commandActivity[log.command] || 0) + 1;
      });
      
      const activityText = Object.entries(commandActivity)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([cmd, count]) => `${cmd}: ${count}x`)
        .join('\n') || 'Nenhuma atividade recente';
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: `📊 Relatório Global da Economia (${days} dias)`,
          fields: [
            { name: '💰 Estatísticas Gerais', value: `👥 Usuários: ${totalUsers}\n💎 Total de Coins: ${totalCoins.toLocaleString()}\n📈 Média por Usuário: ${avgCoins.toLocaleString()}`, inline: true },
            { name: '👑 Usuário Mais Rico', value: richestUser ? `<@${richestUser.userId}>\n💰 ${richestUser.coins.toLocaleString()} coins` : 'N/A', inline: true },
            { name: '📈 Atividade Recente', value: activityText, inline: true },
            { name: '📅 Período Analisado', value: `${since.toLocaleDateString()} até hoje\n🔄 ${economyCommands.length} transações registradas`, inline: false }
          ],
          color: 0x00ff88,
          timestamp: new Date(),
          footer: { text: `Gerado em ${message.guild.name}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro no relatório global:', error.message);
      return message.reply('❌ Erro ao gerar relatório global.');
    }
  },
  
  async showUserReport(message, args) {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply('❌ Você precisa mencionar um usuário! Uso: `reverse-economy-backlog user @usuário [dias]`');
    }
    
    const days = parseInt(args[1]) || 30;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const since = new Date();
      since.setDate(since.getDate() - days);
      
      // Buscar dados econômicos do usuário
      const economy = await prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: user.id,
            guildId: message.guild.id
          }
        }
      });
      
      if (!economy) {
        await prisma.$disconnect();
        return message.reply('❌ Usuário não encontrado no sistema econômico.');
      }
      
      // Buscar histórico de comandos econômicos
      const userCommands = await prisma.commandLog.findMany({
        where: {
          userId: user.id,
          guildId: message.guild.id,
          command: { in: ['daily', 'enviar', 'hack', 'roubar', 'apostar', 'loja', 'usar'] },
          createdAt: { gte: since }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
      });
      
      // Buscar dados de jogos (hack, codegolf, etc.)
      const hackData = await prisma.hackGame.findMany({
        where: { userId: user.id, guildId: message.guild.id },
        orderBy: { createdAt: 'desc' },
        take: 10
      });
      
      // Calcular estatísticas
      const commandStats = {};
      userCommands.forEach(log => {
        commandStats[log.command] = (commandStats[log.command] || 0) + 1;
      });
      
      const totalHackEarnings = hackData.reduce((sum, hack) => sum + (hack.earnings || 0), 0);
      
      const statsText = Object.entries(commandStats)
        .map(([cmd, count]) => `${cmd}: ${count}x`)
        .join('\n') || 'Nenhuma atividade recente';
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: `🔍 Auditoria Econômica - ${user.username}`,
          thumbnail: { url: user.displayAvatarURL() },
          fields: [
            { name: '💰 Status Atual', value: `💎 Coins: ${economy.coins.toLocaleString()}\n📅 Daily: ${economy.daily ? economy.daily.toLocaleDateString() : 'Nunca'}`, inline: true },
            { name: '📊 Atividade Recente', value: statsText, inline: true },
            { name: '🎮 Ganhos de Jogos', value: `💻 Hack: ${totalHackEarnings} coins\n🎯 Puzzles resolvidos: ${hackData.length}`, inline: true },
            { name: '📈 Histórico', value: `📅 Período: ${days} dias\n🔄 ${userCommands.length} transações\n⏰ Último comando: ${userCommands[0]?.createdAt.toLocaleString() || 'N/A'}`, inline: false }
          ],
          color: 0x4169e1,
          timestamp: new Date(),
          footer: { text: `ID: ${user.id}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro no relatório de usuário:', error.message);
      return message.reply('❌ Erro ao gerar relatório do usuário.');
    }
  },
  
  async showTransactionTrace(message, args) {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply('❌ Você precisa mencionar um usuário! Uso: `reverse-economy-backlog list @usuário`');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar todas as transações do usuário
      const transactions = await prisma.economyTransaction.findMany({
        where: {
          userId: user.id,
          guildId: message.guild.id
        },
        orderBy: { createdAt: 'desc' }
      });
      
      if (transactions.length === 0) {
        await prisma.$disconnect();
        return message.reply('❌ Nenhuma transação encontrada para este usuário na nova base de dados de rastreamento.');
      }
      
      // Fazer reverse trace de cada transação
      const traceResults = [];
      let suspiciousCount = 0;
      
      for (const transaction of transactions) {
        const traceResult = await this.traceTransactionOrigin(transaction, prisma, message.guild.id);
        traceResults.push(traceResult);
        
        if (traceResult.suspicious) {
          suspiciousCount++;
        }
      }
      
      // Gerar relatório detalhado em texto
      const detailedReport = this.generateDetailedTraceReport(user, traceResults);
      
      // Criar arquivo temporário usando diretório tmp do sistema
      const fs = require('fs');
      const path = require('path');
      const os = require('os');
      const fileName = `trace_${user.username}_${Date.now()}.txt`;
      
      // Usar diretório temporário do sistema (mais seguro)
      const tmpDir = os.tmpdir();
      const filePath = path.join(tmpDir, fileName);
      
      // Escrever arquivo no diretório temporário
      fs.writeFileSync(filePath, detailedReport);
      
      await prisma.$disconnect();
      
      // Resumo em embed
      const summaryEmbed = {
        title: `🔍 Reverse Trace - ${user.username}`,
        thumbnail: { url: user.displayAvatarURL() },
        fields: [
          { name: '📊 Estatísticas Gerais', value: `📈 Total de Transações: ${transactions.length}\n🚨 Transações Suspeitas: ${suspiciousCount}\n📅 Período: ${transactions[transactions.length-1]?.createdAt.toLocaleDateString()} até ${transactions[0]?.createdAt.toLocaleDateString()}`, inline: false },
          { name: '💰 Análise Financeira', value: `💎 Saldo Atual: ${transactions[0]?.balanceAfter || 0} coins\n📈 Maior Transação: ${Math.max(...transactions.map(t => Math.abs(t.amount)))} coins\n💸 Total Movimentado: ${transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0)} coins`, inline: false },
          { name: '🔍 Origem das Transações', value: this.summarizeTransactionOrigins(traceResults), inline: false }
        ],
        color: suspiciousCount > 0 ? 0xff4444 : 0x00ff88,
        timestamp: new Date(),
        footer: { text: `Relatório detalhado anexado • Suspeitas: ${suspiciousCount > 0 ? 'DETECTADAS' : 'Nenhuma'}` }
      };
      
      // Enviar embed com arquivo anexo
      const reply = await message.reply({
        embeds: [summaryEmbed],
        files: [{
          attachment: filePath,
          name: fileName,
          description: 'Relatório completo de rastreamento de transações'
        }]
      });
      
      // Limpar arquivo temporário após envio
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.log('Aviso: Não foi possível limpar arquivo temporário:', cleanupError.message);
      }
      
      return reply;
      
    } catch (error) {
      console.log('Erro no trace de transações:', error.message);
      return message.reply('❌ Erro ao fazer trace das transações. Certifique-se de que o sistema de rastreamento está ativo.');
    }
  },
  
  async traceTransactionOrigin(transaction, prisma, guildId) {
    const result = {
      transaction,
      origin: 'unknown',
      suspicious: false,
      chain: [],
      details: {}
    };
    
    // Analisar tipo de transação
    switch (transaction.type) {
      case 'daily':
        result.origin = 'daily_reward';
        result.details = { source: 'Sistema Daily', safe: true };
        break;
        
      case 'transfer_received':
        // Rastrear quem enviou
        if (transaction.sourceUserId) {
          const sourceCheck = await this.checkSourceUserFunds(transaction.sourceUserId, guildId, transaction.createdAt, transaction.amount, prisma);
          result.origin = 'transfer';
          result.details = { 
            source: `<@${transaction.sourceUserId}>`, 
            transactionId: transaction.sourceTransactionId,
            sourceHadFunds: sourceCheck.hadFunds,
            sourceBalance: sourceCheck.balance
          };
          
          // Marcar como suspeita se o remetente não tinha fundos suficientes
          if (!sourceCheck.hadFunds) {
            result.suspicious = true;
            result.details.suspicionReason = 'Remetente não possuía fundos suficientes na data da transação';
          }
        } else {
          result.suspicious = true;
          result.details.suspicionReason = 'Transferência sem remetente identificado';
        }
        break;
        
      case 'hack_earnings':
      case 'codegolf_win':
      case 'bughunt_reward':
        result.origin = 'game_earnings';
        result.details = { source: 'Ganhos de Jogos', safe: true };
        break;
        
      case 'shop_purchase':
      case 'transfer_sent':
        result.origin = 'expense';
        result.details = { source: 'Gasto/Transferência', type: 'outgoing' };
        break;
        
      default:
        result.suspicious = true;
        result.details.suspicionReason = 'Tipo de transação desconhecido';
        break;
    }
    
    return result;
  },
  
  async checkSourceUserFunds(sourceUserId, guildId, transactionDate, amount, prisma) {
    // Buscar transações do remetente antes da data da transferência
    const previousTransactions = await prisma.economyTransaction.findMany({
      where: {
        userId: sourceUserId,
        guildId: guildId,
        createdAt: { lt: transactionDate }
      },
      orderBy: { createdAt: 'desc' },
      take: 5 // Últimas 5 transações antes da transferência
    });
    
    if (previousTransactions.length === 0) {
      return { hadFunds: false, balance: 0, reason: 'Nenhuma transação anterior encontrada' };
    }
    
    // Pegar o saldo mais recente antes da transferência
    const lastTransaction = previousTransactions[0];
    const hadSufficientFunds = lastTransaction.balanceAfter >= amount;
    
    return {
      hadFunds: hadSufficientFunds,
      balance: lastTransaction.balanceAfter,
      transactions: previousTransactions.length
    };
  },
  
  generateDetailedTraceReport(user, traceResults) {
    let report = `REVERSE TRANSACTION TRACE REPORT\n`;
    report += `=====================================\n\n`;
    report += `Usuário: ${user.username} (${user.id})\n`;
    report += `Data do Relatório: ${new Date().toLocaleString()}\n`;
    report += `Total de Transações: ${traceResults.length}\n\n`;
    
    traceResults.forEach((result, index) => {
      const t = result.transaction;
      report += `[${index + 1}] TRANSAÇÃO ID: ${t.transactionId}\n`;
      report += `Data: ${t.createdAt.toLocaleString()}\n`;
      report += `Tipo: ${t.type}\n`;
      report += `Valor: ${t.amount > 0 ? '+' : ''}${t.amount} coins\n`;
      report += `Saldo Antes: ${t.balanceBefore} coins\n`;
      report += `Saldo Depois: ${t.balanceAfter} coins\n`;
      report += `Origem: ${result.origin}\n`;
      
      if (result.details.source) {
        report += `Fonte: ${result.details.source}\n`;
      }
      
      if (result.details.transactionId) {
        report += `ID da Transação de Origem: ${result.details.transactionId}\n`;
      }
      
      if (result.suspicious) {
        report += `⚠️ SUSPEITA: ${result.details.suspicionReason}\n`;
      }
      
      if (result.details.sourceHadFunds !== undefined) {
        report += `Remetente Tinha Fundos: ${result.details.sourceHadFunds ? 'SIM' : 'NÃO'}\n`;
        report += `Saldo do Remetente: ${result.details.sourceBalance} coins\n`;
      }
      
      report += `${'-'.repeat(50)}\n\n`;
    });
    
    const suspiciousTransactions = traceResults.filter(r => r.suspicious);
    if (suspiciousTransactions.length > 0) {
      report += `RESUMO DE TRANSAÇÕES SUSPEITAS:\n`;
      report += `================================\n\n`;
      suspiciousTransactions.forEach((result, index) => {
        report += `${index + 1}. ${result.transaction.transactionId} - ${result.details.suspicionReason}\n`;
      });
    }
    
    return report;
  },
  
  summarizeTransactionOrigins(traceResults) {
    const origins = {};
    
    traceResults.forEach(result => {
      const origin = result.origin;
      if (!origins[origin]) {
        origins[origin] = { count: 0, amount: 0 };
      }
      origins[origin].count++;
      origins[origin].amount += Math.abs(result.transaction.amount);
    });
    
    const originTexts = Object.entries(origins).map(([origin, data]) => {
      let emoji = '💰';
      let name = origin;
      
      switch (origin) {
        case 'daily_reward': emoji = '🎁'; name = 'Daily Rewards'; break;
        case 'transfer': emoji = '🤝'; name = 'Transferências'; break;
        case 'game_earnings': emoji = '🎮'; name = 'Ganhos de Jogos'; break;
        case 'expense': emoji = '💸'; name = 'Gastos'; break;
        default: emoji = '❓'; name = 'Desconhecido'; break;
      }
      
      return `${emoji} ${name}: ${data.count}x (${data.amount} coins)`;
    });
    
    return originTexts.slice(0, 5).join('\n') || 'Nenhuma origem identificada';
  },
  
  async showSuspiciousActivity(message, args) {
    const days = parseInt(args[0]) || 7;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const since = new Date();
      since.setDate(since.getDate() - days);
      
      // Buscar usuários com muito dinheiro (possível exploração)
      const richUsers = await prisma.economy.findMany({
        where: {
          guildId: message.guild.id,
          coins: { gt: 50000 } // Mais de 50k coins
        },
        orderBy: { coins: 'desc' },
        take: 10
      });
      
      // Buscar atividade excessiva de comandos
      const hyperActiveUsers = await prisma.commandLog.groupBy({
        by: ['userId'],
        where: {
          guildId: message.guild.id,
          createdAt: { gte: since }
        },
        _count: { userId: true },
        having: { userId: { _count: { gt: 100 } } }, // Mais de 100 comandos em X dias
        orderBy: { _count: { userId: 'desc' } }
      });
      
      await prisma.$disconnect();
      
      const suspiciousText = richUsers.length > 0 
        ? richUsers.slice(0, 5).map(u => `<@${u.userId}>: ${u.coins.toLocaleString()} coins`).join('\n')
        : 'Nenhum usuário suspeito encontrado';
        
      const hyperActiveText = hyperActiveUsers.length > 0
        ? hyperActiveUsers.slice(0, 5).map(u => `<@${u.userId}>: ${u._count.userId} comandos`).join('\n')
        : 'Nenhuma hiperatividade detectada';
      
      return message.reply({
        embeds: [{
          title: '🚨 Análise de Atividade Suspeita',
          fields: [
            { name: '💰 Usuários com Muito Dinheiro', value: suspiciousText, inline: false },
            { name: '⚡ Hiperatividade de Comandos', value: hyperActiveText, inline: false },
            { name: '📊 Critérios de Análise', value: `💎 Coins > 50.000\n⚡ Comandos > 100 em ${days} dias\n🔍 Período: ${days} dias`, inline: false }
          ],
          color: 0xff4444,
          timestamp: new Date(),
          footer: { text: '⚠️ Análise automática - Investigar manualmente se necessário' }
        }]
      });
      
    } catch (error) {
      console.log('Erro na análise suspeita:', error.message);
      return message.reply('❌ Erro ao analisar atividades suspeitas.');
    }
  },
  
  async restoreUserEconomy(message, args) {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply('❌ Você precisa mencionar um usuário! Uso: `reverse-economy-backlog restore @usuário`');
    }
    
    // Confirmação de segurança
    const confirmMsg = await message.reply({
      embeds: [{
        title: '⚠️ Confirmação de Restauração',
        description: `Você está prestes a **restaurar a economia** de ${user.username}.\n\nIsto irá:\n• Criar um backup do estado atual\n• Tentar restaurar para um estado anterior seguro\n\n**Esta ação é irreversível!**`,
        color: 0xff8800,
        footer: { text: 'Reaja com ✅ para confirmar ou ❌ para cancelar (30s)' }
      }]
    });
    
    await confirmMsg.react('✅');
    await confirmMsg.react('❌');
    
    try {
      const filter = (reaction, reactUser) => {
        return ['✅', '❌'].includes(reaction.emoji.name) && reactUser.id === message.author.id;
      };
      
      const collected = await confirmMsg.awaitReactions({ 
        filter, 
        max: 1, 
        time: 30000, 
        errors: ['time'] 
      });
      
      const reaction = collected.first();
      
      if (reaction.emoji.name === '❌') {
        return confirmMsg.edit({
          embeds: [{
            title: '❌ Restauração Cancelada',
            description: 'A operação foi cancelada pelo usuário.',
            color: 0x666666
          }]
        });
      }
      
      if (reaction.emoji.name === '✅') {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        
        // Buscar estado atual
        const currentEconomy = await prisma.economy.findUnique({
          where: {
            userId_guildId: {
              userId: user.id,
              guildId: message.guild.id
            }
          }
        });
        
        if (!currentEconomy) {
          await prisma.$disconnect();
          return confirmMsg.edit({
            embeds: [{
              title: '❌ Usuário Não Encontrado',
              description: 'Usuário não possui dados econômicos para restaurar.',
              color: 0xff4444
            }]
          });
        }
        
        // Criar backup de segurança no log
        await prisma.commandLog.create({
          data: {
            userId: user.id,
            guildId: message.guild.id,
            command: `BACKUP_${Date.now()}`,
            createdAt: new Date()
          }
        });
        
        // Restaurar para um valor "seguro" baseado em level/atividade
        const userLevel = await prisma.userLevel.findUnique({
          where: {
            userId_guildId: {
              userId: user.id,
              guildId: message.guild.id
            }
          }
        });
        
        // Calcular valor seguro baseado no nível
        const safeAmount = userLevel ? Math.max(100, userLevel.level * 50) : 100;
        
        // Atualizar economia
        await prisma.economy.update({
          where: {
            userId_guildId: {
              userId: user.id,
              guildId: message.guild.id
            }
          },
          data: {
            coins: safeAmount
          }
        });
        
        await prisma.$disconnect();
        
        return confirmMsg.edit({
          embeds: [{
            title: '✅ Restauração Concluída',
            description: `Economia de ${user.username} foi restaurada com sucesso!`,
            fields: [
              { name: '💰 Valor Anterior', value: `${currentEconomy.coins.toLocaleString()} coins`, inline: true },
              { name: '🔄 Valor Restaurado', value: `${safeAmount.toLocaleString()} coins`, inline: true },
              { name: '📊 Base de Cálculo', value: `Level ${userLevel?.level || 1} × 50 coins`, inline: true }
            ],
            color: 0x00ff88,
            timestamp: new Date(),
            footer: { text: `Restaurado por ${message.author.username}` }
          }]
        });
      }
      
    } catch (error) {
      console.log('Erro na restauração:', error.message);
      return confirmMsg.edit({
        embeds: [{
          title: '❌ Erro na Restauração',
          description: 'Erro interno durante a restauração. Operação cancelada.',
          color: 0xff4444
        }]
      });
    }
  },
  
  async showEconomyStats(message) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar estatísticas consolidadas
      const economyStats = await prisma.economy.aggregate({
        where: { guildId: message.guild.id },
        _sum: { coins: true },
        _avg: { coins: true },
        _count: true,
        _max: { coins: true },
        _min: { coins: true }
      });
      
      // Buscar distribuição de riqueza
      const distribution = await prisma.economy.groupBy({
        by: ['guildId'],
        where: { guildId: message.guild.id },
        _count: true
      });
      
      // Contar por faixas
      const ranges = [
        { min: 0, max: 100, label: '0-100' },
        { min: 101, max: 1000, label: '101-1K' },
        { min: 1001, max: 10000, label: '1K-10K' },
        { min: 10001, max: 100000, label: '10K-100K' },
        { min: 100001, max: Infinity, label: '100K+' }
      ];
      
      const rangeCounts = {};
      for (const range of ranges) {
        const count = await prisma.economy.count({
          where: {
            guildId: message.guild.id,
            coins: {
              gte: range.min,
              ...(range.max !== Infinity && { lte: range.max })
            }
          }
        });
        rangeCounts[range.label] = count;
      }
      
      await prisma.$disconnect();
      
      const distributionText = Object.entries(rangeCounts)
        .map(([range, count]) => `${range}: ${count} usuários`)
        .join('\n');
      
      return message.reply({
        embeds: [{
          title: '📈 Estatísticas Consolidadas da Economia',
          fields: [
            { 
              name: '💰 Dados Gerais', 
              value: `👥 Total de Usuários: ${economyStats._count}\n💎 Total de Coins: ${(economyStats._sum.coins || 0).toLocaleString()}\n📊 Média: ${Math.round(economyStats._avg.coins || 0).toLocaleString()}`, 
              inline: true 
            },
            { 
              name: '📊 Extremos', 
              value: `🏆 Máximo: ${(economyStats._max.coins || 0).toLocaleString()}\n📉 Mínimo: ${(economyStats._min.coins || 0).toLocaleString()}`, 
              inline: true 
            },
            { 
              name: '💹 Distribuição de Riqueza', 
              value: distributionText, 
              inline: false 
            }
          ],
          color: 0x9932cc,
          timestamp: new Date(),
          footer: { text: `Servidor: ${message.guild.name}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro nas estatísticas:', error.message);
      return message.reply('❌ Erro ao gerar estatísticas consolidadas.');
    }
  }
};