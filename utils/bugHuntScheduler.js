// Bug Hunt Scheduler - Sistema de agendamento automático (metodologia KISS)
const cron = require('node-cron');

class BugHuntScheduler {
  constructor(client) {
    this.client = client;
    this.isRunning = false;
  }
  
  start() {
    if (this.isRunning) return;
    
    console.log('🕰️ Bug Hunt Scheduler iniciado');
    
    // Executar à meia-noite todos os dias (0 0 * * *)
    this.midnightJob = cron.schedule('0 0 * * *', async () => {
      console.log('🌙 Executando Bug Hunt automático à meia-noite...');
      await this.processMidnightExecution();
    }, {
      scheduled: true,
      timezone: "America/Sao_Paulo"
    });
    
    // Atualizar status a cada 30 minutos durante o dia
    this.statusJob = cron.schedule('*/30 * * * *', async () => {
      await this.updateChallengeStatus();
    }, {
      scheduled: true,
      timezone: "America/Sao_Paulo"
    });
    
    // Lembrete 2 horas antes da meia-noite
    this.reminderJob = cron.schedule('0 22 * * *', async () => {
      console.log('⏰ Enviando lembrete de 2 horas para Bug Hunt...');
      await this.sendReminder();
    }, {
      scheduled: true,
      timezone: "America/Sao_Paulo"
    });
    
    this.isRunning = true;
  }
  
  stop() {
    if (!this.isRunning) return;
    
    this.midnightJob?.stop();
    this.statusJob?.stop();
    this.reminderJob?.stop();
    
    this.isRunning = false;
    console.log('🛑 Bug Hunt Scheduler parado');
  }
  
