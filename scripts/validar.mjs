#!/usr/bin/env node
// Confere as skills do DascIA Kit contra o padrão Agent Skills (agentskills.io) e as convenções do kit.
// Uso: node scripts/validar.mjs   (sai com código 1 se achar erro)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = path.join(RAIZ, 'skills');
const erros = [];
const avisos = [];
const erro = (onde, msg) => erros.push(`${onde}: ${msg}`);

const PASSO0 = fs.readFileSync(path.join(SKILLS, 'grilling', 'SKILL.md'), 'utf8').match(/## Passo 0: ambiente \(DascIA Kit\)[\s\S]*?`git worktree`\./)?.[0];
if (!PASSO0) erro('skills/grilling/SKILL.md', 'não achei o texto de referência do Passo 0');

const PRESOS = /CLAUDE_SKILL_DIR|\$ARGUMENTS|~\/\.claude|~\/\.agents|dangerouslyDisableSandbox|codex:codex-rescue|SendMessage|general-purpose|mcp__claude/;
// Arquivos de terceiros e o guia de instalação, que existe para listar o que cada agente tem de específico.
const TERCEIROS = (rel) => rel.includes('/cloudflare/') || rel.includes('/kit/') || rel.endsWith('setup-dascia-kit/INSTALAR.md');

function arquivos(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...arquivos(p));
    else out.push(p);
  }
  return out;
}

function frontmatter(texto, onde) {
  const m = texto.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) { erro(onde, 'sem frontmatter YAML no começo'); return {}; }
  const campos = {};
  let mapa = null;
  for (const linha of m[1].split('\n')) {
    if (/^\s+\S/.test(linha) && mapa) {
      const [k, ...v] = linha.trim().split(':');
      campos[mapa][k.trim()] = v.join(':').trim();
      continue;
    }
    const kv = linha.match(/^([A-Za-z][\w-]*):(?:\s(.*))?$/);
    if (!kv) { erro(onde, `linha de frontmatter estranha: ${linha}`); continue; }
    const [, k, v = ''] = kv;
    if (v === '') { campos[k] = {}; mapa = k; continue; }
    mapa = null;
    if (/^["']/.test(v)) campos[k] = v.slice(1, -1);
    else {
      if (/:\s|\s#/.test(v)) erro(onde, `o valor de "${k}" tem ": " ou " #" sem aspas, o que quebra o YAML`);
      campos[k] = v;
    }
  }
  return campos;
}

function secaoNotas(texto) {
  const i = texto.indexOf('\n## Notas por agente');
  return i === -1 ? texto.length : i;
}

const nomes = fs.readdirSync(SKILLS, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();

for (const nome of nomes) {
  const dir = path.join(SKILLS, nome);
  const rel = (p) => path.relative(RAIZ, p);
  const skillMd = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillMd)) { erro(rel(dir), 'falta o SKILL.md'); continue; }
  const texto = fs.readFileSync(skillMd, 'utf8');
  const fm = frontmatter(texto, rel(skillMd));

  if (fm.name !== nome) erro(rel(skillMd), `name "${fm.name}" diferente da pasta "${nome}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nome) || nome.length > 64) erro(rel(dir), 'nome da pasta fora do padrão (minúsculas, números e hífen, até 64)');
  if (!fm.description) erro(rel(skillMd), 'falta a description');
  else if (fm.description.length > 1024) erro(rel(skillMd), `description com ${fm.description.length} caracteres (máximo 1024)`);
  if (fm.license !== 'MIT') erro(rel(skillMd), 'falta license: MIT');
  if (!fm.metadata || fm.metadata.kit !== 'dascia-kit' || !fm.metadata.base) erro(rel(skillMd), 'falta metadata com kit e base');
  if (fm['allowed-tools'] !== undefined && typeof fm['allowed-tools'] !== 'string') erro(rel(skillMd), 'allowed-tools em lista quebra validadores estritos');
  if (!fs.existsSync(path.join(dir, 'agents', 'openai.yaml'))) erro(rel(dir), 'falta agents/openai.yaml (usado pelo Codex)');
  if (nome !== 'setup-dascia-kit' && PASSO0 && !texto.includes(PASSO0)) erro(rel(skillMd), 'Passo 0 ausente ou diferente do texto padrão');

  const todos = arquivos(dir);
  const aninhados = todos.filter((p) => path.basename(p) === 'SKILL.md' && p !== skillMd);
  for (const p of aninhados) erro(rel(p), 'SKILL.md aninhado vira skill solta nos instaladores');

  for (const p of todos.filter((f) => f.endsWith('.md'))) {
    const r = rel(p);
    if (r.includes('/cloudflare/') || r.includes('/kit/')) continue;
    const t = fs.readFileSync(p, 'utf8');
    const corpo = t.slice(0, secaoNotas(t));
    if (!TERCEIROS(r)) corpo.split('\n').forEach((linha, i) => {
      if (PRESOS.test(linha)) erro(`${r}:${i + 1}`, `nome preso a um agente fora de "Notas por agente": ${linha.trim().slice(0, 100)}`);
    });
    t.split('\n').forEach((linha, i) => {
      if (/[—–]/.test(linha)) erro(`${r}:${i + 1}`, 'travessão no texto');
    });
    for (const m of t.matchAll(/\.\.\/([a-z0-9-]+)\/SKILL\.md/g)) {
      if (!nomes.includes(m[1])) erro(r, `aponta para a skill irmã "${m[1]}", que não existe no kit`);
    }
  }
}

// Manifestos de plugin listam todas as skills.
for (const manifesto of ['.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json']) {
  const p = path.join(RAIZ, manifesto);
  if (!fs.existsSync(p)) continue;
  let json;
  try { json = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { erro(manifesto, `JSON inválido: ${e.message}`); continue; }
  if (Array.isArray(json.skills)) {
    const listadas = json.skills.map((s) => path.basename(s));
    for (const n of nomes) if (!listadas.includes(n)) erro(manifesto, `não lista a skill ${n}`);
  }
}

for (const a of avisos) console.log(`aviso  ${a}`);
for (const e of erros) console.log(`ERRO   ${e}`);
console.log(`${nomes.length} skills conferidas: ${erros.length} erros, ${avisos.length} avisos.`);
process.exitCode = erros.length ? 1 : 0;
