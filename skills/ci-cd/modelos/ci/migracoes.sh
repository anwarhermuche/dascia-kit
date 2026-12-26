#!/usr/bin/env bash
# Migração que já está no branch principal não muda, não some e não troca de nome: a produção não roda de novo,
# e o banco ficaria diferente do código. Mudança nova é migração nova.
#   ci/migracoes.sh <ref-publicada> <pasta-das-migrações>
set -euo pipefail
base=${1:?uso: $0 <ref> <pasta>}
pasta=${2:?uso: $0 <ref> <pasta>}
# O arquivo de controle da ferramenta (_journal.json do Drizzle, por exemplo) muda a cada migração: só conta .sql, .py, .rb, .ts e .js.
mudou=$(git diff --name-status --no-renames --diff-filter=MD "$(git merge-base "$base" HEAD)" HEAD -- "$pasta" \
  | awk -F'\t' '$2 ~ /\.(sql|py|rb|ts|js)$/')
if [ -n "$mudou" ]; then
  echo "::error::Migração já publicada foi mudada ou apagada:"
  echo "$mudou"
  exit 1
fi
echo 'Migrações publicadas intactas.'
