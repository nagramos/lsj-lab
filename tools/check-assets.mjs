#!/usr/bin/env node
// Checagem e preparo das imagens do ChatGPT (regras em docs/ARTE.md, fila em docs/arte/FILA.md).
//
//   node tools/check-assets.mjs                 confere todos os PNGs em assets/
//   node tools/check-assets.mjs <arquivo.png>   confere só esses
//   node tools/check-assets.mjs --fix <bruto.png> <ID>
//        pega o PNG que veio do ChatGPT, remove fundo branco/xadrez/magenta, recorta,
//        redimensiona para o tamanho final do item <ID> da fila (ex.: E3) e grava no destino.
//        B3 (planilha de props) é cortada em assets/cenarios/prop-1.png, prop-2.png...
//        ID C2-C8: planilha com as 7 palavras empilhadas, cortada em word-*.png.
//        ID D2-D8: planilha com 7 ícones (4 em cima, 3 embaixo), cortada em icon-*.png.
//        ID F2-F6: planilha com 5 cores da Isca 2 empilhadas, cortada em isca2-2..6.png.
//
// Sai com código 1 se algum arquivo precisa ser refeito.
import { readFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, basename, relative } from 'node:path';
import { readPNG, writePNG } from './png.mjs';

const ROOT = join(dirname(new URL(import.meta.url).pathname), '..');
const SPECIES = 'sardinha|sororoca|robalo_flecha|xareu|olho_de_boi';
const POSES = 'strike|jump|shake|tired|catch';

// Tipo de cada arquivo pelo caminho: tamanho final e o que é exigido.
const KINDS = [
  { kind: 'pose', re: new RegExp(`^assets/peixes/(${SPECIES})_(${POSES})\\.png$`), size: [1024, 512], alpha: true, margin: true },
  { kind: 'peixe', re: new RegExp(`^assets/peixes/(${SPECIES})\\.png$`), width: [800, 1024], alpha: true, trimmed: true },
  { kind: 'boca', re: new RegExp(`^assets/peixes/(${SPECIES})_mouth\\.png$`), width: [800, 1024], alpha: true }, // gerada por tools/mouth-art.py
  { kind: 'jig', re: /^assets\/jigs\/(jig|isca2)-[1-6]\.png$/, width: [400, 500], alpha: true, trimmed: true },
  { kind: 'moldura', re: /^assets\/ui\/frame-(hint|action|loss|catch)\.png$/, width: [512, 512], height: [100, 200], alpha: true, trimmed: true },
  { kind: 'icone', re: /^assets\/ui\/icon-[a-z-]+\.png$/, size: [128, 128], alpha: true, margin: true },
  { kind: 'letra', re: /^assets\/ui\/word-[a-z-]+\.png$/, height: [160, 240], alpha: true, trimmed: true },
  { kind: 'leito', re: /^assets\/cenarios\/leito-(costao|praia)\.png$/, size: [1536, 512], alpha: true },
  { kind: 'prop', re: /^assets\/cenarios\/prop-[a-z0-9-]+\.png$/, alpha: true, trimmed: true },
  { kind: 'cenario', re: /^assets\/cenarios\/(costao|praia)-[a-z-]+\.png$/ },
  { kind: 'legado', re: /^assets\/(peixes\/peixe-\d|jigs\/jigs-sheet)\.png$/ },
];

const A = 24; // alfa mínimo para contar como "pintado"

function pixel(img, x, y) { const i = (y * img.width + x) * 4, d = img.data; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; }
function dist(a, b) { return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); }

function bbox(img) {
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++)
    if (img.data[(y * img.width + x) * 4 + 3] > A) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Cores de fundo prováveis: pixels opacos dos quatro cantos (1 cor, ou 2 se for xadrez).
