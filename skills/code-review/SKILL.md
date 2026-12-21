---
name: code-review
description: Revisa as mudanças desde um ponto fixo (commit, branch, tag ou merge-base) em dois eixos separados. Padrões (o código segue os padrões escritos do repositório?) e Spec (o código faz o que a issue ou a spec pediu?). Roda os dois eixos em revisores paralelos e mostra os dois lado a lado. Use quando a pessoa quiser revisar um branch, um PR ou mudanças em andamento, pedir "revisa desde X", ou quando a skill implement chamar a revisão.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill code-review (MIT), traduzida e adaptada
---

Revisão em dois eixos do diff entre `HEAD` e um ponto fixo que a pessoa dá:

- **Padrões**: o código segue os padrões escritos deste repositório?
- **Spec**: o código implementa com fidelidade a issue, o PRD ou a spec de origem?

Os dois eixos rodam em **revisores paralelos** para um não sujar o contexto do outro. Depois esta skill junta o que eles acharam.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

O tracker já deve estar configurado. Se `docs/agents/issue-tracker.md` não existir, rode a parte "Repositório" da skill `setup-dascia-kit` (`../setup-dascia-kit/SKILL.md`).

## Processo

### 1. Fixe o ponto de comparação

O que a pessoa disse é o ponto fixo: um SHA de commit, um nome de branch, uma tag, `main`, `HEAD~5` etc. Se ela não disse, pergunte.

Guarde o comando do diff uma vez: `git diff <ponto-fixo>...HEAD` (três pontos, para comparar com o merge-base). Guarde também a lista de commits com `git log <ponto-fixo>..HEAD --oneline`.

Antes de seguir, confirme que o ponto fixo existe (`git rev-parse <ponto-fixo>`) e que o diff não está vazio. Uma referência errada ou um diff vazio têm que falhar aqui, e não dentro de dois revisores em paralelo.

### 2. Ache a fonte da spec

Procure a spec de origem nesta ordem:

1. Referências a issues nas mensagens de commit (`#123`, `Closes #45`, `!67` do GitLab etc.). Busque pelo caminho que `docs/agents/issue-tracker.md` descreve.
2. Um caminho que a pessoa passou junto com o pedido.
3. Um arquivo de PRD ou spec em `docs/`, `specs/` ou `.scratch/` que combine com o nome do branch ou da funcionalidade.
4. Se nada aparecer, pergunte à pessoa onde está a spec. Se ela disser que não existe, o revisor de **Spec** não roda e o relatório diz "sem spec disponível".

### 3. Ache as fontes de padrões

Qualquer coisa no repositório que diga como o código deve ser escrito, como `CODING_STANDARDS.md` ou `CONTRIBUTING.md`.

Além do que o repositório documenta, o eixo de Padrões sempre leva a **base de cheiros** abaixo: um conjunto fixo de cheiros de código do Fowler (_Refactoring_, capítulo 3) que vale mesmo quando o repositório não documenta nada. Duas regras valem para ela:

- **O repositório manda.** Um padrão documentado do repositório sempre ganha; onde ele aprova algo que a base marcaria, não aponte o cheiro.
- **Sempre é julgamento.** Cada cheiro é uma heurística com nome ("possível Inveja de Funcionalidade"), nunca uma violação dura. Como qualquer padrão daqui, pule o que as ferramentas já garantem.

Cada cheiro diz *o que é* → *como corrigir*. Compare com o diff:

