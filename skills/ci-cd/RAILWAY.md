# Publicar no Railway

O Railway constrói e publica sozinho a cada push na `main`. A esteira não precisa de chave dele: o CI só diz sim ou não, e o Railway espera. É o caminho recomendado, porque não há segredo de produção no GitHub.

**Primeiro, olhe se o projeto tem `railway.json` ou `railway.toml`.** Se tem, há prazo: leia "Configuração em arquivo" antes de montar.

## Montagem

1. **Ligue o repositório ao serviço** e escolha o branch `main`.
2. **Ligue o "Wait for CI"** nas configurações do serviço. Ele só aparece se existir um workflow que roda em `push` na `main`; o `ci.yml` do modelo roda. Este é o passo que faz o Portão valer. Sem ele, o Railway publica mesmo com o CI vermelho. Se a opção não aparece, a pessoa precisa aceitar as permissões novas do Railway em github.com/settings/installations. Como ela só surge com o workflow na `main`, **a primeira publicação sai sem a trava**: espere o PR da estreia ficar verde, junte, e ligue logo em seguida.
3. **Apague do `ci.yml`** o trabalho `publicar`, e não copie o `publicar-vps.yml`. Sem Dockerfile, apague também o `imagem` e tire o nome dele do `needs` do Portão.
4. **Rota de saúde.** Devolve 200 e a versão, que o Railway entrega ao app em `RAILWAY_GIT_COMMIT_SHA`: `{"ok":true,"versao":"<sha>"}`. Responda 200 só quando o app consegue trabalhar. Se ele confere o domínio de quem chama, libere `healthcheck.railway.app`. O app escuta na porta da variável `PORT`.
5. **Migração no `preDeploy`**, com um tempo máximo nas configurações (o padrão é esperar para sempre). Ela roda num container à parte, sem o volume.
6. **Segredos** nas variáveis do Railway, seladas (sealed), para ninguém ler depois.
7. **Conferência**: `depois-do-deploy.yml`, com as variáveis `SITE_URL` e `AMBIENTE_PRODUCAO` no GitHub (`gh variable set`). O nome do ambiente só se descobre depois da primeira publicação.

## Configuração em arquivo

`railway.json` e `railway.toml` estão aposentados: o Railway **deixa de ler esses arquivos em 1º de janeiro de 2027**, e serviço novo já não aceita. O substituto é o `.railway/railway.ts`, aplicado pela CLI.

Projeto que ainda usa o antigo:

1. `railway config migrate` mostra o que seria escrito, e `railway config migrate --apply` escreve o `.railway/railway.ts`.
2. `railway config migrate cutover` faz o serviço parar de olhar o arquivo antigo. Tem volta: `railway config migrate undo`.
3. `railway config plan` mostra as mudanças. **Leia inteiro**: recurso que falta no arquivo aparece como apagado, e volume apagado é dado perdido.
4. Com o sim da pessoa, `railway config apply`. Só depois apague o `railway.json` do repositório.

Se depois do prazo o serviço passou a ignorar a migração, a rota de saúde ou o comando de início, a causa provável é esta: esses valores viviam no arquivo antigo.

Sem acesso à CLI agora, ponha a rota de saúde e a migração nas configurações do serviço, no painel. Elas valem com ou sem arquivo, mas o `railway.json`, enquanto for lido, passa por cima. Não acrescente nada novo ao arquivo antigo.

Para projeto que nunca teve arquivo, `railway config pull` escreve um com o que está no ar, sem copiar o valor dos segredos. O Railway não lê a pasta `.railway/` ao publicar: mudança nela só vale depois do `apply`. Aplicar pelo GitHub Actions existe (`railwayapp/config`), mas põe uma chave do Railway no GitHub. Para um projeto pequeno, aplicar à mão é mais simples e mais seguro.

## Armadilhas

- **Publicação pulada em silêncio.** CI vermelho faz o Railway pular aquele commit. Se há pastas vigiadas (watch paths) e o commit que conserta o CI não mexe nelas, ele também é pulado, e a versão velha fica no ar com tudo verde. O aviso `deployment_status` não chega, porque não houve publicação. Por isso, depois do merge, rode `ci/no-ar.sh <site> <sha>`. Para publicar o commit atual: Cmd+K no painel e "Deploy Latest Commit", ou `railway redeploy --service <nome> --from-source` nas versões da CLI que têm essa opção (veja `railway redeploy --help`).
- **`redeploy` comum repete a publicação antiga**, com o mesmo código. Não traz commit novo.
- **Cancelar o CI na `main`** pode fazer o Railway pular ou publicar sem uma das conferências. O modelo só cancela em PR.
- **Workflow pulado não segura a publicação.** Não ponha filtro de pastas no workflow que é o Portão.
- **Mais de duas horas de CI**: o Railway desiste daquele commit.
- **Serviço com volume cai por alguns segundos** a cada publicação, mesmo com rota de saúde, porque duas versões não podem usar o mesmo volume.
- **PR vindo de estranho** não deve criar ambiente de teste com segredo de verdade. Nos ambientes de PR, use valores de teste.

## Voltar

No painel, serviço, Deployments, três pontinhos na publicação boa, Rollback. Volta a imagem e as variáveis daquele momento, não o banco. Publicação mais velha que o prazo de guarda do plano não tem o botão. O próximo push na `main` publica de novo, então reverta a mudança no git logo em seguida.

## Quando publicar pelo Actions

Só se o "Wait for CI" não serve, por exemplo num monorepo com regra própria de ordem. Aí é `railway up --ci --service <nome>` com um **token de projeto** (vale para um ambiente só) no environment `producao`, a CLI presa numa versão, e a publicação automática do Railway desligada. Note que o `--ci` termina quando o build acaba, antes de o app responder: a conferência de fora continua obrigatória.
