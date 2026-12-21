// Cenários: cada estado especial da spec a um clique (vazio, erro, conflito, limite, expirado...).
// "aplicar" recebe o estado recém reiniciado e muda só o necessário.
// "inicio" é uma rota fixa ou uma função (estado) => rota, para quando o caminho depende de um id.
// Proto.cenario('sem-horarios', {
//   nome: 'Nenhum horário livre',
//   descricao: 'Todos os closers ocupados no Horizonte.',
//   inicio: '/lead/agenda',
//   aplicar: function (estado) { estado.ocupados = 'tudo'; }
// });
