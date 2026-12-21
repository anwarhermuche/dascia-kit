#!/usr/bin/env node
// Setup do DascIA Kit: detecta o ambiente desta máquina e grava o bloco
// "DascIA Kit: ambiente desta máquina" no arquivo de instruções global de cada agente.
// Node 18 ou mais novo, sem dependências. Funciona em macOS, Linux e Windows.
//
//   node dascia.mjs ambiente [--json]
//   node dascia.mjs bloco --agente <id> [--agentes N] [--worktrees N] [--sem-orca]
//   node dascia.mjs gravar --agente <id> [--arquivo <caminho>] [--agentes N] [--worktrees N] [--sem-orca] [--simular]
//   node dascia.mjs remover --agente <id> [--arquivo <caminho>] [--simular]

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MODELOS = path.join(AQUI, '..', 'modelos');
const INICIO = '<!-- dascia-kit:inicio -->';
const FIM = '<!-- dascia-kit:fim -->';
const TITULO_ORCA = '## Orca: worktrees e agentes em paralelo';
const CASA = os.homedir();
const WIN = process.platform === 'win32';

const casa = (...p) => path.join(CASA, ...p);
const existe = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const ler = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };

// Agentes conhecidos. arquivo: instruções globais (null quando o agente só tem configuração na interface).
// orcaId: o nome que o Orca usa em --agent.
function agentesConhecidos() {
  const env = process.env;
  const claudeDir = env.CLAUDE_CONFIG_DIR || casa('.claude');
  const codexDir = env.CODEX_HOME || casa('.codex');
  const geminiDir = env.GEMINI_CLI_HOME ? path.join(env.GEMINI_CLI_HOME, '.gemini') : casa('.gemini');
  const xdg = env.XDG_CONFIG_HOME || casa('.config');
  const copilotDir = env.COPILOT_HOME || casa('.copilot');
  const grokDir = env.GROK_HOME || casa('.grok');
  const piDir = env.PI_CODING_AGENT_DIR || casa('.pi', 'agent');
  return [
    { id: 'claude-code', nome: 'Claude Code', comandos: ['claude'], pastas: [claudeDir, casa('.claude')], arquivo: arquivoClaude(claudeDir), orcaId: 'claude' },
    { id: 'codex', nome: 'Codex', comandos: ['codex'], pastas: [codexDir], arquivo: path.join(codexDir, 'AGENTS.md'), orcaId: 'codex' },
    { id: 'gemini-cli', nome: 'Gemini CLI', comandos: ['gemini'], pastas: [geminiDir], arquivo: path.join(geminiDir, 'GEMINI.md'), orcaId: 'gemini' },
    { id: 'opencode', nome: 'OpenCode', comandos: ['opencode'], pastas: [path.join(xdg, 'opencode')], arquivo: path.join(env.OPENCODE_CONFIG_DIR || path.join(xdg, 'opencode'), 'AGENTS.md'), orcaId: 'opencode' },
    { id: 'github-copilot', nome: 'GitHub Copilot CLI', comandos: ['copilot'], pastas: [copilotDir], arquivo: path.join(copilotDir, 'copilot-instructions.md'), orcaId: 'copilot' },
    { id: 'grok', nome: 'Grok Build TUI', comandos: ['grok'], pastas: [grokDir], arquivo: path.join(grokDir, 'AGENTS.md'), orcaId: 'grok' },
    { id: 'cursor', nome: 'Cursor / Grok Build (app)', comandos: ['cursor-agent', 'cursor'], pastas: [casa('.cursor')], arquivo: null, orcaId: 'cursor' },
    { id: 'amp', nome: 'Amp', comandos: ['amp'], pastas: [path.join(xdg, 'amp')], arquivo: path.join(xdg, 'amp', 'AGENTS.md'), orcaId: 'amp' },
    { id: 'pi', nome: 'Pi', comandos: ['pi'], pastas: [piDir], arquivo: path.join(piDir, 'AGENTS.md'), orcaId: 'pi' },
    { id: 'oh-my-pi', nome: 'oh-my-pi', comandos: ['omp'], pastas: [casa('.omp')], arquivo: casa('.omp', 'agent', 'AGENTS.md'), orcaId: 'omp' },
    { id: 'droid', nome: 'Factory Droid', comandos: ['droid'], pastas: [casa('.factory')], arquivo: casa('.factory', 'AGENTS.md'), orcaId: 'droid' },
    { id: 'kiro', nome: 'Kiro', comandos: ['kiro-cli', 'kiro'], pastas: [casa('.kiro')], arquivo: casa('.kiro', 'steering', 'dascia-kit.md'), orcaId: 'kiro' },
    // O global_rules.md do Windsurf tem limite de 6.000 caracteres.
    { id: 'windsurf', nome: 'Windsurf', comandos: ['windsurf'], pastas: [casa('.codeium', 'windsurf')], arquivo: casa('.codeium', 'windsurf', 'memories', 'global_rules.md'), orcaId: 'windsurf' },
  ];
}

