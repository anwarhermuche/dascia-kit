# Tracker: GitLab

As issues e as specs deste repositório moram nas issues do GitLab. Use o CLI [`glab`](https://gitlab.com/gitlab-org/cli) para tudo.

## Convenções

- **Criar uma issue**: `glab issue create --title "..." --description "..."`. Use heredoc para descrição com várias linhas.
- **Ler uma issue**: `glab issue view <número> --comments`. Use `-F json` para saída que um script lê.
- **Listar issues**: `glab issue list -O json` com os filtros `--label` que fizerem sentido.
- **Comentar**: `glab issue note <número> --message "..."`. O GitLab chama comentário de "note".
- **Pôr e tirar rótulos**: `glab issue update <número> --label "..."` e `--unlabel "..."`.
- **Bloqueio**: o **link nativo de bloqueio** do GitLab, com a ação rápida `/blocked_by #<n>` postada como nota (`glab issue note <filha> --message "/blocked_by #<bloqueador>"`). Links nativos de bloqueio são dos planos pagos; no plano grátis, use uma linha `Bloqueado por: #<n>, #<n>` no topo da descrição. Um ticket está livre quando todos os bloqueadores estão fechados.
- **Fechar**: `glab issue close <número>`. Ele não aceita comentário, então poste a explicação antes com `glab issue note <número> --message "..."` e depois feche.
- **Merge requests**: o GitLab chama PR de "merge request". Use `glab mr create`, `glab mr view`, `glab mr note create` etc.

O `glab` descobre o repositório pelo `git remote -v` quando roda dentro do clone.

## Quando uma skill diz "publique no tracker"

Crie uma issue no GitLab.

## Quando uma skill diz "busque o ticket"

Rode `glab issue view <número> --comments`.
