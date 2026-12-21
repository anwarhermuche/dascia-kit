---
name: grill-with-docs
description: Primeira etapa do fluxo DascIA Kit. Uma sabatina sem dó para afiar um plano ou um design que, no caminho, escreve a documentação do domínio (glossário CONTEXT.md e ADRs). Use quando a pessoa digitar /grill-with-docs ou $grill-with-docs, ou pedir para ser sabatinada sobre uma ideia de software antes da spec.
disable-model-invocation: true
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill grill-with-docs (MIT), traduzida e adaptada
  opencode/autoinvoke: "false"
---

# Sabatina com documentação

Rode uma sessão da skill `grilling` usando a skill `domain-modeling` ao mesmo tempo. A sabatina afia o plano; o domain-modeling escreve o glossário e as decisões enquanto elas aparecem.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Como fazer

1. Leia inteiros `../grilling/SKILL.md` e `../domain-modeling/SKILL.md` (as pastas irmãs desta skill).
2. Conduza a sabatina como a `grilling` manda, aplicando a disciplina da `domain-modeling` em cada resposta: desafie termos, afie palavras vagas, invente cenários de borda, confira com o código e atualize o `CONTEXT.md` e os ADRs na hora.
3. Quando a pessoa confirmar o entendimento comum, sugira o próximo passo do fluxo: a skill `to-spec`, que transforma esta conversa numa spec.
