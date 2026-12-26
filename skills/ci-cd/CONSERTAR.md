# Consertar a esteira

Primeiro o registro, depois a mudança. `gh run list --limit 20` e `gh run view <id> --log-failed`. Ache a **primeira** linha de erro, não a última. Reproduza na máquina o mesmo comando antes de mexer no workflow: tentar por push é a forma mais lenta de descobrir.

Nunca conserte tirando a barreira: `|| true`, `continue-on-error`, teste pulado, exceção sem data ou `--no-verify`. Se a barreira está errada, corrija a barreira e diga à pessoa.

## Está vermelho

| Sinal | Causa provável | O que fazer |
| --- | --- | --- |
| Passa na máquina, falha no CI | Versão diferente da linguagem, arquivo fora do git, fuso, maiúscula no nome do arquivo, falta de banco | Compare as versões; clone limpo numa pasta nova e rode lá |
| Falha de vez em quando | Teste que depende de tempo, ordem ou rede | Rode 20 vezes seguidas, ache a causa. Repetir até passar esconde defeito de verdade |
| OSV-Scanner acusa sem ninguém ter mexido | Falha nova em pacote velho | Atualize, ou exceção com motivo e data |
| gitleaks acusa teste | Chave inventada | Libere só aquela impressão digital |
| gitleaks acusa chave de verdade | Vazou | Trocar no fornecedor, agora. Depois limpe |
| Trivy acusa a imagem base | Base velha | Atualize a base; `--ignore-unfixed` já tira o que não tem correção |
| "Resource not accessible by integration" | Falta permissão no trabalho | Acrescente só aquela permissão, só naquele trabalho |
| `npm ci` reclama do arquivo de versões | `package.json` mudou sem ele | `npm install` na máquina e commit dos dois |
| Pacote quebrou com `--ignore-scripts` | Ele compila algo na instalação | `npm rebuild <pacote>` só para ele, num passo com comentário |
| Trabalho nem começa | Minutos acabaram, workflow desligado, erro de YAML | Página do Actions e da cobrança; `actionlint` |

## Está verde, mas não subiu

1. Qual versão está no ar? `ci/no-ar.sh <site> <sha>`.
2. A hospedagem recebeu o commit? No Railway, veja as publicações puladas ("Show Skipped") e a parte de armadilhas do [RAILWAY.md](RAILWAY.md).
3. Recebeu e falhou? Registro do build, depois o da migração, depois a rota de saúde.
4. Subiu e responde a versão velha? Cache na frente (CDN, navegador), ou a variável da versão não chega ao app.

Site fora do ar: **volte primeiro**, investigue depois.

## Está lento ou caro

Meça antes: `gh run view <id>` mostra o tempo de cada trabalho. Ataque o maior.

1. Trabalhos independentes em paralelo. Mas o GitHub cobra cada trabalho arredondado para o minuto de cima: em repositório privado, junte os de poucos segundos.
2. Cache das dependências (`cache:` do `setup-node` e parecidos).
3. Cancelar a execução velha do mesmo PR. Só no PR.
4. Dividir os testes em partes, quando passam de uns 10 minutos.
5. Não testar duas vezes o mesmo conteúdo. É ganho real, mas complica: só quando os minutos acabam.
6. Teste pesado (carga, navegador inteiro) toda noite ou à mão, fora do PR.

Alvo: resposta no PR em menos de 10 minutos. Acima disso as pessoas param de esperar e começam a contornar.
