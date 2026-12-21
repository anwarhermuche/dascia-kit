---
name: to-prototype
description: Transforma uma spec (PRD) pronta num protótipo navegável de qualquer software, de painel web a app de celular para iPhone e Android, em HTML, CSS e JS puros, com dados falsos e assets locais, que abre com duplo clique, entra no produto por perfis de demonstração e mostra cada história de usuário funcionando, com identidade visual própria do projeto e, no celular, os padrões nativos e as práticas de UX com evidência. Use quando o usuário digitar /to-prototype ou $to-prototype ou pedir "prototipa a spec", "protótipo navegável", "protótipo clicável", "HTML navegável", "mockup navegável", "quero clicar na spec antes de implementar", "transforma o PRD em protótipo", "protótipo do app", "protótipo mobile", normalmente logo depois da skill to-spec e antes da to-tickets-using-prototype. Não use para responder uma única pergunta de design (isso é a skill prototype) nem para escrever código de produção.
license: MIT
metadata:
  kit: dascia-kit
  autor: Anwar Hermuche (DascIA, dascia.com.br)
  base: original DascIA
---

# To Prototype

Esta skill pega uma spec pronta, quase sempre a saída da skill `to-spec`, e gera um **protótipo navegável da spec inteira**, para qualquer tipo de software (CRM, ERP, app de agendamento, painel, marketplace, app de celular): HTML, CSS e JS puros, dados falsos, assets locais, abre com duplo clique. Ele abre como o produto de verdade, numa entrada com perfis de demonstração, e cada pessoa navega pelas telas dela. Serve para o cliente, o time ou você clicarem e dizerem "não era isso" antes de virar ticket, e as lacunas que ele expõe voltam para a spec.

Não entreviste o usuário. A spec é a fonte. Existe um único ponto de checagem, o inventário (passo 3).

O protótipo nunca vira código de produção. Ele é a spec em forma clicável, não o começo do app.

## Passo 0: ambiente (DascIA Kit)

Antes de começar, procure nas suas instruções globais (o CLAUDE.md, AGENTS.md ou GEMINI.md do seu agente) a seção "DascIA Kit: ambiente desta máquina". Se ela não estiver lá, leia `../setup-dascia-kit/SKILL.md` e ofereça rodar o setup antes de seguir. Ele confere se a pessoa usa o Orca, o RTK e o superpowers, oferece instalar o que falta e calcula quantos agentes e worktrees esta máquina aguenta ao mesmo tempo. Se a pessoa não quiser agora, siga com no máximo 2 agentes em paralelo, sem Orca.

Com a seção presente, siga o que ela diz. Nunca rode mais agentes ou worktrees ao mesmo tempo do que os limites dela. Se ela diz que o Orca está em uso, worktrees e agentes em paralelo passam pelo Orca. Se não, use os subagentes do seu próprio agente e `git worktree`.

## Regras de ouro

