---
name: setup-dascia-kit
description: Configura o DascIA Kit. Na máquina, uma vez, confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o RTK e o superpowers, calcula quantos agentes e worktrees a máquina aguenta ao mesmo tempo e grava a seção "DascIA Kit, ambiente desta máquina" no arquivo de instruções global de cada agente (CLAUDE.md, AGENTS.md, GEMINI.md), com a seção do Orca quando ele está em uso. No repositório, uma vez por projeto, configura o tracker, os rótulos de triagem e a documentação do domínio. Use quando a pessoa digitar /setup-dascia-kit ou $setup-dascia-kit, pedir para configurar ou instalar o kit, ou quando outra skill do kit não achar a seção DascIA Kit nas instruções.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: original DascIA; a parte Repositório vem da skill setup-matt-pocock-skills de mattpocock/skills (MIT)
---

# Setup do DascIA Kit

O setup tem duas partes. A parte **Máquina** roda uma vez por máquina e prepara o agente: ela é o Passo 0 de todas as skills do kit. A parte **Repositório** roda uma vez por projeto e diz às skills onde ficam os tickets e a documentação do domínio.

Se a pessoa chamou o setup sem dizer qual parte, rode a Máquina e, se você estiver dentro de um repositório git, ofereça a Repositório no fim. Se uma skill do kit mandou você aqui só porque faltava a seção DascIA Kit, rode só a Máquina e volte para a skill.

Regras que valem nas duas partes:

1. Pergunte antes de instalar qualquer programa e antes de editar qualquer arquivo fora do repositório. Uma pergunta por vez, sempre com a resposta que você recomenda, escrita de um jeito que "sim" aceita a recomendação.
2. Explique em uma frase simples o que cada coisa é antes de perguntar. A pessoa pode ser iniciante.
3. Troque `<pasta-desta-skill>` pelo caminho absoluto da pasta onde está este SKILL.md em todos os comandos.
4. Os comandos de instalação de cada agente e de cada sistema estão em [INSTALAR.md](INSTALAR.md). Não invente comando: se o caso da pessoa não estiver lá, procure na documentação oficial e diga de onde tirou.

## Parte 1: Máquina

### 1. Diagnóstico

Rode:

```bash
node <pasta-desta-skill>/scripts/dascia.mjs ambiente
```

O script precisa do Node 18 ou mais novo. Sem Node, explique que ele é necessário para o kit e para o `npx skills`, e mostre como instalar (seção Node do `INSTALAR.md`).

O resultado diz a máquina (núcleos e memória), o agente em que você está rodando, os agentes instalados com o arquivo de instruções global de cada um, se o Orca está em uso, se o RTK está instalado e se cada agente tem o superpowers. Para conferir algum detalhe, rode de novo com `--json`. Mostre à pessoa um resumo curto, em linguagem simples.

### 2. Quais agentes configurar

Pergunte em quais agentes ela quer o kit configurado. Recomende o agente atual mais os que ela usa no dia a dia. Agente que só aparece porque sobrou uma pasta antiga não precisa entrar. Guarde a lista: ela vale para os passos 3, 4 e 6.

### 3. RTK

O RTK (Rust Token Killer, github.com/rtk-ai/rtk) é um programa que resume a saída dos comandos de terminal antes de ela chegar ao agente. Economiza de 60 a 90 por cento dos tokens nessas saídas, o que deixa as sessões mais longas e mais baratas.

1. Se o diagnóstico diz que o RTK está instalado e atualizado, siga para o passo 4. Se ele diz que a versão é antiga, ofereça atualizar e rodar o `rtk init` de novo em cada agente da lista do passo 2 (as versões antigas ligavam o RTK de outro jeito).
2. Se ele diz que existe um `rtk` que não é o Rust Token Killer (o `rtk gain` falhou), explique que outro programa com o mesmo nome está no caminho e mostre a correção do `INSTALAR.md`.
3. Se não está instalado, pergunte: "Posso instalar o RTK? É recomendado." Com o sim, instale pelo jeito do sistema da pessoa e ligue o RTK em cada agente da lista do passo 2, como o `INSTALAR.md` mostra. Confirme com `rtk --version` e `rtk gain`.

### 4. Superpowers

O superpowers (github.com/obra/superpowers, do Jesse Vincent) é um pacote de skills que ensina o agente a trabalhar com disciplina: brainstorming antes de criar, planos, TDD, depuração sistemática e verificação antes de dizer que terminou. Ele completa o kit.

