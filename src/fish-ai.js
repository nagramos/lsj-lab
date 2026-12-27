// LSJ Lab — IA e física dos peixes (ES Module; só depende de fish-turn.js, que é lógica pura).
// Coordenadas de tela (PixiJS): x para a direita, y para BAIXO. dt em SEGUNDOS.
// waterBounds = { left, right, top /* superfície */, bottom /* fundo */ }

import { turnRate, turnX, yawAt } from './fish-turn.js';

export const FishState = Object.freeze({
  PATROL: 'PATROL', INVESTIGATE: 'INVESTIGATE', STRIKE: 'STRIKE',
  HOOKED: 'HOOKED', FLEE: 'FLEE', CAUGHT: 'CAUGHT',
  SCHOOL: 'SCHOOL', // apenas sardinha
});

// zone/home: profundidade normalizada (0 = superfície, 1 = fundo).
// Cada predador vive em uma faixa própria da coluna d'água (superfície: sororoca;
// meia-água: xaréu; fundo médio: robalo; fundo: olho-de-boi), com pouca sobreposição.
// Distâncias e velocidades valem para uma lâmina d'água de 500 px (escala automática).
// Tela poluída: todos os peixes são reduzidos por este fator (e o jig/briga acompanham o corpo).
export const SIZE_K = 0.85;
const L = (base, adj = 1) => Math.round(base * adj * SIZE_K);

export const SPECIES = Object.freeze({
  xareu: {
    len: L(180, 0.88), spread: [0.66, 1.12], scale: 1.0, kg: [2, 8], speed: 90, strikeSpeed: 320, sense: 318,
    zone: [0.15, 0.7], home: [0.3, 0.55], triggers: { JERK: 1.0, FALL: 0.45, RETRIEVE: 0.6 },
    window: 1.5, weight: 1.0, fight: 14, runSpeed: 190, run: [2.2, 3.6], rest: [0.7, 1.4],
    shake: 0.2, jump: 0,
  },
  robalo_flecha: {
    len: L(135), spread: [0.8, 1.2], scale: 0.95, kg: [1.5, 7], speed: 50, strikeSpeed: 300, sense: 288,
    zone: [0.4, 0.92], home: [0.5, 0.8], triggers: { FALL: 1.0, JERK: 0.75, RETRIEVE: 0.45 },
    window: 1.6, weight: 0.85, fight: 11, runSpeed: 150, run: [0.9, 1.6], rest: [1.0, 2.0],
    shake: 0.55, jump: 0.55,
  },
  sororoca: {
    len: L(140, 1.1), spread: [0.8, 1.2], scale: 0.8, kg: [0.8, 4], speed: 125, strikeSpeed: 380, sense: 290,
    zone: [0, 0.6], home: [0.1, 0.38], triggers: { JERK: 1.0, RETRIEVE: 0.85, FALL: 0.15 },
    window: 1.45, weight: 0.7, fight: 8, runSpeed: 230, run: [0.7, 1.4], rest: [0.5, 1.1],
    shake: 0.35, jump: 0,
    // dentes afiados: parte das sororocas corta a linha (imprevisível); o líder reforçado reduz a chance
    toothy: { chance: 0.35, leaderChance: 0.1 },
    wary: 0.25, // janela mais curta da fauna: erra mais sem "aprender"; quase não fica arisca
  },
  olho_de_boi: {
    len: L(215), spread: [0.8, 1.2], scale: 1.35, kg: [6, 25], speed: 55, strikeSpeed: 240, sense: 324,
    zone: [0.6, 1], home: [0.8, 0.95], triggers: { FALL: 0.81, JERK: 0.95 },
    window: 1.65, weight: 1.15, fight: 20, runSpeed: 95, run: [2.5, 4.0], rest: [0.5, 1.0],
    shake: 0.1, jump: 0,
  },
  sardinha: { len: L(55), scale: 0.35, speed: 60, fleeSpeed: 190 },
});

// Diferenciação comportamental por clima/luz (sol, golden, nublado, noite):
//   activity   multiplicador de atração/interesse
//   depthShift deslocamento na coluna d'água (- = mais raso, + = mais fundo)
//   window     multiplicador da janela de fisgada
export const SPECIES_WEATHER = Object.freeze({
  xareu: Object.freeze({
    sol: Object.freeze({ activity: 1.25, depthShift: 0.06, window: 1.05 }),
    golden: Object.freeze({ activity: 1.0, depthShift: 0.0, window: 1.0 }),
    nublado: Object.freeze({ activity: 0.85, depthShift: 0.0, window: 0.95 }),
    noite: Object.freeze({ activity: 0.6, depthShift: 0.1, window: 0.85 }),
  }),
  robalo_flecha: Object.freeze({
    sol: Object.freeze({ activity: 0.65, depthShift: 0.12, window: 0.9 }),
    golden: Object.freeze({ activity: 1.0, depthShift: 0.0, window: 1.0 }),
    nublado: Object.freeze({ activity: 1.25, depthShift: -0.08, window: 1.1 }),
    noite: Object.freeze({ activity: 1.35, depthShift: -0.12, window: 1.15 }),
  }),
  sororoca: Object.freeze({
    sol: Object.freeze({ activity: 1.3, depthShift: -0.05, window: 1.05 }),
    golden: Object.freeze({ activity: 1.0, depthShift: 0.0, window: 1.0 }),
    nublado: Object.freeze({ activity: 0.85, depthShift: 0.06, window: 0.95 }),
    noite: Object.freeze({ activity: 0.55, depthShift: 0.12, window: 0.85 }),
  }),
  olho_de_boi: Object.freeze({
    sol: Object.freeze({ activity: 0.85, depthShift: 0.05, window: 0.95 }),
    golden: Object.freeze({ activity: 1.0, depthShift: 0.0, window: 1.0 }),
    nublado: Object.freeze({ activity: 1.25, depthShift: -0.08, window: 1.05 }),
    noite: Object.freeze({ activity: 1.1, depthShift: -0.1, window: 1.0 }),
  }),
});

const NEUTRAL_WEATHER = Object.freeze({ activity: 1, depthShift: 0, window: 1 });
export function weatherMod(species, light = 'golden') {
  return SPECIES_WEATHER[species]?.[light] || NEUTRAL_WEATHER;
}

// Onde o anzol prende (fração do comprimento do corpo; x>0 = rumo à boca, y>0 = barriga/lado).
export const HOOK_TYPES = Object.freeze({
  mouth: { chance: 0.7, x: 0.47, y: 0.03 },
  corner: { chance: 0.2, x: 0.4, y: 0.07 },
  foul: { chance: 0.1, x: 0.15, y: 0.14, slackGrace: 1.0, spit: [3, 7] }, // lateral/barbatana: solta fácil
});

export function rollHookType(r) {
  if (r < HOOK_TYPES.mouth.chance) return 'mouth';
  return r < HOOK_TYPES.mouth.chance + HOOK_TYPES.corner.chance ? 'corner' : 'foul';
}

/** Ponto do corpo (no mundo) em que o anzol prende, seguindo posição, giro e espelhamento do peixe. */
export function bodyPoint(f, type = 'mouth') {
  const s = SPECIES[f.species];
  const k = f.scale && s?.scale ? f.scale / s.scale : 1;
  const L = (s?.len || 0) * k;
  const h = HOOK_TYPES[type] || HOOK_TYPES.mouth;
  const lx = turnX(facing(f), h.x) * L; // na virada, a boca acompanha a cabeça desenhada
  const ly = h.y * L;
  const c = Math.cos(f.angle || 0);
  const sn = Math.sin(f.angle || 0);
  return { x: f.x + lx * c - ly * sn, y: f.y + lx * sn + ly * c };
}

// Tremor do peixe inteiro na sacudida; o movimento grande é a dobra do corpo (MODES.shake em fish-anim.js).
export const SHAKE_ROLL = Object.freeze({ rate: 38, angle: 0.08 });

/** Lado para onde o peixe olha, suave na virada (-1 esquerda … +1 direita); sem `face`, segue o flipX. */
export function facing(f) {
  return f.face ?? (f.flipX ? -1 : 1);
}

/**
 * Movimento na briga. O peixe nada em curva (ver SWIM) para onde o estilo da espécie manda, e a linha o arrasta
 * por cima disso; quando é recolhido sem estar correndo, vira a cabeça para a linha e balança o corpo.
 */
