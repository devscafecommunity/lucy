// Comando usar - Usar itens do inventário (metodologia KISS)
module.exports = {
  name: 'usar',
  description: 'Usar um item do seu inventário',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    if (args.length === 0) {
      return message.reply({
        embeds: [{
          title: '🎯 Como Usar Itens',
          description: '**Uso:** `l~usar <id>` ou `l~usar <id> @usuário`\n\n**Exemplos:**\n• `l~usar 1` - Usar Poção da Sorte\n• `l~usar 3 @lucy` - Usar Bola de Cristal em lucy',
          fields: [
            { name: '🎒 Ver Inventário', value: 'l~loja inv', inline: true },
            { name: '🔍 Ver Itens', value: 'l~loja', inline: true },
            { name: '📋 Detalhes', value: 'l~loja info <id>', inline: true }
          ],
          color: 0x9932cc,
          footer: { text: 'Alguns itens podem ser usados em outros usuários!' }
        }]
      });
    }
    
    const itemId = parseInt(args[0]);
    const targetUser = message.mentions.users.first();
    
    if (!itemId || itemId < 1 || itemId > 10) {
      return message.reply('❌ ID de item inválido! Use números de 1 a 10.');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Verificar se usuário tem o item
      const hasItem = await prisma.$queryRaw`
        SELECT quantity FROM user_inventory 
        WHERE user_id = ${message.author.id} 
        AND guild_id = ${message.guild.id} 
        AND item_id = ${itemId}
      `;
      
      if (hasItem.length === 0 || hasItem[0].quantity < 1) {
        await prisma.$disconnect();
        return message.reply({
          embeds: [{
            title: '❌ Item Não Encontrado',
            description: 'Você não possui este item no seu inventário!',
            fields: [
              { name: '🛒 Comprar', value: `l~loja comprar ${itemId}`, inline: true },
              { name: '🎒 Ver Inventário', value: 'l~loja inv', inline: true }
            ],
            color: 0xff6b6b
          }]
        });
      }
      
      // Executar efeito do item
      const result = await this.useItem(itemId, message, targetUser, prisma);
      
      // Remover item do inventário (se não for reutilizável)
      const items = this.getStoreItems();
      const item = items.find(i => i.id === itemId);
      
      if (!item.reusable) {
        await prisma.$executeRaw`
          UPDATE user_inventory 
          SET quantity = quantity - 1 
          WHERE user_id = ${message.author.id} 
          AND guild_id = ${message.guild.id} 
          AND item_id = ${itemId}
        `;
        
        // Remover linha se quantidade chegou a 0
        await prisma.$executeRaw`
          DELETE FROM user_inventory 
          WHERE user_id = ${message.author.id} 
          AND guild_id = ${message.guild.id} 
          AND item_id = ${itemId}
          AND quantity <= 0
        `;
      }
      
      await prisma.$disconnect();
      return result;
      
    } catch (error) {
      console.log('Erro ao usar item:', error.message);
      return message.reply('❌ Erro ao usar item. Tente novamente.');
    }
  },
  
  async useItem(itemId, message, targetUser, prisma) {
    switch (itemId) {
      case 1: // Poção da Sorte
        return this.useLuckPotion(message, prisma);
      
      case 2: // Energy Drink
        return this.useEnergyDrink(message, prisma);
      
      case 3: // Bola de Cristal
        return this.useCrystalBall(message, targetUser, prisma);
      
      case 4: // Escudo Protetor
        return this.useProtectiveShield(message, prisma);
      
      case 5: // Status VIP
        return this.useVIPStatus(message, prisma);
      
      case 6: // Título Personalizado
        return this.useCustomTitle(message, prisma);
      
      case 7: // Badge Especial
        return this.useSpecialBadge(message, prisma);
      
      case 8: // Pergaminho Misterioso
        return this.useMysteriousScroll(message, prisma);
      
      case 9: // Caixa Surpresa
        return this.useSurpriseBox(message, prisma);
      
      case 10: // Bomba de XP
        return this.useXPBomb(message, prisma);
      
      default:
        return message.reply('❌ Item não implementado ainda!');
    }
  },
  
  async useLuckPotion(message, prisma) {
    // Adicionar buff temporário (simular com uma entrada temporária)
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos
    
    await this.addTemporaryEffect(message.author.id, message.guild.id, 'luck_boost', expiresAt, prisma);
    
    return message.reply({
      embeds: [{
        title: '🍀 Poção da Sorte Ativada!',
        description: '**Você sente uma energia mística fluindo por você!**',
        fields: [
          { name: '✨ Efeito', value: '+20% chance em apostas e roubos', inline: true },
          { name: '⏱️ Duração', value: '30 minutos', inline: true },
          { name: '🎯 Válido Para', value: 'Apostas e roubos', inline: true }
        ],
        color: 0x00ff00,
        footer: { text: 'Aproveite sua sorte extra!' },
        timestamp: new Date()
      }]
    });
  },
  
  async useEnergyDrink(message, prisma) {
    // Remover cooldowns (simular removendo registros de comandos recentes)
    await prisma.$executeRaw`
      DELETE FROM command_logs 
      WHERE user_id = ${message.author.id} 
      AND guild_id = ${message.guild.id} 
      AND command IN ('roubar', 'daily', 'hack')
      AND created_at > NOW() - INTERVAL '24 hours'
    `;
    
    return message.reply({
      embeds: [{
        title: '⚡ Energy Drink Consumido!',
        description: '**Você sente uma explosão de energia!**',
        fields: [
          { name: '🚀 Efeito', value: 'Todos os cooldowns removidos!', inline: true },
          { name: '🎯 Liberado', value: 'Daily, Roubo, Hack', inline: true },
          { name: '💡 Dica', value: 'Use seus comandos agora!', inline: true }
        ],
        color: 0xffff00,
        footer: { text: 'Cooldowns resetados com sucesso!' }
      }]
    });
  },
  
  async useCrystalBall(message, targetUser, prisma) {
    if (!targetUser) {
      return message.reply('❌ Você precisa mencionar um usuário! Ex: `l~usar 3 @lucy`');
    }
    
    // Buscar informações do usuário alvo
    const [economy, inventory, level] = await Promise.all([
      prisma.economy.findUnique({
        where: {
          userId_guildId: {
            userId: targetUser.id,
            guildId: message.guild.id
          }
        }
      }),
      prisma.$queryRaw`
        SELECT COUNT(*) as total_items 
        FROM user_inventory 
        WHERE user_id = ${targetUser.id} AND guild_id = ${message.guild.id}
      `,
      prisma.userLevel.findUnique({
        where: {
          userId_guildId: {
            userId: targetUser.id,
            guildId: message.guild.id
          }
        }
      })
    ]);
    
    return message.reply({
      embeds: [{
        title: '🔮 Visão Mística Revelada!',
        description: `**A bola de cristal revela os segredos de ${targetUser.username}...**`,
        fields: [
          { name: '💰 Coins', value: `${economy?.coins || 0} coins`, inline: true },
          { name: '🎒 Itens', value: `${inventory[0]?.total_items || 0} itens`, inline: true },
          { name: '⭐ Level', value: `${level?.level || 0}`, inline: true },
          { name: '📊 XP Total', value: `${level?.xp || 0} XP`, inline: true },
          { name: '💬 Mensagens', value: `${level?.messages || 0}`, inline: true },
          { name: '🔮 Status', value: '👁️ Observado', inline: true }
        ],
        color: 0x9932cc,
        thumbnail: { url: targetUser.displayAvatarURL() },
        footer: { text: 'A bola de cristal nunca mente...' }
      }]
    });
  },
  
  async useProtectiveShield(message, prisma) {
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 horas
    
    await this.addTemporaryEffect(message.author.id, message.guild.id, 'theft_protection', expiresAt, prisma);
    
    return message.reply({
      embeds: [{
        title: '🛡️ Escudo Protetor Ativado!',
        description: '**Uma barreira mágica envolve você!**',
        fields: [
          { name: '⚔️ Proteção', value: 'Imune a roubos', inline: true },
          { name: '⏱️ Duração', value: '2 horas', inline: true },
          { name: '🔒 Status', value: 'Protegido', inline: true }
        ],
        color: 0x0099ff,
        footer: { text: 'Você está seguro contra ladrões!' }
      }]
    });
  },
  
  async useVIPStatus(message, prisma) {
    await this.addPermanentEffect(message.author.id, message.guild.id, 'vip_status', prisma);
    
    return message.reply({
      embeds: [{
        title: '👑 Status VIP Ativado!',
        description: '**Bem-vindo ao clube VIP!**',
        fields: [
          { name: '💎 Benefícios', value: 'Daily dobrado, proteção especial', inline: false },
          { name: '🏆 Status', value: 'Membro VIP vitalício', inline: true },
          { name: '✨ Privilégios', value: 'Acesso a recursos exclusivos', inline: true }
        ],
        color: 0xffd700,
        footer: { text: '👑 Você agora é um membro VIP!' }
      }]
    });
  },
  
  async useCustomTitle(message, prisma) {
    return message.reply({
      embeds: [{
        title: '🎭 Título Personalizado',
        description: '**Funcionalidade em desenvolvimento!**\n\nEm breve você poderá definir um título customizado que aparecerá no seu perfil.',
        color: 0xffa500,
        footer: { text: 'Feature será implementada na próxima atualização!' }
      }]
    });
  },
  
  async useSpecialBadge(message, prisma) {
    await this.addPermanentEffect(message.author.id, message.guild.id, 'special_badge', prisma);
    
    return message.reply({
      embeds: [{
        title: '🌟 Badge Especial Desbloqueada!',
        description: '**Você ganhou uma badge exclusiva!**',
        fields: [
          { name: '⭐ Badge', value: '🌟 Colecionador', inline: true },
          { name: '🎯 Aparece em', value: 'Perfil e comandos', inline: true },
          { name: '💫 Status', value: 'Permanente', inline: true }
        ],
        color: 0xffd700
      }]
    });
  },
  
  async useMysteriousScroll(message, prisma) {
    const messages = [
      "🔮 O pergaminho revela: 'A sorte favorece os audaciosos!'",
      "📜 Antiga sabedoria: 'Nem tudo que reluz é ouro... mas coins sim!'",
      "✨ Profecia: 'Um grande tesouro aguarda quem não desiste!'",
      "🎭 Mensagem misteriosa: 'O bot está te observando... 👁️'",
      "🌟 Revelação: 'Sua jornada no servidor está apenas começando!'",
      "🔥 Aviso ancestral: 'Cuidado com os ladrões na madrugada!'",
      "💎 Segredo: 'Os VIPs guardam conhecimentos ocultos...'",
      "🎪 Curiosidade: 'Lucy Bot tem easter eggs escondidos!'"
    ];
    
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    const bonusCoins = Math.floor(Math.random() * 100) + 50; // 50-150 coins
    
    // Dar bonus de coins
    await prisma.economy.upsert({
      where: {
        userId_guildId: {
          userId: message.author.id,
          guildId: message.guild.id
        }
      },
      update: {
        coins: { increment: bonusCoins }
      },
      create: {
        userId: message.author.id,
        guildId: message.guild.id,
        coins: bonusCoins + 100
      }
    });
    
    return message.reply({
      embeds: [{
        title: '📜 Pergaminho Revelado!',
        description: randomMessage,
        fields: [
          { name: '💰 Bonus', value: `+${bonusCoins} coins`, inline: true },
          { name: '✨ Magia', value: 'Conhecimento antigo', inline: true }
        ],
        color: 0x663399,
        footer: { text: 'O pergaminho se desintegra após ser lido...' }
      }]
    });
  },
  
  async useSurpriseBox(message, prisma) {
    const surprises = [
      { type: 'coins', value: Math.floor(Math.random() * 1500) + 500, emoji: '💰' },
      { type: 'xp', value: Math.floor(Math.random() * 1000) + 500, emoji: '⭐' },
      { type: 'message', value: 'Você encontrou um meme raro!', emoji: '😂' },
      { type: 'luck', value: 'Sorte extra por 1 hora!', emoji: '🍀' }
    ];
    
    const surprise = surprises[Math.floor(Math.random() * surprises.length)];
    let description = '';
    
    switch (surprise.type) {
      case 'coins':
        await prisma.economy.upsert({
          where: {
            userId_guildId: {
              userId: message.author.id,
              guildId: message.guild.id
            }
          },
          update: { coins: { increment: surprise.value } },
          create: {
            userId: message.author.id,
            guildId: message.guild.id,
            coins: surprise.value + 100
          }
        });
        description = `${surprise.emoji} **${surprise.value} coins!**`;
        break;
        
      case 'xp':
        description = `${surprise.emoji} **${surprise.value} XP!** (implementação futura)`;
        break;
        
      case 'message':
        description = `${surprise.emoji} ${surprise.value}`;
        break;
        
      case 'luck':
        await this.addTemporaryEffect(message.author.id, message.guild.id, 'luck_boost', 
          new Date(Date.now() + 60 * 60 * 1000), prisma);
        description = `${surprise.emoji} ${surprise.value}`;
        break;
    }
    
    return message.reply({
      embeds: [{
        title: '🎁 Caixa Surpresa Aberta!',
        description: `**Surpresa!** ${description}`,
        color: 0xff6b00,
        footer: { text: 'Que sorte!' }
      }]
    });
  },
  
  async useXPBomb(message, prisma) {
    const xpGain = Math.floor(Math.random() * 1000) + 500; // 500-1500 XP
    
    // Implementação futura: adicionar XP real
    // Por agora, simular o efeito
    
    return message.reply({
      embeds: [{
        title: '🔥 Bomba de XP Explodiu!',
        description: '**BOOM! Uma explosão de experiência!**',
        fields: [
          { name: '⭐ XP Ganho', value: `+${xpGain} XP`, inline: true },
          { name: '💥 Efeito', value: 'Explosão épica!', inline: true },
          { name: '📈 Status', value: 'Implementação futura', inline: true }
        ],
        color: 0xff0000,
        footer: { text: 'Sistema de XP será integrado em breve!' }
      }]
    });
  },
  
  // Funções auxiliares
  async addTemporaryEffect(userId, guildId, effect, expiresAt, prisma) {
    try {
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS user_effects (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          guild_id TEXT NOT NULL,
          effect_type TEXT NOT NULL,
          expires_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      await prisma.$executeRaw`
        INSERT INTO user_effects (user_id, guild_id, effect_type, expires_at)
        VALUES (${userId}, ${guildId}, ${effect}, ${expiresAt})
      `;
    } catch (error) {
      console.log('Erro ao adicionar efeito temporário:', error.message);
    }
  },
  
  async addPermanentEffect(userId, guildId, effect, prisma) {
    try {
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS user_effects (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          guild_id TEXT NOT NULL,
          effect_type TEXT NOT NULL,
          expires_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      await prisma.$executeRaw`
        INSERT INTO user_effects (user_id, guild_id, effect_type, expires_at)
        VALUES (${userId}, ${guildId}, ${effect}, NULL)
        ON CONFLICT DO NOTHING
      `;
    } catch (error) {
      console.log('Erro ao adicionar efeito permanente:', error.message);
    }
  },
  
  getStoreItems() {
    // Mesmo array da loja - KISS: manter sincronizado
    return [
      { id: 1, name: 'Poção da Sorte', reusable: false },
      { id: 2, name: 'Energy Drink', reusable: false },
      { id: 3, name: 'Bola de Cristal', reusable: false },
      { id: 4, name: 'Escudo Protetor', reusable: false },
      { id: 5, name: 'Status VIP', reusable: true },
      { id: 6, name: 'Título Personalizado', reusable: true },
      { id: 7, name: 'Badge Especial', reusable: true },
      { id: 8, name: 'Pergaminho Misterioso', reusable: false },
      { id: 9, name: 'Caixa Surpresa', reusable: false },
      { id: 10, name: 'Bomba de XP', reusable: false }
    ];
  }
};