# Kit do protótipo: referência

O kit fica em `kit/` dentro desta skill. Copie a pasta inteira para o destino e escreva só dentro de `css/`, `js/` e `assets/`. Nunca edite `proto/`. Leia os arquivos-modelo com a ferramenta de leitura de arquivos do seu agente: em alguns ambientes o `cat` esconde comentários e eles parecem vazios.

O kit já traz a **casca de um produto moderno**: menu lateral de vidro que flutua sobre o trabalho (com o produto inteiro, contagens ao vivo e cadeado no que o Papel não alcança), barra do topo de vidro, cabeçalho com faixa da marca, botões e selos em pílula, abas em seletor deslizante, cartões e tabelas macios, casca de app de celular (barra de status, navegação, abas, folhas, câmera, janela do sistema, push e sem rede), uma entrada com cartões "Entrar como" e as ferramentas do protótipo escondidas num chip discreto. Um protótipo novo já abre bonito; o trabalho é trocar o TEMA pela identidade do projeto e escrever as telas da spec dentro dessa casca.

## Estrutura

```
prototipos/<slug>/
  index.html            casca; liste cada arquivo de js/ e css/ na ordem certa
  README.md             como abrir, cobertura, lacunas (escrito na entrega)
  proto/proto.js        kit: roteador, estado, barra, mapa, bastidores, roteiros (não edite)
  proto/proto.css       kit: estilos com prefixo proto- (não edite)
  css/app.css           casca de vidro e componentes; troque só o bloco TEMA (cores e fontes do projeto)
  css/<parte>.css       classes de uma parte, com o prefixo dela
  js/config.js          Proto.config e Proto.persona (inclui a persona "entrada")
  js/dados.js           DADOS: o mundo inicial, com o vocabulário do glossário, e ui: { layout: {} }
  js/regras.js          Regras: funções puras da spec (cálculo, validação, permissão)
  js/servico.js         Servico: casos de uso que mudam o estado, usados por todas as personas
  js/comum.js           UI: biblioteca de tela do kit (casca, celular, entrada, gaveta, pedaços, ícones, formatação)
  js/casca.js           UI.configurar: logo, menu do produto, usuário de cada persona, perfis da entrada
  js/telas/entrar.js    a entrada: painel da marca e cartões "Entrar como" (e o login, se a spec tiver)
  js/telas/<parte>.js   as telas e as ações de uma parte do produto
  js/cobertura/_inicio.js e js/cobertura/<parte>.js   as histórias de cada parte (COBERTURA.push)
  js/cenarios.js        Proto.cenario globais
  js/roteiros.js        Proto.roteiro que cruzam partes e personas
  js/cobertura.js       registra a COBERTURA de todas as partes e as lacunas do orquestrador
  assets/               logos, ilustrações, imagens e fontes locais (assets/fonts)
```

Ordem dos scripts no `index.html`: proto, config, dados, regras, servico, comum, casca, telas (entrar primeiro), `cobertura/_inicio.js`, `cobertura/<parte>.js`, cenarios, roteiros, cobertura, e por último `<script>Proto.iniciar();</script>`. Cada parte tem a sua linha em telas, em CSS e em cobertura, criadas na base antes de despachar os subagentes.

## Camadas

`Regras` só calcula: recebe dados, devolve dados, não muda nada. `Servico` executa os casos de uso da spec (marcar, cancelar, aprovar, trocar, rotina periódica): muda o estado usando as Regras, registra os efeitos com `Proto.bastidor` e devolve `{ ok: true, ... }` ou `{ ok: false, erro, mensagem }`. As ações das telas são finas: leem o formulário, chamam o `Servico`, guardam o erro em `estado.ui` ou navegam. Quando duas personas fazem a mesma coisa, elas chamam a mesma função do `Servico`; é isso que faz o protótipo ser um mundo só.

## API

