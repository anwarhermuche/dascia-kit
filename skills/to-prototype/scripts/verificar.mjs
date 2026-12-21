#!/usr/bin/env node
/*
 * Verificador do protótipo navegável (skill to-prototype).
 *
 * Uso:  node verificar.mjs <pasta-do-prototipo> [--fotos <pasta>] [--so <prefixo>] [--sem-cliques] [--max-paginas 300]
 *
 * Abre o index.html num Chrome sem janela (file://, igual ao duplo clique), percorre todas as telas
 * e cenários, clica em cada ação (e no que aparece depois dela: modal, confirmação, passo seguinte),
 * preenche formulários, roda os roteiros e aponta: erro de script, recurso que não carregou, tela
 * inexistente, link ou botão morto, ação não registrada, ação sem efeito, imagem quebrada, texto
 * "undefined", rolagem lateral no celular, dependência da internet e furos na cobertura das histórias.
 * Nas telas de celular, avisa também o que fere a UX com evidência (MOBILE.md): alvo de toque pequeno,
 * letra miúda, campo que faz o iPhone dar zoom, contraste baixo, mais de 5 abas, ícone sem nome, imagem sem alt.
 * --so /admin limita a checagem às telas que começam com /admin (útil com várias pessoas construindo).
 * Sai com código 1 se houver ERROS. Sem dependências: só Node 22+ e Chrome, Chromium, Edge ou Brave.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opc = { pasta: null, fotos: null, cliques: true, maxPaginas: 300, porPadrao: 3, so: '' };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--fotos') opc.fotos = resolve(argv[++i]);
  else if (a === '--sem-cliques') opc.cliques = false;
  else if (a === '--max-paginas') opc.maxPaginas = Number(argv[++i]) || 300;
  else if (a === '--so') opc.so = '/' + String(argv[++i] || '').replace(/^\//, '');
  else if (a === '-h' || a === '--help') { console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 17).join('\n')); process.exit(0); }
  else opc.pasta = resolve(a);
}
if (!opc.pasta) { console.error('Uso: node verificar.mjs <pasta-do-prototipo> [--fotos <pasta>] [--so <prefixo>] [--sem-cliques]'); process.exit(2); }
const index = join(opc.pasta, 'index.html');
if (!existsSync(index)) { console.error('Não achei ' + index); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.error('Precisa de Node 22 ou mais novo (WebSocket nativo). Versão atual: ' + process.version); process.exit(2); }

function acharNavegador() {
  const c = [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'
  ];
  return c.find((p) => p && existsSync(p));
}

const navegador = acharNavegador();
if (!navegador) { console.error('Não achei Chrome, Chromium, Edge ou Brave. Defina CHROME=/caminho/do/navegador.'); process.exit(2); }

const perfil = mkdtempSync(join(tmpdir(), 'proto-verificar-'));
const proc = spawn(navegador, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-extensions',
  // o verificador troca de tela milhares de vezes; sem isto o Chrome passa a ignorar as trocas
  '--disable-ipc-flooding-protection', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--window-size=1280,800', 'about:blank'
], { stdio: 'ignore' });

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function encerrar(cod) {
  try { proc.kill('SIGKILL'); } catch { /* já fechou */ }
  await esperar(150);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* temporário */ }
  process.exit(cod);
}

let porta = null;
for (let i = 0; i < 150 && !porta; i++) {
  const f = join(perfil, 'DevToolsActivePort');
  if (existsSync(f)) porta = readFileSync(f, 'utf8').split('\n')[0].trim();
  else await esperar(100);
}
if (!porta) { console.error('O navegador não abriu a porta de depuração.'); await encerrar(2); }

let alvo = null;
for (let i = 0; i < 50 && !alvo; i++) {
  try {
    const lista = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
    alvo = lista.find((t) => t.type === 'page');
  } catch { /* ainda subindo */ }
  if (!alvo) await esperar(100);
}
if (!alvo) { console.error('Não achei a aba do navegador.'); await encerrar(2); }