1. **A spec manda.** Tudo o que ela descreve aparece. Nada além dela. Quando uma tela precisa de algo que a spec não diz, decida o mínimo razoável e registre como lacuna. Inventar funcionalidade em silêncio é o pior erro desta skill.
2. **Vocabulário do glossário.** Use os termos do `CONTEXT.md` (e respeite os "evitar" dele) em todo título, botão, rótulo, mensagem e dado.
3. **Um mundo só.** Todas as personas leem e alteram o mesmo estado, pelas mesmas funções do `Servico`. O que uma pessoa faz aparece na tela da outra.
4. **Nada morto.** Todo elemento que parece clicável navega, executa uma ação ou avisa que está fora do escopo (`data-fora`). Formulários validam como a spec manda e mudam o estado de verdade.
5. **Todo estado é alcançável.** Vazio, erro, conflito, limite atingido, expirado, sem permissão, integração fora do ar: cada estado que a spec cita vira um cenário de um clique.
6. **O invisível fica visível.** E-mails, convites, notificações, webhooks, gatilhos e rotinas viram registros nos Bastidores (`Proto.bastidor`), com o conteúdo que a spec define. Se a spec depende de tempo, o relógio simulado anda e as rotinas rodam.
7. **Dados críveis.** Nomes, valores, datas e quantidades plausíveis no domínio, em volume suficiente para listas, filtros e rolagem fazerem sentido. Nada de lorem ipsum, "Teste 1" ou "foo".
8. **Abre no produto.** A primeira tela é a entrada do produto (`/entrar`), com cartões "Entrar como" para cada persona e, se a spec tiver login, o login de verdade. Nunca abre no Mapa. As ferramentas do protótipo (trocar de pessoa, relógio, Bastidores, Mapa, simulações) ficam num chip discreto no topo e numa gaveta lateral, nunca no meio do trabalho.
9. **Bonito e moderno, com a cara do projeto.** O kit traz uma casca de produto de 2026: menu lateral de vidro com o produto inteiro, barra do topo de vidro, faixa da marca com luz própria nas telas de trabalho, botões e selos em pílula, abas em seletor deslizante, cartões macios com ar. Troque o TEMA pelas cores, fontes e logo do projeto. Uma tela pobre, apertada ou com cara de SaaS genérico é um defeito, como um botão morto.
10. **O menu mostra o produto inteiro.** Toda persona vê no menu todas as áreas do produto; o que o Papel dela não alcança aparece apagado, com cadeado, e o clique explica a Permissão que falta. Contagens ao vivo (pendências, novos, atrasados) nos itens.
11. **Abre com duplo clique.** `file://`, sem servidor, sem build, sem CDN, sem internet. O `KIT.md` lista as armadilhas.
12. **App de celular parece app de celular.** Quando o produto é um app (iPhone, Android, React Native, Flutter, Expo, "app", "loja de apps"), o protótipo inteiro vive no quadro de celular, com os padrões nativos do kit (barra de status, navegação com voltar, abas embaixo, folhas que sobem, câmera, janela do sistema, push, sem internet) e as regras de UX com evidência do `MOBILE.md`. Nada de menu lateral, tabela larga, hover ou modal de computador num app. A spec ainda manda: as regras do `MOBILE.md` dizem *como* desenhar o que a spec pede, nunca acrescentam funcionalidade.

## Lacunas

Lacuna é uma pergunta que a spec não responde e que muda **regra, permissão, fluxo, dado guardado ou o que uma pessoa vê ou recebe**. Escreva como pergunta seguida da decisão: "Troca de responsável sem ninguém livre bloqueia? O protótipo bloqueia a troca." Marque `impacto: 'alto'` quando a resposta errada mudaria o produto.

Não é lacuna: texto de interface comum, limite técnico trivial (tamanho de campo), escolha visual, nome de pessoa ou empresa dos dados falsos. Isso você decide sem registrar.

Tudo o que você diria no relatório como "decidi sozinho" e que passa no critério acima vai para `Proto.lacuna`, dentro do protótipo, onde o cliente vê. Lacuna que só existe na mensagem final se perde quando a conversa acaba.

## Processo

O trabalho tem três tempos: você monta a base sozinho (passos 1 a 4), os subagentes (ou workers do Orca) constroem as telas em paralelo (passo 5), e você junta, revisa e entrega (passos 6 a 8). A base pronta é o que deixa as partes rodarem juntas sem pisar umas nas outras.

### 1. Reunir a fonte

