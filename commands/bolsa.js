// Comando bolsa - Simulador de Bolsa de Valores (metodologia KISS)
module.exports = {
  name: 'bolsa',
  description: 'Simulador de bolsa de valores - invista suas moedas em ações virtuais',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Verificar se há argumentos ou mostrar menu principal
      if (args.length === 0) {
        return this.showMainMenu(message, prisma);
      }
      
      const action = args[0].toLowerCase();
      
      switch (action) {
        case 'mercado':
        case 'market':
          return this.showMarket(message, prisma);
          
        case 'carteira':
        case 'portfolio':
          return this.showPortfolio(message, prisma);
          
        case 'comprar':
        case 'buy':
          return this.buyStock(message, args.slice(1), prisma);
          
        case 'vender':
        case 'sell':
          return this.sellStock(message, args.slice(1), prisma);
          
        case 'noticias':
        case 'news':
          return this.showNews(message, prisma);
          
        case 'historico':
        case 'history':
          return this.showHistory(message, args.slice(1), prisma);
          
        case 'info':
          return this.showStockInfo(message, args.slice(1), prisma);
          
        case 'analise':
        case 'analysis':
          return this.showMarketAnalysis(message, prisma);
          
        case 'eventos':
        case 'events':
          return this.showActiveEvents(message, prisma);
          
        case 'ranking':
        case 'leaderboard':
          return this.showTradingLeaderboard(message, prisma);
          
        case 'dividendos':
        case 'dividends':
          return this.claimDividends(message, prisma);
          
        default:
          return this.showMainMenu(message, prisma);
      }
      
    } catch (error) {
      console.error('Erro no comando bolsa:', error);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  async showMainMenu(message, prisma) {
    // Inicializar mercado se necessário
    await this.initializeMarket(prisma);
    
    // Buscar estatísticas rápidas
    const totalStocks = await prisma.stock.count({ where: { isActive: true } });
    const userPortfolio = await prisma.stockPortfolio.count({
      where: { userId: message.author.id, guildId: message.guild.id }
    });
    
    return message.reply({
      embeds: [{
        title: '📈 Lucy Stock Exchange',
        description: 'Bem-vindo ao simulador de bolsa de valores!\nInvista suas moedas em ações virtuais e lucre com as flutuações do mercado.',
        fields: [
          {
            name: '📊 Mercado',
            value: `\`l~bolsa mercado\` - Ver todas as ações (${totalStocks} disponíveis)`,
            inline: false
          },
          {
            name: '💼 Sua Carteira',
            value: `\`l~bolsa carteira\` - Ver seus investimentos (${userPortfolio} posições)`,
            inline: false
          },
          {
            name: '💰 Negociar',
            value: '`l~bolsa comprar TECH1 10` - Comprar 10 ações da TECH1\n`l~bolsa vender BANK2 5` - Vender 5 ações da BANK2',
            inline: false
          },
          {
            name: '📰 Informações',
            value: '`l~bolsa noticias` - Ver notícias do mercado\n`l~bolsa info TECH1` - Detalhes de uma ação\n`l~bolsa analise` - Análise completa do mercado',
            inline: false
          },
          {
            name: '🎯 Recursos Avançados',
            value: '`l~bolsa eventos` - Ver eventos especiais ativos\n`l~bolsa ranking` - Ranking de melhores traders\n`l~bolsa dividendos` - Coletar dividendos diários',
            inline: false
          }
        ],
        color: 0x00ff00,
        footer: { 
          text: 'Investir sempre envolve riscos! Trade responsavelmente.',
          icon_url: message.client.user.displayAvatarURL()
        }
      }]
    });
  },
  
  async showMarket(message, prisma) {
    // Atualizar preços antes de mostrar
    await this.updatePrices(prisma);
    
    const stocks = await prisma.stock.findMany({
      where: { isActive: true },
      orderBy: { symbol: 'asc' }
    });
    
    if (stocks.length === 0) {
      return message.reply('❌ Nenhuma ação disponível no momento.');
    }
    
    // Dividir em chunks para não exceder limite do embed
    const chunks = this.chunkArray(stocks, 10);
    
    for (let i = 0; i < chunks.length; i++) {
      const stockList = chunks[i].map(stock => {
        const change = ((stock.currentPrice - stock.basePrice) / stock.basePrice * 100);
        const trend = change > 0 ? '📈' : change < 0 ? '📉' : '➡️';
        const changeStr = change > 0 ? `+${change.toFixed(2)}%` : `${change.toFixed(2)}%`;
        
        return `${trend} **${stock.symbol}** - ${stock.name}\n` +
               `💰 ${stock.currentPrice.toFixed(2)} coins ${changeStr}\n` +
               `🏭 ${this.getSectorEmoji(stock.sector)} ${this.capitalizeSector(stock.sector)}`;
      }).join('\n\n');
      
      await message.reply({
        embeds: [{
          title: `📊 Mercado de Ações ${chunks.length > 1 ? `(${i + 1}/${chunks.length})` : ''}`,
          description: stockList,
          color: 0x1f8b4c,
          footer: { text: 'Use l~bolsa info [SYMBOL] para mais detalhes' }
        }]
      });
    }
  },
  
  async showPortfolio(message, prisma) {
    const portfolio = await prisma.stockPortfolio.findMany({
      where: {
        userId: message.author.id,
        guildId: message.guild.id
      }
    });
    
    if (portfolio.length === 0) {
      return message.reply({
        embeds: [{
          title: '💼 Sua Carteira de Investimentos',
          description: '🚫 Você ainda não possui ações.\n\nUse `l~bolsa mercado` para ver as ações disponíveis\ne `l~bolsa comprar [SYMBOL] [QTD]` para investir!',
          color: 0xff6b6b,
          footer: { text: 'Comece investindo pequenas quantias!' }
        }]
      });
    }
    
    // Buscar preços atuais das ações
    const stockIds = portfolio.map(p => p.stockId);
    const stocks = await prisma.stock.findMany({
      where: { id: { in: stockIds } }
    });
    
    let totalInvested = 0;
    let totalCurrent = 0;
    
    const portfolioText = portfolio.map(position => {
      const stock = stocks.find(s => s.id === position.stockId);
      if (!stock) return null;
      
      const currentValue = position.quantity * stock.currentPrice;
      const profit = currentValue - position.totalSpent;
      const profitPercent = (profit / position.totalSpent) * 100;
      
      totalInvested += position.totalSpent;
      totalCurrent += currentValue;
      
      const profitEmoji = profit > 0 ? '📈' : profit < 0 ? '📉' : '➡️';
      const profitStr = profit > 0 ? `+${profit.toFixed(2)}` : `${profit.toFixed(2)}`;
      
      return `${profitEmoji} **${stock.symbol}** - ${stock.name}\n` +
             `📦 Quantidade: ${position.quantity} ações\n` +
             `💰 Preço médio: ${position.avgPrice.toFixed(2)} | Atual: ${stock.currentPrice.toFixed(2)}\n` +
             `💵 Valor: ${currentValue.toFixed(2)} coins ${profitStr} (${profitPercent > 0 ? '+' : ''}${profitPercent.toFixed(2)}%)`;
    }).filter(Boolean).join('\n\n');
    
    const totalProfit = totalCurrent - totalInvested;
    const totalProfitPercent = (totalProfit / totalInvested) * 100;
    
    return message.reply({
      embeds: [{
        title: '💼 Sua Carteira de Investimentos',
        description: portfolioText,
        fields: [
          {
            name: '📊 Resumo da Carteira',
            value: `💰 Valor investido: ${totalInvested.toFixed(2)} coins\n` +
                   `📈 Valor atual: ${totalCurrent.toFixed(2)} coins\n` +
                   `${totalProfit > 0 ? '💚' : '💔'} P&L: ${totalProfit > 0 ? '+' : ''}${totalProfit.toFixed(2)} coins (${totalProfitPercent > 0 ? '+' : ''}${totalProfitPercent.toFixed(2)}%)`,
            inline: false
          }
        ],
        color: totalProfit >= 0 ? 0x00ff00 : 0xff0000,
        footer: { text: 'Use l~bolsa vender [SYMBOL] [QTD] para vender ações' }
      }]
    });
  },
  
  async buyStock(message, args, prisma) {
    if (args.length < 2) {
      return message.reply('❌ Uso: `l~bolsa comprar [SYMBOL] [QUANTIDADE]`\nExemplo: `l~bolsa comprar TECH1 10`');
    }
    
    const symbol = args[0].toUpperCase();
    const quantity = parseInt(args[1]);
    
    if (isNaN(quantity) || quantity <= 0) {
      return message.reply('❌ Quantidade deve ser um número positivo.');
    }
    
    // Validações anti-manipulação
    const validationResult = await this.validateTransaction(message.author.id, message.guild.id, 'buy', quantity, prisma);
    if (!validationResult.valid) {
      return message.reply(validationResult.message);
    }
    
    // Buscar ação
    const stock = await prisma.stock.findUnique({
      where: { symbol: symbol }
    });
    
    if (!stock || !stock.isActive) {
      return message.reply(`❌ Ação "${symbol}" não encontrada ou inativa.\nUse \`l~bolsa mercado\` para ver ações disponíveis.`);
    }
    
    // Atualizar preço da ação
    await this.updateStockPrice(stock, prisma);
    const updatedStock = await prisma.stock.findUnique({
      where: { symbol: symbol }
    });
    
    const totalCost = quantity * updatedStock.currentPrice;
    
    // Verificar economia do usuário
    let economy = await prisma.economy.findUnique({
      where: {
        userId_guildId: {
          userId: message.author.id,
          guildId: message.guild.id
        }
      }
    });
    
    if (!economy) {
      economy = await prisma.economy.create({
        data: {
          userId: message.author.id,
          guildId: message.guild.id,
          coins: 100
        }
      });
    }
    
    if (economy.coins < totalCost) {
      return message.reply({
        embeds: [{
          title: '❌ Saldo Insuficiente',
          description: `Você precisa de **${totalCost.toFixed(2)} coins** para comprar ${quantity} ações de ${symbol}.\nSeu saldo atual: **${economy.coins.toFixed(2)} coins**`,
          color: 0xff6b6b,
          footer: { text: 'Use l~daily para ganhar moedas diárias!' }
        }]
      });
    }
    
    // Realizar transação
    await prisma.$transaction(async (tx) => {
      // Debitar moedas
      await tx.economy.update({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        data: {
          coins: { decrement: totalCost }
        }
      });
      
      // Atualizar/criar posição na carteira
      const existingPosition = await tx.stockPortfolio.findUnique({
        where: {
          userId_guildId_stockId: {
            userId: message.author.id,
            guildId: message.guild.id,
            stockId: updatedStock.id
          }
        }
      });
      
      if (existingPosition) {
        const newQuantity = existingPosition.quantity + quantity;
        const newTotalSpent = existingPosition.totalSpent + totalCost;
        const newAvgPrice = newTotalSpent / newQuantity;
        
        await tx.stockPortfolio.update({
          where: {
            userId_guildId_stockId: {
              userId: message.author.id,
              guildId: message.guild.id,
              stockId: updatedStock.id
            }
          },
          data: {
            quantity: newQuantity,
            totalSpent: newTotalSpent,
            avgPrice: newAvgPrice
          }
        });
      } else {
        await tx.stockPortfolio.create({
          data: {
            userId: message.author.id,
            guildId: message.guild.id,
            stockId: updatedStock.id,
            quantity: quantity,
            avgPrice: updatedStock.currentPrice,
            totalSpent: totalCost
          }
        });
      }
      
      // Registrar transação
      await tx.stockTransaction.create({
        data: {
          userId: message.author.id,
          guildId: message.guild.id,
          stockId: updatedStock.id,
          type: 'buy',
          quantity: quantity,
          price: updatedStock.currentPrice,
          total: totalCost
        }
      });
    });
    
    return message.reply({
      embeds: [{
        title: '✅ Compra Realizada com Sucesso!',
        description: `Você comprou **${quantity} ações** de **${updatedStock.name} (${symbol})**`,
        fields: [
          {
            name: '💰 Detalhes da Transação',
            value: `Preço por ação: ${updatedStock.currentPrice.toFixed(2)} coins\n` +
                   `Total pago: ${totalCost.toFixed(2)} coins\n` +
                   `Saldo restante: ${(economy.coins - totalCost).toFixed(2)} coins`,
            inline: false
          }
        ],
        color: 0x00ff00,
        footer: { text: 'Use l~bolsa carteira para ver sua carteira atualizada' }
      }]
    });
  },
  
  async sellStock(message, args, prisma) {
    if (args.length < 2) {
      return message.reply('❌ Uso: `l~bolsa vender [SYMBOL] [QUANTIDADE]`\nExemplo: `l~bolsa vender TECH1 5`');
    }
    
    const symbol = args[0].toUpperCase();
    const quantity = parseInt(args[1]);
    
    if (isNaN(quantity) || quantity <= 0) {
      return message.reply('❌ Quantidade deve ser um número positivo.');
    }
    
    // Validações anti-manipulação
    const validationResult = await this.validateTransaction(message.author.id, message.guild.id, 'sell', quantity, prisma);
    if (!validationResult.valid) {
      return message.reply(validationResult.message);
    }
    
    // Buscar ação
    const stock = await prisma.stock.findUnique({
      where: { symbol: symbol }
    });
    
    if (!stock || !stock.isActive) {
      return message.reply(`❌ Ação "${symbol}" não encontrada ou inativa.`);
    }
    
    // Buscar posição na carteira
    const position = await prisma.stockPortfolio.findUnique({
      where: {
        userId_guildId_stockId: {
          userId: message.author.id,
          guildId: message.guild.id,
          stockId: stock.id
        }
      }
    });
    
    if (!position) {
      return message.reply(`❌ Você não possui ações de ${symbol}.`);
    }
    
    if (position.quantity < quantity) {
      return message.reply(`❌ Você possui apenas ${position.quantity} ações de ${symbol}.`);
    }
    
    // Atualizar preço da ação
    await this.updateStockPrice(stock, prisma);
    const updatedStock = await prisma.stock.findUnique({
      where: { symbol: symbol }
    });
    
    const totalReceived = quantity * updatedStock.currentPrice;
    const profit = totalReceived - (position.avgPrice * quantity);
    
    // Realizar transação
    await prisma.$transaction(async (tx) => {
      // Creditar moedas
      await tx.economy.upsert({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        update: {
          coins: { increment: totalReceived }
        },
        create: {
          userId: message.author.id,
          guildId: message.guild.id,
          coins: 100 + totalReceived
        }
      });
      
      // Atualizar posição na carteira
      if (position.quantity === quantity) {
        // Vender todas as ações - deletar posição
        await tx.stockPortfolio.delete({
          where: {
            userId_guildId_stockId: {
              userId: message.author.id,
              guildId: message.guild.id,
              stockId: updatedStock.id
            }
          }
        });
      } else {
        // Venda parcial - atualizar posição
        const newQuantity = position.quantity - quantity;
        const soldSpent = (position.totalSpent / position.quantity) * quantity;
        const newTotalSpent = position.totalSpent - soldSpent;
        
        await tx.stockPortfolio.update({
          where: {
            userId_guildId_stockId: {
              userId: message.author.id,
              guildId: message.guild.id,
              stockId: updatedStock.id
            }
          },
          data: {
            quantity: newQuantity,
            totalSpent: newTotalSpent,
            avgPrice: newTotalSpent / newQuantity
          }
        });
      }
      
      // Registrar transação
      await tx.stockTransaction.create({
        data: {
          userId: message.author.id,
          guildId: message.guild.id,
          stockId: updatedStock.id,
          type: 'sell',
          quantity: quantity,
          price: updatedStock.currentPrice,
          total: totalReceived
        }
      });
    });
    
    return message.reply({
      embeds: [{
        title: '✅ Venda Realizada com Sucesso!',
        description: `Você vendeu **${quantity} ações** de **${updatedStock.name} (${symbol})**`,
        fields: [
          {
            name: '💰 Detalhes da Transação',
            value: `Preço por ação: ${updatedStock.currentPrice.toFixed(2)} coins\n` +
                   `Total recebido: ${totalReceived.toFixed(2)} coins\n` +
                   `${profit >= 0 ? '💚' : '💔'} P&L: ${profit >= 0 ? '+' : ''}${profit.toFixed(2)} coins`,
            inline: false
          }
        ],
        color: profit >= 0 ? 0x00ff00 : 0xff6b6b,
        footer: { text: 'Use l~bolsa carteira para ver sua carteira atualizada' }
      }]
    });
  },
  
  async showNews(message, prisma) {
    const news = await prisma.stockNews.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 5
    });
    
    if (news.length === 0) {
      return message.reply({
        embeds: [{
          title: '📰 Notícias do Mercado',
          description: '📰 Mercado calmo hoje. Nenhuma notícia relevante.',
          color: 0x95a5a6,
          footer: { text: 'As notícias são atualizadas automaticamente' }
        }]
      });
    }
    
    const newsText = news.map(article => {
      const impact = article.priceImpact > 0 ? '📈 Positivo' : 
                    article.priceImpact < 0 ? '📉 Negativo' : '➡️ Neutro';
      return `**${article.title}**\n${article.content}\n🎯 Impacto: ${impact}`;
    }).join('\n\n');
    
    return message.reply({
      embeds: [{
        title: '📰 Últimas Notícias do Mercado',
        description: newsText,
        color: 0x3498db,
        footer: { text: 'Notícias podem afetar os preços das ações' }
      }]
    });
  },
  
  async showStockInfo(message, args, prisma) {
    if (args.length === 0) {
      return message.reply('❌ Uso: `l~bolsa info [SYMBOL]`\nExemplo: `l~bolsa info TECH1`');
    }
    
    const symbol = args[0].toUpperCase();
    
    const stock = await prisma.stock.findUnique({
      where: { symbol: symbol }
    });
    
    if (!stock) {
      return message.reply(`❌ Ação "${symbol}" não encontrada.`);
    }
    
    // Buscar histórico recente
    const history = await prisma.stockHistory.findMany({
      where: { stockId: stock.id },
      orderBy: { createdAt: 'desc' },
      take: 5
    });
    
    const change = ((stock.currentPrice - stock.basePrice) / stock.basePrice * 100);
    const trend = change > 0 ? '📈' : change < 0 ? '📉' : '➡️';
    
    let historyText = 'Sem histórico disponível';
    if (history.length > 0) {
      historyText = history.map(h => 
        `${h.price.toFixed(2)} coins (${h.change > 0 ? '+' : ''}${h.change.toFixed(2)}%)`
      ).join('\n');
    }
    
    return message.reply({
      embeds: [{
        title: `${this.getSectorEmoji(stock.sector)} ${stock.name} (${stock.symbol})`,
        description: `**Setor:** ${this.capitalizeSector(stock.sector)}\n**Volatilidade:** ${(stock.volatility * 100).toFixed(1)}%`,
        fields: [
          {
            name: '💰 Preços',
            value: `Atual: **${stock.currentPrice.toFixed(2)} coins**\n` +
                   `Base: ${stock.basePrice.toFixed(2)} coins\n` +
                   `${trend} Variação: ${change > 0 ? '+' : ''}${change.toFixed(2)}%`,
            inline: true
          },
          {
            name: '📊 Histórico Recente',
            value: historyText,
            inline: true
          }
        ],
        color: change >= 0 ? 0x00ff00 : 0xff0000,
        footer: { text: 'Use l~bolsa comprar/vender para negociar' }
      }]
    });
  },
  
  // Funções auxiliares
  async initializeMarket(prisma) {
    const stockCount = await prisma.stock.count();
    
    if (stockCount === 0) {
      // Criar ações iniciais
      const initialStocks = [
        { symbol: 'TECH1', name: 'TechCorp Inc.', sector: 'technology', basePrice: 25.0, volatility: 0.15 },
        { symbol: 'BANK2', name: 'MegaBank Ltd.', sector: 'banking', basePrice: 45.0, volatility: 0.08 },
        { symbol: 'ENRG3', name: 'GreenEnergy Co.', sector: 'energy', basePrice: 30.0, volatility: 0.12 },
        { symbol: 'FOOD4', name: 'FoodChain Corp.', sector: 'consumer', basePrice: 20.0, volatility: 0.10 },
        { symbol: 'HLTH5', name: 'HealthPlus Inc.', sector: 'healthcare', basePrice: 60.0, volatility: 0.14 },
        { symbol: 'AUTO6', name: 'AutoDrive Ltd.', sector: 'automotive', basePrice: 35.0, volatility: 0.16 },
        { symbol: 'MINE7', name: 'MinerCorp Inc.', sector: 'mining', basePrice: 40.0, volatility: 0.18 },
        { symbol: 'RETA8', name: 'RetailMax Co.', sector: 'retail', basePrice: 15.0, volatility: 0.09 }
      ];
      
      for (const stockData of initialStocks) {
        await prisma.stock.create({
          data: {
            ...stockData,
            currentPrice: stockData.basePrice
          }
        });
      }
      
      console.log('✅ Mercado de ações inicializado com 8 empresas');
    }
    
    // Gerar notícias iniciais se não existirem
    await this.generateRandomNews(prisma);
  },
  
  async generateRandomNews(prisma) {
    // Verificar se existem notícias recentes (últimas 6 horas)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const recentNews = await prisma.stockNews.count({
      where: {
        createdAt: { gte: sixHoursAgo },
        isActive: true
      }
    });
    
    // Se já tem notícias recentes, não gerar mais
    if (recentNews >= 3) return;
    
    const stocks = await prisma.stock.findMany({
      where: { isActive: true }
    });
    
    if (stocks.length === 0) return;
    
    // Templates de notícias por setor (expandido com mais eventos)
    const newsTemplates = {
      technology: [
        {
          title: "🚀 Inovação em IA Revoluciona Mercado Tech",
          content: "TechCorp anuncia breakthrough em inteligência artificial que pode transformar a indústria.",
          impact: 0.18
        },
        {
          title: "💻 Nova Geração de Chips Revolucionários",
          content: "Processadores quânticos prometem velocidade 1000x superior aos atuais.",
          impact: 0.22
        },
        {
          title: "🌐 Metaverso Atinge Marco de 1 Bilhão de Usuários",
          content: "Realidade virtual se torna mainstream com adoção massiva global.",
          impact: 0.16
        },
        {
          title: "🔒 Falha de Segurança Preocupa Investidores",
          content: "Vazamento de dados afeta confiança em empresas de tecnologia.",
          impact: -0.14
        },
        {
          title: "⚖️ Nova Regulamentação Tech Aprovada",
          content: "Governo implementa novas regras para empresas de tecnologia.",
          impact: -0.10
        },
        {
          title: "🦠 Cyberattack Massivo Paralisa Setor",
          content: "Hackers atacam infraestrutura crítica causando perdas bilionárias.",
          impact: -0.20
        },
        {
          title: "📱 Guerra de Patentes Esquenta",
          content: "Batalha legal entre gigantes da tech gera incerteza no mercado.",
          impact: -0.08
        }
      ],
      banking: [
        {
          title: "💰 Taxa de Juros Surpreende Mercado",
          content: "Banco Central anuncia mudança inesperada na política monetária.",
          impact: 0.12
        },
        {
          title: "📈 Setor Bancário Reporta Lucros Recordes",
          content: "Bancos superam expectativas com resultados trimestrais excepcionais.",
          impact: 0.15
        },
        {
          title: "🏦 Fusão Bancária Bilionária Anunciada",
          content: "Mega fusão cria gigante financeiro global com ativos trilionários.",
          impact: 0.20
        },
        {
          title: "💳 Revolução dos Pagamentos Digitais",
          content: "Bancos tradicionais se adaptam rapidamente às fintechs emergentes.",
          impact: 0.10
        },
        {
          title: "📉 Crise de Crédito Afeta Bancos",
          content: "Aumento na inadimplência preocupa instituições financeiras.",
          impact: -0.18
        },
        {
          title: "🚨 Escândalo de Lavagem de Dinheiro",
          content: "Investigação revela esquema bilionário envolvendo grandes bancos.",
          impact: -0.22
        },
        {
          title: "⚠️ Stress Test Revela Vulnerabilidades",
          content: "Testes de resistência mostram fragilidade em cenários de crise.",
          impact: -0.12
        }
      ],
      energy: [
        {
          title: "🔋 Descoberta de Nova Fonte Energética",
          content: "Tecnologia de fusão nuclear finalmente vira realidade comercial.",
          impact: 0.25
        },
        {
          title: "☀️ Energia Solar Atinge Paridade de Preços",
          content: "Custo de energia solar se torna menor que combustíveis fósseis.",
          impact: 0.18
        },
        {
          title: "🌪️ Tempestades Solares Ameaçam Redes",
          content: "Atividade solar intensa pode afetar infraestrutura energética global.",
          impact: -0.15
        },
        {
          title: "🛢️ Preço do Petróleo Despenca",
          content: "Guerra de preços entre países produtores derruba cotações.",
          impact: -0.20
        },
        {
          title: "💚 Investimento Massivo em Energia Verde",
          content: "Governos anunciam trilhões em investimentos sustentáveis.",
          impact: 0.22
        },
        {
          title: "⚡ Crise Energética Global",
          content: "Escassez de combustíveis gera apagões e racionamento mundial.",
          impact: -0.25
        },
        {
          title: "🏭 Acidente Nuclear Gera Pânico",
          content: "Incidente em usina nuclear causa evacuação e medo global.",
          impact: -0.30
        }
      ],
      healthcare: [
        {
          title: "🧬 Breakthrough Médico Revoluciona Tratamentos",
          content: "Terapia genética cura câncer em 95% dos casos testados.",
          impact: 0.28
        },
        {
          title: "💊 Nova Vacina Universal Aprovada",
          content: "Imunizante revolucionário protege contra múltiplas doenças.",
          impact: 0.20
        },
        {
          title: "🤖 IA Médica Supera Diagnósticos Humanos",
          content: "Inteligência artificial diagnostica doenças com 99% de precisão.",
          impact: 0.16
        },
        {
          title: "🧪 Cura para Diabetes Tipo 1 Descoberta",
          content: "Tratamento regenerativo restaura produção natural de insulina.",
          impact: 0.25
        },
        {
          title: "⚠️ Escândalo Farmacêutico Abala Setor",
          content: "Investigação revela manipulação de dados em estudos clínicos.",
          impact: -0.18
        },
        {
          title: "🦠 Nova Pandemia Ameaça Mundo",
          content: "Vírus mutante altamente contagioso gera alerta global.",
          impact: -0.22
        },
        {
          title: "💸 Preços de Medicamentos Explodem",
          content: "Inflação médica atinge recordes históricos globalmente.",
          impact: -0.15
        }
      ],
      automotive: [
        {
          title: "🚗 Revolução dos Carros Autônomos",
          content: "Veículos 100% autônomos aprovados para uso comercial.",
          impact: 0.20
        },
        {
          title: "⚡ Bateria Revolucionária Duplica Autonomia",
          content: "Nova tecnologia permite carros elétricos rodarem 2000km.",
          impact: 0.25
        },
        {
          title: "🏭 Gigafábrica de Veículos Elétricos",
          content: "Maior fábrica de carros elétricos do mundo inicia operação.",
          impact: 0.18
        },
        {
          title: "🌍 Banimento Global de Combustão",
          content: "Países europeus proíbem venda de carros a combustão até 2030.",
          impact: 0.15
        },
        {
          title: "⚠️ Recall Massivo Afeta Montadoras",
          content: "Defeito crítico em 10 milhões de veículos força recall global.",
          impact: -0.20
        },
        {
          title: "🔥 Incêndios em Carros Elétricos",
          content: "Série de incêndios espontâneos em baterias gera pânico.",
          impact: -0.18
        },
        {
          title: "🚫 Guerra Comercial Afeta Setor",
          content: "Tarifas comerciais encarecem produção automotiva mundial.",
          impact: -0.12
        }
      ],
      consumer: [
        {
          title: "🛒 Black Friday Bate Recordes Históricos",
          content: "Vendas online explodem com consumo digital massivo.",
          impact: 0.15
        },
        {
          title: "🥘 Revolução da Comida Sintética",
          content: "Carne cultivada em laboratório atinge mercados globais.",
          impact: 0.18
        },
        {
          title: "📱 Nova Geração de Dispositivos",
          content: "Eletrônicos dobráveis revolucionam mercado consumidor.",
          impact: 0.12
        },
        {
          title: "💸 Inflação Dispara Preços",
          content: "Alta inflação reduz poder de compra global drasticamente.",
          impact: -0.20
        },
        {
          title: "🏪 Gigante do Varejo Falência",
          content: "Rede centenária declara falência afetando milhões de empregos.",
          impact: -0.25
        },
        {
          title: "🦠 Contaminação Alimentar Massiva",
          content: "Recall de alimentos atinge milhões de produtos globalmente.",
          impact: -0.18
        }
      ],
      mining: [
        {
          title: "💎 Descoberta de Megamina de Ouro",
          content: "Maior reserva aurífera da história encontrada na África.",
          impact: 0.22
        },
        {
          title: "🔋 Boom dos Metais Raros",
          content: "Demanda por lítio e cobalto explode com carros elétricos.",
          impact: 0.20
        },
        {
          title: "🌍 Mineração Espacial Torna-se Realidade",
          content: "Primeira missão comercial extrai metais preciosos de asteroides.",
          impact: 0.30
        },
        {
          title: "⛏️ Greve Massiva Paralisa Setor",
          content: "Trabalhadores globais param minas por melhores condições.",
          impact: -0.18
        },
        {
          title: "🌿 Regulamentação Ambiental Rígida",
          content: "Novas leis ambientais encarecem drasticamente mineração.",
          impact: -0.22
        },
        {
          title: "💥 Acidente em Mina Mata Centenas",
          content: "Tragédia em megamina gera comoção e protestos mundiais.",
          impact: -0.25
        }
      ],
      retail: [
        {
          title: "🏪 E-commerce Supera Lojas Físicas",
          content: "Vendas online representam 80% do varejo pela primeira vez.",
          impact: 0.16
        },
        {
          title: "🤖 Automação Total em Supermercados",
          content: "Lojas 100% automatizadas sem funcionários humanos abrem.",
          impact: 0.18
        },
        {
          title: "🚚 Entrega por Drones Vira Padrão",
          content: "Delivery aéreo automatizado revoluciona logística urbana.",
          impact: 0.14
        },
        {
          title: "💳 Fim do Dinheiro Físico",
          content: "Países nórdicos abolem completamente moedas e notas.",
          impact: 0.12
        },
        {
          title: "📉 Consumo Despenca Globalmente",
          content: "Crise econômica reduz gastos do consumidor em 40%.",
          impact: -0.24
        },
        {
          title: "🏬 Shoppings Centers Falimentares",
          content: "Onda de fechamentos atinge centros comerciais mundialmente.",
          impact: -0.20
        },
        {
          title: "⚠️ Escândalo de Trabalho Escravo",
          content: "Investigação revela condições análogas à escravidão no varejo.",
          impact: -0.16
        }
      ]
    };
    
    // Gerar 1-3 notícias aleatórias (aumentado para mais eventos)
    const newsCount = Math.floor(Math.random() * 3) + 1;
    
    for (let i = 0; i < newsCount; i++) {
      // 20% de chance de evento global que afeta múltiplos setores
      if (Math.random() < 0.2) {
        await this.generateGlobalEvent(stocks, prisma);
        continue;
      }
      
      // Escolher setor aleatório que tenha ações
      const availableSectors = [...new Set(stocks.map(s => s.sector))];
      const randomSector = availableSectors[Math.floor(Math.random() * availableSectors.length)];
      
      // Escolher template de notícia
      const sectorTemplates = newsTemplates[randomSector] || [];
      if (sectorTemplates.length === 0) continue;
      
      const randomTemplate = sectorTemplates[Math.floor(Math.random() * sectorTemplates.length)];
      
      // Encontrar ações do setor afetado
      const affectedStocks = stocks.filter(s => s.sector === randomSector);
      const affectedStockIds = affectedStocks.map(s => s.id);
      
      // Criar notícia
      await prisma.stockNews.create({
        data: {
          title: randomTemplate.title,
          content: randomTemplate.content,
          affectedStocks: JSON.stringify(affectedStockIds),
          priceImpact: randomTemplate.impact * (0.8 + Math.random() * 0.4) // Variação de ±20%
        }
      });
      
      // Aplicar impacto nas ações afetadas
      for (const stock of affectedStocks) {
        const impact = randomTemplate.impact * (0.8 + Math.random() * 0.4);
        const priceChange = stock.currentPrice * impact;
        const newPrice = Math.max(
          stock.basePrice * 0.1, 
          Math.min(stock.basePrice * 5.0, stock.currentPrice + priceChange)
        );
        
        await prisma.stock.update({
          where: { id: stock.id },
          data: {
            currentPrice: newPrice,
            lastUpdate: new Date()
          }
        });
        
        // Registrar no histórico
        await prisma.stockHistory.create({
          data: {
            stockId: stock.id,
            price: newPrice,
            change: ((newPrice - stock.currentPrice) / stock.currentPrice) * 100
          }
        });
      }
    }
  },
  
  // Novo sistema: Eventos Econômicos Globais
  async generateGlobalEvent(stocks, prisma) {
    const globalEvents = [
      {
        title: "🌍 Crise Econômica Global",
        content: "Recessão mundial afeta todos os setores da economia drasticamente.",
        impact: -0.15,
        sectors: ['all']
      },
      {
        title: "💰 Boom Econômico Mundial",
        content: "Crescimento global extraordinário impulsiona todos os mercados.",
        impact: 0.18,
        sectors: ['all']
      },
      {
        title: "⚡ Crise Energética Global",
        content: "Escassez energética mundial afeta produção industrial e transportes.",
        impact: -0.20,
        sectors: ['energy', 'automotive', 'mining', 'consumer']
      },
      {
        title: "🦠 Pandemia Global Declarada",
        content: "Nova pandemia força lockdowns e paralisa economia mundial.",
        impact: -0.25,
        sectors: ['consumer', 'automotive', 'energy', 'retail']
      },
      {
        title: "🚀 Revolução Tecnológica",
        content: "Breakthrough científico revoluciona múltiplas indústrias simultaneamente.",
        impact: 0.22,
        sectors: ['technology', 'healthcare', 'automotive', 'energy']
      },
      {
        title: "💸 Colapso do Sistema Financeiro",
        content: "Crise bancária se espalha globalmente afetando todos os setores.",
        impact: -0.30,
        sectors: ['banking', 'consumer', 'retail', 'automotive']
      },
      {
        title: "🌿 Acordo Climático Histórico",
        content: "Países se unem em mega investimento verde transformando economia.",
        impact: 0.15,
        sectors: ['energy', 'automotive', 'technology']
      },
      {
        title: "⚔️ Conflito Geopolítico Escalada",
        content: "Tensões internacionais afetam comércio global e matérias-primas.",
        impact: -0.18,
        sectors: ['energy', 'mining', 'consumer', 'banking']
      },
      {
        title: "🍃 Escassez Alimentar Mundial",
        content: "Mudanças climáticas causam crise alimentar global sem precedentes.",
        impact: -0.22,
        sectors: ['consumer', 'energy', 'mining']
      },
      {
        title: "💎 Descoberta de Super-Recurso",
        content: "Material revolucionário promete transformar todas as indústrias.",
        impact: 0.25,
        sectors: ['technology', 'energy', 'automotive', 'healthcare']
      }
    ];
    
    const randomEvent = globalEvents[Math.floor(Math.random() * globalEvents.length)];
    
    // Determinar ações afetadas
    let affectedStocks;
    if (randomEvent.sectors.includes('all')) {
      affectedStocks = stocks;
    } else {
      affectedStocks = stocks.filter(s => randomEvent.sectors.includes(s.sector));
    }
    
    const affectedStockIds = affectedStocks.map(s => s.id);
    
    // Criar notícia global
    await prisma.stockNews.create({
      data: {
        title: randomEvent.title,
        content: randomEvent.content,
        affectedStocks: JSON.stringify(affectedStockIds),
        priceImpact: randomEvent.impact * (0.7 + Math.random() * 0.6) // Variação de ±30%
      }
    });
    
    // Aplicar impacto nas ações afetadas
    for (const stock of affectedStocks) {
      // Eventos globais têm impacto mais intenso
      const impact = randomEvent.impact * (0.7 + Math.random() * 0.6);
      const priceChange = stock.currentPrice * impact;
      const newPrice = Math.max(
        stock.basePrice * 0.05, // Permite quedas mais drásticas em crises
        Math.min(stock.basePrice * 8.0, stock.currentPrice + priceChange) // Permite altas maiores em booms
      );
      
      await prisma.stock.update({
        where: { id: stock.id },
        data: {
          currentPrice: newPrice,
          lastUpdate: new Date()
        }
      });
      
      // Registrar no histórico
      await prisma.stockHistory.create({
        data: {
          stockId: stock.id,
          price: newPrice,
          change: ((newPrice - stock.currentPrice) / stock.currentPrice) * 100
        }
      });
    }
  },
  
  async updatePrices(prisma) {
    const stocks = await prisma.stock.findMany({
      where: { isActive: true }
    });
    
    for (const stock of stocks) {
      await this.updateStockPrice(stock, prisma);
    }
  },
  
  async updateStockPrice(stock, prisma) {
    // Só atualizar se passou pelo menos 1 minuto desde a última atualização
    const oneMinuteAgo = new Date(Date.now() - 60000);
    if (stock.lastUpdate > oneMinuteAgo) {
      return stock;
    }
    
    // Gerar mudança de preço baseada na volatilidade
    const randomFactor = (Math.random() - 0.5) * 2; // -1 a 1
    const priceChange = stock.currentPrice * stock.volatility * randomFactor;
    let newPrice = stock.currentPrice + priceChange;
    
    // Evitar preços muito baixos ou muito altos
    const minPrice = stock.basePrice * 0.1; // Mínimo 10% do preço base
    const maxPrice = stock.basePrice * 5.0; // Máximo 500% do preço base
    
    newPrice = Math.max(minPrice, Math.min(maxPrice, newPrice));
    
    const changePercent = ((newPrice - stock.currentPrice) / stock.currentPrice) * 100;
    
    // Atualizar no banco
    const updatedStock = await prisma.stock.update({
      where: { id: stock.id },
      data: {
        currentPrice: newPrice,
        lastUpdate: new Date()
      }
    });
    
    // Salvar no histórico
    await prisma.stockHistory.create({
      data: {
        stockId: stock.id,
        price: newPrice,
        change: changePercent
      }
    });
    
    return updatedStock;
  },
  
  chunkArray(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  },
  
  getSectorEmoji(sector) {
    const emojis = {
      technology: '💻',
      banking: '🏦',
      energy: '⚡',
      consumer: '🛒',
      healthcare: '🏥',
      automotive: '🚗',
      mining: '⛏️',
      retail: '🏪'
    };
    return emojis[sector] || '🏢';
  },
  
  capitalizeSector(sector) {
    const names = {
      technology: 'Tecnologia',
      banking: 'Bancário',
      energy: 'Energia',
      consumer: 'Consumo',
      healthcare: 'Saúde',
      automotive: 'Automotivo',
      mining: 'Mineração',
      retail: 'Varejo'
    };
    return names[sector] || sector;
  },
  
  // Função de validação anti-manipulação
  async validateTransaction(userId, guildId, type, quantity, prisma) {
    // Limite de quantidade por transação
    if (quantity > 1000) {
      return {
        valid: false,
        message: '❌ Limite máximo de 1000 ações por transação.'
      };
    }
    
    // Verificar cooldown entre transações (30 segundos)
    const lastTransaction = await prisma.stockTransaction.findFirst({
      where: { userId, guildId },
      orderBy: { createdAt: 'desc' }
    });
    
    if (lastTransaction) {
      const cooldownTime = new Date(Date.now() - 30000); // 30 segundos
      if (lastTransaction.createdAt > cooldownTime) {
        const timeLeft = Math.ceil((lastTransaction.createdAt.getTime() + 30000 - Date.now()) / 1000);
        return {
          valid: false,
          message: `⏰ Aguarde ${timeLeft} segundos antes da próxima transação.`
        };
      }
    }
    
    // Verificar limite diário de transações (50 por dia)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayTransactions = await prisma.stockTransaction.count({
      where: {
        userId,
        guildId,
        createdAt: { gte: today }
      }
    });
    
    if (todayTransactions >= 50) {
      return {
        valid: false,
        message: '❌ Limite diário de 50 transações atingido. Tente novamente amanhã.'
      };
    }
    
    // Verificar limite de volume diário (máximo 10000 coins)
    const todayVolume = await prisma.stockTransaction.aggregate({
      where: {
        userId,
        guildId,
        createdAt: { gte: today }
      },
      _sum: { total: true }
    });
    
    const dailyVolume = todayVolume._sum.total || 0;
    
    if (dailyVolume > 10000) {
      return {
        valid: false,
        message: '❌ Limite diário de volume de transações (10.000 coins) atingido.'
      };
    }
    
    return { valid: true };
  },
  
  // Nova funcionalidade: Análise de Mercado
  async showMarketAnalysis(message, prisma) {
    const stocks = await prisma.stock.findMany({
      where: { isActive: true }
    });
    
    // Calcular estatísticas do mercado
    const marketStats = {
      totalVolume: 0,
      avgVolatility: 0,
      bullishStocks: 0,
      bearishStocks: 0,
      topGainer: null,
      topLoser: null,
      maxGain: -Infinity,
      maxLoss: Infinity
    };
    
    for (const stock of stocks) {
      const change = ((stock.currentPrice - stock.basePrice) / stock.basePrice);
      marketStats.avgVolatility += stock.volatility;
      
      if (change > 0) marketStats.bullishStocks++;
      else if (change < 0) marketStats.bearishStocks++;
      
      if (change > marketStats.maxGain) {
        marketStats.maxGain = change;
        marketStats.topGainer = stock;
      }
      
      if (change < marketStats.maxLoss) {
        marketStats.maxLoss = change;
        marketStats.topLoser = stock;
      }
    }
    
    marketStats.avgVolatility = (marketStats.avgVolatility / stocks.length) * 100;
    
    // Determinar sentimento do mercado
    const bullishPercent = (marketStats.bullishStocks / stocks.length) * 100;
    let marketSentiment = '🔄 Neutro';
    let sentimentColor = 0x95a5a6;
    
    if (bullishPercent >= 70) {
      marketSentiment = '🐂 Muito Otimista';
      sentimentColor = 0x00ff00;
    } else if (bullishPercent >= 55) {
      marketSentiment = '📈 Otimista';
      sentimentColor = 0x32cd32;
    } else if (bullishPercent <= 30) {
      marketSentiment = '🐻 Muito Pessimista';
      sentimentColor = 0xff0000;
    } else if (bullishPercent <= 45) {
      marketSentiment = '📉 Pessimista';
      sentimentColor = 0xff6b6b;
    }
    
    return message.reply({
      embeds: [{
        title: '📊 Análise de Mercado - Lucy Exchange',
        description: `**Sentimento do Mercado:** ${marketSentiment}\n**Volatilidade Média:** ${marketStats.avgVolatility.toFixed(1)}%`,
        fields: [
          {
            name: '📈 Estatísticas Gerais',
            value: `🐂 Ações em alta: ${marketStats.bullishStocks}\n🐻 Ações em baixa: ${marketStats.bearishStocks}\n🔄 Ações estáveis: ${stocks.length - marketStats.bullishStocks - marketStats.bearishStocks}`,
            inline: true
          },
          {
            name: '🏆 Destaques do Dia',
            value: marketStats.topGainer ? 
              `📈 Maior alta: ${marketStats.topGainer.symbol} (+${(marketStats.maxGain * 100).toFixed(2)}%)\n📉 Maior baixa: ${marketStats.topLoser ? marketStats.topLoser.symbol : 'N/A'} (${(marketStats.maxLoss * 100).toFixed(2)}%)` :
              'Sem movimentações significativas',
            inline: true
          },
          {
            name: '💡 Recomendação do Analista',
            value: this.getMarketRecommendation(bullishPercent, marketStats.avgVolatility),
            inline: false
          }
        ],
        color: sentimentColor,
        footer: { text: 'Análise baseada nos últimos dados de mercado' }
      }]
    });
  },
  
  // Nova funcionalidade: Eventos Ativos
  async showActiveEvents(message, prisma) {
    // Verificar eventos especiais ativos
    const activeEvents = await this.checkActiveEvents(prisma);
    
    if (activeEvents.length === 0) {
      return message.reply({
        embeds: [{
          title: '📅 Eventos de Mercado',
          description: '🔄 Nenhum evento especial ativo no momento.\n\nEventos podem incluir:\n• 💰 Distribuição de dividendos\n• 🎯 Campanhas de trading\n• 📈 Bonus de volatilidade\n• 🎉 Eventos sazonais',
          color: 0x95a5a6,
          footer: { text: 'Fique atento! Novos eventos podem surgir a qualquer momento.' }
        }]
      });
    }
    
    const eventText = activeEvents.map(event => {
      const timeLeft = Math.ceil((new Date(event.endTime) - new Date()) / (1000 * 60 * 60));
      return `${event.emoji} **${event.title}**\n${event.description}\n⏰ Termina em: ${timeLeft}h\n💰 Benefício: ${event.benefit}`;
    }).join('\n\n');
    
    return message.reply({
      embeds: [{
        title: '🎊 Eventos Ativos',
        description: eventText,
        color: 0xffd700,
        footer: { text: 'Aproveite os eventos para maximizar seus lucros!' }
      }]
    });
  },
  
  // Nova funcionalidade: Ranking de Traders
  async showTradingLeaderboard(message, prisma) {
    // Buscar top traders do servidor
    const portfolios = await prisma.stockPortfolio.findMany({
      where: { guildId: message.guild.id }
    });
    
    // Buscar preços atuais das ações
    const stocks = await prisma.stock.findMany({
      where: { isActive: true }
    });
    const stockPrices = {};
    stocks.forEach(stock => {
      stockPrices[stock.symbol] = stock.currentPrice;
    });
    
    // Calcular lucros por usuário
    const userProfits = {};
    
    for (const position of portfolios) {
      if (!userProfits[position.userId]) {
        userProfits[position.userId] = {
          totalInvested: 0,
          currentValue: 0,
          profit: 0,
          positions: 0
        };
      }
      
      const currentValue = position.quantity * stockPrices[position.stockSymbol];
      userProfits[position.userId].totalInvested += position.totalSpent;
      userProfits[position.userId].currentValue += currentValue;
      userProfits[position.userId].positions++;
    }
    
    // Calcular profit e ordenar
    const leaderboard = Object.entries(userProfits)
      .map(([userId, data]) => ({
        userId,
        ...data,
        profit: data.currentValue - data.totalInvested,
        profitPercent: ((data.currentValue - data.totalInvested) / data.totalInvested) * 100
      }))
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 10);
    
    if (leaderboard.length === 0) {
      return message.reply({
        embeds: [{
          title: '🏆 Ranking de Traders',
          description: '📊 Nenhum trader ativo no servidor ainda.\n\nComece a investir para aparecer no ranking!',
          color: 0x95a5a6
        }]
      });
    }
    
    const leaderboardText = await Promise.all(
      leaderboard.map(async (trader, index) => {
        try {
          const user = await message.client.users.fetch(trader.userId);
          const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}º`;
          const profitEmoji = trader.profit >= 0 ? '💚' : '💔';
          
          return `${medal} **${user.username}**\n${profitEmoji} ${trader.profit >= 0 ? '+' : ''}${trader.profit.toFixed(2)} coins (${trader.profitPercent >= 0 ? '+' : ''}${trader.profitPercent.toFixed(1)}%)\n📊 ${trader.positions} posições`;
        } catch {
          return `${index + 1}º Usuário Desconhecido\n💔 ${trader.profit.toFixed(2)} coins`;
        }
      })
    );
    
    // Encontrar posição do usuário atual
    const userRank = leaderboard.findIndex(trader => trader.userId === message.author.id);
    let userPosition = '';
    
    if (userRank !== -1) {
      userPosition = `\n🎯 **Sua posição:** ${userRank + 1}º lugar`;
    } else {
      userPosition = `\n🎯 **Você:** Ainda não está no ranking`;
    }
    
    return message.reply({
      embeds: [{
        title: '🏆 Ranking de Traders - Top 10',
        description: leaderboardText.join('\n\n') + userPosition,
        color: 0xffd700,
        footer: { text: 'Ranking baseado no lucro total em investimentos' }
      }]
    });
  },
  
  // Nova funcionalidade: Sistema de Dividendos
  async claimDividends(message, prisma) {
    const portfolio = await prisma.stockPortfolio.findMany({
      where: {
        userId: message.author.id,
        guildId: message.guild.id
      }
    });
    
    if (portfolio.length === 0) {
      return message.reply('❌ Você precisa ter ações para receber dividendos.');
    }
    
    // Buscar dados das ações
    const stocks = await prisma.stock.findMany({
      where: { isActive: true }
    });
    const stockData = {};
    stocks.forEach(stock => {
      stockData[stock.symbol] = stock;
    });
    
    // Verificar se já recebeu dividendos hoje
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastDividend = await prisma.stockTransaction.findFirst({
      where: {
        userId: message.author.id,
        guildId: message.guild.id,
        type: 'dividend',
        createdAt: { gte: today }
      }
    });
    
    if (lastDividend) {
      const nextClaim = new Date(today);
      nextClaim.setDate(nextClaim.getDate() + 1);
      const hoursLeft = Math.ceil((nextClaim - new Date()) / (1000 * 60 * 60));
      
      return message.reply({
        embeds: [{
          title: '💰 Dividendos',
          description: `⏰ Você já recebeu seus dividendos hoje!\n\nPróximos dividendos disponíveis em: **${hoursLeft}h**`,
          color: 0xff6b6b,
          footer: { text: 'Dividendos são distribuídos diariamente' }
        }]
      });
    }
    
    // Calcular dividendos (0.5% do valor total da carteira)
    let totalDividends = 0;
    const dividendDetails = portfolio.map(position => {
      const stock = stockData[position.stockSymbol];
      const stockValue = position.quantity * stock.currentPrice;
      const dividend = stockValue * 0.005; // 0.5% de dividendo
      totalDividends += dividend;
      
      return {
        symbol: stock.symbol,
        quantity: position.quantity,
        dividend: dividend
      };
    });
    
    if (totalDividends < 0.01) {
      return message.reply({
        embeds: [{
          title: '💰 Dividendos',
          description: '📊 Seus dividendos são muito baixos hoje (< 0.01 coins).\n\nInvista mais para receber dividendos maiores!',
          color: 0xff6b6b
        }]
      });
    }
    
    // Dar dividendos ao usuário
    await prisma.$transaction(async (tx) => {
      // Creditar moedas
      await tx.economy.upsert({
        where: {
          userId_guildId: {
            userId: message.author.id,
            guildId: message.guild.id
          }
        },
        update: {
          coins: { increment: totalDividends }
        },
        create: {
          userId: message.author.id,
          guildId: message.guild.id,
          coins: 100 + totalDividends
        }
      });
      
      // Registrar transação de dividendo
      await tx.stockTransaction.create({
        data: {
          userId: message.author.id,
          guildId: message.guild.id,
          stockId: 0, // ID especial para dividendos
          type: 'dividend',
          quantity: portfolio.length,
          price: totalDividends,
          total: totalDividends
        }
      });
    });
    
    const dividendList = dividendDetails
      .filter(d => d.dividend >= 0.01)
      .map(d => `${d.symbol}: ${d.dividend.toFixed(2)} coins (${d.quantity} ações)`)
      .join('\n');
    
    return message.reply({
      embeds: [{
        title: '💰 Dividendos Recebidos!',
        description: `Você recebeu **${totalDividends.toFixed(2)} coins** em dividendos!`,
        fields: [
          {
            name: '📊 Detalhamento por Ação',
            value: dividendList || 'Valores muito baixos para detalhar',
            inline: false
          },
          {
            name: '💡 Informação',
            value: 'Dividendos são calculados como 0.5% do valor da sua carteira e podem ser coletados diariamente.',
            inline: false
          }
        ],
        color: 0x00ff00,
        footer: { text: 'Próximos dividendos disponíveis amanhã!' }
      }]
    });
  },
  
  // Funções auxiliares para as novas mecânicas
  getMarketRecommendation(bullishPercent, avgVolatility) {
    if (bullishPercent >= 70) {
      return '🚀 **COMPRAR:** Mercado muito otimista, aproveite a tendência de alta!';
    } else if (bullishPercent >= 55) {
      return '📈 **MODERADO:** Mercado positivo, boas oportunidades de compra.';
    } else if (bullishPercent <= 30) {
      return '💎 **OPORTUNIDADE:** Mercado pessimista, hora de comprar na baixa!';
    } else if (bullishPercent <= 45) {
      return '⚠️ **CAUTELA:** Mercado instável, aguarde melhores oportunidades.';
    } else {
      return '🔄 **NEUTRO:** Mercado equilibrado, analise cada ação individualmente.';
    }
  },
  
  async checkActiveEvents(prisma) {
    // Sistema de eventos especiais (simulado)
    const now = new Date();
    const events = [];
    
    // Evento de fim de semana
    if (now.getDay() === 0 || now.getDay() === 6) {
      events.push({
        title: 'Weekend Boost',
        description: 'Volatilidade aumentada em 50% durante o fim de semana!',
        emoji: '🎉',
        benefit: '+50% Volatilidade',
        endTime: new Date(now.getTime() + (2 * 24 * 60 * 60 * 1000))
      });
    }
    
    // Evento de horário (simulando abertura de mercado)
    const hour = now.getHours();
    if (hour >= 9 && hour <= 17) {
      events.push({
        title: 'Pregão Ativo',
        description: 'Mercado aberto! Spreads reduzidos e atualizações mais frequentes.',
        emoji: '🔔',
        benefit: 'Spreads reduzidos',
        endTime: new Date(now.setHours(18, 0, 0, 0))
      });
    }
    
    // Evento aleatório de alta volatilidade
    if (Math.random() < 0.1) { // 10% de chance
      events.push({
        title: 'Flash Crash Alert',
        description: 'Turbulência no mercado! Oportunidades de compra na baixa.',
        emoji: '⚡',
        benefit: 'Preços mais voláteis',
        endTime: new Date(now.getTime() + (4 * 60 * 60 * 1000))
      });
    }
    
    return events;
  }
};