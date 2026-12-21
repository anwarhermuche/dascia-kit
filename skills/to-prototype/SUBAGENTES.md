# Construir em paralelo com subagentes

O orquestrador (você) monta a base sozinho e depois despacha um subagente (ou um worker do Orca) por parte do produto, ao mesmo tempo, dentro do limite de agentes em paralelo desta máquina. Cada subagente constrói as telas da sua parte em cima da base pronta. No fim, você junta as partes, escreve os roteiros que cruzam partes e faz a revisão. Num CRM de 161 histórias, sete partes em paralelo levaram o protótipo de horas para o tempo da parte mais lenta.

## Antes de despachar (a base precisa estar pronta)

1. `js/config.js`, `js/dados.js`, `js/regras.js` e **todo** o `js/servico.js`. As partes não inventam casos de uso; quando falta um, propõem.
2. `css/app.css` com o bloco TEMA na identidade do projeto, e `js/casca.js` com a logo, o menu completo (com bloqueios e contagens), o usuário de cada persona e os perfis da entrada.
3. Para cada parte: `js/telas/<parte>.js`, `css/<parte>.css` e `js/cobertura/<parte>.js` criados (podem ter só um comentário) e já ligados no `index.html`, na ordem certa.
4. Todas as rotas fixadas no inventário, com a parte dona de cada uma.
5. As lacunas que você já registrou, em `js/cobertura.js`, para ninguém repetir.
6. O verificador passando na base: `verificar.mjs <destino> --sem-cliques` sem erros (avisos de telas que ainda não existem são normais).

## Como dividir

Divida por **área do produto**, não por persona: uma parte é um conjunto de telas que mexem no mesmo assunto (pedidos, agenda, cadastro e acesso, configurações, integrações, relatórios, celular). Telas da mesma área usadas por várias personas ficam na mesma parte e são registradas com `UI.registrar('/rota', {...}, ['persona1', 'persona2'])`. Mire em 4 a 8 partes, cada uma com 10 a 30 histórias. Uma parte pequena demais custa mais em leitura da base do que economiza. Spec que cabe em umas 8 telas não precisa de subagentes.

Despache as partes em segundo plano, para rodarem juntas.

**Quantos ao mesmo tempo.** Use o limite "Agentes em paralelo" da seção DascIA Kit das suas instruções. Se houver mais partes do que o limite, rode em ondas. Com o Orca em uso, cada parte é um worker supervisionado do Orca (`orca orchestration worker-start --spec "<pedido da parte>" --worktree current --agent <agente>`), na mesma pasta quando as partes mexem em arquivos separados. Sem Orca, use os subagentes do seu agente, em segundo plano. Se o seu agente não tem subagentes, faça as partes você mesmo, uma depois da outra, na mesma ordem.

Aqui as partes sempre mexem em arquivos separados (os da seção "Seus arquivos" do briefing), então todas rodam na mesma pasta do protótipo. O pedido da parte, abaixo, é a spec do worker ou a mensagem do subagente, sem mudar nada. Como ele tem várias linhas, no Orca salve cada pedido num arquivo na pasta temporária e passe com `--spec-file <arquivo>` no lugar de `--spec`.

Enquanto elas trabalham, escreva os roteiros que cruzam partes (`js/roteiros.js`) e os cenários globais (`js/cenarios.js`) com os textos de botão que você fixou no briefing.

Se um subagente ou worker cair (erro de rede, de API), **retome o mesmo** com uma mensagem pedindo para continuar de onde parou (no Orca, `orca orchestration send --to dispatch:<dispatch_id>`). Não comece outro do zero: ele perderia o que já leu e escreveu.

## Briefing comum

Escreva um arquivo `brief-comum.md` na pasta temporária, preenchendo os campos entre `<...>`, e mande cada subagente ou worker ler esse arquivo antes do pedido da parte dele.

