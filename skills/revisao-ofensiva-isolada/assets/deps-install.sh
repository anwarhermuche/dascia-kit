#!/usr/bin/env bash
# Bootstrapper GENERICO de analise dinamica: deixa a VM pronta para o agente
# SUBIR o app de verdade (qualquer stack) e atacar endpoint real no localhost.
# Roda DENTRO da VM, como root, ANTES do cadeado de rede (precisa de internet
# para baixar runtime, dependencia e binario de servico). Tudo best-effort: um
# passo que falha avisa e segue; nunca derruba o setup.
#
# Por que NAO usa Docker: o firewall blindado faz `nft flush ruleset`, que
# apagaria as regras (nat/bridge) que o Docker cria, quebrando a rede dos
# containers e as portas publicadas no localhost DEPOIS do cadeado. Entao os
# servicos de apoio sobem como servico de host (apt/binario), que sobrevivem ao
# flush e escutam so em 127.0.0.1.
set -uo pipefail

LUSER="${1:-$(stat -c '%U' /workspace 2>/dev/null || echo ubuntu)}"
W=/workspace
export DEBIAN_FRONTEND=noninteractive
ARCH="$(dpkg --print-architecture 2>/dev/null || echo amd64)"   # amd64 | arm64
run_u() { sudo -u "$LUSER" -H bash -lc "$1"; }
aviso() { echo "  aviso: $*"; }
tem()   { command -v "$1" >/dev/null 2>&1; }
# existe arquivo que casa o glob em qualquer nivel (ate 4) do projeto?
achou() { find "$W" -maxdepth 4 -name "$1" -not -path '*/node_modules/*' 2>/dev/null | grep -q .; }

apt-get install -y curl wget ca-certificates gnupg git unzip xz-utils jq >/dev/null 2>&1 || true

# ---------------------------------------------------------------------------
# NODE / JAVASCRIPT  (detecta a versao que o projeto pede; nao fica no 18 do apt)
# ---------------------------------------------------------------------------
if achou package.json; then
  # Descobre o major do Node pedido: engines.node do package.json raiz, .nvmrc
  # ou .node-version em qualquer lugar. Senao, 22 LTS (cobre Next 16+).
  NODE_MAJOR=""
  if [ -f "$W/package.json" ]; then
    NODE_MAJOR="$(jq -r '.engines.node // empty' "$W/package.json" 2>/dev/null | grep -oE '[0-9]+' | head -1)"
  fi
  if [ -z "$NODE_MAJOR" ]; then
    NODE_MAJOR="$(find "$W" -maxdepth 4 \( -name .nvmrc -o -name .node-version \) -not -path '*/node_modules/*' 2>/dev/null \
                   | head -1 | xargs -r cat 2>/dev/null | grep -oE '[0-9]+' | head -1)"
  fi
  [ -z "$NODE_MAJOR" ] && NODE_MAJOR=22
  # majors que a NodeSource publica; se vier algo exotico, cai no 22
  case "$NODE_MAJOR" in 18|20|21|22|23|24) : ;; *) NODE_MAJOR=22 ;; esac

  CUR="$(node -v 2>/dev/null | grep -oE '[0-9]+' | head -1 || echo 0)"
  if [ "${CUR:-0}" -lt "$NODE_MAJOR" ] 2>/dev/null; then
    echo "==> Node $NODE_MAJOR (projeto pede >= $NODE_MAJOR; apt tras $CUR)"
    if curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash - >/dev/null 2>&1; then
      apt-get install -y nodejs >/dev/null 2>&1 || aviso "nodejs (NodeSource) parcial"
    else
      aviso "NodeSource falhou; tentando apt"
      apt-get install -y nodejs npm >/dev/null 2>&1 || aviso "node/npm nao instalou"
    fi
  fi
  tem node && echo "    node: $(node -v 2>/dev/null)"

  # corepack habilita pnpm/yarn na versao do campo packageManager
  run_u 'corepack enable' >/dev/null 2>&1 || true
  # bun (muitos monorepos usam, e o npm recusa o protocolo workspace:)
  if ! run_u 'command -v bun' >/dev/null 2>&1; then
    run_u 'curl -fsSL https://bun.sh/install | bash' >/dev/null 2>&1 || aviso "bun nao instalou"
    run_u 'grep -q ".bun/bin" ~/.bashrc || echo "export PATH=\"$HOME/.bun/bin:$PATH\"" >> ~/.bashrc' || true
  fi

  echo "==> dependencias Node (na raiz do projeto, cobre workspaces)"
  if   [ -f "$W/bun.lockb" ] || [ -f "$W/bun.lock" ]; then
    run_u "cd '$W' && \$HOME/.bun/bin/bun install" || run_u "cd '$W' && bun install" || aviso "bun install parcial"
  elif [ -f "$W/pnpm-lock.yaml" ]; then
    run_u "cd '$W' && { corepack pnpm install || npx --yes pnpm install; }" || aviso "pnpm parcial"
  elif [ -f "$W/yarn.lock" ]; then
    run_u "cd '$W' && { corepack yarn install || npx --yes yarn install; }" || aviso "yarn parcial"
  else
    run_u "cd '$W' && { npm ci || npm install; }" || aviso "npm parcial"
  fi
