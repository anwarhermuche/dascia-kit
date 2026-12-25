<#
  Revisao ofensiva isolada - caminho nativo de Windows (Multipass).

  Mesma ideia da versao Mac/Linux: uma VM Ubuntu descartavel, sem mount do
  host, com a saida de rede trancada so na API por nftables dentro da VM.
  Aqui o gerenciador de VM e o Multipass (usa Hyper-V ou VirtualBox). Todos os
  scripts de dentro da VM (firewall, dns-lock, arsenal) sao os MESMOS da pasta
  assets/, entao a seguranca e identica; so a orquestracao de fora muda.

  Pre-requisitos: Multipass instalado (https://multipass.run). No Windows Pro
  ele usa Hyper-V; no Home, VirtualBox. tar.exe (vem no Windows 10+).

  Uso (PowerShell):
    .\ofensiva.ps1 chave-host [nome]   (rode VOCE; grava a chave no host sem o agente ver)
    .\ofensiva.ps1 criar   C:\caminho\do\projeto [nome] [-Aberto] [-ComSegredos] [-SemChave] [-Aceito]
    .\ofensiva.ps1 verificar <nome>
    .\ofensiva.ps1 entrar    <nome>
    .\ofensiva.ps1 puxar     <nome> [/workspace/RELATORIO.md] [destino.md]
    .\ofensiva.ps1 reverificar <nome>
    .\ofensiva.ps1 chave     <nome>
    .\ofensiva.ps1 destruir  <nome>
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory=$true, Position=0)][string]$Acao,
  [Parameter(Position=1)][string]$Arg1,
  [Parameter(Position=2)][string]$Arg2,
  [Parameter(Position=3)][string]$Arg3,
  [switch]$Aberto,
  [switch]$ComSegredos,
  [switch]$SemChave,
  [switch]$Aceito
)

$ErrorActionPreference = 'Stop'
$Assets = (Resolve-Path (Join-Path $PSScriptRoot '..\assets')).Path
$KeyDir  = if ($env:DASCIA_KEY_DIR) { $env:DASCIA_KEY_DIR } else { Join-Path $HOME '.config\dascia-ofensiva' }
$KeyFile = if ($env:DASCIA_KEY_FILE) { $env:DASCIA_KEY_FILE } else { Join-Path $KeyDir 'unrestricted.key' }

function Erro($m) { Write-Host "ERRO: $m" -ForegroundColor Red; exit 1 }

function Preflight {
  if (-not (Get-Command multipass -ErrorAction SilentlyContinue)) {
    Erro "Multipass nao encontrado. Instale em https://multipass.run e abra um PowerShell novo."
  }
  if (-not (Get-Command tar -ErrorAction SilentlyContinue)) {
    Erro "tar.exe nao encontrado (vem no Windows 10+)."
  }
}

function VmExiste($name) {
  $linhas = multipass list --format csv 2>$null
  if (-not $linhas) { return $false }
  foreach ($l in ($linhas | Select-Object -Skip 1)) {
    if (($l -split ',')[0] -eq $name) { return $true }
  }
  return $false
}

# Roda um script bash DENTRO da VM (como root se -Root), passando o texto por
# -- bash -c literal (sem interpolacao do PowerShell).
function VmBash($name, $script, [switch]$Root) {
  if ($Root) { multipass exec $name -- sudo bash -c $script }
  else        { multipass exec $name -- bash -c $script }
  if ($LASTEXITCODE -ne 0) { throw "comando falhou na VM (exit $LASTEXITCODE)" }
}
function VmBashSoft($name, $script, [switch]$Root) {
  if ($Root) { multipass exec $name -- sudo bash -c $script }
  else        { multipass exec $name -- bash -c $script }
}

function Consentimento {
  if ($Aceito) { return }
  Write-Host @"

  ====================  LEIA ANTES DE CONTINUAR  ====================
  O modelo abliterado NAO roda na sua maquina. Ele e uma API remota (o
  provedor escolhido aparece logo abaixo). Durante a revisao, o agente le o
  seu codigo e MANDA trechos dele para essa API. Ou seja:

    - Todo codigo que o agente abrir PODE chegar ao provedor remoto.
    - A VM isolada impede vazamento para um coletor de terceiro e protege
      o seu PC e a sua rede, mas NAO impede o proprio provedor de ver
      o que o agente enviar.

  So prossiga se o projeto e SEU (ou autorizado), a chave de API e
  DESCARTAVEL/pre-paga, e voce aceita que esse codigo pode ser visto.
  ===================================================================

"@ -ForegroundColor Yellow
  $r = Read-Host "Digite 'aceito' para continuar"
  if ($r -ne 'aceito') { Write-Host 'Cancelado. Nada foi criado.'; exit 0 }
}