```markdown
# Briefing comum: protótipo "<nome do produto>"

Você vai construir UMA PARTE de um protótipo navegável em HTML, CSS e JS puros (abre com duplo clique, file://,
sem servidor, sem build, sem CDN, sem internet). Ele mostra a spec inteira funcionando para o cliente clicar.
Outras partes estão sendo construídas ao mesmo tempo. A base (dados, regras, casos de uso, casca visual) está
pronta e é compartilhada. Ele precisa parecer um produto de verdade, moderno, no nível de um app de 2026.

Pasta do protótipo: `<destino absoluto>`

## Leia antes de escrever (nesta ordem, com a ferramenta de leitura de arquivos do seu agente)
1. `<pasta da skill>/KIT.md` inteiro: API do kit, casca do produto (UI.app, menu, celular, entrada, gaveta), atributos,
   armadilhas do file://.
2. A spec: `<caminho>` (as histórias da sua parte e as decisões que tocam o assunto).
3. O glossário: `<caminho do CONTEXT.md>`. Use os termos exatos em todo título, botão, rótulo e mensagem; respeite os "evitar".
4. `js/comum.js` (biblioteca de tela) e `js/casca.js` (menu e usuários): você vai usar muito.
5. `js/servico.js`: os casos de uso que mudam o estado (cada um devolve { ok, ... } ou { ok: false, erro, mensagem, erros? }).
6. `js/regras.js` e `js/dados.js`: regras puras e o mundo inicial, com os identificadores previsíveis (<liste os ids que os roteiros usam>).
7. `css/app.css`: tokens e componentes prontos. Use-os antes de criar classes.
8. Só se o produto for app de celular: `<pasta da skill>/MOBILE.md` inteiro (padrões nativos e regras de UX com evidência)
   e a seção "App de celular" do KIT.md.

## Quem é quem
| prefixo | persona | quem é | o que pode |
|---|---|---|---|
<uma linha por persona>
Relógio simulado: <data e hora>, se houver.

Decida o que mostrar pelas Permissões reais (Regras), nunca pelo nome da persona: se a permissão mudar, a tela muda.

## Regras de ouro
1. A spec manda. Nada além dela; o que faltar vira lacuna (pergunta + decisão).
2. Um mundo só. Toda mudança de estado passa pelo Servico; as ações só leem o formulário, chamam o Servico, guardam o
   erro em UI.ui(ctx, '<parte>') ou navegam, e dão um Proto.toast de sucesso.
3. Nada morto. Todo botão tem data-acao, data-ir ou data-fora="motivo", ou é submit de um <form data-acao>.
4. Todo estado alcançável: vazio, erro, sem permissão, limite, integração fora do ar viram cenário ou aparecem nos dados.
5. O invisível fica visível: efeitos fora da tela vão para Proto.bastidor (o Servico já registra os dele).
6. file://: scripts clássicos, sem import, fetch, CDN, alert/confirm/prompt, nem new Date() para "agora" (Proto.agora()).

## Visual (obrigatório)
- Toda tela usa a casca: UI.app(ctx, { ativo, titulo, subtitulo, migalhas, acoes, conteudo, faixa, faixaExtra, larga })
  no computador e UI.appCelular(ctx, {...}) nas telas de celular. Telas de trabalho importantes ganham faixa: true.
- Componentes do kit antes de qualquer classe nova: .btn (pílula), .btn-primario, .btn-sucesso, .btn-perigo, .btn-sutil,
  .btn-pequeno, .btn-icone, .campo, .form-linha, .switch, .canal, .cartao, .grade-2/3/4, .dl, .metrica, .tabela-wrap + .tabela,
  .lista, .selo-*, .chip, UI.abas (seletor de pílula), .aviso-*, UI.vazio, UI.modal.
- Ar: 14 a 16px dentro de cada bloco, 10 a 12px entre blocos, 16 a 24px entre seções. Nada colado.
- Uma ação dominante por tela. Números e nomes importantes na fonte de título (var(--fonte-display)).
- Cores só pelos tokens (var(--marca), --luz, --apoio, --ink-*, estados). Nada de azul de SaaS, cor solta ou emoji como ícone
  (use UI.icone; a lista está em UI.ICONES).
- Classes novas só em css/<parte>.css, com o prefixo <px>-. Não edite css/app.css.
- Simulações (o que acontece fora do produto: integração, colega, falha) vão em <div class="proto-controles"> dentro da
  tela; a casca leva o bloco para a gaveta "Simulação" sozinha.

## App de celular (apague esta seção se o produto não for app)
- Toda tela usa UI.appCelular(ctx, {...}) com a função de abas compartilhada `<nome da função em js/casca.js>`.
  Telas das abas com tituloGrande: true; telas de dentro com voltar e voltarRotulo (o nome da tela anterior).
- A ação principal vai no `rodape` (presa embaixo, na zona do polegar), com .btn-grande. Uma ação dominante por tela.
- Modal vira UI.folha; confirmação vira UI.folhaAcoes; remover algo recuperável usa UI.toastDesfazer.
  Permissão do sistema: explicação do app primeiro, UI.dialogoSistema depois, e um caminho para quem recusa.
- Listas com UI.listaCel (a linha inteira é o alvo). Nada de tabela larga, hover ou menu lateral.
- Cor nunca sozinha: toda nota, situação ou risco tem texto ou ícone junto.
- Estados de celular da sua área: sem internet (UI.online(ctx)), carregando (UI.esqueleto), vazio, erro, permissão negada.
- Zere os avisos de UX de celular do verificador (alvo, letra, campo, contraste, abas, ícone sem nome) e passe a lista
  de conferência do fim do MOBILE.md nas fotos de 390.

## Seus arquivos
Você só cria e edita: `js/telas/<parte>.js`, `css/<parte>.css`, `js/cobertura/<parte>.js`. Não edite proto/, index.html,
config, dados, regras, servico, comum, casca, app.css, cenarios, roteiros, cobertura.js nem arquivos de outra parte.
- Precisa de um caso de uso novo? Escreva no TOPO do seu arquivo de telas, com `// PROPOSTA servico:` acima, como
  `Servico.nomeNovo = function (estado, ...) { ... }`. O orquestrador move depois.
