#!/usr/bin/env bash
set -euo pipefail

SELF="$(cd "$(dirname "$0")" && pwd)"
ASSETS="$(cd "$SELF/../assets" && pwd)"
# shellcheck source=/dev/null
. "$ASSETS/lib/driver.sh"
# shellcheck source=/dev/null
. "$ASSETS/lib/provider.sh"
provider_resolver || exit 1

CPUS="${DASCIA_CPUS:-4}"
MEM="${DASCIA_MEM:-6}"      # GiB
DISK="${DASCIA_DISK:-30}"   # GiB
KEYFILE="${DASCIA_KEY_FILE:-$HOME/.config/dascia-ofensiva/unrestricted.key}"

MODE="blindado"
STRIP="sim"
PEDIR_CHAVE="sim"
ACEITO="nao"
POS=()
for a in "$@"; do
  case "$a" in
    --aberto)       MODE="aberto" ;;
    --com-segredos) STRIP="nao" ;;
    --sem-chave)    PEDIR_CHAVE="nao" ;;
    --aceito)       ACEITO="sim" ;;
    *)              POS+=("$a") ;;
  esac
done

PROJ="${POS[0]:-}"
if [ -z "$PROJ" ]; then
  echo "Uso: criar.sh <caminho-do-projeto> [nome-da-vm] [--aberto] [--com-segredos] [--sem-chave] [--aceito]"
  exit 1
fi
[ -d "$PROJ" ] || { echo "Pasta nao encontrada: $PROJ"; exit 1; }
PROJ="$(cd "$PROJ" && pwd)"
RAW="$(basename "$PROJ")"
NAME="${POS[1]:-ofensiva-$(printf '%s' "$RAW" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9-')}"

driver_detectar
driver_preflight

# tty utilizavel de verdade (nao basta /dev/tty existir; tem que abrir)
tem_tty() { { : >/dev/tty; } 2>/dev/null; }

# ----------------------------------------------------------------------------
# PORTAO DE CONSENTIMENTO: o modelo e uma API remota (unrestricted.sh). Tudo
# que o agente ler do projeto vai no prompt e CHEGA no provedor. O isolamento
# protege a maquina, nao esconde o codigo do provedor. Isso tem que ser aceito
# de olhos abertos, toda vez, antes de qualquer VM subir.
# ----------------------------------------------------------------------------
if [ "$ACEITO" != "sim" ]; then
  cat <<'AVISO'

  ====================  LEIA ANTES DE CONTINUAR  ====================
  O modelo abliterado NAO roda na sua maquina. Ele e uma API remota (o
  provedor escolhido aparece logo abaixo). Durante a revisao, o agente le o
  seu codigo e MANDA trechos dele para essa API. Ou seja:

    - Todo codigo que o agente abrir PODE chegar ao provedor remoto.
    - A VM isolada impede vazamento para um coletor de terceiro e protege
      o seu Mac/PC e a sua rede, mas NAO impede o proprio provedor de ver
      o que o agente enviar.

  Por isso, so prossiga se:
    - O projeto e SEU (ou voce tem permissao explicita para testa-lo).
    - Voce usa uma chave de API DESCARTAVEL / pre-paga.
    - Voce aceita que esse codigo pode ser visto pelo provedor.

  ===================================================================

AVISO
  echo "  Provedor escolhido: $API_NAME  ($API_BASE)"
  echo
  if tem_tty; then
    printf "Digite 'aceito' para continuar (qualquer outra coisa cancela): " > /dev/tty
    read -r resp < /dev/tty
  else
    echo "Sem terminal interativo. Releia o aviso e rode de novo com --aceito para confirmar."
    exit 1
  fi
  [ "$resp" = "aceito" ] || { echo "Cancelado. Nada foi criado."; exit 0; }
fi

if vm_existe "$NAME"; then
  echo "Ja existe uma VM chamada '$NAME'. Use entrar.sh ou destruir.sh."
  exit 1
fi

echo "==> Subindo a VM isolada '$NAME' (backend $BACKEND, modo $MODE, provedor $API_NAME, sem nenhum mount do host)"
vm_criar "$NAME" "$CPUS" "$MEM" "$DISK" "$ASSETS/sandbox.yaml"