Para cada agente da lista do passo 2 que ainda não tem o superpowers, pergunte uma vez só, citando todos: "Posso instalar o superpowers no Claude Code e no Codex? É recomendado." Com o sim, siga o `INSTALAR.md`. Alguns agentes só instalam plugin por um comando digitado dentro deles (como `/plugin install` no Claude Code): quando for assim e você não conseguir rodar pelo terminal, diga à pessoa exatamente o que digitar e espere ela confirmar.

### 5. Orca e paralelismo

O Orca é um app que cria worktrees e roda vários agentes em paralelo, cada um com o seu terminal. O diagnóstico diz se ele está em uso nesta máquina.

1. Com o Orca em uso, a seção do Orca entra no bloco de cada agente, com o `--agent` certo para aquele agente. Se o arquivo de instruções já tem uma seção "## Orca: worktrees e agentes em paralelo" solta, o script troca essa seção pela versão de dentro do bloco: avise a pessoa.
2. Sem o Orca, a seção não entra e o kit usa `git worktree` e os subagentes do próprio agente. Não insista no Orca; diga em uma frase que ele existe e que é opcional.
3. Mostre os números recomendados ("até N agentes em paralelo e até M worktrees pesados ao mesmo tempo") e a conta em uma frase: cada agente usa de meio a um GB de memória, testes, build e navegador sem janela pesam mais, e o sistema fica com uma reserva. Pergunte se pode usar esses números. A pessoa pode pedir outros; worktrees nunca passam de agentes.

### 6. Gravar o bloco

Para cada agente da lista do passo 2, primeiro simule e mostre o bloco:

```bash
node <pasta-desta-skill>/scripts/dascia.mjs gravar --agente <id> --simular
```

Com o ok da pessoa, grave de verdade (acrescente `--agentes N --worktrees M` se ela mudou os números, e `--sem-orca` se ela não quiser a seção do Orca):

```bash
node <pasta-desta-skill>/scripts/dascia.mjs gravar --agente <id>
```

O script guarda uma cópia do arquivo antigo ao lado dele (`.antes-do-dascia-<data>`), troca o bloco entre `<!-- dascia-kit:inicio -->` e `<!-- dascia-kit:fim -->` quando ele já existe e não mexe no resto do arquivo. Rodar de novo só atualiza o bloco. Para tirar o bloco, use `remover` no lugar de `gravar`.

Agente sem arquivo de instruções global (o Cursor guarda as regras do usuário na configuração): rode `node <pasta-desta-skill>/scripts/dascia.mjs bloco --agente <id>`, mostre o texto e diga onde colar (veja o `INSTALAR.md`).

### 7. Fechar a parte Máquina

Diga o que mudou em cada agente (arquivo, cópia de segurança, o que foi instalado) e peça para a pessoa abrir uma sessão nova do agente, porque as instruções globais só são lidas no começo da sessão. Se uma skill do kit mandou você aqui, volte para ela.

## Parte 2: Repositório

Prepara o que as skills de engenharia do kit (`to-spec`, `to-tickets`, `to-tickets-using-prototype`, `implement`, `code-review`) esperam de cada repositório: onde ficam as issues, quais rótulos de triagem usar e onde fica a documentação do domínio. Explore, mostre o que achou, confirme com a pessoa e só então escreva.

### 1. Explore

Olhe o repositório, sem supor nada:

- `git remote -v` e `.git/config`: é um repositório do GitHub ou do GitLab? Qual?
- `CLAUDE.md` e `AGENTS.md` na raiz: algum existe? Já tem uma seção `## Skills do agente`?
- `CONTEXT.md` e `CONTEXT-MAP.md` na raiz (ou `GLOSSARY.md`, se o projeto usa esse nome).
- `docs/adr/` e qualquer `src/*/docs/adr/`.
- `docs/agents/`: este setup já rodou antes?
- `.scratch/`: sinal de que o projeto já usa tickets em markdown local.
- `.github/workflows/` ou `.gitlab-ci.yml`: existe esteira que testa cada mudança?
- Quantos contextos delimitados (bounded contexts, no sentido do DDD) existem. Quase todo repositório tem um só.

### 2. Mostre o que achou e pergunte

Resuma o que existe e o que falta. Depois vá seção por seção, uma resposta por vez, sempre começando pela recomendação. Pule a seção que a exploração já resolveu.