- Prefixe ações (`<parte>:nome`), cenários, roteiros e classes CSS com o nome da parte.

## Cobertura, cenários, roteiros e lacunas
- Para cada história da sua lista, sem pular nenhuma, em js/cobertura/<parte>.js:
  COBERTURA.push([42, 'texto exato', { tela: ['/persona/rota/:id'], link: '/persona/rota/ID-REAL', como: 'frase de como demonstrar' }]);
  status 'parcial' ou 'fora' exigem motivo. História técnica sem superfície fica 'fora'; não invente tela.
- Cenários (no seu arquivo de telas) para os estados especiais da sua área que os dados normais não mostram.
- Um ou dois roteiros do fluxo principal da sua área, terminando com passos { ver: 'texto' }.
- Lacunas: Proto.lacuna('Pergunta? Decisão.', { onde, impacto: 'alto' quando muda o produto }). Não repita as do orquestrador.
- NÃO mude os textos de botão listados no seu pedido como "textos congelados": os roteiros do orquestrador clicam neles.

## Verificar (até zerar os erros da sua parte)
Rode no terminal, fora da sandbox do agente se o seu agente tiver uma, senão o Chrome sem janela não abre:
  node <pasta da skill>/scripts/verificar.mjs <destino> --so /<prefixo> --fotos <pasta-temporária>/<parte>
Um --so por prefixo das suas rotas. Erros que dependem de outra parte ainda em construção são esperados: liste e siga.
Abra as fotos PNG e olhe, no computador e no celular, e corrija numa leva: texto cortado, coisa colada, contraste ruim,
tela vazia demais ou cheia demais, rolagem lateral no celular, algo que não parece produto.

## Relatório final (curto)
1. Rotas feitas e o que cada uma mostra. 2. Propostas de Servico. 3. Cenários e roteiros (ids).
4. Lacunas (as de impacto alto por extenso). 5. Problemas conhecidos. 6. Textos exatos dos botões e links principais.
```

## Pedido de cada parte

```markdown
Leia `<pasta temporária>/brief-comum.md` inteiro e siga. Sua parte: **<nome>** (prefixo de ações e classes `<px>`).
Arquivos seus: js/telas/<parte>.js, css/<parte>.css, js/cobertura/<parte>.js.
Rotas (todas suas, já fixadas): <lista de rotas com a persona e uma linha do que cada uma mostra>.
Histórias: <números e textos exatos>.
Casos de uso do Servico que você vai usar: <nomes>.
Textos congelados (os roteiros clicam neles): <"Confirmar consulta", "Salvar">.
Estados especiais que precisam de cenário: <lista>.
Ligações com outras partes: <links que sua tela faz para rotas de outra parte, e vice-versa>.
```

## Depois que as partes voltam

1. Mova cada `// PROPOSTA servico:` para o `js/servico.js` e apague do arquivo da parte. Junte propostas iguais.
2. Una as lacunas que dizem a mesma coisa.
3. Rode o verificador completo (`--sem-cliques` primeiro, para os roteiros; depois com cliques, por prefixo, que é mais rápido em paralelo) e corrija até zerar os erros.
4. Faça a revisão visual da seção 7 do SKILL.md. Uma leva de correções, no máximo mais uma rodada.

## Notas por agente

- **Claude Code:** dispare os subagentes de uma onda numa mensagem só, em segundo plano, para rodarem juntos. Um subagente que caiu é retomado com o SendMessage. No briefing, a seção Verificar pode dizer que rodar fora da sandbox é usar `dangerouslyDisableSandbox: true` no Bash.
