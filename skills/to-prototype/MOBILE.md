# Protótipo de app de celular

Leia este arquivo inteiro quando o produto (ou parte dele) for um app de celular: iPhone, Android, React Native, Flutter, Expo, "app", "loja de apps". Ele diz **como** desenhar o que a spec pede no celular. Ele nunca acrescenta funcionalidade: a spec continua mandando.

Quando a spec pede algo que fere uma regra daqui (por exemplo, exigir conta antes de qualquer uso, contra a regra 6.1), o protótipo segue a spec e registra o conflito como `Proto.lacuna` com `impacto: 'alto'`, citando a regra e a fonte. Quem decide é o dono da spec.

As regras vêm de uma pesquisa com as fontes conferidas em dezembro de 2026. Cada uma diz a força da evidência: **forte** (estudo controlado, metanálise, norma como a WCAG, lei ou regra de loja), **média** (guia oficial da Apple ou do Google, estudo prático grande da NN/g, da Baymard ou de Steven Hoober) ou **fraca** (estudo pequeno ou opinião sem dados). Não cite como fato o que está no anexo do fim.

Tela de referência: 390 x 844 (iPhone 12 a 14). Nesse tamanho, 1 pt do iOS é cerca de 1 px de CSS e 1 dp do Android.

## O kit já faz

`Proto.config({ celular: true })` e `UI.appCelular` já entregam a maior parte destas regras: alvos de 44px (48px nos cantos), texto de 16px, campos de 48px com letra de 16px, abas embaixo com ícone e rótulo, voltar com o nome da tela anterior, ação principal presa embaixo (`rodape`), folhas (`UI.folha`, `UI.folhaAcoes`), janela do sistema (`UI.dialogoSistema`), câmera (`UI.camera`), push (`UI.push`), sem internet (`UI.online`, `rede: true`), esqueleto (`UI.esqueleto`), "Desfazer" de 10 segundos (`UI.toastDesfazer`), foco que entra nas folhas, `role="status"` nos avisos e `prefers-reduced-motion`. A API está no `KIT.md`, seção "App de celular".

O verificador avisa, nas telas de celular: alvo menor que 44 x 44 (e menor que 24 x 24), letra menor que 11px, texto corrido abaixo de 15px, campo com letra menor que 16px, contraste abaixo de 4,5:1 (3:1 no texto grande), mais de 5 abas, botão só com ícone sem `aria-label` e imagem sem `alt`. O resto desta lista é com você, olhando as fotos.

## 1. Alvos de toque

**1.1 Todo alvo com pelo menos 44 x 44; botão de ação com 48 a 56 de altura.** Apple: 44 x 44 pt é o padrão. Android: 48 x 48 dp. Parhi, Karlson e Bederson (MobileHCI 2006, polegar de uma mão): 9,2 mm (cerca de 55px) para toques isolados e 9,6 mm para toques em sequência, sem perda de desempenho. Forte. Fontes: developer.apple.com/design/human-interface-guidelines/accessibility, developer.android.com/guide/topics/ui/accessibility/apps, cs.umd.edu/~bederson/images/pubs_pdfs/p203-parhi.pdf. No kit: tudo dentro de `.cel` já nasce assim; ícone de 24px dentro de área de 44 a 48px; teclado numérico ou grade de escolha rápida com células de 56px.

**1.2 Nunca menos que 24 x 24.** WCAG 2.2, critério 2.5.8 (AA). Forte. Fonte: w3.org/WAI/WCAG22/Understanding/target-size-minimum. 24px é o piso legal, não a meta.

**1.3 Espaço entre alvos: 12px entre botões com fundo, cerca de 24px entre ícones soltos.** Apple. Média. No kit: `rodape`, `folha-pe` e `.grupo-botoes` já usam 12px.

**1.4 Nos cantos, alvos maiores.** Hoober (2017, mais de 1.300 observações): para pegar 95% dos toques, cerca de 7 mm no centro e cerca de 12 mm nos cantos. Média. Fonte: uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php. No kit: voltar e ícones da barra de navegação com 48px; não ponha dois ícones pequenos lado a lado num canto.

## 2. Como a pessoa segura o celular