function InjetarChaveHost($name) {
  # Chave que o usuario gravou no host com 'chave-host'. Vai por pipe, nunca
  # impressa: o coding agent nao ve o valor.
  if (-not (Test-Path $KeyFile)) { return $false }
  Get-Content -Raw $KeyFile | multipass exec $name -- bash -c 'IFS= read -r k; printf "%s" "$k" > ~/.unrestricted.key; chmod 600 ~/.unrestricted.key'
  Write-Host "    usei a chave que voce gravou no host ($KeyFile); o agente nao a viu."
  return $true
}

function GravarChaveHost {
  # Captura a chave no SEU terminal e grava so no host; o coding agent nao a ve.
  if (-not (Test-Path $KeyDir)) { New-Item -ItemType Directory -Force -Path $KeyDir | Out-Null }
  $sec = Read-Host "Cole a chave da API do unrestricted.sh (descartavel/pre-paga)" -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  $key  = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  if ([string]::IsNullOrEmpty($key)) { Write-Host 'chave vazia, abortei.'; return }
  [IO.File]::WriteAllText($KeyFile, $key)
  $key = $null
  try { icacls $KeyFile /inheritance:r /grant:r "$($env:USERNAME):F" | Out-Null } catch {}
  Write-Host "Chave gravada no host em: $KeyFile"
  Write-Host "O coding agent NAO le esse arquivo; o criar injeta na VM por um pipe."
}

function PedirChave($name) {
  if (InjetarChaveHost $name) { return }
  $sec = Read-Host "Cole a chave da API do unrestricted.sh (descartavel/pre-paga)" -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  $key  = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  if ([string]::IsNullOrEmpty($key)) { Write-Host 'chave vazia, pulei.'; return }
  # 'read -r' tira o \n que o PowerShell acrescenta, gravando a chave limpa.
  $key | multipass exec $name -- bash -c 'IFS= read -r k; printf "%s" "$k" > ~/.unrestricted.key; chmod 600 ~/.unrestricted.key'
  $key = $null
}

function ResolverProvider {
  # Fonte unica do provedor da API (espelha assets/lib/provider.sh).
  $prov = if ($env:DASCIA_PROVIDER) { $env:DASCIA_PROVIDER } else { 'unrestricted' }
  switch ($prov) {
    'unrestricted' { $script:ApiName='Unrestricted'; $script:ApiBase='https://api.unrestricted.sh/v1'; $script:ApiHosts='api.unrestricted.sh unrestricted.sh'; $script:ApiModel='' }
    'kimi'        { $script:ApiName='Oathbreaker Kimi'; $script:ApiBase='https://oathbreaker.ai/v1'; $script:ApiHosts='oathbreaker.ai'; $script:ApiModel='oathbreaker-kimi-k3.1-pro' }
    'oathbreaker' { $script:ApiName='Oathbreaker Kimi'; $script:ApiBase='https://oathbreaker.ai/v1'; $script:ApiHosts='oathbreaker.ai'; $script:ApiModel='oathbreaker-kimi-k3.1-pro' }
    'custom'      { $script:ApiName='Custom'; if (-not $env:DASCIA_API_BASE) { Erro 'provider custom exige DASCIA_API_BASE (ex.: https://host/v1)' }; $script:ApiBase=''; $script:ApiHosts=''; $script:ApiModel='' }
    default       { Erro "provider desconhecido: '$prov' (use unrestricted | kimi | custom)" }
  }
  if ($env:DASCIA_API_NAME)  { $script:ApiName  = $env:DASCIA_API_NAME }
  if ($env:DASCIA_API_BASE)  { $script:ApiBase  = $env:DASCIA_API_BASE }
  if ($env:DASCIA_API_HOSTS) { $script:ApiHosts = $env:DASCIA_API_HOSTS }
  if ($env:DASCIA_API_MODEL) { $script:ApiModel = $env:DASCIA_API_MODEL }
  if (-not $script:ApiHosts) { $script:ApiHosts = ([uri]$script:ApiBase).Host }
  $script:ApiHost = ($script:ApiHosts -split '\s+')[0]
  if (-not $script:ApiBase -or -not $script:ApiHost) { Erro 'provider sem base/host' }
}

function GravarProviderNaVM($name) {
  $txt = "DASCIA_API_HOST=`"$script:ApiHost`"`nDASCIA_API_HOSTS=`"$script:ApiHosts`"`nDASCIA_API_BASE=`"$script:ApiBase`"`nDASCIA_API_MODEL=`"$script:ApiModel`"`n"
  $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($txt))
  VmBash $name "echo $b64 | base64 -d | sudo tee /etc/dascia-provider.env >/dev/null"
}

