// Comando warnings simples (metodologia KISS)
module.exports = {
  name: 'warnings',
  description: 'Ver avisos de um usuário',
  category: 'moderation',
  adminOnly: true,
  permissions: ['MODERATE_MEMBERS'],
  
  async execute(message, args) {
    // Verificar permissões
    if (!message.member.permissions.has('MODERATE_MEMBERS')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Membros" para usar este comando.');
    }
    
    // Usuário alvo (se não mencionar, mostra os próprios)
    const user = message.mentions.users.first() || message.author;
    
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar avisos
      const warnings = await prisma.warning.findMany({
        where: {
          userId: user.id,
          guildId: message.guild.id
        },
        orderBy: { createdAt: 'desc' },
        take: 10 // Últimos 10 avisos (KISS)
      });
      
      await prisma.$disconnect();
      
      if (warnings.length === 0) {
        return message.reply({
          embeds: [{
            title: '✅ Sem Avisos',
            description: `${user.username} não possui avisos neste servidor.`,
            color: 0x00ff00
          }]
        });
      }
      
      // Criar lista de avisos
      const warningList = warnings.map((warn, index) => {
        const date = warn.createdAt.toLocaleDateString('pt-BR');
        return `**${index + 1}.** ${warn.reason}\n📅 ${date} | ID: ${warn.id}`;
      }).join('\n\n');
      
      return message.reply({
        embeds: [{
          title: `⚠️ Avisos de ${user.username}`,
          description: warningList,
          fields: [
            { name: '📊 Total', value: warnings.length.toString(), inline: true },
            { name: '📅 Mais Recente', value: warnings[0].createdAt.toLocaleDateString('pt-BR'), inline: true }
          ],
          color: 0xffa500,
          thumbnail: { url: user.displayAvatarURL() },
          footer: { text: `Últimos ${warnings.length} avisos` }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao buscar avisos:', error.message);
      return message.reply('❌ Erro ao buscar avisos no banco de dados.');
    }
  }
};