// No Orca, o Claude Code roda com CLAUDE_CONFIG_DIR num perfil cujo CLAUDE.md só importa o ~/.claude/CLAUDE.md.
// Nesse caso o bloco vai no arquivo importado, que é o da pessoa.
function arquivoClaude(claudeDir) {
  const principal = path.join(claudeDir, 'CLAUDE.md');
  const texto = ler(principal);
  if (texto) {
    const importa = texto.split(/\r?\n/).map((l) => l.trim()).find((l) => /^@~?[\\/].*CLAUDE\.md$/.test(l));
    if (importa) {
      const alvo = importa.slice(1).replace(/^~/, CASA);
      if (path.resolve(alvo) !== path.resolve(principal)) return path.resolve(alvo);
    }
  }
  return principal;
}

function noPath(cmd) {
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const exts = WIN ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : [''];
  for (const d of dirs) for (const e of exts) {
    const p = path.join(d, cmd + e);
    if (existe(p)) return p;
  }
  return null;
}

function rodar(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 15000, shell: WIN });
  return { ok: r.status === 0, saida: `${r.stdout || ''}${r.stderr || ''}`.trim() };
}

function agenteAtual() {
  const e = process.env;
  const ai = (e.AI_AGENT || '').toLowerCase();
  const pelo = [
    ['claude-code', ai.startsWith('claude') || e.CLAUDECODE || e.CLAUDE_CODE],
    ['codex', ai.startsWith('codex') || e.CODEX_THREAD_ID || e.CODEX_SANDBOX || e.CODEX_CI],
    ['gemini-cli', ai.startsWith('gemini') || e.GEMINI_CLI],
    ['opencode', ai.startsWith('opencode') || e.OPENCODE || e.OPENCODE_SESSION_ID],
    ['github-copilot', ai.startsWith('github-copilot') || e.COPILOT_CLI || e.COPILOT_AGENT_SESSION_ID],
    ['cursor', ai.startsWith('cursor') || e.CURSOR_AGENT || e.CURSOR_EXTENSION_HOST_ROLE === 'agent-exec'],
  ];
  const achou = pelo.find(([, sim]) => sim);
  if (achou) return achou[0];
  if (ai) return ai.split(/[@_\s]/)[0];
  return null;
}

function detectarOrca() {
  const e = process.env;
  const linux = process.platform === 'linux';
  // No Linux o comando é orca-ide; o "orca" do GNOME é o leitor de tela.
  const candidatos = [
    e.ORCA_CLI_COMMAND,
    noPath(linux ? 'orca-ide' : 'orca'),
    e.ORCA_CLI_BIN_DIR && path.join(e.ORCA_CLI_BIN_DIR, WIN ? 'orca.cmd' : 'orca'),
  ].filter(Boolean);
  const cli = candidatos.find(existe) || null;
  const apps = [
    '/Applications/Orca.app',
    casa('Applications', 'Orca.app'),
    WIN && e.LOCALAPPDATA && path.join(e.LOCALAPPDATA, 'Programs', 'Orca'),
  ].filter(Boolean);
  const app = apps.find(existe) || null;
  const dentro = e.TERM_PROGRAM === 'Orca' || e.__CFBundleIdentifier === 'com.stablyai.orca'
    || Boolean(e.ORCA_TERMINAL_HANDLE || e.ORCA_WORKTREE_ID || e.ORCA_APP_VERSION);
  return { emUso: Boolean(cli || app || dentro), cli, app, dentroDoOrca: dentro };
}