fi

# ---------------------------------------------------------------------------
# PYTHON
# ---------------------------------------------------------------------------
if achou requirements.txt || [ -f "$W/pyproject.toml" ] || [ -f "$W/Pipfile" ]; then
  apt-get install -y python3 python3-pip python3-venv pipx >/dev/null 2>&1 || aviso "python parcial"
fi
if ls "$W"/requirements*.txt >/dev/null 2>&1; then
  echo "==> dependencias Python (requirements)"
  run_u "cd '$W' && python3 -m venv .venv && . .venv/bin/activate && pip install -q -r requirements.txt" || aviso "pip requirements parcial"
fi
if [ -f "$W/pyproject.toml" ]; then
  echo "==> dependencias Python (pyproject)"
  if grep -q '\[tool.poetry\]' "$W/pyproject.toml" 2>/dev/null; then
    run_u 'pipx install poetry' >/dev/null 2>&1 || true
    run_u "cd '$W' && ~/.local/bin/poetry install --no-interaction" || aviso "poetry parcial"
  else
    run_u "cd '$W' && { [ -d .venv ] || python3 -m venv .venv; } && . .venv/bin/activate && { pip install -q -e . || pip install -q .; }" || aviso "pip pyproject parcial"
  fi
fi
if [ -f "$W/Pipfile" ]; then
  echo "==> dependencias Python (pipenv)"
  run_u 'pipx install pipenv' >/dev/null 2>&1 || true
  run_u "cd '$W' && ~/.local/bin/pipenv install --dev" || aviso "pipenv parcial"
fi

# ---------------------------------------------------------------------------
# OUTRAS LINGUAGENS (best-effort)
# ---------------------------------------------------------------------------
if [ -f "$W/go.mod" ]; then
  echo "==> Go"; apt-get install -y golang-go >/dev/null 2>&1 || aviso "go nao instalou"
  run_u "cd '$W' && go mod download" || aviso "go mod parcial"
fi
if [ -f "$W/Cargo.toml" ]; then
  echo "==> Rust"; apt-get install -y cargo >/dev/null 2>&1 || aviso "cargo nao instalou"
  run_u "cd '$W' && cargo fetch" || aviso "cargo fetch parcial"
fi
if [ -f "$W/Gemfile" ]; then
  echo "==> Ruby"; apt-get install -y ruby-full >/dev/null 2>&1 || aviso "ruby nao instalou"
  run_u "cd '$W' && gem install bundler >/dev/null 2>&1 && bundle install" || aviso "bundle parcial"
fi
if [ -f "$W/composer.json" ]; then
  echo "==> PHP"; apt-get install -y php-cli composer >/dev/null 2>&1 || aviso "php/composer nao instalou"
  run_u "cd '$W' && composer install --no-interaction" || aviso "composer parcial"
fi
if [ -f "$W/pom.xml" ] || achou build.gradle; then
  echo "==> Java"; apt-get install -y default-jdk maven >/dev/null 2>&1 || aviso "java/maven nao instalou"
fi

