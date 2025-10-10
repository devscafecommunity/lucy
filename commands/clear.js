// Comando clear simples (metodologia KISS)
module.exports = {
  name: 'clear',
  description: 'Remove mensagens do canal (máximo 10)',
  category: 'moderation',
  adminOnly: true,
  permissions: ['MANAGE_MESSAGES'],
  
  async execute(message, args) {
    // Verificar permissões básicas
    if (!message.member.permissions.has('MANAGE_MESSAGES')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Mensagens" para usar este comando.');
    }
    
    // Quantidade (máximo 10 para segurança - KISS)
    let amount = parseInt(args[0]) || 1;
    if (amount > 10) amount = 10;
    if (amount < 1) amount = 1;
    
    try {
      // Buscar mensagens (incluindo a mensagem do comando)
      const messages = await message.channel.messages.fetch({ limit: amount + 1 });
      
      // Deletar mensagens
      await message.channel.bulkDelete(messages);
      
      // Confirmar (e se auto-deletar após 3 segundos)
      const confirmMsg = await message.channel.send(`✅ ${amount} mensagem(ns) removida(s)!`);
      setTimeout(() => confirmMsg.delete().catch(() => {}), 3000);
      
    } catch (error) {
      return message.reply('❌ Erro ao limpar mensagens. Verifique se as mensagens não são muito antigas (14+ dias).');
    }
  }
};