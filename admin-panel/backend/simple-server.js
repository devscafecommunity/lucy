require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3001",
    methods: ["GET", "POST"],
    credentials: true
  }
});

const PORT = process.env.ADMIN_PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';

// Middleware de segurança
app.use(helmet({
  contentSecurityPolicy: false, // Desabilitar CSP para desenvolvimento
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3001",
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) * 60 * 1000 || 15 * 60 * 1000, // 15 minutos
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // limite de 100 requests por janela
  message: 'Muitas tentativas, tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Logging
app.use(morgan('combined'));

// Parse JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware de autenticação para rotas protegidas
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de acesso requerido' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
};

// Usuários mock (em produção, usar banco de dados)
const users = [
  {
    id: 1,
    username: process.env.ADMIN_USERNAME || 'admin',
    password: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'password123', parseInt(process.env.BCRYPT_ROUNDS) || 10)
  }
];

// Rotas de autenticação
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username e password são obrigatórios' });
    }

    const user = users.find(u => u.username === username);
    
    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    res.json({
      message: 'Login realizado com sucesso',
      token,
      user: {
        id: user.id,
        username: user.username
      }
    });

  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logout realizado com sucesso' });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// Rotas do bot
app.get('/api/bot/status', authenticateToken, (req, res) => {
  // Simular status do bot
  res.json({
    status: 'online',
    uptime: '2h 30m',
    guilds: 5,
    users: 1250,
    ping: '45ms',
    memory: '120MB',
    cpu: '15%'
  });
});

app.get('/api/bot/stats', authenticateToken, (req, res) => {
  // Simular estatísticas do bot
  res.json({
    commands: {
      total: 150,
      today: 23,
      week: 186
    },
    messages: {
      total: 5000,
      today: 120,
      week: 850
    },
    users: {
      total: 1250,
      online: 67,
      new_today: 3
    }
  });
});

// Rotas de comandos
app.get('/api/commands', authenticateToken, (req, res) => {
  res.json([
    {
      id: 1,
      name: 'ping',
      description: 'Mostra o ping do bot',
      category: 'utility',
      enabled: true,
      usage_count: 45
    },
    {
      id: 2,
      name: 'kick',
      description: 'Expulsa um membro do servidor',
      category: 'moderation',
      enabled: true,
      usage_count: 12
    },
    {
      id: 3,
      name: 'contas-recentes',
      description: 'Lista contas criadas recentemente',
      category: 'moderation',
      enabled: true,
      usage_count: 8
    }
  ]);
});

// Rotas de usuários
app.get('/api/users', authenticateToken, (req, res) => {
  res.json([
    {
      id: '123456789',
      username: 'TestUser',
      discriminator: '1234',
      avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      joined_at: '2024-01-15T10:30:00Z',
      status: 'online',
      roles: ['Member', 'Verified']
    },
    {
      id: '987654321',
      username: 'AnotherUser',
      discriminator: '5678',
      avatar: 'https://cdn.discordapp.com/embed/avatars/1.png',
      joined_at: '2024-02-20T14:45:00Z',
      status: 'offline',
      roles: ['Member']
    }
  ]);
});

// Rotas de logs
app.get('/api/logs', authenticateToken, (req, res) => {
  res.json([
    {
      id: 1,
      timestamp: new Date().toISOString(),
      level: 'info',
      message: 'Bot conectado com sucesso',
      source: 'bot'
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 60000).toISOString(),
      level: 'warn',
      message: 'Comando executado com erro',
      source: 'commands'
    }
  ]);
});

// Middleware de autenticação para WebSocket
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Token de autenticação requerido'));
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return next(new Error('Token inválido'));
    }
    socket.user = user;
    next();
  });
});

// Conexões WebSocket
io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.user.username);

  // Enviar status inicial
  socket.emit('bot-status', {
    status: 'online',
    timestamp: new Date().toISOString()
  });

  // Simular atualizações periódicas
  const statusInterval = setInterval(() => {
    socket.emit('bot-status', {
      status: 'online',
      uptime: Math.floor(Math.random() * 3600),
      timestamp: new Date().toISOString()
    });
  }, 10000);

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.user.username);
    clearInterval(statusInterval);
  });

  // Escutar comandos do admin
  socket.on('admin-command', (data) => {
    console.log('Comando do admin:', data);
    // Processar comando e enviar resposta
    socket.emit('command-response', {
      success: true,
      message: 'Comando executado com sucesso',
      data: data
    });
  });
});

// Rota de health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Middleware de erro global
app.use((err, req, res, next) => {
  console.error('Erro:', err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// Rota 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`🚀 Servidor do painel administrativo rodando na porta ${PORT}`);
  console.log(`📊 API disponível em: http://localhost:${PORT}/api`);
  console.log(`🌐 Frontend URL configurada: ${process.env.FRONTEND_URL || "http://localhost:3001"}`);
  console.log(`🔐 JWT Secret configurado: ${JWT_SECRET.substring(0, 10)}...`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Recebido SIGTERM, encerrando servidor...');
  server.close(() => {
    console.log('Servidor encerrado');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Recebido SIGINT, encerrando servidor...');
  server.close(() => {
    console.log('Servidor encerrado');
    process.exit(0);
  });
});

module.exports = { app, server, io };