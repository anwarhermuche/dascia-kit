// Nome do protótipo, relógio simulado, estado inicial e personas.
Proto.config({
  nome: 'Nome do produto',
  descricao: 'Protótipo navegável da spec <nome da spec>. Uma frase sobre o que dá para explorar aqui.',
  inicio: '/entrar', // abre no produto; o Mapa fica no chip "Protótipo" do topo
  simulado: [
    // 'Login: os cartões "Entrar como" trocam de pessoa sem senha.',
    // 'Integração X: nada sai daqui; cada envio aparece nos Bastidores.'
  ],
  // Use quando a spec depende de data e hora (prazos, lembretes, expiração, rotinas).
  // Repita os passos em UI.configurar({ relogio: [...] }) no js/casca.js.
  // agora: '2026-03-02T09:00:00-03:00',
  // passosRelogio: [5, 60, 1440],
  // aoAvancarRelogio: function (estado, de, ate) { Servico.rodarRotinas(estado, de, ate); },
  estadoInicial: function () { return DADOS; } // o kit faz uma cópia; DADOS nunca é alterado
});

// A entrada do protótipo (js/telas/entrar.js). Deixe esta persona.
Proto.persona('entrada', { nome: 'Sem sessão (entrada)', inicio: '/entrar', descricao: 'A porta do produto: perfis de demonstração e, se a spec tiver, o login de verdade.' });

// Uma persona por ator da spec. O id é o prefixo das rotas dela; "inicio" é a primeira tela que ela vê.
// Proto.persona('gestor', { nome: 'Gestora (Ana)', inicio: '/gestor/inicio', descricao: 'Ana Souza. Vê tudo e aprova.' });