function backgroundColors(img) {
  const s = Math.max(4, Math.round(Math.min(img.width, img.height) * 0.02)), cols = [];
  const corners = [[0, 0], [img.width - s, 0], [0, img.height - s], [img.width - s, img.height - s]];
  // Fundo só conta se pelo menos 3 cantos são opacos (o leito do mar é opaco só embaixo, e isso é desenho).
  const opaque = corners.filter(([cx, cy]) => pixel(img, cx + (s >> 1), cy + (s >> 1))[3] >= 250).length;
  if (opaque < 3) return [];
  for (const [cx, cy] of corners)
    for (let y = cy; y < cy + s; y++) for (let x = cx; x < cx + s; x++) {
      const p = pixel(img, x, y); if (p[3] < 250) continue;
      const c = cols.find(c => dist(c.rgb, p) < 20); if (c) c.n++; else cols.push({ rgb: p, n: 1 });
    }
  const total = cols.reduce((t, c) => t + c.n, 0);
  return cols.filter(c => c.n > total * 0.1).sort((a, b) => b.n - a.n).slice(0, 2).map(c => c.rgb);
}

function check(rel) {
  const problems = [], notes = [];
  const spec = KINDS.find(k => k.re.test(rel));
  if (!spec) problems.push('nome ou pasta fora da convenção (docs/ARTE.md §5)');
  if (spec?.kind === 'legado') notes.push('legado: não usar como referência');
  if (spec?.kind === 'legado' || spec?.kind === 'cenario') return { rel, problems, notes, kind: spec.kind };
  let img;
  try { img = readPNG(join(ROOT, rel)); } catch (e) { return { rel, problems: [`não abre: ${e.message}`], notes }; }
  const { width: w, height: h } = img;
  notes.push(`${w}×${h}`);
  if (spec?.size && (w !== spec.size[0] || h !== spec.size[1])) problems.push(`tamanho ${w}×${h}, esperado ${spec.size.join('×')}`);
  if (spec?.width && (w < spec.width[0] || w > spec.width[1])) problems.push(`largura ${w}, esperado ${spec.width.join('–')}`);
  if (spec?.height && (h < spec.height[0] || h > spec.height[1])) problems.push(`altura ${h}, esperado ${spec.height.join('–')}`);
  if (spec?.alpha && !img.hasAlpha) problems.push('sem canal alfa (fundo não é transparente)');

  const bg = backgroundColors(img);
  if (bg.length) problems.push(`fundo opaco nos cantos (${bg.map(c => `rgb(${c.slice(0, 3)})`).join(' e ')}${bg.length === 2 ? ', parece xadrez falso' : ''}): rodar --fix`);

  // Sobra de fundo claro e halo: pixels claros na borda do desenho, colados no transparente.
  let edge = 0, light = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = pixel(img, x, y); if (p[3] <= A) continue;
    if (pixel(img, x - 1, y)[3] > A && pixel(img, x + 1, y)[3] > A && pixel(img, x, y - 1)[3] > A && pixel(img, x, y + 1)[3] > A) continue;
    edge++; if (Math.min(p[0], p[1], p[2]) > 225) light++;
  }
  if (edge > 50 && light / edge > 0.35) problems.push(`halo claro no contorno (${Math.round(100 * light / edge)}% da borda): rodar --fix`);

  const b = bbox(img);
  if (!b) problems.push('imagem vazia');
  else {
    const touches = b.x0 === 0 || b.y0 === 0 || b.x1 === w - 1 || b.y1 === h - 1;
    if (spec?.margin && touches && !bg.length) problems.push('desenho encosta na borda (cortado?): pedir de novo com "whole fish visible"');
    if (spec?.trimmed && (b.x0 > 4 || b.y0 > 4 || w - 1 - b.x1 > 4 || h - 1 - b.y1 > 4)) notes.push('sobra margem transparente (rodar --fix recorta)');
  }
  return { rel, problems, notes, kind: spec?.kind };
}