const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((ok, falha) => { ws.onopen = ok; ws.onerror = falha; });
let seq = 0;
const pendentes = new Map();
const ouvintes = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pendentes.has(d.id)) {
    const p = pendentes.get(d.id);
    pendentes.delete(d.id);
    if (d.error) p.falha(new Error(d.error.message)); else p.ok(d.result);
  } else if (d.method) ouvintes.forEach((f) => f(d));
};
const cdp = (method, params = {}) => new Promise((ok, falha) => {
  const id = ++seq;
  pendentes.set(id, { ok, falha });
  ws.send(JSON.stringify({ id, method, params }));
});
function esperarEvento(nome, ms = 15000) {
  return new Promise((ok) => {
    const t = setTimeout(() => { ouvintes.splice(ouvintes.indexOf(f), 1); ok(null); }, ms);
    const f = (d) => { if (d.method === nome) { clearTimeout(t); ouvintes.splice(ouvintes.indexOf(f), 1); ok(d.params); } };
    ouvintes.push(f);
  });
}
async function avaliar(fn, ...args) {
  const expr = `(${fn.toString()})(...${JSON.stringify(args)})`;
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) {
    const ex = r.exceptionDetails.exception;
    throw new Error((ex && (ex.description || ex.value)) || r.exceptionDetails.text);
  }
  return r.result.value;
}

// ---------- coleta de problemas ----------