- A spec: o caminho, número de issue ou URL que veio no pedido da pessoa (o texto que veio junto quando ela chamou a skill); senão, a spec que está na conversa. Se vier de um tracker, leia o corpo e os comentários. Sem spec, pare e diga que a skill `to-spec` vem antes. Não invente uma.
- O glossário (`CONTEXT.md` ou `CONTEXT-MAP.md`) e os ADRs que tocam o assunto.
- A identidade visual: tokens, `tailwind.config`, CSS global, componentes, logo, fontes do repositório, ou o site do cliente se o usuário indicar. Se o produto já tem telas, o protótipo deve parecer com elas. Se o usuário fixa só as cores e a logo, a tipografia fica livre. Sem nada disso, crie uma direção visual própria para o projeto. **Sem logo e com o Codex disponível** (um agente que gere imagens, por exemplo o Codex com a skill `$imagegen`, chamado do seu agente como o `IMAGENS.md` explica), a logo e as outras imagens do software (ilustração da entrada, estado vazio, fotos que os dados citam) são geradas pelo Codex: siga o `IMAGENS.md`. Sem Codex, palavra-marca e desenhos em SVG e CSS.
- A língua da interface é a língua em que a spec está escrita, para quem vai revisar entender. Se a spec diz que o produto sai em outra língua ("lança em inglês"), o protótipo continua na língua da spec e isso vai como suposição no README.
- A plataforma de cada superfície: **web** (computador e celular no navegador), **app de celular** (iOS, Android, React Native, Flutter, Expo, loja de apps) ou as duas. Um produto pode misturar, como um app de celular para o cliente e uma ferramenta web interna. Se houver app de celular, leia o `MOBILE.md` inteiro agora.

### 2. Montar o inventário

Antes de qualquer código, extraia da spec:

- **Personas**: cada ator que usa uma tela, com o prefixo de rota e a tela de entrada.
- **Telas**: rota, persona, para que serve, e se é de celular. Fixe todas as rotas aqui; elas são o contrato entre as partes.
- **Menu**: as áreas do produto, em grupos, e o que cada persona alcança ou vê com cadeado. Num app de celular, o menu vira a **navegação do app**: as abas (no máximo 5, cada uma com ícone e rótulo), as pilhas de telas que cada aba abre (com o voltar) e o que abre como folha que sobe de baixo.
- **Momentos do aparelho** (só em app de celular): cada pedido de permissão (câmera, notificações, localização, fotos) com a explicação do app antes dele, cada notificação push, cada compra na loja de apps, cada tela que muda sem internet. Viram telas, folhas, `UI.dialogoSistema`, `UI.push` e cenários.
- **Casos de uso**: cada operação que muda o mundo (criar, aprovar, cancelar, trocar, rotina), com quem pode fazer e o que ela dispara. Viram as funções do `Servico`.
- **Cenários**: cada estado especial que a spec cita e como chegar nele.
- **Bastidores**: cada efeito fora da tela (o que é enviado, para quem, com que conteúdo).
- **Roteiros**: o fluxo principal de cada persona e pelo menos um fluxo que cruza personas (um faz, outro vê o efeito).
- **Cobertura**: cada história de usuário, com o número e o texto da spec, ligada a uma ou mais telas (ou cenário, ou roteiro) e a uma frase de "como demonstrar". História sem superfície observável (infraestrutura, contrato interno, guia para desenvolvedor) fica `fora`, com motivo. Não invente uma tela de mentira para cobrir uma história técnica.
- **Partes**: a divisão do trabalho por área do produto (4 a 8 partes de 10 a 30 histórias), com as rotas, histórias e casos de uso de cada uma. Veja o `SUBAGENTES.md`.
- **Lacunas** já visíveis na leitura.

Toda regra com número na spec (durações, limites, prazos, pesos) entra no protótipo com o mesmo número.

### 3. Checar o inventário com o usuário

Mostre de forma curta: personas com as telas de cada uma, as partes que vão rodar em paralelo, cenários, roteiros, a contagem de histórias (cobertas, parciais, fora, com os motivos das que ficam fora), as lacunas de impacto alto e a pasta de destino. Pergunte se o mapa bate com o que ele imagina e espere. Se o usuário já disse para seguir direto ou não está por perto, siga e escreva essa suposição no README.

Destino padrão: `prototipos/<slug-da-spec>/` na raiz do repositório, salvo se o usuário indicar outro lugar.

### 4. Montar a base (você, sozinho)

