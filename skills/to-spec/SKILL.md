---
name: to-spec
description: Segunda etapa do fluxo DascIA Kit. Transforma a conversa atual numa spec (PRD) e publica no tracker do projeto, sem entrevista, só juntando o que já foi conversado. Use quando a pessoa digitar /to-spec ou $to-spec, ou pedir "escreve a spec", "vira PRD", "documenta o que decidimos", normalmente logo depois da grill-with-docs.
disable-model-invocation: true
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill to-spec (MIT), traduzida e adaptada
  opencode/autoinvoke: "false"
---

# Para spec

Esta skill pega o contexto da conversa atual e o que você entendeu do código e produz uma spec (você pode conhecer esse documento como PRD). **Não** entreviste a pessoa: só junte o que você já sabe.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

O tracker e os rótulos de triagem do repositório já devem estar nas instruções do projeto (a seção "Skills do agente" e a pasta `docs/agents/`). Se não estiverem, rode a parte "Repositório" da skill `setup-dascia-kit` (`../setup-dascia-kit/SKILL.md`) antes de publicar.

## Processo

1. Explore o repositório para entender o estado atual do código, se ainda não fez isso. Use o vocabulário do glossário do domínio (`CONTEXT.md`) em toda a spec e respeite os ADRs da área que você vai mexer.

2. Esboce as costuras (seams) onde a funcionalidade vai ser testada. Prefira as costuras que já existem a criar novas. Use a costura mais alta possível. Se precisar de costuras novas, proponha no ponto mais alto que der. Quanto menos costuras no código, melhor: o ideal é uma só.

   Confirme com a pessoa que essas costuras batem com o que ela espera.

3. Escreva a spec com o modelo abaixo e publique no tracker do projeto. Aplique o rótulo de triagem `ready-for-agent` (ou o equivalente que `docs/agents/triage-labels.md` definir), sem outra triagem.

4. Termine sugerindo o próximo passo do fluxo: a skill `to-prototype`, que transforma esta spec num protótipo navegável antes dos tickets.

<modelo-de-spec>

## Problema

O problema que a pessoa enfrenta, do ponto de vista dela.

## Solução

A solução para o problema, do ponto de vista da pessoa.

## Histórias de usuário

Uma lista LONGA e numerada de histórias de usuário. Cada história segue o formato:

1. Como <ator>, quero <funcionalidade>, para <benefício>

<exemplo-de-historia>
1. Como cliente do banco pelo celular, quero ver o saldo das minhas contas, para decidir melhor os meus gastos
</exemplo-de-historia>

Esta lista precisa ser muito extensa e cobrir todos os aspectos da funcionalidade.

## Decisões de implementação

Uma lista das decisões de implementação tomadas. Pode incluir:

- Os módulos que vão ser criados ou mudados
- As interfaces desses módulos que vão mudar
- Esclarecimentos técnicos de quem desenvolve
- Decisões de arquitetura
- Mudanças de schema
- Contratos de API
- Interações específicas

**Não** inclua caminhos de arquivo nem trechos de código. Eles ficam velhos muito rápido.

Exceção: se um protótipo produziu um trecho que fixa uma decisão com mais precisão do que a prosa (máquina de estados, reducer, schema, forma de um tipo), coloque o trecho dentro da decisão e diga em poucas palavras que veio de um protótipo. Corte para as partes ricas em decisão: não é uma demo funcionando, só o que importa.

## Decisões de teste

Uma lista das decisões de teste tomadas. Inclua:

- O que faz um bom teste (testar só o comportamento de fora, não detalhes de implementação)
- Quais módulos vão ser testados
- Exemplos anteriores no código (testes parecidos que já existem)

## Fora do escopo

O que fica de fora desta spec.

## Notas

Qualquer outra observação sobre a funcionalidade.

</modelo-de-spec>
