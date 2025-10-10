// Comando warn simples (metodologia KISS)
module.exports = {
  name: 'warn',
  description: 'Dar um aviso a um usuário',
  category: 'moderation',
  adminOnly: true,
  permissions: ['MODERATE_MEMBERS'],
  
  async execute(message, args) {
    // Verificar permissões
    if (!message.member.permissions.has('MODERATE_MEMBERS')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Membros" para usar este comando.');
    }
    
    // Verificar argumentos
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply('❌ Você precisa mencionar um usuário! Uso: `l~warn @usuário razão`');
    }
    
    const reason = args.slice(1).join(' ') || 'Nenhuma razão especificada';
    
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Salvar aviso no banco
      const warning = await prisma.warning.create({
        data: {
          userId: user.id,
          guildId: message.guild.id,
          moderatorId: message.author.id,
          reason: reason
        }
      });
      
      // Contar total de avisos do usuário
      const totalWarnings = await prisma.warning.count({
        where: {
          userId: user.id,
          guildId: message.guild.id
        }
      });
      
      await prisma.$disconnect();
      
      // Resposta
      return message.reply({
        embeds: [{
          title: '⚠️ Usuário Avisado',
          fields: [
            { name: '👤 Usuário', value: `${user.username}`, inline: true },
            { name: '👮 Moderador', value: `${message.author.username}`, inline: true },
            { name: '📝 Razão', value: reason, inline: false },
            { name: '📊 Total de Avisos', value: totalWarnings.toString(), inline: true }
          ],
          color: 0xffa500,
          timestamp: new Date(),
          footer: { text: `Aviso #${warning.id}` }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao salvar aviso:', error.message);
      return message.reply('❌ Erro ao salvar aviso no banco de dados.');
    }
  }
};