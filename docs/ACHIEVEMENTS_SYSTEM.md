# 🏆 Sistema de Conquistas - Lucy Bot

## Visão Geral

O sistema de conquistas gamifica a experiência dos usuários, incentivando o uso de diferentes funcionalidades do bot através de recompensas e reconhecimento.

## Como Usar

### Comandos Disponíveis

- `l~achievements` - Ver suas conquistas desbloqueadas
- `l~achievements list` - Ver todas as conquistas disponíveis
- `l~achievements progress` - Ver progresso detalhado
- `l~achievements @usuario` - Ver conquistas de outro usuário

## Categorias de Conquistas

### 💰 Economia
- **💰 Primeiras Moedas** - Ganhe suas primeiras 100 moedas
- **💎 Colecionador** - Acumule 1.000 moedas  
- **🏆 Milionário** - Acumule 1.000.000 moedas

### 📈 Progressão
- **🌟 Primeiro Nível** - Alcance o nível 1
- **🎖️ Veterano** - Alcance o nível 10
- **👑 Mestre** - Alcance o nível 25
- **💬 Tagarela** - Envie 1.000 mensagens

### 🎮 Jogos
- **🐛 Caçador de Bugs** - Resolva seu primeiro Bug Hunt
- **🧠 Mestre dos Bugs** - Resolva 10 Bug Hunts
- **⛳ Golfista** - Vença seu primeiro Code Golf
- **🏌️‍♂️ Mestre do Golf** - Vença 5 Code Golfs
- **💻 Hacker Iniciante** - Resolva seu primeiro puzzle de hack
- **🕴️ Hacker Elite** - Resolva 15 puzzles de hack

### ⭐ Especiais
- **🌅 Madrugador** - Use o daily todos os dias por uma semana (TODO)
- **🦋 Borboleta Social** - Interaja com 10 comandos diferentes (TODO)
- **🎯 Completista** - Desbloqueie 80% das conquistas (TODO)

## Integração com Outros Comandos

O sistema verifica automaticamente conquistas quando você:
- Usa o comando `daily` (conquistas de coins)
- Ganha XP e sobe de nível (conquistas de progressão)
- Completa jogos como Bug Hunt, Code Golf, Hack (conquistas de jogos)

## Implementação Técnica

### Estrutura das Conquistas

```javascript
{
  id: 'unique_id',
  name: 'Nome da Conquista',
  description: 'Descrição do que fazer',
  emoji: '🏆',
  category: 'economy|leveling|games|special',
  condition: (userData) => userData.coins >= 100
}
```

### Dados do Usuário

O sistema coleta dados de múltiplas tabelas:
- `Economy` - moedas, compras
- `UserLevel` - XP, nível, mensagens
- `BugHuntModification` - modificações bem-sucedidas
- `CodeGolf` - vitórias em duelos
- `HackGame` - puzzles resolvidos

## Expansão Futura

### Novas Conquistas Planejadas
- 🎯 **Streaks** - Manter sequências de daily
- 🤝 **Sociais** - Interagir com outros usuários
- 🎨 **Criativas** - Usar comandos de personalização
- 🔥 **Épicas** - Conquistas muito difíceis
- 🌟 **Sazonais** - Eventos especiais

### Funcionalidades Futuras
- ✅ Notificações automáticas de conquistas desbloqueadas
- ✅ Sistema de badges no perfil
- ✅ Conquistas com recompensas (coins, itens especiais)
- ✅ Leaderboard de conquistas
- ✅ Conquistas secretas/ocultas

## Metodologia KISS

O sistema segue os princípios KISS:
- ✅ **Simples**: Apenas condições básicas
- ✅ **Direto**: Verificação em tempo real
- ✅ **Escalável**: Fácil adicionar novas conquistas
- ✅ **Performático**: Usa dados já existentes
- ✅ **Integrado**: Funciona com comandos existentes

## Exemplos de Uso

```bash
# Ver suas conquistas
l~achievements

# Ver todas as conquistas disponíveis
l~achievements list

# Ver progresso detalhado
l~achievements progress

# Ver conquistas de outro usuário
l~achievements @usuario
```

---

**Nota**: Este sistema incentiva o engajamento natural dos usuários sem forçar comportamentos específicos, mantendo a experiência divertida e recompensadora!