const erros = [];
const avisos = [];
const vistos = new Set();
let ondeEstou = '(carregando)';
let chaveAtual = '(carregando)';
const raiz = pathToFileURL(opc.pasta).href;
function anotar(lista, onde, msg, chave) {
  if (opc.so && !String(chave || onde).startsWith(opc.so)) return; // --so: só o que acontece nas telas da parte
  msg = String(msg).split(raiz).join('.').replace(/\s+/g, ' ').trim();
  const k = (chave || onde) + '|' + msg;
  if (vistos.has(k)) return;
  vistos.add(k);
  lista.push({ onde, msg });
}
const urls = new Map();
ouvintes.push((d) => {
  const p = d.params;
  if (d.method === 'Runtime.exceptionThrown') {
    const ex = p.exceptionDetails;
    const msg = (ex.exception && ex.exception.description ? ex.exception.description.split('\n')[0] : ex.text);
    anotar(erros, ondeEstou, 'erro de script: ' + msg, chaveAtual);
  } else if (d.method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert')) {
    const texto = p.args.map((a) => a.value ?? a.description ?? '').join(' ');
    if (!texto.startsWith('[proto]')) anotar(erros, ondeEstou, 'console.error: ' + texto.slice(0, 300), chaveAtual);
  } else if (d.method === 'Log.entryAdded' && p.entry.level === 'error' && !/^Failed to load resource/.test(p.entry.text)) {
    anotar(erros, ondeEstou, p.entry.text, chaveAtual);
  } else if (d.method === 'Network.requestWillBeSent') {
    urls.set(p.requestId, p.request.url);
    if (/^https?:/.test(p.request.url)) anotar(avisos, 'geral', 'busca recurso na internet (o protótipo deve abrir offline): ' + p.request.url);
  } else if (d.method === 'Page.javascriptDialogOpening') {
    anotar(erros, ondeEstou, 'usa ' + p.type + '() do navegador ("' + String(p.message).slice(0, 60) + '"); troque por um modal ou aviso na própria tela', chaveAtual);
    cdp('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  } else if (d.method === 'Network.loadingFailed' && !p.canceled) {
    const u = urls.get(p.requestId) || '?';
    anotar(erros, ondeEstou, 'recurso não carregou: ' + u + (p.errorText ? ' (' + p.errorText + ')' : ''), chaveAtual);
  }
});

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Log.enable');
await cdp('Network.enable');

async function viewport(celular) {
  await cdp('Emulation.setDeviceMetricsOverride', celular
    ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
    : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
}
await viewport(false);

const url = pathToFileURL(index).href + '#/_mapa';
const carregou = esperarEvento('Page.loadEventFired');
await cdp('Page.navigate', { url });
await carregou;
await esperar(400);

const temProto = await avaliar(() => typeof window.Proto === 'object' && typeof window.Proto._relatorio === 'function');
if (!temProto) {
  anotar(erros, 'index.html', 'o kit não carregou (window.Proto não existe). Confira <script src="proto/proto.js">.');
  imprimir(null);
  await encerrar(1);
}
const rel = await avaliar(() => Proto._relatorio());
if (!rel.pronto) anotar(erros, 'index.html', 'Proto.iniciar() não foi chamado (ou quebrou antes). Confira a última linha do index.html.');
const dentro = (c) => !opc.so || String(c).startsWith(opc.so);
if (!opc.so) rel.erros.forEach((e) => anotar(erros, e.tela || 'registro', e.onde + (e.msg ? ': ' + e.msg : '')));

// ---------- funções que rodam dentro do navegador ----------

function auditar() {
  const app = document.getElementById('app');
  const p = [];
  const a = [];
  const links = [];
  const rel = Proto._relatorio();
  const acoes = new Set(rel.acoes);
  const padrao = Proto._padrao(decodeURI(location.hash.slice(1)));
  const tela = rel.telas.find((t) => t.caminho === padrao);
  const celular = window.innerWidth < 500 && tela && tela.celular;
  const rotulo = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || el.title || el.outerHTML.slice(0, 60)).trim().replace(/\s+/g, ' ').slice(0, 60);
  const err = app.querySelector('.proto-404');
  if (err) p.push('tela com erro: ' + err.innerText.replace(/\s+/g, ' ').slice(0, 200));
  const texto = (app.innerText || '').trim();
  if (texto.length < 15 && !app.querySelector('img,svg,canvas,video,iframe')) p.push('tela vazia ou quase vazia');
  const suspeito = texto.match(/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|lorem ipsum|Invalid Date/i);
  if (suspeito) p.push('texto suspeito na tela: "' + suspeito[0] + '"');
  const tratado = '[data-acao],[data-ir],[data-fora],[data-ao-mudar],[data-ao-digitar],[onclick]';
  app.querySelectorAll('a').forEach((el) => {
    if (el.closest(tratado)) return;
    const h = el.getAttribute('href');
    if (h == null || h === '' || h === '#') p.push('link morto: "' + rotulo(el) + '"');
    else if (h.startsWith('#/')) { if (Proto._existe(h.slice(1))) links.push(h.slice(1)); else p.push('link para tela inexistente: ' + h); }
    else if (/^javascript:/i.test(h)) p.push('link com javascript: "' + rotulo(el) + '" (use data-acao)');
    else if (/^(https?:|mailto:|tel:)/i.test(h)) a.push('link sai do protótipo: "' + rotulo(el) + '" → ' + h.slice(0, 80));
    else if (h.startsWith('#')) { /* âncora na própria página */ }
    else a.push('link para arquivo: ' + h + ' (confira se existe)');
  });
  app.querySelectorAll('[data-ir]').forEach((el) => {
    const c = el.getAttribute('data-ir');
    if (Proto._existe(c)) links.push(c); else p.push('data-ir para tela inexistente: ' + c);
  });
  app.querySelectorAll('[data-acao],[data-ao-mudar],[data-ao-digitar]').forEach((el) => {
    ['data-acao', 'data-ao-mudar', 'data-ao-digitar'].forEach((at) => {
      const n = el.getAttribute(at);
      if (n != null && !acoes.has(n)) p.push('ação não registrada: ' + n + ' ("' + rotulo(el) + '")');
    });
  });
  app.querySelectorAll('button, [role=button], input[type=submit], input[type=button]').forEach((el) => {
    if (el.disabled || el.closest(tratado)) return;
    p.push('botão sem ação: "' + rotulo(el) + '"');
  });
  app.querySelectorAll('form').forEach((f) => { if (!f.hasAttribute('data-acao')) p.push('formulário sem data-acao'); });
  app.querySelectorAll('*').forEach((el) => {
    if (el.closest('a,button,label,summary,select,input,textarea,' + tratado)) return;
    if (getComputedStyle(el).cursor !== 'pointer') return;
    if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') return;
    a.push('parece clicável (cursor de mão) mas não faz nada: "' + rotulo(el) + '"');
  });
  app.querySelectorAll('img').forEach((im) => { if (im.complete && im.naturalWidth === 0) p.push('imagem quebrada: ' + (im.getAttribute('src') || '').slice(0, 80)); });
  const largura = document.documentElement.clientWidth;
  if (celular && document.documentElement.scrollWidth > largura + 1) p.push('rolagem lateral no celular (conteúdo com ' + document.documentElement.scrollWidth + 'px numa tela de ' + largura + 'px)');
  if (celular) uxCelular(app, a, rotulo);
  return { problemas: p, avisos: a, links };

  // Regras de UX de celular com evidência (MOBILE.md da skill). Só nas telas celular: true, só como aviso.
  function uxCelular(app, a, rotulo) {
    const ferramenta = '.proto-dock, .proto-controles, .sim-gaveta, .sim-gatilho, .proto-toasts, .folha-fora';
    const visivel = (el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const cs = getComputedStyle(el);
      return cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0 ? null : r;
    };
    const lista = (xs) => xs.slice(0, 6).join('; ') + (xs.length > 6 ? '; e mais ' + (xs.length - 6) : '');
    // 1. alvo de toque: 44 x 44 (Apple, Material 48), nunca menos de 24 x 24 (WCAG 2.2, critério 2.5.8)
    const minusculos = [], pequenos = [];
    app.querySelectorAll('a[href], button, select, textarea, input:not([type=hidden]), [data-acao]:not(form), [data-ir], [role=button], [role=tab]').forEach((el) => {
      if (el.closest(ferramenta) || el.disabled) return;
      let alvoEl = el;
      if (el.matches('input[type=checkbox], input[type=radio]')) alvoEl = el.closest('label') || (el.id && app.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el;
      const r = visivel(alvoEl);
      if (!r) return;
      // link dentro de uma frase é exceção da WCAG
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && (el.parentElement.innerText || '').length > (el.innerText || '').length + 15) return;
      const t = '"' + rotulo(el) + '" (' + Math.round(r.width) + ' x ' + Math.round(r.height) + ')';
      if (r.width < 24 || r.height < 24) minusculos.push(t);
      else if (r.width < 44 || r.height < 44) pequenos.push(t);
    });
    if (minusculos.length) a.push('alvo de toque menor que 24 x 24, abaixo do mínimo da WCAG 2.2: ' + lista(minusculos));
    if (pequenos.length) a.push('alvo de toque menor que 44 x 44 (Apple pede 44, Material 48): ' + lista(pequenos));
    // 2. letra: texto corrido com 16px ou mais; nada abaixo de 11px; campos com 16px (o iPhone dá zoom ao focar campos menores)
    const miuda = new Set(), corrido = [];
    const passeio = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    while (passeio.nextNode()) {
      const no = passeio.currentNode, txt = no.textContent.trim();
      const el = no.parentElement;
      if (!txt || !el || el.closest(ferramenta + ', svg, .sis-dialogo, .cel-status')) continue;
      if (!visivel(el)) continue;
      const tam = parseFloat(getComputedStyle(el).fontSize);
      if (tam < 11) miuda.add(Math.round(tam * 10) / 10 + 'px em "' + txt.slice(0, 30) + '"');
      else if (tam < 15 && txt.length > 70) corrido.push(Math.round(tam * 10) / 10 + 'px em "' + txt.slice(0, 40) + '…"');
    }
    if (miuda.size) a.push('letra menor que 11px, difícil de ler no celular: ' + lista(Array.from(miuda)));
    if (corrido.length) a.push('texto corrido com letra menor que 15px (use 16px ou mais): ' + lista(corrido));
    const camposPequenos = [];
    app.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea').forEach((el) => {
      if (el.closest(ferramenta) || !visivel(el)) return;
      const tam = parseFloat(getComputedStyle(el).fontSize);
      if (tam < 16) camposPequenos.push('"' + rotulo(el) + '" (' + tam + 'px)');
    });
    if (camposPequenos.length) a.push('campo com letra menor que 16px: o iPhone dá zoom na tela ao tocar nele: ' + lista(camposPequenos));
    // 3. contraste do texto (WCAG 2.2 AA: 4,5:1; 3:1 para texto grande)
    // o Chrome devolve rgb() ou, para cores feitas com color-mix, color(srgb r g b / a) com valores de 0 a 1
    const cor = (s) => {
      s = String(s);
      let m = s.match(/rgba?\(([^)]+)\)/);
      if (m) { const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; }
      m = s.match(/color\(srgb\s+([^)]+)\)/);
      if (m) { const v = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: v.length > 3 ? v[3] : 1 }; }
      return null;
    };
    const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    function fundo(el) {
      for (let x = el; x && x !== document.documentElement; x = x.parentElement) {
        const cs = getComputedStyle(x);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; // degradê ou imagem: não dá para medir
        const c = cor(cs.backgroundColor);
        if (c && c.a > 0) return c.a >= 0.95 ? c : null; // vidro ou véu translúcido: não dá para medir
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    }
    const baixo = [], vistosContraste = new Set();
    const passeio2 = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    while (passeio2.nextNode()) {
      const no = passeio2.currentNode, txt = no.textContent.trim(), el = no.parentElement;
      if (!txt || !el || vistosContraste.has(el) || el.closest(ferramenta + ', svg, .sis-dialogo, .cel-status')) continue;
      vistosContraste.add(el);
      if (!visivel(el)) continue;
      const cs = getComputedStyle(el);
      const c = cor(cs.color), f = fundo(el);
      if (!c || !f) continue;
      const mistura = { r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a) };
      const l1 = lum(mistura), l2 = lum(f);
      const razao = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const tam = parseFloat(cs.fontSize), negrito = Number(cs.fontWeight) >= 700;
      const minimo = tam >= 24 || (tam >= 18.66 && negrito) ? 3 : 4.5;
      if (razao < minimo) baixo.push('"' + txt.slice(0, 30) + '" (' + razao.toFixed(1) + ':1, pede ' + minimo + ':1)');
    }
    if (baixo.length) a.push('contraste baixo entre texto e fundo: ' + lista(baixo));
    // 4. navegação: abas sempre visíveis, no máximo 5
    const abas = app.querySelectorAll('.cel-nav a').length;
    if (abas > 5) a.push('barra com ' + abas + ' abas: use no máximo 5 (o resto vai para uma aba "Mais" ou para dentro das telas)');
    // 5. leitor de tela: botão só com ícone precisa de nome; imagem precisa de alt
    const semNome = [];
    app.querySelectorAll('a[href], button').forEach((el) => {
      if (el.closest(ferramenta) || !visivel(el)) return;
      if (!(el.innerText || '').trim() && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.querySelector('img[alt]:not([alt=""])')) semNome.push(el.outerHTML.slice(0, 60));
    });
    if (semNome.length) a.push('botão ou link só com ícone e sem aria-label (o leitor de tela não sabe o que é): ' + lista(semNome));
    const semAlt = [];
    app.querySelectorAll('img').forEach((im) => { if (!im.hasAttribute('alt') && !im.closest(ferramenta)) semAlt.push((im.getAttribute('src') || '').slice(0, 50)); });
    if (semAlt.length) a.push('imagem sem alt (use alt="" se for decoração): ' + lista(semAlt));
  }
}

