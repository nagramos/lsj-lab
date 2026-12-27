// Vida do peixe: escolha de pose e deformação procedural do corpo.
// Lógica pura (sem PixiJS) para poder testar. O main.js aplica o resultado em um MeshPlane.
//
// Rotina para qualquer peixe novo:
//  1. Basta a imagem de nado (assets/peixes/<especie>.png): a deformação procedural já anima o corpo.
//  2. Opcional: registrar em POSE_ART as artes que existem. `mouth` é o desenho de nado com a boca aberta
//     (tools/mouth-art.py): o corpo é idêntico, só a cabeça muda. `front`/`back` cobrem o meio da virada.
//     Bote, sacudida, salto e cansaço são movimentos do mesmo corpo (MODES), não desenhos.
//
// Convenção de arquivo: assets/peixes/<especie>_<pose>.png, mesmo tamanho do sprite de nado,
// peixe virado para a DIREITA, fundo transparente.

export const POSES = Object.freeze(['swim', 'shake', 'jump', 'tired', 'strike', 'front', 'back']);

/** Artes que o jogo carrega por espécie. Preencher quando a arte chegar. */
const ALL_POSES = Object.freeze(['mouth', 'catch', 'front', 'back']);
export const POSE_ART = {
  sororoca: ALL_POSES,
  xareu: ALL_POSES,
  robalo_flecha: ALL_POSES,
  olho_de_boi: ALL_POSES,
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

/** Pose a partir do que o FishManager informa em getRenderables(). A virada não é pose: ver fish-turn.js. */
export function poseFor(r) {
  if (r.jumping) return 'jump';
  if (r.shaking) return 'shake';
  if (r.hooked && r.stamina !== undefined && r.stamina < 0.25) return 'tired';
  if (r.state === 'STRIKE' || r.raiding) return 'strike'; // ataque à isca ou rasante no cardume
  if (r.species === 'sardinha' && r.state === 'FLEE') return 'fight'; // fuga rápida: batida de cauda acelerada
  return 'swim';
}

/** Qual vista cobre o meio da virada (front/back), conforme a arte que existe; null = só a imagem lateral. */
export function turnView(turnBack, poses = {}) {
  const [want, alt] = turnBack ? ['back', 'front'] : ['front', 'back'];
  if (poses[want]) return want;
  return poses[alt] ? alt : null;
}

// Movimentos em que o peixe abre a boca (arte `mouth`).
const OPEN_MOUTH = new Set(['strike', 'shake', 'jump']);

/** Arte do corpo na pose: boca aberta ou fechada; null = desenho de nado. */
export function bodyArt(pose, poses = {}) {
  return (OPEN_MOUTH.has(pose) && poses.mouth) || null;
}

// Abrir e fechar a boca: o novo aparece por cima do antigo, que só some no fim (sem ficar transparente).
// O bote quase não espera: ele é o aviso visual do FISGUE.
export const POSE_FADE = Object.freeze({ strike: 0.05, default: 0.1 });

/** Opacidade [nova, antiga] em t segundos depois da troca para `pose`. */
export function poseFade(pose, t) {
  const k = clamp(t / (POSE_FADE[pose] ?? POSE_FADE.default), 0, 1);
  return [Math.min(1, k * 1.6), clamp((1 - k) * 2.5, 0, 1)];
}

// Parâmetros de cada modo, em comprimentos de corpo (L).
//  amp: amplitude da onda (cauda mais que cabeça) | freq: Hz da onda
//  arch: arco fixo do corpo (+ = cabeça e cauda para baixo) | flex: quanto o corpo dobra em C para um lado e
//  para o outro | beat: Hz dessa dobra (a cauda chega depois da cabeça)
export const MODES = Object.freeze({
  swim:   { amp: 0.035, freq: 1.4, arch: 0,     flex: 0,     beat: 1 },
  fight:  { amp: 0.06,  freq: 3.2, arch: 0,     flex: 0,     beat: 1 },
  shake:  { amp: 0.03,  freq: 3.0, arch: -0.03, flex: 0.1,   beat: 4.5 },
  jump:   { amp: 0.02,  freq: 4.0, arch: 0.06,  flex: 0.09,  beat: 2.4 },
  tired:  { amp: 0.018, freq: 0.7, arch: 0.025, flex: 0.012, beat: 0.5 },
  strike: { amp: 0.03,  freq: 4.0, arch: 0,     flex: 0,     beat: 1 },
});
const FLEX_LAG = 1.1; // atraso da cauda na dobra (rad)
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
    this.flexT = 0;    // ciclos da dobra em C (sacudida e salto)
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
   * @param {{hooked?:boolean, speed?:number, state?:string, raiding?:boolean, vy?:number}} [opts]
   */
  update(dt, pose, { hooked = false, speed = 0, state = '', raiding = false, vy = 0, running = false, dashing = false } = {}) {
    dt = clamp(dt || 0, 0, 0.05);
    this.pose = pose;
    // arrancada: entrou em fuga, começou um rasante, uma disparada ou uma corrida na briga
    const burst = state === 'FLEE' || raiding || dashing || (hooked && running);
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
    this.t += dt * this.cur.freq;
    this.flexT += dt * this.cur.beat;
  }

  /**
   * Deslocamento vertical do corpo em comprimentos de corpo.
   * @param {number} u  posição ao longo do corpo: -0.5 (cauda) … +0.5 (cabeça, para onde olha)
   */
  offset(u) {
    const c = this.cur;
    const tail = clamp(0.5 - u, 0, 1);
    const wave = c.amp * this.wave * tail ** 1.6 * Math.sin(2 * Math.PI * (this.t + this.phase) - tail * 5.5);
    // arco e dobra em C: extremidades de um lado, centro do outro
    const bend = (c.arch + c.flex * Math.sin(2 * Math.PI * this.flexT - tail * FLEX_LAG)) * 4 * u * u;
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
    return wave + bend + kick + lean;
  }
}