1. Copie o kit: `cp -R <pasta-desta-skill>/kit/. <destino>/` (troque `<pasta-desta-skill>` pelo caminho absoluto da pasta onde está este SKILL.md). Leia o `KIT.md` desta skill inteiro antes de escrever código.
2. `js/config.js`: nome, descrição, personas (com a persona `entrada`), `inicio: '/entrar'` e a lista do que é simulado. Se a spec depende de data e hora, fixe `agora` e ligue `aoAvancarRelogio` às rotinas da spec.
3. `js/dados.js`: o mundo inicial, espelhando o modelo de dados da spec, com os termos do glossário, identificadores previsíveis para os registros que os roteiros usam e `ui: { layout: {} }`. Inclua os casos de borda nos dados normais (nome longo, item sem foto, lista com muitos itens, um registro de cada situação).
4. `js/regras.js`: as regras da spec que mudam o que aparece, como funções puras, incluindo as Permissões. Se o resultado depende do que o usuário faz, calcule; não deixe a resposta fixa no HTML.
5. `js/servico.js`: **todos** os casos de uso do inventário. É a parte mais importante do protótipo: é ela que garante o mundo só, e é ela que deixa as partes trabalharem em paralelo.
6. O visual: o bloco TEMA do `css/app.css` com as cores e fontes do projeto (fontes locais em `assets/fonts`), a logo em `assets/`, e o `js/casca.js` com o produto, a logo, o menu completo (com bloqueios e contagens), o usuário de cada persona e os perfis da entrada. Se a spec tem login, convite ou recuperação de senha, a tela `/entrar` ganha o formulário de verdade acima dos cartões. Se as imagens vêm do Codex (`IMAGENS.md`), despache a geração agora, em segundo plano, e siga com a palavra-marca até elas chegarem; ligue logo, entrada, vazio e fotos antes da revisão visual do passo 7.
7. App de celular: `Proto.config({ celular: true })` (telas web do mesmo produto com `celular: false`), a entrada com `UI.acessoCelular` só com os perfis de demonstração (o cadastro e o login do app ficam no fluxo de uma persona de quem acabou de baixar o app, como `/nova/boas-vindas`, porque num app eles são as primeiras telas e não a porta do protótipo), uma função de abas compartilhada em `js/casca.js` que todas as partes usam, `UI.configurar({ rede: true, aoMudarRede })` se a spec fala de uso sem internet, e o `theme-color` e o `apple-touch-icon` no `index.html`. Siga o `MOBILE.md`.
8. Para cada parte: `js/telas/<parte>.js`, `css/<parte>.css` e `js/cobertura/<parte>.js` criados e ligados no `index.html`.
9. Rode `node <pasta-desta-skill>/scripts/verificar.mjs <destino> --sem-cliques`: a base não pode ter erro antes de despachar.

### 5. Construir as telas em paralelo

Siga o `SUBAGENTES.md`: escreva o briefing comum, monte o pedido de cada parte e despache as partes para rodarem ao mesmo tempo, em segundo plano. Cada subagente constrói as telas da sua parte dentro da casca (`UI.app`, `UI.appCelular`), com as ações finas chamando o `Servico`, os estados de vazio, erro e sem permissão, as simulações em blocos `proto-controles`, a cobertura, os cenários e um ou dois roteiros da área, e verifica com `--so` e fotos no computador e no celular antes de responder.

**Quantos ao mesmo tempo.** Use o limite "Agentes em paralelo" da seção DascIA Kit das suas instruções. Se houver mais partes do que o limite, rode em ondas. Com o Orca em uso, cada parte é um worker supervisionado do Orca (`orca orchestration worker-start --spec "<pedido da parte>" --worktree current --agent <agente>`), na mesma pasta quando as partes mexem em arquivos separados. Sem Orca, use os subagentes do seu agente, em segundo plano. Se o seu agente não tem subagentes, faça as partes você mesmo, uma depois da outra, na mesma ordem.

Enquanto elas trabalham, escreva os roteiros que cruzam partes e personas (`js/roteiros.js`) e os cenários globais (`js/cenarios.js`), usando os textos de botão que você congelou nos pedidos. Se um subagente ou worker cair por erro de rede ou de API, retome o mesmo com uma mensagem pedindo para continuar; não comece outro do zero.

Spec pequena, que cabe em umas 8 telas, não precisa de subagentes: construa sozinho, na mesma ordem.

### 6. Juntar

