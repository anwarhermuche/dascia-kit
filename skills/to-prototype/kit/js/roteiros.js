// Roteiros: os fluxos de ponta a ponta, passo a passo. No Mapa, o botão "Assistir" faz o caminho
// sozinho; o verificador roda cada roteiro e acusa o passo que falhar.
// Passos: { persona: 'id' } | { ir: '/rota' } | { preencher: { campo: valor } } |
//         { clicar: 'texto do botão ou seletor CSS' } | { ver: 'texto que deve aparecer' } |
//         { relogio: minutos }. Qualquer passo aceita { diga: 'frase para quem assiste' }.
// Proto.roteiro('lead-marca', {
//   nome: 'Lead marca e o closer vê',
//   descricao: 'Cruza personas: o que o lead faz aparece para o closer.',
//   passos: [
//     { persona: 'lead' },
//     { clicar: '10:00', diga: 'O lead escolhe um horário' },
//     { clicar: 'Confirmar' },
//     { ver: 'Call marcada' },
//     { persona: 'closer' },
//     { ver: 'Ana Souza', diga: 'A call já aparece na lista do closer' }
//   ]
// });
