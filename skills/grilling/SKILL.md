---
name: grilling
description: Sabatina a pessoa sem dó sobre um plano, uma decisão ou uma ideia, uma pergunta por vez, até os dois terem o mesmo entendimento. Use quando a pessoa quiser testar o próprio raciocínio, pedir para ser grelhada ou sabatinada, ou usar palavras como "grill", "grelha", "me sabatina", "me questiona".
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill grilling (MIT), traduzida e adaptada
---

# Sabatina

Entreviste a pessoa sem dó sobre cada aspecto do que ela trouxe até vocês chegarem a um entendimento comum. Percorra cada galho da árvore de decisões e resolva as dependências entre as decisões uma de cada vez. Em cada pergunta, dê a resposta que você recomenda.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Como conduzir

Faça uma pergunta por vez e espere a resposta antes de seguir. Várias perguntas de uma vez confundem.

Se um **fato** pode ser descoberto olhando o ambiente (arquivos, código, ferramentas), descubra você mesmo em vez de perguntar. Quando a busca for longa, use um subagente com contexto limpo, se o seu agente tiver. As **decisões** são da pessoa: leve cada uma até ela e espere a resposta.

Não aja sobre o assunto até a pessoa confirmar que vocês chegaram a um entendimento comum.