| Chamada | Para quê |
|---|---|
| `Proto.config({ nome, descricao, inicio, simulado, agora, passosRelogio, aoAvancarRelogio, estadoInicial, celular })` | `celular: true` quando o produto é um app de celular (toda tela abre no quadro de celular); nome do produto, tela inicial (padrão `/_mapa`), lista do que é simulado (aparece no Mapa), relógio simulado em ISO, botões de avançar o relógio em minutos (padrão `[60, 1440]`), função que roda as rotinas quando o relógio anda, função que devolve o estado inicial (o kit copia) |
| `Proto.persona(id, { nome, inicio, descricao })` | um ator da spec e a primeira tela que ele vê |
| `Proto.tela(caminho, { titulo, persona, celular, render, depois })` | uma tela; `caminho` aceita parâmetros como `/admin/calls/:id` |
| `Proto.acao(nome, fn)` | o que acontece num clique, envio de formulário ou mudança de campo |
| `Proto.ir(caminho)` | navega dentro de uma ação |
| `Proto.bastidor(tipo, { titulo, para, corpo, avisar })` | registra um efeito fora da tela (e-mail, convite, webhook, notificação, rotina); vários na mesma ação viram um aviso só |
| `Proto.toast(html, tipo, ms)` | aviso rápido na tela; `tipo` é `ok`, `erro` ou `info`; `ms` muda quanto tempo ele fica (aviso com ação pede 10 s) |
| `Proto.agora()` / `Proto.definirAgora(iso)` / `Proto.avancarRelogio(min)` | relógio simulado; use sempre `Proto.agora()` no lugar de `new Date()` |
| `Proto.esc(texto)` | escapa texto para HTML |
| `Proto.avatar(nome, tamanho)` | `src` de um avatar SVG com as iniciais, para quem não tem foto |
| `Proto.salvar()` / `Proto.redesenhar()` | para mudanças fora de uma ação (dentro de `setTimeout`): `redesenhar` salva e desenha de novo |
| `Proto.cenario(id, { nome, descricao, inicio, aplicar })` | estado especial a um clique; `aplicar(estado)` muda o estado recém reiniciado e pode chamar o `Servico` (durante `aplicar` e `estadoInicial`, `Proto.bastidor` não registra nada); `inicio` é uma rota ou `function (estado) { return rota; }` |
| `Proto.silenciar(fn)` | roda `fn` sem registrar nada nos Bastidores |
| `Proto.roteiro(id, { nome, descricao, cenario, passos })` | fluxo de ponta a ponta que o Mapa reproduz sozinho e o verificador testa |
| `Proto.historia(id, texto, { tela, link, como, cenario, roteiro, status, motivo })` | liga uma história da spec a uma ou mais telas (`tela` aceita lista); `status` é `coberta`, `parcial` ou `fora` (os dois últimos exigem `motivo`) |
| `Proto.lacuna(texto, { onde, impacto })` | registra uma pergunta que a spec não respondia e a decisão tomada; `impacto: 'alto'` sobe para o topo do Mapa |

Telas internas que o kit já traz: `/_mapa` (roteiros, personas, telas, cenários, cobertura e lacunas) e `/_bastidores` (tudo o que foi registrado com `Proto.bastidor`).


## Casca do produto (js/comum.js e js/casca.js)

### Tema

No topo de `css/app.css`, o bloco TEMA tem sete cores e as fontes: `--marca` (campo: item ativo, botão primário, faixa), `--marca-clara` (topo dos degradês), `--luz` (vivo, ok, foco), `--luz-forte` (a luz com 4,5:1 sobre branco, para texto), `--apoio` (o escolhido, o primário dentro da faixa), `--apoio-texto`, `--sobre-marca` (texto sobre a marca), `--fonte` e `--fonte-display`. Tudo o mais deriva delas com `color-mix`: fundo de luz ambiente, vidro, linhas, sombras, estados. Use as cores e a logo do projeto quando existirem. Sem identidade, crie uma direção visual própria para o projeto (paleta, tipografia, formas; a casca do kit pode e deve mudar de cara em `css/app.css`), nunca a aparência padrão do kit nem a de outro protótipo do usuário; logo e imagens saem do Codex quando ele está disponível (`IMAGENS.md`). Fontes locais em `assets/fonts` com `@font-face` no topo do `app.css`.

