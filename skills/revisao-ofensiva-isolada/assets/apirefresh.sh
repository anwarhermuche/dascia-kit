#!/usr/bin/env bash
# Resolve o dominio da API e atualiza a lista de IPs liberados no firewall.
# Roda no boot e a cada minuto (timer), para acompanhar a rotacao de IP do CDN.
# Se um dia a API mudar de dominio, edite HOSTS aqui.
set -euo pipefail

# Hosts da API vem do provedor escolhido (fonte unica gravada pelo criar.sh).
HOSTS="api.unrestricted.sh"
if [ -f /etc/dascia-provider.env ]; then
  # shellcheck source=/dev/null
  . /etc/dascia-provider.env
  [ -n "${DASCIA_API_HOSTS:-}" ] && HOSTS="$DASCIA_API_HOSTS"
fi

nft list set inet sandbox api_ips >/dev/null 2>&1 || exit 0
nft flush set inet sandbox api_ips 2>/dev/null || true

for h in $HOSTS; do
  for ip in $(getent ahostsv4 "$h" 2>/dev/null | awk '{print $1}' | sort -u); do
    nft add element inet sandbox api_ips "{ $ip }" 2>/dev/null || true
  done
done