export const FIGHT_MOVE = Object.freeze({
  accel: 2.6,       // 1/s: quão rápido a velocidade alcança a desejada
  heavyAccel: 0.45, // o peixe mais pesado da espécie acelera 45% mais devagar
  heavySpeed: 0.2,  // e corre 20% mais devagar
  weaveHz: 0.45,    // zigue-zague lento por cima da corrida
  maxPitch: 1.1,    // rad: na briga o peixe pode mergulhar mais em pé que na patrulha
  level: 90,        // px (lâmina de 500): perto do fundo e da superfície, a corrida fica na horizontal
  line: 4,          // 1/s: quão rápido o arrasto da linha aparece
  lead: 0.25,       // s de recolhimento até o peixe virar a cabeça para a linha
  sideHold: 90,     // px: o pesqueiro precisa ficar para trás por mais que isto para o lado da corrida mudar
  dragSway: 0.5,    // balanço do corpo quando é arrastado
});

/**
 * Jeito de brigar de cada espécie.
 *   dir     rumo da corrida (x = para longe do pesqueiro, y > 0 = fundo)
 *   speed   fração da runSpeed da espécie | accel: arranque (vezes FIGHT_MOVE.accel)
 *   turn    chance de correr para o outro lado ao começar uma corrida | weave: zigue-zague (fração da velocidade)
 *   first   rumo da primeira corrida, logo depois da fisgada
 *   cut     mudança brusca de rumo no meio da corrida: intervalo (s) e chance de inverter o lado
 *   pump    bombadas: a força da corrida vai e volta (fração, Hz)
 */
export const FIGHT_STYLE = Object.freeze({
  // corridas longas de lado, firmes
  xareu: Object.freeze({ dir: { x: 1, y: 0.05 }, speed: 0.75, accel: 1, turn: 0.4, weave: 0.25, pitchRate: 1.6 }),
  // arranca para a estrutura, depois salta e sacode
  robalo_flecha: Object.freeze({ dir: { x: 0.8, y: 0.35 }, first: { x: 0.35, y: 1 }, speed: 1, accel: 1.5, turn: 0.35, weave: 0.5, pitchRate: 2.4 }),
  // muito rápida, corta de um lado para o outro
  sororoca: Object.freeze({ dir: { x: 1, y: 0.1 }, speed: 1.3, accel: 2.4, turn: 0.4, weave: 0.2, pitchRate: 3, cut: { every: [0.45, 0.9], flip: 0.4 } }),
  // força bruta para o fundo, em bombadas
  olho_de_boi: Object.freeze({ dir: { x: 0.35, y: 1 }, speed: 1.5, accel: 0.8, turn: 0.15, weave: 0.1, pitchRate: 1.4, pump: { amp: 0.45, hz: 0.9 } }),
});

const PREDATORS = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];

const ATTACK = {
  pause: [3, 4],    // s de pausa global depois que um ataque termina (erro, escape, captura)
  nearRadius: 300,  // raio (px de uma lâmina de 500) que conta como "perto do jig"
  nearMax: 1,       // predadores ativos perto do jig além do que já está lá
};

// Patrulha orgânica: o peixe serpenteia em torno da rota, varia a velocidade e às vezes plana quase parado.
export const PATROL = Object.freeze({
  wanderRate: [0.5, 1.1], // rad/s da oscilação lateral (cada peixe sorteia o seu)
  wanderAmp: 70,          // desvio lateral máximo (px de uma lâmina de 500)
  pace: [0.9, 1.2],       // fator de velocidade ao longo do nado
  paceRate: 0.5,          // rad/s da variação de velocidade
  glide: [0.6, 1.5],      // duração da planagem
  glideSpeed: 0.2,        // fração da velocidade durante a planagem
});

/**
 * Jeito de nadar de cada espécie na patrulha.
 *   range      distância da próxima rota (px de uma lâmina de 500); Infinity = qualquer ponto da água
 *   glideEvery s em média entre planagens; arriveGlide = chance de planar ao chegar
 *   rest       parada no posto ao chegar: chance e duração (s); fica quase imóvel, só mantendo a posição
 *   dash       disparada: s em média entre elas, duração e velocidade (vezes a normal); depois plana
 *   mates      chance de seguir a rota de um companheiro da mesma espécie
 *   rise       chance de subir da faixa da espécie, e até onde (profundidade normalizada)
 *   wander     quanto serpenteia (1 = PATROL.wanderAmp)
 *   notice     prontidão para ir atrás da isca (1 = neutro): acerta o equilíbrio sem mexer no jeito de nadar
 */
export const STYLE = Object.freeze({
  // cruza a água em grupo, ritmo firme, quase nunca para
  xareu: Object.freeze({ range: Infinity, glideEvery: 16, arriveGlide: 0.1, mates: 0.7, wander: 0.8, notice: 1.2 }),
  // emboscada: tem um posto, fica parado nele e só troca para outro ali perto
  robalo_flecha: Object.freeze({ range: 260, glideEvery: 9, arriveGlide: 0.2, rest: { chance: 0.8, time: [2.5, 6] }, wander: 0.5, notice: 1.15 }),
  // nervosa: disparadas curtas seguidas de planagem
  sororoca: Object.freeze({ range: Infinity, glideEvery: 9, arriveGlide: 0.3, dash: { every: 4, time: [0.5, 0.9], speed: 2.3 }, wander: 1.2, notice: 0.6 }),
  // pesado e lento no fundo; de vez em quando sobe para olhar e volta
  olho_de_boi: Object.freeze({ range: 700, glideEvery: 10, arriveGlide: 0.4, rise: { chance: 0.25, depth: [0.5, 0.7] }, wander: 1, notice: 0.63 }),
});
const REST_SPEED = 0.06; // fração da velocidade enquanto o peixe segura o posto

// Nado em curva: o peixe só anda para onde a cabeça aponta. Para mudar de lado ele vira em profundidade
// (fish-turn.js) sem parar de nadar, e o rumo para cima ou para baixo muda aos poucos.
export const SWIM = Object.freeze({
  maxPitch: 0.95,   // rad: inclinação máxima do rumo
  pitchGain: 3,     // 1/s: quão rápido o rumo busca o alvo
  pitchRate: 1.6,   // rad/s: limite da mudança de rumo (dá o raio da curva)
  flipAt: 0.35,     // só vira para o outro lado se o alvo estiver atrás por mais que isto (em comprimentos)
  tilt: 0.32,       // a virada em profundidade desenha um arco na tela: de frente desce, de costas sobe
  turnSpeed: 0.85,  // fração da velocidade no meio da virada
  follow: 6,        // 1/s: transição suave ao entrar no nado vindo de outro comportamento
  lookahead: 260,   // px (lâmina de 500): distância da mira na patrulha; menor = curvas mais abertas
  hover: [0.7, 1.2], // investigação: paira perto da isca abaixo do 1º valor e volta a nadar acima do 2º (comprimentos)
  strikeFlip: 0.6,  // no bote, só troca de lado se a isca passar para trás do corpo por mais que isto
});

// Fuga: arranque rápido que desacelera de forma exponencial e faz um arco, mergulhando para o fundo/sombra.
export const FLEE = Object.freeze({
  duration: 2.5,         // s até voltar à patrulha
  tau: 0.9,              // s da desaceleração exponencial
  floor: 0.25,           // fração mínima da velocidade de arranque
  angle: [0.25, 1.05],   // rad abaixo da horizontal: começa quase reto e mergulha (arco)
  turn: 1.2,             // s para completar o arco
  dive: [0.2, 0.4],      // quanto mais fundo (profundidade normalizada) é o refúgio
  refuge: [0.55, 0.95],  // limites da profundidade do refúgio
  room: 200,             // px (lâmina de 500): menos que isso até a borda, foge para o outro lado
});

/**
 * Como cada espécie chega no jig. dx/dy = ponto de espera em relação ao jig, em múltiplos do recuo (gap);
 * dy > 0 é ABAIXO do jig. `hesitate` = pausa (s) antes do bote, `ramp` = s para chegar à velocidade do bote.
 * `creep` = fração da velocidade ao encostar no ponto de espera (1 = não freia); `weave` = ziguezague na chegada
 * (fração da distância); `circle` = passa para o outro lado da isca uma vez antes de se decidir.
 *  - robalo-flecha: arma por baixo, em diagonal, freando até quase parar, hesita e explode.
 *  - olho-de-boi: sobe do fundo quase na vertical, atrás da isca.
 *  - xaréu: persegue de lado e rodeia a isca.
 *  - sororoca: chega cortando em ziguezague, muito rápida, quase sem hesitar.
 */
