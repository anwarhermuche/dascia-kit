#!/usr/bin/env bash
# Roda DENTRO da VM, via sudo, uma unica vez.
# ORDEM IMPORTANTE: tudo que precisa de internet (apt, opencode, arsenal,
# dependencias do projeto, dnsmasq) acontece ANTES de trancar a saida de rede.
# So depois o firewall e HABILITADO (nao aplicado agora: aplica no reboot que
# o criar.sh faz em seguida, para nao derrubar esta sessao SSH).
# Argumento 1: modo = "blindado" (padrao) ou "aberto".
set -euo pipefail

MODE="${1:-blindado}"
LUSER="$(stat -c '%U' /workspace 2>/dev/null || echo ubuntu)"
LHOME="$(getent passwd "$LUSER" | cut -d: -f6)"
GW="$(ip route show default 2>/dev/null | awk '/default/{print $3; exit}')"

# Provedor da API (fonte unica gravada pelo criar.sh). Fallback: unrestricted.
API_HOST="api.unrestricted.sh"
API_HOSTS="api.unrestricted.sh unrestricted.sh"
if [ -f /etc/dascia-provider.env ]; then
  # shellcheck source=/dev/null
  . /etc/dascia-provider.env
  [ -n "${DASCIA_API_HOST:-}" ]  && API_HOST="$DASCIA_API_HOST"
  [ -n "${DASCIA_API_HOSTS:-}" ] && API_HOSTS="$DASCIA_API_HOSTS"
fi

# O allowlist do firewall blindado e so IPv4. Preferir IPv4 na resolucao
# evita que a VM tente a API por IPv6 (AAAA), caia no default-drop e a API
# pareca "bloqueada" sem motivo. Inofensivo no modo aberto.
printf 'precedence ::ffff:0:0/96  100\n' > /etc/gai.conf || true

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y nftables curl unzip git ripgrep ca-certificates jq dnsutils

# opencode (como o usuario, nao como root) -- precisa de internet, por isso antes do firewall
sudo -u "$LUSER" -H bash -lc 'curl -fsSL https://opencode.ai/install | bash'
if ! sudo -u "$LUSER" -H bash -lc 'command -v opencode >/dev/null'; then
  echo 'export PATH="$HOME/.opencode/bin:$HOME/.local/bin:$PATH"' >> "$LHOME/.bashrc"
fi

# Shell interativa abre direto em /workspace nos dois backends (o Lima usa
# --workdir, o Multipass nao tem a flag; este cd cobre os dois).
grep -q 'cd /workspace' "$LHOME/.bashrc" 2>/dev/null || \
  echo '[ -d /workspace ] && cd /workspace' >> "$LHOME/.bashrc"

# A chave da API vai para o opencode por VARIAVEL DE AMBIENTE (o {env:...} do
# config), nao por {file:...} (que este opencode nao honra). Exporta no login a
# partir do arquivo da chave, para a TUI e o servico de fundo pegarem. A chave
# fica so na VM; avaliado a cada shell, entao funciona mesmo que a chave so
# chegue depois.
grep -q 'DASCIA_API_KEY=' "$LHOME/.bashrc" 2>/dev/null || \
  echo 'export DASCIA_API_KEY="$(cat ~/.unrestricted.key 2>/dev/null)"' >> "$LHOME/.bashrc"

# ---- arsenal de seguranca (ainda COM internet, antes do cadeado) ----
if [ -f /tmp/install-toolkit.sh ]; then
  bash /tmp/install-toolkit.sh "$LUSER" || echo "aviso: arsenal parcial"
fi

# ---- dependencias e servicos do projeto (COM internet, para teste dinamico offline) ----
if [ -f /tmp/deps-install.sh ]; then
  bash /tmp/deps-install.sh "$LUSER" || echo "aviso: dependencias do projeto parciais"
fi

# ---- trava de DNS: so o dominio da API resolve (blindado, best-effort, com reversao) ----
if [ "$MODE" != "aberto" ] && apt-get install -y dnsmasq >/dev/null 2>&1; then
  install -d /etc/dnsmasq.d
  {
    echo "no-resolv"
    for h in $API_HOSTS; do echo "server=/${h}/${GW}"; done
    echo "listen-address=127.0.0.1"
    echo "bind-interfaces"
  } > /etc/dnsmasq.d/sandbox.conf
  systemctl disable --now systemd-resolved >/dev/null 2>&1 || true
  rm -f /etc/resolv.conf
  printf 'nameserver 127.0.0.1\n' > /etc/resolv.conf
  systemctl enable dnsmasq >/dev/null 2>&1 || true
  systemctl restart dnsmasq >/dev/null 2>&1 || true
  sleep 2
  if getent ahostsv4 "$API_HOST" >/dev/null 2>&1 && ! getent ahostsv4 example.com >/dev/null 2>&1; then
    touch /etc/sandbox-dns-locked
    echo "dns-lock: ativo (so o dominio da API resolve; tunel de DNS fechado)"
  else
    echo "dns-lock: verificacao falhou, revertendo para DNS normal (allowlist por IP continua valendo)"
    rm -f /etc/dnsmasq.d/sandbox.conf /etc/sandbox-dns-locked
    systemctl disable --now dnsmasq >/dev/null 2>&1 || true
    systemctl enable --now systemd-resolved >/dev/null 2>&1 || true
    ln -sf /run/systemd/resolve/stub-resolv.conf /etc/resolv.conf 2>/dev/null \
      || printf 'nameserver %s\n' "$GW" > /etc/resolv.conf
  fi
fi

# ---- firewall por ultimo, conforme o modo ----
install -m 0644 /tmp/lima-sandbox-fw.service /etc/systemd/system/lima-sandbox-fw.service

if [ "$MODE" = "aberto" ]; then
  install -m 0755 /tmp/firewall.sh /usr/local/sbin/lima-sandbox-fw.sh
else
  install -m 0755 /tmp/firewall-blindado.sh /usr/local/sbin/lima-sandbox-fw.sh
  install -m 0755 /tmp/apirefresh.sh /usr/local/sbin/lima-sandbox-apirefresh.sh
  install -m 0644 /tmp/lima-sandbox-apirefresh.service /etc/systemd/system/lima-sandbox-apirefresh.service
  install -m 0644 /tmp/lima-sandbox-apirefresh.timer /etc/systemd/system/lima-sandbox-apirefresh.timer
fi

systemctl daemon-reload
# HABILITA para o proximo boot, sem --now (nao aplica agora, para nao cortar esta sessao).
systemctl enable lima-sandbox-fw.service >/dev/null 2>&1 || true
if [ "$MODE" != "aberto" ]; then
  systemctl enable lima-sandbox-apirefresh.timer >/dev/null 2>&1 || true
fi

echo "setup-guest ok. modo=$MODE usuario=$LUSER home=$LHOME (firewall habilitado; aplica no reboot)"
