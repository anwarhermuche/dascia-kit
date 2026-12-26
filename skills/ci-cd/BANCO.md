# Migração de banco na esteira

Na troca de versão, o código velho e o novo usam o mesmo banco por alguns segundos ou minutos. E voltar a versão **não** volta o banco. Por isso toda migração precisa funcionar com o código que está no ar agora.

**Há uma pasta de migrações, mas nada roda ela?** É comum: alguém aplica o SQL à mão. Mostre isso à pessoa antes de montar a publicação automática, porque o código novo subiria sem a tabela dele. Recomende adotar o migrador que combina com o projeto. Num banco que já existe, a primeira vez exige marcar as migrações antigas como feitas, com cópia do banco antes.

## Expandir e contrair

Mudança que quebra o código velho vira duas ou mais publicações.

| Quero | Publicação 1 | Publicação 2, dias depois |
| --- | --- | --- |
| Trocar o nome de uma coluna | Cria a nova, grava nas duas, copia o que existia | Lê só a nova; numa terceira, apaga a velha |
| Apagar uma coluna | O código para de usar | Apaga |
| Tornar obrigatória | Preenche o que falta, o código sempre grava | Põe a trava |

Apagar coluna ou tabela na mesma publicação que tira o uso dela é o erro mais comum. Na volta, o código velho procura o que não existe mais.

## Regras

1. Migração roda **uma vez, antes de a versão nova receber visitas**: `preDeploy` no Railway, `MIGRAR` no `publicar-app` da VPS. Nunca ao ligar o app, porque duas cópias ligando juntas rodam duas vezes.
2. Falhou, a publicação para e a versão velha continua.
3. Migração publicada não se edita: escreva outra. O `ci/migracoes.sh` barra.
4. No Postgres, ponha `lock_timeout` curto (de 2 a 5 segundos) antes de mudar tabela em uso. Sem isso, a mudança espera na fila e trava todo mundo atrás dela.
5. Índice em tabela grande, com `CREATE INDEX CONCURRENTLY`, fora de transação.
6. Copiar milhões de linhas não é migração: é uma tarefa à parte, em lotes.
7. No CI, rode as migrações num banco vazio, na mesma versão maior da produção. Melhor ainda: monte o banco da `main`, aplique as novas e rode os testes.
8. Com Postgres, o `squawk` lê o SQL e avisa as operações perigosas.

## Cópia de segurança

Cópia antes de cada publicação protege da migração errada, não da perda do servidor. Precisa existir outra, automática e fora da máquina. E cópia que nunca foi restaurada não conta: restaure uma num banco de teste e anote a data em `docs/ci-cd.md`.
