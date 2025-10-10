// Comando stackoverflow para pesquisar no Stack Overflow (metodologia KISS)
module.exports = {
  name: 'stackoverflow',
  description: 'Pesquisar perguntas e respostas no Stack Overflow',
  category: 'dev',
  adminOnly: false,
  
  async execute(message, args) {
    try {
      // Verificar se foi fornecido um termo de busca
      if (!args.length) {
        return message.reply({
          embeds: [{
            title: '🔍 Stack Overflow Search',
            description: '**Como usar:**\n' +
                        '`l~stackoverflow <termo de busca>` - Pesquisar perguntas\n' +
                        '`l~stackoverflow tag:<tag> <termo>` - Filtrar por tag\n' +
                        '`l~stackoverflow answered <termo>` - Apenas com respostas aceitas\n\n' +
                        '**Exemplos:**\n' +
                        '`l~stackoverflow python remove duplicates list`\n' +
                        '`l~stackoverflow tag:javascript async await`\n' +
                        '`l~stackoverflow answered react hooks`',
            color: 0xf48024,
            thumbnail: { url: 'https://cdn.sstatic.net/Sites/stackoverflow/Img/apple-touch-icon.png' },
            footer: { text: 'Powered by Stack Overflow API' }
          }]
        });
      }

      const query = args.join(' ');
      
      // Verificar se é uma busca com filtros específicos
      if (query.startsWith('tag:')) {
        return await this.searchByTag(message, query);
      }
      
      if (query.startsWith('answered ')) {
        return await this.searchAnswered(message, query.replace('answered ', ''));
      }

      // Busca geral
      return await this.searchQuestions(message, query);

    } catch (error) {
      console.error('Erro no comando stackoverflow:', error);
      return message.reply({
        embeds: [{
          title: '❌ Erro',
          description: 'Ocorreu um erro ao buscar no Stack Overflow. Tente novamente.',
          color: 0xff0000
        }]
      });
    }
  },

  async searchQuestions(message, query) {
    const searchMsg = await message.reply('🔍 Buscando no Stack Overflow...');
    
    try {
      const encodedQuery = encodeURIComponent(query);
      const url = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodedQuery}&site=stackoverflow&pagesize=5&filter=withbody`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Stack Overflow API Error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        return searchMsg.edit({
          embeds: [{
            title: '🔍 Stack Overflow Search',
            description: `Nenhuma pergunta encontrada para: **${query}**\n\nTente usar termos mais específicos ou em inglês.`,
            color: 0xf48024
          }]
        });
      }

      const embeds = await this.formatQuestions(data.items.slice(0, 3), query);
      return searchMsg.edit({ embeds });

    } catch (error) {
      console.error('Erro na busca do Stack Overflow:', error);
      return searchMsg.edit({
        embeds: [{
          title: '❌ Erro na Busca',
          description: 'Erro ao buscar no Stack Overflow. Tente novamente.',
          color: 0xff0000
        }]
      });
    }
  },

  async searchByTag(message, query) {
    const searchMsg = await message.reply('🔍 Buscando por tag...');
    
    try {
      // Extrair tag e termo
      const tagMatch = query.match(/tag:(\w+)\s*(.*)/);
      if (!tagMatch) {
        return searchMsg.edit('❌ Formato inválido. Use: `tag:javascript async await`');
      }
      
      const tag = tagMatch[1];
      const searchTerm = tagMatch[2].trim();
      
      let url = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&tagged=${tag}&site=stackoverflow&pagesize=5&filter=withbody`;
      
      if (searchTerm) {
        url += `&q=${encodeURIComponent(searchTerm)}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        return searchMsg.edit({
          embeds: [{
            title: '🏷️ Busca por Tag',
            description: `Nenhuma pergunta encontrada para a tag **${tag}** ${searchTerm ? `com termo **${searchTerm}**` : ''}`,
            color: 0xf48024
          }]
        });
      }

      const embeds = await this.formatQuestions(data.items.slice(0, 3), `tag:${tag} ${searchTerm}`.trim());
      return searchMsg.edit({ embeds });

    } catch (error) {
      console.error('Erro na busca por tag:', error);
      return searchMsg.edit({
        embeds: [{
          title: '❌ Erro na Busca',
          description: 'Erro ao buscar por tag no Stack Overflow.',
          color: 0xff0000
        }]
      });
    }
  },

  async searchAnswered(message, query) {
    const searchMsg = await message.reply('🔍 Buscando perguntas com respostas aceitas...');
    
    try {
      const encodedQuery = encodeURIComponent(query);
      const url = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodedQuery}&accepted=True&site=stackoverflow&pagesize=5&filter=withbody`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        return searchMsg.edit({
          embeds: [{
            title: '✅ Busca com Respostas Aceitas',
            description: `Nenhuma pergunta com resposta aceita encontrada para: **${query}**`,
            color: 0xf48024
          }]
        });
      }

      const embeds = await this.formatQuestions(data.items.slice(0, 3), query, true);
      return searchMsg.edit({ embeds });

    } catch (error) {
      console.error('Erro na busca com respostas aceitas:', error);
      return searchMsg.edit({
        embeds: [{
          title: '❌ Erro na Busca',
          description: 'Erro ao buscar perguntas com respostas aceitas.',
          color: 0xff0000
        }]
      });
    }
  },

  async formatQuestions(questions, query, answeredOnly = false) {
    const embeds = [];
    
    // Embed de resumo
    embeds.push({
      title: `🔍 Stack Overflow - ${answeredOnly ? 'Respostas Aceitas' : 'Resultados'}`,
      description: `Resultados para: **${query}**\n` +
                  `Mostrando ${questions.length} pergunta(s) mais relevante(s):`,
      color: 0xf48024,
      thumbnail: { url: 'https://cdn.sstatic.net/Sites/stackoverflow/Img/apple-touch-icon.png' }
    });

    // Embeds das perguntas
    questions.forEach((question, index) => {
      const createdAt = new Date(question.creation_date * 1000).toLocaleDateString('pt-BR');
      const lastActivity = new Date(question.last_activity_date * 1000).toLocaleDateString('pt-BR');
      
      // Limitar o corpo da pergunta para não sobrecarregar
      let body = this.stripHtml(question.body || '');
      if (body.length > 200) {
        body = body.substring(0, 200) + '...';
      }
      
      // Tags formatadas
      const tags = question.tags ? question.tags.slice(0, 5).map(tag => `\`${tag}\``).join(' ') : 'Sem tags';
      
      // Status da pergunta
      let statusEmoji = '❓';
      let statusText = 'Sem resposta aceita';
      
      if (question.accepted_answer_id) {
        statusEmoji = '✅';
        statusText = 'Resposta aceita';
      } else if (question.answer_count > 0) {
        statusEmoji = '💬';
        statusText = `${question.answer_count} resposta(s)`;
      }
      
      const embed = {
        title: `${index + 1}. ${this.stripHtml(question.title)}`,
        description: body || 'Sem descrição disponível',
        url: question.link,
        color: question.accepted_answer_id ? 0x5eba7d : 0xf48024,
        fields: [
          {
            name: '📊 Estatísticas',
            value: `**${question.score}** votos\n` +
                   `**${question.view_count.toLocaleString()}** visualizações\n` +
                   `${statusEmoji} ${statusText}`,
            inline: true
          },
          {
            name: '🏷️ Tags',
            value: tags,
            inline: true
          },
          {
            name: '📅 Timeline',
            value: `**Criada:** ${createdAt}\n` +
                   `**Atividade:** ${lastActivity}`,
            inline: true
          }
        ],
        footer: {
          text: `👤 ${question.owner?.display_name || 'Usuário anônimo'} • Reputação: ${question.owner?.reputation?.toLocaleString() || 'N/A'}`,
          icon_url: question.owner?.profile_image
        }
      };

      embeds.push(embed);
    });

    return embeds;
  },

  stripHtml(html) {
    if (!html) return '';
    
    // Remover tags HTML básicas
    return html
      .replace(/<[^>]*>/g, '') // Remove todas as tags HTML
      .replace(/&lt;/g, '<')   // Decodifica entidades HTML
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')     // Normaliza espaços
      .trim();
  },

  // Função auxiliar para buscar resposta aceita de uma pergunta específica
  async getAcceptedAnswer(questionId) {
    try {
      const url = `https://api.stackexchange.com/2.3/questions/${questionId}/answers?order=desc&sort=votes&site=stackoverflow&filter=withbody&pagesize=1`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.items && data.items.length > 0) {
        const answer = data.items[0];
        return {
          body: this.stripHtml(answer.body),
          score: answer.score,
          author: answer.owner?.display_name || 'Usuário anônimo'
        };
      }
      
      return null;
    } catch (error) {
      console.error('Erro ao buscar resposta aceita:', error);
      return null;
    }
  }
};