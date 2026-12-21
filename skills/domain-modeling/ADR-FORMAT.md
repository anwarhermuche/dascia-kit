# Formato do ADR

Os ADRs (registros de decisão de arquitetura) moram em `docs/adr/` com numeração em sequência: `0001-slug.md`, `0002-slug.md` e assim por diante.

Crie a pasta `docs/adr/` só quando o primeiro ADR for necessário.

## Modelo

```md
# {Título curto da decisão}

{De 1 a 3 frases: qual é o contexto, o que decidimos e por quê.}
```

É só isso. Um ADR pode ser um parágrafo. O valor está em registrar **que** uma decisão foi tomada e **por quê**, não em preencher seções.

## Seções opcionais

Inclua só quando acrescentam valor de verdade. A maioria dos ADRs não precisa delas.

- **Status** no frontmatter (`proposto | aceito | obsoleto | substituído pelo ADR-NNNN`): útil quando decisões são revistas.
- **Opções consideradas**: só quando vale lembrar das alternativas recusadas.
- **Consequências**: só quando há efeitos que não são óbvios e precisam ser ditos.

## Numeração

Procure o maior número que já existe em `docs/adr/` e some um.

## Quando oferecer um ADR

As três coisas precisam ser verdade:

1. **Difícil de voltar atrás**: mudar de ideia depois custa caro.
2. **Surpreendente sem contexto**: quem olhar o código no futuro vai se perguntar "por que diabos fizeram assim?".
3. **Resultado de uma troca de verdade**: havia alternativas reais e vocês escolheram uma por motivos específicos.

Se a decisão é fácil de desfazer, pule: vocês só desfazem. Se não surpreende, ninguém vai perguntar. Se não havia alternativa real, não há o que registrar além de "fizemos o óbvio".

### O que vale um ADR

- **A forma da arquitetura.** "Usamos um monorepo." "O modelo de escrita usa event sourcing, o de leitura é projetado no Postgres."
- **Padrões de integração entre contextos.** "Pedidos e Cobrança conversam por eventos de domínio, não por HTTP síncrono."
- **Escolhas de tecnologia que prendem.** Banco, fila de mensagens, provedor de login, onde o app roda. Não toda biblioteca, só as que levariam meses para trocar.
- **Decisões de fronteira e escopo.** "Os dados do Cliente são do contexto Cliente; os outros contextos só guardam o ID." Os "não" explícitos valem tanto quanto os "sim".
- **Desvios de propósito do caminho óbvio.** "Usamos SQL à mão em vez de ORM por causa de X." Qualquer coisa em que um leitor razoável esperaria o contrário. Isso impede o próximo dev de "consertar" algo que foi de propósito.
- **Restrições que não aparecem no código.** "Não podemos usar AWS por causa de compliance." "A resposta precisa sair em menos de 200 ms por causa do contrato com o parceiro."
- **Alternativas recusadas quando a recusa não é óbvia.** Se vocês pensaram em GraphQL e escolheram REST por motivos sutis, registre. Senão, alguém sugere GraphQL de novo em seis meses.
