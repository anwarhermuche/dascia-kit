# Créditos

O DascIA Kit não nasceu do nada. A maior parte do método vem do trabalho de outras pessoas, e este arquivo diz exatamente o que veio de onde.

## Matt Pocock

O fluxo de engenharia do kit (sabatinar, escrever a spec, fatiar em tickets, implementar com TDD e revisar) é do **Matt Pocock**, do [AI Hero](https://www.aihero.dev). As skills dele estão em [github.com/mattpocock/skills](https://github.com/mattpocock/skills), com licença MIT, e foram a base do curso "Do zero à produção com Claude Code" da DascIA. Várias skills deste kit são traduções quase literais das dele. Se o kit te ajudou, vá lá, dê uma estrela no repositório dele e assine a newsletter.

| Skill do kit | Origem | O que mudou |
| --- | --- | --- |
| `grilling` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) | Tradução, Passo 0 |
| `grill-with-docs` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/grill-with-docs) | Tradução, Passo 0, aponta o próximo passo do fluxo |
| `domain-modeling` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/domain-modeling) | Tradução, Passo 0, exemplos em português, mantém o nome `CONTEXT.md` |
| `to-spec` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-spec) | Tradução, Passo 0, modelo de spec em português |
| `to-tickets` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-tickets) | Tradução, Passo 0, modelos de ticket em português |
| `implement` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/implement) | Tradução, Passo 0, implementação da fronteira de tickets em paralelo (Orca ou worktrees do git) |
| `tdd` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/tdd) | Tradução, Passo 0, exemplos em português |
| `code-review` | [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/code-review) | Tradução, Passo 0, revisores em qualquer agente ou no Orca |
| `setup-dascia-kit` (parte Repositório) | [mattpocock/skills, setup-matt-pocock-skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/setup-matt-pocock-skills) | Tradução, sem as partes de triage e wayfinder, que não estão no kit |

Referência usada: commit `6634aff` de mattpocock/skills (19 de dezembro de 2026), comparado com as versões usadas no curso. Licença original em [LICENSES/mattpocock-skills.txt](LICENSES/mattpocock-skills.txt).

## Cloudflare

A skill `security-audit` carrega, na pasta `skills/security-audit/cloudflare/`, a skill [security-audit da Cloudflare](https://github.com/cloudflare/security-audit-skill) (licença MIT, commit `8304034`), com os scripts que montam o pacote de revisão e conferem cada achado. O que a DascIA acrescentou (referência de segurança de apps mobile, filtros de falso positivo, o modo de revisão de uma mudança em português) e o que mudou na cópia está em [skills/security-audit/cloudflare/NOTICE.md](skills/security-audit/cloudflare/NOTICE.md). Licença original em [LICENSES/cloudflare-security-audit-skill.txt](LICENSES/cloudflare-security-audit-skill.txt).

## DascIA

São originais da DascIA (Anwar Hermuche): `to-prototype` (com o kit de protótipo navegável e o verificador), `to-tickets-using-prototype` (com o inventário do protótipo), `ci-cd` (com os modelos de esteira para Railway e VPS), a parte Máquina do `setup-dascia-kit` (diagnóstico do ambiente, RTK, superpowers, Orca e limites de paralelismo) e o Passo 0 que liga todas as skills.

## Ferramentas recomendadas

O kit recomenda, mas não inclui:

- [superpowers](https://github.com/obra/superpowers), do Jesse Vincent: skills de disciplina para agentes (brainstorming, planos, TDD, depuração).
- [RTK](https://github.com/rtk-ai/rtk): resume a saída do terminal para economizar tokens.
- [Orca](https://github.com/stablyai/orca): worktrees e agentes em paralelo.
