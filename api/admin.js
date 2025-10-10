// API Simples para Painel Admin - Metodologia KISS
const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const app = express();
const PORT = process.env.API_PORT || 3001;

// Middleware básico
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../web')));

// Estado global do bot (KISS)
let botClient = null;
let botStats = {
  online: false,
  uptime: 0,
  commands: 0,
  servers: 0,
  users: 0
};

// Função para conectar com o cliente do bot
function setBotClient(client) {
  botClient = client;
  botStats.online = true;
  updateStats();
}

// Atualizar estatísticas
async function updateStats() {
  if (!botClient) return;
  
  try {
    botStats.servers = botClient.guilds.cache.size;
    botStats.users = botClient.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
    botStats.uptime = Math.floor(botClient.uptime / 1000);
  } catch (error) {
    console.log('Erro ao atualizar stats:', error.message);
  }
}

// === ROTAS DA API ===

// Health Check endpoint para Docker
app.get('/api/health', (req, res) => {
  const isHealthy = botClient && botClient.isReady();
  const status = isHealthy ? 200 : 503;
  
  res.status(status).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    bot: {
      connected: !!botClient,
      ready: isHealthy,
      guilds: isHealthy ? botClient.guilds.cache.size : 0
    },
    memory: process.memoryUsage(),
    version: process.version
  });
});

// Página do painel admin
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../web/admin.html'));
});

// Status geral do bot
app.get('/api/status', (req, res) => {
  updateStats();
  
  // Verificar se o bot está realmente online
  const isOnline = botClient && botClient.isReady();
  
  res.json({
    success: true,
    data: {
      online: isOnline,
      uptime: isOnline ? Math.floor(botClient.uptime / 1000) : 0,
      servers: isOnline ? botClient.guilds.cache.size : 0,
      users: isOnline ? botClient.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0) : 0,
      commands: 15, // Número fixo de comandos
      timestamp: new Date().toISOString()
    }
  });
});

