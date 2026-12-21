# Testes bons e testes ruins

## Testes bons

**Estilo integração**: teste pelas interfaces reais, não por mocks das partes internas.

```typescript
// BOM: testa o comportamento que se observa
test("cliente fecha a compra com um carrinho válido", async () => {
  const carrinho = criarCarrinho();
  carrinho.adicionar(produto);
  const resultado = await fecharCompra(carrinho, formaDePagamento);
  expect(resultado.status).toBe("confirmado");
});
```

Características:

- Testa o comportamento que importa para quem usa ou chama
- Usa só a API pública
- Sobrevive a refatorações internas
- Descreve O QUÊ, não COMO
- Uma asserção lógica por teste

## Testes ruins

**Testes de detalhe de implementação**: presos à estrutura interna.

```typescript
// RUIM: testa detalhe de implementação
test("fecharCompra chama servicoDePagamento.processar", async () => {
  const mockPagamento = jest.mock(servicoDePagamento);
  await fecharCompra(carrinho, pagamento);
  expect(mockPagamento.processar).toHaveBeenCalledWith(carrinho.total);
});
```

Sinais de alerta:

- Mock de colaboradores internos
- Teste de métodos privados
- Asserção sobre número ou ordem de chamadas
- O teste quebra numa refatoração que não muda o comportamento
- O nome do teste descreve COMO e não O QUÊ
- Conferir por um caminho de fora em vez da interface

```typescript
// RUIM: passa por fora da interface para conferir
test("criarUsuario grava no banco", async () => {
  await criarUsuario({ nome: "Alice" });
  const linha = await db.query("SELECT * FROM usuarios WHERE nome = ?", ["Alice"]);
  expect(linha).toBeDefined();
});

// BOM: confere pela interface
test("criarUsuario deixa o usuário disponível para busca", async () => {
  const usuario = await criarUsuario({ nome: "Alice" });
  const encontrado = await buscarUsuario(usuario.id);
  expect(encontrado.nome).toBe("Alice");
});
```

**Testes tautológicos**: o valor esperado repete a implementação, então o teste passa por construção.

```typescript
// RUIM: o valor esperado é recalculado do jeito que o código calcula
test("calcularTotal soma os itens", () => {
  const itens = [{ preco: 10 }, { preco: 5 }];
  const esperado = itens.reduce((soma, i) => soma + i.preco, 0);
  expect(calcularTotal(itens)).toBe(esperado);
});

// BOM: o valor esperado é um literal independente e conhecido
test("calcularTotal soma os itens", () => {
  expect(calcularTotal([{ preco: 10 }, { preco: 5 }])).toBe(15);
});
```
