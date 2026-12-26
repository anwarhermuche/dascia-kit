#!/bin/bash
# Prepara uma VPS Ubuntu ou Debian nova para receber as publicações. Rode uma vez, como root, dentro da pasta que tem
# publicar-app, compose.yaml e Caddyfile já preenchidos:
#   ./preparar.sh "ssh-ed25519 AAAA... esteira"      a chave PÚBLICA da esteira
# Não mexe no seu acesso: desligar a senha do SSH é um passo à parte, no VPS.md, com uma segunda sessão aberta.
set -euo pipefail
chave=${1:?uso: $0 "<chave pública da esteira>"}
[ "$(id -u)" = 0 ] || { echo 'Rode como root.' >&2; exit 1; }
[[ "$chave" =~ ^(ssh-ed25519|ecdsa-sha2-nistp256)\ [A-Za-z0-9+/=]+(\ [A-Za-z0-9@._-]+)?$ ]] || { echo 'Isto não parece uma chave pública.' >&2; exit 1; }
! grep -q PREENCHER publicar-app compose.yaml Caddyfile || { echo 'Ainda há PREENCHER nos arquivos.' >&2; exit 1; }
docker compose version > /dev/null 2>&1 || { echo 'Instale o Docker Engine com o Compose antes (docs.docker.com/engine/install).' >&2; exit 1; }
command -v sudo > /dev/null || { echo 'Instale o sudo antes (apt-get install sudo).' >&2; exit 1; }

install -o root -g root -m 755 publicar-app /usr/local/sbin/publicar-app
install -d -o root -g root -m 700 /opt/app
install -o root -g root -m 600 compose.yaml /opt/app/compose.yaml
install -o root -g root -m 644 Caddyfile /opt/app/Caddyfile
for arquivo in app.env banco.env; do [ -f "/opt/app/$arquivo" ] || install -o root -g root -m 600 /dev/null "/opt/app/$arquivo"; done

# O usuário da esteira não entra no grupo docker (quem está nele manda no servidor inteiro). Ele só pode chamar o publicar-app.
id publicador > /dev/null 2>&1 || useradd --create-home --shell /bin/sh publicador
passwd --lock publicador > /dev/null
printf 'publicador ALL=(root) NOPASSWD: /usr/local/sbin/publicar-app\n' > /etc/sudoers.d/publicador
chmod 440 /etc/sudoers.d/publicador
visudo -cf /etc/sudoers.d/publicador > /dev/null

# A chave é do root, dentro da casa do publicador: quem usa a chave não consegue trocar a regra dela.
casa=$(getent passwd publicador | cut -d: -f6)
install -d -o root -g publicador -m 750 "$casa/.ssh"
# shellcheck disable=SC2016
printf 'restrict,command="sudo /usr/local/sbin/publicar-app \\"$SSH_ORIGINAL_COMMAND\\"" %s\n' "$chave" > "$casa/.ssh/authorized_keys"
chown root:publicador "$casa/.ssh/authorized_keys"
chmod 640 "$casa/.ssh/authorized_keys"
echo 'Pronto. Preencha /opt/app/app.env e /opt/app/banco.env antes da primeira publicação.'
