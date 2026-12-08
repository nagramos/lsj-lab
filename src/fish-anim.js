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

export const POSES = Object.freeze(['swim', 'shake', 'jump', 'tired', 'strike']);

/** Poses desenhadas disponíveis por espécie. Preencher quando a arte chegar. */
const ALL_POSES = Object.freeze(['jump', 'shake', 'tired', 'strike', 'catch']);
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
 * Ajusta pela LARGURA do sprite de nado: o corpo mantém o comprimento e só a altura muda.
 */
export function fitPose(texW, texH, swimW) {
  return { w: swimW, h: swimW * (texH / texW) };
}

/** Pose a partir do que o FishManager informa em getRenderables(). */
export function poseFor(r) {
  if (r.jumping) return 'jump';
  if (r.shaking) return 'shake';
  if (r.hooked && r.stamina !== undefined && r.stamina < 0.25) return 'tired';
  if (r.state === 'STRIKE') return 'strike'; // ataque à isca
  return 'swim';
}

// Parâmetros de cada modo, em comprimentos de corpo (L).
//  amp: amplitude da onda (cauda mais que cabeça) | freq: Hz | arch: arco do salto | whip: chicote da cabeça
const MODES = {
  swim:  { amp: 0.035, freq: 1.4, arch: 0,    whip: 0 },
  fight: { amp: 0.06,  freq: 3.2, arch: 0,    whip: 0 },
  shake: { amp: 0.05,  freq: 3.0, arch: 0,    whip: 0.11 },
  jump:  { amp: 0.03,  freq: 5.0, arch: 0.11, whip: 0 },
  tired: { amp: 0.018, freq: 0.7, arch: 0,    whip: 0 },
  strike: { amp: 0.03, freq: 4.0, arch: 0,    whip: 0 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class FishAnim {
  constructor(seed = 0) {
    this.phase = seed * 2.399; // peixes não ondulam em uníssono
    this.t = 0;
    this.cur = { ...MODES.swim };
    this.pose = 'swim';
    this.artScale = 1; // 1 = só imagem de nado; <1 quando a pose desenhada já traz a curvatura
  }

  /**
   * @param {number} dt
   * @param {string} pose  swim | shake | jump | tired
   * @param {{hooked?:boolean, speed?:number, hasArt?:boolean}} [opts]
   */
  update(dt, pose, { hooked = false, speed = 0, hasArt = false } = {}) {
    dt = clamp(dt || 0, 0, 0.05);
    this.pose = pose;
    const base = pose === 'swim' && hooked ? MODES.fight : MODES[pose] || MODES.swim;
    const target = { ...base };
    if (pose === 'swim' && !hooked) target.freq = 1.0 + clamp(speed, 0, 400) / 120; // mais rápido, mais batida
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
    const wave = c.amp * tail ** 1.6 * Math.sin(2 * Math.PI * (this.t + this.phase) - tail * 5.5);
    const arch = c.arch * 4 * u * u;                              // extremidades caem, centro sobe
    const head = c.whip * Math.sin(2 * Math.PI * (this.t + this.phase) * 1.2) * clamp(u + 0.5, 0, 1) ** 2;
    return (wave + arch + head) * this.artScale;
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
