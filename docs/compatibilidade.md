# Compatibilidade do DascIA Kit entre agentes de código

Pesquisa feita e conferida em 21/12/2026. Cada linha de tabela traz a fonte (documentação oficial, repositório ou changelog) e a data em que foi conferida. Quando a fonte não confirmou um fato, a célula diz "não confirmado". Quando o fato veio de um teste na máquina de teste, a célula diz "observado" e mostra o comando.

Notícia que muda o mapa: em 30/11/2026 o Cursor virou **Grok Build** (a SpaceX comprou o Cursor em agosto). O app de desktop do Cursor agora se chama Grok Build (Agents Window). O "Grok CLI" agora é o **Grok Build TUI** (comando `grok`), que roda o motor de agente do Cursor. O antigo `cursor-agent` continua como "legacy CLI". Os links `cursor.com/docs` redirecionam para `docs.grok.com`. Fonte: [Cursor is now Grok Build](https://grok.com/news/cursor-is-now-grok-build) e [Cursor is now a part of SpaceX](https://cursor.com/blog/joining-spacex), conferidas em 21/12/2026.

## Resumo: 10 recomendações práticas para o kit

1. Mantenha cada skill em `skills/<nome>/SKILL.md`, com `name` igual ao nome da pasta e nenhum `SKILL.md` aninhado. Esse formato funciona no CLI de skills, nos plugins de todos os agentes e no validador oficial.
2. Crie `.claude-plugin/plugin.json` e `.claude-plugin/marketplace.json` (plugin com `"source": "./"`, marketplace e plugin com o nome `dascia-kit`). Esse par atende Claude Code, Codex, Copilot CLI, Grok Build TUI e Factory Droid, que leem o formato do Claude.
3. Crie `gemini-extension.json` na raiz (`name`, `version`, `description`). O Gemini CLI carrega a pasta `skills/` da extensão.
4. Opcional: um `plugin.json` na raiz no padrão aberto Agent Plugins (com `$schema` 1.0.0), que Codex, Grok Build, Copilot e Kiro já leem. Não precisa de `.codex-plugin/` nem `.cursor-plugin/`: eles só servem para lojas oficiais.
5. No README, o comando principal deve ser `npx skills add anwarhermuche/dascia-kit --skill '*' -g -a <agentes> -y`. Ele copia para `~/.agents/skills` e cria link para o Claude Code, que é o único que não lê essa pasta.
6. Ofereça o plugin como segunda opção por agente (seção 5) e avise: escolha um caminho só por agente, senão cada skill aparece duas vezes.
7. O setup deve escrever a seção "DascIA Kit: ambiente desta máquina" no arquivo global de cada agente usado (tabela da seção 3). Cursor desktop (Grok Build Agents Window) não tem arquivo global: o setup mostra o texto e pede para colar em Customize, Rules.
8. Dentro do Orca, `CLAUDE_CONFIG_DIR` aponta para um perfil do Orca cujo `CLAUDE.md` só tem `@~/.claude/CLAUDE.md`. O setup deve escrever em `~/.claude/CLAUDE.md` e conferir que o perfil importa esse arquivo.
9. O validador oficial (`skills-ref validate`) reprova os campos que não estão no padrão. Decisão do kit: o `argument-hint` saiu (era só cosmético) e o `disable-model-invocation` ficou nas quatro skills do fluxo que só devem rodar quando a pessoa chama (Claude Code, Grok Build e VS Code usam o campo), com o equivalente do OpenCode em `metadata` (`opencode/autoinvoke: "false"`) e o do Codex em `agents/openai.yaml`. Esse é o único aviso aceito do `skills-ref`.
10. Para detectar o ambiente, o setup usa: `ORCA_CLI_COMMAND` ou `orca` no PATH (`orca-ide` no Linux) para o Orca; `rtk gain` para o RTK (a versão nova é a 1.4.0; o setup avisa quando a instalada é anterior à 1.0); os arquivos da seção 7 para o superpowers; e `AI_AGENT`, `CLAUDECODE`, `CODEX_THREAD_ID`, `GEMINI_CLI`, `OPENCODE` para saber em qual agente está rodando.

---

## 1. O padrão aberto Agent Skills (agentskills.io)

O padrão foi criado pela Anthropic e hoje é um projeto aberto da LF Projects. Ele define só o que vai dentro da pasta da skill. Ele não define onde as pastas ficam no disco.

### 1.1 Campos do frontmatter e limites

| Campo | Obrigatório | Regra | Fonte (conferida em) |
|---|---|---|---|
| `name` | Sim | 1 a 64 caracteres. Só letras minúsculas, números e hífen. Não começa nem termina com hífen. Não tem `--`. Igual ao nome da pasta. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `description` | Sim | 1 a 1024 caracteres. Diz o que faz e quando usar. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `license` | Não | Nome da licença ou arquivo de licença junto da skill. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `compatibility` | Não | 1 a 500 caracteres. Requisitos de ambiente (produto, pacotes, rede). | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `metadata` | Não | Mapa de texto para texto. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `allowed-tools` | Não | Texto com ferramentas separadas por espaço. Experimental. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| Qualquer outro campo | Não previsto | O validador oficial reprova com "Unexpected fields in frontmatter". | [validator.py](https://github.com/agentskills/agentskills/blob/main/skills-ref/src/skills_ref/validator.py), 21/12/2026 |
| Tipo de `allowed-tools` e `metadata` | Não checado | O validador só checa `name`, `description` e `compatibility`. Uma lista YAML em `allowed-tools` passa no `skills-ref`, mas foge da especificação. | [validator.py](https://github.com/agentskills/agentskills/blob/main/skills-ref/src/skills_ref/validator.py), 21/12/2026 |

O guia para quem implementa clientes pede validação leniente: carregar a skill mesmo com nome diferente da pasta ou longo demais, e só pular quando falta `description` ou o YAML não abre. Fonte: [How to add skills support](https://agentskills.io/client-implementation/adding-skills-support), 21/12/2026.

### 1.2 Estrutura de pasta

| Item | Regra | Fonte (conferida em) |
|---|---|---|
| `SKILL.md` | Obrigatório. Frontmatter YAML e depois Markdown. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| `scripts/`, `references/`, `assets/` | Opcionais. Qualquer outro arquivo também pode existir. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| Tamanho | `SKILL.md` com menos de 500 linhas e menos de 5000 tokens. O resto vai para arquivos citados. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| Referências | Caminho relativo à raiz da skill, um nível de profundidade. | [Especificação](https://agentskills.io/specification), 21/12/2026 |
| Pastas compartilhadas | `.agents/skills/` (projeto) e `~/.agents/skills/` (usuário) são a convenção recomendada entre clientes. Muitos também leem `.claude/skills/`. | [How to add skills support](https://agentskills.io/client-implementation/adding-skills-support), 21/12/2026 |

### 1.3 Validador oficial

| Item | Valor | Fonte (conferida em) |
|---|---|---|
| Nome | `skills-ref` (biblioteca de referência, "só para demonstração", Apache 2.0) | [README do skills-ref](https://github.com/agentskills/agentskills/blob/main/skills-ref/README.md), 21/12/2026 |
| Instalação | Não está no PyPI. Clone `agentskills/agentskills`, entre em `skills-ref/` e rode `python -m venv .venv && source .venv/bin/activate && pip install -e .` (ou `uv sync`). | [README do skills-ref](https://github.com/agentskills/agentskills/blob/main/skills-ref/README.md), 21/12/2026 |
| Comandos | `skills-ref validate <pasta>`, `skills-ref read-properties <pasta>`, `skills-ref to-prompt <pastas...>` | [README do skills-ref](https://github.com/agentskills/agentskills/blob/main/skills-ref/README.md), 21/12/2026 |
| Resultado no kit (01h11) | Passam: code-review, domain-modeling, grilling, setup-dascia-kit, tdd, to-prototype, to-tickets-using-prototype. Reprovam por `disable-model-invocation`: grill-with-docs, implement, to-spec, to-tickets. Reprova por `argument-hint`: security-audit. | Observado: `skills-ref validate skills/<nome>` num venv em `/tmp`, commit `83021e2` do agentskills, 21/12/2026 |

### 1.4 Quem adota o padrão

| Grupo | Produtos listados | Fonte (conferida em) |
|---|---|---|
| Agentes de código pedidos nesta pesquisa | Claude Code, ChatGPT e Codex, Gemini CLI, OpenCode, Cursor, GitHub Copilot, VS Code, Amp, pi, Factory, Kiro, Goose, Junie, Roo Code, Mistral Vibe, OpenHands, TRAE, Mux, Emdash | [Client Showcase](https://agentskills.io/clients), 21/12/2026 |
| Outros na vitrine | Tabnine, Letta, Pulumi Neo, Snowflake Cortex Code, Databricks Genie Code, Command Code, Firebender, Qodo, OpenClaw, Hermes Agent, Laravel Boost, Spring AI, Claude (app), entre outros | [Client Showcase](https://agentskills.io/clients), 21/12/2026 |
| Windsurf | Usa o padrão e cita agentskills.io na doc, mas não aparece na vitrine | [Skills do Cascade](https://docs.windsurf.com/pt-BR/windsurf/cascade/skills), 21/12/2026 |
| oh-my-pi | Lê `SKILL.md` no mesmo formato, mas não aparece na vitrine | [skills.mdx do oh-my-pi](https://github.com/can1357/oh-my-pi/blob/main/site/src/routes/docs/pages/skills.mdx), 21/12/2026 |

### 1.5 Campos extras que cada agente entende

| Agente | Campos além do padrão | Fonte (conferida em) |
|---|---|---|
| Claude Code | `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell` (e aceita `allowed-tools` como texto ou lista) | [Skills do Claude Code](https://code.claude.com/docs/en/skills), 21/12/2026 |
| Grok Build TUI | `when-to-use`, `paths`, `argument-hint`, `user-invocable`, `disable-model-invocation`; aceita e ignora `model`, `effort`, `license`, `compatibility` | [Skills, plugins & marketplaces](https://docs.grok.com/build/features/skills-plugins-marketplaces), 21/12/2026 |
| Grok Build Agents Window (ex-Cursor) | `paths`, `disable-model-invocation`, `icon`, `color`, `metadata`, `globs` (legado) | [Agent skills](https://docs.grok.com/build/agents-window/skills), 21/12/2026 |
| VS Code (Copilot) | `user-invocable`, `disable-model-invocation` | [Use Agent Skills in VS Code](https://code.visualstudio.com/docs/copilot/customization/agent-skills), 21/12/2026 |
| OpenCode | `metadata.opencode/autoinvoke: false` esconde a skill do modelo | [Skills do OpenCode](https://opencode.ai/docs/skills/), 21/12/2026 |
| Codex | Lê `agents/openai.yaml` na pasta da skill: `interface` (nome de exibição, ícones, prompt padrão), `policy.allow_implicit_invocation` (padrão `true`), `dependencies` (MCP) | [Build skills (Codex)](https://learn.chatgpt.com/docs/build-skills), 21/12/2026 |

---

## 2. Pastas de skills de cada agente

"Lê `~/.agents/skills`" e "Lê `.agents/skills`" dizem se o agente enxerga a pasta compartilhada sem link.

| Agente | Global (usuário) | Projeto | Lê `~/.agents/skills` | Lê `.agents/skills` | Fonte (conferida em) |
|---|---|---|---|---|---|
| Claude Code | `~/.claude/skills/<nome>/SKILL.md` (ou `$CLAUDE_CONFIG_DIR/skills`, segundo o CLI de skills) | `.claude/skills/` na pasta e nos pais até a raiz do repo; `.claude/skills/` em subpastas carrega sob demanda | Não (a doc só cita `~/.claude/skills`) | Não | [Skills](https://code.claude.com/docs/en/skills), 21/12/2026; código do `skills` 1.12.1 |
| Codex | `$HOME/.agents/skills`; admin em `/etc/codex/skills`; o CLI de skills ainda trata `$CODEX_HOME/skills` como pasta antiga | `.agents/skills` na pasta e nos pais até a raiz do repo | Sim | Sim | [Build skills](https://learn.chatgpt.com/docs/build-skills), 21/12/2026 |
| Gemini CLI | `~/.gemini/skills/` ou `~/.agents/skills/` | `.gemini/skills/` ou `.agents/skills/` (a `.agents` vence no empate) | Sim | Sim | [Agent Skills do Gemini CLI](https://geminicli.com/docs/cli/skills/), 21/12/2026 |
| OpenCode | `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` | `.opencode/skills`, `.claude/skills`, `.agents/skills` (sobe até a raiz do disco; até 6 níveis abaixo) | Sim | Sim | [Skills do OpenCode](https://opencode.ai/docs/skills/), 21/12/2026 |
| Cursor desktop (Grok Build Agents Window) e `cursor-agent` | `~/.agents/skills/`, `~/.cursor/skills/` (a página também lista `.grok`, `.claude` e `.codex`, mas a tabela por superfície dá só essas duas ao Agents Window) | `.agents/skills/`, `.cursor/skills/` | Sim | Sim | [Agent skills](https://docs.grok.com/build/agents-window/skills), [Customize overview](https://docs.grok.com/build/agents-window/customize-cursor), 21/12/2026 |
| Grok Build TUI (`grok`, antigo Grok CLI) | `~/.grok/skills/`, `~/.agents/skills/`, `~/.claude/skills/`, `~/.cursor/skills/` | `.grok/skills/` subindo até a raiz do repo, `.agents/skills/`, `.claude/skills/`, `.cursor/skills/` | Sim | Sim | [Skills, plugins & marketplaces](https://docs.grok.com/build/features/skills-plugins-marketplaces), [08-skills.md](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md), 21/12/2026 |
| GitHub Copilot CLI | `~/.copilot/skills/`, `~/.agents/skills/`, mais `COPILOT_SKILLS_DIRS` | `.github/skills/`, `.agents/skills/`, `.claude/skills/` | Sim | Sim | [CLI command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference), 21/12/2026 |
| GitHub Copilot no VS Code (Copilot harness) | `~/.copilot/skills` ou `~/.agents/skills` | `.github/skills` ou `.agents/skills` | Sim | Sim | [Migrate customizations](https://code.visualstudio.com/docs/agent-customization/migrate-customizations), [Agent Skills reference](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference), 21/12/2026 |
| Amp | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.config/amp/skills/`, `~/.claude/skills/`, `~/.claude/plugins/cache/` | `.agents/skills/` e `.claude/skills/` na pasta e nos pais (busca até 5 níveis) | Sim | Sim | [Skills do Amp](https://ampcode.com/docs/customize/skills), 21/12/2026 |
| Pi | `~/.pi/agent/skills/`, `~/.agents/skills/` | `.pi/skills/`, `.agents/skills/` na pasta e nos pais até a raiz do repo (só depois de confiar no projeto) | Sim | Sim | [Skills do Pi](https://docs.pi.dev/latest/skills), [skills.md](https://github.com/badlogic/pi-mono/blob/351efc82/packages/coding-agent/docs/skills.md), 21/12/2026 |
| oh-my-pi (`omp`) | `~/.omp/agent/skills/`, `~/.agents/skills/` ou `~/.agent/skills/`. Não lê `~/.claude/skills` nem `~/.codex/skills` | `.omp/skills/`, `.claude/skills/`, `.agents/skills/` ou `.agent/skills/` até a raiz do repo | Sim | Sim | [skills.mdx do oh-my-pi](https://github.com/can1357/oh-my-pi/blob/main/site/src/routes/docs/pages/skills.mdx), 21/12/2026 |
| Windsurf | `~/.codeium/windsurf/skills/`; sistema em `/Library/Application Support/Windsurf/skills/` (macOS) | `.windsurf/skills/`; `.claude/skills/` só se ativar a leitura do Claude Code | Sim | Sim | [Skills do Cascade](https://docs.windsurf.com/pt-BR/windsurf/cascade/skills), 21/12/2026 |
| Kiro | `~/.kiro/skills/` | `.kiro/skills/` | Sim, no Kiro CLI 3.7.1 ou mais novo. No IDE: não confirmado | Sim, no Kiro CLI 3.7.1 ou mais novo. No IDE: não confirmado | [Agent Skills do Kiro](https://kiro.dev/docs/skills/), 21/12/2026 |
| Factory Droid | `~/.factory/skills/`, `~/.agents/skills/**`, `~/.agent/skills/**` | `.factory/skills/`, `.agents/skills/**`, `.agent/skills/**` (busca recursiva; a primeira pasta com `SKILL.md` é a skill) | Sim | Sim | [Skills do Droid](https://docs.factory.com/harness/skills), 21/12/2026 |

Conclusão prática: só o Claude Code exige link ou cópia em `~/.claude/skills`. Todos os outros da lista leem `~/.agents/skills` direto (o Kiro IDE não está confirmado).

---

## 3. Arquivo de instruções global de cada agente

| Agente | Arquivo global | Variável que muda o lugar | Observação | Fonte (conferida em) |
|---|---|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` (regras modulares em `~/.claude/rules/`) | `CLAUDE_CONFIG_DIR` (o arquivo vira `$CLAUDE_CONFIG_DIR/CLAUDE.md`) | Lê `AGENTS.md` de projeto (v2.1.277 ou mais novo), mas o global continua sendo `CLAUDE.md` | [Memory](https://code.claude.com/docs/en/memory), [Env vars](https://code.claude.com/docs/en/env-vars), 21/12/2026 |
| Claude Code dentro do Orca | `$CLAUDE_CONFIG_DIR/CLAUDE.md`, que contém só `@~/.claude/CLAUDE.md` | `CLAUDE_CONFIG_DIR=~/Library/Application Support/orca/claude-profiles/<id>/home` | O perfil liga `plugins/` e `skills/` às pastas de `~/.claude` (links simbólicos), então as skills e os plugins são os mesmos dentro e fora do Orca | Observado: `cat "$CLAUDE_CONFIG_DIR/CLAUDE.md"` e `ls -la "$CLAUDE_CONFIG_DIR"`, Orca 1.4.316, 21/12/2026. Não achei na doc do Orca |
| Codex | `~/.codex/AGENTS.md` (ou `AGENTS.override.md` para troca temporária) | `CODEX_HOME` | Limite de 32 KiB somando tudo (`project_doc_max_bytes`) | [AGENTS.md no Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md), 21/12/2026 |
| Gemini CLI | `~/.gemini/GEMINI.md` | `GEMINI_CLI_HOME` (o CLI cria `.gemini` dentro dela) | O nome do arquivo muda com `context.fileName` no `settings.json` (por exemplo `["AGENTS.md", "GEMINI.md"]`) | [GEMINI.md](https://geminicli.com/docs/cli/gemini-md/), [configuration.md](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md), 21/12/2026 |
| OpenCode | `~/.config/opencode/AGENTS.md` | Não confirmado na doc oficial (o código lê `OPENCODE_CONFIG_DIR`) | Sem esse arquivo, usa `~/.claude/CLAUDE.md`. `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` desliga esse uso | [Rules do OpenCode](https://opencode.ai/docs/rules/), 21/12/2026 |
| Cursor desktop (Grok Build Agents Window) | Nenhum. User Rules ficam só na interface (Customize, Rules) | Não se aplica | Projeto: `.cursor/rules/*.mdc` e `AGENTS.md` | [Rules](https://docs.grok.com/build/agents-window/rules), 21/12/2026 |
| `cursor-agent` (legacy CLI) | Não confirmado (a tabela de pastas do usuário não cita arquivo de regras) | Não confirmado | Lê `~/.cursor/skills`, `~/.agents/skills`, `~/.cursor/mcp.json` | [Customize overview](https://docs.grok.com/build/agents-window/customize-cursor), 21/12/2026 |
| Grok Build TUI (`grok`) | `~/.grok/AGENTS.md` (também aceita `Agents.md`, `AGENT.md`, `CLAUDE.md`, `Claude.md`) | `GROK_HOME` | Verifique com `grok inspect` | [AGENTS.md (Terminal UI)](https://docs.grok.com/build/features/project-rules), [Settings reference](https://docs.grok.com/build/settings/reference), 21/12/2026 |
| GitHub Copilot CLI | `~/.copilot/copilot-instructions.md` e `~/.copilot/instructions/**/*.instructions.md` | `COPILOT_HOME`; pastas extras em `COPILOT_CUSTOM_INSTRUCTIONS_DIRS` | No projeto lê `AGENTS.md`, `CLAUDE.md` e `GEMINI.md` | [Custom instructions](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions), 21/12/2026 |
| VS Code (Copilot harness) | `~/.copilot/copilot-instructions.md` e `~/.copilot/instructions/` | Não confirmado (o VS Code não herda `COPILOT_HOME` na doc) | O harness "Local" antigo guardava no perfil do VS Code, só pela interface, e sai em fevereiro de 2027 | [Custom instructions reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference), 21/12/2026 |
| Amp | `~/.config/amp/AGENTS.md` e `~/.config/AGENTS.md` (os dois são lidos) | Não confirmado | Também há "Global AGENTS.md" pessoal na interface web | [AGENTS.md do Amp](https://ampcode.com/docs/customize/agents-md), 21/12/2026 |
| Pi | `~/.pi/agent/AGENTS.md` (ou `AGENTS.override.md`, `CLAUDE.md`) | `PI_CODING_AGENT_DIR` | | [Configuration do Pi](https://docs.pi.dev/latest/configuration), 21/12/2026 |
| oh-my-pi | `~/.omp/agent/AGENTS.md` (regras fixas em `~/.omp/agent/RULES.md`); também lê `~/.agents/AGENTS.md` | `PI_CODING_AGENT_DIR`, `PI_CONFIG_DIR`, `OMP_PROFILE` (perfil vai para `~/.omp/profiles/<nome>/agent`) | Nunca lê `~/.claude`, `~/.codex` ou `~/.config/opencode` | [context-files.md](https://github.com/can1357/oh-my-pi/blob/main/docs/context-files.md), 21/12/2026 |
| Windsurf | `~/.codeium/windsurf/memories/global_rules.md` (limite de 6.000 caracteres, sem frontmatter) | Não confirmado | | [Memories & Rules](https://docs.windsurf.com/zh/windsurf/cascade/memories), 21/12/2026 |
| Kiro | Pasta `~/.kiro/steering/` (qualquer `.md`, inclusive `AGENTS.md`) | Não confirmado | Não existe na versão Web | [Steering do Kiro](https://kiro.dev/docs/steering/), 21/12/2026 |
| Factory Droid | `~/.factory/AGENTS.md` (também lê `~/.agents/` e `~/.agent/`) | Não confirmado | Aceita `AGENTS.md`, `agents.md`, `Agents.md`, `CLAUDE.md`, `Claude.md` | [AGENTS.md do Droid](https://docs.factory.com/harness/agents-md), 21/12/2026 |

Sem arquivo global (só interface): Cursor desktop (Grok Build Agents Window) e o harness "Local" antigo do VS Code. Para o `cursor-agent` não achei confirmação.

---

## 4. CLI comunitário de skills (`npx skills`, vercel-labs/skills)

Versão conferida: `skills` 1.12.1, publicada no npm em 21/12/2026 às 03h06 (UTC). Repositório: [vercel-labs/skills](https://github.com/vercel-labs/skills), licença MIT. Os comandos abaixo saíram de `npx -y skills@1.12.1 --help` e do código em `dist/_chunks/` do pacote. Conferido em 21/12/2026.

### 4.1 Comandos e flags

| Comando ou flag | O que faz | Fonte (conferida em) |
|---|---|---|
| `skills add <fonte>` (alias `a`) | Instala de `dono/repo`, URL do GitHub, URL git ou pasta local | `--help` do `skills` 1.12.1, 21/12/2026 |
| `-g`, `--global` | Instala no usuário em vez do projeto | `--help` do `skills` 1.12.1, 21/12/2026 |
| `-a`, `--agent <agentes>` | Escolhe os agentes (vários separados por espaço, ou `'*'` para todos) | `--help` do `skills` 1.12.1, 21/12/2026 |
| `-s`, `--skill <skills>` | Escolhe as skills (`'*'` para todas) | `--help` do `skills` 1.12.1, 21/12/2026 |
| `-l`, `--list` | Só lista as skills do repositório, sem instalar | `--help` do `skills` 1.12.1, 21/12/2026 |
| `-y`, `--yes` | Pula as confirmações | `--help` do `skills` 1.12.1, 21/12/2026 |
| `--all` | Atalho para `--skill '*' --agent '*' -y` | `--help` do `skills` 1.12.1, 21/12/2026 |
| `--copy` | Copia em vez de criar link | `--help` do `skills` 1.12.1, 21/12/2026 |
| `--full-depth` | Procura em todas as subpastas mesmo quando já achou skills | `--help` do `skills` 1.12.1, 21/12/2026 |
| `skills list` (`ls`), `-g`, `-a`, `--json` | Lista o que está instalado | `--help` do `skills` 1.12.1, 21/12/2026 |
| `skills remove`, `skills update`, `skills find`, `skills use`, `skills init` | Remover, atualizar, buscar em skills.sh, usar sem instalar, criar skill | `--help` do `skills` 1.12.1, 21/12/2026 |
| Rodando dentro de um agente | Força `-y`. Sem `-a`, instala só para o agente detectado mais a pasta universal. Detecta pelo pacote `@vercel/detect-agent` | Código `dist/_chunks/add.mjs` do `skills` 1.12.1, 21/12/2026 |

Consequência para o setup do kit: quando ele rodar `npx skills add` de dentro de um agente, precisa passar `-a` com todos os agentes que a pessoa usa. Senão só o agente atual recebe o link.

### 4.2 Ids dos agentes pedidos

| Agente | Id no `-a` | Pasta global onde instala | Pasta de projeto | Fonte (conferida em) |
|---|---|---|---|---|
| Claude Code | `claude-code` | `~/.claude/skills` (ou `$CLAUDE_CONFIG_DIR/skills`) | `.claude/skills` | Código `discovery.mjs` do `skills` 1.12.1, 21/12/2026 |
| Codex | `codex` | `~/.agents/skills` | `.agents/skills` | Idem |
| Gemini CLI | `gemini-cli` | `~/.agents/skills` | `.agents/skills` | Idem |
| OpenCode | `opencode` | `~/.agents/skills` | `.agents/skills` | Idem |
| Cursor | `cursor` | `~/.agents/skills` | `.agents/skills` | Idem |
| GitHub Copilot | `github-copilot` | `~/.agents/skills` | `.agents/skills` | Idem |
| Amp | `amp` | `~/.agents/skills` | `.agents/skills` | Idem |
| Pi | `pi` | `~/.agents/skills` | `.agents/skills` | Idem |
| oh-my-pi | Não existe id. Use `universal` (o omp lê `~/.agents/skills`) | `~/.agents/skills` | `.agents/skills` | Idem; seção 2 |
| Windsurf | `windsurf` | `~/.agents/skills` | `.agents/skills` | Idem |
| Kiro | `kiro-cli` | `~/.agents/skills` | `.agents/skills` | Idem |
| Factory Droid | `droid` | `~/.agents/skills` | `.agents/skills` | Idem |
| Grok Build TUI | `grok` (nome de exibição "Grok Build") | `~/.agents/skills` | `.agents/skills` | Idem |
| Só a pasta compartilhada | `universal` | `~/.agents/skills` | `.agents/skills` | Idem |

### 4.3 Como ele descobre skills num repositório

| Regra | Detalhe | Fonte (conferida em) |
|---|---|---|
| `SKILL.md` na raiz | Vira uma skill só e a busca para (a não ser com `--full-depth`) | Código `discovery.mjs` do `skills` 1.12.1, 21/12/2026 |
| Pastas prioritárias | A raiz (1 nível), `skills/`, `skills/.curated`, `skills/.experimental`, `skills/.system` e todas as pastas de skills de agentes (`.claude/skills`, `.agents/skills` e outras), até 3 níveis | Idem |
| Plugins do Claude | Lê `.claude-plugin/marketplace.json` e `.claude-plugin/plugin.json`. Usa os caminhos do campo `skills` (que precisam começar com `./`) e a pasta `skills/` de cada plugin | Idem |
| Arquivo próprio | `skills.sh.json` pode listar pastas extras | Idem |
| `SKILL.md` aninhado | Quando uma pasta tem `SKILL.md`, ele não desce dentro dela. Um `SKILL.md` aninhado só aparece com `--full-depth` | Idem; teste da seção 4.5 |
| Busca completa | Só quando nada foi achado, ou com `--full-depth`: recursiva até 5 níveis, pulando `node_modules`, `.git`, `__pycache__`, `dist`, `build` | Idem |
| Nomes repetidos | Fica a primeira skill com aquele `name` | Idem |
| Skills internas | `metadata.internal: true` some da lista, a não ser com `INSTALL_INTERNAL_SKILLS=1` | Idem |

### 4.4 Onde instala e como cria links

| Situação | O que acontece | Fonte (conferida em) |
|---|---|---|
| Global (`-g`) | Copia cada skill para `~/.agents/skills/<nome>/`. Agentes que leem essa pasta não ganham mais nada. Para o Claude Code cria um link em `~/.claude/skills/<nome>` apontando para a cópia | Código `installer.mjs` do `skills` 1.12.1, 21/12/2026 |
| Projeto (sem `-g`) | Copia para `./.agents/skills/<nome>/` e cria link em `./.claude/skills/<nome>` para o Claude Code | Idem |
| Tipo de link | Link simbólico relativo. No Windows usa junction. Se o link falhar, copia | Idem |
| `--copy` | Cópias reais em cada pasta de agente | Idem |
| Registro | `skills-lock.json` no projeto; `~/.agents/.skill-lock.json` no global | Código `discovery.mjs` e `global.mjs`; observado `ls ~/.agents/.skill-lock.json`, 21/12/2026 |
| Dentro do Orca | Como `CLAUDE_CONFIG_DIR` aponta para o perfil do Orca, o link global do Claude Code vai para `$CLAUDE_CONFIG_DIR/skills`. No perfil observado essa pasta é um link para `~/.claude/skills`, então o resultado é o mesmo. Se o seu perfil não tiver esse link, rode com `env -u CLAUDE_CONFIG_DIR npx skills add ...` | Dedução do código (`envHome("CLAUDE_CONFIG_DIR")`) mais `ls -la "$CLAUDE_CONFIG_DIR"` no Orca 1.4.316, 21/12/2026 |

### 4.5 Teste prático sem instalar nada

Comando pedido: `npx -y skills add <pasta-do-kit> --list`. Rodei duas vezes, porque outros agentes estavam editando as skills ao mesmo tempo.

Primeira rodada (00h58, `skills` em cache, depois repetida com 1.12.1, mesmo resultado). Naquele momento havia 11 arquivos `SKILL.md`, um deles aninhado em `skills/security-audit/cloudflare/SKILL.md`.

```text
●   claude-code_2-1-280_agent  Agent detected: installing non-interactively
◇  Source: <pasta-do-kit>
◇  Local path validated
◇  Found 10 skills
│    code-review
│    domain-modeling
│    grill-with-docs
│    grilling
│    implement
│    security-review
│    to-prototype
│    to-spec
│    to-tickets
│    to-tickets-using-prototype
└  Use --skill <name> to install specific skills
```

(O CLI imprime um travessão entre "Agent detected" e "installing"; troquei por dois-pontos por causa da regra de estilo do kit. As descrições foram omitidas.)

Resultado da primeira rodada: achou 10 skills e **não** pegou o `SKILL.md` aninhado (`cloudflare/SKILL.md`, de nome `security-audit`). Com `--full-depth` ele achou 11 e listou o aninhado como skill solta `security-audit`. Também apareceu `security-review`, porque o `SKILL.md` da pasta `security-audit` tinha `name: security-review`. Isso fere a regra do padrão (nome igual ao da pasta).

Segunda rodada (01h11, `skills` 1.12.1, com e sem `--full-depth`): o aninhado já tinha sido renomeado e as pastas `setup-dascia-kit` e `tdd` já existiam. Resultado: `Found 12 skills` nos dois modos, com os nomes `code-review`, `domain-modeling`, `grill-with-docs`, `grilling`, `implement`, `security-audit`, `setup-dascia-kit`, `tdd`, `to-prototype`, `to-spec`, `to-tickets`, `to-tickets-using-prototype`. Nada foi instalado (saída de `--list`).

Por que o aninhado ainda importa: Pi e Amp procuram `SKILL.md` de forma recursiva dentro das pastas de skills, e o `--full-depth` do CLI também. Um `SKILL.md` dentro de outra skill pode virar uma skill solta nesses agentes. A regra 3 das convenções do kit está certa.

---

## 5. Plugins e extensões para distribuir o kit

### 5.1 O que os repositórios de referência fazem

| Repositório | Arquivos de distribuição na raiz | Fonte (conferida em) |
|---|---|---|
| obra/superpowers v7.1.0 | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (`"source": "./"`), `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json` + `GEMINI.md`, `package.json` com chave `pi` e `main` para o OpenCode, `.opencode/plugins/superpowers.js`, `.pi/extensions/`, mais pastas para Antigravity, Devin, Hermes, Kimi e Muse | [obra/superpowers](https://github.com/obra/superpowers), commit `522986d`, 21/12/2026 |
| mattpocock/skills v1.3.2 | Só `.claude-plugin/plugin.json` (com a lista `skills` de caminhos `./skills/...`) e `.claude-plugin/marketplace.json` (`"source": "./"`). Esse par já serve para Claude Code, Codex e Copilot. Gemini usa `gemini skills install`; o resto usa `npx skills` | [mattpocock/skills](https://github.com/mattpocock/skills), commit `6634aff`, 21/12/2026 |

### 5.2 Formato e comandos por agente

| Agente | Formato que lê | Comando de instalação | Fonte (conferida em) |
|---|---|---|---|
| Claude Code | `.claude-plugin/plugin.json` (opcional; só `name` é obrigatório) e `.claude-plugin/marketplace.json` (`name`, `owner`, `plugins` com `name` e `source`). `skills/` na raiz do plugin é lida sozinha | Na interface: `/plugin marketplace add anwarhermuche/dascia-kit` e depois `/plugin install dascia-kit@dascia-kit`. No terminal: `claude plugin marketplace add anwarhermuche/dascia-kit` e `claude plugin install dascia-kit@dascia-kit` (padrão `--scope user`; também `project` e `local`). Em um passo: `claude plugin install dascia-kit --marketplace anwarhermuche/dascia-kit` (v2.1.292 ou mais novo). Validar: `claude plugin validate .` | [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces), [Install plugins](https://code.claude.com/docs/en/plugins/install), [Manifest reference](https://code.claude.com/docs/en/plugins-reference), 21/12/2026 |
| Codex | Novo: `plugin.json` na raiz (Agent Plugins). Também aceita `.codex-plugin/plugin.json` e manifestos do Claude. Marketplace em `.agents/plugins/marketplace.json` ou, por compatibilidade, `.claude-plugin/marketplace.json` | `codex plugin marketplace add anwarhermuche/dascia-kit` e `codex plugin add dascia-kit@dascia-kit`. No app: Plugins na barra lateral. Instala em `~/.codex/plugins/cache/<marketplace>/<plugin>/<versão>/` | [Package your plugin](https://developers.openai.com/plugins/build/plugins), 21/12/2026; `codex plugin add --help` (codex-cli 0.174.0), observado em 21/12/2026; README do mattpocock/skills |
| Cursor desktop (Grok Build Agents Window) | Agent Plugins (`plugin.json` na raiz com `$schema`) ou formato próprio `.cursor-plugin/plugin.json`; vários plugins com `.cursor-plugin/marketplace.json` | Pela loja oficial (revisão manual) em Customize, por marketplace de time (Dashboard, Plugins & MCPs, importar repositório) ou copiando para `~/.cursor/plugins/local/<nome>`. Na conversa: `/add-plugin <nome>` (vale para plugins da loja) | [Plugins (Agents Window)](https://docs.grok.com/build/agents-window/plugins), 21/12/2026; README do superpowers |
| Grok Build TUI (`grok`) | `.grok-plugin/marketplace.json` e `.grok-plugin/plugin.json`, e aceita os equivalentes `.claude-plugin/` | `grok plugin install anwarhermuche/dascia-kit --trust` (direto do repositório), ou `grok plugin marketplace add anwarhermuche/dascia-kit` e depois `grok plugin install dascia-kit --trust` | [09-plugins.md](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/09-plugins.md), 21/12/2026 |
| Gemini CLI | `gemini-extension.json` na raiz (`name`, `version`, `description` obrigatórios). Skills vêm da pasta `skills/` da extensão | `gemini extensions install https://github.com/anwarhermuche/dascia-kit` (instala em `~/.gemini/extensions/`), `gemini extensions update dascia-kit`. Sem extensão: `gemini skills install https://github.com/anwarhermuche/dascia-kit.git --path skills` | [Extension reference](https://geminicli.com/docs/extensions/reference/), [Agent Skills](https://geminicli.com/docs/cli/skills/), 21/12/2026; README do mattpocock/skills |
| OpenCode | Não há manifesto declarativo de skills. Plugin é módulo JS ou TS (`"plugins"` no `opencode.json` na versão 2, `"plugin"` na versão 1). O `opencode.json` aceita `"skills": [pastas ou URLs]` | Para o kit: `npx skills add anwarhermuche/dascia-kit --skill '*' -g -a opencode -y`. Plugin JS só vale a pena para injetar contexto, como o superpowers faz | [Plugins](https://opencode.ai/docs/plugins/), [Config](https://opencode.ai/docs/config/), 21/12/2026; `.opencode/INSTALL.md` do superpowers |
| GitHub Copilot CLI | Procura `plugin.json` na raiz (Agent Plugins tem prioridade), `.plugin/`, `.github/plugin/` e `.claude-plugin/`. Marketplace em `marketplace.json` na raiz, `.plugin/`, `.github/plugin/` ou `.claude-plugin/` | `copilot plugin marketplace add anwarhermuche/dascia-kit` e `copilot plugin install dascia-kit@dascia-kit`, ou direto `copilot plugin install anwarhermuche/dascia-kit`. No VS Code: comando "Chat: Install Plugin From Source" com a URL do repositório | [CLI plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference), 21/12/2026; README do mattpocock/skills |
| Amp | Plugins do Amp são módulos TS ou JS (ferramentas e comandos), não pacotes de skills. O Amp lê `~/.claude/plugins/cache/`, então um plugin instalado no Claude Code aparece no Amp | `amp skill add <fonte>` (repositório GitHub, URL git ou pasta), com `--global` para `~/.config/agents/skills/`. Se ele instala todas as skills de um repositório de uma vez: não confirmado | [Skills](https://ampcode.com/docs/customize/skills), [Plugins](https://ampcode.com/docs/customize/plugins), 21/12/2026 |
| Pi | Pacote: pasta ou pacote npm com `skills/`, ou `package.json` com `"pi": {"skills": ["./skills"]}` e a palavra-chave `pi-package` | `pi install git:github.com/anwarhermuche/dascia-kit` (pessoal, em `~/.pi/agent/settings.json`; `-l` para o projeto) | [Pi Packages](https://docs.pi.dev/latest/packages), 21/12/2026 |
| Factory Droid | `.factory-plugin/plugin.json`, e aceita o layout `.claude-plugin/` (renomeia ao copiar) | `droid plugin marketplace add anwarhermuche/dascia-kit` e `droid plugin install dascia-kit@dascia-kit --scope user` | [Plugins do Droid](https://docs.factory.com/harness/plugins), 21/12/2026 |
| Kiro | "Powers" seguem Agent Plugins (`plugin.json` com `$schema`, `keywords` obrigatório) | Pela interface de Powers. Comando de terminal: não confirmado | [Create powers](https://kiro.dev/docs/powers/create/), 21/12/2026 |
| Windsurf | Não achei formato de plugin para skills | Use `npx skills ... -a windsurf` | Não confirmado |

O padrão aberto **Agent Plugins** (agent-plugins.org, versão 1.1.0) tem comitê com Amazon, Cursor, Microsoft, OpenAI e Vercel. O mínimo é um `plugin.json` na raiz com `$schema` e `name`, e uma pasta `skills/`. Fontes: [agent-plugins.org](https://agent-plugins.org) e [agent-plugins-spec](https://github.com/agentplugins/agent-plugins-spec), 21/12/2026.

### 5.3 Manifestos mínimos para o kit (skills em `skills/<nome>/SKILL.md`)

Use o mesmo nome `dascia-kit` no repositório, no marketplace e no plugin. Assim o id de instalação fica `dascia-kit@dascia-kit` no Claude Code, no Codex, no Copilot e no Droid (o Droid tira o nome do marketplace do nome do repositório).

`.claude-plugin/plugin.json` (Claude Code; também lido por Codex, Copilot, Grok TUI e Droid):

```json
{
  "name": "dascia-kit",
  "description": "Skills do curso Do zero à produção com Claude Code, da DascIA.",
  "author": { "name": "Anwar Hermuche", "url": "https://dascia.com.br" },
  "homepage": "https://dascia.com.br",
  "repository": "https://github.com/anwarhermuche/dascia-kit",
  "license": "MIT"
}
```

Sem `version`, o Claude Code segue cada commit. Com `version`, a pessoa fica presa naquela versão até você mudar o número. Fonte: [Manifest reference](https://code.claude.com/docs/en/plugins-reference), 21/12/2026. O nome não pode começar com `claude-` nem `anthropic-`.

`.claude-plugin/marketplace.json`:

```json
{
  "name": "dascia-kit",
  "owner": { "name": "Anwar Hermuche", "url": "https://dascia.com.br" },
  "description": "Marketplace do DascIA Kit.",
  "plugins": [
    {
      "name": "dascia-kit",
      "source": "./",
      "description": "Skills do curso Do zero à produção com Claude Code, da DascIA."
    }
  ]
}
```

`gemini-extension.json` (raiz):

```json
{
  "name": "dascia-kit",
  "version": "1.0.0",
  "description": "Skills do curso Do zero à produção com Claude Code, da DascIA."
}
```

O campo `contextFileName` tem padrão `GEMINI.md`. Se um dia o kit tiver um `GEMINI.md` na raiz, ele entra no contexto de quem instalar a extensão. Fonte: [Extension reference](https://geminicli.com/docs/extensions/reference/), 21/12/2026.

`plugin.json` na raiz (opcional, Agent Plugins; Codex, Grok Build, Copilot e Kiro):

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "dascia-kit",
  "version": "1.0.0",
  "description": "Skills do curso Do zero à produção com Claude Code, da DascIA.",
  "author": { "name": "Anwar Hermuche" },
  "license": "MIT"
}
```

Usei o schema 1.0.0 porque é o que aparece nas docs do Codex, do Grok Build e do Kiro. O Copilot aceita 1.0.0 e 1.1.0. Atenção: o Copilot prefere esse arquivo ao `.claude-plugin/plugin.json`, e no formato Agent Plugins só lê `skills/`.

`.agents/plugins/marketplace.json` (opcional, formato novo do Codex):

```json
{
  "name": "dascia-kit",
  "interface": { "displayName": "DascIA Kit" },
  "plugins": [
    {
      "name": "dascia-kit",
      "source": { "source": "local", "path": "./" },
      "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
      "category": "Developer Tools"
    }
  ]
}
```

`package.json` (opcional, para `pi install`):

```json
{
  "name": "dascia-kit",
  "private": true,
  "keywords": ["pi-package"],
  "pi": { "skills": ["./skills"] }
}
```

`.cursor-plugin/plugin.json` só faz sentido se o kit for enviado para a loja do Grok Build. O superpowers usa `"skills": "./skills/"` nesse arquivo.

---

## 6. RTK (Rust Token Killer, rtk-ai/rtk)

### 6.1 Versão

| Item | Valor | Fonte (conferida em) |
|---|---|---|
| Versão estável mais nova | v1.4.0, de 16/12/2026 (há candidatas `dev-1.4.1-rc.*` depois dela) | [Release v1.4.0](https://github.com/rtk-ai/rtk/releases/tag/v1.4.0), 21/12/2026 |
| Versão na máquina de teste | rtk 0.29.0 em `/opt/homebrew/bin/rtk` (antiga) | Observado: `rtk --version`, 21/12/2026 |
| Mudança importante | Desde a v0.37.2 os ganchos de Claude Code, Cursor, Copilot, Codex, Trae, Droid e Mistral Vibe são comandos nativos (`rtk hook <agente>`). Instalações antigas devem rodar `rtk init -g` de novo para migrar | [Supported Agents](https://github.com/rtk-ai/rtk/blob/master/docs/guide/getting-started/supported-agents.md), 21/12/2026 |

### 6.2 Instalação por sistema

| Sistema | Comando | Fonte (conferida em) |
|---|---|---|
| macOS (e Linux com Homebrew) | `brew install rtk` | [README](https://github.com/rtk-ai/rtk/blob/master/README.md), 21/12/2026 |
| Linux, macOS, WSL ou Git Bash | `curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/refs/heads/master/install.sh \| sh` | [README](https://github.com/rtk-ai/rtk/blob/master/README.md), 21/12/2026 |
| Windows | `winget install rtk-ai.rtk` | [README](https://github.com/rtk-ai/rtk/blob/master/README.md), [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| Qualquer um, pelo código | `cargo install --git https://github.com/rtk-ai/rtk rtk` (nunca `cargo install rtk`, que pode trazer o pacote errado) | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| Edição só Apache 2.0 | `brew install rtk-ai/tap/rtk-oss` ou o script com `RTK_EDITION=oss` | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| Atualizar no macOS | `brew upgrade rtk` (comando padrão do Homebrew; a doc do RTK não cita) | Não confirmado na doc do RTK |

### 6.3 Como verificar

| Passo | Comando | O que esperar | Fonte (conferida em) |
|---|---|---|---|
| 1 | `rtk --version` | Mostra `rtk X.Y.Z` | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| 2 | `rtk gain` | Mostra o painel de economia. Se der "command not found" mas o `--version` funcionar, é o outro pacote | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| 3 | `which rtk` | Mostra o caminho do binário | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| 4 | `rtk init --show` | Mostra se o gancho está registrado | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |
| Colisão de nome | Existe o **Rust Type Kit** (`reachingforthejack/rtk`), outro projeto. Se ele estiver instalado: `cargo uninstall rtk` e instale o certo | | [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), 21/12/2026 |

### 6.4 `rtk init` por agente (docs do branch master, versão 1.4.0)

`rtk init -g` sem agente abre um menu com os agentes achados na máquina. Sem terminal (CI, pipe, `--auto-patch`, `--no-patch`, `--dry-run`) ele configura só o Claude Code. Flags úteis: `--auto-patch`, `--no-patch`, `--hook-only`, `--uninstall`, `--dry-run`, `--pipeline <nome>`. Fonte das linhas abaixo: [Supported Agents](https://github.com/rtk-ai/rtk/blob/master/docs/guide/getting-started/supported-agents.md) e [INSTALL.md](https://github.com/rtk-ai/rtk/blob/master/INSTALL.md), conferidas em 21/12/2026.

| Agente | Global | Projeto | Como funciona | Fonte (conferida em) |
|---|---|---|---|---|
| Claude Code | `rtk init -g --agent claude` (cria `~/.claude/RTK.md`, põe `@RTK.md` no `~/.claude/CLAUDE.md` e registra o gancho no `settings.json`) | `rtk init` | Gancho `PreToolUse` | Supported Agents, 21/12/2026 |
| Codex CLI | `rtk init --global --codex` (em `$CODEX_HOME` ou `~/.codex/`) | `rtk init --codex` (`.codex/hooks.json` e `AGENTS.md`) | Gancho `PreToolUse` | Supported Agents, 21/12/2026 |
| Gemini CLI | `rtk init --global --gemini` | Não confirmado | Gancho `BeforeTool` | Supported Agents, 21/12/2026 |
| Cursor | `rtk init --global --agent cursor` | Não confirmado | Gancho `preToolUse` | Supported Agents, 21/12/2026 |
| GitHub Copilot (VS Code e CLI) | `rtk init --global --copilot` (em `~/.copilot/hooks/`, respeita `$COPILOT_HOME`) | `rtk init --copilot` (`.github/hooks/`) | Gancho `PreToolUse` | Supported Agents, 21/12/2026 |
| OpenCode | `rtk init --global --opencode` (cria `~/.config/opencode/plugins/rtk.ts` e também o setup do Claude Code) | Não confirmado | Plugin TS | Supported Agents, 21/12/2026 |
| Pi | `rtk init --agent pi --global` | `rtk init --agent pi` | Extensão TS | Supported Agents, 21/12/2026 |
| oh-my-pi | `rtk init --agent omp --global` | `rtk init --agent omp` | Extensão TS | Supported Agents, 21/12/2026 |
| Factory Droid | `rtk init -g --agent droid` (`~/.factory/hooks.json`) | `rtk init --agent droid` (`.factory/hooks.json`) | Gancho `PreToolUse` | Supported Agents, 21/12/2026 |
| Windsurf | `rtk init --global --agent windsurf` (a doc diz que cria `.windsurfrules` na pasta atual) | Igual | Arquivo de regras (o agente precisa pôr `rtk` na frente sozinho) | Supported Agents, 21/12/2026 |
| Cline | Não há global | `rtk init --agent cline` (`.clinerules`) | Arquivo de regras | Supported Agents, 21/12/2026 |
| Kilo Code | Não há global | `rtk init --agent kilocode` | Arquivo de regras | Supported Agents, 21/12/2026 |
| Google Antigravity | `rtk init -g --agent antigravity` | `rtk init --agent antigravity` | Plugin `PreToolUse` | Supported Agents, 21/12/2026 |
| Mistral Vibe | `rtk init -g --agent vibe` | Não confirmado | Gancho `pre_tool` | Supported Agents, 21/12/2026 |
| Trae | `rtk init --global --agent trae` | `rtk init --agent trae` | Gancho `PreToolUse` | Supported Agents, 21/12/2026 |
| Hermes | Não confirmado | `rtk init --agent hermes` | Plugin Python | Supported Agents, 21/12/2026 |
| Amp, Kiro, Grok Build | Não aparecem na lista de agentes suportados, então o suporte não está confirmado | | | Supported Agents (ausentes da lista), 21/12/2026 |

---

## 7. Superpowers (obra/superpowers)

Versão mais nova: v7.1.0, de 12/12/2026. Fonte: [releases do superpowers](https://github.com/obra/superpowers/releases/tag/v7.1.0), conferida em 21/12/2026. O README avisa: quem usa vários agentes instala uma vez em cada um.

| Agente | Como instalar | Como detectar pelo terminal | Fonte (conferida em) |
|---|---|---|---|
| Claude Code (marketplace oficial) | Na sessão: `/plugin install superpowers@claude-plugins-official`. No terminal: `claude plugin install superpowers@claude-plugins-official` (numa máquina nova, antes: `claude plugin marketplace add anthropics/claude-plugins-official`) | `claude plugin list --json` mostra `superpowers@...`; ou a chave `superpowers@...` em `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/installed_plugins.json`; ou a pasta `~/.claude/plugins/cache/<marketplace>/superpowers/<versão>/`. Na máquina de teste: `superpowers@claude-plugins-official` 5.0.2, escopo `user` | [README do superpowers](https://github.com/obra/superpowers), [Plugin loading](https://code.claude.com/docs/en/plugins/loading), 21/12/2026; observado em `installed_plugins.json` |
| Claude Code (marketplace próprio) | `/plugin marketplace add obra/superpowers-marketplace` e `/plugin install superpowers@superpowers-marketplace` | Igual ao de cima, com `@superpowers-marketplace` | [README do superpowers](https://github.com/obra/superpowers), 21/12/2026 |
| Codex | App: Plugins, seção Coding, botão `+`. CLI: `/plugins`, buscar "superpowers", Install Plugin. No terminal: `codex plugin add superpowers@openai-curated-remote` (nome do marketplace visto no `codex plugin list`) | `codex plugin list` mostra `superpowers@<marketplace>  installed, enabled`; ou `[plugins."superpowers@<marketplace>"]` com `enabled = true` em `~/.codex/config.toml`; ou `~/.codex/plugins/cache/<marketplace>/superpowers/<versão>/`. Na máquina de teste: `superpowers@claude-plugins-official` 7.0.2 (o Codex também usa o marketplace do Claude) | [README do superpowers](https://github.com/obra/superpowers), [Package your plugin](https://developers.openai.com/plugins/build/plugins), 21/12/2026; observado com `codex plugin list` (codex-cli 0.174.0) |
| OpenCode | Pedir ao OpenCode: "Fetch and follow instructions from https://raw.githubusercontent.com/obra/superpowers/refs/heads/main/.opencode/INSTALL.md". Na versão 1: `"plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]`. Na versão 2 (2.0.4 ou mais nova): `"plugins": [...]` com o mesmo texto | `superpowers@git+` aparece em `~/.config/opencode/opencode.json` ou `opencode.jsonc` (ou no `opencode.json` do projeto) | [.opencode/INSTALL.md](https://github.com/obra/superpowers/blob/main/.opencode/INSTALL.md), 21/12/2026 |
| Cursor (Grok Build) | No chat do agente: `/add-plugin superpowers`, ou buscar "superpowers" na loja | Não confirmado (a doc não diz onde a loja guarda o plugin; a interface mostra em Customize, Plugins) | [README do superpowers](https://github.com/obra/superpowers), 21/12/2026 |
| Gemini CLI | `gemini extensions install https://github.com/obra/superpowers`; atualizar com `gemini extensions update superpowers` | Pasta `~/.gemini/extensions/superpowers/` com `gemini-extension.json` (ou dentro de `$GEMINI_CLI_HOME/.gemini`). Na sessão: `/extensions list` | [README do superpowers](https://github.com/obra/superpowers), [Extension reference](https://geminicli.com/docs/extensions/reference/), 21/12/2026 |
| GitHub Copilot CLI | `copilot plugin marketplace add obra/superpowers-marketplace` e `copilot plugin install superpowers@superpowers-marketplace` | `copilot plugin list`; ou a pasta `${COPILOT_HOME:-$HOME/.copilot}/installed-plugins/superpowers-marketplace/superpowers/` | [README do superpowers](https://github.com/obra/superpowers), [Config dir reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference), 21/12/2026 |
| Pi | `pi install git:github.com/obra/superpowers` | `pi list`; o pacote aparece em `~/.pi/agent/settings.json` e o clone fica em `~/.pi/agent/git/` | [README do superpowers](https://github.com/obra/superpowers), [README do Pi](https://github.com/badlogic/pi-mono/blob/5133697b/packages/coding-agent/README.md), 21/12/2026 |
| Factory Droid | `droid plugin marketplace add https://github.com/obra/superpowers` e `droid plugin install superpowers@superpowers` | `droid plugin list --scope user` | [README do superpowers](https://github.com/obra/superpowers), [Plugins do Droid](https://docs.factory.com/harness/plugins), 21/12/2026 |
| Grok Build TUI | `grok plugin install superpowers@xai-official --trust` (ou `/marketplace` na TUI) | `grok plugin list --json` | [README do superpowers](https://github.com/obra/superpowers), [09-plugins.md](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/09-plugins.md), 21/12/2026 |
| Amp | O README não cita o Amp. Mas o Amp lê `~/.claude/plugins/cache/`, então um superpowers instalado no Claude Code aparece no Amp | Mesma checagem do Claude Code | [Skills do Amp](https://ampcode.com/docs/customize/skills), 21/12/2026. Comportamento no Amp: não confirmado |
| oh-my-pi, Windsurf, Kiro | O README não cita | Não confirmado | [README do superpowers](https://github.com/obra/superpowers), 21/12/2026 |

O README também traz Antigravity (`agy plugin install https://github.com/obra/superpowers`), Devin (`devin plugins install obra/superpowers`), Kimi Code, Qwen Code (`qwen extensions install obra/superpowers`), Hermes e Muse.

---

## 8. Orca

| Item | Valor | Fonte (conferida em) |
|---|---|---|
| Site | [orca.dev](https://orca.dev), da Stably AI (Lovecast Inc.) | [orca.dev](https://orca.dev/), 21/12/2026 |
| Repositório | [github.com/stablyai/orca](https://github.com/stablyai/orca), licença MIT | [stablyai/orca](https://github.com/stablyai/orca/), 21/12/2026 |
| Instalar no macOS | Baixar em orca.dev, ou `brew install --cask stablyai/orca/orca` (sempre o nome completo: o cask `orca` puro é de outro app, da Plotly). Pede macOS 13.4 ou mais novo | [Install](https://orca.dev/docs/install), 21/12/2026 |
| Instalar no Windows | Instalador x64 ou ARM64 em orca.dev | [Install](https://orca.dev/docs/install), 21/12/2026 |
| Instalar no Linux | AppImage, `.deb` ou `.rpm`; no Arch, `yay -S stably-orca-bin`. No Linux o comando é `orca-ide` (o `orca` é o leitor de tela do GNOME) | [Install](https://orca.dev/docs/install), [README](https://github.com/stablyai/orca/), 21/12/2026 |
| Agentes suportados | "Qualquer agente de terminal". Com integração pronta: Claude Code, Codex, Grok, Cursor CLI, GitHub Copilot CLI, OpenCode, Pi, OMP (oh-my-pi), Gemini, Antigravity, Amp, Kiro, Droid, Goose, Cline, Kilocode, Qwen Code, Mistral Vibe, Hermes, Devin, entre outros | [supported.mdx](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/agents/supported.mdx), 21/12/2026 |
| Skills públicas do Orca | `npx skills add https://github.com/stablyai/orca --skill orca-cli --global` (o mesmo para `orchestration`, `orca-computer-use` e outras) | [Skills registry & MCP](https://orca.dev/docs/cli/skills), 21/12/2026 |
| `orca skills install` | Instala as skills que vêm com o app: grava em `.agents/skills` e cria link na pasta de cada agente detectado. Flags: `--skill`, `--all`, `--agent <nomes>` (aceita os ids do CLI de skills, como `claude-code`, ou `universal`), `--local`, `--force`, `--dry-run`, `--json`. A ajuda geral diz "via the community skills CLI", mas a ajuda do subcomando diz que "não precisa de rede, Node, Git nem npx": ele segue o mesmo layout do CLI de skills sem chamar o `npx` | [Skills registry & MCP](https://orca.dev/docs/cli/skills), 21/12/2026; observado: `orca --help` e `orca skills install --help`, Orca 1.4.316 |
| Skills que vêm no Orca 1.4.316 | `jira-tickets`, `linear-tickets`, `orca-cli`, `orca-computer-use`, `orca-emulator`, `orca-emulator-android`, `orca-jira`, `orca-linear`, `orca-per-workspace-env`, `orca-plugin-authoring`, `orchestration` | Observado: `orca skills install --dry-run --json`, 21/12/2026 |

### 8.1 Como detectar que a pessoa usa o Orca

| Sinal | Como checar | Onde vale | Fonte (conferida em) |
|---|---|---|---|
| Variáveis do Orca | `ORCA_CLI_COMMAND`, `ORCA_CLI_BIN_DIR`, `ORCA_APP_VERSION`, `ORCA_TERMINAL_HANDLE`, `ORCA_AGENT_SESSION_ID`, `ORCA_USER_DATA_PATH` existem | Só dentro de terminais do Orca | Observado: `env`, Orca 1.4.316, 21/12/2026. `ORCA_CLI_COMMAND` é citada em [Skills registry & MCP](https://orca.dev/docs/cli/skills) |
| App do macOS | `__CFBundleIdentifier=com.stablyai.orca` | Terminais do Orca no macOS | Observado: `env`, 21/12/2026 |
| Claude Code aberto pelo Orca | `CLAUDE_CODE_ENTRYPOINT=orca` e `CLAUDE_CONFIG_DIR` dentro de `.../orca/claude-profiles/` | Chats do Claude Code no Orca | Observado: `env`, 21/12/2026 |
| Comando no PATH | `command -v orca` (macOS e Windows) ou `command -v orca-ide` (Linux). No GNOME não use `command -v orca` | Qualquer terminal (o CLI precisa estar registrado em Settings, General, Orca CLI) | [Install](https://orca.dev/docs/install), [CLI overview](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/cli/overview.mdx), 21/12/2026 |
| App instalado | `test -d /Applications/Orca.app` (o CLI fica em `/Applications/Orca.app/Contents/Resources/bin/orca`) | macOS | Observado: `ls -d /Applications/Orca.app`, 21/12/2026 |
| App rodando | `orca status --json` com `result.app.running` igual a `true` | Onde o CLI existe | Observado, Orca 1.4.316, 21/12/2026 |

---

## 9. Variáveis que dizem em qual agente o comando roda

Existe uma convenção comum, **`AI_AGENT`**, puxada pela Vercel: nome em minúsculas com hífen e versão opcional depois de `@` (por exemplo `claude-code` ou `devin@1`). Fonte: [@vercel/detect-agent](https://github.com/vercel/vercel/tree/main/packages/detect-agent), 21/12/2026. Ordem sugerida para o setup: olhar `AI_AGENT` primeiro e depois as variáveis próprias.

| Agente | Variável e valor | Fonte (conferida em) |
|---|---|---|
| Claude Code | `CLAUDECODE=1` em Bash, PowerShell, tmux, ganchos, status line e servidores MCP stdio | [Env vars](https://code.claude.com/docs/en/env-vars), 21/12/2026 |
| Claude Code | `AI_AGENT=claude-code_2-1-280_agent` (formato não documentado pela Anthropic) | Observado: `env`, Claude Code 2.1.280, 21/12/2026 |
| Claude Code | `CLAUDE_CODE` (aceito pelo detect-agent); `CLAUDE_CODE_IS_COWORK` indica Cowork | Código do detect-agent no `skills` 1.12.1, 21/12/2026 |
| Codex | `CODEX_THREAD_ID` (sempre que há thread); `CODEX_SANDBOX=seatbelt` no macOS com sandbox; `CODEX_SANDBOX_NETWORK_DISABLED=1` sem rede | [shell_environment.rs](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/shell_environment.rs), [spawn.rs](https://github.com/openai/codex/blob/main/codex-rs/core/src/spawn.rs), 21/12/2026 |
| Codex | `CODEX_CI` (aceito pelo detect-agent) | Código do detect-agent no `skills` 1.12.1, 21/12/2026 |
| Gemini CLI | `GEMINI_CLI=1` nos comandos que ele roda | [Shell tool](https://geminicli.com/docs/tools/shell/), 21/12/2026 |
| OpenCode | `OPENCODE=1`, `AGENT=1`, `AI_AGENT=opencode` (quando ninguém definiu antes), `OPENCODE_SESSION_ID`; o detect-agent também aceita `OPENCODE_CLIENT` | [shell.ts v2.5.1](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts), [issue 34065](https://github.com/anomalyco/opencode/issues/34065), 21/12/2026 |
| Cursor e Grok Build | `CURSOR_AGENT` ou `CURSOR_EXTENSION_HOST_ROLE=agent-exec` (agente); `CURSOR_TRACE_ID` (editor) | Código do detect-agent no `skills` 1.12.1, 21/12/2026. Doc oficial: não confirmado |
| GitHub Copilot | `AI_AGENT=github-copilot` ou `github-copilot-cli`, `COPILOT_CLI`, `COPILOT_AGENT_SESSION_ID` | [@vercel/detect-agent](https://github.com/vercel/vercel/tree/main/packages/detect-agent), 21/12/2026. Doc da GitHub: não confirmado |
| GitHub Copilot | `COPILOT_MODEL`, `COPILOT_ALLOW_ALL`, `COPILOT_GITHUB_TOKEN` (sinal fraco: a pessoa pode ter definido) | Código do detect-agent no `skills` 1.12.1, 21/12/2026 |
| Antigravity | `ANTIGRAVITY_AGENT` | Código do detect-agent no `skills` 1.12.1, 21/12/2026 |
| Augment | `AUGMENT_AGENT` | Idem |
| Replit | `REPL_ID` | Idem |
| Devin | Existe a pasta `/opt/.devin` | Idem |
| Orca (não é agente, mas o terminal é dele) | `ORCA_*` (seção 8.1) | Observado, 21/12/2026 |
| Amp, Pi, oh-my-pi, Windsurf, Kiro, Factory Droid, Grok Build TUI | Não confirmado. `GROK_AGENT` existe, mas escolhe o perfil de agente; não serve para detectar | [Settings reference do Grok](https://docs.grok.com/build/settings/reference), 21/12/2026 |

Variáveis que mudam a pasta de configuração (úteis para achar os arquivos globais): `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `GEMINI_CLI_HOME`, `COPILOT_HOME`, `GROK_HOME`, `PI_CODING_AGENT_DIR`, `XDG_CONFIG_HOME` (o Amp respeita para plugins e o CLI de skills usa para achar `~/.config`). Fontes nas seções 2 e 3.