export const APPROACH = Object.freeze({
  robalo_flecha: { speed: 1.5, dx: 0.7, dy: 0.9, hesitate: [0.35, 0.65], ramp: 0.12, creep: 0.35, weave: 0 },
  olho_de_boi: { speed: 1.4, dx: 0.35, dy: 1, hesitate: [0.2, 0.45], ramp: 0.25, creep: 1, weave: 0 },
  xareu: { speed: 1.4, dx: 1, dy: 0, hesitate: [0.08, 0.2], ramp: 0.12, creep: 1, weave: 0, circle: 0.6 },
  sororoca: { speed: 1.7, dx: 1, dy: 0, hesitate: [0.04, 0.12], ramp: 0.08, creep: 1, weave: 0.35 },
});

const FIGHT = {
  startTension: 0.4,
  breakGrace: 0.65, // s com tensão em 1.0 até romper (tempo de reação humana para soltar/ceder)
  slackGrace: 2.0,  // s com tensão em 0 até soltar o anzol
  reelSpeed: 120,
  captureRadius: 120, // peixes maiores: o corpo não atravessa o pesqueiro
};

/**
 * Assentamento logo após a fisgada: nos primeiros `time` s a subida da tensão começa em `riseK`
 * e cresce linear até 1 (o jogador ainda está tirando o dedo do botão de fisgar), e não há headshake.
 * A corrida inicial continua (o peixe sai puxando); só a tensão sobe mais devagar.
 */
export const HOOK_SETTLE = Object.freeze({ time: 1.2, riseK: 0.4 });

/**
 * Janela de fisgada jogável no celular: base por espécie × modificadores (paciência, desconfiança,
 * clima, líder) comprimidos por `modExp` (0.5 = desvio pela metade, em escala geométrica) e presos em [min, max].
 */
export const STRIKE_WINDOW = Object.freeze({ min: 1.1, max: 1.8, modExp: 0.5 });

// Custo do líder reforçado: peixe desconfia e a janela de mordida encurta (provisório).
export const LEADER_WINDOW_FACTOR = 0.85;

/**
 * Perto da superfície o corpo não pode ficar "em pé" para fora da água: o ângulo máximo
 * cresce com a profundidade (meio comprimento do corpo * sen(ângulo) cabe abaixo da linha d'água).
 */