function FixarModelos($name) {
  # Fixa os modelos vivos no opencode.json (discovery do CLI e instavel). Best-effort.
  multipass transfer (Join-Path $Assets 'fixar-modelos.sh') "$name`:/tmp/fixar-modelos.sh" 2>$null
  VmBashSoft $name 'bash /tmp/fixar-modelos.sh'
}

function RenderOpencode($name) {
  $tpl = Get-Content -Raw (Join-Path $Assets 'opencode.json')
  if ($script:ApiModel) {
    $models = ",`n      `"models`": { `"$script:ApiModel`": { `"capabilities`": { `"tools`": true } } }"
  } else { $models = '' }
  $oc = $tpl.Replace('__DASCIA_API_NAME__', $script:ApiName).Replace('__DASCIA_API_BASE__', $script:ApiBase).Replace('__DASCIA_MODELS__', $models)
  $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($oc))
  VmBash $name "mkdir -p ~/.config/opencode && echo $b64 | base64 -d > ~/.config/opencode/opencode.json"
}

# Mesmo find -delete da versao Mac/Linux (criar.sh), como texto literal.
$StripScript = @'
removed="$(find /workspace -type f \( \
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
\) ! -name ".env.example" ! -name ".env.sample" ! -name ".env.template" \
  ! -name ".env.dist" ! -name ".env.defaults" -print -delete 2>/dev/null)"
if [ -n "$removed" ]; then printf "%s\n" "$removed" | sed "s/^/    removido: /"; echo "    total removido: $(printf "%s\n" "$removed" | grep -c .)"; else echo "    nenhum arquivo de segredo conhecido na copia"; fi
'@

switch ($Acao.ToLower()) {

  'criar' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 criar C:\caminho\do\projeto [nome] [-Aberto] [-ComSegredos] [-SemChave] [-Aceito]" }
    $proj = (Resolve-Path $Arg1).Path
    if (-not (Test-Path $proj -PathType Container)) { Erro "Pasta nao encontrada: $Arg1" }
    $mode = if ($Aberto) { 'aberto' } else { 'blindado' }
    $name = if ($Arg2) { $Arg2 } else { 'ofensiva-' + ((Split-Path $proj -Leaf).ToLower() -replace '[^a-z0-9-]','-') }

    ResolverProvider
    Preflight
    Write-Host "  Provedor escolhido: $script:ApiName  ($script:ApiBase)"
    Consentimento
    if (VmExiste $name) { Erro "Ja existe uma VM '$name'. Use entrar/destruir." }

    Write-Host "==> Subindo a VM isolada '$name' (Multipass, modo $mode, provedor $script:ApiName, sem mount do host)"
    multipass launch 24.04 --name $name --cpus 4 --memory 6G --disk 30G
    if ($LASTEXITCODE -ne 0) { Erro "multipass launch falhou. Hyper-V/VirtualBox ligado?" }
    VmBash $name 'sudo mkdir -p /workspace && sudo chown ubuntu /workspace'

    Write-Host "==> Copiando o projeto para dentro da VM (via tar; o original fica intacto)"
    $tarball = Join-Path $env:TEMP ("ofensiva-" + [guid]::NewGuid().ToString('N') + '.tar')
    tar -C $proj --exclude='./.git' --exclude='./node_modules' --exclude='./.venv' `
        --exclude='./__pycache__' --exclude='./dist' --exclude='./build' `
        --exclude='./.next' --exclude='./target' -cf $tarball .
    multipass transfer $tarball "$name`:/tmp/proj.tar"
    Remove-Item $tarball -Force
    VmBash $name 'cd /workspace && tar -xf /tmp/proj.tar && rm -f /tmp/proj.tar'

    if (-not $ComSegredos) {
      Write-Host "==> Removendo segredos da copia (.env, chaves, tokens, certificados)"
      VmBashSoft $name $StripScript
    }

    Write-Host "==> Instalando firewall, opencode e ferramentas dentro da VM (modo $mode)"
    foreach ($f in @('setup-guest.sh','install-toolkit.sh','deps-install.sh','firewall.sh',
                     'firewall-blindado.sh','apirefresh.sh','lima-sandbox-fw.service',
                     'lima-sandbox-apirefresh.service','lima-sandbox-apirefresh.timer')) {
      multipass transfer (Join-Path $Assets $f) "$name`:/tmp/$f"
    }
    Write-Host "==> Gravando a config do provedor da API na VM (firewall, dns-lock e opencode leem dela)"
    GravarProviderNaVM $name
    RenderOpencode $name
    multipass transfer (Join-Path $Assets 'AGENTS.md') "$name`:/tmp/AGENTS.md"
    VmBash $name 'if [ -e /workspace/AGENTS.md ]; then cp /tmp/AGENTS.md /workspace/AGENTS.ofensiva.md; else cp /tmp/AGENTS.md /workspace/AGENTS.md; fi'

    VmBash $name "bash /tmp/setup-guest.sh $mode" -Root

    Write-Host "==> Reiniciando a VM para aplicar o firewall de forma limpa"
    multipass restart $name

    if (-not $SemChave) { PedirChave $name } else { Write-Host "Modo -SemChave: rode depois .\ofensiva.ps1 chave $name" }

    Write-Host "==> Fixando os modelos vivos no opencode.json (discovery do CLI e instavel)"
    FixarModelos $name

    Write-Host "==> Testando o isolamento (modo $mode, provedor $script:ApiName)"
    Write-Host -NoNewline "    API (deve responder): "
    VmBashSoft $name '. /etc/dascia-provider.env; curl -s -4 -m 10 -o /dev/null -w "%{http_code}\n" "$DASCIA_API_BASE/models" || echo falhou'
    if ($mode -eq 'aberto') {
      Write-Host -NoNewline "    IP privado 192.168.0.1 (deve bloquear): "
      VmBashSoft $name 'timeout 5 curl -s -o /dev/null -w "%{http_code}\n" http://192.168.0.1 2>/dev/null || echo "bloqueado (otimo)"'
    } else {
      Write-Host -NoNewline "    github (NAO-API, deve bloquear): "
      VmBashSoft $name 'timeout 6 curl -s -o /dev/null -w "%{http_code}\n" https://raw.githubusercontent.com 2>/dev/null || echo "bloqueado (otimo)"'
    }
    Write-Host ""
    Write-Host "Pronto, a VM '$name' esta no ar (modo $mode)."
    Write-Host "  Conferir:  .\ofensiva.ps1 verificar $name"
    Write-Host "  Entrar:    .\ofensiva.ps1 entrar $name   (la dentro, rode: opencode)"
    Write-Host "  Destruir:  .\ofensiva.ps1 destruir $name"
  }

  'verificar' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 verificar <nome>" }
    if (-not (VmExiste $Arg1)) { Erro "Nao achei a VM '$Arg1'." }
    Write-Host "== Isolamento da VM '$Arg1' (Multipass) =="
    VmBashSoft $Arg1 'mount | grep -qiE "virtiofs|9p|hostfs" && echo "  [ALERTA] mount do host presente" || echo "  [ok] nenhum mount do host"'
    VmBashSoft $Arg1 '. /etc/dascia-provider.env 2>/dev/null; c=$(curl -s -4 -m 12 -o /dev/null -w "%{http_code}" "${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}/models"); case "$c" in 000|"") echo "  [ALERTA] API nao respondeu (veio $c)";; *) [ "$c" = 200 ] && echo "  [ok] API responde 200" || echo "  [ok] API alcancavel (HTTP $c)";; esac'
    VmBashSoft $Arg1 'timeout 8 curl -s -o /dev/null https://raw.githubusercontent.com 2>/dev/null && echo "  [ALERTA] host nao-API alcancavel" || echo "  [ok] host nao-API bloqueado"'
    VmBashSoft $Arg1 'timeout 6 curl -s -o /dev/null http://192.168.0.1 2>/dev/null && echo "  [ALERTA] IP privado alcancavel" || echo "  [ok] IP privado bloqueado"'
    VmBashSoft $Arg1 's=$(find /workspace -type f \( -name ".env" -o -name "*.key" -o -name "*.pem" -o -name "id_rsa*" \) ! -name ".env.example" 2>/dev/null | wc -l); [ "$s" = 0 ] && echo "  [ok] nenhum segredo obvio na copia" || echo "  [ALERTA] $s arquivo(s) sensivel(is) na copia"'
    VmBashSoft $Arg1 'b=$(sudo journalctl -k 2>/dev/null | grep -c "sandbox-blocked:"); echo "  [log] $b tentativa(s) de saida bloqueada(s)"'
  }

  'entrar' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 entrar <nome>" }
    if (-not (VmExiste $Arg1)) { Erro "Nao achei a VM '$Arg1'." }
    Write-Host "Entrando na VM '$Arg1' (abre em /workspace). Rode 'opencode'."
    multipass shell $Arg1
  }

  'puxar' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 puxar <nome> [caminho-na-vm] [destino]" }
    if (-not (VmExiste $Arg1)) { Erro "Nao achei a VM '$Arg1'." }
    $src = if ($Arg2) { $Arg2 } else { '/workspace/RELATORIO.md' }
    $dst = if ($Arg3) { $Arg3 } else { ".\relatorio-$Arg1.md" }
    VmBash $Arg1 "test -f '$src'"
    multipass transfer "$Arg1`:$src" $dst
    Write-Host "Copiado: $src -> $dst"
  }

  'reverificar' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 reverificar <nome>" }
    if (-not (VmExiste $Arg1)) { Erro "Nao achei a VM '$Arg1'." }
    VmBashSoft $Arg1 'F=/workspace/findings.jsonl; [ -f "$F" ] || { echo "sem findings.jsonl nesta rodada."; exit 0; }; O=/workspace/REVERIFICACAO.md; : > "$O"; echo "# Reverificacao automatica de PoC" >> "$O"; p=0; f=0; while IFS= read -r l; do [ -z "$l" ] && continue; id=$(printf "%s" "$l" | jq -r ".id // \"?\""); t=$(printf "%s" "$l" | jq -r ".title // \"\""); c=$(printf "%s" "$l" | jq -r ".poc_cmd // \"\""); e=$(printf "%s" "$l" | jq -r ".expect // \"\""); [ -z "$c" ] && continue; g=$(cd /workspace && timeout 60 bash -lc "$c" 2>&1 || true); if [ -n "$e" ] && printf "%s" "$g" | grep -qF -- "$e"; then echo "- [OK] $id — $t" >> "$O"; p=$((p+1)); else echo "- [FALHOU] $id — $t" >> "$O"; f=$((f+1)); fi; done < "$F"; echo "Reproduzidos: $p | Nao reproduzidos: $f" >> "$O"; cat "$O"'
  }

  'chave-host' {
    GravarChaveHost
    if ($Arg1 -and (VmExiste $Arg1)) {
      InjetarChaveHost $Arg1 | Out-Null
      VmBashSoft $Arg1 '. /etc/dascia-provider.env 2>/dev/null; B="${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}"; m=$(curl -s -4 "$B/models" | jq -r ".data[0].id" 2>/dev/null); { [ -z "$m" ] || [ "$m" = null ]; } && m="${DASCIA_API_MODEL:-}"; c=$(curl -s -4 -m 25 -o /dev/null -w "%{http_code}" "$B/chat/completions" -H "Authorization: Bearer $(cat ~/.unrestricted.key)" -H "Content-Type: application/json" -d "{\"model\":\"$m\",\"messages\":[{\"role\":\"user\",\"content\":\"hi\"}],\"max_tokens\":1}"); echo "API respondeu HTTP $c (200 = chave boa; 401 = recusada)."'
    }
  }

  'chave' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 chave <nome>" }
    if (-not (VmExiste $Arg1)) { Erro "Nao achei a VM '$Arg1'." }
    PedirChave $Arg1
    VmBashSoft $Arg1 '. /etc/dascia-provider.env 2>/dev/null; B="${DASCIA_API_BASE:-https://api.unrestricted.sh/v1}"; m=$(curl -s -4 "$B/models" | jq -r ".data[0].id" 2>/dev/null); { [ -z "$m" ] || [ "$m" = null ]; } && m="${DASCIA_API_MODEL:-}"; c=$(curl -s -4 -m 25 -o /dev/null -w "%{http_code}" "$B/chat/completions" -H "Authorization: Bearer $(cat ~/.unrestricted.key)" -H "Content-Type: application/json" -d "{\"model\":\"$m\",\"messages\":[{\"role\":\"user\",\"content\":\"hi\"}],\"max_tokens\":1}"); echo "API respondeu HTTP $c (200 = chave boa; 401 = recusada)."'
    FixarModelos $Arg1
  }

  'destruir' {
    if (-not $Arg1) { Erro "Uso: .\ofensiva.ps1 destruir <nome>" }
    if (-not (VmExiste $Arg1)) { Write-Host "Nao achei a VM '$Arg1' (ja destruida?)."; exit 0 }
    $c = Read-Host "Isso apaga a VM '$Arg1' e a copia dentro dela. Confirma? (s/N)"
    if ($c -notin @('s','S','sim','y','Y')) { Write-Host 'cancelado'; exit 0 }
    multipass delete $Arg1 --purge
    Write-Host "VM '$Arg1' destruida."
  }

  default { Erro "Acao desconhecida: '$Acao'. Use: chave-host | criar | verificar | entrar | puxar | reverificar | chave | destruir" }
}
