#!/usr/bin/env bash
# Modo BLINDADO (padrao): nega TODA saida por padrao.
# Libera apenas: loopback, conexoes ja abertas, DNS e os IPs da API em 443.
# Assim, mesmo que o modelo cuspa um "curl | sh", o payload nao consegue
# ser baixado de fora nem vazar nada para um coletor do atacante. A unica
# coisa que a VM alcanca e a propria API do unrestricted.sh, so por HTTPS.
#
# Tres apertos sobre o allowlist por IP (que ja e provado e isolado):
#   1) a saida liberada e so a porta 443 nesses IPs, nenhuma outra;
#   2) se o dns-lock (dnsmasq) estiver ativo, DNS so sai do proprio dnsmasq,
#      entao o modelo nao consegue tunelar dado por consulta de DNS;
#   3) toda saida bloqueada e logada ("sandbox-blocked:"), como prova de
#      qualquer tentativa de exfiltracao (recomendacao do artigo da ProjectDiscovery).
set -euo pipefail

GW="$(ip route show default 2>/dev/null | awk '/default/{print $3; exit}')"

if [ -f /etc/sandbox-dns-locked ] && id -u dnsmasq >/dev/null 2>&1; then
  DU="$(id -u dnsmasq)"
  DNS_RULES="meta skuid ${DU} ip daddr ${GW} udp dport 53 accept
    meta skuid ${DU} ip daddr ${GW} tcp dport 53 accept"
  DNSNOTE="so o dnsmasq (dominio da API)"
else
  DNS_RULES="ip daddr ${GW} udp dport 53 accept
    ip daddr ${GW} tcp dport 53 accept"
  DNSNOTE="via gateway ${GW:-?}"
fi

nft -f - <<EOF
flush ruleset
table inet sandbox {
  set api_ips { type ipv4_addr; }
  chain output {
    type filter hook output priority 0; policy drop;

    oifname "lo" accept
    ct state established,related accept

    ${DNS_RULES}

    # SO os IPs da API liberada, e SO em 443. Nenhuma outra porta nesses IPs.
    ip daddr @api_ips tcp dport 443 accept

    # Toda outra saida cai e fica registrada (prova de tentativa de exfiltracao).
    counter log prefix "sandbox-blocked: " level warn
  }
}
EOF

# Preenche a lista de IPs da API agora.
/usr/local/sbin/lima-sandbox-apirefresh.sh || true

echo "firewall BLINDADO aplicado (saida so para a API em 443; DNS ${DNSNOTE}; bloqueios logados em 'sandbox-blocked:')"