// ---------- --fix ----------
function removeBackground(img) {
  const bg = backgroundColors(img); if (!bg.length) return 0;
  const { width: w, height: h, data } = img, TOL = 30, SOFT = 110, seen = new Uint8Array(w * h), stack = [];
  const near = i => { const p = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]; return Math.min(...bg.map(c => dist(c, p))); };
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  let removed = 0;
  while (stack.length) {
    const i = stack.pop(); if (seen[i]) continue; seen[i] = 1;
    if (near(i) > TOL) continue;
    data[i * 4 + 3] = 0; removed++;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (y > 0) stack.push(i - w); if (y < h - 1) stack.push(i + w);
  }
  // Contorno suave: pixels vizinhos do fundo removido viram semitransparentes e perdem a cor do fundo.
  // Contorno suave, 3 voltas: cada pixel da borda vira semitransparente conforme a distância
  // da cor do fundo, e perde a tinta do fundo (sem halo branco/magenta).
  const c0 = bg[0], SOFT_ = SOFT, done = new Uint8Array(w * h);
  // Fundo de cor saturada (magenta, verde): tira o reflexo dessa cor do contorno.
  const spill = Math.max(...c0.slice(0, 3)) - Math.min(...c0.slice(0, 3)) > 120 ? c0.slice(0, 3).map(v => v > 128) : null;
  for (let i = 0; i < w * h; i++) if (!data[i * 4 + 3]) done[i] = 1;
  for (let ring = 0; ring < 3; ring++) {
    const edge = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (done[i]) continue;
      if ((x > 0 && done[i - 1]) || (x < w - 1 && done[i + 1]) || (y > 0 && done[i - w]) || (y < h - 1 && done[i + w])) edge.push(i);
    }
    for (const i of edge) {
      if (spill) despill(data, i, spill);
      const a = Math.min(1, near(i) / SOFT_);
      if (a < 1) {
        for (let k = 0; k < 3; k++) data[i * 4 + k] = a > 0.05 ? (data[i * 4 + k] - c0[k] * (1 - a)) / a : 0;
        data[i * 4 + 3] = Math.round(255 * a);
      }
    }
    for (const i of edge) done[i] = 1;
  }
  return removed;
}

function despill(data, i, strong) {
  const hi = [0, 1, 2].filter(k => strong[k]), lo = [0, 1, 2].filter(k => !strong[k]);
  if (!hi.length || !lo.length) return;
  const base = Math.max(...lo.map(k => data[i * 4 + k])), ex = Math.min(...hi.map(k => data[i * 4 + k])) - base;
  if (ex > 0) for (const k of hi) data[i * 4 + k] -= ex;
}

function crop(img, b) {
  const out = { width: b.w, height: b.h, data: new Uint8ClampedArray(b.w * b.h * 4), hasAlpha: true };
  for (let y = 0; y < b.h; y++) out.data.set(img.data.subarray(((b.y0 + y) * img.width + b.x0) * 4, ((b.y0 + y) * img.width + b.x0 + b.w) * 4), y * b.w * 4);
  return out;
}

// Redimensiona por média de área (alfa pré-multiplicado, sem halo escuro).
function resize(img, W, H) {
  const out = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4), hasAlpha: true }, sx = img.width / W, sy = img.height / H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xa = x * sx, xb = Math.max(xa + 1e-6, (x + 1) * sx), ya = y * sy, yb = Math.max(ya + 1e-6, (y + 1) * sy);
    let r = 0, g = 0, bl = 0, a = 0, wt = 0;
    for (let yy = Math.floor(ya); yy < Math.min(img.height, Math.ceil(yb)); yy++) {
      const fy = Math.min(yb, yy + 1) - Math.max(ya, yy);
      for (let xx = Math.floor(xa); xx < Math.min(img.width, Math.ceil(xb)); xx++) {
        const f = fy * (Math.min(xb, xx + 1) - Math.max(xa, xx)), i = (yy * img.width + xx) * 4, al = img.data[i + 3] / 255;
        r += img.data[i] * al * f; g += img.data[i + 1] * al * f; bl += img.data[i + 2] * al * f; a += al * f; wt += f;
      }
    }
    const o = (y * W + x) * 4;
    if (a > 0) { out.data[o] = r / a; out.data[o + 1] = g / a; out.data[o + 2] = bl / a; }
    out.data[o + 3] = 255 * a / wt;
  }
  return out;
}

