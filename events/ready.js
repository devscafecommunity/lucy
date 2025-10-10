// Ready Event - KISS: Bot iniciado
const { loadCommands } = require('../handlers/commands');

module.exports = {
  name: 'clientReady',
  once: true,
  execute(client) {
    console.log(`✅ ${client.user.tag} está online!`);
    console.log(`📝 Prefixo: ${process.env.PREFIX || 'l~'}`);
    console.log(`🔗 Convidado em ${client.guilds.cache.size} servidores`);

    // Iniciar uma lista de atividades alternadas
    const activities = [
      { name: 'l~help | l~hack', type: 'LISTENING' },
      { name: 'seus comandos!', type: 'PLAYING' },
    ];
    let activityIndex = 0;
    setInterval(() => {
        const activity = activities[activityIndex];
        client.user.setActivity(activity);
        activityIndex = (activityIndex + 1) % activities.length;
    }, 10 * 60 * 1000); // Mudar a cada 10 minutos

    // Carregar comandos externos
    loadCommands();
  }
};