- Mova cada `// PROPOSTA servico:` para o `js/servico.js` e una propostas iguais.
- Una as lacunas que dizem a mesma coisa. Cada lacuna decidida durante a construção é um `Proto.lacuna`, com o critério da seção Lacunas.
- `js/cobertura.js` registra a `COBERTURA` de todas as partes: confira que há um `Proto.historia` por história da spec, sem pular nenhuma, com o mesmo número e texto.

### 7. Verificar e revisar

1. Rode `node <pasta-desta-skill>/scripts/verificar.mjs <destino> --sem-cliques` (roteiros) e depois com cliques, um `--so /<persona>` por persona em paralelo. Corrija até zerar os erros. Revise cada aviso: corrija ou justifique no README.
2. Tire fotos das telas principais de cada persona no computador (1440 de largura) e no celular (390), e da entrada. Abra cada imagem PNG e olhe com olho de cliente exigente: cards colados ou sem ar, texto cortado, contraste ruim, menu magro, faixa sem números, tela vazia demais ou cheia demais, rolagem lateral no celular, qualquer coisa que pareça protótipo em vez de produto. Corrija tudo numa leva e confira com no máximo mais uma rodada.
3. App de celular: zere os avisos de UX de celular do verificador (alvo, letra, campo, contraste, abas, ícone sem nome) ou justifique cada um no README. Depois passe a lista de conferência do fim do `MOBILE.md` tela por tela nas fotos de 390, e olhe também o quadro no computador (uma foto com o Chrome sem janela em 1280 x 900, como no `MOBILE.md`).
4. Se a skill `impeccable` estiver instalada, use-a para essa revisão de design.

### 8. Entregar

1. Escreva `README.md` no destino: como abrir, a entrada e os perfis, o que o chip do protótipo e a gaveta de simulação fazem, os roteiros, a cobertura (cobertas, parciais, fora com motivo), as lacunas, as suposições e o visual (tema, logo, fontes). Num app de celular, inclua como abrir no celular de verdade (servir na rede local e "Adicionar à Tela de Início", como no `KIT.md`) e o que é simulado do aparelho (câmera, permissões, push, compra, sem internet).
2. Deixe um ponteiro na spec: se ela é um arquivo local, acrescente no fim uma linha `Protótipo navegável: <caminho>/index.html`; se está num tracker, ofereça o comentário e só publique com o ok do usuário.
3. Não faça commit a menos que o usuário peça.
4. Responda com: o caminho e o comando para abrir (`open <destino>/index.html`), a cobertura em números, as lacunas de impacto alto (no máximo umas dez, o resto fica no Mapa), o que ficou de fora e por quê, e a sugestão de levar as lacunas para a spec antes da skill `to-tickets-using-prototype`, a próxima etapa do fluxo, que fatia a spec em tickets usando este protótipo como referência. Se o usuário pedir para abrir no navegador dele, use `open`; numa aba controlada pela extensão do Chrome, sirva a pasta (veja "Abrir no navegador" no `KIT.md`).

## Erros comuns