function place(img, W, H, maxW, maxH, alignBottom = false) {
  const s = Math.min(maxW / img.width, maxH / img.height), r = resize(img, Math.round(img.width * s), Math.round(img.height * s));
  const out = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4), hasAlpha: true };
  const ox = (W - r.width) >> 1, oy = alignBottom ? H - r.height : (H - r.height) >> 1;
  for (let y = 0; y < r.height; y++) out.data.set(r.data.subarray(y * r.width * 4, (y + 1) * r.width * 4), ((oy + y) * W + ox) * 4);
  return out;
}

// Planilha: separa cada objeto por colunas vazias (props lado a lado) ou por linhas vazias (palavras empilhadas).
function splitSheet(img, byRows = false) {
  const n = byRows ? img.height : img.width, m = byRows ? img.width : img.height, spans = []; let start = -1, last = -1;
  for (let a = 0; a <= n; a++) {
    let filled = false;
    if (a < n) for (let b = 0; b < m; b++) { const x = byRows ? b : a, y = byRows ? a : b; if (img.data[(y * img.width + x) * 4 + 3] > A) { filled = true; break; } }
    if (filled) { if (start < 0) start = a; last = a; }
    // Só corta depois de 40 px vazios: buracos menores fazem parte do desenho (ex.: linha cortada).
    if (!filled && start >= 0 && (a - last > 40 || a === n)) { if (last - start > 12) spans.push([start, last]); start = -1; }
  }
  return spans.map(([s0, s1]) => {
    const part = byRows ? crop(img, { x0: 0, y0: s0, x1: img.width - 1, y1: s1, w: img.width, h: s1 - s0 + 1 })
                        : crop(img, { x0: s0, y0: 0, x1: s1, y1: img.height - 1, w: s1 - s0 + 1, h: img.height });
    return crop(part, bbox(part));
  });
}

// Planilha de palavras (C2–C8 de uma vez): uma palavra por linha, na ordem da fila.
const WORDS_SHEET = ['otimo', 'salto', 'cortou', 'enroscou', 'escapou', 'na-caixa', 'especie-nova'];
// Planilha de ícones (D2–D8 de uma vez): 2 linhas, 4 em cima e 3 embaixo, lidos da esquerda para a direita.
const ICONS_SHEET = ['line-cut', 'snag', 'jump', 'jig', 'lure-box', 'new-species', 'trophy'];
// Planilha de cores da Isca 2 (F2-F6): uma isca por linha, de cima para baixo.
const ISCA2_SHEET = ['isca2-2', 'isca2-3', 'isca2-4', 'isca2-5', 'isca2-6'];

function destinationFor(id) {
  const isca = id.match(/^ISCA(\d+)-([1-6])$/); // ex.: ISCA2-3 → assets/jigs/isca2-3.png (cores vindas de foto)
  if (isca) return `assets/jigs/isca${isca[1]}-${isca[2]}.png`;
  const fila = readFileSync(join(ROOT, 'docs/arte/FILA.md'), 'utf8');
  const m = fila.match(new RegExp(`^### ${id} ·[\\s\\S]*?\\*\\*Arquivo:\\*\\* \`([^\`]+)\``, 'm'));
  if (!m) throw new Error(`item ${id} não está em docs/arte/FILA.md`);
  return m[1];
}