function clicarTudo(caminho, cenario) {
  const app = document.getElementById('app');
  const saida = { problemas: [], destinos: [], auditorias: [], capturas: [] };
  const pv = window.__pv;
  const abrir = () => { Proto._reiniciar(cenario); Proto._abrir(caminho); };
  const alvos = () => Array.from(app.querySelectorAll('[data-acao]:not(form):not(:disabled), form[data-acao]'));
  const rot = (el) => (el.tagName === 'FORM' ? 'enviar o formulário ' + el.getAttribute('data-acao')
    : (el.innerText || el.value || el.getAttribute('aria-label') || el.getAttribute('data-acao') || '')).trim().replace(/\s+/g, ' ').slice(0, 50);
  const chave = (el) => (el.getAttribute('data-acao') || '') + '|' + rot(el);
  function preencher(form) {
    form.querySelectorAll('input, select, textarea').forEach((c) => {
      if (c.disabled || c.type === 'hidden' || c.validity.valid) return;
      if (c.tagName === 'SELECT') { const o = Array.from(c.options).find((x) => x.value); if (o) c.value = o.value; return; }
      if (c.type === 'checkbox' || c.type === 'radio') { c.checked = true; return; }
      const hoje = new Date().toISOString();
      const mapa = { email: 'teste@exemplo.com', tel: '(11) 99999-0000', number: c.min || '1', date: hoje.slice(0, 10), time: '10:00', url: 'https://exemplo.com', 'datetime-local': hoje.slice(0, 16), month: hoje.slice(0, 7) };
      c.value = mapa[c.type] !== undefined ? mapa[c.type] : 'Texto de teste'.padEnd(Math.max(c.minLength || 0, 14), 'x');
    });
    return form.checkValidity();
  }
  function disparar(el) {
    if (el.tagName === 'FORM') {
      if (!el.checkValidity() && !preencher(el)) return 'invalido';
      el.requestSubmit();
    } else el.click();
    return '';
  }
  const foto = () => ({ html: app.innerHTML, hash: location.hash, est: JSON.stringify(Proto.estado), toasts: Proto._toasts(), erros: Proto._erros.length });
  const mudou = (a, b) => a.html !== b.html || a.hash !== b.hash || a.est !== b.est || a.toasts !== b.toasts;
  const ultimoErro = () => { const e = Proto._erros[Proto._erros.length - 1]; return e.onde + (e.msg ? ': ' + e.msg : ''); };
  const seguir = (hashAntes) => {
    if (location.hash === hashAntes) return null;
    const d = decodeURI(location.hash.slice(1));
    Proto._abrir(d);
    return d;
  };
  abrir();
  const n1 = Math.min(alvos().length, 60);
  for (let i = 0; i < n1; i++) {
    abrir();
    const el = alvos()[i];
    if (!el) continue;
    const r1 = rot(el);
    const antes = foto();
    const conhecidos = new Set(alvos().map(chave));
    try { if (disparar(el) === 'invalido') continue; } catch (e) { saida.problemas.push({ tipo: 'erro', rot: r1, msg: e.message }); continue; }
    if (Proto._erros.length > antes.erros) { saida.problemas.push({ tipo: 'erro', rot: r1, msg: ultimoErro() }); continue; }
    if (!mudou(antes, foto())) { saida.problemas.push({ tipo: 'sem-efeito', rot: r1, form: el.tagName === 'FORM' }); continue; }
    const destino = seguir(antes.hash);
    const padrao = destino ? Proto._padrao(destino) : caminho;
    if (destino) {
      saida.destinos.push(destino);
      if (!pv.auditados.has(padrao)) {
        pv.auditados.add(padrao);
        saida.auditorias.push({ caminho: destino, via: r1, r: pv.auditar() });
        saida.capturas.push({ i, destino, via: r1 });
      }
    } else if (app.querySelector('[role=dialog], dialog[open], [aria-modal=true], .modal') && !pv.fotografados.has(caminho + '|' + r1)) {
      pv.fotografados.add(caminho + '|' + r1);
      saida.capturas.push({ i, destino: '', via: r1 });
    }
    // segundo nível: só o que apareceu por causa do primeiro clique (modal, tela de confirmação, passo seguinte)
    const novos = alvos().map((x, j) => ({ j, k: chave(x) })).filter((x) => !conhecidos.has(x.k));
    const marca = padrao + '|' + novos.map((x) => x.k).join(',');
    if (!novos.length || pv.explorados.has(marca)) continue;
    pv.explorados.add(marca);
    novos.slice(0, 15).forEach((alvo2) => {
      abrir();
      const e1 = alvos()[i];
      if (!e1) return;
      const h1 = location.hash;
      try { if (disparar(e1) === 'invalido') return; } catch (e) { return; }
      seguir(h1);
      const e2 = alvos()[alvo2.j];
      if (!e2 || chave(e2) !== alvo2.k) return;
      const r2 = rot(e2);
      const a2 = foto();
      try { if (disparar(e2) === 'invalido') return; } catch (e) { saida.problemas.push({ tipo: 'erro', rot: r1 + '” e depois “' + r2, msg: e.message }); return; }
      if (Proto._erros.length > a2.erros) { saida.problemas.push({ tipo: 'erro', rot: r1 + '” e depois “' + r2, msg: ultimoErro() }); return; }
      const d2 = seguir(a2.hash);
      if (d2) {
        saida.destinos.push(d2);
        const p2 = Proto._padrao(d2);
        if (!pv.auditados.has(p2)) { pv.auditados.add(p2); saida.auditorias.push({ caminho: d2, via: r1 + ' → ' + r2, r: pv.auditar() }); }
      }
    });
  }
  Proto._reiniciar(cenario);
  return saida;
}