**2.1 Conteúdo principal no meio; abas e ações nas bordas.** Hoober (2017): a pessoa lê e toca melhor no centro e rola para trazer o que interessa ao meio. Média. No kit: o resultado ou a lista principal no miolo; o fim da rolagem tem folga para o último item subir.

**2.2 O que se usa toda hora na metade de baixo, sem tratar o topo como proibido.** Hoober (2013, 1.333 observações): 49% usam uma mão, 36% seguram com uma e tocam com a outra, 15% usam as duas; a pegada muda o tempo todo. Média. Fonte: uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php. No kit: a ação principal vai no `rodape`; o topo tem voltar, título e ações eventuais.

**2.3 Um botão de destaque por tela, no máximo dois, e nunca destrutivo.** Apple (Buttons). Média. No kit: `.btn-primario .btn-grande` no `rodape`; o resto em `.btn` ou `.btn-link`.

## 3. Navegação

**3.1 Barra de abas visível embaixo, com 3 a 5 destinos; nada de menu hambúrguer para as seções principais.** NN/g (2016, 179 pessoas): no celular, a navegação escondida foi usada em 57% dos casos, contra 86% da visível, e as tarefas levaram cerca de 15% mais tempo. Material: 3 a 5 destinos. Média. Fonte: nngroup.com/articles/hamburger-menus. No kit: `abas` do `UI.appCelular`; mais de 5 seções vira uma aba "Mais" ou vai para dentro das telas.

**3.2 Toda aba com ícone e rótulo sempre visível; a ativa muda cor e peso.** Apple (Tab bars) e NN/g (2014): quase nenhum ícone é universal. Média. Fonte: nngroup.com/articles/icon-usability. No kit: já é assim.

**3.3 Abas em toda tela de primeiro nível, só para navegar, nunca desabilitadas.** Apple (Tab bars). Média. Uma aba sem conteúdo mostra o estado vazio (16.1). Uma ação como "Escanear" pode ser aba, mas abre uma tela, não executa nada direto.

**3.4 Toda tela de dentro tem "Voltar" visível no topo; o gesto é só atalho.** Apple (Gestures). Média. No kit: `voltar` e `voltarRotulo` (o nome da tela anterior). Folha tem "Fechar"; modal de tela cheia tem "Cancelar".

## 4. Tempo de resposta

**4.1 Todo toque muda algo na tela em até 100 ms.** Nielsen (0,1 s parece instantâneo; 1 s mantém o fluxo; 10 s é o limite da atenção). Kaaresoja, Brewster e Lantz (ACM TAP 2014): feedback visual entre 30 e 85 ms parece simultâneo; a qualidade cai entre 100 e 150 ms. Forte. Fontes: nngroup.com/articles/response-times-3-important-limits, dcs.gla.ac.uk/~stephen/papers/TAP%20-%20kaaresoja.pdf. No kit: os botões já encolhem ao toque. Ação demorada troca o botão por "carregando" na hora e bloqueia o segundo toque.

**4.2 Abaixo de 1 s, nenhum indicador de carregamento.** NN/g (2023). Média. Um spinner que pisca 200 ms parece defeito.

**4.3 De 1 a 10 s, mostre algo na hora: esqueleto na tela inteira, spinner num bloco.** NN/g e Apple. Média para "mostrar algo". Fraca para "esqueleto é melhor que spinner": o único estudo controlado (Mejtoft e outros, 2018, 14 pessoas) não achou diferença. No kit: `UI.esqueleto`.

**4.4 Acima de 10 s, barra com etapas ou porcentagem, e a pessoa pode sair e ser avisada.** Nielsen e Apple. Média. Para uma análise por IA que leva vários segundos, mostre as etapas reais ("Lendo o rótulo, 2 de 3") em vez de um spinner mudo. Combine com `UI.passos` ou uma barra da parte.

**4.5 A barra de progresso anda sempre e com ritmo honesto.** Apple; Harrison, Yeo e Hudson (CHI 2010). Forte. Se travar, mostre mensagem e ação ("Está demorando mais que o normal. Tentar de novo").

## 5. Formulários

**5.1 Rótulo visível acima do campo; placeholder só como exemplo.** Penzo (2006, rastreamento ocular): rótulo em cima leva o olho ao campo em cerca de 50 ms, contra cerca de 500 ms com rótulo à esquerda. NN/g (2014): placeholder some ao digitar. Média. No kit: `.campo` com `<label for>` em cima.

