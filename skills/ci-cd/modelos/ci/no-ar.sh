#!/usr/bin/env bash
# Confere, de fora, se o site está no ar e se é a versão certa. Só lê páginas públicas.
#   ci/no-ar.sh https://meusite.com.br [sha-do-commit]
# A rota /saude responde 200 e devolve a versão no corpo, por exemplo {"ok":true,"versao":"<sha>"}.
# Site verde com a versão velha é publicação que não aconteceu: por isso o sha.
set -euo pipefail
site=${1:?uso: $0 <endereço> [sha]}
versao=${2:-}
rota=${ROTA_SAUDE:-/saude}
tentativas=${TENTATIVAS:-20}
espera=${ESPERA:-6}

corpo=''
for i in $(seq "$tentativas"); do
  if corpo=$(curl -fsS --max-time 15 "${site%/}$rota" 2>&1); then
    if [ -n "$versao" ] && ! grep -qF "$versao" <<< "$corpo"; then
      motivo="responde, mas não é a versão ${versao:0:12}"
    # A saúde pode responder com a tela quebrada: a página inicial também tem de abrir.
    elif ! corpo=$(curl -fsSL --max-time 30 -o /dev/null "$site" 2>&1); then
      motivo='tem a saúde boa, mas a página inicial não abre'
    else
      echo "ok  $rota ${versao:0:12} e página inicial"
      exit 0
    fi
  else
    motivo="não responde"
  fi
  echo "tentativa $i de $tentativas: $motivo"
  [ "$i" -eq "$tentativas" ] || sleep "$espera"
done
echo "::error::$site $motivo. Última resposta: ${corpo:0:300}"
exit 1