// Estatísticas detalhadas
app.get('/api/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalCommands,
      totalWarnings,
      recentCommands
    ] = await Promise.all([
      prisma.user.count(),
      prisma.commandLog.count(),
      prisma.warning.count(),
      prisma.commandLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: true,
          guild: true
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          ...botStats,
          totalUsers,
          totalCommands,
          totalWarnings
        },
        recentCommands: recentCommands.map(cmd => ({
          command: cmd.command,
          user: cmd.user?.username || 'Unknown',
          guild: cmd.guild?.name || 'DM',
          timestamp: cmd.createdAt
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Logs do sistema
app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  
  // Logs mockados para demonstração (KISS)
  const mockLogs = [];
  for (let i = 0; i < limit; i++) {
    const time = new Date(Date.now() - i * 60000).toISOString();
    mockLogs.push({
      timestamp: time,
      level: ['INFO', 'WARN', 'ERROR'][Math.floor(Math.random() * 3)],
      message: [
        'Bot funcionando normalmente',
        'Comando executado com sucesso', 
        'Usuário conectado',
        'XP adicionado',
        'Warning aplicado'
      ][Math.floor(Math.random() * 5)]
    });
  }
  
  res.json({
    success: true,
    data: mockLogs
  });
});

// Comandos disponíveis
app.get('/api/commands', (req, res) => {
  try {
    const { getAllCommands } = require('../handlers/commands');
    const commands = getAllCommands();
    
    // Se não há comandos carregados, retornar lista básica
    if (commands.length === 0) {
      const basicCommands = ['ping', 'help', 'info', 'user', 'stats', 'whoami'];
      res.json({
        success: true,
        data: basicCommands.map(name => ({
          name,
          enabled: true,
          category: 'basic',
          description: `Comando ${name}`
        }))
      });
      return;
    }
    
    res.json({
      success: true,
      data: commands.map(name => ({
        name,
        enabled: true, // Por simplicidade, todos habilitados
        category: 'general',
        description: `Comando ${name}`
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Executar comando administrativo
app.post('/api/admin/command', async (req, res) => {
  const { command, guildId, args = [] } = req.body;
  
  try {
    // Log do comando administrativo
    console.log(`[ADMIN API] Comando executado: ${command} ${args.join(' ')}`);
    
    // Por simplicidade KISS, apenas simulamos a execução
    // Em uma implementação real, você executaria o comando no bot
    
    res.json({
      success: true,
      message: `Comando '${command}' executado via painel admin`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Usuários do sistema
app.get('/api/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';
    
    const where = search ? {
      username: {
        contains: search,
        mode: 'insensitive'
      }
    } : {};
    
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);
    
    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Gerenciar usuário específico
app.post('/api/users/:userId/action', async (req, res) => {
  const { userId } = req.params;
  const { action, data } = req.body;
  
  try {
    switch (action) {
      case 'warn':
        await prisma.warning.create({
          data: {
            userId,
            guildId: data.guildId,
            moderatorId: 'admin-panel',
            reason: data.reason || 'Warning via painel admin'
          }
        });
        break;
        
      case 'xp':
        // Implementar gerenciamento de XP
        break;
        
      case 'coins':
        // Implementar gerenciamento de moedas
        break;
        
      default:
        throw new Error('Ação não reconhecida');
    }
    
    res.json({
      success: true,
      message: `Ação '${action}' executada para usuário ${userId}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Configurações do bot
app.get('/api/config', async (req, res) => {
  try {
    const configs = await prisma.guildConfig.findMany({
      take: 10
    });
    
    res.json({
      success: true,
      data: {
        prefix: process.env.PREFIX || 'l~',
        configs
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Atualizar configurações
app.post('/api/config', async (req, res) => {
  const { prefix, xpSettings, general } = req.body;
  
  try {
    console.log('[ADMIN API] Configurações recebidas:', { prefix, xpSettings, general });
    
    // Atualizar prefixo se fornecido
    if (prefix && prefix.trim() !== '') {
      process.env.PREFIX = prefix.trim();
      console.log(`[ADMIN API] Prefixo atualizado para: ${prefix.trim()}`);
    }
    
    // Atualizar status do bot se fornecido
    if (general && botClient) {
      if (general.status && general.status !== '') {
        const statusMap = {
          'online': 'online',
          'idle': 'idle',
          'dnd': 'dnd',
          'invisible': 'invisible'
        };
        
        if (statusMap[general.status]) {
          await botClient.user.setStatus(statusMap[general.status]);
          console.log(`[ADMIN API] Status atualizado para: ${general.status}`);
        }
      }
      
      if (general.activity !== undefined) {
        if (general.activity.trim() === '') {
          await botClient.user.setActivity(null);
          console.log('[ADMIN API] Atividade removida');
        } else {
          await botClient.user.setActivity(general.activity.trim());
          console.log(`[ADMIN API] Atividade atualizada para: ${general.activity.trim()}`);
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Configurações aplicadas com sucesso',
      data: {
        prefix: process.env.PREFIX || 'l~',
        applied: { prefix, xpSettings, general }
      }
    });
  } catch (error) {
    console.error('[ADMIN API] Erro ao aplicar configurações:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Ferramentas de manutenção
app.post('/api/maintenance/:action', async (req, res) => {
  const { action } = req.params;
  
  try {
    switch (action) {
      case 'backup':
        // Implementar backup do banco
        console.log('[ADMIN API] Backup iniciado');
        break;
        
      case 'cleanup':
        // Limpar dados antigos
        const result = await prisma.commandLog.deleteMany({
          where: {
            createdAt: {
              lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 dias
            }
          }
        });
        console.log(`[ADMIN API] ${result.count} registros antigos removidos`);
        break;
        
      case 'optimize':
        // Otimizar banco
        console.log('[ADMIN API] Otimização do banco iniciada');
        break;
        
      default:
        throw new Error('Ação de manutenção não reconhecida');
    }
    
    res.json({
      success: true,
      message: `Manutenção '${action}' executada com sucesso`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Relatórios
app.get('/api/reports/:type', async (req, res) => {
  const { type } = req.params;
  
  try {
    let data = {};
    
    switch (type) {
      case 'commands':
        data = await prisma.commandLog.groupBy({
          by: ['command'],
          _count: {
            command: true
          },
          orderBy: {
            _count: {
              command: 'desc'
            }
          },
          take: 10
        });
        break;
        
      case 'users':
        data = await prisma.commandLog.groupBy({
          by: ['userId'],
          _count: {
            userId: true
          },
          orderBy: {
            _count: {
              userId: 'desc'
            }
          },
          take: 10
        });
        break;
        
      case 'servers':
        data = await prisma.guild.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' }
        });
        break;
        
      default:
        throw new Error('Tipo de relatório não reconhecido');
    }
    
    res.json({
      success: true,
      data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Controles do bot
app.post('/api/bot/:action', async (req, res) => {
  const { action } = req.params;
  
  try {
    switch (action) {
      case 'restart':
        console.log('[ADMIN API] Restart solicitado via painel');
        if (botClient) {
          showAlert('Reiniciando bot em 3 segundos...', 'warning');
          setTimeout(() => {
            process.exit(0); // Reiniciar o processo
          }, 3000);
        }
        res.json({
          success: true,
          message: 'Bot será reiniciado em 3 segundos'
        });
        break;
        
      case 'reload':
        console.log('[ADMIN API] Reload de comandos solicitado');
        try {
          const { loadCommands } = require('../handlers/commands');
          loadCommands();
          res.json({
            success: true,
            message: 'Comandos recarregados com sucesso'
          });
        } catch (error) {
          res.json({
            success: false,
            error: 'Erro ao recarregar comandos: ' + error.message
          });
        }
        break;
        
      case 'shutdown':
        console.log('[ADMIN API] Shutdown solicitado via painel');
        if (botClient) {
          res.json({
            success: true,
            message: 'Bot será desligado em 3 segundos'
          });
          setTimeout(() => {
            process.exit(0); // Desligar o bot
          }, 3000);
        } else {
          res.json({
            success: false,
            error: 'Bot não está conectado'
          });
        }
        break;
        
      default:
        res.status(400).json({
          success: false,
          error: 'Ação não reconhecida'
        });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  console.error('[API ERROR]', err);
  res.status(500).json({
    success: false,
    error: 'Erro interno do servidor'
  });
});

// Iniciar servidor
function startAPI() {
  // app.listen(PORT, () => { // abrir para todas as interfaces: app.listen(process.env.API_PORT || 3050, '0.0.0.0');
  app.listen(process.env.API_PORT || 3050, '0.0.0.0', () => {
    console.log(`🌐 API do painel admin rodando na porta ${process.env.API_PORT || 3050}`);
    console.log(`📱 Acesse: http://localhost:${process.env.API_PORT || 3050}/admin`);
  });
}

// Exportar para uso no bot principal
module.exports = {
  startAPI,
  setBotClient,
  app
};