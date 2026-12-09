// Fonte da verdade das iscas: MODELOS (comportamento) × CORES (só visual, por decisão de 08/12).
// Física (physics-lsj.js), ritmo (rhythm.js), IA (fish-ai.js via jig.lure/jig.species) e a Caixa (ui.js) leem daqui.
//
// A COR muda a atração conforme a LUZ do cenário (decisão de 08/12): multiplicadores 0,8–1,2.
//
// Isca 1 = Short Jig: compacto, afunda rápido, dardo seco. Herdou o perfil "Compact Bullet" (antigo jig-2).
// Isca 2 = Slow Jig: Zeake S-Bit 30 g (https://zeake.jp/items/s-bit/). Folha larga com peso atrás (arremessa longe),
//   sobe pouco no lift, cai planando "hira-hira" e ondula/pisca até no recolhimento reto.
//   Pesquisa e fontes: docs/PLANO_JIGS.md.

/** Luzes possíveis do cenário. Pacote 8: cada expedição sorteia uma luz por ponto de pesca (rollLights). */
export const LIGHTS = Object.freeze(['sol', 'golden', 'nublado', 'noite']);
/** Luz de cada ponto quando nada foi sorteado (simulador, testes). */
export const SCENARIO_LIGHT = Object.freeze({ costao: 'golden', praia: 'golden' });
export const DEFAULT_LIGHT = 'golden';

// Aparência de cada luz (barato no celular: só tint multiplicado nas camadas + força dos raios + filtro CSS no card).
//   tint   cor multiplicada na cena (0xffffff = arte original, que já é hora dourada)
//   rays   multiplicador do alpha dos god rays
//   glow   força do brilho das cores glow (efeito no motor)
//   css    filtro do card do ponto de pesca na Caixa
//   weight chance no sorteio
export const LIGHT_LOOK = Object.freeze({
  sol: Object.freeze({ name: 'Sol', icon: '☀️', hint: 'Xaréu e Sororoca ativos', tint: 0xf4fbff, rays: 1.35, glow: 0.25, css: 'saturate(1.15) brightness(1.08)', weight: 0.3 }),
  golden: Object.freeze({ name: 'Hora dourada', icon: '🌅', hint: 'Todas as espécies em atividade', tint: 0xffffff, rays: 1.0, glow: 0.4, css: 'none', weight: 0.3 }),
  nublado: Object.freeze({ name: 'Nublado', icon: '☁️', hint: 'Robalo e Olho-de-boi mais ativos', tint: 0xa7b2ba, rays: 0.3, glow: 0.65, css: 'saturate(.45) brightness(.82)', weight: 0.2 }),
  noite: Object.freeze({ name: 'Noite', icon: '🌙', hint: 'Robalo caça no raso; glow brilha', tint: 0x6478a3, rays: 0, glow: 1.0, css: 'saturate(.6) brightness(.55) hue-rotate(15deg)', weight: 0.2 }), // Pacote 9: clareada (estava escura demais no celular)
});

// Pacote 9: céu (costão) e arte da praia pintados por luz. Só entram aqui os arquivos que já existem em
// assets/cenarios; luz sem arte própria continua só com o tint. Com arte própria o tint vira ajuste fino (skyTint).
// Cada arte: { file, horizon } — horizon = linha do horizonte em fração da altura (o código alinha à cena).
export const SKY_ART = Object.freeze({
  costao: Object.freeze({
    noite: Object.freeze({ file: 'costao-ceu-noite.jpg', horizon: 893 / 1024 }),
    nublado: Object.freeze({ file: 'costao-ceu-nublado.jpg', horizon: 848 / 1024 }),
  }),
  praia: Object.freeze({ // arte inteira da praia, recortada em 16:9 com o horizonte na mesma altura da original
    noite: Object.freeze({ file: 'praia-noite.jpg', horizon: 165 / 576 }),
    nublado: Object.freeze({ file: 'praia-nublado.jpg', horizon: 165 / 576 }),
  }),
});
export const skyArtUrl = (scenario, light) => {
  const a = SKY_ART[scenario]?.[light];
  return a ? `./assets/cenarios/${a.file}` : null;
};
export const skyArtHorizon = (scenario, light) => SKY_ART[scenario]?.[light]?.horizon ?? null;
/** Tint do céu: arte própria da luz recebe só 25% do tint (a cor já vem pintada); sem arte, o tint inteiro. */
export function skyTint(tint, hasArt) {
  if (!hasArt) return tint;
  const mix = (v) => Math.round(v + (255 - v) * 0.75);
  return (mix((tint >> 16) & 255) << 16) | (mix((tint >> 8) & 255) << 8) | mix(tint & 255);
}