### UI.configurar (em js/casca.js)

| Chave | Para quê |
|---|---|
| `produto`, `tag` | nome do produto (vira palavra-marca sem logo) e selo curto ao lado da logo |
| `logo`, `logoClaro`, `marcaMini` | logo para fundo claro, para o painel escuro da entrada e o ícone do menu recolhido |
| `frase` | frase do painel da entrada (aceita `<strong>`) |
| `menu(ctx)` | `[{ nome, itens: [{ id, rotulo, icone, href, n, tom, selo, bloqueado }] }]` |
| `usuario(ctx)` | `{ nome, papel }` da persona da tela, ou `null` |
| `perfis` | `{ personaId: { nome, papel, descricao } }` para os cartões "Entrar como" |
| `relogio` | os mesmos minutos de `passosRelogio`, para o chip do protótipo |
| `notificacoes(ctx)`, `abrirNotificacao(ctx, id)`, `lerTodas(ctx)` | sino com a lista; sem `notificacoes`, sem sino |
| `rede`, `textoSemRede`, `aoMudarRede(ctx, online)` | app de celular: liga "Tirar a internet do celular" no menu do protótipo, o texto do aviso de sem rede e o que roda quando o sinal cai ou volta |
| `coresAvatar`, `inicio(ctx)`, `sair`, `semPerfil`, `fuso`, `moeda` | ajustes finos |

**Menu:** mostre o produto inteiro para todas as personas. Item que o Papel não alcança vai com `bloqueado: 'Pede a Permissão "X". O seu Papel não tem.'`: aparece apagado, com cadeado, e o clique explica. `n` é uma contagem ao vivo calculada pelas Regras (pendências, novos, atrasados); `tom: 'vivo'` ou `'alerta'` colore a contagem. `selo: 'fase 2'` marca o que chega depois. O `id` do item é o `ativo` que a tela passa para `UI.app`. Decida o que mostrar pelas Permissões reais, nunca pelo nome da persona.

### Rotas por persona

As telas de cada persona começam com o id dela: `/gestor/pedidos`, `/vendedor/fila`. `UI.prefixo(ctx)` diz em que persona a tela está, `UI.rota(ctx, '/pedidos/P-1')` monta um link dentro da mesma persona, `UI.registrar('/pedidos/:id', { titulo, render }, ['gestor', 'admin'])` cria a mesma tela em várias personas, e `UI.ui(ctx, 'pedidos')` guarda o estado de interface da parte separado por persona (modal, aba, erro, rascunho).

### Telas

| Chamada | O que desenha |
|---|---|
| `UI.app(ctx, { ativo, titulo, subtitulo, migalhas, acoes, conteudo, faixa, faixaExtra, seloTitulo, larga, cabecalhoFixo, semTitulo })` | menu lateral, barra do topo (migalhas, Simulação, chip do protótipo, sino), cabeçalho e conteúdo. `faixa: true` faz o cabeçalho virar o painel da marca com luz própria; use nas telas de trabalho principais e ponha os números ao vivo em `faixaExtra`. `cabecalhoFixo` prende o cabeçalho no topo (ficha de um registro com ações). `larga` usa a largura toda (quadros, fichas com duas colunas) |
| `UI.appCelular(ctx, { titulo, voltar, acoes, conteudo, rodape, abas, ... })` | a casca de uma tela de app de celular, para telas `celular: true`; veja "App de celular" abaixo |
| `UI.acessoPagina({ titulo, subtitulo, conteudo, depois, lado })` | página de entrada: painel da marca e painel de vidro |
| `UI.perfisDemo(titulo, texto)` | cartões "Entrar como", um por persona (menos `semPerfil`) |
| `UI.naoEncontrado(ctx, texto)`, `UI.semPermissao(ctx, texto)` | estados de erro dentro da casca |