function detectarRtk() {
  const cmd = noPath('rtk');
  if (!cmd) return { instalado: false };
  const versao = rodar(cmd, ['--version']);
  const gain = rodar(cmd, ['gain']);
  // Outro pacote chamado rtk (Rust Type Kit) não tem o subcomando gain.
  const v = versao.saida.match(/(\d+)\.(\d+)\.(\d+)/);
  const antigo = Boolean(v && Number(v[1]) < 1);
  return { instalado: gain.ok, caminho: cmd, versao: versao.saida.split('\n')[0], colisao: !gain.ok, antigo };
}

function detectarSuperpowers(agentes) {
  const e = process.env;
  const achados = {};
  const contem = (arquivo, re) => { const t = ler(arquivo); return Boolean(t && re.test(t)); };
  const subpasta = (dir, nome) => { try { return fs.readdirSync(dir).some((m) => existe(path.join(dir, m, nome))); } catch { return false; } };
  const temSkill = (dir) => existe(path.join(dir, 'superpowers')) || existe(path.join(dir, 'using-superpowers'));
  const compartilhado = temSkill(casa('.agents', 'skills'));
  const xdg = e.XDG_CONFIG_HOME || casa('.config');
  const claudeDirs = [...new Set([e.CLAUDE_CONFIG_DIR, casa('.claude')].filter(Boolean))];
  const codexDir = e.CODEX_HOME || casa('.codex');
  const geminiDir = e.GEMINI_CLI_HOME ? path.join(e.GEMINI_CLI_HOME, '.gemini') : casa('.gemini');
  const copilotDir = e.COPILOT_HOME || casa('.copilot');
  const piDir = e.PI_CODING_AGENT_DIR || casa('.pi', 'agent');

  achados['claude-code'] = claudeDirs.some((d) => contem(path.join(d, 'plugins', 'installed_plugins.json'), /"superpowers@/));
  achados.codex = compartilhado || contem(path.join(codexDir, 'config.toml'), /\[plugins\."superpowers@/)
    || subpasta(path.join(codexDir, 'plugins', 'cache'), 'superpowers') || existe(path.join(codexDir, 'superpowers'));
  achados['gemini-cli'] = existe(path.join(geminiDir, 'extensions', 'superpowers')) || temSkill(path.join(geminiDir, 'skills'));
  achados.opencode = compartilhado || ['opencode.json', 'opencode.jsonc'].some((f) => contem(path.join(xdg, 'opencode', f), /superpowers@git\+/))
    || temSkill(path.join(xdg, 'opencode', 'skills'));
  achados['github-copilot'] = compartilhado || subpasta(path.join(copilotDir, 'installed-plugins'), 'superpowers');
  achados.pi = compartilhado || contem(path.join(piDir, 'settings.json'), /superpowers/);
  // O Amp lê os plugins do Claude Code.
  achados.amp = compartilhado || achados['claude-code'];
  for (const a of agentes) if (!(a.id in achados)) achados[a.id] = compartilhado;
  return achados;
}

function maquina() {
  const nucleos = typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length;
  const memGB = os.totalmem() / 2 ** 30;
  const livreGB = os.freemem() / 2 ** 30;
  const limitar = (n, min, max) => Math.max(min, Math.min(max, n));
  // Cada agente de código usa de 0,5 a 1 GB e pouca CPU parado; testes, build e Chrome sem janela pesam 1 a 2 GB.
  // Reserva 4 GB para o sistema, o editor e o Orca.
  const agentes = limitar(Math.min(nucleos - 2, Math.floor((memGB - 4) / 1.5)), 1, 8);
  const worktrees = limitar(Math.min(Math.floor(nucleos / 2), Math.floor((memGB - 4) / 3)), 1, Math.min(6, agentes));
  return {
    sistema: `${os.type()} ${os.release()} (${process.arch})`,
    nucleos,
    memoriaGB: Math.round(memGB),
    memoriaLivreGB: Math.round(livreGB * 10) / 10,
    recomendado: { agentes, worktrees },
  };
}

function ambiente() {
  const agentes = agentesConhecidos();
  const sp = detectarSuperpowers(agentes);
  const atual = agenteAtual();
  const lista = agentes.map((a) => {
    const comando = a.comandos.map(noPath).find(Boolean) || null;
    const instalado = Boolean(comando) || a.pastas.some(existe) || a.id === atual;
    const texto = a.arquivo ? ler(a.arquivo) : null;
    return {
      id: a.id, nome: a.nome, orcaId: a.orcaId, instalado, comando,
      arquivoGlobal: a.arquivo,
      arquivoExiste: texto !== null,
      blocoDascia: Boolean(texto && texto.includes(INICIO)),
      secaoOrcaSolta: Boolean(texto && foraDoBloco(texto).includes(TITULO_ORCA)),
      superpowers: Boolean(sp[a.id]),
    };
  });
  return {
    agenteAtual: atual,
    agentes: lista.filter((a) => a.instalado),
    orca: detectarOrca(),
    rtk: detectarRtk(),
    node: process.version,
    maquina: maquina(),
  };
}

function foraDoBloco(texto) {
  const i = texto.indexOf(INICIO);
  const f = texto.indexOf(FIM);
  if (i === -1 || f === -1 || f < i) return texto;
  return texto.slice(0, i) + texto.slice(f + FIM.length);
}

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      o[k] = v;
    } else o._.push(a);
  }
  return o;
}

function montarBloco(amb, op) {
  const agente = agentesConhecidos().find((a) => a.id === op.agente);
  if (!agente) throw new Error(`Agente desconhecido: ${op.agente}. Use um destes: ${agentesConhecidos().map((a) => a.id).join(', ')}`);
  const n = Number(op.agentes || amb.maquina.recomendado.agentes);
  const w = Math.min(n, Number(op.worktrees || amb.maquina.recomendado.worktrees));
  const usaOrca = amb.orca.emUso && !op['sem-orca'];
  const comSp = amb.agentes.find((a) => a.id === agente.id)?.superpowers;
  const hoje = new Date().toISOString().slice(0, 10);
  const linhas = [
    INICIO,
    '## DascIA Kit: ambiente desta máquina',
    '',
    `Agentes em paralelo: até ${n}. Worktrees pesados ao mesmo tempo (com servidor, testes ou build rodando): até ${w}. A conta vale para ${amb.maquina.nucleos} núcleos e ${amb.maquina.memoriaGB} GB de memória. Se a máquina ficar lenta, use menos. Se trocar de máquina, rode a skill setup-dascia-kit de novo (último setup: ${hoje}).`,
    '',
    usaOrca
      ? 'Orca: em uso. Worktrees e agentes em paralelo passam pelo Orca, como diz a seção do Orca logo abaixo.'
      : 'Orca: não usado. Worktrees com `git worktree add` e agentes em paralelo com os subagentes do seu próprio agente.',
    amb.rtk.instalado
      ? 'RTK: instalado. Os comandos de terminal passam pelo rtk, que resume a saída. Quando precisar da saída crua, rode `rtk proxy <comando>`.'
      : 'RTK: não instalado.',
    comSp ? 'Superpowers: instalado.' : 'Superpowers: não instalado.',
  ];
  if (usaOrca) {
    const orca = fs.readFileSync(path.join(MODELOS, 'orca.md'), 'utf8').replaceAll('{{agente}}', agente.orcaId).trim();
    linhas.push('', orca);
  }
  linhas.push(FIM);
  return { texto: linhas.join('\n') + '\n', agente, usaOrca };
}

// Tira a seção do Orca que já existia fora do bloco (do título até o próximo título de nível 2 ou o fim).
function tirarOrcaSolta(texto) {
  const partes = texto.split(/(?=^## )/m);
  const ficou = partes.filter((p) => !p.startsWith(TITULO_ORCA));
  return { texto: ficou.join(''), tirou: ficou.length !== partes.length };
}

function gravar(op, remover = false) {
  const amb = ambiente();
  const { texto: bloco, agente, usaOrca } = remover ? { agente: agentesConhecidos().find((a) => a.id === op.agente) } : montarBloco(amb, op);
  if (!agente) throw new Error(`Agente desconhecido: ${op.agente}`);
  const arquivo = op.arquivo ? path.resolve(String(op.arquivo).replace(/^~/, CASA)) : agente.arquivo;
  if (!arquivo) {
    return { ok: false, motivo: `${agente.nome} não tem arquivo de instruções global. Cole o bloco nas regras do usuário, na configuração do ${agente.nome}.`, bloco };
  }
  const antes = ler(arquivo) ?? '';
  let depois = antes;
  const i = depois.indexOf(INICIO);
  const f = depois.indexOf(FIM);
  if (i !== -1 && f !== -1 && f > i) depois = depois.slice(0, i).replace(/\n*$/, '') + depois.slice(f + FIM.length).replace(/^\n*/, '\n');
  let absorveu = false;
  if (!remover && usaOrca) {
    const r = tirarOrcaSolta(depois);
    depois = r.texto;
    absorveu = r.tirou;
  }
  if (!remover) depois = (depois.replace(/\s*$/, '') + (depois.trim() ? '\n\n' : '') + bloco);
  else depois = depois.replace(/\s*$/, '\n');
  if (depois === antes) return { ok: true, arquivo, mudou: false };
  if (agente.id === 'windsurf' && depois.length > 6000) {
    return { ok: false, arquivo, motivo: `O global_rules.md do Windsurf aceita até 6.000 caracteres e ficaria com ${depois.length}. Grave sem a seção do Orca (--sem-orca) ou encurte o arquivo.` };
  }
  if (op.simular) return { ok: true, arquivo, mudou: true, simulado: true, absorveuSecaoOrca: absorveu, depois };
  let copia = null;
  if (antes) {
    copia = `${arquivo}.antes-do-dascia-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(arquivo, copia);
  }
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, depois);
  return { ok: true, arquivo, mudou: true, copiaDeSeguranca: copia, absorveuSecaoOrca: absorveu };
}

function resumo(amb) {
  const m = amb.maquina;
  const l = [];
  l.push(`Máquina: ${m.sistema}, ${m.nucleos} núcleos, ${m.memoriaGB} GB de memória (${m.memoriaLivreGB} GB livres agora). Node ${amb.node}.`);
  l.push(`Recomendado: até ${m.recomendado.agentes} agentes em paralelo e até ${m.recomendado.worktrees} worktrees pesados ao mesmo tempo.`);
  l.push(`Agente atual: ${amb.agenteAtual || 'não identificado'}.`);
  l.push(`Orca: ${amb.orca.emUso ? `em uso${amb.orca.dentroDoOrca ? ' (este terminal está dentro do Orca)' : ''}` : 'não encontrado'}.`);
  l.push(`RTK: ${amb.rtk.instalado ? `instalado (${amb.rtk.versao}${amb.rtk.antigo ? ', versão antiga: vale atualizar e rodar o rtk init de novo' : ''})` : amb.rtk.colisao ? 'existe um comando rtk, mas não é o Rust Token Killer (rtk gain falhou)' : 'não instalado'}.`);
  l.push('Agentes instalados:');
  for (const a of amb.agentes) {
    const arq = a.arquivoGlobal ? `instruções em ${a.arquivoGlobal}${a.arquivoExiste ? '' : ' (ainda não existe)'}` : 'sem arquivo de instruções global';
    l.push(`  ${a.nome} (${a.id}): ${arq}; bloco DascIA ${a.blocoDascia ? 'presente' : 'ausente'}; superpowers ${a.superpowers ? 'sim' : 'não'}${a.secaoOrcaSolta ? '; já tem uma seção do Orca fora do bloco' : ''}.`);
  }
  return l.join('\n');
}

function principal() {
  const op = args(process.argv.slice(2));
  const cmd = op._[0] || 'ambiente';
  try {
    if (cmd === 'ambiente') {
      const amb = ambiente();
      console.log(op.json ? JSON.stringify(amb, null, 2) : resumo(amb));
    } else if (cmd === 'bloco') {
      if (!op.agente) throw new Error('Diga o agente: --agente claude-code (ou codex, gemini-cli, opencode...)');
      process.stdout.write(montarBloco(ambiente(), op).texto);
    } else if (cmd === 'gravar' || cmd === 'remover') {
      if (!op.agente) throw new Error('Diga o agente: --agente claude-code (ou codex, gemini-cli, opencode...)');
      const r = gravar(op, cmd === 'remover');
      console.log(JSON.stringify(r, null, 2));
      if (!r.ok) process.exitCode = 3;
    } else {
      throw new Error(`Comando desconhecido: ${cmd}. Use ambiente, bloco, gravar ou remover.`);
    }
  } catch (e) {
    console.error(`Erro: ${e.message}`);
    process.exitCode = 2;
  }
}

principal();
