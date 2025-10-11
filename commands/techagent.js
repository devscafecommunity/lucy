const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { getCacheStats, setDebugMode, clearCache } = require('../utils/technicalAgent');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('techagent')
        .setDescription('🧠 Gerenciar o Agente Técnico Inteligente')
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setDescription('📊 Ver estatísticas do agente técnico'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('debug')
                .setDescription('🔧 Ativar/desativar debug do agente')
                .addBooleanOption(option =>
                    option
                        .setName('ativado')
                        .setDescription('Ativar ou desativar o modo debug')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('cache')
                .setDescription('🗑️ Limpar cache do agente técnico'))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'stats':
                    await handleStats(interaction);
                    break;
                case 'debug':
                    await handleDebug(interaction);
                    break;
                case 'cache':
                    await handleCache(interaction);
                    break;
            }
        } catch (error) {
            console.error('Erro no comando techagent:', error);
            await interaction.reply({
                content: '❌ Erro interno no comando do agente técnico.',
                ephemeral: true
            });
        }
    },
};

async function handleStats(interaction) {
    const cacheStats = getCacheStats();
    
    const embed = new EmbedBuilder()
        .setTitle('🧠 Agente Técnico - Estatísticas')
        .setDescription('Informações sobre o funcionamento do agente inteligente')
        .setColor('#00D9FF')
        .addFields(
            {
                name: '📊 Cache',
                value: `**Entradas:** ${cacheStats.size}\n**Chaves recentes:** ${cacheStats.keys.length > 0 ? cacheStats.keys.join(', ') : 'Nenhuma'}`,
                inline: false
            },
            {
                name: '🔍 Fontes de Busca',
                value: '• StackOverflow API\n• GitHub API\n• DuckDuckGo API\n• Cache local (30min)',
                inline: true
            },
            {
                name: '⚙️ Configurações',
                value: '• Confiança mín: 60%\n• Score mín: 30%\n• Query máx: 100 chars\n• Timeout: 10s',
                inline: true
            },
            {
                name: '🎯 Sistema de Ranking',
                value: '• Similaridade de título (50%)\n• Tags relevantes (30%)\n• Descrição (20%)\n• Bonificações (respostas aceitas, stars)',
                inline: false
            }
        )
        .setFooter({ 
            text: 'Sistema ativo desde a inicialização • Lucy Bot',
            iconURL: interaction.client.user.displayAvatarURL()
        })
        .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleDebug(interaction) {
    const enabled = interaction.options.getBoolean('ativado');
    
    setDebugMode(enabled);
    
    const embed = new EmbedBuilder()
        .setTitle('🔧 Debug do Agente Técnico')
        .setDescription(`Modo debug foi **${enabled ? 'ativado' : 'desativado'}**`)
        .setColor(enabled ? '#00FF00' : '#FF6B6B')
        .addFields(
            {
                name: enabled ? '✅ Debug Ativo' : '❌ Debug Inativo',
                value: enabled 
                    ? 'Logs detalhados aparecerão no console:\n• Detecção de intenções\n• Contexto extraído\n• Busca nas APIs\n• Resultados encontrados'
                    : 'Logs de debug foram desabilitados para melhor performance.',
                inline: false
            }
        )
        .setFooter({ 
            text: 'Configuração aplicada imediatamente • Lucy Bot',
            iconURL: interaction.client.user.displayAvatarURL()
        })
        .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleCache(interaction) {
    try {
        const clearedEntries = clearCache();
        
        const embed = new EmbedBuilder()
            .setTitle('🗑️ Cache do Agente Técnico')
            .setDescription(`Cache foi limpo com sucesso!\n**${clearedEntries} entradas** foram removidas.`)
            .setColor('#FFA500')
            .addFields(
                {
                    name: '🔄 Ação Executada',
                    value: '• Cache de buscas limpo\n• Timestamps removidos\n• Memória liberada',
                    inline: false
                },
                {
                    name: '💡 Próximas Buscas',
                    value: 'Serão feitas requisições novas às APIs\nResultados serão salvos no cache novamente',
                    inline: false
                }
            )
            .setFooter({ 
                text: 'Cache recriado automaticamente • Lucy Bot',
                iconURL: interaction.client.user.displayAvatarURL()
            })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
        
    } catch (error) {
        await interaction.reply({
            content: '❌ Erro ao limpar o cache do agente técnico.',
            ephemeral: true
        });
    }
}