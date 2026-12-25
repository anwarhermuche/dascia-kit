#!/usr/bin/env bash
# Captura a chave da API do unrestricted.sh DIRETO no seu terminal, de um jeito
# que o coding agent (Claude Code, o que orquestra a skill) NUNCA ve a chave.
#
# A chave e lida escondida do /dev/tty e gravada so no host, em
#   ~/.config/dascia-ofensiva/unrestricted.key   (chmod 600)
# Depois o criar.sh pega esse arquivo e injeta na VM por um cano (pipe), sem
# nunca imprimir o valor. O agente so ve "usei a chave do host", nunca a chave.
#
# POR ISSO: rode este script VOCE MESMO, numa janela de terminal de verdade
# (ou, no Claude Code, com o prefixo '!'). Ele se recusa a rodar sem um terminal
# interativo justamente para a chave nao poder ser aspirada por um processo
# automatizado. Opcional: passe o nome de uma VM ja existente para ja injetar
# a chave nela tambem.
set -euo pipefail

KEYDIR="${DASCIA_KEY_DIR:-$HOME/.config/dascia-ofensiva}"
KEYFILE="${DASCIA_KEY_FILE:-$KEYDIR/unrestricted.key}"
NAME="${1:-}"

tem_tty() { { : >/dev/tty; } 2>/dev/null; }
if ! tem_tty; then
  cat >&2 <<'MSG'
Sem terminal interativo. Isto e de proposito: a chave so entra por um terminal
seu, para o coding agent nunca ve-la.

Rode VOCE MESMO, em uma destas formas:
  - numa janela de terminal normal:
      ~/.claude/skills/revisao-ofensiva-isolada/scripts/chave-host.sh
  - dentro do Claude Code, digitando com o prefixo '!':
      ! ~/.claude/skills/revisao-ofensiva-isolada/scripts/chave-host.sh
MSG
  exit 1
fi

mkdir -p "$KEYDIR"
chmod 700 "$KEYDIR" 2>/dev/null || true

printf "Cole a chave da API do unrestricted.sh (descartavel/pre-paga; nao aparece): " > /dev/tty
IFS= read -rs KEY < /dev/tty; echo > /dev/tty
[ -z "$KEY" ] && { echo "chave vazia, abortei"; exit 1; }

umask 077
printf '%s' "$KEY" > "$KEYFILE"
chmod 600 "$KEYFILE" 2>/dev/null || true
unset KEY

echo "Chave gravada no host em: $KEYFILE"
echo "O coding agent NAO le esse arquivo; o criar.sh a injeta na VM por um pipe."

# Se o usuario passou o nome de uma VM existente, ja injeta nela tambem.
if [ -n "$NAME" ]; then
  SELF="$(cd "$(dirname "$0")" && pwd)"
  # shellcheck source=/dev/null
  . "$SELF/../assets/lib/driver.sh"
  driver_detectar
  if vm_existe "$NAME"; then
    < "$KEYFILE" vm_user "$NAME" -- bash -c 'cat > ~/.unrestricted.key && chmod 600 ~/.unrestricted.key'
    code="$(vm_user "$NAME" -- bash -lc '. /etc/dascia-provider.env 2>/dev/null; B="${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}"; m=$(curl -s -4 "$B/models" | jq -r ".data[0].id" 2>/dev/null); { [ -z "$m" ] || [ "$m" = null ]; } && m="${DASCIA_API_MODEL:-}"; curl -s -4 -m 25 -o /dev/null -w "%{http_code}" "$B/chat/completions" -H "Authorization: Bearer $(cat ~/.unrestricted.key)" -H "Content-Type: application/json" -d "{\"model\":\"$m\",\"messages\":[{\"role\":\"user\",\"content\":\"hi\"}],\"max_tokens\":1}"' 2>/dev/null || echo 000)"
    echo "Injetada na VM '$NAME'. API respondeu HTTP $code (200 = chave boa; 401 = recusada)."
    if [ "$code" = "200" ]; then
      vm_user "$NAME" -- bash -c 'touch ~/.key-ok'
      vm_put "$SELF/../assets/fixar-modelos.sh" "$NAME" /tmp/fixar-modelos.sh 2>/dev/null \
        && vm_user "$NAME" -- bash /tmp/fixar-modelos.sh || true
    else
      vm_user "$NAME" -- bash -c 'rm -f ~/.key-ok'
    fi
  else
    echo "VM '$NAME' nao existe ainda; a chave ficou no host e o criar.sh vai usa-la."
  fi
fi