/** Meio caminho entre o tint e o branco: a isca fica legível mesmo à noite. */
export const softTint = (c) => (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);

function rollOne(rng) {
  let r = rng() * LIGHTS.reduce((a, l) => a + LIGHT_LOOK[l].weight, 0);
  for (const l of LIGHTS) { r -= LIGHT_LOOK[l].weight; if (r < 0) return l; }
  return DEFAULT_LIGHT;
}

/**
 * Luz/clima de cada ponto de pesca nesta expedição. `need` = { light, scenario } do objetivo:
 * se o objetivo pede uma luz, ela aparece em pelo menos um ponto (no ponto pedido, se houver).
 */
export function rollLights(rng = Math.random, need = {}) {
  const keys = Object.keys(SCENARIO_LIGHT);
  const out = Object.fromEntries(keys.map((k) => [k, rollOne(rng)]));
  if (keys.length > 1 && out[keys[0]] === out[keys[1]] && rng() < 0.75) {
    const others = LIGHTS.filter((l) => l !== out[keys[0]]);
    out[keys[1]] = others[Math.floor(rng() * others.length) % others.length];
  }
  if (need.light && !Object.values(out).includes(need.light)) {
    const k = need.scenario && out[need.scenario] ? need.scenario : keys[Math.floor(rng() * keys.length) % keys.length];
    out[k] = need.light;
  } else if (need.light && need.scenario && out[need.scenario] !== need.light) out[need.scenario] = need.light;
  return out;
}

// Cores por modelo (assets/jigs/<arte>-<n>.png). light: atração da cor em cada luz:
// prata e holográfica precisam de luz; glow ganha no escuro e no nublado; sólidas variam pouco.
const c = (n, name, kind, sol, golden, nublado, noite) => Object.freeze({ n, name, kind, light: Object.freeze({ sol, golden, nublado, noite }) });

const SHORT_COLORS = [
  c(1, 'Zebra glow holográfica', 'glow + reflexo', 1.05, 1.05, 1.05, 1.1),
  c(2, 'Glow sólido', 'glow', 0.85, 0.95, 1.1, 1.2),
  c(3, 'Rosa holográfica', 'reflexo', 1.1, 1.1, 1.0, 0.85),
  c(4, 'Azul zebra glow', 'glow', 0.95, 1.0, 1.1, 1.15),
  c(5, 'Sardinha prata', 'cintila', 1.15, 1.0, 0.95, 0.85),
  c(6, 'Vermelho e dourado', 'sólida', 1.05, 1.1, 1.05, 0.9),
];

const SLOW_COLORS = [ // tabela aprovada pelo Nik em 08/12
  c(1, 'Vermelho e dourado', 'sólida', 1.05, 1.1, 1.05, 0.9),
  c(2, 'Azul sardinha', 'natural', 1.1, 1.0, 1.0, 0.85),
  c(3, 'Holográfica', 'reflexo', 1.15, 1.1, 0.95, 0.8),
  c(4, 'Verde zebra', 'glow', 0.9, 1.0, 1.1, 1.2),
  c(5, 'Azul e rosa', 'sólida', 1.0, 1.05, 1.05, 0.95),
  c(6, 'Prata', 'cintila', 1.15, 1.05, 0.95, 0.85),
];

