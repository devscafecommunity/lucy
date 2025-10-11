// Help System - KISS: Sistema din  fun: {
const { getAllCommands } = require('../handlers/commands');
const fs = require('fs');
const path = require('path');

// Verificar se usuário tem permissões necessárias
function hasRequiredPermissions(userPermissions, requiredPermissions) {
  if (!requiredPermissions || requiredPermissions.length === 0) return true;
  
  return requiredPermissions.some(permission => userPermissions.has(permission));
}

// Categorias de comandos (KISS - simples e direto)
const COMMAND_CATEGORIES = {
  basic: {
    name: '📝 Comandos Básicos',
    commands: ['ping', 'help', 'info', 'user', 'whoami', 'stats']
  },
  moderation: {
    name: '🛡️ Moderação',
    commands: ['warn', 'warnings', 'clear']
  },
  economy: {
    name: '💰 Economia',
    commands: ['coins', 'daily']
  },
  leveling: {
    name: '📊 Sistema de Níveis',
    commands: ['level', 'leaderboard']
  },
  games: {
    name: '🎮 Jogos',
    commands: ['hack', 'hacker', 'codegolf', 'bughunt', 'decrypt']
  },
  fun: {
    name: '🎭 Diversão',
    commands: ['avatar', 'servidor', 'teste']
  },
  social: {
    name: '🧭 Utilitários e Social',
    commands: ['achievements', 'profile']
  },
  admin: {
    name: '👑 Administração',
    commands: ['config', 'helpconfig', 'xpmanage']
  },
  // Categoria especial: comandos totalmente ocultos (não aparecem em nenhum help)
  hidden_admin: {
    name: '🔒 Administração Avançada',
    commands: ['reverse-economy-backlog'], // Comandos que nunca aparecem no help
    hidden: true // Flag especial para ocultar completamente
  }
};

// Buscar descrição de um comando automaticamente
function getCommandDescription(commandName) {
  try {
    // Tentar comando externo primeiro
    const commandsPath = path.join(__dirname, '../commands');
    const commandFile = path.join(commandsPath, `${commandName}.js`);
    
    if (fs.existsSync(commandFile)) {
      const command = require(commandFile);
      return {
        description: command.description || 'Sem descrição',
        category: command.category || 'general',
        adminOnly: command.adminOnly || false,
        permissions: command.permissions || []
      };
    }
    
    // Descrições padrão para built-ins
    const builtinDescriptions = {
      ping: { description: 'Verificar latência do bot', category: 'basic', adminOnly: false },
      help: { description: 'Mostrar esta ajuda', category: 'basic', adminOnly: false },
      info: { description: 'Informações do servidor', category: 'basic', adminOnly: false },
      user: { description: 'Suas informações detalhadas', category: 'basic', adminOnly: false },
      whoami: { description: 'Informações rápidas', category: 'basic', adminOnly: false },
      stats: { description: 'Estatísticas do bot', category: 'basic', adminOnly: false }
    };
    
    return builtinDescriptions[commandName] || { 
      description: 'Comando do sistema', 
      category: 'general', 
      adminOnly: false 
    };
    
  } catch (error) {
    return { 
      description: 'Descrição não disponível', 
      category: 'general', 
      adminOnly: false 
    };
  }
}