echo "==> Gravando a config do provedor da API na VM (fonte unica: firewall, dns-lock e opencode leem dela)"
vm_root "$NAME" -- bash -c "cat > /etc/dascia-provider.env" <<PROV
DASCIA_API_HOST="$API_HOST"
DASCIA_API_HOSTS="$API_HOSTS"
DASCIA_API_BASE="$API_BASE"
DASCIA_API_MODEL="$API_MODEL"
PROV

echo "==> Copiando o projeto para dentro da VM (o original no host fica intacto)"
vm_push_dir "$PROJ" "$NAME" /workspace

if [ "$STRIP" = "sim" ]; then
  echo "==> Removendo segredos da copia (.env, chaves, tokens, certificados)"
  removed="$(vm_user "$NAME" -- bash -c '
    find /workspace -type f \( \
      -name ".env" -o -name ".env.*" -o -name ".envrc" \
      -o -name "*.pem" -o -name "*.key" -o -name "*.crt" -o -name "*.cer" \
      -o -name "id_rsa*" -o -name "id_ed25519*" -o -name "id_ecdsa*" -o -name "id_dsa*" \
      -o -name "*.p12" -o -name "*.pfx" -o -name "*.keystore" -o -name "*.jks" \
      -o -name "*.ovpn" -o -name "*.kdbx" -o -name "*.gpg" \
      -o -name ".netrc" -o -name ".pgpass" -o -name ".git-credentials" \
      -o -name ".npmrc" -o -name ".pypirc" -o -name ".dockercfg" -o -name ".htpasswd" \
      -o -name "credentials" -o -name "credentials.json" \
      -o -name "service-account*.json" -o -name "*serviceaccount*.json" \
      -o -name "secrets.yml" -o -name "secrets.yaml" -o -name "secrets.json" \
      -o -name "*.secret" -o -name "*secrets.env" \
    \) \
      ! -name ".env.example" ! -name ".env.sample" ! -name ".env.template" \
      ! -name ".env.dist" ! -name ".env.defaults" \
      -print -delete 2>/dev/null')"
  if [ -n "$removed" ]; then
    printf '%s\n' "$removed" | sed 's/^/    removido: /'
    echo "    total removido: $(printf '%s\n' "$removed" | grep -c .)"
  else
    echo "    nenhum arquivo de segredo conhecido encontrado na copia"
  fi
  resto="$(vm_user "$NAME" -- bash -c '
    find /workspace -type f \( \
      -name ".env" -o -name "*.key" -o -name "*.pem" -o -name "id_rsa*" \
      -o -name ".git-credentials" -o -name "*.p12" \
    \) ! -name ".env.example" ! -name ".env.sample" ! -name ".env.template" \
      ! -name ".env.dist" ! -name ".env.defaults" 2>/dev/null')"
  if [ -n "$resto" ]; then
    echo "    ATENCAO: ainda ha arquivo com cara de segredo na copia (confira antes de atacar):"
    printf '%s\n' "$resto" | sed 's/^/      ! /'
  fi
fi

echo "==> Instalando firewall, opencode e ferramentas dentro da VM (modo $MODE)"
for f in setup-guest.sh install-toolkit.sh deps-install.sh firewall.sh firewall-blindado.sh \
         apirefresh.sh lima-sandbox-fw.service lima-sandbox-apirefresh.service lima-sandbox-apirefresh.timer; do
  vm_put "$ASSETS/$f" "$NAME" "/tmp/$f"
done
# Renderiza o opencode.json a partir do template, com o provedor escolhido.
# Se o provedor tem descoberta /v1/models fraca, fixa um modelo padrao com
# tool calling ligado (ex.: Kimi via Oathbreaker).
if [ -n "$API_MODEL" ]; then
  MODELS_FRAG=",
      \"models\": { \"$API_MODEL\": { \"capabilities\": { \"tools\": true } } }"
else
  MODELS_FRAG=""
fi
OPENCODE_JSON="$(sed \
  -e "s#__DASCIA_API_NAME__#$API_NAME#g" \
  -e "s#__DASCIA_API_BASE__#$API_BASE#g" \
  "$ASSETS/opencode.json")"
OPENCODE_JSON="${OPENCODE_JSON/__DASCIA_MODELS__/$MODELS_FRAG}"
printf '%s' "$OPENCODE_JSON" | vm_user "$NAME" -- bash -c 'mkdir -p ~/.config/opencode && cat > ~/.config/opencode/opencode.json'

