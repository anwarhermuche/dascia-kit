# Logo e imagens do protótipo com o Codex ($imagegen)

Use quando o projeto é novo e não tem logo nem identidade visual no repositório (ou o usuário pede uma logo nova), e o Codex está disponível nesta máquina com a skill de sistema `$imagegen`, que vem com ele. Dá para chamar o Codex de qualquer agente: por um worker do Orca com `--agent codex`, se o Orca está em uso; por um plugin do Codex no seu agente, se houver um (veja as Notas por agente); ou pelo terminal, com `codex exec`, quando `codex --version` responde. O `$imagegen` usa a ferramenta nativa `image_gen` do Codex e não precisa de `OPENAI_API_KEY`.

Se o projeto já tem logo, fontes, cores ou telas, use o que existe: o Codex só preenche o que falta. Sem Codex, fica a palavra-marca do kit e os desenhos em SVG e CSS.

## O que gerar

Um asset por chamada do `image_gen`, todos em `<destino>/assets/img/`:

| Arquivo | Onde entra | Pedido |
|---|---|---|
| `<produto>-simbolo.png` | favicon, menu recolhido, topo do celular | 1024x1024, fundo transparente, sem texto, legível em 16px |
| `<produto>-icone-app.png` | app de celular: ícone da tela de início (`apple-touch-icon`), notificação push (`marcaMini`) | 1024x1024, fundo opaco (a Apple não aceita transparência), sem texto, símbolo centrado com margem, legível em 40px |
| `<produto>-logo.png` | entrada e menu em fundo claro | 1536x1024, fundo transparente, símbolo + o nome exato, letra a letra |
| `<produto>-logo-claro.png` | painel escuro da entrada, menu escuro | o mesmo, com as cores para fundo escuro |
| `entrada-<tema>.png` | o lado da marca na entrada (`UI.acessoPagina({ lado })`) | 1536x1024, fundo igual à cor do painel |
| `vazio-<tema>.png` | estados vazios (`UI.vazio`) | 1024x1024, fundo transparente |
| `foto-<assunto>.png` | fotos que os dados citam: anexos, fotos de serviço, produto, ambiente | 1536x1024, fotorrealista, sem texto, sem logotipo, sem rosto quando não precisa |

Entram também as outras imagens que a spec pede (capa, banner, imagem de produto, ilustração de onboarding). Documento fotografado (RG, certidão, boleto) não vira foto gerada: a prévia desenhada em CSS é mais honesta.

## Como fazer

1. Feche antes o nome do produto e a direção visual (cores com hexadecimal, formas, tipografia, clima). Elas vão no prompt; a logo herda a mesma linguagem do resto da casca.
2. No passo 4 da skill, despache o Codex em segundo plano com o prompt começando por "Use a skill $imagegen (ferramenta nativa image_gen; não use o CLI do $imagegen nem OPENAI_API_KEY)". Inclua o contexto do produto, a paleta, a lista com o nome exato de cada arquivo, o tamanho, "fundo transparente" nas logos e recortes, o texto exato da logo, a pasta de destino e a frase "não edite nenhum outro arquivo do repositório". Peça para conferir cada imagem antes de salvar e refazer com uma mudança pontual se sair errada. Diga também que o tamanho exato não importa e que nada deve ser ajustado fora do `image_gen` (o recorte e o redimensionamento vêm depois), e que cada arquivo deve ser copiado para a pasta assim que ficar pronto: sem isso, o Codex costuma parar no meio pedindo autorização. Escreva o prompt num arquivo na pasta temporária e chame o Codex do jeito que estiver à mão, nesta ordem:
   - **Orca em uso:** um worker do Orca, `orca orchestration worker-start --spec-file <pasta-temporária>/prompt-imagens.txt --worktree current --agent codex`. Ele roda na pasta do repositório e avisa com `worker_done` quando termina.
   - **Plugin do Codex no seu agente:** siga as Notas por agente.
   - **Terminal, de qualquer agente:** rode em segundo plano, fora da sandbox do agente se o seu agente tiver uma, `codex exec -s workspace-write -C <raiz-do-repositório> -o <pasta-temporária>/codex-imagens.txt - < <pasta-temporária>/prompt-imagens.txt`. O `-s workspace-write` deixa o Codex escrever na pasta do protótipo e o `-o` guarda a última mensagem dele. Se o destino fica fora do repositório, acrescente `--add-dir <destino>`; fora de um repositório Git, `--skip-git-repo-check`.
