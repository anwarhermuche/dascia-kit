# Instruções para agentes que mexem neste repositório

Este repositório é o DascIA Kit: skills no padrão Agent Skills, uma por pasta em `skills/<nome>/`. Leia `CREDITOS.md` antes de mudar uma skill que veio do Matt Pocock ou da Cloudflare, e mantenha os créditos.

Regras para qualquer mudança numa skill:

1. Escreva em português do Brasil, com frases curtas e sem travessões.
2. Nada preso a um agente específico. Cite arquivos da própria skill por caminho relativo e as outras skills do kit pela pasta irmã (`../to-tickets/SKILL.md`). Nunca use `~/.claude`, `~/.agents` ou variáveis de um agente só. Dicas que valem para um agente só vão numa seção `## Notas por agente` no fim do arquivo.
3. Toda skill, menos a `setup-dascia-kit`, tem o mesmo Passo 0, com o mesmo texto. Se mudar o Passo 0, mude em todas.
4. O frontmatter tem `name` igual ao nome da pasta, `description` com até 1024 caracteres, `license: MIT` e `metadata` com `kit`, `autor` e `base`. Toda skill tem `agents/openai.yaml` para o Codex.
5. Nenhum outro arquivo chamado `SKILL.md` dentro da pasta de uma skill.
6. Os arquivos de `skills/security-audit/cloudflare/` são da Cloudflare. Mude só o necessário e registre em `skills/security-audit/cloudflare/NOTICE.md`.

Antes de terminar, rode `node scripts/validar.mjs` e `claude plugin validate .` (se tiver o Claude Code) e mostre a saída.