await avaliar((a) => { window.__pv = { auditar: eval('(' + a + ')'), auditados: new Set(), explorados: new Set(), fotografados: new Set() }; }, auditar.toString());

// refaz o clique i da tela e para no resultado, para fotografar telas e modais que só abrem por ação
function reproduzir(caminho, cenario, i) {
  Proto._reiniciar(cenario);
  Proto._abrir(caminho);
  const el = Array.from(document.getElementById('app').querySelectorAll('[data-acao]:not(form):not(:disabled), form[data-acao]'))[i];
  if (!el) return null;
  const h = location.hash;
  if (el.tagName === 'FORM') { if (!el.checkValidity()) return null; el.requestSubmit(); } else el.click();
  if (location.hash !== h) Proto._abrir(decodeURI(location.hash.slice(1)));
  return decodeURI(location.hash.slice(1));
}
let fotosDeAcao = 0;

// ---------- percurso ----------

const porCaminho = new Map(rel.telas.map((t) => [t.caminho, t]));
const telasApp = rel.telas.filter((t) => !t.caminho.startsWith('/_'));
const fila = [];
const naFila = new Set();
const porPadraoVisitado = new Map();
const entrada = new Map(); // padrão → quantas vezes outra tela leva até ele (link ou ação)
const alcancadas = new Set();
const visitados = [];
function enfileirar(c) {
  if (naFila.has(c) || !dentro(c)) return;
  naFila.add(c);
  fila.push(c);
}
telasApp.filter((t) => !t.caminho.includes('/:')).forEach((t) => enfileirar(t.caminho));
rel.historias.forEach((h) => { if (h.link) enfileirar(h.link); });
rel.personas.forEach((p) => enfileirar(p.inicio));
if (!opc.so) { enfileirar('/_mapa'); enfileirar('/_bastidores'); }

