---
name: ci-cd
description: Monta, revisa e conserta a esteira de CI/CD de um projeto no GitHub Actions, com testes, busca de segredos, OSV-Scanner, Dependabot, varredura da imagem, publicação no Railway ou numa VPS (Hostinger, Hetzner, DigitalOcean), conferência da versão no ar e volta para a anterior. Use quando a pessoa digitar /ci-cd ou $ci-cd, pedir "monta o CI/CD", "esteira de deploy", "pipeline", "GitHub Actions", "deploy automático", "publica sozinho quando eu der push", "configura o Dependabot" ou "osv-scanner", quando o CI estiver quebrado, lento ou caro, quando um deploy não subir ou for pulado, ou quando outra skill do kit notar que o projeto não tem esteira.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: original DascIA, a partir de esteiras em produção e da documentação oficial do GitHub, do Railway, do Docker e do OSV-Scanner
---

# CI/CD: da mudança ao ar

A esteira responde a três perguntas, sempre nesta ordem: **esta mudança é boa?** (CI), **o que subiu é o que foi testado?** (publicação) e **está no ar de verdade, e como volto se não estiver?** (conferência). Esteira que não responde às três está incompleta, mesmo verde.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Regras que não se negociam

1. **Publica só o que passou.** Existe um único trabalho final, o Portão, que reprova se qualquer outro falhar, for pulado ou for cancelado. A publicação depende dele.
2. **A imagem que sobe é a que foi provada**, presa pelo resumo (`sha256:...`), nunca por `latest`. Quando a hospedagem constrói de novo a partir do commit (Railway, Vercel), a imagem não é a mesma: aí quem segura é o commit provado, as versões presas e a rota de saúde da própria hospedagem.
3. **Nada de fora entra solto.** Ação presa pelo SHA do commit, com a versão no comentário. Programa baixado preso pela versão e pela soma. Dependência instalada pelo arquivo de versões, sem scripts de instalação quando o projeto permite.
4. **O mínimo de poder.** O token começa só lendo, e cada trabalho pede o que precisa. O CI não conhece segredo de produção. Nada de `pull_request_target`.
5. **Migração compatível com a versão velha**, porque as duas convivem durante a troca e a volta não desfaz o banco. Leia [BANCO.md](BANCO.md) se o projeto tem banco.
6. **No ar é a versão certa respondendo.** A rota de saúde devolve o sha do commit, e a conferência compara. Site respondendo com a versão velha é publicação que não aconteceu.
7. **Voltar é um passo ensaiado**, não um plano.
8. **Do tamanho do projeto.** Comece pelo menor conjunto que cumpre as regras acima. Etapa que ninguém lê, ou que falha à toa, ensina a pessoa a ignorar o vermelho.

## O que só acontece com o sim da pessoa

Mostre o que vai fazer e espere o sim antes de: publicar em produção, mudar configuração do repositório no GitHub ou da hospedagem, entrar numa VPS, criar ou trocar segredo, juntar um PR. Um sim para "montar a esteira" vale para os arquivos num branch, não para isso.

Segredo nunca passa pela conversa. Para guardar um, dê à pessoa o comando que pergunta o valor na hora (`gh secret set VPS_CHAVE --env producao < arquivo`, ou `gh secret set NOME`, que abre a pergunta). Achou um segredo no código ou no histórico? Diga arquivo, linha e tipo, sem copiar o valor, e peça para **trocar a chave no fornecedor**: apagar do código não resolve.

Qual conta do GitHub e do git usar é o que as instruções da pessoa ou do projeto dizem. Confira antes do primeiro push.

## Escolha o caminho

- Não há esteira, ou há só pedaços: **Montar**, abaixo.
- Há esteira e a pessoa quer saber se é boa: **Revisar**, abaixo.
- CI vermelho, lento, caro, ou publicação que não chegou: [CONSERTAR.md](CONSERTAR.md).

## Montar

### 1. Olhe o projeto

Descubra sozinho, sem perguntar: linguagem e versão, gerenciador de pacotes e arquivo de versões, comandos de lint, tipos, teste e build que **existem e passam hoje** (rode cada um), Dockerfile, banco e pasta de migrações, rota de saúde, workflows atuais, branch principal, repositório público ou privado, plano do GitHub, onde publica hoje (`.railway/`, `railway.json`, `vercel.json`, `wrangler.toml`, `Procfile`, `compose.yaml`, documentação).

Comando que já falha hoje não entra na esteira escondido nem com "ignorar erro". Conserte antes, se for pequeno, ou mostre à pessoa.

### 2. Decida com a pessoa

Uma pergunta por vez, com a sua recomendação, e só o que o projeto não responde:

- **Onde publica.** Railway para quem não quer cuidar de servidor. VPS para quem já tem uma ou quer custo fixo, sabendo que atualização, cópia do banco e segurança do servidor passam a ser dela. Se já publica num lugar, fique nele.
- **Quando publica.** Recomende: todo merge na `main` publica sozinho. Um ambiente de homologação só vale quando há gente usando o produto e uma mudança errada custa caro.
- **PR ou push direto na `main`.** Recomende PR quando há mais de uma pessoa ou agentes em paralelo. Sozinho, push direto funciona, porque o Portão segura a publicação do mesmo jeito.

