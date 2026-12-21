---
name: tdd
description: Desenvolvimento guiado por testes (TDD). Use quando a pessoa quiser construir funcionalidades ou corrigir bugs com o teste primeiro, falar em "red-green-refactor", "vermelho e verde", testes de integração, ou quando a skill implement pedir TDD nas costuras combinadas.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill tdd (MIT), traduzida e adaptada
---

# Desenvolvimento guiado por testes

TDD é o ciclo vermelho → verde. Esta skill é a referência que faz esse ciclo produzir testes que valem a pena guardar: o que é um bom teste, onde os testes ficam, os erros de sempre e as regras do ciclo. Cada seção vale em todo ciclo: consulte antes e durante, não depois.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

Ao explorar o código, leia o `CONTEXT.md` (se existir) para que os nomes dos testes e o vocabulário das interfaces sigam a linguagem do domínio, e respeite os ADRs da área que você vai mexer.

## O que é um bom teste

Testes verificam comportamento pelas interfaces públicas, não detalhes de implementação. O código pode mudar inteiro; os testes não deveriam. Um bom teste se lê como uma especificação: "cliente consegue fechar a compra com um carrinho válido" diz exatamente que capacidade existe, e sobrevive a refatorações porque não liga para a estrutura interna.

Veja [tests.md](tests.md) para exemplos e [mocking.md](mocking.md) para as regras de mock.

## Costuras: onde os testes ficam

Uma **costura** (seam) é a fronteira pública onde você testa: a interface onde dá para observar o comportamento sem enfiar a mão por dentro. Testes moram nas costuras, nunca nas partes internas.

**Teste só nas costuras combinadas antes.** Antes de escrever qualquer teste, anote as costuras que vão ser testadas e confirme com a pessoa. Nenhum teste é escrito numa costura não confirmada. Não dá para testar tudo, e combinar as costuras antes é o que leva o esforço de teste para os caminhos críticos e a lógica complexa, em vez de cada caso de borda.

Pergunte: "Qual é a interface pública, e quais costuras devemos testar?" Dê a cada costura proposta uma nota de uma linha sobre o que ela pega e o que ela deixa passar.

## Erros de sempre

- **Preso à implementação**: faz mock de colaboradores internos, testa métodos privados ou confere por um caminho lateral (consultar o banco em vez de usar a interface). O sinal: o teste quebra quando você refatora, mas o comportamento não mudou.
- **Tautológico**: a asserção recalcula o valor esperado do mesmo jeito que o código (`expect(soma(a, b)).toBe(a + b)`, um snapshot montado à mão do mesmo jeito, uma constante comparada com ela mesma), então passa por construção e nunca discorda do código. O valor esperado precisa vir de uma fonte independente: um literal conhecido, um exemplo resolvido, a spec.
- **Mock que deriva**: um mock de fronteira devolve, lança ou grava algo que a dependência real nunca faria, e o teste passa contra um comportamento que não existe. Tire o comportamento do mock de uma fonte independente também: uma resposta gravada, a documentação ou os tipos da dependência, um teste de contrato.
- **Fatia horizontal**: escrever todos os testes primeiro e depois toda a implementação. Testes em lote verificam comportamento **imaginado**: você testa a **forma** das coisas em vez do comportamento que a pessoa vê, os testes ficam cegos a mudanças reais, e você se prende a uma estrutura de teste antes de entender a implementação. Trabalhe em **fatias verticais**: um teste → uma implementação → repete, cada teste um **tracer bullet** que responde ao que o ciclo anterior ensinou.

## Regras do ciclo

- **Vermelho antes do verde.** Escreva o teste que falha primeiro, e depois só o código suficiente para ele passar. Não antecipe testes futuros nem acrescente funcionalidade especulativa.
- **Uma fatia por vez.** Uma costura, um teste, uma implementação mínima por ciclo.
- **Refatorar não faz parte do ciclo.** Isso é da etapa de revisão (veja a skill `code-review`), não do ciclo vermelho → verde.
