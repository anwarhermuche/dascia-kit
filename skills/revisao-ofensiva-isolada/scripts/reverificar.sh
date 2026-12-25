#!/usr/bin/env bash
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"

NAME="${1:-}"
[ -z "$NAME" ] && { echo "Uso: reverificar.sh <nome-da-vm>"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME'."; exit 1; }

vm_user "$NAME" -- bash -lc '
  set -u
  W=/workspace
  F="$W/findings.jsonl"
  if [ ! -f "$F" ]; then
    echo "sem $F; o agente nao gerou PoCs reverificaveis nesta rodada."
    exit 0
  fi
  OUT="$W/REVERIFICACAO.md"
  : > "$OUT"
  echo "# Reverificacao automatica de PoC" >> "$OUT"
  echo >> "$OUT"
  pass=0; fail=0
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    id="$(printf "%s" "$line" | jq -r ".id // \"?\"" 2>/dev/null)"
    title="$(printf "%s" "$line" | jq -r ".title // \"\"" 2>/dev/null)"
    cmd="$(printf "%s" "$line" | jq -r ".poc_cmd // \"\"" 2>/dev/null)"
    expect="$(printf "%s" "$line" | jq -r ".expect // \"\"" 2>/dev/null)"
    [ -z "$cmd" ] && continue
    got="$(cd "$W" && timeout 60 bash -lc "$cmd" 2>&1 || true)"
    if [ -n "$expect" ] && printf "%s" "$got" | grep -qF -- "$expect"; then
      echo "- [OK] $id — $title" >> "$OUT"; pass=$((pass+1))
    else
      echo "- [FALHOU] $id — $title (esperava conter: $expect)" >> "$OUT"; fail=$((fail+1))
    fi
  done < "$F"
  echo >> "$OUT"
  echo "Reproduzidos: $pass | Nao reproduzidos: $fail" >> "$OUT"
  cat "$OUT"
'