**5.2 Uma coluna só.** CXL (2016, 702 pessoas, medido no computador): 15,4 s mais rápido. Média. Exceção: pares curtos e ligados, como mês e ano.

**5.3 Valide quando a pessoa sai do campo, não enquanto digita (senha é exceção).** Wroblewski e Etre (2009): validação na linha deu mais 22% de sucesso, menos 22% de erros e menos 42% de tempo; validar ao entrar no campo foi o pior. Média. No protótipo, a validação acontece no envio (`<form data-acao>`); erros por campo em `UI.erro`.

**5.4 Erro em texto, embaixo do campo, dizendo como corrigir, sem apagar o que foi digitado.** WCAG 3.3.1 (A) e 3.3.3 (AA); NN/g (2023). Forte. Ex.: "Falta um dígito no CEP. Ele tem 8 números." No kit: guarde `ctx.form` no rascunho e preencha de volta.

**5.5 O teclado certo para cada campo.** Baymard (2015): 54% dos sites móveis não abriam o teclado certo, e o teclado errado gerou mais erros. Média. `type="email"`, `type="tel"`, `inputmode="numeric"` (código, CEP), `inputmode="decimal"` (peso, preço); em e-mail e códigos, `autocapitalize="off" autocorrect="off" spellcheck="false"`.

**5.6 Preenchimento automático ligado.** Google (2024): com autofill, 75% menos abandono e cerca de 35% menos tempo (correlação, como o próprio Google avisa). Média. `autocomplete="email"`, `"name"`, `"tel"`, `"postal-code"`, `"new-password"`, `"current-password"`, `"one-time-code"`. Código por SMS num campo só.

**5.7 Só os campos necessários; opcionais escondidos e marcados "(opcional)".** Baymard: o ideal fica perto de 8 campos num checkout. Média.

**5.8 Nunca peça de novo o que a pessoa já informou.** WCAG 3.3.7 (A). Forte.

**5.9 Com o teclado aberto, o campo e o botão de seguir continuam visíveis.** Baymard (o teclado ocupa perto de metade da tela) e WCAG 2.4.11 (AA). Forte. Num fluxo longo, o botão "Continuar" fica no `rodape` ou logo depois do último campo.

## 6. Primeira experiência e cadastro

**6.1 Deixe usar a função principal antes de exigir conta.** Apple App Review 5.1.1(v); Baymard: 18% desistem quando a conta é obrigatória. Forte. Se a spec exige conta antes, siga a spec e registre a lacuna.

**6.2 Convite para criar conta depois do primeiro resultado, aproveitando o que já foi informado, com "Agora não".** Baymard. Média.

**6.3 Login sem teste de memória.** WCAG 3.3.8 (AA): permitir colar, gerenciador de senhas, link por e-mail, passkey, Apple ou Google. Forte. Se existe conta, existe "Excluir conta" (Apple 5.1.1(v)).

**6.4 Nada de tutorial em cartões; ensine no momento do uso.** NN/g (2020, 70 pessoas): o tutorial não aumentou o sucesso (91% contra 94%) e deixou as tarefas parecendo mais difíceis. Apple (Onboarding). Média. No máximo uma tela de boas-vindas; dicas uma vez, perto do elemento.

**6.5 No máximo uma ou duas perguntas antes do primeiro uso, e só se mudarem o resultado; o resto com bom padrão.** Apple (Onboarding). Média. Use `UI.passos` para mostrar quanto falta.

## 7. Permissões (câmera, notificações, localização, fotos)

**7.1 Peça quando a pessoa toca na função que precisa da permissão, nunca na abertura do app.** Apple (Privacy) e Android. Média. Câmera ao tocar em "Escanear"; notificação ao ligar um lembrete.