Pedaços: `UI.selo(texto, tom, icone)` (tons `verde`, `apoio` ou `bege`, `cinza`, `alerta`, `perigo`, `azul`, `destaque`), `UI.seloFase(texto)`, `UI.avatar(nome, tamanho)`, `UI.vazio(titulo, texto, acaoHtml)`, `UI.alerta(tipo, html)`, `UI.erro(msg)`, `UI.erroGeral(msg)`, `UI.abas(itens)`, `UI.modal({ titulo, corpo, rodape, fechar, fecharDados, largura })`, `UI.icone(nome, tamanho)` (lista em `UI.ICONES`). Formatação: `UI.dinheiro(centavos)`, `UI.dinheiroCurto`, `UI.numero`, `UI.data`, `UI.dataCurta`, `UI.dataLonga`, `UI.hora`, `UI.dataHora`, `UI.dataHoraCompleta`, `UI.duracao(min)`, `UI.relativo(iso)`, `UI.telefone`, `UI.plural`, `UI.primeiroNome`, `UI.agora()`.

Classes prontas em `app.css`: `.btn` (pílula) com `.btn-primario`, `.btn-sucesso`, `.btn-perigo`, `.btn-perigo-cheio`, `.btn-sutil`, `.btn-pequeno`, `.btn-grande`, `.btn-bloco`, `.btn-link`, `.btn-icone`; `.campo`, `.form-linha`, `.form-acoes`, `.com-prefixo`, `.check`, `.switch`, `.canal` (escolha em pílula); `.cartao`, `.grade-2/3/4`, `.pilha`, `.dl`, `.metrica`; `.tabela-wrap` + `.tabela`, `.lista`; `.selo-*`, `.chip`, `.dono`; `.aviso-*`, `.vazio`; `.modal-*`. Ações comuns já registradas (não registre de novo): `ui:barra`, `ui:sino`, `ui:ler-notificacoes`, `ui:abrir-notificacao`, `ui:fechar` (`data-parte`), `ui:sair`, `ui:entrar-como`, `ui:sem-acesso`, `ui:simulacao`, `ui:proto-menu`, `ui:proto-persona`, `ui:proto-relogio`, `ui:proto-reiniciar`.

### App de celular (iOS e Android)

Quando o produto é um app de celular, ligue `Proto.config({ celular: true })`: toda tela do produto abre no quadro de celular (390 x 844), com barra de status, recorte da câmera e indicador de início desenhados. Telas que não são do app (uma ferramenta interna web, um formulário público) recebem `celular: false` e usam `UI.app`. No celular de verdade (até 500px de largura) o quadro some, o app ocupa a tela toda e respeita as áreas seguras do aparelho. As regras de UX com evidência que estas peças seguem estão no `MOBILE.md`.

