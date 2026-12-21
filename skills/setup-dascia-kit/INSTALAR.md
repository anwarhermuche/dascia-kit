# Comandos de instalação por agente e por sistema

Conferidos em 21/12/2026. As fontes de cada linha estão em `docs/compatibilidade.md`, no repositório do kit (github.com/anwarhermuche/dascia-kit). Se um comando falhar, confira a documentação oficial do agente: elas mudam rápido.

Ids de agente usados aqui são os mesmos do script `dascia.mjs` e do `npx skills`: `claude-code`, `codex`, `gemini-cli`, `opencode`, `github-copilot`, `grok`, `cursor`, `amp`, `pi`, `droid`, `kiro-cli`, `windsurf`.

## Pegadinha do RTK com o npx

Com o RTK ligado, o agente pode reescrever `npx skills ...` e o comando quebra com "Unknown command: skills". Rode pela forma crua: `rtk proxy npx skills ...`.

## Node

O script do setup e o `npx skills` pedem o Node 18 ou mais novo.

| Sistema | Comando |
| --- | --- |
| macOS | `brew install node` |
| Windows | `winget install OpenJS.NodeJS.LTS` |
| Linux | o gerenciador de pacotes da distribuição, ou o instalador de nodejs.org |

## RTK (Rust Token Killer)

Versão estável mais nova em 21/12/2026: 1.4.0. Antes da 0.37.2 os ganchos funcionavam de outro jeito: quem tem versão antiga atualiza e roda o `rtk init` de novo.

### Instalar ou atualizar

| Sistema | Instalar | Atualizar |
| --- | --- | --- |
| macOS (ou Linux com Homebrew) | `brew install rtk` | `brew upgrade rtk` |
| Linux, macOS, WSL ou Git Bash | `curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/refs/heads/master/install.sh \| sh` | o mesmo comando |
| Windows | `winget install rtk-ai.rtk` | `winget upgrade rtk-ai.rtk` |
| Pelo código | `cargo install --git https://github.com/rtk-ai/rtk rtk` | o mesmo comando |

Nunca use `cargo install rtk` sem o `--git`: esse nome no crates.io é de outro projeto (o Rust Type Kit). Se ele estiver instalado (o `rtk --version` responde, mas o `rtk gain` não existe), rode `cargo uninstall rtk` e instale o certo.

### Ligar em cada agente

| Agente | Comando |
| --- | --- |
| Claude Code | `rtk init -g --agent claude` (cria `~/.claude/RTK.md`, põe `@RTK.md` no `CLAUDE.md` global e registra o gancho) |
| Codex | `rtk init --global --codex` |
| Gemini CLI | `rtk init --global --gemini` |
| Cursor | `rtk init --global --agent cursor` |
| GitHub Copilot (CLI e VS Code) | `rtk init --global --copilot` |
| OpenCode | `rtk init --global --opencode` |
| Pi | `rtk init --agent pi --global` |
| oh-my-pi | `rtk init --agent omp --global` |
| Factory Droid | `rtk init -g --agent droid` |
| Windsurf | `rtk init --global --agent windsurf` |
| Amp, Kiro, Grok Build | sem suporte confirmado: não ligue |

`rtk init -g` sem agente abre um menu com os agentes achados na máquina; num terminal sem interação ele liga só o Claude Code.

### Conferir

`rtk --version` mostra `rtk X.Y.Z`. `rtk gain` mostra o painel de economia. `rtk init --show` mostra se o gancho está registrado.

## Superpowers

Versão mais nova em 21/12/2026: 7.1.0. Quem usa vários agentes instala uma vez em cada um.