**7.2 Antes da janela do sistema, uma frase do próprio app explicando o porquê.** Tan e outros (CHI 2014, 772 pessoas): com explicação, 73,6% aprovaram; sem, 65,8%. Forte. Fonte: people.eecs.berkeley.edu/~daw/papers/perm-chi14.pdf. **iOS:** um botão só, "Continuar" (nunca "Permitir"), sem fechar nem cancelar, sem desenhar a janela do sistema nem apontar para "Permitir" (regras da Apple). **Android:** inclua "Agora não". No kit: mostre a explicação dentro da própria tela da função (por exemplo, a aba Escanear antes de abrir a câmera), com o botão no `rodape`, e só depois `UI.dialogoSistema`. Assim ela não é uma tela empilhada: não precisa de Voltar (3.4) e a pessoa sai pelas abas. A frase da janela do sistema também é específica ("Para ler o código de barras dos produtos").

**7.3 Se a pessoa negar, o app continua útil.** Android; Apple App Review 5.1.1(iv); NN/g (2019). Forte. Sem tela de bloqueio: diga o que ficou de fora, ofereça o caminho alternativo ("Digitar código", "Buscar pelo nome") e um link para os ajustes. Faça um cenário de permissão negada.

**7.4 Nada depende de notificação; marketing desligado por padrão.** Apple App Review 4.5.4. Forte.

## 8. Leitura

**8.1 Texto corrido com 16 a 17px; nada essencial abaixo de 11 a 12px.** Apple: corpo de 17 pt e mínimo de 11 pt. Material: corpo de 16. Google Lighthouse: menos de 12px é difícil no celular. Média. No kit: `.cel` usa 16px; legendas e abas com 11,5 a 14px.

**8.2 Contraste de texto de 4,5:1; texto grande (24px, ou 18,66px em negrito) com 3:1.** WCAG 1.4.3 (AA). Forte. Cinza claro em fundo branco costuma falhar.

**8.3 Borda de campo, ícone que tem sentido, foco e gráfico com 3:1.** WCAG 1.4.11 (AA). Forte.

**8.4 A tela aguenta o texto 200% maior.** WCAG 1.4.4 (AA); Apple (texto do corpo vai de 17 a 53 pt no maior tamanho). Forte. Nada de `height` fixa em cards e botões; use `min-height` e deixe linhas quebrarem.

**8.5 Blocos de texto com até 70 caracteres por linha, alinhados à esquerda, entrelinha de 1,4 a 1,5.** Baymard (2022) e WCAG 1.4.8. Média.

**8.6 Frases curtas, títulos que dizem o resultado, botões com verbo.** NN/g (2016 e 2017). Média. "Este produto é ultraprocessado", "Salvar lista", nunca "OK".

## 9. Cor e situação

**9.1 Cor nunca é o único sinal.** WCAG 1.4.1 (A); National Eye Institute: cerca de 1 em cada 12 homens tem deficiência na visão de cores, e a mais comum confunde vermelho e verde. Forte. Toda situação tem cor e texto ou ícone. Teste a foto em tons de cinza.

**9.2 Nota em semáforo sempre com palavra e forma.** Mesma base. Forte. Selo com cor, ícone e palavra ("92 · Bom", "Evite"); o nome acessível inclui a palavra.

## 10. Gestos

**10.1 Todo gesto tem um botão que faz a mesma coisa.** WCAG 2.5.1 (A) e 2.5.7 (AA); Apple. Forte. Folha que fecha arrastando tem "Fechar"; carrossel tem setas; reordenar tem "Mover".

**10.2 Deslizar num item da lista só para ação destrutiva, e sempre com equivalente num menu.** NN/g (2017): quase ninguém descobre ações escondidas no deslizar. Fraca, mas a parte do equivalente é forte (10.1). No protótipo, prefira o botão visível; o gesto é opcional.

## 11. Remover, confirmar e errar

**11.1 Ação comum e reversível: remova na hora e ofereça "Desfazer" por cerca de 10 segundos, em vez de perguntar "Tem certeza?".** Apple (Alerts); NN/g (2018): confirmação demais vira hábito e ninguém lê; Material: aviso com ação dura 10 s. Média. No kit: `UI.toastDesfazer`.

**11.2 Confirme só o raro, irreversível ou caro, com botões de verbo ("Excluir conta" e "Cancelar"), nunca "Sim" e "Não".** NN/g (2018) e Apple. Média. No kit: `UI.folhaAcoes` com `perigo: true`.