| Chamada | O que desenha |
|---|---|
| `UI.appCelular(ctx, { titulo, tituloGrande, subtitulo, voltar, voltarRotulo, esquerda, acoes, conteudo, rodape, abas, marca, semTopo, escura })` | barra de status, barra de navegação (voltar com o nome da tela anterior, título, ações), conteúdo, `rodape` com a ação principal presa embaixo (zona do polegar; aceita uma linha curta de texto acima do botão, como o que será cobrado e quando) e a barra de abas (`abas: [{ rotulo, icone, href, ativo, n }]`, no máximo 5, sempre com rótulo). `tituloGrande` para as telas das abas. `semTopo` + `escura` para câmera e telas cheias. `marca` pinta o topo com a cor da marca |
| `UI.acessoCelular(ctx, { titulo, subtitulo, conteudo, depois, imagem })` | a entrada do app no aparelho: marca, frase, login da spec (se houver) e `UI.perfisDemo()` |
| `UI.folha({ titulo, corpo, rodape, fechar, fecharDados, alta })` | folha que sobe de baixo; é o modal do celular. Guarde a folha aberta em `UI.ui(ctx, parte)` e acrescente no fim do conteúdo |
| `UI.folhaAcoes({ titulo, mensagem, acoes: [{ rotulo, acao, dados, perigo }], cancelar, fechar, fecharDados })` | folha de ações, no lugar de `confirm()` |
| `UI.dialogoSistema({ titulo, texto, botoes: [{ rotulo, acao, dados, destaque }] })` | janela do sistema operacional, simulada: permissão de câmera, notificações, localização, compra na loja. Sempre depois de uma explicação do próprio app |
| `UI.camera({ modo, dica, lido, fechar, disparo, extra })` | visor da câmera simulado (`modo`: `codigo`, `rotulo` ou `livre`); `lido: true` pinta a moldura com o verde de sucesso do sistema e um check, em qualquer tema; `extra` leva os caminhos sem câmera ("Digitar código", "Buscar pelo nome"); a leitura simulada vai num `proto-controles` |
| `UI.push(estado, { titulo, texto, link })` | notificação push no topo do aparelho; tocar abre o `link`. Chame numa ação, rotina do relógio ou cenário, e registre o envio com `Proto.bastidor('push', ...)` no Servico |
| `UI.online(ctx ou estado)` | `false` quando o protótipo tirou a internet do celular. Com `UI.configurar({ rede: true })`, o menu do protótipo ganha "Tirar a internet do celular", a tela mostra o aviso de sem rede e `aoMudarRede(ctx, online)` roda quando o sinal cai ou volta (sincronize a fila pelo Servico ali) |
| `UI.listaCel(linhas, titulo)` | lista em que a linha inteira é o alvo (56px): `[{ titulo, texto, href ou acao, dados, esquerda, direita, perigo }]` |
| `UI.segmentado(itens)` | 2 a 4 visões da mesma tela: `[{ rotulo, href ou acao, dados, ativo }]` |
| `UI.quantidade({ valor, min, max, acao, dados, rotulo })` | menos e mais com 44px; a ação recebe `ctx.dados.delta` (-1 ou 1) |
| `UI.esqueleto(linhas)` | carregamento no formato do que vai aparecer, para esperas de 1 a 10 segundos |
| `UI.passos(atual, total)` | barra e "Passo 2 de 4" de um fluxo em etapas |
| `UI.toastDesfazer(texto, acao, dados)` | aviso com "Desfazer"; prefira a uma confirmação antes de remover algo que se recupera |

Dentro de `.cel`, os componentes do kit (`.btn`, campos, `.check`, `.switch`, `.canal`, `.cartao`, grades) já ganham o tamanho do dedo: alvos de 44px, campos de 48px com letra de 16px (o iPhone dá zoom em campos menores), texto de 16px e grades numa coluna. Use `.btn-grande` no `rodape`. Os avisos rápidos (`Proto.toast`) aparecem embaixo, dentro do aparelho. As ferramentas do protótipo ficam no recorte da câmera (no quadro) ou numa alça fina na borda esquerda (no celular de verdade, com as simulações dentro do menu), nunca na barra do app. Folhas e push só animam quando aparecem, não a cada toque dentro deles.

Para testar no celular de verdade, sirva a pasta na rede local (`python3 -m http.server 8765 --bind 0.0.0.0` dentro do destino) e abra `http://<ip-do-computador>:8765/index.html` no aparelho, na mesma rede Wi-Fi. No iPhone, "Adicionar à Tela de Início" abre o protótipo sem a barra do navegador.

### Ferramentas do protótipo, discretas

O protótipo abre na entrada (`/entrar`), não no Mapa. A barra do kit some nas telas do produto e só aparece no Mapa e nos Bastidores. No produto, o chip "Protótipo · dados fictícios" no topo troca de persona, anda o relógio, abre os Bastidores, as simulações da tela e o Mapa, e reinicia os dados. O botão "Simulação", com a contagem, só aparece quando a tela tem blocos `proto-controles`.

### Ritmo visual

Ar antes de densidade: 14 a 16px dentro de cada bloco, 10 a 12px entre blocos, 16 a 24px entre seções. Uma ação dominante por tela. Nomes e números importantes em `var(--fonte-display)`, com algarismos tabulares (`.num`). Cores só pelos tokens; estados (perigo, aviso) só para estado. Ícone sempre `UI.icone`, nunca emoji. Classes novas no CSS da parte, com o prefixo dela, usando os tokens e os raios (`--raio-s` 8, `--raio` 12, `--raio-m` 16, `--raio-g` 22, `--raio-xg` 28, `--pilula`).

