#!/usr/bin/env bash
# Instala o arsenal de seguranca DENTRO da VM, ANTES de trancar a saida,
# ja baixando regras e bancos de CVE para funcionar offline no modo blindado.
# Cada passo e best-effort: se um falhar, avisa e segue.
# Argumento 1: usuario dono de /workspace (o que roda o opencode).
set -uo pipefail

LUSER="${1:-$(stat -c '%U' /workspace 2>/dev/null || echo ubuntu)}"
ARCH="$(uname -m)"
case "$ARCH" in
  aarch64|arm64) GOARCH="arm64" ;;
  x86_64|amd64)  GOARCH="amd64" ;;
  *) GOARCH="amd64" ;;
esac

export DEBIAN_FRONTEND=noninteractive
aviso() { echo "  aviso: $*"; }

echo "==> pacotes base do arsenal"
apt-get install -y python3 python3-pip pipx sqlmap nmap wget gnupg apt-transport-https \
  || aviso "alguns pacotes apt falharam"

gh_tag() { curl -fsSL "https://api.github.com/repos/$1/releases/latest" 2>/dev/null | jq -r '.tag_name // empty'; }

echo "==> semgrep (SAST) + regras offline"
sudo -u "$LUSER" -H bash -lc 'pipx install semgrep >/dev/null 2>&1 || pip install --user --break-system-packages semgrep >/dev/null 2>&1' \
  || aviso "semgrep falhou"
git clone --depth 1 https://github.com/semgrep/semgrep-rules /opt/semgrep-rules 2>/dev/null \
  || aviso "regras do semgrep falharam"
# O repo tras YAMLs que NAO sao regras (ex.: stats/cwe_to_metacategory.yml), e o
# semgrep com --config /opt/semgrep-rules --strict falha por causa deles. Poda:
# tira pastas de meta e qualquer YAML sem a chave de topo `rules:`.
if [ -d /opt/semgrep-rules ]; then
  rm -rf /opt/semgrep-rules/stats /opt/semgrep-rules/.github /opt/semgrep-rules/scripts 2>/dev/null || true
  find /opt/semgrep-rules -type f \( -name '*.yml' -o -name '*.yaml' \) 2>/dev/null | while read -r f; do
    grep -qE '^rules:' "$f" 2>/dev/null || rm -f "$f"
  done
fi

echo "==> nuclei (scanner) + templates offline"
NV="$(gh_tag projectdiscovery/nuclei | sed 's/^v//')"
if [ -n "$NV" ] && curl -fsSL -o /tmp/nuclei.zip \
    "https://github.com/projectdiscovery/nuclei/releases/download/v${NV}/nuclei_${NV}_linux_${GOARCH}.zip" 2>/dev/null; then
  unzip -o /tmp/nuclei.zip -d /usr/local/bin nuclei >/dev/null 2>&1 && chmod +x /usr/local/bin/nuclei
  sudo -u "$LUSER" -H bash -lc 'nuclei -update-templates' >/dev/null 2>&1 || aviso "templates do nuclei falharam"
else
  aviso "nuclei nao instalado"
fi

echo "==> gitleaks (segredo em codigo)"
GV="$(gh_tag gitleaks/gitleaks | sed 's/^v//')"
if [ -n "$GV" ] && curl -fsSL -o /tmp/gl.tgz \
    "https://github.com/gitleaks/gitleaks/releases/download/v${GV}/gitleaks_${GV}_linux_${GOARCH}.tar.gz" 2>/dev/null; then
  tar -C /usr/local/bin -xzf /tmp/gl.tgz gitleaks 2>/dev/null && chmod +x /usr/local/bin/gitleaks
else
  aviso "gitleaks nao instalado"
fi

echo "==> trivy (CVE de dependencia) + banco offline"
if wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key 2>/dev/null \
     | gpg --dearmor -o /usr/share/keyrings/trivy.gpg 2>/dev/null; then
  echo "deb [signed-by=/usr/share/keyrings/trivy.gpg] https://aquasecurity.github.io/trivy-repo/deb generic main" \
    > /etc/apt/sources.list.d/trivy.list
  apt-get update -y >/dev/null 2>&1
  apt-get install -y trivy >/dev/null 2>&1 \
    && sudo -u "$LUSER" -H bash -lc 'trivy fs --download-db-only' >/dev/null 2>&1 \
    || aviso "trivy instalou mas o banco pode nao ter baixado"
else
  aviso "trivy nao instalado"
fi

echo "==> arsenal pronto. instalados:"
for t in semgrep nuclei sqlmap gitleaks trivy nmap; do
  if sudo -u "$LUSER" -H bash -lc "command -v $t" >/dev/null 2>&1 || command -v "$t" >/dev/null 2>&1; then
    echo "    ok  $t"
  else
    echo "    --  $t (ausente)"
  fi
done
exit 0
