#!/usr/bin/env bash
# Camada de driver: isola o resto da skill de QUAL gerenciador de VM esta
# embaixo. Hoje fala com Lima (Mac e Linux) e Multipass (Linux, Windows via
# WSL/Git-Bash, e fallback). O convidado e sempre Ubuntu 24.04, entao toda a
# seguranca (firewall, dns-lock, limpeza de segredo, arsenal) roda la dentro
# igual, nao importa o driver.
#
# Interface que o resto dos scripts usa (nunca chamam limactl/multipass direto):
#   driver_detectar                 -> escolhe backend, OS e arch (exporta BACKEND, HOST_OS, HOST_ARCH)
#   driver_preflight                -> confere que da para rodar; instala/instrui se faltar
#   vm_existe   NOME                -> 0 se a VM existe
#   vm_criar    NOME CPUS MEM DISK TEMPLATE
#   vm_push_dir SRCDIR NOME DEST    -> copia uma pasta para dentro (sem .git etc.)
#   vm_put      LOCAL  NOME REMOTO  -> copia um arquivo para dentro
#   vm_root     NOME -- cmd...      -> roda como root na VM
#   vm_user     NOME -- cmd...      -> roda como usuario dono de /workspace
#   vm_pull     NOME REMOTO LOCAL   -> copia um arquivo de dentro para fora
#   vm_stop / vm_start / vm_delete  NOME
#   vm_enter    NOME                -> shell interativo em /workspace (faz exec)
#   vm_usuario_convidado            -> ecoa o login do usuario padrao do backend
set -uo pipefail

BACKEND="${DASCIA_BACKEND:-}"
HOST_OS=""
HOST_ARCH=""

driver_detectar() {
  case "$(uname -s 2>/dev/null)" in
    Darwin)                 HOST_OS="mac" ;;
    Linux)                  HOST_OS="linux" ;;
    MINGW*|MSYS*|CYGWIN*)   HOST_OS="windows" ;;
    *)                      HOST_OS="desconhecido" ;;
  esac
  case "$(uname -m 2>/dev/null)" in
    arm64|aarch64) HOST_ARCH="arm64" ;;
    x86_64|amd64)  HOST_ARCH="amd64" ;;
    *)             HOST_ARCH="$(uname -m 2>/dev/null)" ;;
  esac

  if [ -z "$BACKEND" ]; then
    if command -v limactl >/dev/null 2>&1 && { [ "$HOST_OS" = "mac" ] || [ "$HOST_OS" = "linux" ]; }; then
      BACKEND="lima"
    elif command -v multipass >/dev/null 2>&1; then
      BACKEND="multipass"
    elif { [ "$HOST_OS" = "mac" ] || [ "$HOST_OS" = "linux" ]; }; then
      BACKEND="lima"   # vamos tentar instalar no preflight
    else
      BACKEND="multipass"
    fi
  fi
  export BACKEND HOST_OS HOST_ARCH
}

_erro() { echo "ERRO: $*" >&2; exit 1; }

driver_preflight() {
  command -v tar >/dev/null 2>&1 || _erro "preciso do 'tar' no host."

  if [ "$BACKEND" = "lima" ]; then
    if ! command -v limactl >/dev/null 2>&1; then
      if [ "$HOST_OS" = "mac" ] && command -v brew >/dev/null 2>&1; then
        echo "==> Instalando Lima (brew)"; brew install lima || _erro "falhou instalar Lima."
      elif [ "$HOST_OS" = "linux" ]; then
        _erro "Lima ausente. No Linux instale com 'brew install lima' ou baixe o binario de https://lima-vm.io ; ou use Multipass com DASCIA_BACKEND=multipass."
      else
        _erro "Lima ausente e sem brew. Instale o Lima: https://lima-vm.io"
      fi
    fi
    if [ "$HOST_OS" = "linux" ] && ! command -v qemu-system-x86_64 >/dev/null 2>&1 \
         && ! command -v qemu-system-aarch64 >/dev/null 2>&1; then
      echo "aviso: QEMU nao encontrado; no Linux o Lima precisa dele (ex.: apt install qemu-system)." >&2
    fi
  elif [ "$BACKEND" = "multipass" ]; then
    command -v multipass >/dev/null 2>&1 || _erro "Multipass ausente. Instale em https://multipass.run (Windows precisa de Hyper-V ou VirtualBox)."
  else
    _erro "backend desconhecido: '$BACKEND'. Use DASCIA_BACKEND=lima ou =multipass."
  fi
}

