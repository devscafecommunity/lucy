// XP System - KISS: Sistema simples de XP e levels
const { PrismaClient } = require('@prisma/client');

// Configurações simples do sistema XP
const XP_CONFIG = {
  baseXP: 15,           // XP base por mensagem
  randomXP: 10,         // XP adicional aleatório (0-10)
  cooldown: 60000,      // Cooldown entre XP (1 minuto)
  baseLevel: 100,       // XP necessário para level 1
  multiplier: 1.5       // Multiplicador por level
};

// Calcular XP necessário para um level
function getXPForLevel(level) {
  if (level <= 0) return 0;
  return Math.floor(XP_CONFIG.baseLevel * Math.pow(XP_CONFIG.multiplier, level - 1));
}

// Calcular level baseado no XP total
function getLevelFromXP(totalXP) {
  let level = 0;
  let xpNeeded = 0;
  
  while (xpNeeded <= totalXP) {
    level++;
    xpNeeded += getXPForLevel(level);
  }
  
  return Math.max(0, level - 1);
}

// Calcular XP necessário para próximo level
function getXPToNextLevel(currentXP, currentLevel) {
  const nextLevelXP = getXPForLevel(currentLevel + 1);
  const currentLevelXP = currentLevel > 0 ? getXPForLevel(currentLevel) : 0;
  const totalXPForNext = currentLevelXP + nextLevelXP;
  
  return Math.max(0, totalXPForNext - currentXP);
}

// Gerar quantidade aleatória de XP
function generateXP() {
  return XP_CONFIG.baseXP + Math.floor(Math.random() * XP_CONFIG.randomXP);
}

// Dar XP para um usuário
async function giveXP(userId, guildId, messageCount = 1) {
  const prisma = new PrismaClient();
  
  try {
    // Verificar cooldown
    const now = new Date();
    const cooldownTime = new Date(now.getTime() - XP_CONFIG.cooldown);
    
    const existingLevel = await prisma.userLevel.findUnique({
      where: {
        userId_guildId: {
          userId: userId,
          guildId: guildId
        }
      }
    });
    
    // Se existe e está no cooldown, não dar XP
    if (existingLevel && existingLevel.lastXP > cooldownTime) {
      await prisma.$disconnect();
      return null;
    }
    
    // Gerar XP
    const xpGained = generateXP();
    
    // Atualizar ou criar registro
    const userLevel = await prisma.userLevel.upsert({
      where: {
        userId_guildId: {
          userId: userId,
          guildId: guildId
        }
      },
      update: {
        xp: { increment: xpGained },
        messages: { increment: messageCount },
        lastXP: now
      },
      create: {
        userId: userId,
        guildId: guildId,
        xp: xpGained,
        messages: messageCount,
        lastXP: now,
        level: 0
      }
    });
    
    // Calcular novo level
    const newLevel = getLevelFromXP(userLevel.xp);
    const leveledUp = newLevel > userLevel.level;
    
    // Atualizar level se necessário
    if (leveledUp) {
      await prisma.userLevel.update({
        where: {
          userId_guildId: {
            userId: userId,
            guildId: guildId
          }
        },
        data: { level: newLevel }
      });
    }
    
    await prisma.$disconnect();
    
    return {
      xpGained,
      totalXP: userLevel.xp,
      level: newLevel,
      leveledUp,
      messages: userLevel.messages
    };
    
  } catch (error) {
    await prisma.$disconnect();
    console.log('Erro no sistema XP:', error.message);
    return null;
  }
}

// Buscar dados de level de um usuário
async function getUserLevel(userId, guildId) {
  const prisma = new PrismaClient();
  
  try {
    const userLevel = await prisma.userLevel.findUnique({
      where: {
        userId_guildId: {
          userId: userId,
          guildId: guildId
        }
      }
    });
    
    await prisma.$disconnect();
    
    if (!userLevel) {
      return {
        xp: 0,
        level: 0,
        messages: 0,
        xpToNext: getXPToNextLevel(0, 0)
      };
    }
    
    return {
      xp: userLevel.xp,
      level: userLevel.level,
      messages: userLevel.messages,
      xpToNext: getXPToNextLevel(userLevel.xp, userLevel.level),
      lastXP: userLevel.lastXP
    };
    
  } catch (error) {
    await prisma.$disconnect();
    console.log('Erro ao buscar level:', error.message);
    return null;
  }
}

// Buscar leaderboard do servidor
async function getServerLeaderboard(guildId, limit = 10) {
  const prisma = new PrismaClient();
  
  try {
    const leaderboard = await prisma.userLevel.findMany({
      where: { guildId: guildId },
      orderBy: [
        { level: 'desc' },
        { xp: 'desc' }
      ],
      take: limit
    });
    
    await prisma.$disconnect();
    
    return leaderboard.map((user, index) => ({
      position: index + 1,
      userId: user.userId,
      level: user.level,
      xp: user.xp,
      messages: user.messages,
      xpToNext: getXPToNextLevel(user.xp, user.level)
    }));
    
  } catch (error) {
    await prisma.$disconnect();
    console.log('Erro ao buscar leaderboard:', error.message);
    return [];
  }
}

module.exports = {
  giveXP,
  getUserLevel,
  getServerLeaderboard,
  getXPForLevel,
  getLevelFromXP,
  getXPToNextLevel,
  XP_CONFIG
};