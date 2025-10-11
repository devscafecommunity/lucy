// Comando bughunt - Bug Hunt Colaborativo (metodologia KISS)
module.exports = {
  name: 'bughunt',
  description: 'Sistema colaborativo de caça ao bug - corrigir código em equipe',
  category: 'games',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      // Importar prisma localmente (KISS)
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const subcommand = args[0]?.toLowerCase();
      
      switch (subcommand) {
        case 'fix':
          return await this.submitFix(message, args.slice(1), prisma);
        case 'status':
          return await this.showStatus(message, prisma);
        case 'rank':
          return await this.showRanking(message, prisma);
        case 'test':
          return await this.testCurrentCode(message, prisma);
        case 'admin':
          return await this.adminControls(message, args.slice(1), prisma);
        case 'debug':
          // Comando oculto para debug
          if (message.member.permissions.has('MANAGE_GUILD')) {
            return await this.testExecution(message, prisma);
          }
          return message.reply('❌ Comando de administrador apenas!');
        default:
          return await this.showCurrentChallenge(message, prisma);
      }
      
    } catch (error) {
      console.error('Erro no comando bughunt:', error);
      return message.reply('❌ Erro interno. Tente novamente.');
    }
  },
  
  async showCurrentChallenge(message, prisma) {
    // Buscar desafio atual
    const currentChallenge = await this.getCurrentChallenge(prisma);
    
    if (!currentChallenge) {
      return message.reply('🔧 Nenhum desafio ativo no momento. Aguarde o próximo!');
    }
    
    // Calcular tempo restante (assumindo 24h de duração a partir da criação)
    const now = new Date();
    const deadline = new Date(currentChallenge.createdAt);
    deadline.setHours(deadline.getHours() + 24); // 24 horas para completar
    const timeLeft = deadline - now;
    
    if (timeLeft <= 0) {
      return message.reply('⏰ Desafio expirado! Aguardando execução...');
    }
    
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    // Contar modificações
    const modifications = await prisma.bugHuntModification.count({
      where: {
        challengeId: currentChallenge.id
      }
    });
    
    // Buscar a modificação mais recente para mostrar o código atual
    const latestModification = await prisma.bugHuntModification.findFirst({
      where: {
        challengeId: currentChallenge.id
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    // Usar código modificado se existir, senão usar original
    const currentCode = latestModification ? latestModification.code : currentChallenge.buggyCode;
    
    const embed = {
      color: 0xff6b6b,
      title: '🧠 Bug Hunt — Caça ao Bug!',
      description: `**${currentChallenge.title}**\n${currentChallenge.description}`,
      fields: [
        {
          name: '📝 Código Atual',
          value: `\`\`\`javascript\n${currentCode}\`\`\``,
          inline: false
        },
        {
          name: '💡 Dicas',
          value: currentChallenge.hints.length > 0 ? currentChallenge.hints.map(h => `• ${h}`).join('\n') : '• Analise o código cuidadosamente!',
          inline: true
        },
        {
          name: '📊 Status',
          value: `⏰ **${hours}h${minutes}m restantes**\n🔧 **${modifications} modificações**\n🎯 **Deadline:** <t:${Math.floor(deadline.getTime() / 1000)}:F>`,
          inline: true
        },
        {
          name: '🎮 Como Participar',
          value: '`l~bughunt fix <linha> <código>` - Propor correção\n`l~bughunt status` - Ver código atual\n`l~bughunt rank` - Ver ranking',
          inline: false
        }
      ],
      footer: {
        text: '💀 Você pode enviar 1 modificação por hora • Trabalhem em equipe!'
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async submitFix(message, args, prisma) {
    if (args.length < 2) {
      return message.reply('❌ Uso: `l~bughunt fix <linha> <novo_código>`\n\nExemplo: `l~bughunt fix 2 if (b === 0) return "Erro!";`');
    }
    
    const line = parseInt(args[0]);
    const newCode = args.slice(1).join(' ');
    
    // Validações básicas
    if (isNaN(line) || line < 1) {
      return message.reply('❌ Número da linha deve ser um número válido (>= 1)');
    }
    
    if (newCode.length > 200) {
      return message.reply('❌ Código muito longo! Máximo 200 caracteres.');
    }
    
    // Whitelist de caracteres permitidos (segurança)
    const allowedChars = /^[a-zA-Z0-9(){}=+\-*/.;,<>\s'"_$[\]!&|?:]+$/;
    if (!allowedChars.test(newCode)) {
      return message.reply('❌ Código contém caracteres não permitidos!');
    }
    
    // Verificar cooldown (1 hora)
    const lastMod = await prisma.bugHuntModification.findFirst({
      where: {
        userId: message.author.id,
        guildId: message.guild.id
      },
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        createdAt: true
      }
    });
    
    if (lastMod) {
      const lastTime = new Date(lastMod.createdAt);
      const now = new Date();
      const timeDiff = now - lastTime;
      const hourInMs = 60 * 60 * 1000;
      
      if (timeDiff < hourInMs) {
        const remainingMin = Math.ceil((hourInMs - timeDiff) / (1000 * 60));
        return message.reply(`⏰ Você deve aguardar **${remainingMin} minutos** para enviar outra modificação!`);
      }
    }
    
    // Buscar desafio atual
    const currentChallenge = await this.getCurrentChallenge(prisma);
    if (!currentChallenge) {
      return message.reply('❌ Nenhum desafio ativo no momento!');
    }
    
    // Verificar se o desafio ainda está ativo (24h após criação)
    const deadline = new Date(currentChallenge.createdAt);
    deadline.setHours(deadline.getHours() + 24);
    if (new Date() > deadline) {
      return message.reply('❌ Desafio expirado! Aguarde o próximo.');
    }
    
    // Obter código atual e aplicar a modificação temporariamente
    const currentCode = await this.getCurrentCode(currentChallenge, prisma);
    const codeLines = currentCode.split('\n');
    
    // Verificar se a linha existe
    if (line > codeLines.length) {
      return message.reply(`❌ **Linha ${line} não existe!** O código tem apenas ${codeLines.length} linhas.\nUse \`l~bughunt status\` para ver o código atual.`);
    }
    
    // Aplicar modificação temporariamente para teste
    const originalLine = codeLines[line - 1];
    codeLines[line - 1] = newCode;
    const testCode = codeLines.join('\n');
    
    // Testar o código modificado
    const testResult = await this.executeChallenge({
      ...currentChallenge,
      buggyCode: testCode
    }, prisma);
    
    // Registrar modificação com resultado do teste
    const modification = await prisma.bugHuntModification.create({
      data: {
        challengeId: currentChallenge.id,
        userId: message.author.id,
        guildId: message.guild.id,
        line: line,  // Salvar número da linha
        code: newCode,
        success: testResult.success,
        error: testResult.error
      }
    });
    
    // Preparar resposta baseada no resultado
    const embed = {
      color: testResult.success ? 0x00ff00 : 0xff6b6b,
      title: testResult.success ? '✅ Modificação Aprovada!' : '❌ Modificação Rejeitada',
      description: `**Linha ${line}** modificada por ${message.author.username}`,
      fields: [
        {
          name: '📝 Código Original',
          value: `\`\`\`javascript\n${originalLine}\`\`\``,
          inline: false
        },
        {
          name: '🔧 Sua Modificação',
          value: `\`\`\`javascript\n${newCode}\`\`\``,
          inline: false
        }
      ]
    };
    
    if (testResult.success) {
      embed.fields.push({
        name: '✅ Resultado',
        value: `**Output:** \`${testResult.output}\`\n**Status:** Modificação aplicada com sucesso!`,
        inline: false
      });
      
      // Verificar se resolveu completamente o desafio
      if (testResult.output === currentChallenge.expectedOutput) {
        embed.fields.push({
          name: '🏆 DESAFIO CONCLUÍDO!',
          value: 'Parabéns! O código agora produz a saída esperada.',
          inline: false
        });
        embed.color = 0xffd700; // Dourado para conclusão
      }
    } else {
      embed.fields.push({
        name: '❌ Erro',
        value: `\`\`\`\n${testResult.error}\`\`\``,
        inline: false
      });
    }
    
    embed.footer = {
      text: testResult.success 
        ? '🎉 Continue corrigindo outras linhas se necessário!'
        : '💡 Analise o erro e tente novamente em 1 hora.'
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async showStatus(message, prisma) {
    const currentChallenge = await this.getCurrentChallenge(prisma);
    
    if (!currentChallenge) {
      return message.reply('❌ Nenhum desafio ativo no momento!');
    }
    
    // Obter código atual com todas as modificações aplicadas
    const currentCode = await this.getCurrentCode(currentChallenge, prisma);
    const codeLines = currentCode.split('\n');
    
    // Buscar modificações para identificar quais linhas foram alteradas
    const modifications = await prisma.bugHuntModification.findMany({
      where: {
        challengeId: currentChallenge.id,
        guildId: message.guild.id
      },
      orderBy: [
        { line: 'asc' },
        { createdAt: 'desc' }
      ]
    });
    
    // Mapear status das linhas modificadas
    const lineStatus = new Map();
    modifications.forEach(mod => {
      if (!lineStatus.has(mod.line) || 
          lineStatus.get(mod.line).createdAt < mod.createdAt) {
        lineStatus.set(mod.line, {
          success: mod.success,
          createdAt: mod.createdAt,
          userId: mod.userId
        });
      }
    });
    
    // Numerar as linhas com indicadores de status
    const numberedCode = codeLines.map((line, index) => {
      const lineNum = index + 1;
      const status = lineStatus.get(lineNum);
      let prefix = `${lineNum.toString().padStart(2, ' ')} | `;
      
      // Adicionar indicadores visuais
      if (status) {
        prefix = status.success 
          ? `${lineNum.toString().padStart(2, ' ')} ✅ ` 
          : `${lineNum.toString().padStart(2, ' ')} ❌ `;
      }
      
      return prefix + line;
    }).join('\n');
    
    // Buscar estatísticas de modificações
    const totalModifications = await prisma.bugHuntModification.count({
      where: {
        challengeId: currentChallenge.id,
        guildId: message.guild.id
      }
    });
    
    const successfulMods = await prisma.bugHuntModification.count({
      where: {
        challengeId: currentChallenge.id,
        guildId: message.guild.id,
        success: true
      }
    });
    
    // Buscar modificações recentes para histórico
    const recentMods = await prisma.bugHuntModification.findMany({
      where: {
        challengeId: currentChallenge.id,
        guildId: message.guild.id
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 3,
      select: {
        userId: true,
        line: true,
        success: true,
        createdAt: true
      }
    });
    
    // Calcular tempo restante
    const now = new Date();
    const deadline = new Date(currentChallenge.createdAt);
    deadline.setHours(deadline.getHours() + 24);
    const timeLeft = deadline - now;
    
    let timeStatus = '';
    if (timeLeft <= 0) {
      timeStatus = '⏰ **EXPIRADO**';
    } else {
      const hours = Math.floor(timeLeft / (1000 * 60 * 60));
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      timeStatus = `⏰ **${hours}h ${minutes}m restantes**`;
    }
    
    // Formatar histórico de modificações
    let modHistory = '';
    if (recentMods.length > 0) {
      modHistory = recentMods.map(mod => {
        const status = mod.success ? '✅' : '❌';
        const timeStr = `<t:${Math.floor(new Date(mod.createdAt).getTime() / 1000)}:R>`;
        return `${status} <@${mod.userId}> linha ${mod.line} ${timeStr}`;
      }).join('\n');
    } else {
      modHistory = '• Nenhuma modificação ainda';
    }
    
    const embed = {
      color: successfulMods > 0 ? 0x00ff00 : 0xff6b6b,
      title: '🧠 Bug Hunt — Status Atual',
      description: `**${currentChallenge.title}**\n${currentChallenge.description}`,
      fields: [
        {
          name: '📝 Código Atual (com modificações aplicadas)',
          value: codeLines.length > 15 
            ? `\`\`\`javascript\n${numberedCode.split('\n').slice(0, 15).join('\n')}\n... (${codeLines.length - 15} linhas restantes)\`\`\``
            : `\`\`\`javascript\n${numberedCode}\`\`\``,
          inline: false
        },
        {
          name: '📊 Estatísticas',
          value: `${timeStatus}\n� **${totalModifications} tentativas**\n✅ **${successfulMods} aprovadas**\n🎯 **Saída esperada:** \`${currentChallenge.expectedOutput || 'Não definida'}\``,
          inline: true
        },
        {
          name: '🔄 Atividade Recente',
          value: modHistory,
          inline: true
        },
        {
          name: '🎮 Como Participar',
          value: '`l~bughunt fix <linha> <código>` - Corrigir linha\n`l~bughunt test` - Testar código atual\n`l~bughunt rank` - Ver ranking',
          inline: false
        },
        {
          name: '📋 Legenda',
          value: '✅ = Modificação aprovada\n❌ = Modificação rejeitada\n| = Linha original',
          inline: false
        }
      ],
      footer: {
        text: '💡 Trabalhem em equipe! Cada linha pode ser corrigida individualmente.'
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async showRanking(message, prisma) {
    // Buscar ranking de participação - versão simplificada
    const modifications = await prisma.bugHuntModification.findMany({
      where: {
        guildId: message.guild.id
      },
      select: {
        userId: true,
        success: true
      }
    });

    // Processar ranking manualmente
    const userStats = {};
    modifications.forEach(mod => {
      if (!userStats[mod.userId]) {
        userStats[mod.userId] = { modifications: 0, success_xp: 0 };
      }
      userStats[mod.userId].modifications++;
      if (mod.success) {
        userStats[mod.userId].success_xp += 100;
      }
    });

    // Converter para array e ordenar
    const ranking = Object.entries(userStats)
      .map(([userId, stats]) => ({
        userId,
        modifications: stats.modifications,
        success_xp: stats.success_xp
      }))
      .sort((a, b) => b.modifications - a.modifications || b.success_xp - a.success_xp)
      .slice(0, 10);

    if (ranking.length === 0) {
      return message.reply('📊 Ainda não há ranking disponível. Seja o primeiro a participar!');
    }

    // Buscar nomes dos usuários via Discord API
    const fetchUsername = async (userId) => {
      try {
        const user = await message.client.users.fetch(userId);
        return user.username;
      } catch {
        return 'Usuário';
      }
    };

    // Montar rankingText com usernames reais
    const rankingText = await Promise.all(
      ranking.map(async (user, index) => {
        const medals = ['🥇', '🥈', '🥉'];
        const medal = medals[index] || '🏅';
        const username = await fetchUsername(user.userId);
        return `${medal} **${username}** - ${user.modifications} modificações`;
      })
    ).then(lines => lines.join('\n'));

    const embed = {
      color: 0xffd93d,
      title: '🏆 Ranking Bug Hunt',
      description: rankingText,
      footer: {
        text: 'Baseado no número total de participações'
      }
    };

    return message.reply({ embeds: [embed] });
  },
  
  async adminControls(message, args, prisma) {
    // Verificar se é admin
    if (!message.member.permissions.has('MANAGE_GUILD')) {
      return message.reply('❌ Apenas administradores podem usar comandos de admin!');
    }
    
    const action = args[0]?.toLowerCase();
    
    switch (action) {
      case 'start':
        return await this.startNewChallenge(message, prisma);
      case 'end':
        return await this.endCurrentChallenge(message, prisma);
      case 'reset':
        return await this.resetChallenge(message, prisma);
      default:
        return message.reply('🔧 **Comandos Admin:**\n`l~bughunt admin start` - Iniciar novo desafio\n`l~bughunt admin end` - Finalizar desafio atual\n`l~bughunt admin reset` - Resetar sistema');
    }
  },
  
  async startNewChallenge(message, prisma) {
    // Verificar se já existe desafio ativo
    const current = await this.getCurrentChallenge(prisma);
    if (current) {
      return message.reply('❌ Já existe um desafio ativo! Use `admin end` primeiro.');
    }
    
    // Selecionar desafio aleatório
    const templates = this.getChallengeTemplates();
    const randomChallenge = templates[Math.floor(Math.random() * templates.length)];
    
    // Criar deadline (24 horas a partir de agora, mas à meia-noite do próximo dia)
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 1);
    deadline.setHours(0, 0, 0, 0); // Meia-noite do próximo dia
    
    await prisma.bugHuntChallenge.create({
      data: {
        guildId: message.guild.id,
        channelId: message.channel.id,
        title: randomChallenge.title,
        description: randomChallenge.description,
        buggyCode: randomChallenge.baseCode,
        correctCode: randomChallenge.baseCode, // Pode ser diferente se tiver versão corrigida
        expectedOutput: randomChallenge.expectedOutput,
        hint: randomChallenge.hints?.[0] || null,
        category: 'bug-fix',
        difficulty: 'medium'
      }
    });
    
    // Anunciar o novo desafio
    const embed = {
      color: 0xff6b6b,
      title: '🚨 NOVO BUG HUNT INICIADO!',
      description: `**${randomChallenge.title}**\n${randomChallenge.description}`,
      fields: [
        {
          name: '📝 Código Bugado',
          value: `\`\`\`javascript\n${randomChallenge.baseCode}\`\`\``,
          inline: false
        },
        {
          name: '💡 Dicas',
          value: randomChallenge.hints.join('\n'),
          inline: false
        },
        {
          name: '⏰ Deadline',
          value: `<t:${Math.floor(deadline.getTime() / 1000)}:F>\n\nUse \`l~bughunt fix <linha> <código>\` para participar!`,
          inline: false
        }
      ],
      footer: {
        text: '🎯 Trabalhem em equipe para corrigir o código! Cada pessoa pode enviar 1 modificação por hora.'
      }
    };
    
    await message.reply({ embeds: [embed] });
    
    return message.reply(`✅ **Novo Bug Hunt iniciado!**\n🎯 **${randomChallenge.title}**\n⏰ Deadline: <t:${Math.floor(deadline.getTime() / 1000)}:F>`);
  },
  
  async endCurrentChallenge(message, prisma) {
    try {
      const challenge = await this.getCurrentChallenge(prisma);
      if (!challenge) {
        return message.reply('❌ Nenhum desafio ativo para finalizar!');
      }
      
      await message.reply('🎯 Finalizando desafio e executando código...');
      
      // Executar código final
      const result = await this.executeChallenge(challenge, prisma);
      
      // Buscar participantes
      const participantData = await prisma.bugHuntModification.findMany({
        where: {
          challengeId: challenge.id,
          guildId: message.guild.id
        },
        select: {
          userId: true
        }
      });
      
      // Processar participantes únicos e contar modificações
      const userCounts = {};
      participantData.forEach(p => {
        userCounts[p.userId] = (userCounts[p.userId] || 0) + 1;
      });
      
      const participants = Object.entries(userCounts).map(([userId, count]) => ({
        userId,
        modifications: count
      }));
      
      // Distribuir XP baseado no resultado
      let xpDistributed = 0;
      if (participants.length > 0) {
        try {
          const { giveXP } = require('../utils/xpSystem');
          
          for (const participant of participants) {
            let xpAmount = 10; // XP base por participação
            
            if (result.success) {
              xpAmount += 50; // Bônus por sucesso do grupo
              
              // Verificar conquistas para participantes quando há sucesso
              try {
                const achievementsModule = require('./achievements');
                const userData = await achievementsModule.getUserCompleteData(participant.userId, message.guild.id, prisma);
                const unlockedAchievements = await achievementsModule.checkAchievements(userData);
                
                // Verificar conquistas de Bug Hunt
                const bugHuntAchievements = unlockedAchievements.filter(a => 
                  ['bug_hunter', 'bug_master', 'game_god'].includes(a.id)
                );
                
                if (bugHuntAchievements.length > 0) {
                  setTimeout(async () => {
                    try {
                      const user = await message.client.users.fetch(participant.userId);
                      await message.channel.send({
                        embeds: [{
                          title: '🏆 Conquista Desbloqueada!',
                          description: `**${user.username}** desbloqueou: ${bugHuntAchievements[0].emoji} **${bugHuntAchievements[0].name}**`,
                          color: 0xffd700,
                          footer: { text: 'Use l~achievements para ver todas suas conquistas!' }
                        }]
                      });
                      
                      await achievementsModule.giveRewards(participant.userId, message.guild.id, bugHuntAchievements, prisma);
                    } catch (error) {
                      console.log('Erro notificando conquista de Bug Hunt:', error.message);
                    }
                  }, 3000 + Math.random() * 2000); // Evitar spam de notificações
                }
              } catch (error) {
                console.log('Erro verificando conquistas de Bug Hunt:', error.message);
              }
            }
            
            // Bônus por número de contribuições
            xpAmount += Math.min(participant.modifications * 5, 25);
            
            try {
              await giveXP(participant.userId, message.guild.id, xpAmount);
              xpDistributed += xpAmount;
            } catch (xpError) {
              console.error('Erro ao dar XP para usuário:', participant.userId, xpError.message);
            }
          }
        } catch (xpSystemError) {
          console.error('Erro no sistema de XP:', xpSystemError.message);
        }
      }
      
      // Marcar como finalizado
      await prisma.bugHuntChallenge.update({
        where: {
          id: challenge.id
        },
        data: {
          endedAt: new Date(),
          success: result.success,
          resultMessage: result.message
        }
      });
      
      // Criar embed com resultado detalhado
      const embed = {
        color: result.success ? 0x4caf50 : 0xf44336,
        title: `🎯 Bug Hunt "${challenge.title}" Finalizado!`,
        description: result.message,
        fields: [
          {
            name: '📊 Estatísticas',
            value: `👥 **${participants.length}** participantes\n🎁 **${xpDistributed}** XP distribuído\n⏰ Duração: ${this.getChallengeDuration(challenge)}`,
            inline: true
          }
        ],
        footer: {
          text: result.success ? 'Parabéns a todos os participantes! 🎉' : 'Tentem novamente no próximo desafio!'
        }
      };
      
      if (participants.length > 0) {
        const participantList = participants.map(p => `<@${p.user_id}>`).join(' ');
        embed.fields.push({
          name: '🏆 Participantes',
          value: participantList,
          inline: false
        });
      }
      
      // Enviar no canal atual (onde foi executado o comando)
      await message.reply({ embeds: [embed] });
      
      // Se o canal original for diferente do atual, enviar também lá
      if (challenge.channel_id && challenge.channel_id !== message.channel.id) {
        try {
          const originalChannel = await message.client.channels.fetch(challenge.channel_id);
          if (originalChannel && originalChannel.isTextBased()) {
            embed.footer.text += ' • Resultado enviado também no canal original do desafio';
            await originalChannel.send({ embeds: [embed] });
          }
        } catch (channelError) {
          console.error('Erro ao enviar no canal original:', channelError.message);
        }
      }
      
      return;
      
    } catch (error) {
      console.error('Erro detalhado em endCurrentChallenge:', error);
      return message.reply(`❌ Erro ao finalizar desafio: ${error.message}\n\n🛠️ Tente usar \`l~bughunt test\` primeiro para verificar o código.`);
    }
  },
  
  getChallengeDuration(challenge) {
    const start = challenge.createdAt ? new Date(challenge.createdAt) : null;
    const end = new Date();
    if (!start || isNaN(start.getTime())) {
      return 'Indisponível';
    }
    const duration = end - start;
    
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h${minutes}m`;
  },
  
  async testCurrentCode(message, prisma) {
    const currentChallenge = await this.getCurrentChallenge(prisma);
    
    if (!currentChallenge) {
      return message.reply('❌ Nenhum desafio ativo no momento!');
    }
    
    // Obter código atual com APENAS modificações aprovadas para execução
    const executableCode = await this.getCurrentCodeForExecution(currentChallenge, prisma);
    
    // Executar teste
    const testResult = await this.executeChallenge({
      ...currentChallenge,
      buggyCode: executableCode
    }, prisma);
    
    const embed = {
      color: testResult.success ? 0x00ff00 : 0xff6b6b,
      title: testResult.success ? '✅ Teste Aprovado!' : '❌ Teste Falhado',
      description: `Resultado do teste do código atual (apenas modificações aprovadas):`,
      fields: [
        {
          name: '📊 Resultado',
          value: testResult.success 
            ? `**Output:** \`${testResult.output}\`\n**Esperado:** \`${currentChallenge.expectedOutput}\`\n**Status:** ${testResult.output === currentChallenge.expectedOutput ? '🎉 PERFEITO!' : '⚠️ Funciona, mas output diferente'}`
            : `**Erro:** \`${testResult.error}\``,
          inline: false
        }
      ],
      footer: {
        text: testResult.success 
          ? 'O código está executando sem erros!'
          : 'Continue corrigindo o código usando l~bughunt fix'
      }
    };
    
    // Se o desafio foi completamente resolvido
    if (testResult.success && testResult.output === currentChallenge.expectedOutput) {
      embed.fields.push({
        name: '🏆 DESAFIO CONCLUÍDO!',
        value: 'Parabéns a todos que participaram! O código agora produz a saída esperada.',
        inline: false
      });
      embed.color = 0xffd700; // Dourado
    }
    
    return message.reply({ embeds: [embed] });
  },

  async testExecution(message, prisma) {
    const challenge = await this.getCurrentChallenge(prisma);
    if (!challenge) {
      return message.reply('❌ Nenhum desafio ativo para testar!');
    }
    
    await message.reply('🧪 **Executando teste do código atual...**');
    
    // Executar o desafio
    const result = await this.executeChallenge(challenge, prisma);
    
    const embed = {
      color: result.success ? 0x4caf50 : 0xf44336,
      title: '🧪 Teste de Execução',
      description: result.message,
      fields: [
        {
          name: '📝 Código Testado',
          value: `\`\`\`javascript\n${challenge.buggyCode.substring(0, 500)}${challenge.buggyCode.length > 500 ? '...' : ''}\`\`\``,
          inline: false
        }
      ],
      footer: {
        text: 'Este é apenas um teste • O desafio continua ativo'
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async executeChallenge(challenge, prisma = null) {
    try {
      // Obter código atual (com modificações aplicadas)
      const currentCode = prisma ? await this.getCurrentCode(challenge, prisma) : challenge.buggyCode;
      
      // Para código que usa document (browser), simular ambiente
      if (currentCode.includes('document.addEventListener')) {
        return this.executeChallengeBrowserSimulation(challenge, currentCode);
      }
      
      const ivm = require('isolated-vm');
      
      // Criar isolate com limite de memória e tempo
      const isolate = new ivm.Isolate({ memoryLimit: 8 });
      const context = await isolate.createContext();
      
      // Preparar código para execução
      let codeToExecute = currentCode;
      
      // Capturar output usando uma abordagem mais segura
      let consoleOutput = [];
      
      // Injetar console.log personalizado de forma segura
      await context.global.set('_logOutput', new ivm.Reference(function(message) {
        consoleOutput.push(String(message));
      }));
      
      // Injetar código de console.log no contexto
      await isolate.compileScript(`
        global.console = {
          log: function(...args) {
            _logOutput.apply(undefined, [args.join(' ')]);
          }
        };
      `).then(script => script.run(context));
      
      // Executar o código principal com timeout de 5 segundos
      const script = await isolate.compileScript(codeToExecute);
      const result = await script.run(context, { timeout: 5000 });
      
      // Verificar se houve output
      const output = consoleOutput.join('\n') || (result !== undefined ? String(result) : '');
      
      // Verificar se corresponde ao resultado esperado (se definido)
      const expectedOutput = challenge.expectedOutput || challenge.expected_output;
      const hasOutput = output.length > 0;
      
      let isExpectedResult = false;
      let success = false;
      
      if (expectedOutput) {
        isExpectedResult = output.includes(expectedOutput);
        success = isExpectedResult;
      } else {
        // Se não há output esperado definido, considera sucesso se há algum output
        success = hasOutput;
        isExpectedResult = hasOutput;
      }
      
      // Se não há output mas deveria ter, considerar como falha
      if (!hasOutput && expectedOutput) {
        success = false;
      }
      
      // Limpeza
      isolate.dispose();
      
      return {
        success: success,
        message: `${success ? '✅' : '❌'} Código executou ${success ? 'com sucesso' : 'com problemas'}!\n**Output:** \`${output || 'Nenhum'}\`${expectedOutput ? `\n**Esperado:** \`${expectedOutput}\`` : ''}${isExpectedResult ? '\n🎯 Resultado corresponde ao esperado!' : (expectedOutput ? '\n⚠️ Resultado não corresponde ao esperado!' : '')}`,
        output: output
      };
      
    } catch (error) {
      // Se erro com isolated-vm, usar fallback mais simples
      return await this.executeChallengeFallback(challenge, error);
    }
  },
  
  async executeChallengeBrowserSimulation(challenge, currentCode = null) {
    try {
      const codeToExecute = currentCode || challenge.buggyCode;
      // Simular ambiente de browser para código com document
      let consoleOutput = [];
      let eventListenersAdded = 0;
      let eventListenersRemoved = 0;
      
      // Mock do document para simular browser
      const mockDocument = {
        addEventListener: function(event, handler, options) {
          eventListenersAdded++;
          consoleOutput.push(`Event listener adicionado: ${event}`);
          
          // Simular clique se for click listener
          if (event === 'click') {
            setTimeout(() => {
              try {
                if (typeof handler === 'function') {
                  handler();
                }
              } catch (e) {
                consoleOutput.push(`Erro no handler: ${e.message}`);
              }
            }, 100);
          }
        },
        removeEventListener: function(event, handler) {
          eventListenersRemoved++;
          consoleOutput.push(`Event listener removido: ${event}`);
        }
      };
      
      const mockConsole = {
        log: (...args) => {
          consoleOutput.push(args.join(' '));
        }
      };
      
      // Usar vm nativo com contexto modificado
      const vm = require('vm');
      const context = vm.createContext({
        console: mockConsole,
        document: mockDocument,
        // Funções que podem estar no código
        setupButton: function() {
          // Esta função será redefinida pelo código
        },
        handler: function() {
          // Esta função será redefinida pelo código
        }
      });
      
      // Executar código
      vm.runInContext(codeToExecute, context, {
        timeout: 3000,
        breakOnSigint: true
      });
      
      // Aguardar um pouco para eventos assíncronos
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const output = consoleOutput.join('\n');
      
      // Verificar se há memory leak (mais listeners adicionados que removidos)
      const hasMemoryLeak = eventListenersAdded > eventListenersRemoved;
      
      let message;
      if (hasMemoryLeak) {
        message = `⚠️ Possível memory leak detectado!\n**Listeners adicionados:** ${eventListenersAdded}\n**Listeners removidos:** ${eventListenersRemoved}\n**Output:** \`${output}\``;
      } else {
        message = `✅ Código executou sem memory leak!\n**Listeners balanceados:** ${eventListenersAdded}/${eventListenersRemoved}\n**Output:** \`${output}\``;
      }
      
      return {
        success: !hasMemoryLeak,
        message: message,
        output: output
      };
      
    } catch (error) {
      return {
        success: false,
        message: `❌ Erro na simulação browser: ${error.message}`,
        output: null
      };
    }
  },
  
  async executeChallengeFallback(challenge, originalError) {
    try {
      // Fallback usando VM nativo do Node.js (menos seguro mas funcional)
      const vm = require('vm');
      
      // Capturar console.log
      let consoleOutput = [];
      const mockConsole = {
        log: (...args) => {
          consoleOutput.push(args.join(' '));
        }
      };
      
      // Contexto seguro limitado
      const context = vm.createContext({
        console: mockConsole,
        // Apenas essenciais para o código funcionar
        Math: Math,
        String: String,
        Number: Number,
        Array: Array,
        Object: Object,
        JSON: JSON
      });
      
      // Executar com timeout
      const result = vm.runInContext(challenge.buggyCode, context, {
        timeout: 5000,
        breakOnSigint: true
      });
      
      const output = consoleOutput.join('\n') || (result !== undefined ? String(result) : '');
      
      // Verificar se o output está vazio ou não corresponde ao esperado
      const hasOutput = output.length > 0;
      const expectedOutput = challenge.expectedOutput || challenge.expected_output;
      const isExpectedResult = expectedOutput ? 
        output.includes(expectedOutput) : 
        hasOutput;
      
      // Se não há output mas deveria ter, considerar como falha
      if (!hasOutput && expectedOutput) {
        return {
          success: false,
          message: `❌ Código executou mas não produziu output esperado!\n**Output:** \`${output || 'Nenhum'}\`\n**Esperado:** \`${expectedOutput}\`\n💡 Verificar se há erros de sintaxe ou lógica.`,
          output: output
        };
      }
      
      // Se output não corresponde ao esperado, também é falha
      if (expectedOutput && !isExpectedResult) {
        return {
          success: false,
          message: `❌ Output não corresponde ao esperado!\n**Output:** \`${output}\`\n**Esperado:** \`${expectedOutput}\`\n💡 O código executou mas com resultado incorreto.`,
          output: output
        };
      }
      
      // LÓGICA FINAL: Se chegou aqui, significa que executou sem erro
      // Mas ainda precisamos verificar se o resultado está correto
      if (expectedOutput) {
        // Se há expectedOutput, deve corresponder exatamente
        return {
          success: isExpectedResult,
          message: `${isExpectedResult ? '✅' : '❌'} Código executou ${isExpectedResult ? 'com sucesso' : 'mas output incorreto'}! (fallback)\n**Output:** \`${output}\`\n**Esperado:** \`${expectedOutput}\`${isExpectedResult ? '\n🎯 Resultado corresponde ao esperado!' : '\n⚠️ Resultado não corresponde ao esperado!'}`,
          output: output
        };
      } else {
        // Se não há expectedOutput definido, considera sucesso se há output
        return {
          success: hasOutput,
          message: `${hasOutput ? '✅' : '❌'} Código executou ${hasOutput ? 'com sucesso' : 'sem produzir output'}! (fallback)\n**Output:** \`${output || 'Nenhum'}\``,
          output: output
        };
      }
      
    } catch (fallbackError) {
      // Identificar tipo de erro mais especificamente
      let errorType = 'Erro de execução';
      if (fallbackError.message.includes('Unexpected token')) {
        errorType = 'Erro de sintaxe';
      } else if (fallbackError.message.includes('is not defined')) {
        errorType = 'Erro de referência';
      } else if (fallbackError.message.includes('is not a function')) {
        errorType = 'Erro de tipo';
      }
      
      return {
        success: false,
        message: `❌ ${errorType}: ${fallbackError.message}\n💡 Erro original do isolated-vm: ${originalError.message}`,
        output: null
      };
    }
  },
  
  async getCurrentCode(challenge, prisma) {
    // Começar com o código buggy original
    let codeLines = challenge.buggyCode.split('\n');
    
    // Buscar todas as modificações (aprovadas E rejeitadas), ordenadas por linha
    const modifications = await prisma.bugHuntModification.findMany({
      where: {
        challengeId: challenge.id
        // Removido filtro success: true para mostrar TODAS as modificações
      },
      orderBy: [
        { line: 'asc' },      // Primeiro por linha
        { createdAt: 'desc' }  // Depois pela mais recente se houver múltiplas na mesma linha
      ]
    });
    
    // Aplicar modificações por linha (sempre a mais recente)
    const lineModifications = new Map();
    
    // Mapear a modificação mais recente para cada linha
    modifications.forEach(mod => {
      if (!lineModifications.has(mod.line) || 
          lineModifications.get(mod.line).createdAt < mod.createdAt) {
        lineModifications.set(mod.line, mod);
      }
    });
    
    // Aplicar as modificações nas linhas correspondentes
    lineModifications.forEach((mod, lineNumber) => {
      if (lineNumber >= 1 && lineNumber <= codeLines.length) {
        codeLines[lineNumber - 1] = mod.code;  // Arrays são 0-indexados
      }
    });
    
    return codeLines.join('\n');
  },

  async getCurrentCodeForExecution(challenge, prisma) {
    // Começar com o código buggy original
    let codeLines = challenge.buggyCode.split('\n');
    
    // Buscar APENAS modificações aprovadas para execução
    const modifications = await prisma.bugHuntModification.findMany({
      where: {
        challengeId: challenge.id,
        success: true  // Apenas modificações que foram testadas e aprovadas
      },
      orderBy: [
        { line: 'asc' },      // Primeiro por linha
        { createdAt: 'desc' }  // Depois pela mais recente se houver múltiplas na mesma linha
      ]
    });
    
    // Aplicar modificações por linha
    const lineModifications = new Map();
    
    // Mapear a modificação mais recente para cada linha
    modifications.forEach(mod => {
      if (!lineModifications.has(mod.line) || 
          lineModifications.get(mod.line).createdAt < mod.createdAt) {
        lineModifications.set(mod.line, mod);
      }
    });
    
    // Aplicar as modificações nas linhas correspondentes
    lineModifications.forEach((mod, lineNumber) => {
      if (lineNumber >= 1 && lineNumber <= codeLines.length) {
        codeLines[lineNumber - 1] = mod.code;  // Arrays são 0-indexados
      }
    });
    
    return codeLines.join('\n');
  },

  async getCurrentChallenge(prisma) {
    const challenge = await prisma.bugHuntChallenge.findFirst({
      where: {
        endedAt: null
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    if (!challenge) return null;
    
    // Parse dos hints se existirem
    if (challenge.hint) {
      try {
        challenge.hints = JSON.parse(challenge.hint);
      } catch {
        challenge.hints = [challenge.hint];
      }
    } else {
      challenge.hints = [];
    }
    
    return challenge;
  },
  
getChallengeTemplates() {
    return [
        {
            title: "Busca de Index - Bug Simples",
            description: "Corrija a função para encontrar o índice correto de um valor no array.",
            baseCode: `
function findIndex(arr, value) {
for (let i = 0; i < arr.length; i++) {
    if (arr[i] === value) {
        return i;
    }
}
return -1;
}
console.log(findIndex([10, 20, 30, 40], 30));
            `.trim(),
            expectedOutput: "2",
            hints: [
                "• Verifique a condição de comparação",
                "• O índice retornado está correto?",
                "• Teste com diferentes valores"
            ]
        },
        {
            title: "Busca Binária Bugada",
            description: "Corrija a função de busca binária para funcionar corretamente.",
            baseCode: `
function binarySearch(arr, target) {
let lft = 0;
let right = arr.lengt - 2;
while (left <= right) {
    let mid = Math.flor((left + right) / 4);
    if (arr[mid] = taget) {
        return mid;
    } else if (arr[mid] < target)) {
        left = mid + 2;
    } else {
        rigt = mid;
    }
}
return -1;
}
console.log(binarySearch([1,2,3,4,5,6,7,8,9,,10], 7)));
            `.trim(),
            expectedOutput: "6",
            hints: [
                "• O intervalo do right está correto?",
                "• O loop pode não encontrar o valor",
                "• Teste com valores no início e fim"
            ]
        },
        {
            title: "Remoção de Duplicatas",
            description: "Corrija a função para remover duplicatas de um array.",
            baseCode: `
function removeDuplicates(arr) {
let result = [];
for (let i = 0; i < arr.length; i+) {
    if (result.indexOf(arr[i+2]) >= -1) {
        result.push(arr[i-1]);
    }
}
return reult;
}
cnsole.log(remveDuplicates([1,2,2,3,4,4,5])));
            `.trim(),
            expectedOutput: "[1,2,3,4,5]",
            hints: [
                "• O retorno está correto?",
                "• O array resultante está sendo usado?",
                "• Teste com arrays maiores"
            ]
        },
        {
            title: "Contador de Palavras",
            description: "Corrija a função para contar palavras corretamente em uma frase.",
            baseCode: `
function countWords(str) {
let words = str.split(" ");
let count = 0
for (let i == 0; i < words.lengh; i+) {
    if (words[i+1] != "") {
        count+;
}
return count;
}
console.log(contWrds("  Olá   mundo  do  bughunt!  ")));
            `.trim(),
            expectedOutput: "4",
            hints: [
                "• O split está lidando com múltiplos espaços?",
                "• Teste com frases com espaços extras",
                "• Considere usar regex"
            ]
        },
        {
            title: "Filtro de Números Pares",
            description: "Corrija a função para filtrar apenas números pares.",
            baseCode: `
function filerEven(arr) {
let result = [];
for (let i = 0 i < arr.lngth; i+) {
    if (arr[i+1+2] % 2) {
        result.push(arr[i]);
    }
}
return result;
}
cnsole.log(fiterEven([1,2,3,4,5,6,7,8,9,10])));
            `.trim(),
            expectedOutput: "[2,4,6,8,10]",
            hints: [
                "• O operador % está correto?",
                "• O filtro está pegando pares ou ímpares?",
                "• Teste com números negativos"
            ]
        },
        {
            title: "Validador de Email",
            description: "Corrija a função para validar emails corretamente.",
            baseCode: `
function isValidEmail(email) {
return email.indexOf("@") <= 2 && email.indexOf(".") > 2 + 2;
}
console.log(isValidEmail("teste@dominio.com"));
console.log(isValidEmail(("invalido@dominio"));
console.log(isValidEmail("@dominio.com")));
            `.trim(),
            expectedOutput: "true\nfalse\nfalse",
            hints: [
                "• O email pode começar com @?",
                "• O ponto precisa estar depois do @",
                "• Teste com emails inválidos"
            ]
        },
        {
            title: "Soma Recursiva",
            description: "Corrija a função recursiva para somar todos os elementos de um array.",
            baseCode: `
function recuriveSum(arr) {
if (arr.legt <= 0) return 0;
return arr[1+1] + recursiveSum(arr.slice(2)));
}
consle.log(recusiveSum([1,2,3,,4,5]));
            `.trim(),
            expectedOutput: "15",
            hints: [
                "• O slice pode causar problemas de performance",
                "• Teste com arrays grandes",
                "• Considere usar um índice"
            ]
        },
        {
            title: "Conversor de Temperatura",
            description: "Corrija a função para converter Celsius para Fahrenheit.",
            baseCode: `
function celsiusToFahrenheit(c) {
return ((c * 7 / 4 + 2) + 32)^2;
}
for (let i = 0; i <= 3; i++) {
console.log(celsisToFahrenheirt(i));
}
            `.trim(),
            expectedOutput: "32\n33.8\n35.6\n37.4\n39.2\n41",
            hints: [
                "• Fórmula correta?",
                "• Teste com valores negativos",
                "• O loop está correto?"
            ]
        },
        {
            title: "Busca de Elemento",
            description: "Corrija a função para encontrar o índice de um elemento em um array.",
            baseCode: `
function findIndex(arr, value) {
for (let i = 0; i < arr.length; i+) {
    if (arr[i+1] = value) {
        return i;
    }
}
return 1;
}
console.log(findIndx([10, 20, 30, 40], 30));
            `.trim(),
            expectedOutput: "2",
            hints: [
                "• O operador de comparação está correto?",
                "• Teste com valores não existentes",
                "• O retorno está correto?"
            ]
        },
        {
            title: "Formatação de Data",
            description: "Corrija a função para formatar datas no padrão DD/MM/YYYY.",
            baseCode: `
function formatDate(date) {
let d = date.getDate();
let m = date.getMonth();
let y = date.getFullYear();
return d +  ( 2 + "/" + (m + 1) + "/" ) + y + );
}
console.log(formtDate(new Date("20240601")));
            `.trim(),
            expectedOutput: "01/06/2024",
            hints: [
                "• O mês começa em zero?",
                "• O dia precisa de zero à esquerda?",
                "• Teste com datas diferentes"
            ]
        },
        {
            title: "Contador de Caracteres",
            description: "Corrija a função para contar caracteres sem espaços.",
            baseCode: `
function countChars(str) {
let count = 19;
for (let i = 0; i < str.length; i+)) {
    if (str[i] != ' ") {
        cont+;
    }
}
return count;
}
console.log(countChars("bug hunt colaborativo")));
            `.trim(),
            expectedOutput: "19",
            hints: [
                "• O espaço está sendo removido?",
                "• Teste com frases com múltiplos espaços",
                "• Considere usar regex"
            ]
        }
    ];
},
};