  async processMidnightExecution() {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Buscar todos os desafios ativos - aqui podemos adicionar lógica de expiração baseada em tempo se necessário
      const expiredChallenges = await prisma.$queryRaw`
        SELECT * FROM bug_hunt_challenges 
        WHERE "endedAt" IS NULL 
        AND "createdAt" <= NOW() - INTERVAL '24 hours'
      `;
      
      for (const challenge of expiredChallenges) {
        await this.executeAndFinishChallenge(challenge, prisma);
      }
      
      // Iniciar novos desafios em guilds que não têm desafios ativos
      await this.startNewChallengesIfNeeded(prisma);
      
      await prisma.$disconnect();
      
    } catch (error) {
      console.error('Erro na execução automática à meia-noite:', error);
    }
  }
  
  async executeAndFinishChallenge(challenge, prisma) {
    try {
      console.log(`🎯 Finalizando Bug Hunt "${challenge.title}" na guild ${challenge.guildId}`);
      
      // Importar o comando bughunt para usar suas funções
      const bugHuntCommand = require('../commands/bughunt');
      
      // Executar o desafio
      const result = await bugHuntCommand.executeChallenge(challenge);
      
      // Buscar participantes
      const participants = await prisma.$queryRaw`
        SELECT DISTINCT "userId", COUNT(*) as modifications 
        FROM bug_hunt_modifications 
        WHERE "challengeId" = ${challenge.id}
        GROUP BY "userId"
      `;
      
      // Distribuir XP
      let xpDistributed = 0;
      if (participants.length > 0) {
        const { giveXP } = require('../utils/xpSystem');
        
        for (const participant of participants) {
          let xpAmount = 10; // XP base
          if (result.success) xpAmount += 50; // Bônus por sucesso
          xpAmount += Math.min(participant.modifications * 5, 25); // Bônus por contribuições
          
          try {
            await giveXP(participant.userId, challenge.guildId, xpAmount);
            xpDistributed += xpAmount;
          } catch (error) {
            console.error('Erro ao dar XP automático:', error);
          }
        }
      }
      
      // Marcar como finalizado
      await prisma.$executeRaw`
        UPDATE bug_hunt_challenges 
        SET "endedAt" = NOW(), success = ${result.success}, "resultMessage" = ${result.message}
        WHERE id = ${challenge.id}
      `;
      
      // Enviar resultado no canal do guild
      await this.sendResultToGuild(challenge, result, participants.length, xpDistributed);
      
    } catch (error) {
      console.error(`Erro ao finalizar desafio ${challenge.id}:`, error);
    }
  }
  
  async startNewChallengesIfNeeded(prisma) {
    try {
      // Buscar todas as guilds que usaram o Bug Hunt
      const guildsWithBugHunt = await prisma.$queryRaw`
        SELECT DISTINCT "guildId" FROM bug_hunt_challenges
      `;
      
      for (const guildData of guildsWithBugHunt) {
        // Verificar se a guild tem desafio ativo
        const activeChallenge = await prisma.$queryRaw`
          SELECT id FROM bug_hunt_challenges 
          WHERE "guildId" = ${guildData.guildId} AND "endedAt" IS NULL
          LIMIT 1
        `;
        
        // Se não tem desafio ativo, criar um novo
        if (activeChallenge.length === 0) {
          await this.startNewChallengeForGuild(guildData.guildId, prisma);
        }
      }
      
    } catch (error) {
      console.error('Erro ao iniciar novos desafios:', error);
    }
  }
  
  async startNewChallengeForGuild(guildId, prisma) {
    try {
      const bugHuntCommand = require('../commands/bughunt');
      const templates = bugHuntCommand.getChallengeTemplates();
      const randomChallenge = templates[Math.floor(Math.random() * templates.length)];
      
      // Deadline para o próximo dia à meia-noite
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 1);
      deadline.setHours(0, 0, 0, 0);
      
      // Encontrar um canal adequado para o desafio
      const guild = this.client.guilds.cache.get(guildId);
      if (!guild) {
        console.error(`Guild ${guildId} não encontrada para criar novo desafio`);
        return;
      }
      
      const channel = guild.channels.cache.find(ch => 
        ch.isTextBased() && 
        (ch.name.includes('geral') || ch.name.includes('bot') || ch.name.includes('comando'))
      ) || guild.systemChannel || guild.channels.cache.find(ch => ch.isTextBased());
      
      if (!channel) {
        console.error(`Nenhum canal adequado encontrado na guild ${guildId}`);
        return;
      }
      
      await prisma.$executeRaw`
        INSERT INTO bug_hunt_challenges (
          "guildId", "channelId", title, description, "buggyCode", "correctCode", 
          hint, category, difficulty, "createdAt"
        ) VALUES (
          ${guildId}, ${channel.id}, ${randomChallenge.title}, ${randomChallenge.description},
          ${randomChallenge.baseCode}, ${randomChallenge.baseCode}, ${randomChallenge.hints?.[0] || null},
          ${'bug-fix'}, ${'medium'}, NOW()
        )
      `;
      
      console.log(`✅ Novo Bug Hunt "${randomChallenge.title}" criado para guild ${guildId} no canal ${channel.name}`);
      
      // Anunciar no canal da guild
      await this.announceNewChallenge(guildId, randomChallenge, deadline, channel.id);
      
    } catch (error) {
      console.error(`Erro ao criar novo desafio para guild ${guildId}:`, error);
    }
  }
  
  async sendResultToGuild(challenge, result, participantCount, xpDistributed) {
    try {
      const guild = this.client.guilds.cache.get(challenge.guildId);
      if (!guild) return;
      
      // Usar o canal onde o desafio foi iniciado, com fallback para canais adequados
      let channel = null;
      if (challenge.channelId) {
        channel = guild.channels.cache.get(challenge.channelId);
      }
      
      // Fallback se o canal original não existir mais
      if (!channel) {
        channel = guild.channels.cache.find(ch => 
          ch.isTextBased() && 
          (ch.name.includes('geral') || ch.name.includes('bot') || ch.name.includes('comando'))
        ) || guild.systemChannel || guild.channels.cache.find(ch => ch.isTextBased());
      }
      
      if (!channel) return;
      
      const embed = {
        color: result.success ? 0x4caf50 : 0xf44336,
        title: `🌙 Bug Hunt "${challenge.title}" - Resultado Automático`,
        description: result.message,
        fields: [
          {
            name: '📊 Estatísticas Finais',
            value: `👥 **${participantCount}** participantes\n🎁 **${xpDistributed}** XP distribuído total\n${result.success ? '🎉' : '💥'} ${result.success ? 'Sucesso!' : 'Falhou'}`,
            inline: false
          }
        ],
        footer: {
          text: '🔄 Um novo desafio será criado automaticamente!'
        },
        timestamp: new Date().toISOString()
      };
      
      await channel.send({ embeds: [embed] });
      
    } catch (error) {
      console.error('Erro ao enviar resultado:', error);
    }
  }
  
  async announceNewChallenge(guildId, challenge, deadline, channelId) {
    try {
      const guild = this.client.guilds.cache.get(guildId);
      if (!guild) return;
      
      // Usar o canal específico fornecido, com fallback para canais adequados
      let channel = null;
      if (channelId) {
        channel = guild.channels.cache.get(channelId);
      }
      
      // Fallback se o canal específico não existir
      if (!channel) {
        channel = guild.channels.cache.find(ch => 
          ch.isTextBased() && 
          (ch.name.includes('geral') || ch.name.includes('bot') || ch.name.includes('comando'))
        ) || guild.systemChannel || guild.channels.cache.find(ch => ch.isTextBased());
      }
      
      if (!channel) return;
      
      const embed = {
        color: 0xff6b6b,
        title: '🚨 NOVO BUG HUNT AUTOMÁTICO!',
        description: `**${challenge.title}**\n${challenge.description}`,
        fields: [
          {
            name: '📝 Código Bugado',
            value: `\`\`\`javascript\n${challenge.baseCode}\`\`\``,
            inline: false
          },
          {
            name: '💡 Dicas',
            value: challenge.hints.join('\n'),
            inline: false
          },
          {
            name: '⏰ Deadline Automática',
            value: `<t:${Math.floor(deadline.getTime() / 1000)}:F>\n\nUse \`l~bughunt fix <linha> <código>\` para participar!`,
            inline: false
          }
        ],
        footer: {
          text: '🤖 Iniciado automaticamente • Trabalhem em equipe!'
        }
      };
      
      await channel.send({ embeds: [embed] });
      
    } catch (error) {
      console.error('Erro ao anunciar novo desafio:', error);
    }
  }
  
  async sendReminder() {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const activeChallenges = await prisma.$queryRaw`
        SELECT * FROM bug_hunt_challenges 
        WHERE "endedAt" IS NULL 
        AND "createdAt" >= NOW() - INTERVAL '22 hours'
        AND "createdAt" <= NOW() - INTERVAL '20 hours'
      `;
      
      for (const challenge of activeChallenges) {
        await this.sendReminderToGuild(challenge);
      }
      
      await prisma.$disconnect();
      
    } catch (error) {
      console.error('Erro ao enviar lembretes:', error);
    }
  }
  
  async sendReminderToGuild(challenge) {
    try {
      const guild = this.client.guilds.cache.get(challenge.guildId);
      if (!guild) return;
      
      const channel = guild.channels.cache.find(ch => 
        ch.isTextBased() && 
        (ch.name.includes('geral') || ch.name.includes('bot') || ch.name.includes('comando'))
      ) || guild.systemChannel || guild.channels.cache.find(ch => ch.isTextBased());
      
      if (!channel) return;
      
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const modCount = await prisma.$queryRaw`
        SELECT COUNT(*) as count FROM bug_hunt_modifications 
        WHERE challenge_id = ${challenge.id}
      `;
      
      const embed = {
        color: 0xffa726,
        title: '⏰ Bug Hunt - Últimas 2 Horas!',
        description: `⚠️ **Atenção!** O Bug Hunt "${challenge.title}" será executado automaticamente à **meia-noite**!`,
        fields: [
          {
            name: '📊 Status Atual',
            value: `🔧 **${parseInt(modCount[0]?.count || 0)}** modificações registradas\n⏰ **2 horas restantes**`,
            inline: false
          },
          {
            name: '🎮 Como Participar',
            value: '`l~bughunt` - Ver desafio atual\n`l~bughunt fix <linha> <código>` - Enviar correção\n`l~bughunt status` - Ver código atual',
            inline: false
          }
        ],
        footer: {
          text: 'É agora ou nunca! Trabalhem em equipe! 🚀'
        }
      };
      
      await channel.send({ embeds: [embed] });
      await prisma.$disconnect();
      
    } catch (error) {
      console.error('Erro ao enviar lembrete para guild:', error);
    }
  }
  
  async updateChallengeStatus() {
    // Esta função pode ser expandida para enviar atualizações periódicas
    // Por enquanto, apenas log para debug
    console.log('🔄 Verificando status dos Bug Hunts...');
  }
}

module.exports = BugHuntScheduler;