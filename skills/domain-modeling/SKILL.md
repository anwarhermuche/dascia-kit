---
name: domain-modeling
description: Constrói e afia o modelo de domínio do projeto. Use quando a pessoa quiser fixar a terminologia do domínio ou uma linguagem ubíqua, registrar uma decisão de arquitetura (ADR), ou quando outra skill precisar manter o glossário CONTEXT.md e os ADRs.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: mattpocock/skills, skill domain-modeling (MIT), traduzida e adaptada
---

# Modelagem de domínio

Construa e afie o modelo de domínio do projeto enquanto vocês desenham. Esta é a disciplina **ativa**: desafiar termos, inventar cenários de borda e escrever o glossário e as decisões no momento em que eles se firmam. Só **ler** o `CONTEXT.md` para pegar o vocabulário não é esta skill; isso é um hábito de uma linha que qualquer skill tem. Esta skill é para quando você está mudando o modelo, não só usando.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Estrutura de arquivos

A maioria dos repositórios tem um contexto só:

```
/
├── CONTEXT.md
├── docs/
│   └── adr/
│       ├── 0001-pedidos-com-event-sourcing.md
│       └── 0002-postgres-no-modelo-de-escrita.md
└── src/
```

Se existir um `CONTEXT-MAP.md` na raiz, o repositório tem vários contextos. O mapa aponta onde cada um mora:

```
/
├── CONTEXT-MAP.md
├── docs/
│   └── adr/                          ← decisões do sistema inteiro
├── src/
│   ├── pedidos/
│   │   ├── CONTEXT.md
│   │   └── docs/adr/                 ← decisões só deste contexto
│   └── cobranca/
│       ├── CONTEXT.md
│       └── docs/adr/
```

Crie os arquivos só quando tiver algo para escrever. Se não existe `CONTEXT.md`, crie quando o primeiro termo for resolvido. Se não existe `docs/adr/`, crie quando o primeiro ADR for necessário. Se o projeto já usa `GLOSSARY.md` no lugar do `CONTEXT.md`, siga o que existe.

## Durante a sessão

### Desafie com o glossário

Quando a pessoa usar um termo que briga com a linguagem do `CONTEXT.md`, aponte na hora. "O seu glossário define 'cancelamento' como X, mas você parece querer dizer Y. Qual dos dois?"

### Afie a linguagem vaga

Quando a pessoa usar termos vagos ou com mais de um sentido, proponha um termo preciso. "Você disse 'conta'. É o Cliente ou o Usuário? São coisas diferentes."

### Discuta cenários concretos

Quando as relações do domínio estiverem em discussão, teste com cenários específicos. Invente cenários que cutuquem os casos de borda e obriguem a pessoa a ser precisa sobre as fronteiras entre os conceitos.

### Confira com o código

Quando a pessoa disser como algo funciona, veja se o código concorda. Se achar uma contradição, mostre: "O seu código cancela o Pedido inteiro, mas você acabou de dizer que dá para cancelar só uma parte. Qual está certo?"

### Atualize o CONTEXT.md na hora

Quando um termo for resolvido, atualize o `CONTEXT.md` ali mesmo. Não junte para depois: registre quando acontece. Use o formato de [CONTEXT-FORMAT.md](./CONTEXT-FORMAT.md).

O `CONTEXT.md` não leva nenhum detalhe de implementação. Ele não é spec, não é rascunho e não é lugar de decisão de implementação. É um glossário e nada mais.

### Ofereça ADRs com parcimônia

Só ofereça criar um ADR quando as três coisas forem verdade:

1. **Difícil de voltar atrás**: mudar de ideia depois custa caro.
2. **Surpreendente sem contexto**: quem ler no futuro vai se perguntar "por que fizeram assim?".
3. **Resultado de uma troca de verdade**: havia alternativas reais e vocês escolheram uma por motivos específicos.

Se faltar qualquer uma das três, não faça o ADR. Use o formato de [ADR-FORMAT.md](./ADR-FORMAT.md).
