// Utilities - KISS: Apenas funções essenciais
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Formatar uptime de forma simples
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

// Log de comando simples (não quebra o bot se falhar)
async function logCommand(userId, guildId, command) {
  try {
    await prisma.commandLog.create({
      data: { userId, guildId, command }
    });
  } catch (error) {
    console.log('Erro ao logar comando:', error.message);
  }
}

// Salvar usuário no banco
async function saveUser(user) {
  try {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { username: user.username },
      create: {
        id: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.log('Erro ao salvar usuário:', error.message);
  }
}

// Salvar guild no banco
async function saveGuild(guild) {
  try {
    await prisma.guild.upsert({
      where: { id: guild.id },
      update: { name: guild.name },
      create: {
        id: guild.id,
        name: guild.name
      }
    });
  } catch (error) {
    console.log('Erro ao salvar guild:', error.message);
  }
}

// Buscar estatísticas básicas
async function getStats() {
  try {
    const totalUsers = await prisma.user.count();
    const totalGuilds = await prisma.guild.count();
    const totalCommands = await prisma.commandLog.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // últimas 24h
        }
      }
    });

    return { totalUsers, totalGuilds, totalCommands };
  } catch (error) {
    console.log('Erro ao buscar estatísticas:', error.message);
    return null;
  }
}

module.exports = {
  formatUptime,
  logCommand,
  saveUser,
  saveGuild,
  getStats,
  prisma
};