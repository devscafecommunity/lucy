// Comando loja - Sistema de loja virtual (metodologia KISS)
module.exports = {
  name: 'loja',
  description: 'Loja virtual - compre itens especiais com coins',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    if (args.length === 0) {
      return this.showStore(message);
    }
    
    const action = args[0].toLowerCase();
    
    switch (action) {
      case 'comprar':
      case 'buy':
        return this.buyItem(message, args);
      case 'inventario':
      case 'inv':
        return this.showInventory(message);
      case 'info':
        return this.showItemInfo(message, args);
      default:
        return this.showStore(message);
    }
  },
  
  async showStore(message) {
    const items = this.getStoreItems();
    
    return message.reply({
      embeds: [{
        title: '🏪 Lucy Store - Loja Virtual',
        description: '**Bem-vindo à loja!** Compre itens especiais com seus coins.\n\n🛒 **Como comprar:** `l~loja comprar <id>`',
        fields: [
          {
            name: '💊 Consumíveis',
            value: '**1.** 🍀 Poção da Sorte - 500 coins\n' +
                   '**2.** ⚡ Energy Drink - 200 coins\n' +
                   '**3.** 🔮 Bola de Cristal - 1000 coins\n' +
                   '**4.** 🛡️ Escudo Protetor - 750 coins',
            inline: false
          },
          {
            name: '🎯 Permanentes',
            value: '**5.** 👑 Status VIP - 5000 coins\n' +
                   '**6.** 🎭 Título Personalizado - 2000 coins\n' +
                   '**7.** 🌟 Badge Especial - 1500 coins',
            inline: false
          },
          {
            name: '🎲 Diversos',
            value: '**8.** 📜 Pergaminho Misterioso - 300 coins\n' +
                   '**9.** 🎁 Caixa Surpresa - 800 coins\n' +
                   '**10.** 🔥 Bomba de XP - 600 coins',
            inline: false
          }
        ],
        color: 0x00ff00,
        footer: { 
          text: 'Use l~loja info <id> para ver detalhes | l~loja inv para ver inventário',
          icon_url: message.client.user.displayAvatarURL()
        }
      }]
    });
  },
  
  async buyItem(message, args) {
    if (args.length < 2) {
      return message.reply('❌ Especifique o ID do item! Ex: `l~loja comprar 1`');
    }
    
    const itemId = parseInt(args[1]);
    const items = this.getStoreItems();
    const item = items.find(i => i.id === itemId);
    
    if (!item) {
      return message.reply('❌ Item não encontrado! Use `l~loja` para ver itens disponíveis.');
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
      
      if (!economy || economy.coins < item.price) {
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '💸 Saldo Insuficiente',
            description: `Você precisa de **${item.price}** coins mas tem apenas **${economy?.coins || 0}**`,
            fields: [
              { name: '🏷️ Item', value: `${item.emoji} ${item.name}`, inline: true },
              { name: '💰 Preço', value: `${item.price} coins`, inline: true },
              { name: '❌ Faltam', value: `${item.price - (economy?.coins || 0)} coins`, inline: true }
            ],
            color: 0xff6b6b,
            footer: { text: 'Use l~daily ou jogue l~apostar para ganhar mais coins!' }
          }]
        });
      }
      
      // Criar tabela de inventário se não existir (KISS - criação dinâmica)
      await this.ensureInventoryTable(prisma);
      
      // Transação: remover coins e adicionar item
      await prisma.$transaction(async (tx) => {
        // Remover coins
        await tx.economy.update({
          where: {
            userId_guildId: {
              userId: message.author.id,
              guildId: message.guild.id
            }
          },
          data: {
            coins: { decrement: item.price }
          }
        });
        
        // Adicionar item ao inventário
        await tx.$executeRaw`
          INSERT INTO user_inventory (user_id, guild_id, item_id, item_name, quantity, created_at)
          VALUES (${message.author.id}, ${message.guild.id}, ${item.id}, ${item.name}, 1, NOW())
          ON CONFLICT (user_id, guild_id, item_id) 
          DO UPDATE SET quantity = user_inventory.quantity + 1
        `;
      });
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '🛒 Compra Realizada!',
          description: `Você comprou **${item.emoji} ${item.name}**!`,
          fields: [
            { name: '💰 Pago', value: `${item.price} coins`, inline: true },
            { name: '💳 Saldo Restante', value: `${economy.coins - item.price} coins`, inline: true },
            { name: '📝 Descrição', value: item.description, inline: false },
            { name: '🎯 Como Usar', value: `\`l~usar ${item.id}\``, inline: false }
          ],
          color: 0x00ff00,
          footer: { text: 'Item adicionado ao seu inventário!' },
          timestamp: new Date()
        }]
      });
      
    } catch (error) {
      console.log('Erro na compra:', error.message);
      return message.reply('❌ Erro interno durante a compra. Tente novamente.');
    }
  },
  
  async showInventory(message) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      await this.ensureInventoryTable(prisma);
      
      // Buscar itens do inventário
      const inventory = await prisma.$queryRaw`
        SELECT item_id, item_name, quantity 
        FROM user_inventory 
        WHERE user_id = ${message.author.id} AND guild_id = ${message.guild.id}
        ORDER BY item_id
      `;
      
      await prisma.$disconnect();
      
      if (inventory.length === 0) {
        return message.reply({
          embeds: [{
            title: '🎒 Inventário Vazio',
            description: 'Você não possui nenhum item ainda!\n\nVisite `l~loja` para comprar itens incríveis!',
            color: 0x95a5a6,
            footer: { text: 'Comece sua coleção hoje!' }
          }]
        });
      }
      
      const items = this.getStoreItems();
      const inventoryText = inventory.map(inv => {
        const item = items.find(i => i.id === inv.item_id);
        const emoji = item ? item.emoji : '📦';
        return `${emoji} **${inv.item_name}** x${inv.quantity}`;
      }).join('\n');
      
      return message.reply({
        embeds: [{
          title: '🎒 Seu Inventário',
          description: inventoryText,
          fields: [
            { name: '📊 Total de Itens', value: inventory.length.toString(), inline: true },
            { name: '🎯 Como Usar', value: 'l~usar <id>', inline: true },
            { name: '🔍 Ver Detalhes', value: 'l~loja info <id>', inline: true }
          ],
          color: 0x9932cc,
          footer: { text: 'Use l~usar <id> para usar um item!' }
        }]
      });
      
    } catch (error) {
      console.log('Erro no inventário:', error.message);
      return message.reply('❌ Erro ao carregar inventário.');
    }
  },
  
  async showItemInfo(message, args) {
    if (args.length < 2) {
      return message.reply('❌ Especifique o ID do item! Ex: `l~loja info 1`');
    }
    
    const itemId = parseInt(args[1]);
    const items = this.getStoreItems();
    const item = items.find(i => i.id === itemId);
    
    if (!item) {
      return message.reply('❌ Item não encontrado!');
    }
    
    return message.reply({
      embeds: [{
        title: `${item.emoji} ${item.name}`,
        description: item.description,
        fields: [
          { name: '💰 Preço', value: `${item.price} coins`, inline: true },
          { name: '🏷️ Tipo', value: item.type, inline: true },
          { name: '🎯 Efeito', value: item.effect, inline: false },
          { name: '⏱️ Duração', value: item.duration || 'Instantâneo', inline: true },
          { name: '🔄 Reutilizável', value: item.reusable ? 'Sim' : 'Não', inline: true }
        ],
        color: this.getItemColor(item.type),
        footer: { text: `ID: ${item.id} | Use l~loja comprar ${item.id} para comprar` }
      }]
    });
  },
  
  getStoreItems() {
    return [
      // Consumíveis
      {
        id: 1,
        name: 'Poção da Sorte',
        emoji: '🍀',
        price: 500,
        type: 'Consumível',
        description: 'Aumenta suas chances de sucesso nos próximos 30 minutos!',
        effect: '+20% chance em apostas e roubos',
        duration: '30 minutos',
        reusable: false
      },
      {
        id: 2,
        name: 'Energy Drink',
        emoji: '⚡',
        price: 200,
        type: 'Consumível',
        description: 'Remove todos os cooldowns ativos!',
        effect: 'Remove cooldowns de roubo, daily, etc.',
        duration: 'Instantâneo',
        reusable: false
      },
      {
        id: 3,
        name: 'Bola de Cristal',
        emoji: '🔮',
        price: 1000,
        type: 'Consumível',
        description: 'Revela informações secretas sobre outros usuários!',
        effect: 'Mostra coins, inventário e stats de qualquer usuário',
        duration: 'Instantâneo',
        reusable: false
      },
      {
        id: 4,
        name: 'Escudo Protetor',
        emoji: '🛡️',
        price: 750,
        type: 'Consumível',
        description: 'Protege contra roubos por 2 horas!',
        effect: 'Imunidade a roubos',
        duration: '2 horas',
        reusable: false
      },
      // Permanentes
      {
        id: 5,
        name: 'Status VIP',
        emoji: '👑',
        price: 5000,
        type: 'Permanente',
        description: 'Status VIP permanente com benefícios exclusivos!',
        effect: 'Daily dobrado, proteção contra roubos, título especial',
        duration: 'Permanente',
        reusable: true
      },
      {
        id: 6,
        name: 'Título Personalizado',
        emoji: '🎭',
        price: 2000,
        type: 'Permanente',
        description: 'Defina um título personalizado que aparece no seu perfil!',
        effect: 'Título customizado no perfil',
        duration: 'Permanente',
        reusable: true
      },
      {
        id: 7,
        name: 'Badge Especial',
        emoji: '🌟',
        price: 1500,
        type: 'Permanente',
        description: 'Badge exclusiva que aparece em todos os seus comandos!',
        effect: 'Badge especial no perfil e comandos',
        duration: 'Permanente',
        reusable: true
      },
      // Diversos
      {
        id: 8,
        name: 'Pergaminho Misterioso',
        emoji: '📜',
        price: 300,
        type: 'Diversos',
        description: 'Um pergaminho com uma mensagem aleatória divertida!',
        effect: 'Mensagem surpresa + pequeno bonus de coins',
        duration: 'Instantâneo',
        reusable: false
      },
      {
        id: 9,
        name: 'Caixa Surpresa',
        emoji: '🎁',
        price: 800,
        type: 'Diversos',
        description: 'Caixa misteriosa que pode conter qualquer coisa!',
        effect: 'Item aleatório ou coins (valor 500-2000)',
        duration: 'Instantâneo',
        reusable: false
      },
      {
        id: 10,
        name: 'Bomba de XP',
        emoji: '🔥',
        price: 600,
        type: 'Diversos',
        description: 'Explode dando muito XP instantaneamente!',
        effect: '+500-1500 XP aleatório',
        duration: 'Instantâneo',
        reusable: false
      }
    ];
  },
  
  getItemColor(type) {
    const colors = {
      'Consumível': 0x00ff00,
      'Permanente': 0xffd700,
      'Diversos': 0x9932cc
    };
    return colors[type] || 0x95a5a6;
  },
  
  async ensureInventoryTable(prisma) {
    try {
      // Criar tabela se não existir (KISS - SQL direto)
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS user_inventory (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          guild_id TEXT NOT NULL,
          item_id INTEGER NOT NULL,
          item_name TEXT NOT NULL,
          quantity INTEGER DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, guild_id, item_id)
        )
      `;
    } catch (error) {
      // Falha silenciosa - tabela pode já existir
      console.log('Info: Tabela de inventário já existe ou foi criada');
    }
  }
};