const BLADE_COLORS = [ // Megabass MAKIPPA 30g (assets/jigs/blade-1..6.png + blade-spin.png)
  c(1, 'Sardinha prata', 'cintila', 1.15, 1.05, 0.95, 0.85),
  c(2, 'Pink Iwashi', 'reflexo', 1.15, 1.1, 0.95, 0.85),
  c(3, 'Rosa fluorescente', 'sólida', 1.05, 1.05, 1.1, 0.9),
  c(4, 'Akakin dourado', 'sólida', 1.1, 1.15, 1.0, 0.85),
  c(5, 'Lilás holográfica', 'reflexo', 1.15, 1.1, 0.95, 0.8),
  c(6, 'Zebra glow', 'glow', 0.9, 1.0, 1.1, 1.2),
];

// Campos de cada modelo:
//   fall      queda: sinkSpeed (px/s), flutterWidth (px), flutterSpeed (rad/s), leaf 0..1, tilt (rad), settle 0..1
//   jerk      puxada: vx, vy (px/s), time (s)
//   retrieve  recolhimento: speed (px/s), wobble (rad, inclinação que ondula), freq (rad/s), sway (px/s, balanço lateral),
//             rise opcional (px de subida por px andado: nado horizontal na camada até o costão)
//   rhythm    barra de ritmo: span (s), steps [[de, até]] (s desde o jerk anterior), label,
//             stopGo opcional: voltar a recolher dentro do verde (após pausa/queda) também conta como acerto
//   cast      alcance do arremesso (px)
//   lure      multiplicador de atração por fase (JERK, FALL, RETRIEVE)
//   species   multiplicador de atração por espécie (1 = neutro)
//   roll      Pacote 9: quanto a folha gira de lado (só visual: a isca afina e brilha), na queda e no recolhimento
//   colors    cores (só muda visual e atração por luz)
//   bars      Caixa: [velocidade de queda, alcance, vibração] 0..1
export const MODELS = Object.freeze({
  short: {
    id: 'short', name: 'Short Jig', grams: 30, art: 'jig', colors: SHORT_COLORS,
    note: 'compacto, afunda rápido, dardo seco no jerk',
    fall: { sinkSpeed: 100, flutterWidth: 12, flutterSpeed: 3.0, leaf: 0.12, tilt: 0.3, settle: 0.6 },
    jerk: { vx: -230, vy: -150, time: 0.5 },
    retrieve: { speed: 220, wobble: 0.12, freq: 22, sway: 0 },
    roll: { fall: 0.12, retrieve: 0.08 },
    rhythm: { span: 2.6, steps: [[0.5, 0.9], [0.5, 0.9], [1.6, 2.2]], label: '2 jerks + queda' },
    cast: [1400, 1680],
    lure: { JERK: 1.15, FALL: 0.85, RETRIEVE: 1.1 },
    species: { xareu: 1.25, robalo_flecha: 0.95, sororoca: 1.9, olho_de_boi: 0.55 }, // Pacote 10: sororoca 1.5→1.9, olho_de_boi 0.7→0.55
    bars: [0.85, 0.95, 0.4],
  },
  slow: {
    id: 'slow', name: 'Slow Jig', grams: 30, art: 'isca2', colors: SLOW_COLORS,
    note: 'queda planando de lado (hira-hira), letal na descida; ondula até no recolhimento',
    fall: { sinkSpeed: 45, flutterWidth: 52, flutterSpeed: 2.6, leaf: 0.55, tilt: 1.0, settle: 0.2 },
    jerk: { vx: -150, vy: -85, time: 0.45 },
    retrieve: { speed: 165, wobble: 0.6, freq: 7, sway: 55 },
    roll: { fall: 0.7, retrieve: 0.6 },
    rhythm: { span: 3.4, steps: [[1.8, 2.8]], label: 'lift curto + queda longa' },
    cast: [1340, 1600],
    lure: { JERK: 0.85, FALL: 1.25, RETRIEVE: 1.0 },
    species: { xareu: 0.75, robalo_flecha: 1.2, sororoca: 0.95, olho_de_boi: 1.25 }, // Pacote 10: sororoca 0.65→0.95, olho_de_boi 1.6→1.25
    bars: [0.35, 0.85, 0.9],
  },
  blade: {
    id: 'blade', name: 'Blade Jig', grams: 30, art: 'blade', colors: BLADE_COLORS,
    note: 'nada reto sem rolar; a lâmina traseira gira e pisca. Recolhe na camada e segura a profundidade no stop-and-go (Makippa)',
    fall: { sinkSpeed: 78, flutterWidth: 16, flutterSpeed: 3.4, leaf: 0.18, tilt: 0.35, settle: 0.5 },
    jerk: { vx: -195, vy: -110, time: 0.45 },
    retrieve: { speed: 190, wobble: 0.04, freq: 14, sway: 0, rise: 0.12 }, // corpo estável; sobe ~23 px/s nadando
    roll: { fall: 0.1, retrieve: 0 }, // non-rolling: quem vibra é a lâmina
    rhythm: { span: 2.8, steps: [[0.9, 1.5], [1.0, 1.7]], label: 'recolhe + pausa curta', stopGo: true },
    cast: [1380, 1660],
    lure: { JERK: 0.9, FALL: 1.05, RETRIEVE: 1.45 },
    species: { xareu: 1.2, robalo_flecha: 1.15, sororoca: 1.35, olho_de_boi: 0.8 },
    bars: [0.65, 0.9, 0.85],
  },
});

