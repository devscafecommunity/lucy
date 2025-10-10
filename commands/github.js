// Comando github para pesquisar repositórios (metodologia KISS)
module.exports = {
  name: 'github',
  description: 'Pesquisar repositórios no GitHub',
  category: 'dev',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      // Verificar se foi fornecido um termo de busca
      if (!args.length) {
        return message.reply({
          embeds: [{
            title: '🔍 GitHub Search',
            description: '**Como usar:**\n' +
                        '`l~github <termo de busca>` - Pesquisar repositórios\n' +
                        '`l~github repo <nome>` - Buscar repositório específico\n' +
                        '`l~github user/<username>/<repo>` - Repositório específico\n\n' +
                        '**Exemplos:**\n' +
                        '`l~github javascript discord bot`\n' +
                        '`l~github repo discord.js`\n' +
                        '`l~github discordjs/discord.js`',
            color: 0x24292e,
            footer: { text: 'Powered by GitHub API' }
          }]
        });
      }

      const query = args.join(' ');
      
      // Verificar se é uma busca de repositório específico
      if (query.includes('/')) {
        return await this.searchSpecificRepo(message, query);
      }
      
      // Verificar se é busca por repo específico
      if (args[0] === 'repo' && args[1]) {
        return await this.searchSpecificRepo(message, args.slice(1).join(' '));
      }

      // Busca geral de repositórios
      return await this.searchRepositories(message, query);

    } catch (error) {
      console.error('Erro no comando github:', error);
      return message.reply({
        embeds: [{
          title: '❌ Erro',
          description: 'Ocorreu um erro ao buscar no GitHub. Tente novamente.',
          color: 0xff0000
        }]
      });
    }
  },

  async searchRepositories(message, query) {
    const searchMsg = await message.reply('🔍 Buscando repositórios...');
    
    try {
      const response = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=5`);
      
      if (!response.ok) {
        throw new Error(`GitHub API Error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.total_count === 0) {
        return searchMsg.edit({
          embeds: [{
            title: '🔍 GitHub Search',
            description: `Nenhum repositório encontrado para: **${query}**`,
            color: 0x24292e
          }]
        });
      }

      const embeds = data.items.slice(0, 3).map((repo, index) => {
        const updatedAt = new Date(repo.updated_at).toLocaleDateString('pt-BR');
        const createdAt = new Date(repo.created_at).toLocaleDateString('pt-BR');
        
        return {
          title: `${index + 1}. ${repo.full_name}`,
          description: repo.description || 'Sem descrição disponível',
          url: repo.html_url,
          color: 0x24292e,
          fields: [
            {
              name: '⭐ Stats',
              value: `**${repo.stargazers_count.toLocaleString()}** stars\n` +
                     `**${repo.forks_count.toLocaleString()}** forks\n` +
                     `**${repo.watchers_count.toLocaleString()}** watchers`,
              inline: true
            },
            {
              name: '📊 Info',
              value: `**Linguagem:** ${repo.language || 'N/A'}\n` +
                     `**Tamanho:** ${(repo.size / 1024).toFixed(1)} MB\n` +
                     `**Licença:** ${repo.license?.name || 'N/A'}`,
              inline: true
            },
            {
              name: '📅 Datas',
              value: `**Criado:** ${createdAt}\n` +
                     `**Atualizado:** ${updatedAt}`,
              inline: true
            }
          ],
          footer: {
            text: `${repo.open_issues_count} issues abertas • ${repo.default_branch} branch`,
            icon_url: repo.owner.avatar_url
          }
        };
      });

      // Adicionar embed de resumo
      embeds.unshift({
        title: '🔍 Resultados da Busca GitHub',
        description: `Encontrados **${data.total_count.toLocaleString()}** repositórios para: **${query}**\n` +
                    `Mostrando os ${Math.min(3, data.items.length)} mais populares:`,
        color: 0x24292e,
        thumbnail: { url: 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png' }
      });

      return searchMsg.edit({ embeds });

    } catch (error) {
      console.error('Erro na busca de repositórios:', error);
      return searchMsg.edit({
        embeds: [{
          title: '❌ Erro na Busca',
          description: 'Erro ao buscar repositórios no GitHub. Tente novamente.',
          color: 0xff0000
        }]
      });
    }
  },

  async searchSpecificRepo(message, repoQuery) {
    const searchMsg = await message.reply('🔍 Buscando repositório...');
    
    try {
      // Limpar a query e tentar diferentes formatos
      let repoPath = repoQuery.trim();
      
      // Se não contém '/', tentar buscar repositórios populares com esse nome
      if (!repoPath.includes('/')) {
        const searchResponse = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(repoPath)}&sort=stars&order=desc&per_page=1`);
        const searchData = await searchResponse.json();
        
        if (searchData.total_count > 0) {
          repoPath = searchData.items[0].full_name;
        } else {
          return searchMsg.edit({
            embeds: [{
              title: '❌ Repositório não encontrado',
              description: `Não foi possível encontrar um repositório com o nome: **${repoQuery}**`,
              color: 0xff0000
            }]
          });
        }
      }

      const response = await fetch(`https://api.github.com/repos/${repoPath}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          return searchMsg.edit({
            embeds: [{
              title: '❌ Repositório não encontrado',
              description: `O repositório **${repoPath}** não foi encontrado.`,
              color: 0xff0000
            }]
          });
        }
        throw new Error(`GitHub API Error: ${response.status}`);
      }
      
      const repo = await response.json();
      
      // Buscar informações adicionais
      const [releases, contributors, languages] = await Promise.allSettled([
        fetch(`https://api.github.com/repos/${repoPath}/releases/latest`).then(r => r.ok ? r.json() : null),
        fetch(`https://api.github.com/repos/${repoPath}/contributors?per_page=5`).then(r => r.ok ? r.json() : null),
        fetch(`https://api.github.com/repos/${repoPath}/languages`).then(r => r.ok ? r.json() : null)
      ]);

      const latestRelease = releases.status === 'fulfilled' ? releases.value : null;
      const topContributors = contributors.status === 'fulfilled' ? contributors.value : null;
      const repoLanguages = languages.status === 'fulfilled' ? languages.value : null;

      const updatedAt = new Date(repo.updated_at).toLocaleDateString('pt-BR');
      const createdAt = new Date(repo.created_at).toLocaleDateString('pt-BR');

      // Processar linguagens
      let languagesText = 'N/A';
      if (repoLanguages) {
        const total = Object.values(repoLanguages).reduce((a, b) => a + b, 0);
        const top3 = Object.entries(repoLanguages)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 3)
          .map(([lang, bytes]) => `${lang} (${((bytes/total)*100).toFixed(1)}%)`)
          .join('\n');
        languagesText = top3 || 'N/A';
      }

      const embed = {
        title: `📁 ${repo.full_name}`,
        description: repo.description || 'Sem descrição disponível',
        url: repo.html_url,
        color: 0x24292e,
        thumbnail: { url: repo.owner.avatar_url },
        fields: [
          {
            name: '⭐ Estatísticas',
            value: `**${repo.stargazers_count.toLocaleString()}** stars\n` +
                   `**${repo.forks_count.toLocaleString()}** forks\n` +
                   `**${repo.watchers_count.toLocaleString()}** watchers\n` +
                   `**${repo.subscribers_count?.toLocaleString() || 'N/A'}** subscribers`,
            inline: true
          },
          {
            name: '📊 Detalhes',
            value: `**Tamanho:** ${(repo.size / 1024).toFixed(1)} MB\n` +
                   `**Issues:** ${repo.open_issues_count} abertas\n` +
                   `**Licença:** ${repo.license?.name || 'N/A'}\n` +
                   `**Branch:** ${repo.default_branch}`,
            inline: true
          },
          {
            name: '🗓️ Timeline',
            value: `**Criado:** ${createdAt}\n` +
                   `**Atualizado:** ${updatedAt}\n` +
                   `**Pushed:** ${new Date(repo.pushed_at).toLocaleDateString('pt-BR')}`,
            inline: true
          },
          {
            name: '💻 Linguagens',
            value: languagesText,
            inline: true
          }
        ]
      };

      // Adicionar informações de release se disponível
      if (latestRelease) {
        embed.fields.push({
          name: '🚀 Última Release',
          value: `**${latestRelease.tag_name}** - ${latestRelease.name || 'Sem nome'}\n` +
                 `${new Date(latestRelease.published_at).toLocaleDateString('pt-BR')}`,
          inline: true
        });
      }

      // Adicionar top contributors se disponível
      if (topContributors && topContributors.length > 0) {
        const contributorsText = topContributors
          .slice(0, 3)
          .map(c => `[${c.login}](${c.html_url}) (${c.contributions})`)
          .join('\n');
        
        embed.fields.push({
          name: '👥 Top Contributors',
          value: contributorsText,
          inline: true
        });
      }

      // Links úteis
      const links = [];
      if (repo.has_issues) links.push(`[Issues](${repo.html_url}/issues)`);
      if (repo.has_wiki) links.push(`[Wiki](${repo.html_url}/wiki)`);
      if (repo.homepage) links.push(`[Site](${repo.homepage})`);
      
      if (links.length > 0) {
        embed.fields.push({
          name: '🔗 Links',
          value: links.join(' • '),
          inline: false
        });
      }

      embed.footer = {
        text: `👤 ${repo.owner.login} • Repositório ${repo.private ? 'Privado' : 'Público'}`,
        icon_url: repo.owner.avatar_url
      };

      return searchMsg.edit({ embeds: [embed] });

    } catch (error) {
      console.error('Erro na busca de repositório específico:', error);
      return searchMsg.edit({
        embeds: [{
          title: '❌ Erro na Busca',
          description: 'Erro ao buscar repositório no GitHub. Verifique o nome e tente novamente.',
          color: 0xff0000
        }]
      });
    }
  }
};