- **Nome Misterioso**: uma função, variável ou tipo cujo nome não revela o que faz ou guarda. → renomeie; se nenhum nome honesto aparece, o design está turvo.
- **Código Duplicado**: a mesma forma de lógica aparece em mais de um trecho ou arquivo da mudança. → extraia a forma comum e chame dos dois lugares.
- **Inveja de Funcionalidade**: um método que mexe mais nos dados de outro objeto do que nos seus. → mova o método para junto dos dados que ele inveja.
- **Grupos de Dados**: os mesmos poucos campos ou parâmetros andam sempre juntos (um tipo querendo nascer). → junte num tipo só e passe esse tipo.
- **Obsessão por Primitivos**: um primitivo ou texto no lugar de um conceito do domínio que merece tipo próprio. → dê ao conceito um tipo pequeno só dele.
- **Switches Repetidos**: o mesmo `switch` ou cascata de `if` sobre o mesmo tipo se repete na mudança. → troque por polimorfismo, ou por um mapa que os dois lugares usam.
- **Cirurgia com Espingarda**: uma mudança lógica obriga edições espalhadas por muitos arquivos do diff. → junte num módulo o que muda junto.
- **Mudança Divergente**: um arquivo ou módulo é editado por vários motivos sem relação. → divida para cada módulo mudar por um motivo.
- **Generalidade Especulativa**: abstração, parâmetros ou ganchos acrescentados para necessidades que a spec não tem. → apague; volte ao simples até uma necessidade real aparecer.
- **Cadeias de Mensagens**: navegação longa `a.b().c().d()` da qual quem chama não deveria depender. → esconda o caminho atrás de um método no primeiro objeto.
- **Intermediário**: uma classe ou função que quase só repassa para outra. → corte e chame o alvo direto.
- **Herança Recusada**: uma subclasse ou implementação que ignora ou sobrescreve quase tudo o que herda. → largue a herança e use composição.

### 4. Abra os dois revisores em paralelo

Abra dois subagentes ao mesmo tempo, em segundo plano, se o seu agente tiver subagentes. Com o Orca em uso, os dois podem ser workers supervisionados do Orca (`orca orchestration worker-start --spec "<pedido>" --worktree current --agent <agente>`), inclusive de agentes diferentes (por exemplo Codex revisando o que o Claude escreveu). Se o seu agente não tem subagentes, faça os dois eixos você mesmo, um depois do outro, e não misture as anotações de um no outro.

**Pedido do revisor de Padrões**, com:

- O comando completo do diff e a lista de commits.
- A lista de arquivos de padrões que você achou no passo 3, **mais a base de cheiros do passo 3** colada inteira: o revisor não tem outro acesso a ela.
- A tarefa: "Relate, por arquivo ou trecho quando fizer sentido, (a) cada ponto em que o diff viola um padrão documentado, citando o padrão (arquivo e regra); e (b) qualquer cheiro da base que você notar, dizendo o nome e citando o trecho. Separe violação dura de julgamento: quebra de padrão documentado pode ser dura, cheiro da base é sempre julgamento, e um padrão documentado do repositório ganha da base. Pule o que as ferramentas já garantem. Menos de 400 palavras."

**Pedido do revisor de Spec**, com:

- O comando do diff e a lista de commits.
- O caminho ou o conteúdo da spec.
- A tarefa: "Relate (a) o que a spec pediu e está faltando ou pela metade; (b) comportamento no diff que ninguém pediu (escopo a mais); (c) o que parece implementado mas com implementação que parece errada. Cite a linha da spec em cada achado. Menos de 400 palavras."

Se não há spec, não abra o revisor de Spec e diga isso no relatório.

### 5. Junte

Mostre os dois relatórios sob `## Padrões` e `## Spec`, como vieram ou com uma limpeza leve. **Não** misture nem reordene os achados: os dois eixos são separados de propósito (veja _Por que dois eixos_).

Termine com uma linha de resumo: o total de achados por eixo e o problema mais grave _dentro de cada eixo_ (se houver). Não escolha um vencedor entre os eixos: é exatamente a reordenação que a separação existe para evitar.

## Por que dois eixos

Uma mudança pode passar num eixo e falhar no outro:

- Código que segue todos os padrões mas implementa a coisa errada → **Padrões passa, Spec falha.**
- Código que faz exatamente o que a issue pediu mas quebra as convenções do projeto → **Spec passa, Padrões falha.**

Relatar separado impede que um eixo esconda o outro.

## Notas por agente

- Claude Code: os dois revisores são duas chamadas da ferramenta Agent com o subagente `general-purpose`, numa mensagem só, para rodarem juntos.
- Codex: peça os dois subagentes de uma vez, cada um com o seu pedido.
