---
name: to-tickets
description: Quebra um plano, uma spec ou a conversa atual em tickets de fatia vertical (tracer bullets), cada um dizendo quais tickets o bloqueiam, e publica no tracker configurado (um arquivo por ticket no modo local, ou ligações nativas de bloqueio num tracker de verdade). Use quando a pessoa digitar /to-tickets ou $to-tickets, ou pedir para fatiar a spec em tickets ou issues quando não existe protótipo. Com protótipo, use a to-tickets-using-prototype.
disable-model-invocation: true
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill to-tickets (MIT), traduzida e adaptada
  opencode/autoinvoke: "false"
---

# Para tickets

Quebre um plano, uma spec ou uma conversa em **tickets**: fatias verticais (tracer bullets), cada uma dizendo quais tickets a **bloqueiam**.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

O tracker e os rótulos de triagem do repositório já devem estar nas instruções do projeto (a seção "Skills do agente" e a pasta `docs/agents/`). Se não estiverem, rode a parte "Repositório" da skill `setup-dascia-kit` (`../setup-dascia-kit/SKILL.md`) antes de publicar.

## Processo

### 1. Reúna o contexto

Trabalhe com o que já está na conversa. Se a pessoa passar uma referência (o caminho de uma spec, o número ou o link de uma issue), busque e leia o corpo inteiro e os comentários.

### 2. Explore o código (opcional)

Se ainda não explorou o código, explore para entender o estado atual. Títulos e descrições dos tickets usam o vocabulário do glossário do domínio (`CONTEXT.md`) e respeitam os ADRs da área.

Procure oportunidades de preparar o código antes (prefactoring) para facilitar a implementação. "Deixe a mudança fácil, depois faça a mudança fácil."

### 3. Desenhe as fatias verticais

Quebre o trabalho em tickets **tracer bullet**.

<regras-da-fatia-vertical>

- Cada fatia corta um caminho estreito mas COMPLETO por todas as camadas (schema, API, interface, testes): vertical, NÃO uma fatia horizontal de uma camada só
- Uma fatia pronta pode ser demonstrada ou verificada sozinha
- Cada fatia cabe numa janela de contexto nova
- Qualquer preparação do código vem primeiro

</regras-da-fatia-vertical>

**Projeto sem esteira de CI/CD** ganha um ticket para ela, logo depois da primeira fatia que roda de ponta a ponta: "cada mudança é testada sozinha e publicada quando passa", feito com a skill `ci-cd` (`../ci-cd/SKILL.md`). Assim todos os tickets seguintes já nascem protegidos. Proponha na sabatina do passo 4; a pessoa pode recusar.

Dê a cada ticket as suas **arestas de bloqueio**: os outros tickets que precisam terminar antes de ele começar. Um ticket sem bloqueio pode começar na hora.

**Refatorações largas são a exceção à fatia vertical.** Uma **refatoração larga** é uma mudança mecânica só (renomear uma coluna, trocar o tipo de um símbolo compartilhado) cujo **raio de impacto** se espalha pelo código inteiro, de modo que uma edição quebra milhares de chamadas de uma vez e nenhuma fatia vertical consegue ficar verde. Não force num tracer bullet; faça em **expandir e contrair**. Primeiro expanda: acrescente a forma nova ao lado da velha, para nada quebrar. Depois migre as chamadas em lotes do tamanho do raio de impacto (por pacote, por pasta), cada lote um ticket bloqueado pela expansão, com o CI verde de lote em lote porque a forma velha ainda existe. Por fim contraia: apague a forma velha quando não sobrar quem chame, num ticket bloqueado por todos os lotes. Quando nem os lotes conseguem ficar verdes sozinhos, mantenha a sequência mas deixe os lotes num branch de integração comum, todos bloqueando um ticket final de integrar e verificar; o verde só é prometido ali.

### 4. Sabatine a pessoa

Mostre a proposta como uma lista numerada. Para cada ticket, mostre:

- **Título**: um nome curto e descritivo
- **Bloqueado por**: quais outros tickets (se houver) precisam terminar antes
- **O que entrega**: o comportamento de ponta a ponta que este ticket faz funcionar

Pergunte:

- O tamanho está certo? (grosso demais ou fino demais)
- As arestas de bloqueio estão corretas: cada ticket depende só de tickets que realmente o seguram?
- Algum ticket deve ser juntado ou dividido?

Repita até a pessoa aprovar a quebra.

### 5. Publique os tickets no tracker configurado

Publique os tickets aprovados. **Como** depende do tracker que o `setup-dascia-kit` configurou em `docs/agents/issue-tracker.md`. Os tickets são os mesmos nos dois casos; só muda o formato das arestas de bloqueio:

- **Arquivos locais** → escreva um arquivo por ticket em `.scratch/<slug-da-funcionalidade>/issues/<NN>-<slug>.md`, numerados a partir de `01` na ordem das dependências (os bloqueadores primeiro). O "Bloqueado por" de cada arquivo lista os números e títulos de que ele depende. Use o modelo de ticket local abaixo: um ticket por arquivo, nunca um arquivo com todos.
- **Um tracker de verdade (GitHub, GitLab, Linear…)** → publique uma issue por ticket na ordem das dependências (os bloqueadores primeiro), para as arestas de bloqueio citarem identificadores reais. Use a relação nativa de bloqueio ou de sub-issue da plataforma quando existir; senão, escreva no "Bloqueado por" as issues que bloqueiam. Aplique o rótulo de triagem `ready-for-agent`, a menos que digam o contrário: os tickets nascem prontos para um agente pegar.

Trabalhe a **fronteira**: qualquer ticket cujos bloqueadores já estão prontos. Numa corrente linear, isso é de cima para baixo.

**Não** feche nem mude nenhuma issue mãe.

Termine dizendo quais tickets formam a fronteira agora e sugerindo o próximo passo do fluxo: a skill `implement`, que pode pegar a fronteira inteira em paralelo, dentro do limite de worktrees da seção DascIA Kit.

<modelo-de-ticket-local>

# <NN> · <Título do ticket>

**O que construir:** o comportamento de ponta a ponta que este ticket faz funcionar, do ponto de vista da pessoa, não uma lista de implementação por camada.

**Bloqueado por:** os números e títulos dos tickets que seguram este, ou "Nenhum, pode começar na hora".

**Status:** ready-for-agent

- [ ] Critério de aceite 1
- [ ] Critério de aceite 2

</modelo-de-ticket-local>

<modelo-de-issue>

## Mãe

A referência da issue mãe no tracker (se a fonte era uma issue que já existia; senão, omita esta seção).

## O que construir

O comportamento de ponta a ponta que este ticket faz funcionar, do ponto de vista da pessoa, não a implementação por camada.

## Critérios de aceite

- [ ] Critério 1
- [ ] Critério 2

## Bloqueado por

- A referência de cada ticket que bloqueia, ou "Nenhum, pode começar na hora".

</modelo-de-issue>

Nos dois formatos, evite caminhos de arquivo e trechos de código: eles ficam velhos rápido. Exceção: se um protótipo produziu um trecho que fixa uma decisão com mais precisão do que a prosa (máquina de estados, reducer, schema, forma de um tipo), coloque o trecho e diga em poucas palavras que veio de um protótipo. Corte para as partes ricas em decisão: não é uma demo funcionando, só o que importa.
