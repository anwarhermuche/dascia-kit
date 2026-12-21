# Formato do CONTEXT.md

## Estrutura

```md
# {Nome do contexto}

{Uma ou duas frases sobre o que é este contexto e por que ele existe.}

## Linguagem

**Pedido**:
{Uma ou duas frases que descrevem o termo}
_Evitar_: Compra, transação

**Fatura**:
Um pedido de pagamento enviado ao cliente depois da entrega.
_Evitar_: Conta, cobrança

**Cliente**:
Uma pessoa ou empresa que faz pedidos.
_Evitar_: Comprador, usuário, conta
```

## Regras

- **Tenha opinião.** Quando existem várias palavras para o mesmo conceito, escolha a melhor e liste as outras em `_Evitar_`.
- **Definições curtas.** No máximo uma ou duas frases. Diga o que o termo É, não o que ele faz.
- **Só termos deste contexto.** Conceitos gerais de programação (timeout, tipos de erro, padrões utilitários) não entram, mesmo que o projeto use muito. Antes de acrescentar um termo, pergunte: é um conceito único deste contexto ou um conceito geral de programação? Só o primeiro entra.
- **Agrupe em subtítulos** quando grupos naturais aparecerem. Se todos os termos são de uma área só, uma lista corrida serve.

## Um contexto ou vários

**Um contexto (a maioria dos repositórios):** um `CONTEXT.md` na raiz.

**Vários contextos:** um `CONTEXT-MAP.md` na raiz lista os contextos, onde moram e como se relacionam:

```md
# Mapa de contextos

## Contextos

- [Pedidos](./src/pedidos/CONTEXT.md): recebe e acompanha os pedidos dos clientes
- [Cobrança](./src/cobranca/CONTEXT.md): gera faturas e processa pagamentos
- [Entrega](./src/entrega/CONTEXT.md): cuida da separação no estoque e do envio

## Relações

- **Pedidos → Entrega**: Pedidos emite o evento `PedidoFeito`; Entrega consome para começar a separação
- **Entrega → Cobrança**: Entrega emite `EnvioDespachado`; Cobrança consome para gerar a fatura
- **Pedidos ↔ Cobrança**: tipos compartilhados `ClienteId` e `Dinheiro`
```

A skill descobre qual estrutura vale:

- Se existe `CONTEXT-MAP.md`, leia para achar os contextos.
- Se só existe um `CONTEXT.md` na raiz, é um contexto só.
- Se nenhum dos dois existe, crie um `CONTEXT.md` na raiz quando o primeiro termo for resolvido.

Quando há vários contextos, descubra a qual deles o assunto atual pertence. Se não estiver claro, pergunte.
