// Comando config simples (metodologia KISS)
module.exports = {
  name: 'config',
  description: 'Configurar o bot no servidor',
  category: 'admin',
  adminOnly: true,
  permissions: ['MANAGE_GUILD'],
  
  async execute(message, args) {
    // Verificar permissões
    if (!message.member.permissions.has('MANAGE_GUILD')) {
      return message.reply('❌ Você precisa da permissão "Gerenciar Servidor" para usar este comando.');
    }
    
    if (args.length === 0) {
      return this.showConfig(message);
    }
    
    const setting = args[0].toLowerCase();
    const value = args.slice(1).join(' ');
    
    switch (setting) {
      case 'prefix':
        return this.setPrefix(message, value);
      case 'welcome':
        return this.setWelcomeChannel(message, value);
      case 'modlog':
        return this.setModLogChannel(message, value);
      default:
        return message.reply('❌ Configuração inválida. Use: `prefix`, `welcome`, `modlog`');
    }
  },
  
  async showConfig(message) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      let config = await prisma.guildConfig.findUnique({
        where: { guildId: message.guild.id }
      });
      
      if (!config) {
        config = await prisma.guildConfig.create({
          data: { guildId: message.guild.id }
        });
      }
      
      await prisma.$disconnect();
      
      return message.reply({
        embeds: [{
          title: '⚙️ Configurações do Servidor',
          fields: [
            { name: '🏷️ Prefixo', value: config.prefix, inline: true },
            { name: '👋 Canal de Boas-vindas', value: config.welcomeChannel ? `<#${config.welcomeChannel}>` : 'Não definido', inline: true },
            { name: '📝 Canal de Logs', value: config.modLogChannel ? `<#${config.modLogChannel}>` : 'Não definido', inline: true },
            { name: '💰 Sistema de Economia', value: config.enableEconomy ? '✅ Ativado' : '❌ Desativado', inline: true },
            { name: '🛡️ Sistema de Moderação', value: config.enableModeration ? '✅ Ativado' : '❌ Desativado', inline: true }
          ],
          color: 0x0099ff,
          footer: { text: 'Use l~config <setting> <value> para alterar' }
        }]
      });
      
    } catch (error) {
      console.log('Erro ao buscar config:', error.message);
      return message.reply('❌ Erro ao buscar configurações.');
    }
  },
  
  async setPrefix(message, newPrefix) {
    if (!newPrefix || newPrefix.length > 5) {
      return message.reply('❌ Prefixo deve ter entre 1 e 5 caracteres.');
    }
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      await prisma.guildConfig.upsert({
        where: { guildId: message.guild.id },
        update: { prefix: newPrefix },
        create: { guildId: message.guild.id, prefix: newPrefix }
      });
      
      await prisma.$disconnect();
      
      return message.reply(`✅ Prefixo alterado para: \`${newPrefix}\``);
      
    } catch (error) {
      console.log('Erro ao alterar prefix:', error.message);
      return message.reply('❌ Erro ao alterar prefixo.');
    }
  },
  
  async setWelcomeChannel(message, channelMention) {
    const channel = message.mentions.channels.first() || message.channel;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      await prisma.guildConfig.upsert({
        where: { guildId: message.guild.id },
        update: { welcomeChannel: channel.id },
        create: { guildId: message.guild.id, welcomeChannel: channel.id }
      });
      
      await prisma.$disconnect();
      
      return message.reply(`✅ Canal de boas-vindas definido como: ${channel}`);
      
    } catch (error) {
      console.log('Erro ao definir canal welcome:', error.message);
      return message.reply('❌ Erro ao definir canal de boas-vindas.');
    }
  },
  
  async setModLogChannel(message, channelMention) {
    const channel = message.mentions.channels.first() || message.channel;
    
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      await prisma.guildConfig.upsert({
        where: { guildId: message.guild.id },
        update: { modLogChannel: channel.id },
        create: { guildId: message.guild.id, modLogChannel: channel.id }
      });
      
      await prisma.$disconnect();
      
      return message.reply(`✅ Canal de logs de moderação definido como: ${channel}`);
      
    } catch (error) {
      console.log('Erro ao definir canal modlog:', error.message);
      return message.reply('❌ Erro ao definir canal de logs.');
    }
  }
};