// Comando ping simples (metodologia KISS)
module.exports = {
  name: 'ping',
  description: 'Verifica latência do bot',
  category: 'basic',
  adminOnly: false,
  
  async execute(message) {
    const sent = await message.reply('🏓 Calculando ping...');
    const timeTaken = sent.createdTimestamp - message.createdTimestamp;
    return sent.edit(`🏓 Pong! Latência: ${timeTaken}ms | API: ${Math.round(message.client.ws.ping)}ms`);
  }
};