## Telas

`render(ctx)` recebe `ctx.estado`, `ctx.params`, `ctx.query` e `ctx.caminho` e devolve uma string de HTML. Ela só lê o estado, nunca altera. Escape todo texto que vem dos dados com `Proto.esc`.

`celular: true` abre a tela num quadro de celular de 390px no computador. Use nas telas que a spec diz serem usadas no celular, e `Proto.config({ celular: true })` quando o produto inteiro é um app de celular (aí `celular: false` tira uma tela do quadro). Elementos `position: fixed` ficam presos ao quadro. Nada de `transform`, `filter` ou `backdrop-filter` num elemento que tem filhos `position: fixed` (folha, push, menu do protótipo): eles passariam a se prender a esse elemento.

## Interação por atributos

O kit escuta os eventos da página inteira. Não escreva `onclick`, nem `addEventListener` dentro de `render`.

| No HTML | O que acontece |
|---|---|
| `href="#/rota"` ou `data-ir="/rota"` | navega |
| `data-acao="nome"` e outros `data-*` | roda `Proto.acao('nome')`; os `data-*` chegam em `ctx.dados` e, se o botão está dentro de um formulário, os campos chegam em `ctx.form` |
| `<form data-acao="nome">` | ao enviar, roda a ação com os campos em `ctx.form`; a validação nativa (`required`, `type="email"`, `min`, `pattern`) roda antes |
| `data-ao-mudar="nome"` | mudança em select, checkbox ou radio; o valor chega em `ctx.valor` |
| `data-ao-digitar="nome"` | cada tecla num campo (busca ao vivo); o foco e o cursor voltam para o campo se ele tiver `id` ou `name` |
| `data-fora="Motivo"` | algo visível que a spec não cobre; mostra um aviso de fora do escopo em vez de ficar morto |

Prefixe as ações com a parte (`pd:entregar`, `agenda:confirmar`) e guarde o estado de interface em `UI.ui(ctx, '<parte>')`, que já separa por persona, para nada colidir entre partes e personas.

## Ações

```js
Proto.acao('lead:cancelar', function (ctx) {
  var r = Servico.cancelarCall(ctx.estado, ctx.params.codigo, ctx.form.motivo, 'lead');
  if (!r.ok) {
    ctx.estado.ui.lead.erro = r.mensagem; // o kit redesenha e a tela mostra o erro
    return;
  }
  Proto.ir('/lead/gestao/' + ctx.params.codigo + '/cancelada');
});
```

Depois de cada ação o kit salva o estado e redesenha. Guarde em `estado.ui` o que é só de interface (modal aberto, aba ativa, erro de formulário, rascunho digitado) para o redesenho manter tudo. Quando a validação falhar, guarde `ctx.form` no rascunho e preencha os campos de volta.

O estado precisa caber em JSON: datas como texto ISO, nada de `Date`, `Map` ou funções. Ele fica salvo na aba (sessionStorage), então recarregar a página não perde nada. O botão Reiniciar da barra volta ao estado inicial.

## Relógio simulado

Quando a spec depende de tempo (lembretes, prazos, expiração, antecedência, rotina periódica), defina `agora` no `Proto.config` e repita os passos em `UI.configurar({ relogio: [...] })`. O chip do protótipo mostra o relógio e botões para avançar. A cada avanço o kit chama `aoAvancarRelogio(estado, deISO, ateISO)`: rode ali as rotinas da spec que venceram nesse intervalo, registrando cada efeito com `Proto.bastidor`. Não crie uma persona só para mexer no relógio.

```js
Proto.config({
  agora: '2026-03-02T09:00:00-03:00',
  passosRelogio: [5, 60, 1440],
  aoAvancarRelogio: function (estado, de, ate) { Servico.rodarRotina(estado, de, ate); }
});
```

## Controles dentro de uma tela