// Gerar help dinâmico baseado nos comandos disponíveis
function generateDynamicHelp(PREFIX, userPermissions = null) {
  const availableCommands = getAllCommands();
  const helpSections = [];
  
  // Processar cada categoria
  for (const [categoryKey, category] of Object.entries(COMMAND_CATEGORIES)) {
    // Pular categorias ocultas completamente
    if (category.hidden) {
      continue;
    }
    
    const categoryCommands = [];
    
    // Verificar quais comandos desta categoria estão disponíveis
    for (const commandName of category.commands) {
      // Verificar se é built-in (sempre disponível) ou externo
      const isBuiltIn = ['ping', 'help', 'info', 'user', 'whoami', 'stats'].includes(commandName);
      const isExternal = availableCommands.includes(commandName);
      
      if (isBuiltIn || isExternal) {
        const commandInfo = getCommandDescription(commandName);
        
        // Se o comando é admin-only e usuário não tem permissões, pular
        if (commandInfo.adminOnly && userPermissions && !hasRequiredPermissions(userPermissions, commandInfo.permissions)) {
          continue;
        }
        
        categoryCommands.push(`\`${PREFIX}${commandName}\` - ${commandInfo.description}`);
      }
    }
    
    // Adicionar seção se tem comandos
    if (categoryCommands.length > 0) {
      helpSections.push({
        name: category.name,
        value: categoryCommands.join('\n'),
        inline: false
      });
    }
  }
  
  // Comandos que não estão em nenhuma categoria (extras)
  // Filtrar comandos de categorias ocultas
  const hiddenCommands = Object.values(COMMAND_CATEGORIES)
    .filter(cat => cat.hidden)
    .flatMap(cat => cat.commands);
    
  const uncategorizedCommands = availableCommands.filter(cmd => {
    // Não incluir comandos ocultos
    if (hiddenCommands.includes(cmd)) {
      return false;
    }
    return !Object.values(COMMAND_CATEGORIES).some(cat => cat.commands.includes(cmd));
  });
  
  if (uncategorizedCommands.length > 0) {
    const extraCommands = [];
    
    for (const cmd of uncategorizedCommands) {
      const commandInfo = getCommandDescription(cmd);
      
      // Se o comando é admin-only e usuário não tem permissões, pular
      if (commandInfo.adminOnly && userPermissions && !hasRequiredPermissions(userPermissions, commandInfo.permissions)) {
        continue;
      }
      
      extraCommands.push(`\`${PREFIX}${cmd}\` - ${commandInfo.description}`);
    }
    
    if (extraCommands.length > 0) {
      helpSections.push({
        name: '🔧 Comandos Extras',
        value: extraCommands.join('\n'),
        inline: false
      });
    }
  }
  
  return helpSections;
}

// Gerar embed de help
function generateHelpEmbed(PREFIX, userPermissions = null) {
  const fields = generateDynamicHelp(PREFIX, userPermissions);
  
  return {
    title: '🤖 Lucy Bot - Comandos Disponíveis',
    description: '**Metodologia KISS:** Simples e funcional! 🎯',
    fields: fields,
    color: 0x00ff00,
    footer: { 
      text: `Total: ${fields.reduce((acc, field) => acc + field.value.split('\n').length, 0)} comandos | Prefixo: ${PREFIX}`
    },
    timestamp: new Date()
  };
}

// Função para help específico de um comando
function getCommandHelp(commandName, PREFIX) {
  try {
    const commandInfo = getCommandDescription(commandName);
    
    // Exemplos de uso específicos (KISS)
    const usageExamples = {
      warn: `${PREFIX}warn @usuário razão do aviso`,
      warnings: `${PREFIX}warnings @usuário`,
      clear: `${PREFIX}clear 5`,
      coins: `${PREFIX}coins @usuário`,
      config: `${PREFIX}config prefix ! | ${PREFIX}config welcome #canal`,
      avatar: `${PREFIX}avatar @usuário`,
      servidor: `${PREFIX}servidor`,
      level: `${PREFIX}level @usuário`,
      leaderboard: `${PREFIX}leaderboard`,
      xpmanage: `${PREFIX}xpmanage give @usuário 100 | ${PREFIX}xpmanage reset @usuário`,
      helpconfig: `${PREFIX}helpconfig reload | ${PREFIX}helpconfig categories`,
      profile: `${PREFIX}profile @usuário | ${PREFIX}profile`,
      hack: `${PREFIX}hack puzzle easy | ${PREFIX}hack contract | ${PREFIX}hack active`,
      hacker: `${PREFIX}hacker @usuário | ${PREFIX}hacker`,
      codegolf: `${PREFIX}codegolf challenge @player | ${PREFIX}codegolf ranking`
    };
    
    return {
      title: `📖 Ajuda: ${commandName}`,
      description: commandInfo.description, // Usar apenas a string da descrição
      fields: [
        {
          name: '📝 Uso',
          value: usageExamples[commandName] || `${PREFIX}${commandName}`,
          inline: false
        }
      ],
      color: 0x0099ff,
      footer: { text: `Use ${PREFIX}help para ver todos os comandos` }
    };
    
  } catch (error) {
    return {
      title: '❌ Comando não encontrado',
      description: `O comando \`${commandName}\` não foi encontrado.`,
      color: 0xff0000,
      footer: { text: `Use ${PREFIX}help para ver comandos disponíveis` }
    };
  }
}

module.exports = {
  generateHelpEmbed,
  getCommandHelp,
  generateDynamicHelp,
  getCommandDescription
};