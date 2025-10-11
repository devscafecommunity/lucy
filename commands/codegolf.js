// Comando codegolf - PvP Code Golf Minigame (metodologia KISS)
module.exports = {
  name: 'codegolf',
  description: 'Duelo de Code Golf - quem resolver com menos caracteres vence!',
  category: 'games',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      if (!args.length) {
        return this.showMain(message, prisma);
      }
      
      const subcommand = args[0].toLowerCase();
      
      switch (subcommand) {
        case 'challenge':
        case 'desafiar':
          return this.createChallenge(message, args.slice(1), prisma);
        
        case 'accept':
        case 'aceitar':
          return this.acceptChallenge(message, args.slice(1), prisma);
        
        case 'submit':
        case 'enviar':
          return this.submitSolution(message, args.slice(1), prisma);
        
        case 'active':
        case 'ativo':
          return this.showActiveDuels(message, prisma);
        
        case 'ranking':
        case 'rank':
          return this.showRanking(message, prisma);
        
        case 'history':
        case 'historico':
          return this.showHistory(message, prisma);
        
        case 'help':
        case 'ajuda':
          return this.showHelp(message);
        
        default:
          return message.reply('❌ Subcomando inválido. Use `l~codegolf help` para ver os comandos.');
      }
      
    } catch (error) {
      console.log('Erro no comando codegolf:', error.message);
      return message.reply('❌ Erro no sistema de Code Golf.');
    }
  },
  
  async showMain(message, prisma) {
    const userStats = await this.getUserStats(message.author.id, message.guild.id, prisma);
    const activeDuels = await this.getActiveDuelsCount(message.guild.id, prisma);
    
    return message.reply({
      embeds: [{
        title: '⚔️ Code Golf PvP Arena',
        description: '**Duele com código!** Resolva problemas com o menor número de caracteres.\n\n' +
                    '🎯 **Como funciona:**\n' +
                    '• Desafie alguém para um duelo\n' +
                    '• Receba um problema de programação\n' +
                    '• Envie sua solução em JavaScript\n' +
                    '• Quem usar menos caracteres vence!',
        fields: [
          { name: '⚔️ Criar Duelo', value: 'l~codegolf challenge @player', inline: true },
          { name: '🎮 Duelos Ativos', value: `${activeDuels} duelos`, inline: true },
          { name: '🏆 Ranking', value: 'l~codegolf ranking', inline: true },
          { name: '📊 Suas Stats', value: `${userStats.wins}W/${userStats.losses}L`, inline: true },
          { name: '🎯 Pontuação', value: `${userStats.score} pontos`, inline: true },
          { name: '📈 Rank', value: userStats.rank, inline: true }
        ],
        color: 0xff6b00,
        footer: { text: 'Use l~codegolf help para ver todos os comandos' }
      }]
    });
  },
  
  async createChallenge(message, args, prisma) {
    const opponent = message.mentions.users.first();
    if (!opponent) {
      return message.reply('❌ Você precisa mencionar um oponente! Uso: `l~codegolf challenge @player`');
    }
    
    if (opponent.id === message.author.id) {
      return message.reply('❌ Você não pode desafiar a si mesmo!');
    }
    
    if (opponent.bot) {
      return message.reply('❌ Você não pode desafiar bots!');
    }
    
    // Verificar se já existe um duelo pendente entre esses players
    const existingDuel = await prisma.codeGolf.findFirst({
      where: {
        guildId: message.guild.id,
        OR: [
          { 
            challengerId: message.author.id,
            opponentId: opponent.id,
            status: 'pending'
          },
          {
            challengerId: opponent.id,
            opponentId: message.author.id,
            status: 'pending'
          }
        ]
      }
    });
    
    if (existingDuel) {
      return message.reply('❌ Já existe um duelo pendente entre vocês!');
    }
    
    // Gerar problema aleatório
    const problem = this.generateProblem();
    
    // Criar duelo no banco
    const duel = await prisma.codeGolf.create({
      data: {
        guildId: message.guild.id,
        challengerId: message.author.id,
        opponentId: opponent.id,
        problem: JSON.stringify(problem),
        status: 'pending'
      }
    });
    
    await prisma.$disconnect();
    
    return message.reply({
      embeds: [{
        title: '⚔️ Desafio de Code Golf Criado!',
        description: `${message.author.username} desafiou ${opponent.username} para um duelo!`,
        fields: [
          { name: '🎯 Problema', value: problem.title, inline: false },
          { name: '📝 Descrição', value: problem.description, inline: false },
          { name: '💡 Exemplo', value: `Entrada: ${problem.example.input}\nSaída: ${problem.example.output}`, inline: false },
          { name: '⏰ Aceitar', value: `${opponent.username}, use \`l~codegolf accept ${duel.id}\``, inline: false }
        ],
        color: 0x00ff00,
        footer: { text: `Duelo ID: ${duel.id} • O desafiado tem 5 minutos para aceitar` }
      }]
    });
  },
  
  async acceptChallenge(message, args, prisma) {
    const duelId = parseInt(args[0]);
    if (!duelId) {
      return message.reply('❌ Você precisa especificar o ID do duelo! Uso: `l~codegolf accept <ID>`');
    }
    
    const duel = await prisma.codeGolf.findUnique({
      where: { id: duelId }
    });
    
    if (!duel) {
      return message.reply('❌ Duelo não encontrado!');
    }
    
    if (duel.opponentId !== message.author.id) {
      return message.reply('❌ Este duelo não é para você!');
    }
    
    if (duel.status !== 'pending') {
      return message.reply('❌ Este duelo não está mais disponível!');
    }
    
    // Verificar timeout (5 minutos)
    const now = new Date();
    const created = new Date(duel.createdAt);
    const timeDiff = now.getTime() - created.getTime();
    const minutesDiff = timeDiff / (1000 * 60);
    
    if (minutesDiff > 5) {
      await prisma.codeGolf.update({
        where: { id: duelId },
        data: { status: 'expired' }
      });
      
      await prisma.$disconnect();
      return message.reply('❌ Este duelo expirou! (5 minutos limite)');
    }
    
    // Aceitar duelo
    await prisma.codeGolf.update({
      where: { id: duelId },
      data: { 
        status: 'active',
        startedAt: now
      }
    });
    
    await prisma.$disconnect();
    
    const problem = JSON.parse(duel.problem);
    
    return message.reply({
      embeds: [{
        title: '⚔️ Duelo Aceito! Que Comece a Batalha!',
        description: '**O duelo começou!** Ambos os players podem enviar suas soluções.',
        fields: [
          { name: '🎯 Problema', value: problem.title, inline: false },
          { name: '📝 Descrição', value: problem.description, inline: false },
          { name: '💡 Exemplo', value: `Entrada: ${problem.example.input}\nSaída: ${problem.example.output}`, inline: false },
          { name: '📤 Enviar Solução', value: '`l~codegolf submit <ID> <código>`', inline: false },
          { name: '⏱️ Tempo Limite', value: '10 minutos', inline: true },
          { name: '🏆 Vitória', value: 'Menor número de caracteres', inline: true }
        ],
        color: 0xff6b00,
        footer: { text: `Duelo ID: ${duel.id} • Use JavaScript válido!` }
      }]
    });
  },
  
  async submitSolution(message, args, prisma) {
    const duelId = parseInt(args[0]);
    if (!duelId) {
      return message.reply('❌ Uso: `l~codegolf submit <ID> <código>`');
    }
    
    const code = args.slice(1).join(' ');
    if (!code) {
      return message.reply('❌ Você precisa fornecer o código!');
    }
    
    const duel = await prisma.codeGolf.findUnique({
      where: { id: duelId }
    });
    
    if (!duel) {
      return message.reply('❌ Duelo não encontrado!');
    }
    
    if (duel.status !== 'active') {
      return message.reply('❌ Este duelo não está ativo!');
    }
    
    if (duel.challengerId !== message.author.id && duel.opponentId !== message.author.id) {
      return message.reply('❌ Você não está participando deste duelo!');
    }
    
    // Verificar timeout (10 minutos)
    const now = new Date();
    const started = new Date(duel.startedAt);
    const timeDiff = now.getTime() - started.getTime();
    const minutesDiff = timeDiff / (1000 * 60);
    
    if (minutesDiff > 10) {
      await prisma.codeGolf.update({
        where: { id: duelId },
        data: { status: 'expired' }
      });
      
      await prisma.$disconnect();
      return message.reply('❌ Este duelo expirou! (10 minutos limite)');
    }
    
    // Validar e executar código
    const problem = JSON.parse(duel.problem);
    const validation = await this.validateSolution(code, problem);
    
    if (!validation.valid) {
      return message.reply(`❌ Solução inválida: ${validation.error}`);
    }
    
    // Salvar solução
    const isChallenger = duel.challengerId === message.author.id;
    const updateData = isChallenger ? {
      challengerSolution: code,
      challengerLength: code.length,
      challengerSubmittedAt: now
    } : {
      opponentSolution: code,
      opponentLength: code.length,
      opponentSubmittedAt: now
    };
    
    await prisma.codeGolf.update({
      where: { id: duelId },
      data: updateData
    });
    
    // Verificar se ambos enviaram
    const updatedDuel = await prisma.codeGolf.findUnique({
      where: { id: duelId }
    });
    
    if (updatedDuel.challengerSolution && updatedDuel.opponentSolution) {
      // Determinar vencedor
      return this.finalizeDuel(message, updatedDuel, prisma);
    }
    
    await prisma.$disconnect();
    
    return message.reply({
      embeds: [{
        title: '✅ Solução Enviada!',
        description: `Sua solução foi aceita com **${code.length} caracteres**.`,
        fields: [
          { name: '⏳ Status', value: 'Aguardando o oponente...', inline: true },
          { name: '📏 Seu Código', value: `${code.length} caracteres`, inline: true }
        ],
        color: 0x00ff00,
        footer: { text: 'O duelo será finalizado quando ambos enviarem suas soluções' }
      }]
    });
  },
  
  async finalizeDuel(message, duel, prisma) {
    const challengerWins = duel.challengerLength < duel.opponentLength;
    const tie = duel.challengerLength === duel.opponentLength;
    
    let winnerId, loserId, result;
    
    if (tie) {
      result = 'tie';
    } else if (challengerWins) {
      winnerId = duel.challengerId;
      loserId = duel.opponentId;
      result = 'challenger_wins';
    } else {
      winnerId = duel.opponentId;
      loserId = duel.challengerId;
      result = 'opponent_wins';
    }
    
    // Atualizar duelo
    await prisma.codeGolf.update({
      where: { id: duel.id },
      data: {
        status: 'finished',
        result: result,
        finishedAt: new Date()
      }
    });
    
    // Atualizar estatísticas dos players
    if (!tie) {
      await this.updatePlayerStats(winnerId, duel.guildId, true, prisma);
      await this.updatePlayerStats(loserId, duel.guildId, false, prisma);
      
      // Verificar conquistas do vencedor
      try {
        const achievementsModule = require('./achievements');
        const userData = await achievementsModule.getUserCompleteData(winnerId, duel.guildId, prisma);
        const unlockedAchievements = await achievementsModule.checkAchievements(userData);
        
        // Verificar conquistas de Code Golf
        const golfAchievements = unlockedAchievements.filter(a => 
          ['golfer', 'golf_master', 'game_god'].includes(a.id)
        );
        
        if (golfAchievements.length > 0) {
          setTimeout(async () => {
            try {
              const winner = await message.client.users.fetch(winnerId);
              await message.channel.send({
                embeds: [{
                  title: '🏆 Conquista Desbloqueada!',
                  description: `**${winner.username}** desbloqueou: ${golfAchievements[0].emoji} **${golfAchievements[0].name}**`,
                  color: 0xffd700,
                  footer: { text: 'Use l~achievements para ver todas suas conquistas!' }
                }]
              });
              
              await achievementsModule.giveRewards(winnerId, duel.guildId, golfAchievements, prisma);
            } catch (error) {
              console.log('Erro notificando conquista de Code Golf:', error.message);
            }
          }, 2000);
        }
      } catch (error) {
        console.log('Erro verificando conquistas de Code Golf:', error.message);
      }
    }
    
    await prisma.$disconnect();
    
    // Buscar nomes dos usuários
    const challenger = await message.client.users.fetch(duel.challengerId);
    const opponent = await message.client.users.fetch(duel.opponentId);
    
    const problem = JSON.parse(duel.problem);
    
    let resultText, resultColor;
    if (tie) {
      resultText = '🤝 **EMPATE!** Ambos usaram a mesma quantidade de caracteres!';
      resultColor = 0xffff00;
    } else {
      const winner = winnerId === duel.challengerId ? challenger : opponent;
      resultText = `🏆 **${winner.username} VENCEU!**`;
      resultColor = 0x00ff00;
    }
    
    return message.reply({
      embeds: [{
        title: '⚔️ Duelo Finalizado!',
        description: resultText,
        fields: [
          { name: '🎯 Problema', value: problem.title, inline: false },
          { 
            name: `${challenger.username} (Desafiante)`, 
            value: `\`\`\`javascript\n${duel.challengerSolution}\n\`\`\`\n**${duel.challengerLength} caracteres**`, 
            inline: false 
          },
          { 
            name: `${opponent.username} (Oponente)`, 
            value: `\`\`\`javascript\n${duel.opponentSolution}\n\`\`\`\n**${duel.opponentLength} caracteres**`, 
            inline: false 
          }
        ],
        color: resultColor,
        footer: { text: `Duelo ID: ${duel.id} • Use l~codegolf ranking para ver o ranking` }
      }]
    });
  },
  
  async validateSolution(code, problem) {
    try {
      // Verificações de segurança
      const dangerousPatterns = [
        /require\s*\(/,
        /import\s+/,
        /process\./,
        /global\./,
        /console\./,
        /fetch\s*\(/,
        /XMLHttpRequest/,
        /eval\s*\(/,
        /Function\s*\(/,
        /setTimeout/,
        /setInterval/,
        /clearTimeout/,
        /clearInterval/,
        /fs\./,
        /child_process/,
        /os\./,
        /path\./,
        /http\./,
        /https\./,
        /net\./,
        /crypto\./,
        /buffer\./,
        /stream\./,
        /readline/,
        /worker_threads/,
        /cluster/,
        /dgram/,
        /dns/,
        /tls/,
        /zlib/,
        /vm\./,
        /while\s*\(\s*true\s*\)/,
        /for\s*\(\s*;\s*;\s*\)/,
        // Chamada de funções perigosas
        /process.exit\s*\(/,
        /process.kill\s*\(/,
        /process.chdir\s*\(/,
        /process.env/,
        /process.stdout/,
        /process.stdin/,
        /process.stderr/,
        /console.log\s*\(/,
        /console.error\s*\(/,
        /console.warn\s*\(/,
      ];
      
      for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
          return { valid: false, error: 'Código contém operações não permitidas' };
        }
      }
      
      // Criar função para teste
      const testFunction = new Function('input', `return (${code})(input);`);
      
      // Testar com casos de teste do problema
      for (const testCase of problem.testCases) {
        const result = testFunction(testCase.input);
        if (JSON.stringify(result) !== JSON.stringify(testCase.output)) {
          return { valid: false, error: `Falhou no teste: entrada ${JSON.stringify(testCase.input)}` };
        }
      }
      
      return { valid: true };
      
    } catch (error) {
      return { valid: false, error: `Erro de sintaxe: ${error.message}` };
    }
  },
  
  generateProblem() {
    const problems = [
      {
        title: 'Soma de Array',
        description: 'Retorne a soma de todos os números em um array.',
        example: { input: [1, 2, 3, 4], output: 10 },
        testCases: [
          { input: [1, 2, 3, 4], output: 10 },
          { input: [0], output: 0 },
          { input: [-1, 1], output: 0 },
          { input: [5, 5, 5], output: 15 }
        ]
      },
      {
        title: 'Reverter String',
        description: 'Retorne a string invertida.',
        example: { input: 'hello', output: 'olleh' },
        testCases: [
          { input: 'hello', output: 'olleh' },
          { input: 'a', output: 'a' },
          { input: '', output: '' },
          { input: '123', output: '321' }
        ]
      },
      {
        title: 'Número Par',
        description: 'Retorne true se o número for par, false caso contrário.',
        example: { input: 4, output: true },
        testCases: [
          { input: 4, output: true },
          { input: 3, output: false },
          { input: 0, output: true },
          { input: -2, output: true }
        ]
      },
      {
        title: 'Maior Número',
        description: 'Retorne o maior número de um array.',
        example: { input: [1, 5, 3], output: 5 },
        testCases: [
          { input: [1, 5, 3], output: 5 },
          { input: [-1, -5, -3], output: -1 },
          { input: [42], output: 42 },
          { input: [0, 0, 0], output: 0 }
        ]
      },
      {
        title: 'Contar Vogais',
        description: 'Retorne o número de vogais (a,e,i,o,u) em uma string.',
        example: { input: 'hello', output: 2 },
        testCases: [
          { input: 'hello', output: 2 },
          { input: 'xyz', output: 0 },
          { input: 'aeiou', output: 5 },
          { input: 'HELLO', output: 2 }
        ]
      },
      {
        title: 'Fatorial',
        description: 'Retorne o fatorial de um número.',
        example: { input: 5, output: 120 },
        testCases: [
          { input: 5, output: 120 },
          { input: 0, output: 1 },
          { input: 1, output: 1 },
          { input: 3, output: 6 }
        ]
      },
      {
        title: 'Fibonacci',
        description: 'Retorne o n-ésimo número da sequência de Fibonacci.',
        example: { input: 6, output: 8 },
        testCases: [
          { input: 0, output: 0 },
          { input: 1, output: 1 },
          { input: 6, output: 8 },
          { input: 10, output: 55 }
        ]
      },
      {
        title: 'Palíndromo',
        description: 'Retorne true se a string for um palíndromo.',
        example: { input: 'racecar', output: true },
        testCases: [
          { input: 'racecar', output: true },
          { input: 'hello', output: false },
          { input: 'a', output: true },
          { input: '', output: true }
        ]
      }
    ];
    
    return problems[Math.floor(Math.random() * problems.length)];
  },
  
  async showActiveDuels(message, prisma) {
    const duels = await prisma.codeGolf.findMany({
      where: {
        guildId: message.guild.id,
        status: { in: ['pending', 'active'] }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });
    
    await prisma.$disconnect();
    
    if (duels.length === 0) {
      return message.reply({
        embeds: [{
          title: '⚔️ Duelos Ativos',
          description: 'Nenhum duelo ativo no momento!\n\nUse `l~codegolf challenge @player` para criar um duelo.',
          color: 0xffa500
        }]
      });
    }
    
    const duelList = await Promise.all(
      duels.map(async (duel, index) => {
        const challenger = await message.client.users.fetch(duel.challengerId).catch(() => null);
        const opponent = await message.client.users.fetch(duel.opponentId).catch(() => null);
        
        const problem = JSON.parse(duel.problem);
        const status = duel.status === 'pending' ? '⏳ Pendente' : '⚔️ Ativo';
        
        return `**${index + 1}.** ${challenger?.username || 'User'} vs ${opponent?.username || 'User'}\n` +
               `   ${status} • ${problem.title} • ID: ${duel.id}`;
      })
    );
    
    return message.reply({
      embeds: [{
        title: '⚔️ Duelos Ativos',
        description: duelList.join('\n\n'),
        color: 0x00ff00,
        footer: { text: `${duels.length} duelo(s) ativo(s)` }
      }]
    });
  },
  
  async showRanking(message, prisma) {
    const rankings = await prisma.codeGolfStats.findMany({
      where: { guildId: message.guild.id },
      orderBy: { score: 'desc' },
      take: 10
    });
    
    await prisma.$disconnect();
    
    if (rankings.length === 0) {
      return message.reply({
        embeds: [{
          title: '🏆 Ranking Code Golf',
          description: 'Nenhum duelo foi finalizado ainda!\n\nSeja o primeiro a duelar!',
          color: 0xffa500
        }]
      });
    }
    
    const rankingList = await Promise.all(
      rankings.map(async (rank, index) => {
        const user = await message.client.users.fetch(rank.userId).catch(() => null);
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅';
        
        const winRate = rank.totalDuels > 0 ? Math.round((rank.wins / rank.totalDuels) * 100) : 0;
        
        return `${medal} **${index + 1}.** ${user?.username || 'Usuário Desconhecido'}\n` +
               `   ${rank.score} pts • ${rank.wins}W/${rank.losses}L • ${winRate}% WR`;
      })
    );
    
    return message.reply({
      embeds: [{
        title: '🏆 Ranking Code Golf PvP',
        description: rankingList.join('\n\n'),
        fields: [
          { name: '📊 Sistema de Pontos', value: 'Vitória: +10 pts\nDerrota: -3 pts\nEmpate: +1 pt', inline: true }
        ],
        color: 0xffd700,
        footer: { text: `Top ${rankings.length} • Use l~codegolf para duelar!` }
      }]
    });
  },
  
  async showHistory(message, prisma) {
    const user = message.mentions.users.first() || message.author;
    
    const duels = await prisma.codeGolf.findMany({
      where: {
        guildId: message.guild.id,
        OR: [
          { challengerId: user.id },
          { opponentId: user.id }
        ],
        status: 'finished'
      },
      orderBy: { finishedAt: 'desc' },
      take: 10
    });
    
    await prisma.$disconnect();
    
    if (duels.length === 0) {
      return message.reply({
        embeds: [{
          title: `📚 Histórico de ${user.username}`,
          description: 'Nenhum duelo finalizado ainda!',
          color: 0xffa500
        }]
      });
    }
    
    const historyList = await Promise.all(
      duels.map(async (duel, index) => {
        const challenger = await message.client.users.fetch(duel.challengerId).catch(() => null);
        const opponent = await message.client.users.fetch(duel.opponentId).catch(() => null);
        
        const problem = JSON.parse(duel.problem);
        const isChallenger = duel.challengerId === user.id;
        const userLength = isChallenger ? duel.challengerLength : duel.opponentLength;
        const opponentLength = isChallenger ? duel.opponentLength : duel.challengerLength;
        const opponentName = isChallenger ? opponent?.username : challenger?.username;
        
        let result;
        if (duel.result === 'tie') {
          result = '🤝 Empate';
        } else if (
          (duel.result === 'challenger_wins' && isChallenger) || 
          (duel.result === 'opponent_wins' && !isChallenger)
        ) {
          result = '🏆 Vitória';
        } else {
          result = '💀 Derrota';
        }
        
        return `**${index + 1}.** vs ${opponentName || 'User'} • ${result}\n` +
               `   ${problem.title} • ${userLength} vs ${opponentLength} chars`;
      })
    );
    
    return message.reply({
      embeds: [{
        title: `📚 Histórico Code Golf - ${user.username}`,
        description: historyList.join('\n\n'),
        color: 0x9932cc,
        footer: { text: `Últimos ${duels.length} duelos` }
      }]
    });
  },
  
  async showHelp(message) {
    return message.reply({
      embeds: [{
        title: '⚔️ Code Golf PvP - Comandos',
        description: 'Sistema de duelos de programação onde o menor código vence!',
        fields: [
          { name: '⚔️ Duelos', value: '`l~codegolf challenge @player` - Desafiar alguém\n`l~codegolf accept <ID>` - Aceitar duelo\n`l~codegolf submit <ID> <código>` - Enviar solução', inline: false },
          { name: '📊 Informações', value: '`l~codegolf active` - Ver duelos ativos\n`l~codegolf ranking` - Ver ranking\n`l~codegolf history [@user]` - Ver histórico', inline: false },
          { name: '🎮 Como Jogar', value: '1. Desafie alguém\n2. Aguarde aceitar\n3. Resolva o problema\n4. Envie com menos caracteres!', inline: false },
          { name: '🔒 Regras de Segurança', value: 'Apenas JavaScript puro\nSem I/O, APIs ou imports\nSem loops infinitos', inline: false }
        ],
        color: 0x00ff00,
        footer: { text: 'Sistemas de ranking não afeta coins do bot!' }
      }]
    });
  },
  
  async getUserStats(userId, guildId, prisma) {
    let stats = await prisma.codeGolfStats.findUnique({
      where: {
        userId_guildId: { userId, guildId }
      }
    });
    
    if (!stats) {
      stats = { wins: 0, losses: 0, ties: 0, totalDuels: 0, score: 0 };
    }
    
    // Calcular rank
    const betterPlayers = await prisma.codeGolfStats.count({
      where: {
        guildId: guildId,
        score: { gt: stats.score }
      }
    });
    
    return {
      ...stats,
      rank: `#${betterPlayers + 1}`
    };
  },
  
  async getActiveDuelsCount(guildId, prisma) {
    return await prisma.codeGolf.count({
      where: {
        guildId: guildId,
        status: { in: ['pending', 'active'] }
      }
    });
  },
  
  async updatePlayerStats(userId, guildId, won, prisma) {
    const scoreChange = won ? 10 : -3; // +10 para vitória, -3 para derrota
    
    await prisma.codeGolfStats.upsert({
      where: {
        userId_guildId: { userId, guildId }
      },
      update: {
        wins: won ? { increment: 1 } : undefined,
        losses: won ? undefined : { increment: 1 },
        totalDuels: { increment: 1 },
        score: { increment: scoreChange }
      },
      create: {
        userId,
        guildId,
        wins: won ? 1 : 0,
        losses: won ? 0 : 1,
        ties: 0,
        totalDuels: 1,
        score: Math.max(0, scoreChange) // Não deixar score negativo
      }
    });
  }
};