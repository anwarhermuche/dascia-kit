#!/usr/bin/env bash
# Baixa uma ferramenta em versão fixa, confere a soma SHA-256 e deixa o programa em $RUNNER_TEMP/bin.
#   ci/ferramenta.sh gitleaks osv-scanner actionlint trivy
# Só para o Linux x64 do GitHub. No Mac: brew install gitleaks osv-scanner actionlint shellcheck.
# O Dependabot não enxerga estas versões: suba à mão, trocando a versão e a soma (o arquivo de somas vem em cada release).
set -euo pipefail
pasta="${RUNNER_TEMP:-/tmp}/bin"
mkdir -p "$pasta"

for nome in "$@"; do
  dentro=$nome
  case "$nome" in
    gitleaks)
      url=https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
      soma=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;;
    osv-scanner)
      url=https://github.com/google/osv-scanner/releases/download/v2.8.1/osv-scanner_linux_amd64
      soma=57f5f728d1d2e5fe74c38e9e900d3ce707316b206360cfc3a798eb997d183b1f
      dentro='' ;;
    actionlint)
      url=https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz
      soma=8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 ;;
    trivy)
      url=https://github.com/aquasecurity/trivy/releases/download/v0.77.0/trivy_0.77.0_Linux-64bit.tar.gz
      soma=c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6 ;;
    *) echo "ferramenta desconhecida: $nome" >&2; exit 2 ;;
  esac
  baixado="$pasta/$nome.baixado"
  curl -fsSL --retry 3 -o "$baixado" "$url"
  echo "$soma  $baixado" | sha256sum --check --quiet
  if [ -n "$dentro" ]; then tar -xzf "$baixado" -C "$pasta" "$dentro"; else cp "$baixado" "$pasta/$nome"; fi
  rm -f "$baixado"
  chmod +x "$pasta/$nome"
done
[ -z "${GITHUB_PATH:-}" ] || echo "$pasta" >> "$GITHUB_PATH"
