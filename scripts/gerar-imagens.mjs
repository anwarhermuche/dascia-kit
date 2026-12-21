// Gera as imagens do README (banner e fluxo, versões clara e escura).
// Uso: node scripts/gerar-imagens.mjs   (grava em assets/)
// A logo usa os vetores oficiais da DascIA (mark.svg e o nome da logo completa do site dascia.com.br),
// guardados em assets/fonte/logo-dascia-vetores.json. Não redesenhe a logo à mão.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || new URL('../assets/', import.meta.url).pathname;
const V = JSON.parse(readFileSync(new URL('../assets/fonte/logo-dascia-vetores.json', import.meta.url), 'utf8'));
// Recorte da logo completa no espaço de coordenadas original (viewBox 0 0 109.81 48.72).
const LOGO = { x: 11.4, y: 11.5, w: 86.8, h: 25.7, base: 30.56, fimLetras: 97.7 };
const MARCA = { x: 11, y: 12, w: 26, h: 25 };
const OFICIAL = ['#3fb3f6', '#98f977'];
function gradOficial(id) {
  return `<linearGradient id="${id}" x1="11" y1="36" x2="36" y2="13" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${OFICIAL[0]}"/><stop offset="1" stop-color="${OFICIAL[1]}"/></linearGradient>`;
}
const pathsMarca = (id) => `<g fill="url(#${id})">${V.marca.map((d) => `<path d="${d}"/>`).join('')}</g>`;
const pathsLetras = (cor) => `<g fill="${cor}">${V.letras.map((d) => `<path d="${d}"/>`).join('')}</g>`;
// Logo completa (redemoinho + DascIA) com altura h, canto superior esquerdo em (x, y).
function logoCompleta(x, y, h, corLetras, id) {
  const s = h / LOGO.h;
  return { s, svg: `<svg x="${f(x)}" y="${f(y)}" width="${f(LOGO.w * s)}" height="${f(h)}" viewBox="${LOGO.x} ${LOGO.y} ${LOGO.w} ${LOGO.h}" overflow="visible"><defs>${gradOficial(id)}</defs>${pathsMarca(id)}${pathsLetras(corLetras)}</svg>` };
}
function marca(cx, cy, tam, id, opacidade = 1) {
  return `<svg x="${f(cx - tam / 2)}" y="${f(cy - tam / 2)}" width="${f(tam)}" height="${f(tam * MARCA.h / MARCA.w)}" viewBox="${MARCA.x} ${MARCA.y} ${MARCA.w} ${MARCA.h}" opacity="${opacidade}"><defs>${gradOficial(id)}</defs>${pathsMarca(id)}</svg>`;
}
mkdirSync(OUT, { recursive: true });

const SANS = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

const THEMES = {
  escuro: {
    bg: '#080c0f', edge: '#1b262c', surface: '#0e161a', surfaceEdge: '#23323a',
    text: '#f0f3f5', phrase: '#dce3e7', text2: '#a6b0b7', muted: '#7b8b94',
    arrow: '#56676f', loop: '#7b8b94',
    g1: '#4bc3f4', g2: '#91fb93', kit1: '#4bc3f4', kit2: '#91fb93',
    accent: '#62d0ec', strong: '#cfd8dc', badgeText: '#061015',
    dot: '#ffffff', dotOpacity: 0.085, glow: 0.18, letras: '#ffffff', fundoMarca: 0.2, pillBg: '#12222a', pillEdge: '#2a4450',
  },
  claro: {
    bg: '#f5f8f8', edge: '#d9e1e4', surface: '#ffffff', surfaceEdge: '#d3dce0',
    text: '#0b1418', phrase: '#1d2a31', text2: '#45545d', muted: '#5f6f78',
    arrow: '#97a6ae', loop: '#7f8f98',
    g1: '#0b8fc4', g2: '#2f9e58', kit1: '#0a7fae', kit2: '#2a8a4c',
    accent: '#0a7aa3', strong: '#26343b', badgeText: '#ffffff',
    dot: '#0b1418', dotOpacity: 0.07, glow: 0.10, letras: '#0b1418', fundoMarca: 0.16, pillBg: '#e6f2f5', pillEdge: '#bcd9e2',
  },
};

