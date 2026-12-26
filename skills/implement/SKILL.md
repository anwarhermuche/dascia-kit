---
name: implement
description: Quinta etapa do fluxo DascIA Kit. Implementa um trabalho a partir de uma spec ou de tickets, com TDD nas costuras combinadas, testes, commit e revisão de código no fim. Implementa vários tickets da fronteira em paralelo, cada um no seu worktree, dentro do limite da máquina. Use quando a pessoa digitar /implement ou $implement, ou pedir "implementa o ticket", "implementa a fronteira", "faz os tickets".
disable-model-invocation: true
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill implement (MIT), traduzida e adaptada, com o paralelismo da DascIA
  opencode/autoinvoke: "false"
---

# Implementar

Implemente o trabalho que a pessoa descreveu na spec ou nos tickets.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Um ticket

1. Se a pessoa passou a referência de um ticket, busque o ticket (e a spec dele, se houver) no tracker, do jeito que `docs/agents/issue-tracker.md` manda, e diga o título antes de começar. Se a referência for ambígua, pergunte.
2. Use a skill `tdd` (`../tdd/SKILL.md`) sempre que der, nas costuras combinadas antes.
3. Rode a checagem de tipos com frequência, um arquivo de teste por vez com frequência, e a suíte inteira uma vez no fim.
4. Faça commit do trabalho no branch atual.
5. Rode a skill `code-review` (`../code-review/SKILL.md`) sobre todos os commits desta sessão. Faça commit das correções por cima.
6. Se o projeto tem esteira (CI) e a pessoa mandou subir o código, o ticket só está pronto com ela verde no commit que subiu. Vermelha, conserte a causa, nunca a barreira (`../ci-cd/CONSERTAR.md`).

## Vários tickets em paralelo

Quando a pessoa pede vários tickets de uma vez ("implementa a fronteira", "faz os tickets 03 a 07"), trabalhe em ondas.

1. **Monte a fronteira.** São os tickets cujos bloqueadores já estão prontos. Tire da mesma onda os tickets que mexem nos mesmos arquivos ou na mesma migração de banco: um espera o outro, mesmo estando na fronteira.
2. **Quantos ao mesmo tempo.** Cada ticket roda testes e build, então o limite é "Worktrees pesados" da seção DascIA Kit, e não "Agentes em paralelo". Se a fronteira tem mais tickets do que o limite, rode em ondas.
3. **Com o Orca em uso**, cada ticket ganha um worktree filho do trabalho atual e um worker supervisionado nele, num comando só: `orca orchestration worker-start --spec-file <pedido.md> --worktree new-child --name <ticket> --agent <agente> --json` (confira as opções da sua versão com `orca orchestration worker-start --help`). O pedido é autocontido: o ticket inteiro (ou o caminho dele), "use a skill implement para este ticket, seguindo a parte Um ticket", os arquivos que ele pode mexer e como provar que terminou (testes verdes, revisão feita, commit no branch do worktree). Worktree novo vem sem dependências: se o repositório não tem setup configurado no Orca, o pedido manda instalar as dependências ou copiar do checkout principal antes de tudo.
4. **Sem Orca**, crie um `git worktree add` por ticket e abra um subagente por worktree, em segundo plano, se o seu agente tiver subagentes. Se não tiver, faça um ticket por vez, na ordem da fronteira, seguindo a parte "Um ticket".
5. **Confira cada entrega** antes de aceitar: rode você mesmo os testes no worktree do ticket e leia o resultado da revisão. Entrega com teste vermelho volta para o mesmo agente com o erro.
6. **Junte na ordem dos bloqueios.** Traga cada branch para o branch de trabalho, um por vez, rodando a suíte inteira depois de cada um. Conflito se resolve com calma, olhando os dois tickets.
7. **Libere e recomece.** Libere cada worker do Orca depois de aceitar a entrega (`orca orchestration worker-release`) e remova os worktrees que não servem mais. Recalcule a fronteira com os tickets que acabaram de ficar prontos e rode a próxima onda.

## Fechar

Diga o que foi implementado, os commits, o resultado da suíte inteira e o que a revisão apontou. Sugira o próximo passo do fluxo: a skill `security-audit`, antes de publicar. Se o projeto ainda não tem esteira que testa e publica, sugira também a skill `ci-cd` (`../ci-cd/SKILL.md`).
