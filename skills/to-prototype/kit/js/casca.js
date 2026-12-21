// A casca do produto: logo, menu lateral, quem é o usuário de cada persona, notificações e cartões da entrada.
// O orquestrador escreve este arquivo na base, antes das telas. As partes não editam.
//
// Menu: mostre o PRODUTO INTEIRO para todas as personas. O que o Papel de uma persona não alcança
// entra com bloqueado: 'motivo' (aparece apagado, com cadeado; o clique explica a Permissão que falta).
// Contagens ao vivo (n) vêm das Regras: pendências, itens novos, atrasados (tom 'vivo' ou 'alerta').
// Decida o que mostrar pelas Permissões reais (Regras), nunca pelo nome da persona.
UI.configurar({
  produto: 'Nome do produto',
  tag: '',                       // ex.: 'CRM'
  logo: '',                      // ex.: 'assets/logo.svg' (para fundo claro)
  logoClaro: '',                 // ex.: 'assets/logo-claro.svg' (para o painel escuro da entrada)
  marcaMini: '',                 // ex.: 'assets/simbolo.svg' (menu recolhido)
  frase: 'Uma frase curta sobre o que o produto resolve, <strong>com a parte que importa em destaque.</strong>',
  relogio: [],                   // os mesmos minutos de passosRelogio em js/config.js, ex.: [5, 60, 1440]
  // coresAvatar: [['#14232E', '#F6F3EC'], ['#E8E0D0', '#14232E']],
  perfis: {
    // personaId: { nome: 'Ana Souza', papel: 'Gestora', descricao: 'vê tudo e aprova pedidos' }
  },
  usuario: function (ctx) {
    // return { nome: 'Ana Souza', papel: 'Gestora · Empresa' } conforme UI.prefixo(ctx)
    return null;
  },
  menu: function (ctx) {
    var p = UI.prefixo(ctx);
    return [
      // { nome: 'Trabalho', itens: [
      //   { id: 'inicio', rotulo: 'Início', icone: 'inicio', href: '/' + p + '/inicio' },
      //   { id: 'pedidos', rotulo: 'Pedidos', icone: 'lista', href: '/' + p + '/pedidos', n: 12, tom: 'alerta' }
      // ] },
      // { nome: 'Gestão', itens: [
      //   { id: 'relatorios', rotulo: 'Relatórios', icone: 'painel', bloqueado: 'Pede a Permissão "Ver relatórios". O seu Papel não tem.' }
      // ] }
    ];
  }
  // notificacoes: function (ctx) { return [{ id, titulo, texto, em, lida, link }]; },
  // abrirNotificacao: function (ctx, id) { Servico.lerNotificacao(ctx.estado, id); },
  // lerTodas: function (ctx) { Servico.lerTodas(ctx.estado, quem); }
});
