// Vida do peixe: escolha de pose e deformação procedural do corpo.
// Lógica pura (sem PixiJS) para poder testar. O main.js aplica o resultado em um MeshPlane.
//
// Rotina para qualquer peixe novo:
//  1. Basta a imagem de nado (assets/peixes/<especie>.png): a deformação procedural já anima o corpo.
//  2. Opcional: registrar poses desenhadas em POSE_ART. Se a pose existe, a imagem é usada
//     (com pouca deformação); se não, a deformação procedural cobre.
//
// Convenção de arquivo: assets/peixes/<especie>_<pose>.png, mesmo tamanho do sprite de nado,
// peixe virado para a DIREITA, fundo transparente.

export const POSES = Object.freeze(['swim', 'shake', 'jump', 'tired', 'strike', 'front', 'back']);
export const TURN_FACE_THRESHOLD = 0.55;
export const TURN_MIN_SCALE_X = 0.48;

/** Poses desenhadas disponíveis por espécie. Preencher quando a arte chegar. */
const ALL_POSES = Object.freeze(['jump', 'shake', 'tired', 'strike', 'catch']);
const ALL_WITH_TURN = Object.freeze([...ALL_POSES, 'front', 'back']);
export const POSE_ART = {
  sororoca: ALL_POSES,
  xareu: ALL_WITH_TURN,
  robalo_flecha: ALL_WITH_TURN,
  olho_de_boi: ALL_WITH_TURN,
};

/** 'catch' não é pose do mar: é a imagem da cartela de captura. */
export const CARD_POSE = 'catch';

/** Imagem da cartela de captura: a pose `catch` da espécie, ou o sprite de nado. */
export function catchImage(species) {
  return POSE_ART[species]?.includes(CARD_POSE) ? `./assets/peixes/${species}_${CARD_POSE}.png` : `./assets/peixes/${species}.png`;
}

/** Desliga a deformação (volta a só imagem): ?flat na URL ou FISH_DEFORM = false. */
export const FISH_DEFORM = true;

/**
 * Poses podem ter proporção de tela diferente da imagem de nado (ex.: 2:1 contra 3,9:1).
 * Poses laterais mantêm a largura do nado (`swimW`); vistas `front`/`back` ajustam pela altura (`swimH`).
 */
export function fitPose(texW, texH, swimW, swimH = 0, pose = 'swim') {
  if ((pose === 'front' || pose === 'back') && swimH > 0) {
    return { w: swimH * (texW / texH), h: swimH };
  }
  return { w: swimW, h: swimW * (texH / texW) };
}

/** Pose a partir do que o FishManager informa em getRenderables(), com fallback automático. */
export function poseFor(r, opts = {}) {
  if (r.jumping) return 'jump';
  if (r.shaking) return 'shake';
  if (r.hooked && r.stamina !== undefined && r.stamina < 0.25) return 'tired';
  if (r.state === 'STRIKE' || r.raiding) return 'strike'; // ataque à isca ou rasante no cardume
  const face = r.face ?? (r.flipX ? -1 : 1);
  if (Math.abs(face) < TURN_FACE_THRESHOLD) {
    const has = (p) => (opts.poses ? Boolean(opts.poses[p]) : Boolean(POSE_ART[r.species]?.includes(p)));
    const want = r.turnBack ? 'back' : 'front';
    const alt = want === 'back' ? 'front' : 'back';
    if (has(want)) return want;
    if (has(alt)) return alt;
  }
  if (r.species === 'sardinha' && r.state === 'FLEE') return 'fight'; // fuga rápida: batida de cauda acelerada
  return 'swim';
}

