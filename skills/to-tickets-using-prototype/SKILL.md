---
name: to-tickets-using-prototype
description: Use quando o usuário digitar /to-tickets-using-prototype ou $to-tickets-using-prototype, ou pedir para quebrar uma spec (PRD) em tickets, issues ou fatias de implementação e já existir um protótipo navegável dela feito pela skill to-prototype (pasta prototipos/<slug> com index.html, js/servico.js e js/cobertura), ou disser "tickets a partir do protótipo", "usa o protótipo como referência nos tickets", "to-tickets com o protótipo", "já temos meio caminho andado com o protótipo". Não use quando não há protótipo (aí é a skill to-tickets) nem para construir ou mudar o protótipo (aí é a skill to-prototype).
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: original DascIA
---

# To Tickets Using Prototype

É a skill `to-tickets` com meio caminho andado. Quando a spec já virou protótipo navegável pela skill `to-prototype`, o protótipo já tem o inventário do produto (personas, telas, casos de uso, regras, cenários, roteiros), a ligação de cada história com as telas, as decisões das lacunas, os textos de interface e o visual. Esta skill usa isso para fatiar mais rápido e para dar a cada ticket uma referência concreta: a rota para abrir, o roteiro que precisa funcionar no produto real, o caso de uso com as validações e as mensagens, e a tela que serve de modelo visual.

**REQUIRED SUB-SKILL:** o processo, as regras de fatia vertical, o quiz e os formatos de publicação são os da skill `to-tickets`. Ela só roda quando alguém a chama pelo nome, então não espere que ela carregue sozinha: leia `../to-tickets/SKILL.md` (na pasta irmã desta skill) inteiro antes de começar e siga a ordem dela. Abaixo está só o que muda em cada passo.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Proibido: controlar o navegador da pessoa

Nunca use uma ferramenta que controle o navegador da pessoa (extensões como o Claude in Chrome, MCPs de navegador, automação do Chrome dela), em nenhum momento: nem para abrir, olhar, clicar ou fotografar o protótipo, nem para conferir um ticket. Nem carregue essas ferramentas. O protótipo se lê pelo código e pelo inventário (`scripts/inventario.mjs`, que roda no Node sem navegador). A fonte de cada tela (`js/telas/<parte>.js`) diz o que ela mostra; para escrever tickets você não precisa ver a tela. Se uma foto for indispensável, o único caminho permitido é o verificador da to-prototype (`../to-prototype/scripts/verificar.mjs`) com `--fotos`, que sobe um Chrome sem janela, isolado, sem extensão e sem tocar no navegador do usuário. Se o usuário quiser ver, ele abre com `open <pasta>/index.html`.

## Regras de ouro

1. **A spec manda, o protótipo é referência.** Se os dois discordam, vale a spec e o ticket registra a diferença. O que existe no protótipo e a spec não pede não vira ticket sem o ok do usuário.
2. **O protótipo nunca vira código de produção.** O ticket pede o comportamento e o visual, não o porte do HTML e do JS do protótipo. Vale a exceção da to-tickets: um trecho curto que fixa uma decisão melhor que a prosa (regra pura com números, forma de um dado, máquina de estados, mensagens de erro do `Servico`) pode entrar no ticket, marcado como vindo do protótipo.
3. **Ferramenta de protótipo não é produto.** O chip "Protótipo", o Mapa, os Bastidores, a gaveta Simulação e os blocos `proto-controles`, os cartões "Entrar como", o relógio simulado, o Reiniciar e os dados falsos não viram ticket. O que eles simulam vira trabalho de verdade: cada item da lista "o que o protótipo simula", cada Bastidor (e-mail, webhook, chamada de API, notificação) e cada rotina do `aoAvancarRelogio` é integração, envio ou job agendado real. Login de verdade só existe se a spec tiver. As convenções do kit também não são requisito: "o menu mostra o produto inteiro, com cadeado no que o Papel não alcança", a faixa da marca e os cartões de demonstração são regras da to-prototype, e o produto real segue o que a spec diz sobre menu, Permissões e visibilidade.
4. **Toda história da spec cai em pelo menos um ticket.** Inclusive as `fora` e as `parcial` da cobertura: `fora` quer dizer sem tela no protótipo, não fora do produto. Elas viram tickets sem referência visual.
5. **Lacuna não vira regra em silêncio.** A decisão que o protótipo tomou numa lacuna de impacto alto só entra no ticket depois que o usuário confirma no quiz (ou se a spec já respondeu). As outras o ticket adota e diz que vieram do protótipo.
6. **Todo ticket com tela aponta para o protótipo.** Rota para abrir, persona, e o roteiro e os cenários que passam por ali, quando houver. Caminhos dentro do protótipo podem ir no ticket porque ele está congelado; caminhos do código de produção continuam proibidos, como na to-tickets.