Uma simulação que só faz sentido numa tela (forçar o conflito na hora de confirmar, derrubar uma integração, um colega mexendo, encher uma lista) fica num bloco `<div class="proto-controles">` dentro dela. A casca tira o bloco do fluxo da tela e leva para a gaveta "Simulação do protótipo", aberta pelo botão "Simulação" no topo, para ninguém confundir com o produto. Os roteiros e o verificador continuam clicando nos botões dele. Estados que valem para o mundo todo são cenários.

## Roteiros

```js
Proto.roteiro('closer-nao-atende', {
  nome: 'Closer não pode atender e o lead não fica sozinho',
  descricao: 'Cruza personas: a Troca de Closer aparece para o lead.',
  passos: [
    { persona: 'closer' },
    { clicar: 'Ana Souza', diga: 'O closer abre a call de amanhã' },
    { clicar: 'Não vou conseguir atender' },
    { clicar: 'Confirmar' },
    { ver: 'Call passada para' },
    { ir: '/lead/gestao/DEMO-ANA' },
    { ver: 'Thiago', diga: 'O lead já vê o novo closer, com o mesmo link do Meet' }
  ]
});
```

Passos: `{ persona: 'id' }` abre a tela inicial da persona, `{ ir: '/rota' }`, `{ preencher: { campo: valor } }` (pelo `name`), `{ clicar: 'texto' }` (botão ou link cujo texto bate; aceita seletor CSS como `[data-acao="x"]`), `{ ver: 'texto' }` (confere que aparece na tela), `{ relogio: minutos }`. Qualquer passo aceita `diga`, a frase que aparece para quem assiste. Use `cenario` no roteiro para começar de um estado especial. Prefira dados com identificadores previsíveis (`DEMO-ANA`) para que os passos `ir` funcionem sempre.

## Exemplo de uma tela completa

```js
// js/telas/pedidos.js (parte "pedidos", prefixo pd)
UI.registrar('/pedidos', {
  titulo: 'Pedidos',
  render: function (ctx) {
    var e = ctx.estado, u = UI.ui(ctx, 'pedidos');
    var lista = Regras.pedidosVisiveis(e, UI.prefixo(ctx));
    var abertos = lista.filter(function (p) { return p.situacao === 'aberto'; });
    var numeros = '<dl class="pd-numeros"><div><dt>Abertos</dt><dd class="num">' + abertos.length + '</dd></div>' +
      '<div><dt>Total do dia</dt><dd class="num">' + UI.dinheiroCurto(Regras.soma(abertos)) + '</dd></div></dl>';
    var corpo = lista.length ? '<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Cliente</th><th>Valor</th><th>Situação</th><th></th></tr></thead><tbody>' +
      lista.map(function (p) {
        return '<tr><td><a href="#' + UI.rota(ctx, '/pedidos/' + p.id) + '" class="dono">' + UI.avatar(p.cliente, 26) + UI.esc(p.cliente) + '</a></td>' +
          '<td class="num">' + UI.dinheiro(p.valor) + '</td><td>' + UI.selo(p.situacao === 'aberto' ? 'Aberto' : 'Entregue', p.situacao === 'aberto' ? 'alerta' : 'verde') + '</td>' +
          '<td class="direita">' + (p.situacao === 'aberto' ? '<button class="btn btn-pequeno btn-primario" data-acao="pd:entregar" data-id="' + p.id + '">Marcar entregue</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      : UI.vazio('Nenhum pedido hoje', 'Os pedidos novos aparecem aqui assim que chegam.');
    return UI.app(ctx, {
      ativo: 'pedidos', titulo: 'Pedidos', faixa: true, faixaExtra: numeros,
      subtitulo: 'Tudo o que entrou hoje, do mais antigo para o mais novo.',
      acoes: '<button class="btn btn-primario" data-acao="pd:abrir-novo">' + UI.icone('mais', 16) + 'Novo pedido</button>',
      conteudo: (u.erro ? UI.erroGeral(u.erro) : '') + corpo +
        '<div class="proto-controles"><strong>Simular cliente.</strong> <button class="btn btn-pequeno" data-acao="pd:simular-pedido">Chega um pedido pelo site</button></div>'
    });
  }
}, ['gestor', 'atendente']);

Proto.acao('pd:entregar', function (ctx) {
  var r = Servico.entregarPedido(ctx.estado, ctx.dados.id, UI.prefixo(ctx));
  if (!r.ok) { UI.ui(ctx, 'pedidos').erro = r.mensagem; return; }
  Proto.toast('Pedido entregue.', 'ok');
});
```