**Seção A: tracker.** O tracker é onde as issues deste repositório moram. As skills `to-spec`, `to-tickets` e `implement` leem e escrevem nele. Se o `git remote` aponta para o GitHub, recomende o GitHub; se aponta para o GitLab, o GitLab. Senão, ou se a pessoa preferir, ofereça:

- **GitHub**: as issues ficam no GitHub do repositório (usa o CLI `gh`)
- **GitLab**: as issues ficam no GitLab do repositório (usa o CLI `glab`)
- **Markdown local**: as issues ficam como arquivos em `.scratch/<funcionalidade>/` dentro do repositório (bom para projeto solo ou sem remoto)
- **Outro** (Jira, Linear etc.): peça para a pessoa descrever o fluxo num parágrafo e registre como texto livre

Um tracker no GitHub ou no GitLab precisa de um repositório que responda. Se a pessoa escolher um deles e nenhum remoto aponta para lá, peça a URL e ligue (`git init` se precisar, `git remote add origin <url>`). Está pronto quando `gh repo view` ou `glab repo view` mostra o projeto de dentro da pasta; se não mostrar, pare e diga o que falta.

**Seção B: rótulos de triagem.** Pergunte só: "Mantenho os rótulos de triagem padrão? (recomendado: sim)". Os padrões são `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` e `wontfix`. Só se a pessoa disser não, colete os nomes que o tracker dela já usa.

**Seção C: documentação do domínio.** O padrão é **um contexto** (um `CONTEXT.md` e `docs/adr/` na raiz). Escreva assim sem perguntar. Ofereça **vários contextos** (um `CONTEXT-MAP.md` na raiz apontando um `CONTEXT.md` por contexto) só quando a exploração achou vários contextos delimitados.

### 3. Confirme e escreva

Mostre um rascunho da seção abaixo e do conteúdo de `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md` e `docs/agents/domain.md`. Deixe a pessoa editar antes de gravar.

Escolha o arquivo: se existe `CLAUDE.md`, edite ele; senão, se existe `AGENTS.md`, edite ele; se nenhum existe, pergunte qual criar. Nunca crie um quando o outro já existe. Se a seção `## Skills do agente` já existe, atualize no lugar, sem duplicar, e sem mexer no resto do arquivo.

```markdown
## Skills do agente

### Tracker

[uma linha sobre onde as issues ficam]. Veja `docs/agents/issue-tracker.md`.

### Rótulos de triagem

[uma linha sobre os rótulos]. Veja `docs/agents/triage-labels.md`.

### Documentação do domínio

[uma linha: "um contexto" ou "vários contextos"]. Veja `docs/agents/domain.md`.
```

Escreva os arquivos de `docs/agents/` partindo dos modelos da pasta `repositorio/` desta skill:

- [repositorio/issue-tracker-github.md](repositorio/issue-tracker-github.md): tracker no GitHub
- [repositorio/issue-tracker-gitlab.md](repositorio/issue-tracker-gitlab.md): tracker no GitLab
- [repositorio/issue-tracker-local.md](repositorio/issue-tracker-local.md): tracker em markdown local
- [repositorio/triage-labels.md](repositorio/triage-labels.md): os rótulos de triagem
- [repositorio/domain.md](repositorio/domain.md): como ler a documentação do domínio

Para um tracker "outro", escreva `docs/agents/issue-tracker.md` do zero com a descrição da pessoa.

No GitHub ou no GitLab, crie os rótulos que o tracker ainda não tem (`gh label create` ou `glab label create`).

### 4. Fechar a parte Repositório

Diga que o setup do repositório terminou e que a pessoa pode editar os arquivos de `docs/agents/` à mão quando quiser. Só é preciso rodar esta parte de novo para trocar de tracker ou recomeçar. Sugira começar o fluxo pela skill `grill-with-docs`. Se o repositório já tem código rodando e nenhuma esteira, diga em uma frase o que ela faz e ofereça a skill `ci-cd` (`../ci-cd/SKILL.md`).

## Notas por agente

- Claude Code: dentro do Orca, o Claude Code roda com `CLAUDE_CONFIG_DIR` apontando para um perfil cujo `CLAUDE.md` só importa o `~/.claude/CLAUDE.md`. O script percebe isso e grava no arquivo importado, que é o da pessoa.
- Codex: o arquivo global é o `AGENTS.md` dentro de `CODEX_HOME` (por padrão `~/.codex`).
- Cursor: não tem arquivo global de instruções; o bloco vai nas regras do usuário, na configuração do Cursor.