## Processo

### 1. Reunir a fonte (passo 1 da to-tickets, ampliado)

- **A spec**: o pedido da pessoa (o texto que veio junto quando ela chamou a skill), a conversa ou o tracker, como na to-tickets. Sem spec, pare.
- **O protótipo**: o caminho passado, ou a linha "Protótipo navegável:" no fim da spec, ou a pasta `prototipos/*/` cujo README cita a spec. Sem protótipo, diga isso e ofereça a skill `to-tickets` pura.
- **O inventário**: rode `node <pasta-desta-skill>/scripts/inventario.mjs <pasta-do-protótipo> --saida <pasta-temporária>/inventario.md` (troque `<pasta-desta-skill>` pelo caminho absoluto da pasta onde está este SKILL.md). Ele imprime as seções com a linha onde cada uma começa; leia o arquivo em partes, um trecho de linhas por vez, a partir da linha de cada seção. Cada tela, caso de uso, regra, cenário, roteiro, história e lacuna vem com arquivo e linha: quando precisar do detalhe (mensagens de erro, textos de botão), leia só aquele trecho. `--json <arquivo>` grava os mesmos dados em JSON para conferências por script. A seção Catálogos traz a carga inicial (Papéis e Permissões, etapas, motivos, faixas, origens). Se acusar erro de carga, o inventário pode estar incompleto: complete lendo os arquivos citados. Não escreva um leitor próprio do protótipo; o inventário já carrega cobertura, lacunas, roteiros e casos de uso. Leia os arquivos do protótipo com a leitura de arquivos do seu agente, não com `cat` ou `grep` no terminal: filtros de shell (como o rtk) escondem comentários e encurtam a saída do `cat` e do `grep`.
- **O README do protótipo**: cobertura, lacunas mais importantes, suposições e visual.
- **Frescor**: compare as histórias da spec com as do inventário, número e texto, e compare `git log -1 --format=%ci -- <spec>` com o mesmo comando na pasta do protótipo (fora do git, use a data dos arquivos). Se a spec ou o protótipo não estão no git (`git status --porcelain`), diga no quiz e sugira o commit dos dois antes de publicar: os tickets apontam para eles. Se a spec mudou depois do protótipo, liste o que mudou (história nova sem tela, texto diferente, lacuna que a spec já respondeu). A spec vence e as diferenças vão para o quiz. Exceção: decisão que o usuário tomou depois da spec e que ficou registrada (seção Suposições do README do protótipo, `DESIGN.md`, ADR nova) não se resolve sozinha nem para um lado nem para o outro; vai para o quiz como "a spec diz X, depois foi decidido Y". O mesmo vale para lacunas do protótipo que se contradizem.
- **Glossário, ADRs e identidade**: `CONTEXT.md`, `docs/adr/`, `DESIGN.md` se houver, o bloco TEMA de `css/app.css`, a logo e as fontes de `assets/`.
- **Tracker**: o que estiver em `docs/agents/issue-tracker.md` ou nas instruções do projeto. Sem nada configurado, pergunte no quiz, com arquivos locais em `.scratch/<slug>/issues/` como padrão.
- **Fases**: se a spec ou o repositório dividem o produto em fases, descubra qual fase vira ticket agora. A fase de cada história vem da spec, não do arquivo de tela do protótipo: uma tela de "fase 2" pode carregar histórias da fase 1, e uma tela da fase 1 pode ter pedaços com selo "fase 2".

### 2. Explorar o código (passo 2 da to-tickets)

Igual à to-tickets. Some a pergunta: o que do protótipo o código de produção já tem? Num repositório quase vazio, o primeiro ticket ergue a base pelo caminho mais fino, e o ticket da esteira de CI/CD vem logo depois dele, como diz a to-tickets.

### 3. Fatiar a partir do protótipo (passo 3 da to-tickets)

As regras de fatia vertical e de refatoração larga da to-tickets continuam valendo. O protótipo dá a matéria-prima:

