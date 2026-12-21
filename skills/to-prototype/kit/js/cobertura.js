// Cobertura: uma linha por história de usuário da spec, com o mesmo número e o mesmo texto.
// Cada parte escreve as suas em js/cobertura/<parte>.js com COBERTURA.push([...]); este arquivo, carregado
// depois de todas, registra tudo. status: 'coberta' (padrão), 'parcial' (com motivo) ou 'fora' (com motivo).
// COBERTURA.push([1, 'Como gestora, quero ver os pedidos do dia...', { tela: '/gestor/pedidos', como: 'Entre como Gestora: a lista abre já filtrada no dia.' }]);
(window.COBERTURA || []).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (h) { Proto.historia(h[0], h[1], h[2] || {}); });

// Lacunas: perguntas que a spec não responde e que o protótipo precisou decidir.
// Escreva como pergunta + decisão. impacto 'alto' quando muda regra, permissão ou fluxo.
// Proto.lacuna('Troca de responsável sem ninguém livre bloqueia? O protótipo bloqueia a troca.', { onde: '/gestor/pedidos/:id', impacto: 'alto' });
