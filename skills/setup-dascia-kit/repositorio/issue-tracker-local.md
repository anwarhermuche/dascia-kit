# Tracker: Markdown local

As issues e as specs deste repositório moram como arquivos markdown em `.scratch/`.

## Convenções

- Uma funcionalidade por pasta: `.scratch/<slug-da-funcionalidade>/`
- A spec fica em `.scratch/<slug-da-funcionalidade>/spec.md`
- Os tickets de implementação são um arquivo por ticket em `.scratch/<slug-da-funcionalidade>/issues/<NN>-<slug>.md`, numerados a partir de `01`, nunca um arquivo só com todos
- O estado de triagem fica numa linha `Status:` perto do topo de cada arquivo (os valores estão em `triage-labels.md`)
- Comentários e histórico vão no fim do arquivo, debaixo de um título `## Comentários`

Se a pasta `.scratch/` estiver no `.gitignore`, os tickets não vão para o git. Pergunte à pessoa se ela quer versionar (tire a linha do `.gitignore`) ou manter só na máquina.

## Quando uma skill diz "publique no tracker"

Crie um arquivo novo em `.scratch/<slug-da-funcionalidade>/` (crie a pasta se precisar).

## Quando uma skill diz "busque o ticket"

Leia o arquivo no caminho indicado. A pessoa normalmente passa o caminho ou o número do ticket.