| No protótipo | No ticket |
|---|---|
| Roteiro | O esqueleto de um tracer bullet e o critério de ponta a ponta: o ticket fica pronto quando o mesmo caminho funciona no produto real |
| `Servico.<caso>` | O comportamento a construir: quem pode, validações, mensagens de erro, o que muda e o que dispara |
| `Regras.<regra>` | A regra de negócio, com os mesmos números |
| Tela (rota) | A referência de navegação e de visual: o que mostra, as ações, a hierarquia, os textos |
| Cenário | Um critério de aceite para o estado especial (vazio, erro, conflito, limite, sem permissão) |
| História + "como demonstrar" | Um critério de aceite verificável |
| Bastidor, lista "simula", `aoAvancarRelogio` | Integração, envio ou job agendado real, com o conteúdo que o Bastidor mostra |
| Forma dos dados | As entidades e os campos que aquele ticket precisa, e só eles |
| Lacuna | Uma decisão do ticket que constrói o caso de uso ou a regra que ela decide (o `onde` só aponta a tela; uma rota pode ter vários tickets) |
| Número ou regra que só existe nas Regras, nos dados ou nos Catálogos | Uma decisão escondida: trate como lacuna, e vai ao quiz se mudar regra, permissão ou dado |
| TEMA, logo, fontes | A identidade visual; logo e fontes (com licença) podem ser reaproveitadas, o CSS do protótipo não é copiado |

Como cortar:

- **O primeiro tracer bullet** é o roteiro principal da persona principal, no mínimo: entrar, ver a tela de trabalho com dados reais e fazer uma ação. Ele carrega a casca (tema, menu, topo, login se houver). Se a persona principal só passa a existir por um fluxo posterior (Convite, cadastro), o primeiro ticket usa o usuário criado na instalação ou na carga inicial, e os testes criam os outros. Não abra ticket horizontal de "design system" nem de "criar todas as tabelas".
- **O que atravessa tudo** (Permissões, Auditoria, Histórico, isolamento por conta ou Organização) nasce no primeiro ticket que precisa dele, no mínimo, e cresce com os seguintes. Se tem tela própria, a tela é um ticket à parte.
- **Roteiro maior que um ticket** vira critério por pedaço ("roteiro `<id>` até o passo N") e o roteiro inteiro é critério do último ticket que ele atravessa. Ticket com tela e sem roteiro que passe por ela usa o "como demonstrar" das histórias.
- **O menu cresce com os tickets.** Cada ticket acrescenta os itens da área que entrega, escondidos ou bloqueados conforme a spec define para cada Permissão.
- **Tela grande se divide** por aba, ação ou estado, para cada ticket caber numa janela de contexto. Um ticket por arquivo de tela quase sempre é grande demais.
- **Roteiros que cruzam personas** costumam ser o fim de uma cadeia: ficam bloqueados pelos tickets de cada lado.
- **Bloqueios** saem dos dados: quem usa a entidade que outro ticket cria é bloqueado por ele.

Antes do quiz, monte na pasta temporária duas conferências e só siga com as duas zeradas: história da spec para ticket (nenhuma sem ticket) e caso de uso público do `Servico` para ticket (nenhum sem ticket, ou com o motivo de ter ficado de fora, como simuladores e ajudantes do protótipo). Se só uma parte das fases vira ticket agora, as conferências contam só as histórias dessas fases, e as outras ficam listadas como "fase X, sem ticket ainda".

### 4. Quiz com o usuário (passo 4 da to-tickets, ampliado)

Mostre a lista numerada da to-tickets (título, bloqueado por, o que entrega) e acrescente em cada ticket uma linha "Protótipo:" com as rotas, o roteiro e os números das histórias. Depois da lista, mostre:

- A cobertura: quantas histórias, em quantos tickets, e quais ficaram sem tela.
- As lacunas de impacto alto que a spec ainda não respondeu, cada uma com a decisão do protótipo, para o usuário confirmar ou trocar.
- As diferenças entre a spec e o protótipo que você achou.
- O que o protótipo tem e a spec não pede, se houver, para decidir se vira ticket.
- O tracker e a fase, se ainda não estiverem definidos.

Quiz grande (mais de uns 20 tickets ou de 10 lacunas para decidir) cansa quem decide. Escreva a proposta inteira num arquivo na pasta temporária, dê o caminho e mostre na conversa só o resumo por área ou fase e as decisões que precisam de resposta, agrupadas por área, com as que mudam regra ou permissão primeiro.

Itere até o usuário aprovar. Se ele trocar a decisão de uma lacuna, o ticket leva a nova decisão; ofereça levar a mudança para a spec, mas não edite a spec sem o ok dele.

### 5. Publicar (passo 5 da to-tickets)

Publique como a to-tickets manda, no formato do tracker escolhido (arquivo local ou issue), com os campos dela e mais estes. Escreva tudo na língua da spec, rótulos inclusive ("O que construir", "Bloqueado por", "Critérios de aceite"); o valor do Status e os rótulos de triagem continuam os do tracker (`ready-for-agent`). Título do arquivo local: `# <NN> · <Título>`.