export const DEFAULT_MODEL = 'short';

/** Todas as iscas (modelo × cor). id = nome do PNG em assets/jigs/. */
export const LURES = Object.freeze(Object.values(MODELS).flatMap((m) => m.colors.map((c) => Object.freeze({
  id: `${m.art}-${c.n}`, model: m.id, color: c.name, light: c.light, name: m.name, grams: m.grams, note: m.note, bars: m.bars,
}))));

const BY_ID = Object.fromEntries(LURES.map((l) => [l.id, l]));
const LURES_KIND = Object.fromEntries(Object.values(MODELS).flatMap((m) => m.colors.map((c) => [`${m.art}-${c.n}`, c.kind])));

/** Aceita id de modelo ('slow') ou de isca ('isca2-3'); desconhecido → modelo padrão. */
export function modelOf(id) {
  if (MODELS[id]) return MODELS[id];
  return MODELS[BY_ID[id]?.model] || MODELS[DEFAULT_MODEL];
}

export const lureById = (id) => BY_ID[id];

/** Caixa inicial: 3 cores de cada modelo (cada isca perdida sai da caixa). */
export const BOX_LURES = Object.freeze(['jig-1', 'jig-5', 'jig-6', 'isca2-1', 'isca2-3', 'isca2-4'].map(lureById));

/** Multiplicador de atração da cor da isca na luz dada (id de modelo puro ou desconhecido → 1). */
export function colorAppeal(id, light = DEFAULT_LIGHT) {
  const l = BY_ID[id];
  if (!l) return 1;
  return l.light[light] ?? 1;
}

// Glow como efeito no motor (Pacote 8, sem arte nova): halo suave em volta das cores com tinta glow.
// Mais forte à noite/nublado (LIGHT_LOOK.glow) e no fundo (a água filtra a luz de cima).
const GLOW_GREEN = 0xc4ffb0;
const GLOW_BLUE = 0x9fdcff;

/** Cor do halo da isca, ou null se a cor não tem glow. */
export function glowColor(id) {
  const l = BY_ID[id];
  if (!l || !LURES_KIND[id].includes('glow')) return null;
  return /azul/i.test(l.color) ? GLOW_BLUE : GLOW_GREEN;
}

/** Força do halo 0..1: luz × profundidade (depth 0 = superfície, 1 = fundo). 0 se a cor não tem glow. */
export function glowStrength(id, light = DEFAULT_LIGHT, depth = 0) {
  if (!glowColor(id)) return 0;
  const d = Math.max(0, Math.min(1, depth));
  return Math.min(1, (LIGHT_LOOK[light]?.glow ?? LIGHT_LOOK[DEFAULT_LIGHT].glow) * (0.5 + 0.5 * d));
}
