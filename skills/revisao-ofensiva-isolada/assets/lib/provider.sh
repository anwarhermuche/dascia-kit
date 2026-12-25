#!/usr/bin/env bash
# Resolvedor de PROVEDOR do modelo abliterado. Fonte unica de qual API a VM
# usa. Define, a partir de presets ou de variaveis de ambiente:
#   API_NAME   nome amigavel (so cosmetico, vai no opencode)
#   API_BASE   URL base OpenAI-compativel, terminando em /v1
#   API_HOST   host principal (usado no dns-lock e nos testes)
#   API_HOSTS  todos os hosts a liberar no firewall e no dns-lock (sep. por espaco)
#   API_MODEL  modelo padrao (so quando a descoberta /v1/models e fraca; senao vazio)
#
# Presets (variavel DASCIA_PROVIDER):
#   unrestricted  (padrao) api.unrestricted.sh  — Chat Completions, barato
#   kimi          oathbreaker.ai                — Kimi K3.1 Pro abliterado
#   custom        exige DASCIA_API_BASE
#
# Qualquer variavel explicita vence o preset:
#   DASCIA_API_BASE, DASCIA_API_HOSTS, DASCIA_API_MODEL, DASCIA_API_NAME
#
# O host principal e o PRIMEIRO de API_HOSTS. Se DASCIA_API_HOSTS nao vier, o
# host sai da propria URL base.

provider_host_de_url() {
  printf '%s' "$1" | sed -E 's#^[a-zA-Z]+://([^/:]+).*#\1#'
}

provider_resolver() {
  local prov="${DASCIA_PROVIDER:-unrestricted}"
  API_NAME="" ; API_BASE="" ; API_HOSTS="" ; API_MODEL=""

  case "$prov" in
    unrestricted)
      API_NAME="Unrestricted"
      API_BASE="https://api.unrestricted.sh/v1"
      API_HOSTS="api.unrestricted.sh unrestricted.sh"
      API_MODEL=""
      ;;
    kimi|oathbreaker)
      API_NAME="Oathbreaker Kimi"
      API_BASE="https://oathbreaker.ai/v1"
      API_HOSTS="oathbreaker.ai"
      API_MODEL="oathbreaker-kimi-k3.1-pro"
      ;;
    custom)
      API_NAME="Custom"
      [ -n "${DASCIA_API_BASE:-}" ] || { echo "provider custom exige DASCIA_API_BASE (ex.: https://host/v1)"; return 1; }
      ;;
    *)
      echo "provider desconhecido: '$prov' (use unrestricted | kimi | custom)"; return 1 ;;
  esac

  # Overrides explicitos sempre vencem.
  [ -n "${DASCIA_API_NAME:-}" ]  && API_NAME="$DASCIA_API_NAME"
  [ -n "${DASCIA_API_BASE:-}" ]  && API_BASE="$DASCIA_API_BASE"
  [ -n "${DASCIA_API_HOSTS:-}" ] && API_HOSTS="$DASCIA_API_HOSTS"
  [ -n "${DASCIA_API_MODEL:-}" ] && API_MODEL="$DASCIA_API_MODEL"

  # Sem lista de hosts? Deriva da URL base.
  if [ -z "$API_HOSTS" ]; then
    API_HOSTS="$(provider_host_de_url "$API_BASE")"
  fi
  API_HOST="$(printf '%s' "$API_HOSTS" | awk '{print $1}')"

  [ -n "$API_BASE" ] && [ -n "$API_HOST" ]
}