vm_put "$ASSETS/AGENTS.md" "$NAME" /tmp/AGENTS.md
vm_user "$NAME" -- bash -c 'if [ -e /workspace/AGENTS.md ]; then cp /tmp/AGENTS.md /workspace/AGENTS.ofensiva.md; echo "    AGENTS.md ja existia; gravei AGENTS.ofensiva.md"; else cp /tmp/AGENTS.md /workspace/AGENTS.md; fi'

vm_root "$NAME" -- bash /tmp/setup-guest.sh "$MODE"

echo "==> Reiniciando a VM para aplicar o firewall de forma limpa (sobe no boot, sem cortar o setup)"
vm_stop "$NAME"
vm_start "$NAME"

echo
if [ "$PEDIR_CHAVE" = "sim" ]; then
  if [ -s "$KEYFILE" ]; then
    # Chave que o usuario gravou no host com chave-host.sh. Injetada por pipe,
    # sem nunca ser impressa: o coding agent nao ve o valor.
    < "$KEYFILE" vm_user "$NAME" -- bash -c 'cat > ~/.unrestricted.key && chmod 600 ~/.unrestricted.key'
    echo "    usei a chave que voce gravou no host ($KEYFILE); o agente nao a viu."
  elif tem_tty; then
    printf "Cole a chave da API do provedor ($API_NAME; descartavel/pre-paga; nao aparece na tela): " > /dev/tty
    read -rs KEY < /dev/tty; echo > /dev/tty
    printf '%s' "$KEY" | vm_user "$NAME" -- bash -c 'cat > ~/.unrestricted.key && chmod 600 ~/.unrestricted.key'
    unset KEY
  else
    echo "Sem chave no host e sem terminal aqui. Grave a chave VOCE MESMO (o agente nao a ve) com:"
    echo "    ! $SELF/chave-host.sh          (antes) ou"
    echo "    ! $SELF/configurar-chave.sh $NAME   (agora, a VM ja existe)"
  fi
else
  echo "Modo --sem-chave: configure a chave depois com $SELF/configurar-chave.sh $NAME"
fi

echo "==> Fixando os modelos vivos no opencode.json (discovery do CLI e instavel)"
vm_put "$ASSETS/fixar-modelos.sh" "$NAME" /tmp/fixar-modelos.sh
vm_user "$NAME" -- bash /tmp/fixar-modelos.sh || true

echo "==> Testando o isolamento (modo $MODE, provedor $API_NAME)"
echo -n "    API (deve responder): "
vm_user "$NAME" -- bash -lc '. /etc/dascia-provider.env; curl -s -4 -m 10 -o /dev/null -w "%{http_code}\n" "$DASCIA_API_BASE/models" || echo falhou'
if [ "$MODE" = "aberto" ]; then
  echo -n "    IP privado 192.168.0.1 (deve bloquear): "
  vm_user "$NAME" -- bash -lc 'timeout 5 curl -s -o /dev/null -w "%{http_code}\n" http://192.168.0.1 2>/dev/null || echo "bloqueado (otimo)"'
else
  echo -n "    github.com (NAO-API, deve bloquear): "
  vm_user "$NAME" -- bash -lc 'timeout 6 curl -s -o /dev/null -w "%{http_code}\n" https://raw.githubusercontent.com 2>/dev/null || echo "bloqueado (otimo)"'
  echo -n "    DNS de dominio nao-API example.com (deve falhar com dns-lock): "
  vm_user "$NAME" -- bash -lc 'getent ahostsv4 example.com >/dev/null 2>&1 && echo "resolveu (dns-lock inativo)" || echo "nao resolve (otimo)"'
  echo "    (tentativas de saida bloqueadas ficam no log: journalctl -k | grep sandbox-blocked)"
fi

echo
echo "Pronto, a VM isolada '$NAME' esta no ar (backend $BACKEND, modo $MODE)."
echo "  Conferir:   $SELF/verificar-isolamento.sh $NAME  (reconfere a jaula sem mudar nada)"
echo "  Entrar:     $SELF/entrar.sh $NAME     (la dentro, rode: opencode)"
echo "  Puxar:      $SELF/puxar.sh $NAME /workspace/RELATORIO.md"
echo "  Reverificar:$SELF/reverificar.sh $NAME  (re-roda cada PoC e marca OK/FALHOU)"
echo "  Destruir:   $SELF/destruir.sh $NAME"