export function keepInWater(f, top, lenPx) {
  const half = Math.max(1, lenPx / 2);
  const maxSin = Math.max(0, Math.min(1, (f.y - top - 4) / half));
  const lim = Math.asin(maxSin);
  f.angle = Math.max(-lim, Math.min(lim, f.angle));
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Personalidade de cada predador (sorteada no nascimento; média ≈ 1 para não mexer no equilíbrio):
 * speedFactor = velocidade de nado, boldness = quanto a isca o atrai, patience = quanto segue a isca
 * antes de desistir (só alonga; encurtar fazia a sororoca desistir cedo demais) e a duração da mordida.
 */
export const TRAITS = Object.freeze({
  speedFactor: [0.85, 1.15],
  boldness: [0.7, 1.3],
  patience: [0.8, 1.2],
});
const trait = (f, k) => f[k] ?? 1;

/**
 * Desconfiança (wariness): sobe quando o peixe erra o bote ou escapa da briga e decai devagar.
 * Reduz a atração (até -cap) e encurta a mordida (metade do valor), só daquele indivíduo.
 */
// A6: cardume (coesão/alinhamento por cardume) e rasante de predador que dispersa as sardinhas.
// Custo: vizinhança só dentro do próprio cardume (~7 sardinhas), O(n²) pequeno por frame.
export const SCHOOLING = Object.freeze({
  slot: 0.35,       // puxão suave para o grupo (menos rígido, mais fluido)
  cohesion: 1.15,   // rumo ao centro real do grupo
  align: 1.25,      // copia a velocidade média do grupo
  sepR: 16,         // distância mínima entre sardinhas (px de lâmina 500)
  sep: 2.3,         // força da separação
  maxSpeed: 1.9,    // teto em múltiplos de sardinha.speed quando em cardume
  cruiseSpeed: 46,  // velocidade de cruzeiro do cardume na faixa
  scatterTime: 2.2, // s de dispersão depois de um rasante
  scatterBoost: 1.25,
});
export const RAID = Object.freeze({
  range: 340,        // px: o predador dá rasante em cardume a esta distância
  every: 22,         // s: intervalo médio entre rasantes de um predador perto de cardume
  time: [0.9, 1.35], // s de duração do rasante
  cooldown: [11, 20],
  speed: 0.68,       // fração de strikeSpeed
  through: 120,      // px: passa do centro do cardume e segue
  threatR: 175,      // raio de pânico das sardinhas diante do rasante
});

export const WARINESS = Object.freeze({ cap: 0.35, onMiss: 0.12, onEscape: 0.15, decayPerSec: 0.01, windowCut: 0.5 });

export class FishManager {
  /**
   * @param {object} options
   * @param {{x:number,y:number}} options.rodTip  ROD_TIP do jogo (lido por referência)
   * @param {(e:object)=>void} [options.onEvent]
   * @param {object} [options.counts]  quantidade por espécie
   * @param {()=>number} [options.rng]
   */
  constructor({ rodTip, onEvent = null, counts = {}, rng = Math.random } = {}) {
    if (!rodTip) throw new Error('FishManager: informe rodTip = { x, y }');
    this.rodTip = rodTip;
    this.onEvent = onEvent;
    this.rng = rng;
    this.leader = false; // líder reforçado: reduz a chance de corte das espécies `toothy`
    this.counts = { xareu: 3, robalo_flecha: 3, sororoca: 3, olho_de_boi: 2, sardinha: 21, ...counts };
    this.reset();
  }

  reset() {
    this.fish = [];
    this.sardines = [];
    this.school = null;  // primeiro cardume (marca que o mundo já foi criado)
    this.schools = [];   // cardumes em faixas de profundidade diferentes
    this.hooked = null;
    this.reeling = false;
    this.giving = false;
    this.respawns = [];
    this.events = [];
    this.bounds = null;
    this.u = 1;
    this.time = 0;
    this.nextId = 1;
    this.attackPause = 0; // pausa global: nenhum predador começa a investigar enquanto > 0
    this.light = 'golden';
  }

  /** true enquanto o jogador segura o toque/espaço durante a briga. */
  setReeling(held) {
    this.reeling = Boolean(held);
  }

  /** true enquanto o jogador segura "Ceder": a linha folga, a tensão cai. */
  setGiving(held) {
    this.giving = Boolean(held);
  }

  /** Bombeada (3ª ação na briga): puxa o peixe quando não está saltando/correndo forte. */
  pump() {
    const f = this.hooked;
    if (!f) return { ok: false };
    const surging = f.jump !== null || (f.running && f.stamina > 0.35);
    if (surging) {
      f.tension = clamp(f.tension + 0.22, 0, 1);
      return { ok: false, reason: 'surge' };
    }
    const dx = this.rodTip.x - f.x;
    const dy = this.rodTip.y - f.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = Math.min(dist * 0.35, 42 * this.u);
    f.x += (dx / dist) * step;
    f.y += (dy / dist) * step;
    f.stamina = Math.max(0, f.stamina - 0.1);
    f.tension = clamp(f.tension + 0.09, 0, 0.95);
    return { ok: true };
  }

  /** true durante a janela em que o peixe está mordendo (toque = fisgar). */
  get strikeActive() {
    return !this.hooked && this.fish.some((p) => p.state === FishState.STRIKE);
  }

  /** Toque/clique na janela de fisgada. Retorna true se fisgou. */
  onHookAction() {
    if (this.hooked) return false;
    const f = this.fish.find((p) => p.state === FishState.STRIKE);
    if (!f) return false;
    this._hook(f);
    return true;
  }

  /** Dados para o HUD e para mover o jig junto do peixe. null fora da briga. */
  getFightInfo() {
    const f = this.hooked;
    if (!f) return null;
    const hp = bodyPoint(f, f.hookType || 'mouth');
    return {
      id: f.id, species: f.species, weightKg: f.weightKg, x: f.x, y: f.y,
      hookX: hp.x, hookY: hp.y, hookType: f.hookType || 'mouth',
      vx: f.vx, vy: f.vy, state: 'FIGHT',
      tension: f.tension, stamina: f.stamina, distance: this._distanceToRod(f),
      running: f.running, jumping: f.jump !== null, headshake: f.shakeTime > 0,
    };
  }

  /** Avança a simulação e retorna os eventos ocorridos desde o último update. */
  update(dt, jig, waterBounds) {
    dt = clamp(dt || 0, 0, 0.05);
    this.bounds = waterBounds;
    this.u = (waterBounds.bottom - waterBounds.top) / 500;
    if (jig?.light) this.light = jig.light;
    this.time += dt;
    this.dtLast = dt;
    this.attackPause = Math.max(0, this.attackPause - dt);
    if (!this.school) this._spawnAll();

    for (const f of this.fish) {
      f.cooldown = Math.max(0, f.cooldown - dt);
      if (f.wariness > 0) f.wariness = Math.max(0, f.wariness - WARINESS.decayPerSec * dt);
      f.stateTime += dt;
      switch (f.state) {
        case FishState.PATROL: this._patrol(f, dt, jig); break;
        case FishState.INVESTIGATE: this._investigate(f, dt, jig); break;
        case FishState.STRIKE: this._strike(f, dt, jig); break;
        case FishState.HOOKED: this._fight(f, dt); break;
        case FishState.FLEE: this._flee(f, dt); break;
        default: break; // CAUGHT fica parado até ser removido
      }
    }

    this._updateSardines(dt, jig);
    this._updateRespawns(dt);
    for (const f of [...this.fish, ...this.sardines]) {
      if (f.state === FishState.HOOKED || f.jump) continue;
      const sp = SPECIES[f.species];
      keepInWater(f, this.bounds.top, sp.len * (f.scale / sp.scale));
    }

    const out = this.events;
    this.events = [];
    return out;
  }

  getRenderables() {
    return [...this.sardines, ...this.fish].map((f) => {
      const shake = f.shakeTime > 0 ? Math.sin(this.time * SHAKE_ROLL.rate) * SHAKE_ROLL.angle : 0;
      return {
        id: f.id, species: f.species, x: f.x, y: f.y,
        angle: f.angle + shake, state: f.state, scale: f.scale, flipX: f.flipX, face: facing(f),
        hooked: f.state === FishState.HOOKED, running: f.state === FishState.HOOKED && !!f.running, jumping: !!f.jump, shaking: f.shakeTime > 0,
        stamina: f.stamina, turnBack: !!f.turnBack, speed: Math.hypot(f.vx || 0, f.vy || 0), vy: f.vy || 0, raiding: !!f.raid, dashing: f.dashT > 0,
      };
    });
  }

  // ---------- criação ----------

  _rand(a, b) {
    return a + (b - a) * this.rng();
  }

  _depthY(d) {
    return lerp(this.bounds.top, this.bounds.bottom, d);
  }

  _depthOf(y) {
    return (y - this.bounds.top) / (this.bounds.bottom - this.bounds.top);
  }

  _spawnAll() {
    const b = this.bounds;
    for (const species of PREDATORS) {
      for (let i = 0; i < this.counts[species]; i++) this.fish.push(this._createPredator(species));
    }
    // 3 cardumes pequenos, cada um em sua faixa de profundidade e em terços diferentes
    // da largura, para a água não ficar vazia nem poluída por um bolo de sardinhas.
    const bands = [[0.07, 0.22], [0.3, 0.48], [0.56, 0.74]];
    const third = (b.right - b.left) / 3;
    const order = [0, 1, 2].sort(() => this.rng() - 0.5);
    this.schools = bands.map((band, i) => ({
      band,
      x: b.left + third * (order[i] + this._rand(0.2, 0.8)),
      y: this._depthY(this._rand(...band)),
      tx: 0, ty: 0, timer: 0, scatter: 0, cx: 0, cy: 0, members: [], span: [b.left + third * order[i], b.left + third * (order[i] + 1)],
    }));
    this.school = this.schools[0];
    const per = Math.ceil(this.counts.sardinha / this.schools.length);
    for (let n = 0; n < this.counts.sardinha; n++) {
      const c = this.schools[Math.floor(n / per)] || this.schools[this.schools.length - 1];
      this.sardines.push({
        id: this.nextId++, species: 'sardinha', state: FishState.SCHOOL, school: c,
        x: c.x + this._rand(-50, 50) * this.u,
        y: c.y + this._rand(-30, 30) * this.u,
        vx: 0, vy: 0, angle: 0, flipX: false, shakeTime: 0,
        scale: SPECIES.sardinha.scale * this._rand(0.85, 1.15),
        ox: this._rand(-70, 70), oy: this._rand(-22, 22),
      });
      c.members.push(this.sardines[this.sardines.length - 1]);
    }
    for (const c of this.schools) { c.cx = c.x; c.cy = c.y; }
  }

  _createPredator(species) {
    const s = SPECIES[species];
    const b = this.bounds;
    const size = Math.pow(this.rng(), 1.6);
    const f = {
      id: this.nextId++, species, state: FishState.PATROL, stateTime: 0,
      x: this._rand(b.left, b.right), y: this._depthY(this._rand(...s.home)),
      vx: 0, vy: 0, angle: 0, flipX: false,
      scale: s.scale * lerp(...s.spread, size), weightKg: +lerp(s.kg[0], s.kg[1], size).toFixed(1),
      tx: 0, ty: 0, cooldown: this._rand(0, 2), interest: 0,
      tension: 0, stamina: 1, highTime: 0, slackTime: 0,
      running: false, runTimer: 0, runSide: 1, shakeTime: 0, jump: null,
      wariness: 0,
      wPhase: this._rand(0, Math.PI * 2), wRate: this._rand(...PATROL.wanderRate),
      pPhase: this._rand(0, Math.PI * 2), glideT: 0,
      speedFactor: this._rand(...TRAITS.speedFactor),
      boldness: this._rand(...TRAITS.boldness),
      patience: this._rand(...TRAITS.patience),
    };
    this._newPatrolTarget(f);
    return f;
  }

  _updateRespawns(dt) {
    for (const r of this.respawns) r.t -= dt;
    for (const r of this.respawns.filter((e) => e.t <= 0)) {
      this.fish = this.fish.filter((f) => f.id !== r.id);
      const f = this._createPredator(r.species);
      f.x = this.rng() < 0.5 ? this.bounds.left : this.bounds.right;
      f.cooldown = 4;
      this.fish.push(f);
    }
    this.respawns = this.respawns.filter((e) => e.t > 0);
  }

  // ---------- utilidades ----------

  _emit(type, f, extra = {}) {
    const e = { type, id: f.id, species: f.species, x: f.x, y: f.y, ...extra };
    this.events.push(e);
    if (this.onEvent) this.onEvent(e);
  }

  _setState(f, state) {
    f.raid = null;
    f.state = state;
    f.stateTime = 0;
    f.hesitateT = null;
    f.investigateSide = null;
    f.spd = null; // o nado em curva recomeça da velocidade atual
    f.hover = false;
    f.circled = false;
    f.restT = 0;
    f.dashT = 0;
  }

  /** Ponto na superfície abaixo da ponta da vara (onde o peixe é embarcado). */
  _landingPoint() {
    return { x: clamp(this.rodTip.x, this.bounds.left, this.bounds.right), y: this.bounds.top };
  }

  _distanceToRod(f) {
    const p = this._landingPoint();
    return Math.hypot(f.x - p.x, f.y - p.y);
  }

  _steer(f, tx, ty, speed, dt, agility = 3) {
    const dx = tx - f.x;
    const dy = ty - f.y;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, agility * dt);
    const v = Math.min(speed, d * 6);
    f.vx += ((dx / d) * v - f.vx) * k;
    f.vy += ((dy / d) * v - f.vy) * k;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    return d;
  }

  _bodyLen(f) {
    const s = SPECIES[f.species];
    return s.len * (f.scale / s.scale);
  }

  /** Nado em curva rumo a (dx, dy) em relação ao peixe: ver SWIM. `line` = velocidade com que a linha o arrasta. */
  _swim(f, dx, dy, speed, dt, accel = 1.5, pitchRate = SWIM.pitchRate, maxPitch = SWIM.maxPitch, line = null) {
    const L = this._bodyLen(f);
    let dir = f.flipX ? -1 : 1;
    if (f.spd == null) {
      f.spd = Math.hypot(f.vx, f.vy);
      f.pitch = clamp(Math.atan2(f.vy, Math.abs(f.vx) + 0.3 * SPECIES[f.species].speed * this.u), -SWIM.maxPitch, SWIM.maxPitch);
    }
    // termina uma virada antes de começar outra
    if (dx * dir < -SWIM.flipAt * L && Math.abs(f.face ?? dir) === 1) dir = -dir;
    const want = clamp(Math.atan2(dy, Math.max(Math.abs(dx), 0.5 * L)), -maxPitch, maxPitch);
    f.pitch += clamp((want - f.pitch) * SWIM.pitchGain, -pitchRate, pitchRate) * dt;
    f.spd += (speed - f.spd) * Math.min(1, accel * dt);

    this._orient(f, dir * Math.cos(f.pitch), Math.sin(f.pitch), dt, 8, 0);
    const yaw = yawAt(f.face, 0);
    const inDepth = Math.sin(yaw);
    const v = f.spd * (1 - (1 - SWIM.turnSpeed) * inDepth);
    const vx = v * Math.cos(f.pitch) * Math.cos(yaw) + (line?.x ?? 0);
    const vy = v * (Math.sin(f.pitch) + SWIM.tilt * inDepth * (f.turnBack ? -1 : 1)) + (line?.y ?? 0);
    const k = Math.min(1, SWIM.follow * dt);
    f.vx += (vx - f.vx) * k;
    f.vy += (vy - f.vy) * k;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    this._contain(f);
  }

  _contain(f) {
    const b = this.bounds;
    f.x = clamp(f.x, b.left, b.right);
    f.y = clamp(f.y, b.top, b.bottom);
  }

  /**
   * O sprite original deve olhar para a DIREITA.
   * `depthV`: velocidade mínima "para dentro da tela". Quando o peixe inverte o lado, vx passa por zero,
   * mas ele não para: está virando em profundidade. Sem isso o corpo empinava no meio da virada.
   */
  _orient(f, vx, vy, dt, rate = 10, flipThreshold = 4, depthV = 0) {
    if (Math.abs(vx) > flipThreshold * this.u) f.flipX = vx < 0;
    const pitch = clamp(Math.atan2(vy, Math.hypot(vx, depthV) + 1e-3), -1.1, 1.1);
    const target = f.flipX ? -pitch : pitch;
    f.angle += (target - f.angle) * Math.min(1, rate * dt);
    const want = f.flipX ? -1 : 1;
    const cur = f.face ?? want;
    f.face = cur;
    if (cur === want) return;
    if (Math.abs(cur) === 1) { // começa uma virada: alterna mostrar a frente ou as costas
      f.turns = (f.turns || 0) + 1;
      f.turnBack = (f.turns + f.id) % 2 === 0;
    }
    const kg = SPECIES[f.species].kg;
    const heavy = kg ? (f.weightKg - kg[0]) / (kg[1] - kg[0] || 1) : 0;
    const step = turnRate(f.species, heavy, f.state === FishState.STRIKE || f.state === FishState.FLEE) * dt;
    f.face = cur + clamp(want - cur, -step, step);
  }

  // ---------- comportamento ----------

  _zoneOf(f, s) {
    const shift = weatherMod(f.species, this.light).depthShift;
    return [clamp(s.zone[0] + shift, 0, 0.92), clamp(s.zone[1] + shift, 0.08, 1)];
  }

  _homeOf(f, s) {
    const shift = weatherMod(f.species, this.light).depthShift;
    return [clamp(s.home[0] + shift, 0.04, 0.92), clamp(s.home[1] + shift, 0.1, 0.98)];
  }

  _newPatrolTarget(f) {
    const s = SPECIES[f.species];
    const st = STYLE[f.species];
    const b = this.bounds;
    const mate = st.mates && this.rng() < st.mates
      ? this.fish.find((o) => o !== f && o.species === f.species && o.state === FishState.PATROL && !o.raid) : null;
    if (mate) { // nada junto: mesma rota, um pouco ao lado
      f.tx = clamp(mate.tx + this._rand(-90, 90) * this.u, b.left, b.right);
      f.ty = clamp(mate.ty + this._rand(-45, 45) * this.u, b.top, b.bottom);
      return;
    }
    const r = st.range * this.u;
    f.tx = this._rand(Math.max(b.left, f.x - r), Math.min(b.right, f.x + r));
    const rises = st.rise && this.rng() < st.rise.chance;
    f.ty = this._depthY(this._rand(...(rises ? st.rise.depth : this._homeOf(f, s))));
  }

  _jigInWater(jig) {
    return jig.state !== 'IDLE' && jig.state !== 'CAST' && jig.y > this.bounds.top;
  }

  _patrol(f, dt, jig) {
    const s = SPECIES[f.species];
    const u = this.u;
    if (f.raid) { this._raid(f, dt); return; }
    f.raidCd = Math.max(0, (f.raidCd ?? this._rand(...RAID.cooldown) * 0.5) - dt);
    f.wPhase += f.wRate * dt;
    f.pPhase += PATROL.paceRate * dt;
    const st = STYLE[f.species];
    if (f.dashT > 0) {
      f.dashT -= dt;
      if (f.dashT <= 0) f.glideT = this._rand(...PATROL.glide);
    } else if (f.glideT > 0) f.glideT -= dt;
    else if (st.dash && this.rng() < dt / st.dash.every) f.dashT = this._rand(...st.dash.time);
    else if (this.rng() < dt / st.glideEvery) f.glideT = this._rand(...PATROL.glide);
    const gliding = f.glideT > 0;
    const dashing = f.dashT > 0;
    if (f.restT > 0 && (f.restT -= dt) <= 0) { // sai do posto
      this._newPatrolTarget(f);
      f.stateTime = 0;
    }
    const resting = f.restT > 0;

    // Serpenteia: a mira desvia para o lado da rota (menos perto do alvo) e a velocidade oscila.
    const dx = f.tx - f.x;
    const dy = f.ty - f.y;
    const dist = Math.hypot(dx, dy) || 1;
    const look = Math.min(dist, SWIM.lookahead * u);
    const side = Math.sin(f.wPhase) * Math.min(PATROL.wanderAmp * st.wander * u, dist * 0.35);
    const pace = lerp(PATROL.pace[0], PATROL.pace[1], 0.5 + 0.5 * Math.sin(f.pPhase));
    const mode = resting ? REST_SPEED : dashing ? st.dash.speed : gliding ? PATROL.glideSpeed : 1;
    const speed = s.speed * trait(f, 'speedFactor') * u * pace * mode;
    if (resting) this._swim(f, (f.flipX ? -1 : 1) * look, 0, speed, dt, 1.5); // segura o posto, de lado e sem virar
    else this._swim(f, (dx * look - dy * side) / dist, (dy * look + dx * side) / dist, speed, dt, dashing ? 7 : gliding ? 0.8 : 1.5);
    if (!resting && st.rest && dist < 40 * u && this.rng() < st.rest.chance) {
      f.restT = this._rand(...st.rest.time);
      f.stateTime = 0;
    } else if (!resting && (dist < 20 * u || f.stateTime > 8)) {
      this._newPatrolTarget(f);
      f.stateTime = 0;
      if (this.rng() < st.arriveGlide) f.glideT = this._rand(...PATROL.glide);
    }

    if (this._maybeRaid(f, !this._jigInWater(jig))) return;

    // Apenas um predador disputa o jig por vez.
    const busy = this.hooked || this.fish.some(
      (o) => o.state === FishState.INVESTIGATE || o.state === FishState.STRIKE);
    if (!this._jigInWater(jig)) return;
    this._avoidCrowd(f, jig);
    if (busy || f.cooldown > 0 || this.attackPause > 0) return;

    const appeal = this._appeal(f, s, jig);
    const depth = this._depthOf(jig.y);
    const [zMin, zMax] = this._zoneOf(f, s);
    if (!appeal || depth < zMin || depth > zMax) return;
    // isca do agrado da espécie (modelo da isca) é notada de mais longe
    const pref = jig.species?.[f.species] ?? 1;
    if (Math.hypot(jig.x - f.x, jig.y - f.y) > s.sense * this.u * pref) return;

    if (this.rng() < appeal * st.notice * 1.6 * dt) {
      f.interest = 0.4;
      this._setState(f, FishState.INVESTIGATE);
      this._emit('investigate', f);
    }
  }

  /** A6: começa um rasante num cardume próximo (mais frequente sem isca na água). */
  _maybeRaid(f, idle = false) {
    if (f.raidCd > 0 || this.hooked || !this.schools.length) return false;
    const u = this.u;
    let best = null;
    let bd = RAID.range * u;
    for (const c of this.schools) {
      const d = Math.hypot(c.cx - f.x, c.cy - f.y);
      if (d < bd) { bd = d; best = c; }
    }
    const every = idle ? RAID.every * 0.65 : RAID.every;
    if (!best || this.rng() >= this.dtLast / every) return false;
    const dx = best.cx - f.x;
    const dy = best.cy - f.y;
    const d = Math.hypot(dx, dy) || 1;
    f.raid = {
      school: best, t: 0, time: this._rand(...RAID.time),
      tx: best.cx + (dx / d) * RAID.through * u, ty: best.cy + (dy / d) * RAID.through * u,
    };
    this._emit('raid', f, { school: this.schools.indexOf(best) });
    return true;
  }

  _raid(f, dt) {
    const r = f.raid;
    const s = SPECIES[f.species];
    r.t += dt;
    const accel = Math.min(1, 0.35 + r.t / 0.3);
    this._swim(f, r.tx - f.x, r.ty - f.y, s.strikeSpeed * RAID.speed * accel * this.u, dt, 3.5, 4);
    if (Math.hypot(f.x - r.school.cx, f.y - r.school.cy) < RAID.threatR * this.u) r.school.scatter = SCHOOLING.scatterTime;
    if (r.t >= r.time) {
      f.raid = null;
      f.raidCd = this._rand(...RAID.cooldown);
      this._newPatrolTarget(f);
      f.stateTime = 0;
    }
  }

  /**
   * No máximo ATTACK.nearMax predadores rondam o jig: quem sobra é empurrado para longe
   * (o primeiro a chegar fica; evita 2–3 peixes disputando a isca ao mesmo tempo).
   */
  _avoidCrowd(f, jig) {
    const r = ATTACK.nearRadius * this.u;
    const dist = (o) => Math.hypot(jig.x - o.x, jig.y - o.y);
    if (dist(f) > r) return;
    const closer = this.fish.filter((o) => o !== f && o.state !== FishState.CAUGHT
      && dist(o) < dist(f) && dist(o) <= r).length;
    if (closer < ATTACK.nearMax) return;
    const away = Math.sign(f.x - jig.x) || 1;
    f.tx = clamp(jig.x + away * r * 2.2, this.bounds.left, this.bounds.right);
    f.ty = this._depthY(this._rand(...SPECIES[f.species].home));
  }

  _investigate(f, dt, jig) {
    const s = SPECIES[f.species];
    if (!this._jigInWater(jig)) return this._giveUp(f);

    // ousadia só decide QUEM se anima a investigar; uma vez seguindo o jig, o interesse não depende dela
    const appeal = this._appeal(f, s, jig, false);
    f.interest += (appeal ? appeal * 0.7 : -0.35) * dt;

    // Segue o jig no ponto de espera da espécie (por baixo ou de lado) antes do bote.
    const ap = APPROACH[f.species];
    if (!f.investigateSide || (!f.circled && Math.abs(f.x - jig.x) > 24 * this.u)) f.investigateSide = f.x < jig.x ? -1 : 1;
    const side = f.investigateSide;
    const gap = SPECIES[f.species].len * 0.5 + 20; // recuo proporcional ao corpo
    const coiled = f.hesitateT != null; // hesitando: quase parado, "armando" o bote
    const wx = jig.x + side * gap * ap.dx;
    const wy = jig.y + gap * ap.dy;
    const speed = s.speed * ap.speed * trait(f, 'speedFactor') * this.u;
    // longe nada em curva até o ponto de espera; perto paira, de frente para a isca
    const away = Math.hypot(wx - f.x, wy - f.y) / this._bodyLen(f);
    if (ap.circle && !f.circled && f.interest > ap.circle && f.interest < 1 && away < 1) { // rodeia: passa para o outro lado
      f.circled = true;
      f.investigateSide = -side;
    }
    f.hover = coiled || away < SWIM.hover[f.hover ? 1 : 0];
    if (f.hover) {
      f.spd = null;
      this._steer(f, wx, wy, speed * (coiled ? 0.2 : 1), dt, coiled ? 2.8 : 2.2);
      this._contain(f);
      this._orient(f, jig.x - f.x, jig.y - f.y, dt, 4.5, 12);
    } else {
      const tx = wx - f.x;
      const ty = wy - f.y;
      const w = Math.sin(f.stateTime * 7) * ap.weave;
      const near = clamp((away - SWIM.hover[0]) / 1.5, 0, 1); // só quem arma emboscada freia
      this._swim(f, tx - ty * w, ty + tx * w, speed * lerp(ap.creep, 1, near), dt, ap.creep < 1 ? 5 : 2.2, 2.4);
    }

    const dist = Math.hypot(jig.x - f.x, jig.y - f.y);
    if (f.interest >= 1 && dist < gap * 2.2) {
      if (f.hesitateT == null) f.hesitateT = this._rand(...ap.hesitate) * trait(f, 'patience');
      else if ((f.hesitateT -= dt) <= 0) {
        this._setState(f, FishState.STRIKE);
        this._emit('strike', f, { window: this._window(s, f) });
      }
    } else if (f.hesitateT != null && f.interest > 0) {
      f.hesitateT = null; // o jig se afastou durante a hesitação: volta a seguir
    } else if (f.interest <= 0 || f.stateTime > 6 * Math.max(1, trait(f, 'patience'))) {
      this._giveUp(f);
    }
  }

  /** Atração do jig sobre este peixe: fase × modelo da isca (fase e espécie) × cor na luz × clima × ritmo × ousadia individual. */
  _appeal(f, s, jig, bold = true) {
    const model = (jig.lure?.[jig.state] ?? 1) * (jig.species?.[f.species] ?? 1) * (jig.colorAppeal ?? 1);
    const activity = weatherMod(f.species, jig?.light || this.light).activity;
    return (s.triggers[jig.state] || 0) * model * activity * (jig.appeal || 1) * (bold ? trait(f, 'boldness') : 1) * (1 - (f.wariness || 0));
  }

  _giveUp(f) {
    f.cooldown = this._rand(3, 6);
    this._newPatrolTarget(f);
    this._setState(f, FishState.PATROL);
  }

  _strike(f, dt, jig) {
    const s = SPECIES[f.species];
    const m = bodyPoint({ ...f, x: 0, y: 0 }, 'mouth'); // deslocamento da boca em relação ao centro
    // acelera até a velocidade do bote (não parte do repouso a 100%)
    const { ramp } = APPROACH[f.species];
    const accel = Math.min(1, 0.4 + 0.6 * (f.stateTime / ramp));
    this._steer(f, jig.x - m.x, jig.y - m.y, s.strikeSpeed * accel * this.u, dt, 8);
    this._contain(f);
    // Encostado na isca, a velocidade oscila em volta de zero: o lado vem da posição da isca, não de vx
    // (antes o peixe invertia várias vezes por segundo com a isca na boca).
    const dir = f.flipX ? -1 : 1;
    const behind = (jig.x - f.x) * dir < -SWIM.strikeFlip * this._bodyLen(f);
    const run = Math.max(Math.abs(f.vx), s.speed * this.u);
    this._orient(f, (behind ? -dir : dir) * run, f.vy, dt, 7);
    if (f.stateTime >= this._window(s, f) || !this._jigInWater(jig)) {
      this._emit('missed', f);
      this._addWariness(f, WARINESS.onMiss);
      this._startFlee(f);
    }
  }

  _addWariness(f, amount) {
    const k = SPECIES[f.species]?.wary ?? 1; // espécies que erram muito por janela curta ficam menos ariscas
    f.wariness = Math.min(WARINESS.cap, (f.wariness || 0) + amount * k);
  }

  _startFlee(f) {
    const p = this._landingPoint();
    let away = Math.sign(f.x - p.x) || 1;
    const room = away > 0 ? this.bounds.right - f.x : f.x - this.bounds.left;
    if (room < FLEE.room * this.u) away = -away; // sem espaço: contorna para o lado aberto
    f.fleeDir = away;
    const depth = clamp(this._depthOf(f.y) + this._rand(...FLEE.dive), ...FLEE.refuge);
    f.ty = this._depthY(depth); // profundidade do refúgio (o mergulho para aqui)
    f.tx = f.x + away * 400 * this.u;
    f.cooldown = this._rand(6, 10);
    this.attackPause = this._rand(...ATTACK.pause);
    f.jump = null;
    f.shakeTime = 0;
    f.running = false;
    this._setState(f, FishState.FLEE);
  }

  _flee(f, dt) {
    const u = this.u;
    const t = f.stateTime;
    const v0 = Math.min(SPECIES[f.species].speed * 2.0, 210) * trait(f, 'speedFactor') * u;
    const speed = v0 * Math.max(FLEE.floor, Math.exp(-t / FLEE.tau));
    const theta = lerp(FLEE.angle[0], FLEE.angle[1], Math.min(1, t / FLEE.turn));
    const down = clamp((f.ty - f.y) / (60 * u), -1, 1); // para de descer ao chegar no refúgio
    const dir = f.fleeDir || 1;
    this._swim(f, dir * Math.cos(theta) * 1000, Math.sin(theta) * down * 1000, speed, dt, 3.5, 2.4);
    if (t > FLEE.duration) {
      this._newPatrolTarget(f);
      this._setState(f, FishState.PATROL);
    }
  }

  // ---------- briga ----------

  _window(s, f = null) {
    // paciência individual: ±10% na duração da mordida (metade do desvio do traço)
    const p = f ? 1 + (trait(f, 'patience') - 1) * 0.5 : 1;
    const w = 1 - (f?.wariness || 0) * WARINESS.windowCut;
    const wm = f ? weatherMod(f.species, this.light).window : 1;
    const mods = p * w * wm * (this.leader ? LEADER_WINDOW_FACTOR : 1);
    return clamp(s.window * mods ** STRIKE_WINDOW.modExp, STRIKE_WINDOW.min, STRIKE_WINDOW.max);
  }

  /** Chance de este peixe cortar a linha. `toothy: true` = sempre (sem líder). */
  _biteChance(s) {
    const t = s.toothy;
    if (!t) return 0;
    if (t === true) return this.leader ? 0 : 1;
    return this.leader ? t.leaderChance : t.chance;
  }

  _hook(f) {
    const s = SPECIES[f.species];
    this.hooked = f;
    this.reeling = false;
    const hookType = rollHookType(this.rng());
    Object.assign(f, {
      hookType,
      spitT: hookType === 'foul' ? this._rand(...HOOK_TYPES.foul.spit) : undefined,
      tension: FIGHT.startTension, stamina: 1, highTime: 0, slackTime: 0,
      running: true, runTimer: this._rand(...s.run), runSide: 1, away: 0, ledT: 0, runs: 1, cutT: 0, line: { x: 0, y: 0 }, shakeTime: 0, jump: null,
      // sorteio feito na fisgada: o jogador não sabe se este peixe corta a linha
      biteT: this.rng() < this._biteChance(s) ? this._rand(1.4, 2.8) : undefined,
    });
    this._setState(f, FishState.HOOKED);
    this._emit('hooked', f, { weightKg: f.weightKg, hookType });
  }

  _updateRun(f, s, dt) {
    f.runTimer -= dt;
    if (f.runTimer > 0 || f.jump) return;
    f.running = !f.running && f.stamina > 0;
    f.runTimer = this._rand(...(f.running ? s.run : s.rest));
    if (!f.running) return;
    // Às vezes corre para o outro lado (passa pela frente do pesqueiro, a linha afrouxa).
    f.runSide = this.rng() < FIGHT_STYLE[f.species].turn ? -1 : 1;
    f.runs++;
    if (s.jump && this.rng() < s.jump) {
      f.jump = { phase: 'rise', vy: 0 };
    }
  }

  _updateJump(f, dt) {
    const top = this.bounds.top;
    const u = this.u;
    if (f.jump.phase === 'rise') {
      f.vy = -420 * u;
      f.y += f.vy * dt;
      if (f.y <= top) {
        f.y = top;
        f.jump = { phase: 'air', vy: -280 * u };
        this._emit('jump', f);
      }
      return;
    }
    f.jump.vy += 700 * u * dt;
    f.vy = f.jump.vy;
    f.y += f.vy * dt;
    if (f.y >= top && f.jump.vy > 0) {
      f.y = top;
      f.jump = null;
      f.vy = 80 * u;
      this._emit('splash', f);
    }
  }

  _fight(f, dt) {
    const s = SPECIES[f.species];
    const u = this.u;
    const p = this._landingPoint();
    const reeling = this.reeling && !this.giving;

    this._updateRun(f, s, dt);

    // Força do peixe: corrida/descanso, cansaço e peso residual.
    const effort = f.running ? 1 : 0.35;
    const pull = f.stamina > 0 ? effort * (0.45 + 0.55 * f.stamina) * s.weight : 0.08;

    // Headshake
    f.shakeTime = Math.max(0, f.shakeTime - dt);
    const settle = f.stateTime < HOOK_SETTLE.time;
    if (!settle && f.stamina > 0 && f.shakeTime === 0 && this.rng() < s.shake * dt) {
      f.shakeTime = this._rand(0.4, 0.8);
      this._emit('headshake', f);
    }

    // Tensão da linha
    let rate = reeling ? 0.2 + 0.42 * pull : -0.55 + 0.28 * pull;
    if (this.giving) rate -= 0.45;
    if (f.shakeTime > 0) rate += Math.sin(this.time * 38) * 0.9 + (reeling ? 0.15 : 0);
    if (f.jump) rate += reeling ? 0.5 : -0.1;
    if (settle && rate > 0) rate *= lerp(HOOK_SETTLE.riseK, 1, f.stateTime / HOOK_SETTLE.time);
    f.tension = clamp(f.tension + rate * dt, 0, 1);

    // Fadiga: cansa mais com a linha na faixa ideal.
    let drain = 0.35;
    if (reeling) drain = f.tension > 0.35 && f.tension < 0.85 ? 1.5 : 1.0;
    else if (f.running) drain = 0.6;
    f.stamina = Math.max(0, f.stamina - (drain * dt) / s.fight);
    if (f.stamina === 0) f.running = false;

    // Movimento
    if (f.jump) {
      this._updateJump(f, dt);
      f.spd = null; // volta a nadar com a velocidade da queda
      f.x += f.vx * 0.5 * dt;
    } else {
      const M = FIGHT_MOVE;
      const st = FIGHT_STYLE[f.species];
      const heavy = clamp((f.weightKg - s.kg[0]) / (s.kg[1] - s.kg[0] || 1), 0, 1);
      // lado contrário ao pesqueiro, sem ficar trocando quando o peixe passa por baixo da vara
      if (!f.away || (f.x - p.x) * f.away < -M.sideHold * u) f.away = Math.sign(f.x - p.x) || 1;
      if (st.cut && f.running && (f.cutT -= dt) <= 0) { // corta o rumo no meio da corrida
        f.cutT = this._rand(...st.cut.every);
        if (this.rng() < st.cut.flip) f.runSide = -f.runSide;
        f.cutY = this._rand(-0.9, 0.9);
      }
      const dir = f.runs === 1 && st.first ? st.first : st.dir;
      f.weaveT = (f.weaveT ?? this.rng() * 10) + dt;
      const w = Math.sin(f.weaveT * M.weaveHz * 2 * Math.PI) * st.weave * (f.running ? 1 : 0.5);
      let dy = dir.y + w + (st.cut && f.running ? f.cutY ?? 0 : 0);
      const b = this.bounds;
      dy *= clamp((dy > 0 ? b.bottom - f.y : f.y - b.top) / (M.level * u), 0, 1);
      const pump = st.pump && f.running ? 1 + st.pump.amp * Math.sin(f.weaveT * st.pump.hz * 2 * Math.PI) : 1;
      const run = s.runSpeed * st.speed * (1 - M.heavySpeed * heavy) * pull * pump * (reeling ? 0.35 : 1) * u;
      // a linha arrasta o peixe para o pesqueiro
      const d = this._distanceToRod(f) || 1;
      const reel = reeling ? FIGHT.reelSpeed * u * (f.stamina > 0 ? 1 : 1.5) : 0;
      const kl = Math.min(1, M.line * dt);
      f.line.x += (((p.x - f.x) / d) * reel - f.line.x) * kl;
      f.line.y += (((p.y - f.y) / d) * reel - f.line.y) * kl;
      const accel = M.accel * st.accel * (1 - M.heavyAccel * heavy);
      // Para onde olha: correndo, para onde nada; recolhido sem correr (descansando ou cansado), cabeça para a linha.
      // Fica entregue à linha até a próxima corrida: soltar e recolher em toques curtos não o faz ficar virando.
      const spent = !f.running || f.stamina < 0.25;
      f.ledT = spent ? (f.ledT ?? 0) + (reeling ? dt : 0) : 0;
      if (f.ledT > M.lead) {
        const sway = Math.sin(this.time * 2.4 + f.id) * M.dragSway;
        this._swim(f, p.x - f.x, (p.y - f.y) * 0.35 + sway * 60 * u, 0, dt, accel, 1.6, M.maxPitch, f.line);
      } else {
        this._swim(f, f.away * f.runSide * dir.x * 1000, dy * 1000, run, dt, accel, st.pitchRate, M.maxPitch, f.line);
      }
    }
    f.x = clamp(f.x, this.bounds.left, this.bounds.right);

    // Peixe com energia não encosta no pesqueiro.
    const radius = FIGHT.captureRadius * u;
    let dist = this._distanceToRod(f);
    if (f.stamina > 0 && !f.jump && dist < radius) {
      const nx = dist > 0 ? (f.x - p.x) / dist : 0;
      const ny = dist > 0 ? (f.y - p.y) / dist : 1;
      f.x = p.x + nx * radius;
      f.y = p.y + ny * radius;
      this._contain(f);
      dist = this._distanceToRod(f);
    }

    if (f.jump) this._orient(f, f.vx || 1, f.vy, dt);

    // Peixe dentado sorteado na fisgada corta a linha em poucos segundos
    if (f.biteT !== undefined) {
      f.biteT -= dt;
      if (f.biteT <= 0) { f.biteT = undefined; return this._escape(f, 'bite_off'); }
    }

    // Fisgada de lado: o anzol pode soltar sozinho
    if (f.spitT !== undefined) {
      f.spitT -= dt;
      if (f.spitT <= 0 && f.stamina > 0) { f.spitT = undefined; return this._escape(f, 'unhooked'); }
    }

    // Desfechos
    if (f.stamina === 0 && dist <= radius) return this._land(f);
    f.highTime = f.tension >= 1 ? f.highTime + dt : 0;
    f.slackTime = f.tension <= 0 ? f.slackTime + dt : 0;
    if (f.highTime >= FIGHT.breakGrace) this._escape(f, 'line_break');
    else if (f.slackTime >= (f.hookType === 'foul' ? HOOK_TYPES.foul.slackGrace : FIGHT.slackGrace)) this._escape(f, 'slack');
  }

  _escape(f, reason) {
    this.hooked = null;
    this.reeling = false;
    f.y = Math.max(f.y, this.bounds.top);
    this._emit('escaped', f, { reason });
    this._addWariness(f, WARINESS.onEscape);
    this._startFlee(f);
  }

  _land(f) {
    this.hooked = null;
    this.reeling = false;
    f.jump = null;
    f.shakeTime = 0;
    f.running = false;
    this._setState(f, FishState.CAUGHT);
    this.attackPause = this._rand(...ATTACK.pause);
    this.respawns.push({ id: f.id, species: f.species, t: 2.0 });
    this._emit('caught', f, { weightKg: f.weightKg });
  }

  // ---------- sardinhas ----------

  _updateSardines(dt, jig) {
    const b = this.bounds;
    const u = this.u;
    const S = SCHOOLING;
    for (const c of this.schools) {
      c.timer -= dt;
      if (c.timer <= 0) {
        // cada cardume vaga pela sua faixa de profundidade e terço da largura em fluxo contínuo
        c.tx = this._rand(Math.max(b.left, c.span[0] - 90), Math.min(b.right, c.span[1] + 90));
        c.ty = this._depthY(this._rand(...c.band));
        c.timer = this._rand(3.5, 7);
      }
      const dx = c.tx - c.x;
      const dy = c.ty - c.y;
      const d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, S.cruiseSpeed * u * dt);
      c.x += (dx / d) * step;
      c.y += (dy / d) * step;
    }

    const threats = this.fish
      .filter((f) => f.state !== FishState.CAUGHT)
      .map((f) => ({ x: f.x, y: f.y, r: (f.raid ? RAID.threatR : 115) * u }));
    const jigIn = this._jigInWater(jig);
    const jigSpeed = jigIn ? Math.hypot(jig.vx || 0, jig.vy || 0) : 0;
    const jigPanic = jigIn && (jig.state === 'JERK' || jig.splashing || jigSpeed > 160 * u);
    if (jigPanic) threats.push({ x: jig.x, y: jig.y, r: 95 * u });

    const sp = SPECIES.sardinha;
    const sepR = S.sepR * u;
    const jigAvoidR = 58 * u;
    for (const c of this.schools) {
      c.scatter = Math.max(0, c.scatter - dt);
      // centro e velocidade média de quem está em cardume (base da coesão e do alinhamento)
      let n = 0; let sx = 0; let sy = 0; let svx = 0; let svy = 0;
      for (const f of c.members) {
        if (f.state !== FishState.SCHOOL) continue;
        n++; sx += f.x; sy += f.y; svx += f.vx; svy += f.vy;
      }
      if (n) { c.cx = sx / n; c.cy = sy / n; } else { c.cx = c.x; c.cy = c.y; }
      const avx = n ? svx / n : 0;
      const avy = n ? svy / n : 0;
      const k = Math.min(1, 2.8 * dt);
      const vmax = sp.speed * S.maxSpeed * u;

      for (const f of c.members) {
        f.fleeHold = Math.max(0, (f.fleeHold || 0) - dt);
        let fx = 0;
        let fy = 0;
        for (const t of threats) {
          const ax = f.x - t.x;
          const ay = f.y - t.y;
          const dist = Math.hypot(ax, ay) || 1;
          if (dist < t.r) {
            const w = 1 - dist / t.r;
            fx += (ax / dist) * w;
            fy += (ay / dist) * w;
          }
        }
        const m = Math.hypot(fx, fy);
        if (m > 0.01) f.fleeHold = 0.45;
        if (m > 0.01 || f.fleeHold > 0 || (c.scatter > 0 && f.state === FishState.FLEE)) {
          // fuga: explode para longe da ameaça (no rasante, mais rápido e cada uma para um lado)
          f.state = FishState.FLEE;
          const v = sp.fleeSpeed * u * (c.scatter > 0 ? S.scatterBoost : 1);
          const kf = Math.min(1, 6 * dt);
          if (m > 0.01) {
            f.vx += ((fx / m) * v - f.vx) * kf;
            f.vy += ((fy / m) * v - f.vy) * kf;
          } else {
            f.vx *= 1 - Math.min(1, 1.8 * dt); // ameaça passou: perde embalo antes de se reagrupar
            f.vy *= 1 - Math.min(1, 1.8 * dt);
          }
          f.x += f.vx * dt;
          f.y += f.vy * dt;
        } else {
          f.state = FishState.SCHOOL;
          const wob = Math.sin(this.time * 2 + f.id) * 8;
          // velocidade desejada = guia fluido + coesão + alinhamento + separação
          let dvx = (c.x + f.ox * u - f.x) * S.slot + (c.cx - f.x) * S.cohesion + avx * S.align;
          let dvy = (c.y + (f.oy + wob) * u - f.y) * S.slot + (c.cy - f.y) * S.cohesion + avy * S.align;
          if (jigIn && !jigPanic) {
            // jig lento (FALL / RETRIEVE calmo): apenas abre espaço suavemente sem pânico
            const jx = f.x - jig.x;
            const jy = f.y - jig.y;
            const jd = Math.hypot(jx, jy) || 1;
            if (jd < jigAvoidR) {
              const w = (1 - jd / jigAvoidR) * 1.4 * sp.speed * u;
              dvx += (jx / jd) * w;
              dvy += (jy / jd) * w;
            }
          }
          for (const o of c.members) {
            if (o === f) continue;
            const ax = f.x - o.x;
            const ay = f.y - o.y;
            if (Math.abs(ax) > sepR || Math.abs(ay) > sepR) continue;
            const dist = Math.hypot(ax, ay) || 0.5;
            if (dist < sepR) {
              const w = (1 - dist / sepR) * S.sep * sp.speed * u;
              dvx += (ax / dist) * w;
              dvy += (ay / dist) * w;
            }
          }
          const dm = Math.hypot(dvx, dvy);
          if (dm > vmax) { dvx *= vmax / dm; dvy *= vmax / dm; }
          f.vx += (dvx - f.vx) * k;
          f.vy += (dvy - f.vy) * k;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
        }
        this._contain(f);
        this._orient(f, f.vx, f.vy, dt, 8, 10);
      }
    }
  }
}