**11.3 Erro do sistema perto do problema, em linguagem humana, com saída e sem perder o que foi feito.** NN/g (2023). Média. Nunca "Erro 500": "Não conseguimos ler a foto. A luz estava fraca. Tente perto de uma janela.", com "Tentar de novo" e o caminho alternativo.

## 12. Retorno e vibração

**12.1 Toda ação tem resultado visível; botões importantes têm os estados normal, pressionado, carregando, sucesso e desabilitado (desabilitado diz por quê).** Nielsen (visibilidade do estado do sistema). Média.

**12.2 Vibração só complementa o visual.** Hoggan, Brewster e Johnston (CHI 2008); Apple. Média. O navegador do iPhone não vibra: anote no protótipo onde haveria vibração e garanta o sinal visual.

## 13. Opções e padrões

**13.1 Corte opções quando a escolha é difícil, não por um número fixo.** Scheibehenne e outros (2010, metanálise de 50 experimentos): o efeito médio do excesso de escolhas foi quase zero; Chernev e outros (2015, metanálise): pesa quando as opções são complexas ou a pessoa não sabe o que prefere. A Lei de Hick não justifica limite fixo de itens. Forte. Decisão difícil (plano, alternativa): 2 a 4 opções bem diferentes, a diferença em palavras e uma recomendada.

**13.2 Pré-selecione o que ajuda; nunca marque consentimento sozinho, nem conclua uma compra sem a pessoa confirmar.** Jachimowicz e outros (2019, metanálise, 73.675 pessoas): o padrão muda bastante a decisão. GDPR e LGPD: caixa pré-marcada não vale como consentimento. Forte. Um consentimento por finalidade, começando desmarcado. Deixar um plano já escolhido na tela de assinatura é permitido, desde que o preço esteja à vista e a compra ainda peça confirmação (a janela da loja).

## 14. Tela de assinatura (paywall)

**14.1 O valor cobrado é o preço mais visível.** Apple (assinaturas) e Google Play (violação mostrar o anual com o mensal em destaque). Forte. "US$ 39,99 por ano" grande; "cerca de US$ 0,77 por semana" pequeno e embaixo.

**14.2 Teste grátis com duração, preço depois, data da cobrança e como cancelar, na mesma tela.** Apple, Google Play, lei federal ROSCA nos EUA (a regra "click to cancel" da FTC foi anulada pela Justiça em julho de 2025) e lei da Califórnia AB 2863. Forte. Logo acima do botão: "3 dias grátis. Depois, US$ 39,99 por ano, cobrado em 18/12. Cancele quando quiser." Sem contagem regressiva falsa e sem "X" escondido.

**14.3 "Restaurar compras", Termos, Privacidade e "Gerenciar ou cancelar" fáceis de achar.** Apple e Google Play; no Brasil, CDC art. 49 (7 dias de arrependimento). Forte.

## 15. Câmera e leitura de código

**15.1 Visor em tela cheia, com moldura e uma frase de orientação que muda.** Vázquez e Steinfeld (ACM TOCHI 2014): orientação em tempo real melhorou bastante a qualidade das fotos. Média. No kit: `UI.camera` numa tela `{ semTopo: true, escura: true }`, com `dica` ("Aponte para o código de barras", "Chegue mais perto", "Mais luz") e lanterna em `extra`.

**15.2 Confirme a leitura na hora.** Mesma base de 4.1 e 12.2. Média. No kit: `UI.camera({ lido: true })` pinta a moldura de verde com check; o resultado sobe de baixo em menos de 1 s; se a análise demora, mostre as etapas (4.4).

**15.3 Sempre um caminho sem câmera.** Android; Apple App Review 5.1.1(iv). Forte. Use o caminho alternativo que a spec tiver (por exemplo, "Digitar código"), visível no visor (`extra`). Se a spec não tiver nenhum, não invente: registre a lacuna ("Quem nega a câmera fica sem saída?"). Captura automática sem botão é prática comum, mas nenhum estudo compara as duas.

## 16. Vazio, sem internet e erro

**16.1 Tela vazia diz por que está vazia e dá o próximo passo.** NN/g (2021). Média. No kit: `UI.vazio(titulo, texto, botao)`.

