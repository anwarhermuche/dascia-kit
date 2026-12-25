#!/usr/bin/env bash
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"

NAME="${1:-}"
[ -z "$NAME" ] && { echo "Uso: configurar-chave.sh <nome-da-vm>"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME'."; exit 1; }

KEYFILE="${DASCIA_KEY_FILE:-$HOME/.config/dascia-ofensiva/unrestricted.key}"
tem_tty() { { : >/dev/tty; } 2>/dev/null; }

if tem_tty; then
  printf "Cole a chave da API do unrestricted.sh (descartavel/pre-paga; nao aparece): " > /dev/tty
  IFS= read -rs KEY < /dev/tty; echo > /dev/tty
  [ -z "$KEY" ] && { echo "chave vazia, abortei"; exit 1; }
  printf '%s' "$KEY" | vm_user "$NAME" -- bash -c 'cat > ~/.unrestricted.key && chmod 600 ~/.unrestricted.key'
  unset KEY
elif [ -s "$KEYFILE" ]; then
  # Sem terminal aqui (ex.: rodando pelo coding agent): usa a chave que o
  # usuario ja gravou no host com chave-host.sh. Injetada por pipe, nunca impressa.
  < "$KEYFILE" vm_user "$NAME" -- bash -c 'cat > ~/.unrestricted.key && chmod 600 ~/.unrestricted.key'
  echo "Usei a chave gravada no host ($KEYFILE); o agente nao a viu."
else
  echo "Sem terminal e sem chave no host. Grave a chave VOCE MESMO (o agente nao a ve) com:"
  echo "    ! $(dirname "$0")/chave-host.sh"
  exit 1
fi

code="$(vm_user "$NAME" -- bash -lc '. /etc/dascia-provider.env 2>/dev/null; B="${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}"; m=$(curl -s -4 "$B/models" | jq -r ".data[0].id" 2>/dev/null); { [ -z "$m" ] || [ "$m" = null ]; } && m="${DASCIA_API_MODEL:-}"; curl -s -4 -m 25 -o /dev/null -w "%{http_code}" "$B/chat/completions" -H "Authorization: Bearer $(cat ~/.unrestricted.key)" -H "Content-Type: application/json" -d "{\"model\":\"$m\",\"messages\":[{\"role\":\"user\",\"content\":\"hi\"}],\"max_tokens\":1}"' 2>/dev/null || echo 000)"
echo "API respondeu HTTP $code (200 = chave boa; 401 = chave recusada)."
if [ "$code" = "200" ]; then
  vm_user "$NAME" -- bash -c 'touch ~/.key-ok'
  vm_put "$SELF/../assets/fixar-modelos.sh" "$NAME" /tmp/fixar-modelos.sh 2>/dev/null \
    && vm_user "$NAME" -- bash /tmp/fixar-modelos.sh || true
  echo "Chave configurada com sucesso dentro da VM '$NAME'. Pode avisar o agente."
else
  vm_user "$NAME" -- bash -c 'rm -f ~/.key-ok'
  echo "A chave nao autenticou. Rode de novo e confira a chave."
fi
