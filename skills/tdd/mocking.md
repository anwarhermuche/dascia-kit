# Quando usar mock

Faça mock só nas **fronteiras do sistema**:

- APIs de fora (pagamento, e-mail etc.)
- Bancos de dados (às vezes; prefira um banco de teste)
- Tempo e aleatoriedade
- Sistema de arquivos (às vezes)

Não faça mock de:

- Suas próprias classes e módulos
- Colaboradores internos
- Qualquer coisa que você controla

## Desenhe para facilitar o mock

Nas fronteiras do sistema, desenhe interfaces fáceis de substituir:

**1. Use injeção de dependência**

Passe as dependências de fora como parâmetro em vez de criar lá dentro:

```typescript
// Fácil de substituir
function processarPagamento(pedido, clientePagamento) {
  return clientePagamento.cobrar(pedido.total);
}

// Difícil de substituir
function processarPagamento(pedido) {
  const cliente = new ClienteStripe(process.env.STRIPE_KEY);
  return cliente.cobrar(pedido.total);
}
```

**2. Prefira interfaces no estilo SDK a um fetch genérico**

Crie uma função para cada operação de fora, em vez de uma função genérica com lógica condicional:

```typescript
// BOM: cada função pode ser substituída sozinha
const api = {
  buscarUsuario: (id) => fetch(`/usuarios/${id}`),
  buscarPedidos: (usuarioId) => fetch(`/usuarios/${usuarioId}/pedidos`),
  criarPedido: (dados) => fetch('/pedidos', { method: 'POST', body: dados }),
};

// RUIM: o mock precisa de lógica condicional por dentro
const api = {
  fetch: (endpoint, opcoes) => fetch(endpoint, opcoes),
};
```

O jeito SDK significa:

- Cada mock devolve uma forma específica
- Nada de lógica condicional na preparação do teste
- Fica mais fácil ver quais endpoints um teste usa
- Tipos certos por endpoint
