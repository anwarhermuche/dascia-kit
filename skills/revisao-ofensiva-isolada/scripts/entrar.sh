#!/usr/bin/env bash
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"
NAME="${1:-}"
[ -z "$NAME" ] && { echo "Uso: entrar.sh <nome-da-vm>"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME'."; exit 1; }
echo "Entrando na VM '$NAME' (pasta /workspace). Rode 'opencode' para comecar."
vm_enter "$NAME"
