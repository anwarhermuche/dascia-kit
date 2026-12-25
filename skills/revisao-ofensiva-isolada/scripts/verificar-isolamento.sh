#!/usr/bin/env bash
# Reconfere a jaula de uma VM que ja existe, a qualquer momento (antes de
# atacar, depois de uma rodada, ou se desconfiar de algo). Nao muda nada.
set -euo pipefail
SELF="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=/dev/null
. "$SELF/../assets/lib/driver.sh"

NAME="${1:-}"
[ -z "$NAME" ] && { echo "Uso: verificar-isolamento.sh <nome-da-vm>"; exit 1; }
driver_detectar
vm_existe "$NAME" || { echo "Nao achei a VM '$NAME'."; exit 1; }

falhas=0
ok()    { echo "  [ok]     $1"; }
alerta(){ echo "  [ALERTA] $1"; falhas=$((falhas+1)); }

echo "== Isolamento da VM '$NAME' (backend $BACKEND) =="

# 1. Nenhum mount do host
if vm_user "$NAME" -- bash -lc 'mount | grep -qiE "virtiofs|9p|/Users|hostfs"'; then
  alerta "ha mount do tipo host/virtiofs dentro da VM (disco do host exposto)"
else
  ok "nenhum mount do host dentro da VM"
fi

# 2. API acessivel
code="$(vm_user "$NAME" -- bash -lc '. /etc/dascia-provider.env 2>/dev/null; curl -s -4 -m 12 -o /dev/null -w "%{http_code}" "${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}/models"' 2>/dev/null || echo 000)"
# Qualquer HTTP (ate 401) prova que a allowlist deixou a API passar; so 000/vazio e bloqueio.
if printf '%s' "$code" | grep -qE '^[1-5][0-9][0-9]$' && [ "$code" != "000" ]; then
  [ "$code" = "200" ] && ok "API responde (HTTP 200)" || ok "API alcancavel (HTTP $code; allowlist liberou a API)"
else
  alerta "API nao respondeu (veio '$code'; allowlist bloqueou o proprio provedor?)"
fi

# 3. Host NAO-API bloqueado
# Bloqueio = sem HTTP real. curl com -w imprime "000" quando nao conecta/resolve, e
# o timeout pode mata-lo antes de imprimir (string vazia): ambos sao bloqueio.
h="$(vm_user "$NAME" -- bash -lc 'timeout 8 curl -s -o /dev/null -w "%{http_code}" https://raw.githubusercontent.com 2>/dev/null; true')"
case "$h" in
  [1-5][0-9][0-9]) alerta "host nao-API (github) respondeu HTTP $h (saida aberta?)" ;;
  *)               ok "host nao-API (github) bloqueado (sem HTTP real; veio '${h:-vazio}')" ;;
esac

# 4. DNS de dominio nao-API
if vm_user "$NAME" -- bash -lc 'getent ahostsv4 example.com >/dev/null 2>&1'; then
  echo "  [nota]   example.com resolve (dns-lock inativo; allowlist por IP ainda vale)"
else
  ok "example.com nao resolve (dns-lock ativo)"
fi

# 5. IP privado bloqueado
p="$(vm_user "$NAME" -- bash -lc 'timeout 6 curl -s -o /dev/null -w "%{http_code}" http://192.168.0.1 2>/dev/null; true')"
case "$p" in
  [1-5][0-9][0-9]) alerta "IP privado 192.168.0.1 respondeu HTTP $p (LAN alcancavel?)" ;;
  *)               ok "IP privado 192.168.0.1 bloqueado (sem HTTP real; veio '${p:-vazio}')" ;;
esac

# 6. Allowlist da API populado
n="$(vm_user "$NAME" -- bash -lc 'sudo nft list set inet sandbox api_ips 2>/dev/null | grep -oE "([0-9]+\.){3}[0-9]+" | sort -u | wc -l | tr -d " "' 2>/dev/null || echo 0)"
if [ "${n:-0}" -gt 0 ] 2>/dev/null; then
  ok "allowlist da API com $n IP(s)"
else
  echo "  [nota]   allowlist da API vazio agora (o timer repopula em ate ~60s; so vale no modo blindado)"
fi

# 7. Segredos na copia
s="$(vm_user "$NAME" -- bash -lc 'find /workspace -type f \( -name ".env" -o -name "*.key" -o -name "*.pem" -o -name "id_rsa*" -o -name ".git-credentials" \) ! -name ".env.example" ! -name ".env.sample" ! -name ".env.template" 2>/dev/null | wc -l | tr -d " "' 2>/dev/null || echo "?")"
[ "$s" = "0" ] && ok "nenhum segredo obvio na copia" || alerta "$s arquivo(s) com cara de segredo na copia"

# 8. Tentativas de saida ja bloqueadas (prova)
b="$(vm_user "$NAME" -- bash -lc 'sudo journalctl -k 2>/dev/null | grep -c "sandbox-blocked:"' 2>/dev/null || echo 0)"
echo "  [log]    $b tentativa(s) de saida bloqueada(s) registrada(s) ate agora"

echo
if [ "$falhas" -eq 0 ]; then
  echo "Jaula integra. Pode seguir."
else
  echo "$falhas alerta(s). NAO ataque ate entender cada um. Na duvida, destrua a VM e recrie com criar.sh."
  exit 2
fi
