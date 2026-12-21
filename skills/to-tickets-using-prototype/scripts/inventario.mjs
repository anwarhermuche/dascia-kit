#!/usr/bin/env node
/*
 * Inventário do protótipo navegável (skill to-tickets-using-prototype).
 *
 * Uso:  node inventario.mjs <pasta-do-prototipo> [--saida <arquivo.md>] [--json <arquivo.json>]
 *
 * Lê um protótipo feito pela skill to-prototype SEM abrir navegador nenhum: carrega os scripts do
 * index.html, na ordem, dentro de uma sandbox do Node (vm), com um DOM de mentira, e anota tudo o que
 * eles registram. Não chama Proto.iniciar(), então nenhuma tela é desenhada e nada é clicado.
 *
 * Sai com: configuração e simulações, personas, menu por persona, telas (por arquivo e por persona),
 * casos de uso do Servico (quem usa, que Bastidores registram), Regras, forma dos dados iniciais,
 * cenários, roteiros passo a passo, histórias com "como demonstrar", lacunas (impacto alto primeiro),
 * catálogos da carga inicial e erros de carga, cada item com arquivo e linha para ler só o trecho.
 * Sem --saida, escreve o Markdown na saída padrão; --json grava os mesmos dados em JSON.
 * Só Node 18+, sem dependências.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import vm from 'node:vm';

const argv = process.argv.slice(2);
const opc = { pasta: null, saida: null, json: null };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--saida') opc.saida = resolve(argv[++i]);
  else if (a === '--json') opc.json = resolve(argv[++i]);
  else if (a === '-h' || a === '--help') { console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(1, 17).join('\n')); process.exit(0); }
  else opc.pasta = resolve(a);
}
if (!opc.pasta) { console.error('Uso: node inventario.mjs <pasta-do-prototipo> [--saida <arquivo.md>] [--json <arquivo.json>]'); process.exit(2); }
const indexHtml = join(opc.pasta, 'index.html');
if (!existsSync(indexHtml)) { console.error('Não achei ' + indexHtml); process.exit(2); }

// ---------- DOM de mentira: aceita qualquer leitura, chamada ou escrita ----------

function falso() {
  const alvo = function () {};
  return new Proxy(alvo, {
    get(_, p) {
      if (p === Symbol.toPrimitive) return () => '';
      if (p === 'toString' || p === 'valueOf') return () => '';
      if (p === Symbol.iterator) return function* () {};
      if (p === 'length') return 0;
      if (p === 'then') return undefined;
      return falso();
    },
    set() { return true; },
    apply() { return falso(); },
    construct() { return falso(); }
  });
}

function armazenamento() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; }
  };
}

const errosConsole = [];
const sandbox = {
  console: {
    log() {}, info() {}, debug() {}, warn() {},
    error: (...a) => errosConsole.push(a.map(String).join(' '))
  },
  document: falso(),
  location: { hash: '', href: 'file://' + indexHtml, protocol: 'file:', pathname: indexHtml, search: '', reload() {} },
  history: { replaceState() {}, pushState() {}, back() {} },
  navigator: { userAgent: 'node', language: 'pt-BR', languages: ['pt-BR'], clipboard: falso(), serviceWorker: falso() },
  sessionStorage: armazenamento(),
  localStorage: armazenamento(),
  addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  getComputedStyle: () => falso(),
  scrollTo() {}, alert() {}, confirm: () => false, prompt: () => null,
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
  HTMLElement: function () {}, Element: function () {}, Node: function () {}, Event: function () {},
  CustomEvent: function () {}, MutationObserver: function () { return { observe() {}, disconnect() {} }; },
  ResizeObserver: function () { return { observe() {}, disconnect() {} }; },
  IntersectionObserver: function () { return { observe() {}, disconnect() {} }; }
};
const contexto = vm.createContext(sandbox);
Error.stackTraceLimit = 60;
vm.runInContext('var window = globalThis; var self = globalThis; var top = globalThis; var parent = globalThis;', contexto);

// ---------- scripts do index.html, na ordem ----------

const html = readFileSync(indexHtml, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const scripts = [];
const reScript = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let m;
while ((m = reScript.exec(html))) {
  const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(m[1]);
  if (src) scripts.push({ arquivo: src[1].split('?')[0], codigo: null });
  else if (m[2].trim() && !/Proto\.iniciar\s*\(/.test(m[2])) scripts.push({ arquivo: '(inline)', codigo: m[2] });
}

// ---------- o que os scripts registram ----------

const R = {
  config: {}, personas: [], telas: [], acoes: [], cenarios: [], roteiros: [], historias: [], lacunas: [],
  servico: [], regras: [], casca: null, errosCarga: []
};
let arquivoAtual = '';
let estadoInicialFn = null;
const origemCobertura = new WeakMap();

function instrumentarProto() {
  const P = contexto.Proto;
  if (!P || P.__inventario) return;
  P.__inventario = true;
  const embrulhar = (nome, anotar) => {
    const original = P[nome];
    if (typeof original !== 'function') return;
    P[nome] = function (...args) {
      try { anotar(...args); } catch (e) { R.errosCarga.push({ arquivo: arquivoAtual, msg: 'anotar ' + nome + ': ' + e.message }); }
      return original.apply(this, args);
    };
  };
  embrulhar('config', (o) => {
    if (!o) return;
    if (typeof o.estadoInicial === 'function') estadoInicialFn = o.estadoInicial;
    for (const k of ['nome', 'descricao', 'inicio', 'simulado', 'agora', 'passosRelogio']) if (o[k] !== undefined) R.config[k] = o[k];
    if (typeof o.aoAvancarRelogio === 'function') R.config.aoAvancarRelogio = true;
  });
  embrulhar('persona', (id, o = {}) => R.personas.push({ id, nome: o.nome || id, inicio: o.inicio || '/' + id, descricao: o.descricao || '', arquivo: arquivoAtual }));
  embrulhar('tela', (caminho, o = {}) => R.telas.push({
    caminho: normalizar(caminho), titulo: typeof o.titulo === 'function' ? '(título dinâmico)' : (o.titulo || ''),
    persona: o.persona || '', celular: !!o.celular, arquivo: arquivoAtual, linha: linhaAtual()
  }));
  embrulhar('acao', (nome) => R.acoes.push({ nome, arquivo: arquivoAtual }));
  embrulhar('cenario', (id, o = {}) => R.cenarios.push({
    id, nome: o.nome || id, descricao: o.descricao || '',
    inicio: typeof o.inicio === 'function' ? '(calculado pelo estado)' : (o.inicio || ''), arquivo: arquivoAtual, linha: linhaAtual()
  }));
  embrulhar('roteiro', (id, o = {}) => R.roteiros.push({
    id, nome: o.nome || id, descricao: o.descricao || '', cenario: o.cenario || '',
    passos: Array.isArray(o.passos) ? JSON.parse(JSON.stringify(o.passos)) : [], arquivo: arquivoAtual, linha: linhaAtual()
  }));
  embrulhar('historia', (id, texto, o = {}) => R.historias.push({
    id: String(id), texto: texto || '', status: o.status || 'coberta',
    telas: [].concat(o.tela || []).map(normalizar), link: o.link ? normalizar(o.link) : '',
    como: o.como || '', cenario: o.cenario || '', roteiro: o.roteiro || '', motivo: o.motivo || '',
    arquivo: ((o && origemCobertura.get(o)) || { arquivo: arquivoAtual }).arquivo,
    linha: ((o && origemCobertura.get(o)) || { linha: linhaAtual() }).linha
  }));
  embrulhar('lacuna', (texto, o = {}) => {
    if (R.lacunas.some((l) => l.texto === texto)) return;
    R.lacunas.push({ texto, onde: o.onde || '', impacto: o.impacto || '', arquivo: arquivoAtual, linha: linhaAtual() });
  });
}

// COBERTURA.push guarda de que arquivo veio cada história (o registro acontece depois, em cobertura.js).
function instrumentarCobertura() {
  const C = contexto.COBERTURA;
  if (!Array.isArray(C) || C.__inventario) return;
  Object.defineProperty(C, '__inventario', { value: true });
  const push = C.push;
  C.push = function (...itens) {
    for (const it of itens) {
      if (Array.isArray(it)) {
        if (!it[2] || typeof it[2] !== 'object') it[2] = {};
        origemCobertura.set(it[2], { arquivo: arquivoAtual, linha: linhaAtual() });
      }
    }
    return push.apply(this, itens);
  };
}

function instrumentarUI() {
  const U = contexto.UI;
  if (!U || U.__inventario || typeof U.configurar !== 'function') return;
  U.__inventario = true;
  const original = U.configurar;
  U.configurar = function (o) {
    R.casca = Object.assign(R.casca || {}, o || {});
    return original.apply(this, arguments);
  };
}

// Linha do arquivo atual de onde veio o registro (pela pilha da chamada).
function linhaAtual() {
  const pilha = String(new Error().stack || '').split('\n');
  for (const l of pilha) {
    const m = /\(?([^\s()]+):(\d+):\d+\)?\s*$/.exec(l);
    if (m && m[1] === arquivoAtual) return Number(m[2]);
  }
  return 0;
}

function normalizar(c) {
  c = String(c == null ? '' : c).replace(/^#/, '');
  return c.charAt(0) === '/' ? c : '/' + c;
}

const chavesAntes = { Servico: new Set(), Regras: new Set() };
function anotarNovasChaves(global, lista) {
  const obj = contexto[global];
  if (!obj || typeof obj !== 'object') return;
  for (const k of Object.keys(obj)) {
    if (chavesAntes[global].has(k)) continue;
    chavesAntes[global].add(k);
    if (typeof obj[k] !== 'function') continue;
    lista.push({ nome: k, params: parametros(obj[k]), arquivo: arquivoAtual, linha: linhaDaDefinicao(arquivoAtual, global, k), fonte: Function.prototype.toString.call(obj[k]) });
  }
}

const textoDe = new Map();
function linhaDaDefinicao(arquivo, global, nome) {
  if (!textoDe.has(arquivo)) {
    const c = join(opc.pasta, arquivo);
    textoDe.set(arquivo, existsSync(c) ? readFileSync(c, 'utf8') : '');
  }
  const texto = textoDe.get(arquivo);
  const n = nome.replace(/[$]/g, '\\$');
  const re = new RegExp('(?:\\b(?:' + global + '|S|R|U)\\.' + n + '\\s*=|(?:^|[\\s,{])' + n + '\\s*:\\s*function\\b|\\bfunction\\s+' + n + '\\s*\\()', 'm');
  const achado = re.exec(texto);
  return achado ? texto.slice(0, achado.index).split('\n').length : 0;
}

function parametros(fn) {
  const s = Function.prototype.toString.call(fn);
  const p = /^[^(]*\(([^)]*)\)/.exec(s);
  return p ? p[1].replace(/\s+/g, ' ').trim() : '';
}

for (const s of scripts) {
  arquivoAtual = s.arquivo;
  instrumentarProto();
  instrumentarCobertura();
  instrumentarUI();
  let codigo = s.codigo;
  if (codigo == null) {
    const caminho = join(opc.pasta, s.arquivo);
    if (!existsSync(caminho)) { R.errosCarga.push({ arquivo: s.arquivo, msg: 'arquivo não existe' }); continue; }
    codigo = readFileSync(caminho, 'utf8');
  }
  try {
    vm.runInContext(codigo, contexto, { filename: s.arquivo });
  } catch (e) {
    R.errosCarga.push({ arquivo: s.arquivo, msg: e && e.message ? e.message : String(e) });
  }
  anotarNovasChaves('Servico', R.servico);
  anotarNovasChaves('Regras', R.regras);
}
instrumentarProto();

// ---------- leituras estáticas: quem usa cada caso de uso, Bastidores, dados ----------

function listarJs(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) out.push(...listarJs(p));
    else if (nome.endsWith('.js')) out.push(p);
  }
  return out;
}
const fontes = listarJs(join(opc.pasta, 'js')).map((p) => ({ arquivo: relative(opc.pasta, p), texto: readFileSync(p, 'utf8') }));

const usos = new Map();
for (const f of fontes) {
  const re = /\bServico\.([A-Za-z_$][\w$]*)/g;
  let u;
  while ((u = re.exec(f.texto))) {
    if (!usos.has(u[1])) usos.set(u[1], new Set());
    usos.get(u[1]).add(f.arquivo);
  }
}

function bastidoresEm(texto) {
  const out = [];
  const re = /Proto\.bastidor\(\s*(['"`])([^'"`]+)\1\s*,\s*\{([\s\S]{0,400})/g;
  let b;
  while ((b = re.exec(texto))) {
    const t = /titulo\s*:\s*(['"`])((?:(?!\1).)*)\1/.exec(b[3]);
    out.push(b[2] + (t ? ': ' + t[2] : ''));
  }
  return [...new Set(out)];
}

const bastidoresPorArquivo = fontes
  .map((f) => ({ arquivo: f.arquivo, itens: bastidoresEm(f.texto) }))
  .filter((x) => x.itens.length);

let estado = null;
try {
  if (estadoInicialFn) estado = JSON.parse(JSON.stringify(estadoInicialFn()));
  else if (contexto.DADOS) estado = JSON.parse(JSON.stringify(contexto.DADOS));
} catch (e) {
  R.errosCarga.push({ arquivo: 'estadoInicial()', msg: e.message });
}

function formaDosDados(e) {
  if (!e || typeof e !== 'object') return [];
  const out = [];
  for (const [k, v] of Object.entries(e)) {
    if (k === 'ui' || k.startsWith('_')) continue;
    if (Array.isArray(v)) {
      const campos = new Set();
      for (const it of v.slice(0, 40)) if (it && typeof it === 'object' && !Array.isArray(it)) Object.keys(it).forEach((c) => campos.add(c));
      out.push({ chave: k, tipo: 'lista', n: v.length, campos: [...campos] });
    } else if (v && typeof v === 'object') {
      out.push({ chave: k, tipo: 'objeto', n: Object.keys(v).length, campos: Object.keys(v).slice(0, 30) });
    } else {
      out.push({ chave: k, tipo: typeof v, valor: String(v).slice(0, 60) });
    }
  }
  return out;
}
const dados = formaDosDados(estado);

// Valores das listas pequenas e dos objetos de configuração: a carga inicial que a spec às vezes não traz.
function catalogos(e) {
  if (!e || typeof e !== 'object') return [];
  const out = [];
  const curto = (v, n) => { const t = JSON.stringify(v); return t.length > n ? t.slice(0, n) + '…' : t; };
  for (const [k, v] of Object.entries(e)) {
    if (k === 'ui' || k.startsWith('_')) continue;
    if (Array.isArray(v) && v.length && v.length <= 30) out.push({ chave: k, itens: v.map((it) => curto(it, 260)) });
    else if (v && typeof v === 'object' && !Array.isArray(v)) out.push({ chave: k, itens: [curto(v, 900)] });
  }
  return out;
}
const catalogo = catalogos(estado);

// Menu da casca, desenhado para cada persona com o estado inicial (só funciona com js/casca.js do kit novo).
const menus = [];
if (R.casca && typeof R.casca.menu === 'function' && estado) {
  for (const p of R.personas) {
    if (p.id === 'entrada') continue;
    const ctx = { estado: JSON.parse(JSON.stringify(estado)), params: {}, query: {}, caminho: normalizar(p.inicio), dados: {}, form: {} };
    try {
      const grupos = R.casca.menu(ctx) || [];
      menus.push({ persona: p.id, grupos: grupos.map((g) => ({ nome: g.nome || '', itens: (g.itens || []).map((i) => ({ rotulo: i.rotulo, href: i.href || '', bloqueado: i.bloqueado || '', selo: i.selo || '' })) })) });
    } catch (e) {
      menus.push({ persona: p.id, erro: e.message });
    }
  }
}

// ---------- Markdown ----------

const idsPersona = new Set(R.personas.map((p) => p.id));
function semPrefixo(caminho) {
  const partes = caminho.split('/').filter(Boolean);
  if (partes.length && idsPersona.has(partes[0])) return { persona: partes[0], resto: '/' + partes.slice(1).join('/') };
  return { persona: '', resto: caminho };
}
function agruparRotas(lista) {
  const g = new Map();
  for (const c of lista) {
    const { persona, resto } = semPrefixo(c);
    const k = persona ? '/<persona>' + (resto === '/' ? '' : resto) : resto;
    if (!g.has(k)) g.set(k, []);
    if (persona) g.get(k).push(persona);
  }
  return [...g.entries()].map(([k, ps]) => (ps.length ? k + ' (' + ps.join(', ') + ')' : k));
}
const um = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const passoTexto = (p) => {
  let t;
  if (p.persona) t = 'entra como ' + p.persona;
  else if (p.ir) t = 'vai para ' + p.ir;
  else if (p.preencher) t = 'preenche ' + Object.entries(p.preencher).map(([k, v]) => k + '=' + JSON.stringify(v)).join(', ');
  else if (p.clicar) t = 'clica "' + p.clicar + '"';
  else if (p.ver) t = 'vê "' + p.ver + '"';
  else if (p.relogio) t = 'relógio +' + p.relogio + ' min';
  else t = JSON.stringify(p);
  return t + (p.diga ? ' · ' + um(p.diga) : '');
};

const L = [];
const nome = R.config.nome || 'protótipo';
L.push('# Inventário do protótipo: ' + nome, '');
L.push('Pasta: `' + opc.pasta + '`. Lido no Node, sem navegador, sem desenhar telas.', '');
const cont = { coberta: 0, parcial: 0, fora: 0 };
R.historias.forEach((h) => { cont[h.status] = (cont[h.status] || 0) + 1; });
L.push('Resumo: ' + [
  R.personas.length + ' personas', R.telas.length + ' telas', R.acoes.length + ' ações',
  R.servico.filter((s) => !s.nome.startsWith('_')).length + ' casos de uso no Servico', R.regras.length + ' Regras',
  R.cenarios.length + ' cenários', R.roteiros.length + ' roteiros',
  R.historias.length + ' histórias (' + cont.coberta + ' cobertas, ' + (cont.parcial || 0) + ' parciais, ' + (cont.fora || 0) + ' fora)',
  R.lacunas.length + ' lacunas (' + R.lacunas.filter((l) => l.impacto === 'alto').length + ' de impacto alto)'
].join(', ') + '.', '');

L.push('## Configuração', '');
if (R.config.descricao) L.push('Descrição: ' + um(R.config.descricao), '');
L.push('Tela inicial: `' + (R.config.inicio || '/_mapa') + '`.' + (R.config.agora ? ' Relógio simulado começa em ' + R.config.agora + (R.config.aoAvancarRelogio ? ', com rotinas que rodam quando ele anda (`aoAvancarRelogio`).' : '.') : ''), '');
if ((R.config.simulado || []).length) {
  L.push('O que o protótipo SIMULA (no produto real isto é trabalho de verdade: integração, envio, rotina):', '');
  R.config.simulado.forEach((s) => L.push('- ' + um(s)));
  L.push('');
}

L.push('## Personas', '');
R.personas.forEach((p) => L.push('- `' + p.id + '` · ' + um(p.nome) + ' · começa em `' + p.inicio + '`' + (p.descricao ? ' · ' + um(p.descricao) : '')));
L.push('');

if (menus.length) {
  L.push('## Menu por persona (estado inicial)', '');
  for (const mn of menus) {
    if (mn.erro) { L.push('- `' + mn.persona + '`: não consegui desenhar o menu (' + mn.erro + ')'); continue; }
    L.push('- `' + mn.persona + '`: ' + mn.grupos.map((g) => (g.nome ? g.nome + ': ' : '') + g.itens.map((i) => i.rotulo + (i.bloqueado ? ' [cadeado]' : '') + (i.selo ? ' [' + i.selo + ']' : '')).join(', ')).join(' | '));
  }
  L.push('');
} else {
  L.push('## Menu', '', 'Não foi possível desenhar o menu aqui (protótipo sem `js/casca.js` do kit novo, ou o menu depende do DOM). Leia o menu no `js/casca.js` ou no `js/comum.js`.', '');
}

L.push('## Telas por arquivo', '', 'Rotas com `<persona>` existem para cada persona listada entre parênteses (registradas com `UI.registrar`).', '');
const telasPorArquivo = new Map();
for (const t of R.telas) {
  if (!telasPorArquivo.has(t.arquivo)) telasPorArquivo.set(t.arquivo, []);
  telasPorArquivo.get(t.arquivo).push(t);
}
for (const [arq, ts] of telasPorArquivo) {
  L.push('### ' + arq, '');
  const g = new Map();
  for (const t of ts) {
    const { persona, resto } = semPrefixo(t.caminho);
    const k = (persona ? '/<persona>' + (resto === '/' ? '' : resto) : resto) + '|' + t.titulo + '|' + t.celular;
    if (!g.has(k)) g.set(k, { rota: persona ? '/<persona>' + (resto === '/' ? '' : resto) : resto, titulo: t.titulo, celular: t.celular, linha: t.linha, personas: [] });
    if (persona) g.get(k).personas.push(persona);
  }
  for (const v of g.values()) L.push('- `' + v.rota + '`' + (v.personas.length ? ' (' + v.personas.join(', ') + ')' : '') + ' · ' + um(v.titulo) + (v.celular ? ' · celular' : '') + (v.linha ? ' · linha ' + v.linha : ''));
  L.push('');
}

L.push('## Casos de uso (Servico)', '', 'Cada função muda o estado do mundo: é o comportamento que o produto real precisa ter (validação, permissão, efeitos). "Usado em" diz que arquivos chamam a função; "Bastidores" são os efeitos fora da tela que ela registra direto.', '');
const servicoPublico = R.servico.filter((s) => !s.nome.startsWith('_'));
for (const s of servicoPublico) {
  const usadoEm = [...(usos.get(s.nome) || [])].filter((a) => a !== 'js/servico.js');
  const bs = bastidoresEm(s.fonte);
  L.push('- `Servico.' + s.nome + '(' + s.params + ')`' + (s.arquivo !== 'js/servico.js' ? ' · definido em ' + s.arquivo : '') + (s.linha ? ' · linha ' + s.linha : '') +
    (usadoEm.length ? ' · usado em ' + usadoEm.join(', ') : ' · não é chamado pelas telas') +
    (bs.length ? ' · Bastidores: ' + bs.map(um).join('; ') : ''));
}
const internos = R.servico.filter((s) => s.nome.startsWith('_'));
if (internos.length) L.push('', 'Internos: ' + internos.map((s) => '`' + s.nome + '`').join(', '));
L.push('');

L.push('## Regras (funções puras)', '');
L.push(R.regras.map((r) => '`' + r.nome + '(' + r.params + ')`' + (r.linha ? ' ' + r.linha : '')).join(', ') || '(nenhuma)', '', 'O número depois de cada regra é a linha onde ela começa em `js/regras.js`.', '');

L.push('## Bastidores por arquivo (efeitos fora da tela)', '');
bastidoresPorArquivo.forEach((b) => L.push('- ' + b.arquivo + ': ' + b.itens.map(um).join('; ')));
L.push('');

L.push('## Forma dos dados iniciais', '', 'Espelho do modelo de dados da spec, com o volume dos dados falsos.', '');
dados.forEach((d) => {
  if (d.tipo === 'lista') L.push('- `' + d.chave + '`: lista com ' + d.n + (d.campos.length ? ' · campos: ' + d.campos.join(', ') : ''));
  else if (d.tipo === 'objeto') L.push('- `' + d.chave + '`: objeto com ' + d.n + ' chaves · ' + d.campos.join(', '));
  else L.push('- `' + d.chave + '`: ' + d.tipo + ' = ' + d.valor);
});
L.push('');

L.push('## Cenários (estados especiais a um clique)', '');
R.cenarios.forEach((c) => L.push('- `' + c.id + '` · ' + um(c.nome) + (c.descricao ? ' · ' + um(c.descricao) : '') + (c.inicio ? ' · abre em `' + c.inicio + '`' : '') + ' · ' + c.arquivo + (c.linha ? ':' + c.linha : '')));
L.push('');

L.push('## Roteiros (fluxos de ponta a ponta)', '');
R.roteiros.forEach((r) => {
  L.push('### `' + r.id + '` · ' + um(r.nome), '');
  L.push((r.descricao ? um(r.descricao) + ' ' : '') + (r.cenario ? 'Começa no cenário `' + r.cenario + '`. ' : '') + 'Arquivo: ' + r.arquivo + (r.linha ? ':' + r.linha : '') + '.', '');
  r.passos.forEach((p, i) => L.push((i + 1) + '. ' + passoTexto(p)));
  L.push('');
});

L.push('## Histórias', '', 'Status `fora` quer dizer "sem superfície no protótipo", não "fora do produto": a história ainda vira ticket.', '');
for (const h of R.historias) {
  L.push('- **' + h.id + '** · ' + h.status + (h.motivo ? ' (' + um(h.motivo) + ')' : '') + ' · ' + um(h.texto));
  const det = [];
  if (h.telas.length) det.push('telas: ' + agruparRotas(h.telas).map((t) => '`' + t + '`').join(', '));
  if (h.link) det.push('abrir: `#' + h.link + '`');
  if (h.cenario) det.push('cenário `' + h.cenario + '`');
  if (h.roteiro) det.push('roteiro `' + h.roteiro + '`');
  if (h.arquivo) det.push(h.arquivo + (h.linha ? ':' + h.linha : ''));
  if (det.length) L.push('  ' + det.join(' · '));
  if (h.como) L.push('  Como demonstrar: ' + um(h.como));
}
L.push('');

L.push('## Lacunas (pergunta que a spec não respondia + decisão do protótipo)', '');
const lacunas = [...R.lacunas].sort((a, b) => (b.impacto === 'alto') - (a.impacto === 'alto'));
lacunas.forEach((l, i) => L.push((i + 1) + '. ' + (l.impacto === 'alto' ? '**[alto]** ' : '') + um(l.texto) + (l.onde ? ' (onde: `' + l.onde + '`)' : '') + ' · ' + l.arquivo + (l.linha ? ':' + l.linha : '')));
L.push('');

L.push('## Ações por arquivo', '');
const acoesPorArquivo = new Map();
R.acoes.forEach((a) => acoesPorArquivo.set(a.arquivo, (acoesPorArquivo.get(a.arquivo) || 0) + 1));
for (const [arq, n] of acoesPorArquivo) L.push('- ' + arq + ': ' + n);
L.push('');

L.push('## Catálogos (listas de até 30 itens e objetos de configuração do estado inicial)', '', 'A carga inicial que o protótipo usa: Papéis e Permissões, etapas, motivos, faixas, origens. Valores que a spec não traz são decisões do protótipo e vão para o quiz como lacunas.', '');
catalogo.forEach((c) => { L.push('### `' + c.chave + '`', ''); c.itens.forEach((t) => L.push('- ' + t)); L.push(''); });

const erros = R.errosCarga.concat(errosConsole.map((msg) => ({ arquivo: 'console', msg })));
if (erros.length) {
  L.push('## Erros ao carregar (o inventário pode estar incompleto)', '');
  erros.forEach((e) => L.push('- ' + e.arquivo + ': ' + um(e.msg)));
  L.push('');
}

const md = L.join('\n');
if (opc.saida) {
  writeFileSync(opc.saida, md);
  console.log('Inventário salvo em ' + opc.saida + ' (' + md.split('\n').length + ' linhas).');
  console.log(L[4]);
  console.log('Seções (linha onde começa, para ler em partes):');
  md.split('\n').forEach((linha, i) => { if (linha.startsWith('## ')) console.log('  ' + (i + 1) + '  ' + linha.slice(3)); });
  if (erros.length) console.log(erros.length + ' erro(s) de carga: veja a última seção.');
} else {
  process.stdout.write(md + '\n');
}
if (opc.json) {
  const limpo = Object.assign({}, R, {
    servico: R.servico.map(({ fonte, ...s }) => Object.assign(s, { usadoEm: [...(usos.get(s.nome) || [])], bastidores: bastidoresEm(fonte) })),
    casca: undefined, dados, catalogo, menus, bastidoresPorArquivo, errosConsole
  });
  writeFileSync(opc.json, JSON.stringify(limpo, null, 2));
}