3. Acompanhe em segundo plano a pasta `assets/img` enchendo e o fim da tarefa (o worker do Orca manda `worker_done`, o `codex exec` termina, ou o plugin diz que a tarefa acabou). Enquanto isso, siga a base com a palavra-marca; nada espera pelas imagens.
4. Só mexa na pasta depois que a tarefa terminar: se você recortar ou converter enquanto o Codex ainda roda, ele percebe a mudança e devolve os originais por cima. Quando terminar, abra cada imagem PNG e olhe: o nome da logo letra por letra, o fundo transparente de verdade, nada de marca d'água nem texto inventado. Se algo saiu errado, retome a mesma tarefa pedindo só a correção: no Orca, `orca orchestration send --to dispatch:<dispatch_id> --subject 'Corrigir imagens' --body '<só a correção>'`; no terminal, `codex exec resume <id-da-sessão> -c 'sandbox_mode="workspace-write"' "<só a correção>"` na raiz do repositório (o id aparece no começo da saída do `codex exec`; `--last` no lugar do id pega a sessão mais recente da pasta); no plugin, siga as Notas por agente.
5. Prepare para a web: recorte a margem transparente das logos (Pillow num venv na pasta temporária, `img.crop(img.getbbox())`), converta as fotos e ilustrações opacas para JPEG (`sips -s format jpeg -s formatOptions 78 -Z 1600`) e apague os PNG grandes que não são mais usados.
6. Ligue no protótipo: `UI.configurar({ logo, logoClaro, marcaMini })` em `js/casca.js`, o `<link rel="icon">` no `index.html`, o `lado` da entrada, um `UI.vazio` sobrescrito em `js/casca.js` com a imagem, e um mapa de palavra do nome do arquivo para foto (por exemplo `armario` → `foto-marcenaria-armarios.jpg`) usado pelas prévias e miniaturas de foto.
7. Peça ao Codex que escreva os prompts finais num arquivo e guarde-o como `assets/img/prompts-codex.txt`. No README, diga quais imagens foram geradas pelo Codex, aponte para esse arquivo e lembre que é preciso conferir direitos e registro de marca antes de usar a logo fora do protótipo.

## Erros comuns

| Erro | Correção |
|---|---|
| Projeto sem logo ficou só com a palavra-marca, com o Codex instalado | Gere a logo e as imagens com o `$imagegen` |
| Codex chamado pelo CLI do `$imagegen` com chave de API | O `$imagegen` usa a ferramenta nativa; o CLI dele só se o usuário pedir |
| Logo com o nome errado ou letras trocadas | Confira letra por letra e retome a tarefa pedindo só a correção |
| Foto gerada no lugar de documento fotografado | Documento fica na prévia desenhada; foto gerada só para ambiente, serviço e produto |
| PNG de 2 MB em cada foto | JPEG de até 1600px e recorte das margens das logos |
| Recortou e converteu enquanto o Codex ainda rodava, e os PNG originais voltaram | Espere o `completed`, guarde os originais na pasta temporária e só então prepare |
| Asset deixado só em `~/.codex/generated_images` | Tudo que a tela usa fica em `assets/img` do protótipo |
| A tarefa do Codex terminou sem arquivos, com uma pergunta no resultado (a última mensagem do Codex) | Retome a mesma tarefa respondendo a pergunta; no próximo prompt, já diga que tamanho exato não importa e que não ajuste nada fora do `image_gen` |

## Notas por agente

- **Claude Code:** com o plugin do Codex instalado, o agente `codex:codex-rescue` aparece na lista de agentes. Despache-o em segundo plano com o prompt começando por `--write`. Ele devolve o id de uma tarefa do Codex: acompanhe com `node <pasta do plugin do Codex>/scripts/codex-companion.mjs status <id>` (o caminho está no `codex-cli-runtime` do plugin) até `completed`, ou com um Monitor que observa a pasta `assets/img`; a pergunta de uma tarefa que parou sai em `codex-companion.mjs result <id>`, e a correção vai na mesma tarefa com `--resume`. Para usar o `codex exec`, rode fora da sandbox (`dangerouslyDisableSandbox: true` no Bash).
- **Codex:** você já é o Codex. Use a skill `$imagegen` você mesmo (ela vem com o Codex, em `~/.codex/skills/.system/imagegen`), sem chamar outro Codex.