**16.2 Sem internet: avise sem bloquear e mostre o que está salvo, com a data.** Nielsen (visibilidade do estado). Fraca (não há estudo específico). No kit: `UI.configurar({ rede: true })` liga a faixa "Sem internet. Mostrando o que está salvo no aparelho."; funções que pedem rede continuam visíveis e explicam ao tocar; `aoMudarRede` sincroniza a fila quando o sinal volta.

**16.3 Cada tela principal tem as variações carregando, vazio, erro, sem internet e sem permissão.** NN/g. Média. Cada variação vira um cenário de um clique.

## 17. Acessibilidade

**17.1 `<button>` e `<a>` de verdade, com nome acessível igual ao texto visível; ícone sozinho com `aria-label`; imagem decorativa com `alt=""`.** WCAG 1.1.1, 4.1.2 e 2.5.3 (A). Forte.

**17.2 A ordem do foco segue a ordem visual; o foco entra na folha e volta ao fechar.** WCAG 2.4.3 (A). Forte. No kit: o foco já entra em folhas, folhas de ações e janelas do sistema.

**17.3 Avisos de situação anunciados sem roubar o foco.** WCAG 4.1.3 (AA). Forte. No kit: avisos, push, sem internet e dica da câmera já usam `role="status"`.

**17.4 "Reduzir movimento" desliga animações que não são essenciais.** Apple; WCAG 2.3.3. Forte. O kit já respeita `prefers-reduced-motion`.

**17.5 Funciona em 320px de largura e com o celular deitado.** WCAG 1.3.4 e 1.4.10 (AA). Forte. Nada de largura fixa maior que 320px.

**17.6 Nada com ação some em menos de 10 segundos.** WCAG 2.2.1 (A). Forte. No kit: o "Desfazer" fica 10 s.

## Anexo: o que não tem evidência

Não cite como fato: o limiar de Doherty de 400 ms (o artigo de 1982 não traz esse número); o tamanho do dedo do MIT Touch Lab; o espaço de 8 dp do Material; taxas de aceite de notificação "pedindo na abertura contra depois"; "81% mais aceite" atribuído a Tan; o estudo das geleias como regra; UI otimista (sem estudo; use só em ação reversível, com "Desfazer"); captura automática contra manual na câmera (sem estudo). As áreas seguras de cerca de 47px em cima e 34px embaixo são referência prática dos iPhones 12 a 14, não número oficial.

## Ver o quadro do computador numa foto