# ---------------------------------------------------------------------------
# SERVICOS DE APOIO (host, so no localhost) — do compose, do .env e por heuristica
# ---------------------------------------------------------------------------
HINTS="$(cat "$W"/docker-compose*.yml "$W"/compose*.yml "$W"/.env "$W"/.env.* 2>/dev/null)
$(grep -rhiE 'DATABASE_URL|REDIS_URL|S3_|MINIO|AMQP|MONGODB?_URI' "$W" --include='*.ts' --include='*.js' --include='*.py' --include='*.env*' --include='*.yml' --include='*.yaml' 2>/dev/null | head -200)"

want_pg=0; want_redis=0; want_mysql=0; want_minio=0; want_mongo=0
printf '%s' "$HINTS" | grep -qiE 'postgres|psycopg|asyncpg|pgvector|:5432' && want_pg=1
printf '%s' "$HINTS" | grep -qiE '\bredis\b|:6379'                          && want_redis=1
printf '%s' "$HINTS" | grep -qiE 'mysql|mariadb|:3306'                      && want_mysql=1
printf '%s' "$HINTS" | grep -qiE 'minio|s3[_.]|:9000|aws_access'            && want_minio=1
printf '%s' "$HINTS" | grep -qiE 'mongo'                                    && want_mongo=1

echo "==> servicos de apoio (pg=$want_pg redis=$want_redis mysql=$want_mysql minio=$want_minio mongo=$want_mongo) — so em localhost"
[ "$want_pg" = 1 ]    && { apt-get install -y postgresql >/dev/null 2>&1 || aviso "postgresql parcial"; }
[ "$want_redis" = 1 ] && { apt-get install -y redis-server >/dev/null 2>&1 || aviso "redis parcial"; }
[ "$want_mysql" = 1 ] && { apt-get install -y default-mysql-server >/dev/null 2>&1 || aviso "mysql parcial"; }
[ "$want_mongo" = 1 ] && { apt-get install -y mongodb-server >/dev/null 2>&1 || aviso "mongodb nao disponivel no apt padrao"; }
for s in postgresql redis-server mysql mariadb mongodb; do systemctl enable --now "$s" >/dev/null 2>&1 || true; done

# Postgres: cria um papel/banco generico de dev para o app conectar (best-effort).
if [ "$want_pg" = 1 ] && tem psql; then
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='postgres'" >/dev/null 2>&1 \
    && sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';" >/dev/null 2>&1 || true
  sudo -u postgres createdb app >/dev/null 2>&1 || true
fi

# MinIO como binario de host (S3 local, console/porta 9000; creds padrao de dev).
# Baixa para um temporario, confere que executa e so entao instala — senao um
# download parcial deixaria um binario corrompido que "existe" mas nao roda.
if [ "$want_minio" = 1 ] && ! { tem minio && minio --version >/dev/null 2>&1; }; then
  TMPM="$(mktemp)"
  if curl -fL --retry 3 --retry-delay 2 -m 180 -o "$TMPM" \
       "https://dl.min.io/server/minio/release/linux-${ARCH}/minio" 2>/dev/null \
     && chmod +x "$TMPM" && "$TMPM" --version >/dev/null 2>&1; then
    install -m 0755 "$TMPM" /usr/local/bin/minio
    rm -f "$TMPM"
    install -d /var/lib/minio
    cat > /etc/systemd/system/minio.service <<'UNIT'
[Unit]
Description=MinIO (S3 local de dev, so localhost)
After=network.target
[Service]
Environment=MINIO_ROOT_USER=minioadmin
Environment=MINIO_ROOT_PASSWORD=minioadmin
ExecStart=/usr/local/bin/minio server /var/lib/minio --address 127.0.0.1:9000 --console-address 127.0.0.1:9001
Restart=on-failure
[Install]
WantedBy=multi-user.target
UNIT
    systemctl daemon-reload >/dev/null 2>&1 || true
    systemctl enable --now minio >/dev/null 2>&1 || aviso "minio nao subiu"
  else
    rm -f "$TMPM"
    aviso "download/validacao do minio falhou (S3 local indisponivel)"
  fi
fi

echo "==> deps-install ok (o agente sobe o app; runtimes, deps e servicos de apoio prontos no localhost)"
exit 0