if (opc.fotos) mkdirSync(opc.fotos, { recursive: true });
async function foto(nome, celular) {
  await avaliar(() => { document.body.classList.add('proto-foto'); document.querySelectorAll('.proto-toast').forEach((t) => t.remove()); });
  const m = await cdp('Page.getLayoutMetrics');
  const altura = Math.min(Math.ceil((m.cssContentSize || m.contentSize).height), 5000);
  const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: celular ? 390 : 1280, height: Math.max(altura, 200), scale: 1 } });
  writeFileSync(join(opc.fotos, nome + '.png'), Buffer.from(r.data, 'base64'));
  await avaliar(() => document.body.classList.remove('proto-foto'));
}
const nomeArquivo = (c) => (c.replace(/^\//, '').replace(/[^\w-]+/g, '_') || 'inicio').slice(0, 120);

async function contarEntrada(origem, destinos) {
  for (const l of destinos) {
    const pl = await avaliar((x) => Proto._padrao(x), l);
    if (!pl || pl.startsWith('/_')) continue;
    alcancadas.add(pl);
    if (pl !== origem) entrada.set(pl, (entrada.get(pl) || 0) + 1);
  }
}

async function visitar(caminho, cenario) {
  const padrao = await avaliar((c) => Proto._padrao(c), caminho);
  if (!padrao) { anotar(erros, caminho, 'tela inexistente'); return null; }
  const tela = porCaminho.get(padrao) || {};
  const celular = !!tela.celular;
  const rotuloOnde = (cenario ? '[cenário ' + cenario + '] ' : '') + caminho;
  ondeEstou = rotuloOnde;
  chaveAtual = caminho;
  alcancadas.add(padrao);
  await viewport(celular);
  await avaliar((cel, cen, c) => { Proto._forma(cel ? 'desktop' : 'auto'); Proto._reiniciar(cen); Proto._abrir(c); }, celular, cenario || '', caminho);
  await esperar(60);
  const r = await avaliar(() => window.__pv.auditar());
  r.problemas.forEach((m) => anotar(erros, rotuloOnde, m, caminho));
  r.avisos.forEach((m) => anotar(avisos, rotuloOnde, m, caminho));
  if (opc.fotos && !caminho.startsWith('/_')) await foto((cenario ? cenario + '__' : '') + nomeArquivo(caminho), celular);
  if (!caminho.startsWith('/_')) await contarEntrada(padrao, r.links);
  if (opc.cliques && !caminho.startsWith('/_')) {
    const s = await avaliar(clicarTudo, caminho, cenario || '');
    s.problemas.forEach((c) => {
      if (c.tipo === 'erro') anotar(erros, rotuloOnde, 'clicar em “' + c.rot + '” quebrou: ' + c.msg, caminho);
      else if (c.form) anotar(avisos, rotuloOnde, c.rot + ' não mudou nada (normal só se ele reaplica os mesmos filtros)', caminho);
      else anotar(avisos, rotuloOnde, 'clicar em “' + c.rot + '” não mudou nada na tela (sem efeito visível)', caminho);
    });
    s.auditorias.forEach((x) => {
      const onde = rotuloOnde + ' → ' + x.caminho + ' (depois de “' + x.via + '”)';
      x.r.problemas.forEach((m) => anotar(erros, onde, m, x.caminho));
      x.r.avisos.forEach((m) => anotar(avisos, onde, m, x.caminho));
    });
    await contarEntrada(padrao, s.destinos);
    if (opc.fotos) {
      for (const cap of s.capturas) {
        if (fotosDeAcao >= 60) break;
        const pd = cap.destino ? await avaliar((x) => Proto._padrao(x), cap.destino) : padrao;
        const cel = !!(porCaminho.get(pd) || {}).celular;
        await viewport(cel);
        await avaliar((cl) => Proto._forma(cl ? 'desktop' : 'auto'), cel);
        const ok = await avaliar(reproduzir, caminho, cenario || '', cap.i);
        if (ok == null) continue;
        await esperar(40);
        fotosDeAcao++;
        const via = cap.via.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').slice(0, 30);
        await foto((cenario ? cenario + '__' : '') + nomeArquivo(caminho) + '__' + via + (cap.destino ? '__' + nomeArquivo(cap.destino) : '__modal'), cel);
      }
      await viewport(celular);
    }
  }
  visitados.push(rotuloOnde);
  return r;
}

while (fila.length && visitados.length < opc.maxPaginas) {
  const c = fila.shift();
  const padrao = await avaliar((x) => Proto._padrao(x), c);
  if (padrao) {
    const n = porPadraoVisitado.get(padrao) || 0;
    if (n >= opc.porPadrao) continue;
    porPadraoVisitado.set(padrao, n + 1);
  }
  const r = await visitar(c, '');
  if (!r) continue;
  for (const l of r.links) {
    const pl = await avaliar((x) => Proto._padrao(x), l);
    if (pl && !pl.startsWith('/_')) enfileirar(l);
  }
}

for (const cen of rel.cenarios) {
  const inicio = (await avaliar((id) => Proto._inicioCenario(id), cen.id)) || (rel.personas[0] && rel.personas[0].inicio) || rel.inicio;
  if (!dentro(inicio)) continue;
  await visitar(inicio, cen.id);
}

// ---------- roteiros ----------

const resultadoRoteiros = [];
if (!opc.so) {
  await viewport(false);
  for (const r of rel.roteiros) {
    ondeEstou = '[roteiro ' + r.id + ']';
    chaveAtual = ondeEstou;
    await avaliar(() => Proto._forma('desktop'));
    const res = await avaliar((id) => Proto._rodarRoteiro(id), r.id);
    resultadoRoteiros.push({ id: r.id, ok: res.ok });
    if (!res.ok) anotar(erros, 'roteiro ' + r.id, 'passo ' + res.passo + (res.descricao ? ' (' + res.descricao + ')' : '') + ' falhou: ' + res.erro);
  }
}

await esperar(800); // erros de setTimeout atrasados chegam pelo Runtime.exceptionThrown

// ---------- cobertura e alcance ----------

if (!opc.so) {
  const inicios = new Set(rel.personas.map((p) => p.inicio));
  for (const t of telasApp) {
    if (!alcancadas.has(t.caminho)) anotar(avisos, t.caminho, 'tela nunca alcançada: nenhum link, ação, cenário ou história leva até ela com um exemplo real');
    else if (!inicios.has(t.caminho) && !entrada.get(t.caminho)) anotar(avisos, t.caminho, 'tela órfã: só abre pelo Mapa ou por um cenário, nenhuma outra tela leva até ela');
  }
  const semPersona = telasApp.filter((t) => !t.persona);
  if (semPersona.length) anotar(avisos, 'registro', 'telas sem persona: ' + semPersona.map((t) => t.caminho).join(', '));
  if (!rel.historias.length) anotar(erros, 'cobertura', 'nenhuma história registrada (js/cobertura.js vazio)');
  if (!rel.personas.length) anotar(erros, 'registro', 'nenhuma persona registrada');
  const usadas = new Set();
  rel.historias.forEach((h) => (h.telas || []).forEach((t) => usadas.add(t)));
  telasApp.forEach((t) => { if (!usadas.has(t.caminho)) anotar(avisos, t.caminho, 'tela sem nenhuma história ligada (ela existe na spec? se sim, inclua-a em "tela" da história certa)'); });
  if (!rel.roteiros.length) anotar(avisos, 'roteiros', 'nenhum roteiro registrado: crie um por fluxo principal e um que cruze personas');
}

imprimir(rel);
await encerrar(erros.length ? 1 : 0);

function imprimir(r) {
  const linha = (x) => '  [' + x.onde + '] ' + x.msg;
  console.log('');
  if (r) {
    const st = { coberta: 0, parcial: 0, fora: 0 };
    r.historias.forEach((h) => { st[h.status] = (st[h.status] || 0) + 1; });
    console.log('Protótipo: ' + r.nome + (opc.so ? '  (só ' + opc.so + ')' : ''));
    console.log('Telas: ' + telasApp.length + ' registradas, ' + visitados.length + ' páginas visitadas, ' + r.cenarios.length + ' cenários, ' + r.personas.length + ' personas');
    console.log('Roteiros: ' + r.roteiros.length + (resultadoRoteiros.length ? ' (' + resultadoRoteiros.filter((x) => x.ok).length + ' passaram)' : ''));
    console.log('Histórias: ' + r.historias.length + ' (' + st.coberta + ' cobertas, ' + st.parcial + ' parciais, ' + st.fora + ' fora)');
    console.log('Lacunas registradas: ' + r.lacunas + ' (' + r.lacunasAltas + ' de impacto alto)');
    if (opc.fotos) console.log('Fotos: ' + opc.fotos);
  }
  console.log('');
  if (erros.length) { console.log('ERROS (' + erros.length + ', corrija todos):'); erros.forEach((x) => console.log(linha(x))); console.log(''); }
  if (avisos.length) { console.log('AVISOS (' + avisos.length + ', revise um por um):'); avisos.forEach((x) => console.log(linha(x))); console.log(''); }
  console.log(erros.length ? 'Resultado: ' + erros.length + ' erros, ' + avisos.length + ' avisos.' : 'Resultado: nenhum erro, ' + avisos.length + ' avisos.');
}
