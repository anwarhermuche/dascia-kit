// Casos de uso da spec que MUDAM o estado (marcar, cancelar, aprovar, trocar, rotina periódica).
// Todas as personas chamam estas funções: é isto que faz o protótipo ser um mundo só.
// Cada função recebe o estado, aplica as Regras, registra os efeitos fora da tela com
// Proto.bastidor e devolve { ok: true, ... } ou { ok: false, erro: 'codigo', mensagem: 'texto' }.
// As ações das telas só chamam o Servico e decidem para onde navegar.
var Servico = {
};
