# Publicar numa VPS

Serve para Hostinger, Hetzner, DigitalOcean, Contabo ou qualquer servidor com Ubuntu ou Debian e Docker. O desenho:

```text
GitHub Actions: Portão verde -> constrói a imagem -> varre -> prova que sobe -> guarda no GHCR -> pega o resumo
        |  ssh, com uma chave que só sabe dizer "publicar" e "voltar"
Servidor: baixa a imagem pelo resumo -> copia o banco -> migra -> sobe a nova ao lado -> ficou saudável? -> troca
        |
GitHub Actions: confere de fora se a versão nova responde -> não respondeu? manda voltar
```

O build nunca acontece no servidor: numa VPS pequena, ele come a memória do site que está no ar. E o servidor não guarda chave do GitHub: o token de baixar a imagem vai junto com o pedido e morre no fim do trabalho.

## Preparar o servidor (uma vez, com o sim da pessoa em cada passo)

Muita coisa aqui pode trancar a pessoa do lado de fora. **Mantenha uma segunda sessão SSH aberta** até o fim e confirme que o painel da hospedagem tem console de emergência.

1. **Atualizações sozinhas**: `apt-get update && apt-get upgrade`, e o pacote `unattended-upgrades` ligado.
2. **Acesso da pessoa por chave**, num usuário dela com sudo. Entre numa sessão nova com a chave **antes** de desligar a senha e o login de root (`PasswordAuthentication no`, `PermitRootLogin no`, `sshd -t`, recarregar o SSH).
3. **Firewall**: só 22, 80 e 443. Prefira o firewall do painel da hospedagem, porque **porta publicada pelo Docker passa por cima do ufw**. Pelo mesmo motivo, só o Caddy tem `ports` no `compose.yaml`; banco e app ficam na rede interna. O endereço dos servidores do GitHub muda sempre, então a porta do SSH fica aberta, protegida pela chave.
4. **Docker Engine com Compose** pelo repositório oficial (docs.docker.com/engine/install).
5. **Memória**: com 2 GB ou menos, crie um arquivo de swap.
6. **DNS** do domínio apontando para o servidor, antes de ligar o Caddy, que pede o certificado sozinho.

Depois, os arquivos de `modelos/vps/`:

1. Preencha `publicar-app` (repositório em minúsculas, dono, comando de migração), `compose.yaml` e `Caddyfile`. Sem banco no servidor, apague o serviço `banco`, o `depends_on` e o volume dele: a cópia antes de publicar é pulada sozinha. Banco fora do servidor precisa da cópia automática do fornecedor.
2. Na máquina da pessoa, crie a chave da esteira, só para isto: `ssh-keygen -t ed25519 -N '' -C esteira -f esteira`.
3. Leve a pasta para o servidor e rode `sudo ./preparar.sh "<conteúdo de esteira.pub>"`.
4. A pessoa preenche `/opt/app/app.env` e `/opt/app/banco.env` direto no servidor.

No GitHub, no environment `producao`: o segredo `VPS_CHAVE` (`gh secret set VPS_CHAVE --env producao < esteira`) e as variáveis `VPS_HOST`, `VPS_PORTA`, `VPS_KNOWN_HOSTS` e `SITE_URL`. O `VPS_KNOWN_HOSTS` é a saída de `ssh-keyscan -p <porta> <host>`, e a impressão digital dela tem de bater com a do servidor (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`, pelo console do painel). Nunca rode o `ssh-keyscan` dentro da esteira nem desligue a conferência: seria aceitar qualquer servidor que respondesse. Apague a chave privada da máquina no fim.

## Por que a chave da esteira é tão limitada

Quem está no grupo `docker` manda no servidor inteiro, como root. Por isso o usuário `publicador` não está nele. A chave dele só roda o `publicar-app`, que confere cada pedaço do pedido e só aceita imagem do repositório fixo. Se a chave vazar, o invasor consegue publicar uma imagem que já está nesse repositório ou voltar a versão. Não consegue abrir um terminal, ler segredo nem trocar o `compose.yaml`.

É também por isso que mudança no `compose.yaml` ou no Caddyfile **não** vai pela esteira: quem controla esses arquivos controla o servidor. Mude à mão, com o acesso da pessoa. Guarde uma cópia no repositório e siga estes passos: copie o arquivo para `/opt/app/` e rode `sudo docker compose --env-file .atual up -d` lá dentro.

## Voltar

- Pelo GitHub: Actions, "Voltar a versão", Run workflow.
- No servidor: `sudo publicar-app voltar`.

As duas usam a imagem anterior, que fica guardada no servidor, então funcionam com o GitHub fora do ar (a segunda). Só há **uma** versão para trás. Voltar duas vezes retorna à atual. O próximo push na `main` publica de novo, então reverta a mudança no git logo em seguida.

Voltar o banco é outra coisa, e perde o que foi gravado desde a cópia. As cópias ficam em `/opt/app/copias`. Só com o sim da pessoa, e restaurando primeiro num banco de teste.

## O que passa a ser da pessoa

Diga isto a quem escolhe VPS: cópia do banco **fora do servidor** todo dia (as do `publicar-app` ficam no mesmo disco), aviso quando o site cai (um serviço de fora que chame a rota de saúde), disco enchendo, atualização do Postgres e do Caddy, e reinício depois de atualizar o sistema.

## Limites do modelo

- Um servidor, um app. Dois apps no mesmo servidor pedem uma pasta, um usuário e um `publicar-app` para cada, e um Caddy só.
- Na troca, o Caddy segura os pedidos por alguns segundos em vez de dar erro. Conexão longa (WebSocket, envio grande) cai e precisa reconectar.
- A versão nova sobe ao lado da velha por alguns segundos antes da troca. App que não pode ter duas cópias ligadas (robô, fila sem trava, bot) precisa de trava no banco. Precisa também de memória para as duas.
- A imagem sai para o mesmo tipo de processador do GitHub (amd64). VPS ARM pede um runner `ubuntu-24.04-arm` nos trabalhos da imagem.

Se a pessoa já usa Coolify, Dokploy ou CapRover, não troque: mantenha o CI e o Portão, desligue a publicação por push da ferramenta e chame o webhook dela depois do Portão, com a conferência de fora no fim.
