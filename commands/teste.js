// // Comando teste dinâmico (metodologia KISS)
// module.exports = {
//   name: 'teste',
//   description: 'Comando de teste para demonstrar sistema dinâmico',
//   category: 'fun',
//   adminOnly: false,
  
//   async execute(message, args) {
//     return message.reply({
//       embeds: [{
//         title: '🧪 Comando de Teste',
//         description: 'Este comando foi criado para demonstrar o sistema dinâmico de help!',
//         fields: [
//           { name: '🎯 Funcionalidade', value: 'O help se atualiza automaticamente', inline: true },
//           { name: '🔄 Dinâmico', value: 'Sem precisar reiniciar o bot', inline: true }
//         ],
//         color: 0xff6b95,
//         footer: { text: 'Use l~help para ver como apareceu automaticamente!' }
//       }]
//     });
//   }
// };