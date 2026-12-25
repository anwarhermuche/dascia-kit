#!/usr/bin/env bash
# Fixa no opencode.json os modelos vivos do provedor. Roda DENTRO da VM, depois
# que a chave ja esta la. Motivo: a descoberta automatica (`discovery`) do CLI do
# opencode se mostrou instavel (nao listava os modelos em `opencode models` nem
# resolvia `--model provider/id`); listar os ids no mapa `models` e deterministico.
# Best-effort: se a API nao responder, mantem so a discovery do config e sai 0.
set -uo pipefail

CFG="$HOME/.config/opencode/opencode.json"
[ -f "$CFG" ] || { echo "fixar-modelos: sem $CFG"; exit 0; }

# shellcheck source=/dev/null
. /etc/dascia-provider.env 2>/dev/null || true
[ -n "${DASCIA_API_BASE:-}" ] || { echo "fixar-modelos: sem DASCIA_API_BASE"; exit 0; }
KEY="$(cat "$HOME/.unrestricted.key" 2>/dev/null || true)"

ids="$(curl -s -4 -m 15 "$DASCIA_API_BASE/models" ${KEY:+-H "Authorization: Bearer $KEY"} 2>/dev/null \
        | jq -r '.data[].id' 2>/dev/null || true)"
# Soma o modelo padrao do provedor (ex.: Kimi), se houver.
[ -n "${DASCIA_API_MODEL:-}" ] && ids="$ids
$DASCIA_API_MODEL"
ids="$(printf '%s\n' "$ids" | grep . | sort -u || true)"

if [ -z "$ids" ]; then
  echo "fixar-modelos: API nao devolveu modelos; mantendo a discovery do config"
  exit 0
fi

models="$(printf '%s\n' "$ids" | jq -R '{(.):{name:.}}' | jq -s 'add')"
tmp="$(mktemp)"
if jq --argjson m "$models" \
     '.providers.abliterado.models = ((.providers.abliterado.models // {}) + $m)' \
     "$CFG" > "$tmp" 2>/dev/null; then
  mv "$tmp" "$CFG"
  echo "fixar-modelos: fixados $(printf '%s\n' "$ids" | wc -l | tr -d ' ') modelo(s) no opencode.json"
else
  rm -f "$tmp"
  echo "fixar-modelos: jq falhou; mantendo o config como estava"
fi