// Redemoinho da DascIA: braços em espiral logarítmica, do anel de fora para o de dentro.
const f = (x) => (Math.round(x * 10) / 10).toString();

function banner(t) {
  const W = 1280, H = 360;
  const vx = 1110, vy = 180;
  const X = 88;
  const lg = logoCompleta(X, 50, 118, t.letras, 'oficial');
  const base = 50 + (LOGO.base - LOGO.y) * lg.s;
  const kitX = X + (LOGO.fimLetras - LOGO.x) * lg.s + 30;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo desc">
  <title id="titulo">DascIA Kit</title>
  <desc id="desc">Logo da DascIA. Kit: do zero à produção com agentes de código. Baseado nas skills de Matt Pocock, dascia.com.br.</desc>
  <defs>
    <linearGradient id="kit" gradientUnits="userSpaceOnUse" x1="${f(kitX)}" y1="0" x2="${f(kitX + 150)}" y2="0"><stop offset="0" stop-color="${t.kit1}"/><stop offset="1" stop-color="${t.kit2}"/></linearGradient>
    <radialGradient id="brilho" cx="${vx}" cy="${vy}" r="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.g1}" stop-opacity="${t.glow}"/><stop offset="0.45" stop-color="${t.g2}" stop-opacity="${t.glow * 0.35}"/><stop offset="1" stop-color="${t.g2}" stop-opacity="0"/></radialGradient>
    <pattern id="pontos" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.1" fill="${t.dot}"/></pattern>
    <radialGradient id="esmaece" cx="${vx}" cy="${vy}" r="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="mascara"><rect width="${W}" height="${H}" fill="url(#esmaece)"/></mask>
    <clipPath id="moldura"><rect width="${W}" height="${H}" rx="20"/></clipPath>
  </defs>
  <g clip-path="url(#moldura)">
    <rect width="${W}" height="${H}" fill="${t.bg}"/>
    <rect width="${W}" height="${H}" fill="url(#pontos)" opacity="${t.dotOpacity}" mask="url(#mascara)"/>
    <rect width="${W}" height="${H}" fill="url(#brilho)"/>
    ${marca(vx, vy, 330, 'fundo', t.fundoMarca)}
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="19.5" fill="none" stroke="${t.edge}"/>
  ${lg.svg}
  <text x="${f(kitX)}" y="${f(base)}" font-family="'IBM Plex Mono', ${MONO}" font-size="84" font-weight="300" fill="url(#kit)">Kit</text>
  <text x="${X + 2}" y="236" font-family="${SANS}" font-size="34" font-weight="400" fill="${t.phrase}">Do zero à produção com agentes de código</text>
  <text x="${X + 2}" y="292" font-family="${MONO}" font-size="19" fill="${t.muted}">Baseado nas skills de <tspan fill="${t.strong}">Matt Pocock</tspan> · <tspan fill="${t.accent}">dascia.com.br</tspan></text>
</svg>
`;
}

const STEPS = [
  { n: 1, skill: 'grill-with-docs', lines: [[['Entrevista até alinhar, e']], [['escreve '], ['CONTEXT.md', 'mono'], [' e ADRs']]] },
  { n: 2, skill: 'to-spec', lines: [[['A conversa vira spec (PRD)']]] },
  { n: 3, skill: 'to-prototype', lines: [[['A spec vira protótipo']], [['navegável']]] },
  { n: 4, skill: 'to-tickets-using-prototype', lines: [[['O protótipo vira tickets']], [['em fatias verticais']]] },
  { n: 5, skill: 'implement', lines: [[['Cada ticket vira código']], [['testado (TDD) e revisado']]] },
  { n: 6, skill: 'security-audit', lines: [[['Revisão de segurança']], [['antes de publicar']]] },
];

function flow(t) {
  const W = 1280;
  const PAD = 40, CW = 370, GAP = 45, CH = 184, ROWGAP = 84;
  const row1 = 100, row2 = row1 + CH + ROWGAP;
  const colX = [PAD, PAD + CW + GAP, PAD + 2 * (CW + GAP)];
  const cx = (c) => colX[c] + CW / 2;
  const loopY = row2 + CH + 40;
  const labelY = loopY + 30;
  const bandY = labelY + 34, bandH = 58;
  const H = bandY + bandH + PAD;

  const card = (s, x, y) => {
    const ip = 26;
    const desc = s.lines
      .map((parts, i) => {
        const spans = parts
          .map(([txt, kind]) => (kind === 'mono' ? `<tspan font-family="${MONO}" font-size="18" fill="${t.strong}">${txt}</tspan>` : txt))
          .join('');
        return `<text x="${x + ip}" y="${y + 130 + i * 28}" font-family="${SANS}" font-size="20" fill="${t.text2}">${spans}</text>`;
      })
      .join('\n    ');
    return `<g>
    <rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="14" fill="${t.surface}" stroke="${t.surfaceEdge}"/>
    <rect x="${x + ip}" y="${y + 24}" width="34" height="34" rx="9" fill="url(#selo)"/>
    <text x="${x + ip + 17}" y="${y + 47.5}" text-anchor="middle" font-family="${MONO}" font-size="18" font-weight="700" fill="${t.badgeText}">${s.n}</text>
    <text x="${x + ip}" y="${y + 92}" font-family="${MONO}" font-size="20" font-weight="600" letter-spacing="-0.3" fill="${t.text}">${s.skill}</text>
    ${desc}
  </g>`;
  };

  const head = (x, y, dir) => {
    // ponta de seta: dir = 'r' | 'u' | 'd'
    const s = 7;
    if (dir === 'r') return `<path d="M${x - s} ${y - s}L${x} ${y}L${x - s} ${y + s}" fill="none"/>`;
    if (dir === 'd') return `<path d="M${x - s} ${y - s}L${x} ${y}L${x + s} ${y - s}" fill="none"/>`;
    return `<path d="M${x - s} ${y + s}L${x} ${y}L${x + s} ${y + s}" fill="none"/>`;
  };
  const hArrow = (x1, x2, y) => `<path d="M${x1} ${y}H${x2}"/>${head(x2, y, 'r')}`;

  const arrows = [];
  const midY1 = row1 + CH / 2, midY2 = row2 + CH / 2;
  for (const y of [midY1, midY2]) {
    arrows.push(hArrow(colX[0] + CW + 8, colX[1] - 9, y));
    arrows.push(hArrow(colX[1] + CW + 8, colX[2] - 9, y));
  }
  // de 3 para 4: desce, volta para a esquerda e entra no cartão 4
  const wy = row1 + CH + ROWGAP / 2, r = 14;
  arrows.push(
    `<path d="M${cx(2)} ${row1 + CH + 8}V${wy - r}Q${cx(2)} ${wy} ${cx(2) - r} ${wy}H${cx(0) + r}Q${cx(0)} ${wy} ${cx(0)} ${wy + r}V${row2 - 9}"/>${head(cx(0), row2 - 9, 'd')}`
  );

  // volta de 6 para 5, discreta e tracejada
  const loop = `<g fill="none" stroke="${t.loop}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${cx(2)} ${row2 + CH + 8}V${loopY - r}Q${cx(2)} ${loopY} ${cx(2) - r} ${loopY}H${cx(1) + r}Q${cx(1)} ${loopY} ${cx(1)} ${loopY - r}V${row2 + CH + 10}" stroke-dasharray="5 6"/>
    ${head(cx(1), row2 + CH + 9, 'u')}
  </g>
  <text x="${(cx(1) + cx(2)) / 2}" y="${labelY}" text-anchor="middle" font-family="${SANS}" font-size="18" font-style="italic" fill="${t.muted}">achou falha? corrige e revisa de novo</text>`;

  const pillW = 92;
  const band = `<rect x="${PAD}" y="${bandY}" width="${W - 2 * PAD}" height="${bandH}" rx="12" fill="${t.surface}" stroke="${t.surfaceEdge}"/>
  <rect x="${PAD + 14}" y="${bandY + 14}" width="${pillW}" height="30" rx="8" fill="${t.pillBg}" stroke="${t.pillEdge}"/>
  <text x="${PAD + 14 + pillW / 2}" y="${bandY + 34.5}" text-anchor="middle" font-family="${MONO}" font-size="15" font-weight="700" fill="${t.accent}">Passo 0</text>
  <text x="${PAD + 14 + pillW + 16}" y="${bandY + 35}" font-family="${SANS}" font-size="18" fill="${t.text2}">em toda skill: <tspan font-family="${MONO}" font-size="17" font-weight="600" fill="${t.accent}">setup-dascia-kit</tspan> confere Orca, RTK, superpowers e quantos agentes a máquina aguenta</text>`;

  // cabeçalho: rótulo à esquerda, marca à direita
  const lgH = 24;
  const kitW = 3 * 0.6 * 17;
  const lgW = LOGO.w * (lgH / LOGO.h);
  const lgX = W - PAD - kitW - 8 - lgW;
  const lgPeq = logoCompleta(lgX, 41, lgH, t.letras, 'mini');
  const baseKit = 41 + (LOGO.base - LOGO.y) * lgPeq.s;
  const header = `<rect x="${PAD}" y="${50}" width="22" height="3" rx="1.5" fill="url(#selo)"/>
  <text x="${PAD + 34}" y="${57}" font-family="${MONO}" font-size="15" letter-spacing="2.4" fill="${t.muted}">FLUXO DE DESENVOLVIMENTO</text>
  ${lgPeq.svg}
  <text x="${W - PAD}" y="${f(baseKit)}" text-anchor="end" font-family="'IBM Plex Mono', ${MONO}" font-size="17" font-weight="400" fill="${t.accent}">Kit</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="titulo desc">
  <title id="titulo">Fluxo de desenvolvimento do DascIA Kit</title>
  <desc id="desc">Seis etapas: 1 grill-with-docs, entrevista até alinhar e escreve CONTEXT.md e ADRs. 2 to-spec, a conversa vira spec (PRD). 3 to-prototype, a spec vira protótipo navegável. 4 to-tickets-using-prototype, o protótipo vira tickets em fatias verticais. 5 implement, cada ticket vira código testado (TDD) e revisado. 6 security-audit, revisão de segurança antes de publicar. Se a auditoria achar falha, volta para implement, corrige e revisa de novo. Passo 0 em toda skill: setup-dascia-kit confere Orca, RTK, superpowers e quantos agentes a máquina aguenta.</desc>
  <defs>
    <linearGradient id="selo" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${t.g1}"/><stop offset="1" stop-color="${t.g2}"/></linearGradient>
    <clipPath id="moldura"><rect width="${W}" height="${H}" rx="20"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" rx="20" fill="${t.bg}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="19.5" fill="none" stroke="${t.edge}"/>
  ${header}
  <g fill="none" stroke="${t.arrow}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    ${arrows.join('\n    ')}
  </g>
  ${STEPS.map((s, i) => card(s, colX[i % 3], i < 3 ? row1 : row2)).join('\n  ')}
  ${loop}
  ${band}
</svg>
`;
}

for (const [name, t] of Object.entries(THEMES)) {
  writeFileSync(join(OUT, `banner-${name}.svg`), banner(t));
  writeFileSync(join(OUT, `fluxo-${name}.svg`), flow(t));
}
console.log('ok', OUT);
