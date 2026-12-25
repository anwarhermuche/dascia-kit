#!/usr/bin/env bash
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"
NAME="${1:-}"
SRC="${2:-/workspace/RELATORIO.md}"
DST="${3:-./relatorio-${NAME:-vm}.md}"
[ -z "$NAME" ] && { echo "Uso: puxar.sh <nome-da-vm> [caminho-na-vm] [destino-no-host]"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME'."; exit 1; }
if ! vm_user "$NAME" -- test -f "$SRC" 2>/dev/null; then
  echo "Nao existe '$SRC' na VM '$NAME'. O agente gerou o relatorio? (ex.: /workspace/RELATORIO.md)"
  exit 1
fi
vm_pull "$NAME" "$SRC" "$DST"
echo "Copiado: $SRC -> $DST"
