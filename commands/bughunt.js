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
        case 'admin':
          return await this.adminControls(message, args.slice(1), prisma);
        case 'test':
          // Comando oculto para testar execução sem esperar deadline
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
    
    // Calcular tempo restante
    const now = new Date();
    const deadline = new Date(currentChallenge.deadline);
    const timeLeft = deadline - now;
    
    if (timeLeft <= 0) {
      return message.reply('⏰ Desafio expirado! Aguardando execução...');
    }
    
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    // Contar modificações
    const modifications = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM bug_hunt_modifications 
      WHERE challenge_id = ${currentChallenge.id}
    `;
    const modCount = parseInt(modifications[0]?.count || 0);
    
    const embed = {
      color: 0xff6b6b,
      title: '🧠 Bug Hunt — Caça ao Bug!',
      description: `**${currentChallenge.title}**\n${currentChallenge.description}`,
      fields: [
        {
          name: '📝 Código Atual',
          value: `\`\`\`javascript\n${currentChallenge.current_code}\`\`\``,
          inline: false
        },
        {
          name: '💡 Dicas',
          value: currentChallenge.hints.join('\n• '),
          inline: true
        },
        {
          name: '📊 Status',
          value: `⏰ **${hours}h${minutes}m restantes**\n🔧 **${modCount} modificações**\n🎯 **Deadline:** <t:${Math.floor(deadline.getTime() / 1000)}:F>`,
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
    const lastMod = await prisma.$queryRaw`
      SELECT "createdAt" FROM bug_hunt_modifications 
      WHERE "userId" = ${message.author.id} AND "guildId" = ${message.guild.id}
      ORDER BY "createdAt" DESC LIMIT 1
    `;
    
    if (lastMod.length > 0) {
      const lastTime = new Date(lastMod[0].createdAt);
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
    
    // Verificar se o desafio ainda está ativo
    if (new Date() > new Date(currentChallenge.deadline)) {
      return message.reply('❌ Desafio expirado! Aguarde o próximo.');
    }
    
    // Registrar modificação
    await prisma.$executeRaw`
      INSERT INTO bug_hunt_modifications ("challengeId", "userId", "guildId", code, "createdAt")
      VALUES (${currentChallenge.id}, ${message.author.id}, ${message.guild.id}, ${newCode}, NOW())
    `;
    
    // Atualizar código atual do desafio
    await this.updateChallengeCode(currentChallenge, prisma);
    
    return message.reply(`✅ Modificação registrada!\n**Linha ${line}:** \`${newCode}\`\n\n💡 Use \`l~bughunt status\` para ver o código atualizado.`);
  },
  
  async showStatus(message, prisma) {
    const currentChallenge = await this.getCurrentChallenge(prisma);
    
    if (!currentChallenge) {
      return message.reply('❌ Nenhum desafio ativo no momento!');
    }
    
    // Buscar modificações recentes
    const modifications = await prisma.$queryRaw`
      SELECT m.*, 'Usuário' as username FROM bug_hunt_modifications m
      WHERE m."challengeId" = ${currentChallenge.id} AND m."guildId" = ${message.guild.id}
      ORDER BY m."createdAt" DESC LIMIT 10
    `;
    
    const codeLines = currentChallenge.current_code.split('\n');
    const numberedCode = codeLines.map((line, index) => 
      `${(index + 1).toString().padStart(2, ' ')} | ${line}`
    ).join('\n');
    
    let modHistory = '';
    if (modifications.length > 0) {
      modHistory = modifications.slice(0, 5).map(mod => 
        `• **${mod.username || 'Usuário'}** alterou linha ${mod.line_number}`
      ).join('\n');
    } else {
      modHistory = '• Nenhuma modificação ainda';
    }
    
    const embed = {
      color: 0x4ecdc4,
      title: '📊 Status do Bug Hunt',
      fields: [
        {
          name: '📝 Código Atual',
          value: `\`\`\`javascript\n${numberedCode}\`\`\``,
          inline: false
        },
        {
          name: '🔄 Modificações Recentes',
          value: modHistory,
          inline: false
        }
      ],
      footer: {
        text: `Total de modificações: ${modifications.length}`
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async showRanking(message, prisma) {
    // Buscar ranking de participação
    const ranking = await prisma.$queryRaw`
      SELECT m."userId", 'Usuário' as username, COUNT(*) as modifications,
             SUM(CASE WHEN bh.success = true THEN 100 ELSE 0 END) as success_xp
      FROM bug_hunt_modifications m
      LEFT JOIN bug_hunt_challenges bh ON m."challengeId" = bh.id
      WHERE m."guildId" = ${message.guild.id}
      GROUP BY m."userId"
      ORDER BY modifications DESC, success_xp DESC
      LIMIT 10
    `;
    
    if (ranking.length === 0) {
      return message.reply('📊 Ainda não há ranking disponível. Seja o primeiro a participar!');
    }
    
    const rankingText = ranking.map((user, index) => {
      const medals = ['🥇', '🥈', '🥉'];
      const medal = medals[index] || '🏅';
      return `${medal} **${user.username || 'Usuário'}** - ${user.modifications} modificações`;
    }).join('\n');
    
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
    
    await prisma.$executeRaw`
      INSERT INTO bug_hunt_challenges (
        "guildId", "channelId", title, description, "buggyCode", "correctCode", 
        "expectedOutput", hint, category, difficulty, "createdAt"
      ) VALUES (
        ${message.guild.id}, ${message.channel.id}, ${randomChallenge.title}, ${randomChallenge.description},
        ${randomChallenge.baseCode}, ${randomChallenge.baseCode}, ${randomChallenge.expectedOutput},
        ${randomChallenge.hints?.[0] || null}, ${'bug-fix'}, ${'medium'}, NOW()
      )
    `;
    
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
      const result = await this.executeChallenge(challenge);
      
      // Buscar participantes
      const participants = await prisma.$queryRaw`
        SELECT DISTINCT "userId", COUNT(*) as modifications 
        FROM bug_hunt_modifications 
        WHERE "challengeId" = ${challenge.id} AND "guildId" = ${message.guild.id}
        GROUP BY "userId"
      `;
      
      // Distribuir XP baseado no resultado
      let xpDistributed = 0;
      if (participants.length > 0) {
        try {
          const { giveXP } = require('../utils/xpSystem');
          
          for (const participant of participants) {
            let xpAmount = 10; // XP base por participação
            
            if (result.success) {
              xpAmount += 50; // Bônus por sucesso do grupo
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
      await prisma.$executeRaw`
        UPDATE bug_hunt_challenges 
        SET "endedAt" = NOW(), success = ${result.success}, "resultMessage" = ${result.message}
        WHERE id = ${challenge.id}
      `;
      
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
  
  async testExecution(message, prisma) {
    const challenge = await this.getCurrentChallenge(prisma);
    if (!challenge) {
      return message.reply('❌ Nenhum desafio ativo para testar!');
    }
    
    await message.reply('🧪 **Executando teste do código atual...**');
    
    // Executar o desafio
    const result = await this.executeChallenge(challenge);
    
    const embed = {
      color: result.success ? 0x4caf50 : 0xf44336,
      title: '🧪 Teste de Execução',
      description: result.message,
      fields: [
        {
          name: '📝 Código Testado',
          value: `\`\`\`javascript\n${challenge.current_code.substring(0, 500)}${challenge.current_code.length > 500 ? '...' : ''}\`\`\``,
          inline: false
        }
      ],
      footer: {
        text: 'Este é apenas um teste • O desafio continua ativo'
      }
    };
    
    return message.reply({ embeds: [embed] });
  },
  
  async executeChallenge(challenge) {
    try {
      // Para código que usa document (browser), simular ambiente
      if (challenge.current_code.includes('document.addEventListener')) {
        return this.executeChallengeBrowserSimulation(challenge);
      }
      
      const ivm = require('isolated-vm');
      
      // Criar isolate com limite de memória e tempo
      const isolate = new ivm.Isolate({ memoryLimit: 8 });
      const context = await isolate.createContext();
      
      // Preparar código para execução
      let codeToExecute = challenge.current_code;
      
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
  
  async executeChallengeBrowserSimulation(challenge) {
    try {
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
      vm.runInContext(challenge.current_code, context, {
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
      const result = vm.runInContext(challenge.buggyCode || challenge.current_code, context, {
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
  
  async updateChallengeCode(challenge, prisma) {
    // Buscar todas as modificações do desafio
    const modifications = await prisma.$queryRaw`
      SELECT line_number, new_code FROM bug_hunt_modifications 
      WHERE challenge_id = ${challenge.id}
      ORDER BY created_at DESC
    `;
    
    // Aplicar modificações no código base
    let codeLines = challenge.base_code.split('\n');
    
    // Aplicar apenas a modificação mais recente por linha
    const latestByLine = {};
    modifications.forEach(mod => {
      if (!latestByLine[mod.line_number]) {
        latestByLine[mod.line_number] = mod.new_code;
      }
    });
    
    // Aplicar as modificações
    Object.entries(latestByLine).forEach(([line, code]) => {
      const lineIndex = parseInt(line) - 1;
      if (lineIndex >= 0 && lineIndex < codeLines.length) {
        codeLines[lineIndex] = code;
      }
    });
    
    const newCode = codeLines.join('\n');
    
    // Atualizar no banco
    await prisma.$executeRaw`
      UPDATE bug_hunt_challenges 
      SET current_code = ${newCode}
      WHERE id = ${challenge.id}
    `;
  },
  
  async getCurrentChallenge(prisma) {
    const challenges = await prisma.$queryRaw`
      SELECT * FROM bug_hunt_challenges 
      WHERE "endedAt" IS NULL 
      ORDER BY "createdAt" DESC 
      LIMIT 1
    `;
    
    if (challenges.length === 0) return null;
    
    const challenge = challenges[0];
    challenge.hints = JSON.parse(challenge.hints || '[]');
    return challenge;
  },
  
getChallengeTemplates() {
    return [
        {
            title: "Busca Binária Bugada",
            description: "Corrija a função de busca binária para funcionar corretamente.",
            baseCode: `
function binarySearch(arr, target) {
let left = 0;
let right = arr.length;
while (left < right) {
    let mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) {
        return mid;
    } else if (arr[mid] < target) {
        left = mid + 1;
    } else {
        right = mid;
    }
}
return -1;
}
console.log(binarySearch([1,2,3,4,5,6,7,8,9,10], 7));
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
for (let i = 0; < arr.length; i+) {
    if (result.indexOf(arr[i]) = -1) {
        result.push(arr[i]);
}
return arr;
}
console.log(removeDuplictes([1,2,2,3,4,4,5]);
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
for (let i == 0; i < words.length; i+) {
    if (words[i] != "") {
        count+;
}
return count;
}
console.log(countWrds("  Olá   mundo  do  bughunt!  "));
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
function filterEven(arr) {
let result = [];
for (let i = 0 i < arr.length; i++) {
    if (arr[i+1] % 2) {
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
return email.indexOf("@") >= 2 && email.indexOf(".") > 2;
}
console.log(isValidEmail("teste@dominio.com"));
console.log(isValidEmail("invalido@dominio"));
console.log(isValidEmail("@dominio.com"));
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
function recursiveSum(arr) {
if (arr.lengt <= 0) return 0;
return arr[1] + recursiveSum(arr.slice(2));
}
console.log(recusiveSum([1,2,3,4,5]));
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
return (c * 7 / 4) + 32;
}
for (let i == 0; i <= 3; i++) {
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