/** Escala e inclinação da virada: usa vista cheia para front/back e piso suave + inclinação no fallback. */
export function turnTransform(face, pose, k = 1) {
  const sign = face < 0 ? -1 : 1;
  if (pose === 'front' || pose === 'back') {
    return { sx: sign * k, sy: k, rotOffset: 0 };
  }
  const absF = Math.abs(face);
  const turn = absF < TURN_FACE_THRESHOLD ? 1 - absF / TURN_FACE_THRESHOLD : 0;
  return {
    sx: sign * Math.max(TURN_MIN_SCALE_X, absF) * k,
    sy: (1 - 0.06 * turn) * k,
    rotOffset: sign * turn * 0.14,
  };
}

// Parâmetros de cada modo, em comprimentos de corpo (L).
//  amp: amplitude da onda (cauda mais que cabeça) | freq: Hz | arch: arco do salto | whip: chicote da cabeça
const MODES = {
  swim:   { amp: 0.035, freq: 1.4, arch: 0,    whip: 0 },
  fight:  { amp: 0.06,  freq: 3.2, arch: 0,    whip: 0 },
  shake:  { amp: 0.05,  freq: 3.0, arch: 0,    whip: 0.11 },
  jump:   { amp: 0.03,  freq: 5.0, arch: 0.11, whip: 0 },
  tired:  { amp: 0.018, freq: 0.7, arch: 0,    whip: 0 },
  strike: { amp: 0.03,  freq: 4.0, arch: 0,    whip: 0 },
  front:  { amp: 0.008, freq: 1.6, arch: 0,    whip: 0 },
  back:   { amp: 0.008, freq: 1.6, arch: 0,    whip: 0 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A7: arrancada e bote.
//  KICK: chicotada de cauda (C-start) no início da fuga ou do rasante: o corpo dobra em C
//        e a cauda estala para o outro lado, amortecendo em `time` s.
//  STRIKE_FX: no bote o corpo estica (sx) e afina (sy), e a cabeça inclina para onde o peixe mergulha/sobe.
// Pacote 9: mais forte (no celular não aparecia) e a chicotada também sai a cada arrancada da briga.
export const KICK = Object.freeze({ time: 0.6, amp: 0.2, bend: 0.09, cycles: 1.6 });
export const STRIKE_FX = Object.freeze({ sx: 0.2, sy: 0.12, lean: 0.08, rate: 10 });

// Pacote 9: quanto cada espécie ondula (1 = padrão). A sororoca é longa e fina: precisa de mais onda para aparecer.
export const SPECIES_WAVE = Object.freeze({ xareu: 1, robalo_flecha: 1.1, sororoca: 1.6, olho_de_boi: 0.85, sardinha: 1.35 });

export class FishAnim {
  constructor(seed = 0, wave = 1) {
    this.wave = wave;  // ondulação da espécie (SPECIES_WAVE)
    this.phase = seed * 2.399; // peixes não ondulam em uníssono
    this.t = 0;
    this.cur = { ...MODES.swim };
    this.pose = 'swim';
    this.artScale = 1; // 1 = só imagem de nado; <1 quando a pose desenhada já traz a curvatura
    this.kick = 0;     // 1 → 0 durante a chicotada de arrancada
    this.kickSide = 1;
    this.strikeK = 0;  // 0 → 1 enquanto está no bote (estica e inclina)
    this.lean = 0;
    this.prevBurst = false;
  }

  /** Dispara a chicotada de cauda (também chamada sozinha pelo update na troca de estado). */
  startKick(side = 1) {
    this.kick = 1;
    this.kickSide = side >= 0 ? 1 : -1;
  }

  /** Escala do corpo no frame: sx ao longo do corpo, sy na altura (estiramento do bote). */
  stretch() {
    return { sx: 1 + STRIKE_FX.sx * this.strikeK, sy: 1 - STRIKE_FX.sy * this.strikeK };
  }

  /**
   * @param {number} dt
   * @param {string} pose  swim | shake | jump | tired
   * @param {{hooked?:boolean, speed?:number, hasArt?:boolean, state?:string, raiding?:boolean, vy?:number}} [opts]
   */
  update(dt, pose, { hooked = false, speed = 0, hasArt = false, state = '', raiding = false, vy = 0, running = false } = {}) {
    dt = clamp(dt || 0, 0, 0.05);
    this.pose = pose;
    // arrancada: entrou em fuga, começou um rasante ou uma corrida na briga
    const burst = state === 'FLEE' || raiding || (hooked && running);
    if (burst && !this.prevBurst) this.startKick(Math.sin(2 * Math.PI * (this.t + this.phase)) >= 0 ? -1 : 1);
    this.prevBurst = burst;
    this.kick = Math.max(0, this.kick - dt / KICK.time);
    const ks = Math.min(1, STRIKE_FX.rate * dt);
    const striking = pose === 'strike' && !hooked;
    this.strikeK += ((striking ? 1 : 0) - this.strikeK) * ks;
    const leanT = striking ? clamp(vy / (Math.abs(speed) + 1), -1, 1) * STRIKE_FX.lean : 0;
    this.lean += (leanT - this.lean) * ks;
    const base = pose === 'swim' && hooked ? MODES.fight : MODES[pose] || MODES.swim;
    const target = { ...base };
    if (pose === 'swim' && !hooked) {
      target.freq = 0.6 + clamp(speed, 0, 350) / 115; // mais rápido, mais batida; planando desacelera
      target.amp = base.amp * (0.35 + 0.95 * clamp(speed / 200, 0, 1));
    }
    const k = Math.min(1, 9 * dt);
    for (const key of Object.keys(target)) this.cur[key] += (target[key] - this.cur[key]) * k;
    this.artScale += ((hasArt ? 0.25 : 1) - this.artScale) * k;
    this.t += dt * this.cur.freq;
  }

  /**
   * Deslocamento vertical do corpo em comprimentos de corpo.
   * @param {number} u  posição ao longo do corpo: -0.5 (cauda) … +0.5 (cabeça, para onde olha)
   */
  offset(u) {
    const c = this.cur;
    const tail = clamp(0.5 - u, 0, 1);
    const wave = c.amp * this.wave * tail ** 1.6 * Math.sin(2 * Math.PI * (this.t + this.phase) - tail * 5.5);
    const arch = c.arch * 4 * u * u;                              // extremidades caem, centro sobe
    const head = c.whip * Math.sin(2 * Math.PI * (this.t + this.phase) * 1.2) * clamp(u + 0.5, 0, 1) ** 2;
    // chicotada: começa dobrado em C (cabeça e cauda do mesmo lado) e a cauda estala para o outro lado
    let kick = 0;
    if (this.kick > 0) {
      const e = this.kick * this.kick;
      const ph = (1 - this.kick) * KICK.cycles;
      kick = this.kickSide * e * (KICK.amp * tail ** 1.5 * Math.cos(2 * Math.PI * ph - tail * 3)
        + KICK.bend * (u + 0.5) ** 2 * (this.kick > 0.6 ? 1 : 0));
    }
    // bote: cabeça inclina para onde o peixe vai (y para baixo = mergulho)
    const lean = this.lean * clamp(u + 0.5, 0, 1) ** 2;
    return (wave + arch + head + kick) * this.artScale + lean;
  }
}

// A8: leitura de profundidade. Perto da superfície o peixe mantém a cor da arte;
// no fundo fica mais escuro e puxado para o azul da água (vermelho cai mais rápido, como no mar).
export const DEPTH_TINT = Object.freeze({ top: 360, bottom: 1030, r: 0.56, g: 0.68, b: 0.82 });

/** Cor (0xRRGGBB) para multiplicar a arte do peixe na altura y do mundo. */
export function depthTint(y, d = DEPTH_TINT) {
  const t = clamp((y - d.top) / (d.bottom - d.top), 0, 1);
  const ch = (k) => Math.round(255 * (1 - (1 - k) * t));
  return (ch(d.r) << 16) | (ch(d.g) << 8) | ch(d.b);
}