driver_vmtype_lima() {   # eco do vmType ideal do Lima por OS/arch
  if [ "$HOST_OS" = "mac" ] && [ "$HOST_ARCH" = "arm64" ]; then echo "vz"; else echo "qemu"; fi
}

vm_usuario_convidado() { [ "$BACKEND" = "multipass" ] && echo "ubuntu" || echo "$(whoami)"; }

vm_existe() {
  local n="$1" lista
  if [ "$BACKEND" = "lima" ]; then
    lista="$(limactl list -q 2>/dev/null)"
  else
    lista="$(multipass list --format csv 2>/dev/null | awk -F, 'NR>1{print $1}')"
  fi
  grep -qx "$n" <<<"$lista"
}

vm_criar() {   # NOME CPUS MEM(GiB) DISK(GiB) TEMPLATE
  local n="$1" cpus="$2" mem="$3" disk="$4" tpl="$5"
  if [ "$BACKEND" = "lima" ]; then
    limactl start --name="$n" --tty=false --vm-type="$(driver_vmtype_lima)" \
      --cpus="$cpus" --memory="$mem" --disk="$disk" "$tpl"
    limactl shell "$n" -- sudo mkdir -p /workspace
    limactl shell "$n" -- sudo chown "$(whoami)" /workspace
  else
    multipass launch 24.04 --name "$n" --cpus "$cpus" --memory "${mem}G" --disk "${disk}G"
    multipass exec "$n" -- sudo mkdir -p /workspace
    multipass exec "$n" -- sudo chown ubuntu /workspace
  fi
}

vm_push_dir() {   # SRCDIR NOME DEST
  local src="$1" n="$2" dest="$3"
  tar -C "$src" \
      --exclude='./.git' --exclude='./node_modules' --exclude='./.venv' \
      --exclude='./__pycache__' --exclude='./.DS_Store' --exclude='./dist' \
      --exclude='./build' --exclude='./.next' --exclude='./target' \
      -cf - . | vm_user "$n" -- tar -C "$dest" -xf -
}

vm_put() {   # LOCAL NOME REMOTO
  local local_f="$1" n="$2" remote="$3"
  if [ "$BACKEND" = "lima" ]; then
    limactl shell "$n" -- bash -c "cat > '$remote'" < "$local_f"
  else
    multipass transfer "$local_f" "$n:$remote"
  fi
}

vm_root() {   # NOME -- cmd...
  local n="$1"; shift; [ "${1:-}" = "--" ] && shift
  if [ "$BACKEND" = "lima" ]; then
    limactl shell "$n" -- sudo "$@"
  else
    multipass exec "$n" -- sudo "$@"
  fi
}

vm_user() {   # NOME -- cmd...
  local n="$1"; shift; [ "${1:-}" = "--" ] && shift
  if [ "$BACKEND" = "lima" ]; then
    limactl shell "$n" -- "$@"
  else
    multipass exec "$n" -- "$@"
  fi
}

vm_pull() {   # NOME REMOTO LOCAL
  local n="$1" remote="$2" local_f="$3"
  if [ "$BACKEND" = "lima" ]; then
    limactl shell "$n" -- cat "$remote" > "$local_f"
  else
    multipass transfer "$n:$remote" "$local_f"
  fi
}

vm_stop()  { [ "$BACKEND" = "lima" ] && limactl stop "$1" || multipass stop "$1"; }
vm_start() { [ "$BACKEND" = "lima" ] && limactl start "$1" || multipass start "$1"; }

vm_delete() {
  local n="$1"
  if [ "$BACKEND" = "lima" ]; then
    limactl stop "$n" 2>/dev/null || true
    limactl delete "$n"
  else
    multipass delete "$n" --purge
  fi
}

vm_enter() {   # shell interativo; o cd /workspace vem do .bashrc plantado no setup
  local n="$1"
  if [ "$BACKEND" = "lima" ]; then
    exec limactl shell --workdir /workspace "$n"
  else
    exec multipass shell "$n"
  fi
}