## Armadilhas do duplo clique (file://)

| Não funciona | Use |
|---|---|
| `<script type="module">`, `import`, `export` | scripts clássicos e variáveis globais (`var DADOS`, `var Regras`, `var Servico`, `var UI`) |
| `fetch('dados.json')`, XHR | dados em `js/dados.js` |
| `<svg><use href="assets/icones.svg#x">` | SVG inline guardado em JS (`UI.icone('calendario')`) ou `<img src="assets/x.svg">` |
| CDN, Google Fonts, imagens da internet | arquivos em `assets/`; fonte local `.woff2` ou `.ttf` com `@font-face` funciona |
| `history.pushState` com rotas reais | hash `#/rota`, o kit já faz |
| `alert`, `confirm`, `prompt` | modal ou aviso desenhado na própria tela |
| `new Date()` para "agora" | `Proto.agora()` |

## Verificador

```
node <pasta-da-skill>/scripts/verificar.mjs <pasta-do-protótipo> --fotos <pasta-temporária>
node <pasta-da-skill>/scripts/verificar.mjs <pasta-do-protótipo> --so /admin
```

Abre o protótipo num Chrome sem janela, do mesmo jeito que o duplo clique, e visita todas as telas e cenários. Em cada tela, clica em cada ação a partir do estado inicial e também no que aparece por causa dela (modal, tela de confirmação, passo seguinte). Preenche formulários com valores de teste quando estão vazios. Roda todos os roteiros.

Aponta como ERRO: erro de script, arquivo que não carregou, link ou `data-ir` para tela inexistente, botão sem ação, ação não registrada, clique que quebra, imagem quebrada, texto `undefined`, `NaN` ou `[object Object]` na tela, rolagem lateral no celular, `alert`, roteiro que falha e furos no registro das histórias. Aponta como AVISO: clique sem efeito visível, elemento com cursor de mão que não faz nada, link que sai do protótipo, tela que nada alcança, tela sem história, falta de roteiros e recurso buscado na internet. Nas telas de celular, avisa também o que fere a UX com evidência do `MOBILE.md`: alvo de toque menor que 44 x 44 (e menor que 24 x 24, que falha a WCAG 2.2), letra menor que 11px, texto corrido abaixo de 15px, campo com letra menor que 16px, contraste abaixo de 4,5:1 (3:1 no texto grande), mais de 5 abas, botão só com ícone e sem `aria-label`, imagem sem `alt`. As fotos saem sem animação, com a tela parada.

`--so /admin` olha só as telas que começam com `/admin` e ignora o registro global: use enquanto partes do protótipo ainda estão sendo escritas, e rode vários `--so` em paralelo para ir mais rápido. `--sem-cliques` visita as telas e roda os roteiros sem clicar em tudo: é o teste rápido depois de cada leva. Com `--fotos`, salva um PNG de cada tela, sem a barra do protótipo, para você olhar.

Rode o verificador no terminal, fora da sandbox do agente se o seu agente tiver uma: dentro dela o Chrome sem janela não abre.

## Abrir no navegador

O protótipo abre com duplo clique ou `open <destino>/index.html`. A extensão de automação do Chrome não navega para `file://`: para abrir numa aba controlada, sirva a pasta em segundo plano com `python3 -m http.server 8765 --bind 127.0.0.1` (dentro do destino) e navegue para `http://127.0.0.1:8765/index.html`. Depois de mudar CSS ou JS, recarregue sem cache (Cmd+Shift+R).

## Notas por agente

- **Claude Code:** rodar o verificador fora da sandbox é usar `dangerouslyDisableSandbox: true` no Bash.
- **Codex:** se o Chrome sem janela não abrir dentro da sandbox, peça aprovação para rodar o comando do verificador fora dela.
