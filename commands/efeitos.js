// Comando efeitos - Ver efeitos ativos (metodologia KISS)
module.exports = {
  name: 'efeitos',
  description: 'Ver seus efeitos ativos e buffs temporários',
  category: 'economy',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Criar tabela se não existir
      await this.ensureEffectsTable(prisma);
      
      // Buscar efeitos ativos (remover expirados primeiro)
      await prisma.$executeRaw`
        DELETE FROM user_effects 
        WHERE expires_at IS NOT NULL 
        AND expires_at < NOW()
      `;
      
      const effects = await prisma.$queryRaw`
        SELECT effect_type, expires_at, created_at 
        FROM user_effects 
        WHERE user_id = ${message.author.id} 
        AND guild_id = ${message.guild.id}
        ORDER BY created_at DESC
      `;
      
      await prisma.$disconnect();
      
      if (effects.length === 0) {
        return message.reply({
          embeds: [{
            title: '✨ Seus Efeitos',
            description: 'Você não possui nenhum efeito ativo no momento.\n\n💡 **Como obter efeitos:**\n• Compre itens na `l~loja`\n• Use itens com `l~usar <id>`',
            color: 0x95a5a6,
            footer: { text: 'Visite a loja para conseguir buffs incríveis!' }
          }]
        });
      }
      
      const effectsText = effects.map(effect => {
        const emoji = this.getEffectEmoji(effect.effect_type);
        const name = this.getEffectName(effect.effect_type);
        const duration = effect.expires_at ? 
          `Expira: <t:${Math.floor(new Date(effect.expires_at).getTime() / 1000)}:R>` : 
          'Permanente';
        
        return `${emoji} **${name}**\n${duration}`;
      }).join('\n\n');
      
      return message.reply({
        embeds: [{
          title: '✨ Seus Efeitos Ativos',
          description: effectsText,
          fields: [
            { name: '📊 Total', value: effects.length.toString(), inline: true },
            { name: '🔄 Permanentes', value: effects.filter(e => !e.expires_at).length.toString(), inline: true },
            { name: '⏱️ Temporários', value: effects.filter(e => e.expires_at).length.toString(), inline: true }
          ],
          color: 0x9932cc,
          footer: { text: 'Efeitos expirados são removidos automaticamente' }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao buscar efeitos:', error.message);
      return message.reply('❌ Erro ao carregar seus efeitos.');
    }
  },
  
  getEffectEmoji(effectType) {
    const emojis = {
      'luck_boost': '🍀',
      'theft_protection': '🛡️',
      'vip_status': '👑',
      'special_badge': '🌟',
      'energy_boost': '⚡'
    };
    return emojis[effectType] || '✨';
  },
  
  getEffectName(effectType) {
    const names = {
      'luck_boost': 'Poção da Sorte',
      'theft_protection': 'Escudo Protetor',
      'vip_status': 'Status VIP',
      'special_badge': 'Badge Especial',
      'energy_boost': 'Energy Drink'
    };
    return names[effectType] || 'Efeito Desconhecido';
  },
  
  async ensureEffectsTable(prisma) {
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
    } catch (error) {
      console.log('Info: Tabela de efeitos já existe ou foi criada');
    }
  },
  
  // Função auxiliar para outros comandos verificarem efeitos
  async hasEffect(userId, guildId, effectType) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const effect = await prisma.$queryRaw`
        SELECT 1 FROM user_effects 
        WHERE user_id = ${userId} 
        AND guild_id = ${guildId} 
        AND effect_type = ${effectType}
        AND (expires_at IS NULL OR expires_at > NOW())
        LIMIT 1
      `;
      
      await prisma.$disconnect();
      return effect.length > 0;
    } catch (error) {
      return false;
    }
  }
};