| Erro | Correção |
|---|---|
| Telas bonitas, mas os botões não fazem nada ou só levam para a próxima tela fixa | Toda ação chama o `Servico`, muda o estado e as outras telas refletem a mudança |
| Lógica que muda o estado espalhada pelas telas | Casos de uso no `Servico`, escritos na base, antes de despachar as partes |
| Protótipo que abre no Mapa ou com a barra do kit em cima do produto | Entrada com perfis em `/entrar`; ferramentas no chip discreto e na gaveta |
| Menu lateral magro porque a persona tem pouca permissão | Produto inteiro no menu, com cadeado no que o Papel não alcança |
| Visual genérico de SaaS: azul, cinza, cards iguais, tabela crua | Tema com a identidade do projeto na casca do kit; faixa com números nas telas de trabalho |
| Protótipo com a mesma cara de outro projeto feito com o kit (vidro, pílulas, mesma casca e paleta) | Direção visual própria a cada projeto: paleta, tipografia, formas e casca mudam; olhe os protótipos anteriores do usuário e fuja deles |
| Direção visual "criativa" que parece jogo: sombras duras deslocadas, faixa zebrada, maiúsculas em fonte mono por toda parte, tipografia expandida, cor viva em todo botão | Software de trabalho pede registro sóbrio: superfícies claras, linhas finas, sombras suaves, caixa normal, ação principal neutra e a cor da marca só como acento. A identidade vem da paleta, da logo e das imagens, não de efeitos |
| Cards apertados, tudo colado, informação demais por bloco | Ar (14 a 16px dentro, 10 a 12px entre blocos) e só o que decide a próxima ação no card; o resto vai para a ficha |
| Subagentes despachados sem base pronta, pisando nos arquivos uns dos outros | Base completa, arquivos de cada parte criados e ligados, briefing com arquivos, prefixos, rotas e textos congelados |
| Subagente caiu e outro foi começado do zero | Retome o mesmo com uma mensagem |
| Só o caminho feliz | Um cenário por estado especial citado na spec |
| Funcionalidade que a spec não pede (dashboard extra, busca, gráfico, login social) | Corte. Se a tela realmente precisa, registre como lacuna |
| Persona de mentira só para mexer no relógio ou na integração | Relógio no chip do protótipo (`agora`, `aoAvancarRelogio`) e `proto-controles` na tela |
| E-mail, convite ou webhook citado na spec e invisível no protótipo | `Proto.bastidor` com o conteúdo definido na spec |
| Dezenas de lacunas triviais escondendo as importantes | Critério da seção Lacunas; impacto alto no topo |
| Decisões "que tomei sozinho" só no relatório final | `Proto.lacuna` dentro do protótipo |
| `type="module"`, `fetch`, CDN, sprite SVG externo, `alert` | Veja a tabela de armadilhas no `KIT.md` |
| Projeto sem logo ficou só com a palavra-marca, mesmo com o Codex instalado | Logo e imagens geradas com o `$imagegen` do Codex, conferidas e ligadas na casca (`IMAGENS.md`) |
| Dizer que está pronto sem rodar o verificador e sem olhar as fotos | Verificador com zero erros, roteiros passando e fotos revisadas antes de entregar |
| App de celular com cara de site: menu lateral, menu "hambúrguer", tabela larga, hover, modal no meio da tela | `Proto.config({ celular: true })`, `UI.appCelular` com abas embaixo, `UI.listaCel`, `UI.folha` e `UI.folhaAcoes` (`MOBILE.md`) |
| Botão principal no topo da tela, longe do polegar | A ação principal vai no `rodape` do `UI.appCelular`, presa embaixo |
| Alvos pequenos, letra miúda, campo que faz o iPhone dar zoom | Componentes do kit dentro de `.cel` (44px, 16px); zere os avisos de UX de celular do verificador |
| Nota, situação ou risco mostrados só pela cor | Cor sempre com texto ou ícone junto ("92 · Bom", "Contém amendoim") |
| Permissão do sistema pedida na abertura do app, sem explicar por quê | Explicação do app no momento em que a pessoa vai usar o recurso, e só então `UI.dialogoSistema`; a recusa tem um caminho (`MOBILE.md`) |
| Confirmação "Tem certeza?" antes de toda remoção | Remover na hora e oferecer `UI.toastDesfazer`; confirmação só para o que não tem volta |
| Gesto escondido (arrastar para apagar) como único caminho | Sempre um botão visível que faz a mesma coisa |
| Spinner girando sem dizer nada numa espera longa | `UI.esqueleto` para 1 a 10 segundos; acima disso, progresso com texto do que está acontecendo |
| App que some quando o sinal cai, numa spec que fala de uso fora de casa | `UI.configurar({ rede: true })`, cenário sem internet e telas que dizem o que funciona e o que espera o sinal |
| Ferramentas do protótipo (persona, relógio, simulação) dentro da barra do app | Ficam no recorte da câmera do quadro, como o kit faz; o app fica limpo |

## Notas por agente

- **Claude Code:** para as partes de uma onda rodarem juntas, dispare todos os subagentes dela numa mensagem só, em segundo plano. Um subagente que caiu é retomado com o SendMessage.
