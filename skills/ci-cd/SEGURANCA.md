# Segurança da esteira

A esteira guarda a chave da produção e roda código de centenas de desconhecidos (ações e pacotes). Em 2026 vários ataques entraram por aí: invasores mudaram as etiquetas de versão de ações conhecidas, como a do Trivy em março, para apontar para código que roubava segredos. Quem usava a ação presa pelo SHA não foi atingido.

## O que cada barreira faz

| Barreira | O que pega | O que não pega |
| --- | --- | --- |
| gitleaks no histórico | Chave e senha que entraram no código | Segredo sem formato conhecido |
| OSV-Scanner | Versão de pacote com falha **conhecida**, em quase toda linguagem | Pacote envenenado que ninguém descobriu ainda |
| Dependabot com espera | Pacote velho; a espera de 7 dias deixa os outros acharem o veneno | Pacote ruim que passou da espera |
| `npm ci --ignore-scripts` | Veneno que roda na instalação | Veneno que roda quando o app usa o pacote |
| Trivy na imagem | Falha no sistema da imagem base, segredo dentro da imagem | Falha no seu código |
| actionlint e zizmor | Erro e brecha nos próprios workflows | Configuração errada no site do GitHub |
| Token só de leitura, sem segredo no CI | Limita o estrago quando o resto falhou | |

OSV-Scanner e Dependabot não se substituem. O primeiro **barra** a mudança; o segundo **propõe** o conserto.

## Dependabot

- O arquivo `dependabot.yml` cuida das atualizações de versão. Os alertas e as correções de segurança se ligam no repositório: `gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts` e `gh api -X PUT repos/{owner}/{repo}/automated-security-fixes`.
- A espera (`cooldown`) não segura correção de segurança. Sem configurar, o padrão do GitHub é 3 dias; o modelo usa 7.
- Ele não vê os programas do `ci/ferramenta.sh`, nem a versão do zizmor no `ci.yml`. Revise essas uma vez por mês.
- Os PRs dele não recebem os segredos do Actions. Como o CI não usa segredo, passam igual.
- **Não ligue merge automático por padrão.** Se a pessoa quiser, só para correção (`patch`) de dependência de desenvolvimento, com o Portão obrigatório e os testes cobrindo o caminho principal. Versão maior sempre com leitura.
- Repositório privado no plano grátis tem poucos minutos por mês. Se os PRs dele consumirem demais, passe para mensal e agrupe mais.

A espera também existe no gerenciador de pacotes, para o que a pessoa ou um agente instala na mão: `min-release-age` no npm 11, `minimumReleaseAge` no pnpm. Confira o nome e a unidade na documentação da versão do projeto.

## OSV-Scanner

- Varre o arquivo de versões a cada mudança e toda semana, porque falha nova aparece em pacote velho.
- Achou falha: atualize. Sem versão corrigida, veja se o caminho com defeito é alcançado. Só então abra exceção em `osv-scanner.toml`, com `reason` e `ignoreUntil`. Vencida a data, ele volta a reprovar.
- Exceção sem data, ou `|| true` no comando, é o mesmo que não ter a barreira.

## Falso alarme de segredo

Teste costuma ter chave inventada, e o gitleaks barra. Confirme que é inventada, e libere só aquela: a impressão digital que ele mostra vai no `.gitleaksignore`. Não libere a pasta de testes inteira. Rode `gitleaks git --redact .` antes do push para não perder uma volta da esteira.

## Regras ao escrever workflow

- `permissions: contents: read` no topo; o resto, trabalho por trabalho.
- `persist-credentials: false` em todo checkout.
- Título de PR, nome de branch e mensagem de commit são texto de estranho. Entram por `env:`, nunca com `${{ }}` dentro do `run:`.
- `pull_request_target` e `workflow_run` com código do PR dão os segredos a quem abrir um PR. Não use.
- Trabalho que publica não usa cache que um PR possa ter escrito.
- `uses: $/caminho` para ação do próprio repositório. O `./caminho` antigo conta como solto quando se exige SHA.
- `timeout-minutes` em todo trabalho. Um processo preso consome até 6 horas de minutos.
- Runner próprio nunca em repositório público: qualquer PR roda código na sua máquina.

## O que ligar no GitHub (com o sim da pessoa)

1. Token só de leitura por padrão: `gh api -X PUT repos/{owner}/{repo}/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false`.
2. Exigir ação presa por SHA: `gh api -X PUT repos/{owner}/{repo}/actions/permissions -F enabled=true -f allowed_actions=all -F sha_pinning_required=true`. Só depois de a esteira nova estar na `main`, porque isso para os workflows antigos.
3. Regra da `main` (Settings, Rules): exigir PR e o check **Portão**, proibir force push e apagar o branch. Exija só o Portão: o nome dos outros muda.
4. Environment `producao`, aceitando só o branch `main`, com os segredos da publicação dentro dele.
5. Autenticação em duas etapas na conta.

**O plano limita.** Em repositório privado no plano grátis, não há segredo de environment, e a regra da `main` pode não estar disponível. Aprovação manual antes de publicar (required reviewers) em repositório privado só no Enterprise. Confira na documentação e diga à pessoa o que ficou de fora. Sem environment, os segredos vão no repositório e qualquer workflow dele consegue ler: nesse caso, cuide de quem pode dar push.

## Opcionais, quando o risco pede

- Análise do código: CodeQL (grátis em repositório público) ou Semgrep.
- Lista de peças da imagem (SBOM) e certificado de origem (`actions/attest`; em repositório privado pede plano pago). Certificado prova de onde veio, não que é seguro.
- Teste de ponta a ponta no navegador, para os dois ou três caminhos que dão dinheiro.

## Lista de revisão

- [ ] Toda ação presa por SHA de 40 letras, com a versão ao lado
- [ ] Todo programa baixado com soma conferida
- [ ] Token só de leitura no topo; escrita só onde precisa
- [ ] Nenhum `pull_request_target`, nenhum `${{ github.event... }}` dentro de `run:`
- [ ] Nenhum segredo de produção no CI; nenhum no histórico
- [ ] Portão único, que reprova pulado e cancelado
- [ ] Publicação só da `main`, só depois do Portão, uma de cada vez
- [ ] Imagem presa pelo resumo, sem root, sem segredo dentro
- [ ] Falha conhecida barra; exceção tem motivo e data
- [ ] Varredura semanal e Dependabot com espera, incluindo ações e imagens
- [ ] Conferência de fora compara a versão
- [ ] Volta ensaiada, e escrita em `docs/ci-cd.md`
- [ ] Cópia do banco restaurada pelo menos uma vez