| Agente | Instalar | Conferir |
| --- | --- | --- |
| Claude Code | no terminal: `claude plugin install superpowers@claude-plugins-official` (numa máquina nova, antes: `claude plugin marketplace add anthropics/claude-plugins-official`); dentro da sessão: `/plugin install superpowers@claude-plugins-official` | `claude plugin list --json` |
| Codex | no terminal: `codex plugin add superpowers@openai-curated-remote` (o nome do marketplace aparece no `codex plugin list`); no app: Plugins, Coding, botão `+` | `codex plugin list` |
| Gemini CLI | `gemini extensions install https://github.com/obra/superpowers` | pasta `~/.gemini/extensions/superpowers/` |
| OpenCode | peça ao OpenCode: "Fetch and follow instructions from https://raw.githubusercontent.com/obra/superpowers/refs/heads/main/.opencode/INSTALL.md" | `superpowers@git+` no `opencode.json` |
| GitHub Copilot CLI | `copilot plugin marketplace add obra/superpowers-marketplace` e `copilot plugin install superpowers@superpowers-marketplace` | `copilot plugin list` |
| Cursor / Grok Build (app) | no chat do agente: `/add-plugin superpowers` | Customize, Plugins |
| Grok Build TUI | `grok plugin install superpowers@xai-official --trust` | `grok plugin list --json` |
| Pi | `pi install git:github.com/obra/superpowers` | `pi list` |
| Factory Droid | `droid plugin marketplace add https://github.com/obra/superpowers` e `droid plugin install superpowers@superpowers` | `droid plugin list --scope user` |
| Amp | lê os plugins do Claude Code: instale no Claude Code | igual ao Claude Code |

## O próprio kit

Escolha um caminho só por agente. Se instalar pelo `npx skills` e também pelo plugin no mesmo agente, cada skill aparece duas vezes.

| Jeito | Comando |
| --- | --- |
| Qualquer agente (recomendado) | `npx skills add anwarhermuche/dascia-kit --skill '*' -g -a <agentes> -y`, por exemplo `-a claude-code codex gemini-cli`. Copia para `~/.agents/skills` e cria link em `~/.claude/skills` para o Claude Code, o único que não lê a pasta compartilhada |
| Claude Code (plugin) | `claude plugin marketplace add anwarhermuche/dascia-kit` e `claude plugin install dascia-kit@dascia-kit` |
| Codex (plugin) | `codex plugin marketplace add anwarhermuche/dascia-kit` e `codex plugin add dascia-kit@dascia-kit` |
| GitHub Copilot CLI (plugin) | `copilot plugin install anwarhermuche/dascia-kit` |
| Gemini CLI (extensão) | `gemini extensions install https://github.com/anwarhermuche/dascia-kit` |
| Grok Build TUI (plugin) | `grok plugin install anwarhermuche/dascia-kit --trust` |
| Factory Droid (plugin) | `droid plugin marketplace add anwarhermuche/dascia-kit` e `droid plugin install dascia-kit@dascia-kit --scope user` |
| Pi (pacote) | `pi install git:github.com/anwarhermuche/dascia-kit` |

Rodando o `npx skills` de dentro de um agente, passe sempre o `-a` com todos os agentes que a pessoa usa: sem ele, só o agente atual recebe o link.

## Orca

O Orca (orca.dev, código em github.com/stablyai/orca) é opcional. Para quem quiser conhecer:

| Sistema | Instalar |
| --- | --- |
| macOS | baixar em orca.dev, ou `brew install --cask stablyai/orca/orca` (o cask `orca` puro é de outro app) |
| Windows | instalador em orca.dev |
| Linux | AppImage, `.deb` ou `.rpm` em orca.dev; no Linux o comando é `orca-ide` |

O CLI `orca` precisa estar ligado em Settings, General, Orca CLI. As skills do próprio Orca (`orca-cli`, `orchestration`) entram com `orca skills install`.

## Onde colar o bloco quando o agente não tem arquivo global

| Agente | Onde |
| --- | --- |
| Cursor / Grok Build (app) | Customize, Rules, regras do usuário (User Rules) |
| Kiro | o script grava num arquivo próprio em `~/.kiro/steering/dascia-kit.md` |
| Windsurf | o `global_rules.md` aceita até 6.000 caracteres: se não couber, grave com `--sem-orca` |
