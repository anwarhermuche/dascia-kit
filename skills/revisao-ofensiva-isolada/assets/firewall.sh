#!/usr/bin/env bash
# ISOLAMENTO 3: firewall de saida da VM.
# Deixa passar: loopback, conexoes ja abertas, o gateway NAT (internet),
# DNS e qualquer IP publico (precisa para a API e para instalar pacotes).
# BLOQUEIA: todos os IPs privados (seu Mac, sua rede local, outros aparelhos).
# Roda no boot via systemd, entao sobrevive a reinicios da VM.
set -euo pipefail

GW="$(ip route show default 2>/dev/null | awk '/default/{print $3; exit}')"
GW_RULE=""
[ -n "${GW:-}" ] && GW_RULE="ip daddr ${GW} accept"

nft -f - <<EOF
flush ruleset
table inet sandbox {
  chain output {
    type filter hook output priority 0; policy accept;

    ct state established,related accept
    oifname "lo" accept

    # Gateway NAT (saida para a internet) e DNS liberados.
    ${GW_RULE}
    udp dport 53 accept
    tcp dport 53 accept

    # Tudo que for rede privada e bloqueado: protege o Mac e a LAN.
    ip daddr 10.0.0.0/8 drop
    ip daddr 172.16.0.0/12 drop
    ip daddr 192.168.0.0/16 drop
    ip daddr 169.254.0.0/16 drop
    ip daddr 100.64.0.0/10 drop
    ip6 daddr fc00::/7 drop
    ip6 daddr fe80::/10 drop

    # O resto (internet publica, incluindo a API) passa.
  }
}
EOF

echo "firewall da VM aplicado (gateway liberado: ${GW:-nenhum detectado})"