### 3. Copie e adapte os modelos

Os arquivos de [modelos/](modelos) foram escritos para Node com Docker. Copie, adapte à linguagem e preencha todo `PREENCHER`. Sem Dockerfile, apague o trabalho `imagem` e tire o nome dele do `needs` do Portão. Num projeto que já tem workflows, some ao que existe, sem apagar o que a pessoa fez.

| Modelo | Vai para | Quando |
| --- | --- | --- |
| `github/workflows/ci.yml` | `.github/workflows/` | Sempre |
| `github/dependabot.yml` | `.github/` | Sempre |
| `github/actionlint.yaml` | `.github/` | Algum workflow usa `uses: $/...` (imagem ou VPS) |
| `osv-scanner.toml` | raiz | Sempre |
| `ci/ferramenta.sh`, `ci/no-ar.sh` | `ci/` | Sempre |
| `ci/migracoes.sh` | `ci/` | Tem banco com migrações |
| `github/actions/imagem/`, `Dockerfile`, `dockerignore` | `.github/actions/`, raiz | Publica por imagem (toda VPS, e Railway com Dockerfile) |
| `railway/railway.ts`, `github/workflows/depois-do-deploy.yml` | `.railway/`, `.github/workflows/` | Railway: leia [RAILWAY.md](RAILWAY.md) |
| `vps/*`, `github/workflows/publicar-vps.yml`, `voltar-vps.yml` | servidor, `.github/workflows/` | VPS: leia [VPS.md](VPS.md) |

A versão da linguagem fica num arquivo só (`.node-version`, `.python-version`), que o CI e a produção leem. **Criar esse arquivo pode mudar a versão da produção**: descubra qual roda lá hoje e use a mesma. Se não der para saber, avise a pessoa.

Noutra hospedagem (Vercel, Cloudflare, AWS, Fly), o CI e as regras são os mesmos. Muda a publicação: procure na documentação oficial como ela espera o CI, confere a saúde e volta a versão, e prefira entrar por OIDC a guardar chave fixa. No GitLab, vale a mesma ordem em `.gitlab-ci.yml`; os modelos daqui são só do GitHub.

Antes de escrever, confira a versão atual de cada ação e ferramenta, porque os modelos envelhecem. O SHA certo é o do commit da versão, vindo do repositório oficial: `git ls-remote https://github.com/<dono>/<ação> 'refs/tags/<versão>*'` (com duas linhas, vale a que termina em `^{}`). Nunca escreva um SHA de memória.

O porquê de cada barreira, e o que ligar no GitHub, está em [SEGURANCA.md](SEGURANCA.md). Leia antes de tirar ou afrouxar qualquer uma.

### 4. Prove

Esteira só está pronta quando você **viu** cada coisa acontecer. Verde na primeira vez não prova que ela sabe ficar vermelha.

1. Na máquina: `actionlint`, `uvx zizmor --offline .github`, `shellcheck ci/*.sh`, `gitleaks git --redact .`, o OSV-Scanner, e o app respondendo na rota de saúde com `ci/no-ar.sh` (pela imagem, se houver).
2. Num PR: tudo verde. A estreia da esteira é por PR mesmo para quem vai usar push direto depois.
3. No mesmo PR, um commit com um teste quebrado de propósito: o Portão fica vermelho. Desfaça.
4. Publicação de verdade, com o sim da pessoa: `ci/no-ar.sh <site> <sha>` acha a versão nova.
5. A volta: com o sim, volte para a versão anterior, confira e publique de novo. Se a pessoa não quiser agora, diga com todas as letras que a volta não foi ensaiada.

### 5. Escreva como usar

Crie `docs/ci-cd.md`, de uma página, para alguém que nunca viu o projeto: o que roda e quando, como publicar, como saber se subiu, **como voltar**, onde ficam os segredos (só os nomes), o que fazer quando cada etapa falha. Nas instruções do projeto (`CLAUDE.md` ou `AGENTS.md`), uma linha apontando para ele.

## Revisar

Leia os workflows, as configurações do GitHub e da hospedagem que você alcança, e as últimas 20 execuções (`gh run list`). Compare com as regras do começo e com a lista do fim de [SEGURANCA.md](SEGURANCA.md). Responda com o que está bom, o que falta em ordem de risco, e o que você mudaria primeiro. Cada falta diz o que acontece se ficar assim, com um exemplo concreto. Só mude depois do sim.

Para uma revisão de segurança a fundo da esteira ou do código, passe para a skill `security-audit` (`../security-audit/SKILL.md`).

## Fechar

Diga o que foi criado, o que você viu funcionar e o que não foi testado, sem misturar os dois. Liste o que só a pessoa pode fazer (segredo, configuração, DNS), com o comando ou o lugar exato de cada item. Diga como voltar a versão, em uma linha.
