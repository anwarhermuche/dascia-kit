// A porta do protótipo: abre no produto, não no Mapa. Painel da marca e, ao lado, os cartões "Entrar como"
// (um por persona). Se a spec tem login, convite ou recuperação de senha, construa o formulário de verdade
// aqui, acima dos cartões, e ligue ao Servico; os cartões continuam como atalho de demonstração.
Proto.tela('/entrar', {
  titulo: 'Entrar',
  persona: 'entrada',
  render: function (ctx) {
    return UI.acessoPagina({
      titulo: 'Entrar',
      subtitulo: 'Escolha um perfil para navegar pelo produto com os dados de demonstração.',
      conteudo: UI.perfisDemo()
    });
  }
});
