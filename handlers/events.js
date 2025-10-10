// Event Handler - KISS: Apenas o essencial
const fs = require('fs');
const path = require('path');

function loadEvents(client) {
  const eventsPath = path.join(__dirname, '../events');
  
  if (!fs.existsSync(eventsPath)) {
    console.log('📁 Pasta events não encontrada, usando eventos inline');
    return;
  }
  
  const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
  
  for (const file of eventFiles) {
    try {
      const event = require(path.join(eventsPath, file));
      
      if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
      } else {
        client.on(event.name, (...args) => event.execute(...args));
      }
      
      console.log(`⚡ Evento carregado: ${event.name}`);
    } catch (error) {
      console.log(`❌ Erro ao carregar evento ${file}:`, error.message);
    }
  }
}

module.exports = { loadEvents };