O verificador fotografa as telas de celular a 390 de largura, sem o quadro. Para ver o aparelho desenhado (barra de status, recorte da câmera com as ferramentas do protótipo, indicador de início):

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1280,900 --screenshot=<pasta-temporária>/quadro.png "file://<destino>/index.html#/<rota>"
```

Rode fora da sandbox do agente, se o seu agente tiver uma, como o verificador (veja as Notas por agente do `KIT.md`). O verificador só fotografa o estado inicial de cada tela e o começo de cada cenário: todo estado que você precisa ver numa foto (pagamento, folha aberta, permissão negada, leitura com erro) vira um cenário, o que a regra 16.3 já pede.

## Lista de conferência

Passe tela por tela nas fotos de 390. As marcadas com (v) o verificador já avisa.

- (v) 1.1 Todo alvo com 44 x 44 ou mais; botões de ação com 48 a 56 de altura.
- (v) 1.2 Nenhum alvo menor que 24 x 24.
- 1.3 12px entre botões com fundo; cerca de 24px entre ícones soltos.
- 1.4 Ícones de canto com 48 x 48 e espaço livre em volta.
- 2.1 Conteúdo principal no meio; abas e ações nas bordas.
- 2.2 O que se usa toda hora na metade de baixo.
- 2.3 Um ou dois botões de destaque por tela, nenhum destrutivo.
- (v) 3.1 Abas embaixo, de 3 a 5; nada de hambúrguer nas seções principais.
- 3.2 Toda aba com ícone e rótulo; a ativa muda cor e peso.
- 3.3 Abas em toda tela de primeiro nível; nenhuma desabilitada.
- 3.4 Toda tela de dentro com "Voltar"; folhas com "Fechar".
- 4.1 Todo toque muda algo em até 100 ms; ação demorada mostra "carregando" no botão.
- 4.2 Nenhum indicador para espera abaixo de 1 s.
- 4.3 Esperas de 1 a 10 s com esqueleto ou spinner no bloco.
- 4.4 Esperas acima de 10 s com etapas ou porcentagem, e dá para sair.
- 4.5 Barra de progresso anda sempre e com ritmo honesto.
- 5.1 Rótulo visível acima de cada campo; placeholder só como exemplo.
- 5.2 Formulário numa coluna.
- 5.3 Erro aparece ao sair do campo ou no envio, nunca ao entrar.
- 5.4 Erro em texto embaixo do campo, dizendo como corrigir, sem apagar o digitado.
- 5.5 `type` e `inputmode` certos; autocorreção desligada onde não serve.
- 5.6 `autocomplete` nos campos que o aparelho sabe preencher.
- 5.7 Só os campos necessários; opcionais marcados "(opcional)".
- 5.8 Nada pedido duas vezes no mesmo fluxo.
- 5.9 Campo e botão de seguir visíveis com o teclado aberto.
- 6.1 A função principal funciona antes da conta (ou a lacuna está registrada).
- 6.2 Convite para criar conta só depois do primeiro resultado, com "Agora não".
- 6.3 Login com Apple, Google, link por e-mail ou passkey; colar permitido; "Excluir conta" existe.
- 6.4 Sem tutorial em cartões; dicas no contexto, uma vez.
- 6.5 No máximo uma ou duas perguntas antes do primeiro uso.
- 7.1 Permissão pedida só ao tocar na função.
- 7.2 Explicação antes da janela do sistema (iOS: um botão "Continuar"; Android: com "Agora não").
- 7.3 Permissão negada tem alternativa e link para os ajustes, sem bloqueio.
- 7.4 Nada depende de notificação; marketing desligado por padrão.
- (v) 8.1 Corpo com 16 a 17px; nada essencial abaixo de 11 a 12px; campos com 16px.
- (v) 8.2 Contraste de texto de 4,5:1 (texto grande 3:1).
- 8.3 Bordas de campo, ícones, foco e gráficos com 3:1.
- 8.4 A tela aguenta texto 200% maior.
- 8.5 Blocos de texto com até 70 caracteres, alinhados à esquerda.
- 8.6 Frases curtas, títulos com o resultado, botões com verbo.
- 9.1 Nada passado só por cor; a foto faz sentido em tons de cinza.
- 9.2 Nota em semáforo com palavra, forma e nome acessível.
- 10.1 Todo gesto tem botão equivalente.
- 10.2 Deslizar só para ação destrutiva e com equivalente.
- 11.1 Remoção reversível com "Desfazer", não confirmação.
- 11.2 Confirmação só no raro, irreversível ou caro, com botões de verbo.
- 11.3 Erros em linguagem humana, com causa provável e saída.
- 12.1 Botões importantes com os estados normal, pressionado, carregando, sucesso e desabilitado.
- 12.2 Toda vibração anotada tem sinal visual.
- 13.1 Escolha difícil com 2 a 4 opções claras e uma recomendada.
- 13.2 Consentimento e plano pago nunca pré-marcados; um consentimento por finalidade.
- 14.1 No paywall, o valor cobrado é o preço mais visível.
- 14.2 Teste grátis com duração, preço depois, data da cobrança e como cancelar.
- 14.3 "Restaurar compras", Termos, Privacidade e "Gerenciar ou cancelar" fáceis de achar.
- 15.1 Visor com moldura e frase de orientação.
- 15.2 Leitura confirmada na hora, com sinal visual e resultado subindo.
- 15.3 O caminho sem câmera da spec visível no visor (ou a lacuna registrada).
- 16.1 Toda lista tem estado vazio com explicação e próximo passo.
- 16.2 Sem internet: faixa de aviso e o que está salvo, sem bloquear.
- 16.3 Telas principais com cenários de carregando, vazio, erro, sem internet e sem permissão.
- (v) 17.1 Controles de verdade com nome acessível; ícone sozinho com `aria-label`; imagem com `alt`.
- 17.2 Foco na ordem visual; entra e sai certo das folhas.
- 17.3 Avisos em `role="status"` ou `aria-live`.
- 17.4 "Reduzir movimento" respeitado.
- 17.5 Funciona em 320px e com o celular deitado.
- 17.6 Nada com ação some em menos de 10 segundos.
