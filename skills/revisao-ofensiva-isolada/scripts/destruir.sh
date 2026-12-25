#!/usr/bin/env bash
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"
NAME="${1:-}"
[ -z "$NAME" ] && { echo "Uso: destruir.sh <nome-da-vm>"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME' (ja destruida?)."; exit 0; }
printf "Isso apaga a VM '%s' e a copia do projeto dentro dela. Confirma? (s/N) " "$NAME"
read -r c
case "$c" in
  s|S|sim|SIM|y|Y) ;;
  *) echo "cancelado"; exit 0 ;;
esac
vm_delete "$NAME"
echo "VM '$NAME' destruida."