```markdown
**Histórias da spec:** os números (e o começo do texto) que este ticket entrega.

**Referência no protótipo:**
- Abrir: `<pasta-do-protótipo>/index.html#/<persona>/<rota>`, entrando como <persona> (duplo clique, sem servidor).
- Roteiro: `<id>` "<nome>" (no Mapa, botão Assistir), inteiro ou até o passo N. Este caminho precisa funcionar no produto real.
- Cenários: `<id>` (<o estado que ele mostra>).
- Comportamento: `Servico.<caso>` e `Regras.<regra>` em `js/servico.js` e `js/regras.js`: permissões, validações, mensagens e efeitos. Porte o comportamento, não o código.
- Visual e textos: a tela em `js/telas/<parte>.js`; botões, rótulos e mensagens de vazio e erro iguais aos do protótipo.
- Fora da tela: <cada Bastidor>, que aqui é envio real por <serviço>.

**Decisões vindas do protótipo:** cada lacuna como pergunta e decisão, dizendo se o usuário confirmou ou se foi adotada do protótipo.

**Diferenças da spec:** o que a spec diz e o protótipo não mostra, ou o contrário (omita se não houver).
```

Critérios de aceite, além dos da história:

- [ ] O roteiro `<id>` do protótipo, refeito no produto real, chega ao mesmo fim (vira teste de ponta a ponta).
- [ ] Os estados dos cenários `<ids>` existem e mostram o mesmo que no protótipo.
- [ ] A tela tem a mesma informação, as mesmas ações e a mesma hierarquia do protótipo, com os tokens do tema; muda só onde a spec manda.

Ticket sem tela (história `fora`, contrato de API, rotina) leva só o que se aplica: caso de uso, regra, Bastidor.

### 6. Fechar

- Não faça commit a menos que o usuário peça.
- Responda com: onde os tickets estão, quantos são, a fronteira (os que já podem começar), a cobertura (histórias e casos de uso, nenhum de fora), as lacunas confirmadas ou trocadas e as diferenças da spec que ficaram registradas.
- A fronteira pode ser implementada em paralelo pela skill `implement`, respeitando o limite de worktrees da seção DascIA Kit das suas instruções.

## Erros comuns

| Erro | Correção |
|---|---|
| Abrir o protótipo numa ferramenta que controla o navegador da pessoa (extensão, MCP de navegador) para entender as telas | Inventário e leitura dos arquivos de tela; nunca uma ferramenta que controle o navegador da pessoa |
| Ler o protótipo inteiro arquivo por arquivo e estourar o contexto | Inventário primeiro; leia uma tela só quando for escrever o ticket dela |
| Ticket "portar o protótipo" ou "copiar o HTML da tela X" | O ticket pede comportamento e visual; o código do protótipo é referência |
| Ticket para o Mapa, os Bastidores, a gaveta Simulação ou os cartões "Entrar como" | Ferramenta de protótipo; o que ela simula é que vira trabalho real |
| Integração simulada esquecida porque "já funciona no protótipo" | Cada item do "simula", cada Bastidor e cada rotina do relógio aparece num ticket |
| História `fora` da cobertura sem ticket | `fora` é sem tela, não fora do produto |
| Decisão de lacuna de impacto alto escrita no ticket como se fosse da spec | Confirme no quiz e escreva em "Decisões vindas do protótipo" |
| Um ticket por arquivo de tela, ou um ticket de design system e outro de banco | Fatia vertical pelo roteiro; a casca vai no primeiro tracer bullet |
| Seguir o protótipo onde a spec mudou depois dele | Confira o frescor; a spec vence e a diferença vai no ticket |
| Copiar a convenção do kit como requisito (menu com o produto inteiro e cadeado onde a spec manda esconder) | O menu real segue a spec; a convenção é da to-prototype |
| Escolher sozinho entre a spec e uma decisão posterior do usuário (fontes no `DESIGN.md`, Suposições do README) | As duas versões vão para o quiz |
| Referência vaga ("abra o protótipo e entre como Helena") | Rota exata, persona, id do roteiro e dos cenários, nome do caso de uso |
| Só as lacunas declaradas viram pergunta | Números e regras que só existem nas Regras, nos dados ou nos Catálogos também são decisões |
| Quiz de 60 tickets e 30 lacunas despejado na conversa | Proposta inteira num arquivo; na conversa, o resumo e as decisões agrupadas por área |
| Critério de aceite vago ("a tela funciona") | Roteiro, cenários e o "como demonstrar" da história viram critérios |

## Notas por agente

- Claude Code: leia o inventário e os arquivos do protótipo com o Read (offset e limit). A extensão Claude in Chrome (ferramentas `mcp__claude-in-chrome__*`) entra na proibição do navegador: não carregue essas ferramentas com o ToolSearch.
