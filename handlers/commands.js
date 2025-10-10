// Command Handler - KISS: Sistema simples de comandos
const fs = require('fs');
const path = require('path');

const commands = new Map();

function loadCommands() {
  const commandsPath = path.join(__dirname, '../commands');
  
  if (!fs.existsSync(commandsPath)) {
    console.log('📁 Pasta commands não encontrada');
    return;
  }
  
  // Limpar comandos existentes para reload
  commands.clear();
  
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
  
  for (const file of commandFiles) {
    try {
      // Clear cache para hot reload em desenvolvimento
      const commandPath = path.join(commandsPath, file);
      delete require.cache[require.resolve(commandPath)];
      
      const command = require(commandPath);
      
      // Pular built-in commands (eles são gerenciados separadamente)
      if (file === 'builtin.js') continue;
      
      if (command.name) {
        commands.set(command.name, command);
        console.log(`📦 Comando carregado: ${command.name}`);
      }
    } catch (error) {
      console.log(`❌ Erro ao carregar ${file}:`, error.message);
    }
  }
}

function getCommand(name) {
  return commands.get(name);
}

function hasCommand(name) {
  return commands.has(name);
}

function getAllCommands() {
  return Array.from(commands.keys());
}

module.exports = {
  loadCommands,
  getCommand,
  hasCommand,
  getAllCommands
};