const MAX_SLOPE = 1.3; // inclinação máxima da espinha (~52°): o corpo não se cruza nas dobras fortes

/**
 * Dobra o corpo ao longo da espinha: cada coluna gira junto com ela e o comprimento se conserva
 * (antes as colunas só subiam e desciam, e o corpo entortava como um cartão).
 * @param {ArrayLike<number>} dy  FishAnim.offset por coluna, em comprimentos de corpo
 * @param {ArrayLike<number>} px  posição horizontal por coluna, com a virada (turnProfile)
 * @param {number} cols
 * @param {{x:number[],y:number[],nx:number[],ny:number[]}} out  centro da coluna e direção "para a barriga"
 */
export function bendSpine(dy, px, cols, out) {
  const du = 1 / (cols - 1);
  const mid = (cols - 1) >> 1;
  const slope = (i) => clamp((dy[i + 1] - dy[i]) / du, -MAX_SLOPE, MAX_SLOPE);
  out.x[mid] = px[mid];
  out.y[mid] = dy[mid];
  for (let i = mid; i < cols - 1; i++) step(i, i + 1, i, 1);
  for (let i = mid; i > 0; i--) step(i, i - 1, i - 1, -1);
  for (let i = 0; i < cols; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(cols - 2, i);
    const s = (slope(a) + slope(b)) / 2;
    const c = 1 / Math.sqrt(1 + s * s);
    out.nx[i] = -s * c * clamp((px[b + 1] - px[a]) / ((b + 1 - a) * du), -1, 1); // de frente para a câmera não inclina
    out.ny[i] = c;
  }
  return out;

  function step(from, to, seg, dir) {
    const s = slope(seg);
    const c = 1 / Math.sqrt(1 + s * s);
    out.x[to] = out.x[from] + (px[to] - px[from]) * c;
    out.y[to] = out.y[from] + dir * s * c * du;
  }
}

/** Ponto do corpo desenhado, em comprimentos de corpo: u (-0,5 cauda … +0,5 boca), v (+ = barriga). */
export function spinePoint(spine, cols, u, v = 0) {
  const p = clamp((u + 0.5) * (cols - 1), 0, cols - 1);
  const i = Math.min(cols - 2, Math.floor(p));
  const k = p - i;
  const at = (a) => a[i] + (a[i + 1] - a[i]) * k;
  return { x: at(spine.x) + at(spine.nx) * v, y: at(spine.y) + at(spine.ny) * v };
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