function fix(src, id) {
  if (id.toUpperCase() === 'C2-C8') {
    let img = readPNG(src); removeBackground(img);
    const parts = splitSheet(crop(img, bbox(img)), true);
    if (parts.length !== WORDS_SHEET.length) console.log(`  atenção: achei ${parts.length} palavras, esperava ${WORDS_SHEET.length}; conferir`);
    parts.slice(0, WORDS_SHEET.length).forEach((p, i) => {
      const d = `assets/ui/word-${WORDS_SHEET[i]}.png`;
      writePNG(join(ROOT, d), resize(p, Math.round(p.width * 200 / p.height), 200));
      report([check(d)]);
    });
    return;
  }
  if (id.toUpperCase() === 'F2-F6') {
    let img = readPNG(src); removeBackground(img);
    const parts = splitSheet(crop(img, bbox(img)), true);
    if (parts.length !== ISCA2_SHEET.length) console.log(`  atenção: achei ${parts.length} iscas, esperava ${ISCA2_SHEET.length}; conferir`);
    parts.slice(0, ISCA2_SHEET.length).forEach((p, i) => {
      const d = `assets/jigs/${ISCA2_SHEET[i]}.png`;
      writePNG(join(ROOT, d), resize(p, 450, Math.round(p.height * 450 / p.width)));
      report([check(d)]);
    });
    return;
  }
  if (id.toUpperCase() === 'D2-D8') {
    let img = readPNG(src); removeBackground(img);
    const parts = splitSheet(crop(img, bbox(img)), true).flatMap(row => splitSheet(row));
    if (parts.length !== ICONS_SHEET.length) console.log(`  atenção: achei ${parts.length} ícones, esperava ${ICONS_SHEET.length}; conferir`);
    parts.slice(0, ICONS_SHEET.length).forEach((p, i) => {
      const d = `assets/ui/icon-${ICONS_SHEET[i]}.png`;
      writePNG(join(ROOT, d), place(p, 128, 128, 120, 120));
      report([check(d)]);
    });
    return;
  }
  const dest = destinationFor(id.toUpperCase());
  let img = readPNG(src);
  const removed = removeBackground(img);
  console.log(`${id}: fundo removido em ${removed} px`);
  const b = bbox(img); if (!b) throw new Error('nada sobrou depois de remover o fundo');
  img = crop(img, b);
  const kind = KINDS.find(k => k.re.test(dest))?.kind;
  let outs = [[dest, img]];
  if (kind === 'pose') outs = [[dest, place(img, 1024, 512, 960, 480)]];
  else if (kind === 'peixe') outs = [[dest, resize(img, 880, Math.round(img.height * 880 / img.width))]];
  else if (kind === 'jig') outs = [[dest, resize(img, 450, Math.round(img.height * 450 / img.width))]];
  else if (kind === 'moldura') outs = [[dest, resize(img, 512, Math.round(img.height * 512 / img.width))]]; // escala uniforme: cantos continuam redondos
  else if (kind === 'icone') outs = [[dest, place(img, 128, 128, 120, 120)]];
  else if (kind === 'letra') outs = [[dest, resize(img, Math.round(img.width * 200 / img.height), 200)]];
  else if (kind === 'leito') outs = [[dest, place(img, 1536, 512, 1536, 512, true)]];
  else if (/props-sheet/.test(dest)) outs = splitSheet(img).map((p, i) => [join(dirname(dest), `prop-${i + 1}.png`), p]);
  for (const [d, o] of outs) {
    mkdirSync(join(ROOT, dirname(d)), { recursive: true });
    writePNG(join(ROOT, d), o);
    report([check(d)]);
  }
  if (kind === 'leito') console.log('  atenção: conferir a emenda esquerda/direita no celular');
  if (kind === 'moldura') console.log('  atenção: o raio do canto precisa caber no slice de 24 px');
}

function walk(dir) {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : n.endsWith('.png') ? [p] : []; });
}

function report(results) {
  let bad = 0;
  for (const r of results) {
    const ok = !r.problems.length; if (!ok) bad++;
    console.log(`${ok ? 'OK    ' : 'REFAZER'} ${r.rel}${r.kind ? ` [${r.kind}]` : ''}  ${r.notes.join(' · ')}`);
    for (const p of r.problems) console.log(`        - ${p}`);
  }
  return bad;
}

const args = process.argv.slice(2);
if (args[0] === '--fix') {
  if (args.length !== 3) { console.error('uso: node tools/check-assets.mjs --fix <bruto.png> <ID>'); process.exit(2); }
  fix(args[1], args[2]);
} else {
  const files = args.length ? args.map(f => relative(ROOT, join(process.cwd(), f))) : walk(join(ROOT, 'assets')).map(f => relative(ROOT, f));
  const bad = report(files.filter(f => existsSync(join(ROOT, f))).sort().map(check));
  console.log(`\n${files.length - bad} ok, ${bad} para refazer`);
  process.exit(bad ? 1 : 0);
}
