// Vida marinha distante: silhuetas ocasionais (manta, tartaruga) e cardumes ao
// fundo, em 2 planos de parallax dentro de WaterScene.back.
//
// Custo por frame: só aritmética em campos numéricos pré-alocados (sem objetos,
// arrays ou closures novos em update). Profundidade/desfoque são "assados" uma
// única vez em canvas no startup (bakeDistantTexture): nada de BlurFilter.
// Todos os sprites de um plano usam a mesma textura => batching em 1 draw call.
// As artes devem olhar para a DIREITA; indo para a esquerda espelha scale.x.

import { WORLD_EXT } from './camera.js';

const TAU = Math.PI * 2;

// Silhuetas (plano fundo-distante, factor 0.50)
const SIL = Object.freeze({
  slots: 2,
  xFrom: WORLD_EXT.left - 500,
  xTo: WORLD_EXT.right + 500,
  yMin: 460,
  yMax: 940,
  waitMin: 9, waitMax: 22,     // s de espera entre aparições (por slot)
  firstWaitMax: 8,             // a 1ª aparição vem mais cedo
  alpha: [0.32, 0.5],
  kinds: {
    // width: largura no mundo (px); speed px/s; bob: amplitude/frequência da onda vertical;
    // beat: batida de asa/nadadeira (variação de scale.y); tilt: quanto inclina na curva
    manta:     { width: [210, 300], speed: [55, 85],  bobAmp: [18, 34], bobFreq: [0.18, 0.30], beatAmp: 0.16, beatFreq: [0.45, 0.65], tilt: 0.8 },
    turtle:    { width: [110, 160], speed: [35, 55],  bobAmp: [10, 22], bobFreq: [0.15, 0.25], beatAmp: 0.07, beatFreq: [0.55, 0.80], tilt: 0.8 },
    shark:     { width: [240, 340], speed: [48, 72],  bobAmp: [8, 16],  bobFreq: [0.14, 0.22], beatAmp: 0.03, beatFreq: [0.30, 0.50], tilt: 0.6 },
    dolphin:   { width: [180, 250], speed: [80, 120], bobAmp: [26, 44], bobFreq: [0.25, 0.38], beatAmp: 0.04, beatFreq: [0.40, 0.60], tilt: 0.85, yMax: 720 },
    jellyfish: { width: [70, 110],  speed: [12, 24],  bobAmp: [32, 55], bobFreq: [0.12, 0.20], beatAmp: 0.14, beatFreq: [0.55, 0.75], tilt: 0.12 },
  },
});

// Cardumes (plano médio-distante, factor 0.65)
const SCHOOL = Object.freeze({
  groups: 3,
  maxFish: 24,
  xFrom: WORLD_EXT.left - 300,
  xTo: WORLD_EXT.right + 300,
  yMin: 520,
  yMax: 900,
  width: [20, 30],          // largura de cada peixe no mundo (px)
  speed: [38, 70],          // px/s do centro do grupo
  spreadX: [70, 130],       // meia-largura do grupo
  spreadY: [22, 40],        // meia-altura do grupo
  bobAmp: [6, 14],          // oscilação individual (px)
  bobFreq: [0.6, 1.1],      // Hz
  driftAmp: [10, 22],       // onda lenta do centro (px)
  alpha: [0.35, 0.55],
  restMin: 2, restMax: 7,   // s fora de cena antes de reentrar
});

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Assa uma textura "distante" (roda 1 vez no startup): reduz para maxWidth,
 * desfoca levemente e mistura com a cor da coluna d'água (fog), mantendo o alpha.
 * Sem DOM (testes em Node) devolve a textura original.
 * @returns {PIXI.Texture}
 */
export function bakeDistantTexture(texture, { maxWidth = 192, blurPx = 3, fogColor = '#0a5f7d', fogMix = 0.45 } = {}) {
  const { Texture } = globalThis.PIXI;
  const source = texture?.source?.resource ?? texture?.baseTexture?.resource?.source;
  if (!texture || !source || typeof document === 'undefined') return texture;

  const frame = texture.frame ?? { x: 0, y: 0, width: texture.width, height: texture.height };
  const scale = Math.min(1, maxWidth / frame.width);
  const w = Math.max(1, Math.round(frame.width * scale));
  const h = Math.max(1, Math.round(frame.height * scale));
  const pad = Math.ceil(Math.max(0, blurPx) * 2); // borda para o desfoque não cortar
  const canvas = document.createElement('canvas');
  canvas.width = w + pad * 2;
  canvas.height = h + pad * 2;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const draw = (dx, dy, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(source, frame.x, frame.y, frame.width, frame.height, pad + dx, pad + dy, w, h);
  };

  if (blurPx > 0 && 'filter' in ctx && supportsCanvasFilter(ctx)) {
    ctx.filter = `blur(${blurPx}px)`;
    draw(0, 0, 1);
    ctx.filter = 'none';
  } else if (blurPx > 0) {
    // Fallback (Safari antigo sem ctx.filter): pilha de cópias deslocadas = desfoque de caixa barato
    draw(0, 0, 1);
    const r = blurPx * 0.6;
    const taps = 8;
    for (let i = 0; i < taps; i++) {
      const a = (i / taps) * TAU;
      draw(Math.cos(a) * r, Math.sin(a) * r, 0.22);
    }
  } else {
    draw(0, 0, 1);
  }
  ctx.globalAlpha = 1;

  // Fog: cor da água por cima, só onde há pixel (source-atop preserva o alpha)
  if (fogMix > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = Math.min(1, fogMix);
    ctx.fillStyle = fogColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  return Texture.from(canvas);
}

// iOS Safari < 18 expõe "filter" mas ignora; testa num canvas 4x4.
let filterOk = null;
function supportsCanvasFilter(ctx) {
  if (filterOk !== null) return filterOk;
  ctx.filter = 'blur(1px)';
  filterOk = ctx.filter === 'blur(1px)';
  ctx.filter = 'none';
  return filterOk;
}

/**
 * Vida distante em 2 planos. farNode: plano 0.50 (silhuetas); midNode: plano 0.65 (cardumes).
 * textures: { manta, turtle, schoolFish } — qualquer uma pode ser null (o recurso só não aparece).
 * Passe texturas já assadas por bakeDistantTexture.
 */
export class DistantLifeLayer {
  constructor({ farNode = null, midNode = null, textures = {}, random = Math.random } = {}) {
    const { Sprite } = globalThis.PIXI;
    this.random = random;
    this.time = 0;
    this.silhouettes = [];
    this.groups = [];
    this.fish = [];

    // --- Silhuetas: pool fixo de 2 slots ---
    const kinds = [];
    for (const k of ['manta', 'turtle', 'shark', 'dolphin', 'jellyfish']) {
      if (textures[k]) kinds.push(k);
    }
    this.kinds = kinds;
    if (farNode && kinds.length) {
      for (let i = 0; i < SIL.slots; i++) {
        const sprite = new Sprite(textures[kinds[0]]);
        sprite.anchor.set(0.5);
        sprite.visible = false;
        farNode.addChild(sprite);
        this.silhouettes.push({
          sprite, textures, active: false,
          wait: this.#r(1, SIL.firstWaitMax) + i * 6, // slots desencontrados
          kind: kinds[0], x: 0, baseY: 0, dir: 1, speed: 0,
          bobAmp: 0, bobW: 0, beatAmp: 0, beatW: 0, tilt: 0.8, phase: 0, sx: 1, sy: 1,
        });
      }
    }

    // --- Cardumes: 2 a 3 grupos, total <= 24 ---
    if (midNode && textures.schoolFish) {
      const tex = textures.schoolFish;
      const nGroups = SCHOOL.groups;
      let left = SCHOOL.maxFish;
      for (let g = 0; g < nGroups; g++) {
        const count = Math.min(left, Math.round(this.#r(6, SCHOOL.maxFish / nGroups)));
        left -= count;
        const group = {
          first: this.fish.length, count,
          active: false, rest: 0,
          cx: 0, cy: 0, dir: 1, speed: 0, spreadX: 0, spreadY: 0,
          driftAmp: 0, driftW: 0, driftPhase: 0, alpha: 1,
        };
        for (let k = 0; k < count; k++) {
          const sprite = new Sprite(tex);
          sprite.anchor.set(0.5);
          sprite.visible = false;
          midNode.addChild(sprite);
          this.fish.push({ sprite, ox: 0, oy: 0, bobAmp: 0, bobW: 0, phase: 0, s: 1, lag: 0 });
        }
        this.groups.push(group);
        // espalha os grupos pela cena já no início (sem "entrada" de todos ao mesmo tempo)
        this.#spawnGroup(group, this.#r(SCHOOL.xFrom, SCHOOL.xTo));
      }
      this.schoolTexWidth = tex.width || 1;
    }
  }

  #r(min, max) {
    return min + this.random() * (max - min);
  }

  #spawnSilhouette(s) {
    const kind = this.kinds[(this.random() * this.kinds.length) | 0];
    const cfg = SIL.kinds[kind];
    const tex = s.textures[kind];
    s.kind = kind;
    s.sprite.texture = tex;
    s.dir = this.random() < 0.5 ? 1 : -1;
    s.x = s.dir > 0 ? SIL.xFrom : SIL.xTo;
    s.baseY = this.#r(SIL.yMin + cfg.bobAmp[1], (cfg.yMax ?? SIL.yMax) - cfg.bobAmp[1]);
    s.speed = this.#r(cfg.speed[0], cfg.speed[1]);
    s.bobAmp = this.#r(cfg.bobAmp[0], cfg.bobAmp[1]);
    s.bobW = this.#r(cfg.bobFreq[0], cfg.bobFreq[1]) * TAU;
    s.beatAmp = cfg.beatAmp;
    s.beatW = this.#r(cfg.beatFreq[0], cfg.beatFreq[1]) * TAU;
    s.tilt = cfg.tilt ?? 0.8;
    s.phase = this.random() * TAU;
    const scale = this.#r(cfg.width[0], cfg.width[1]) / (tex.width || 1);
    s.sx = scale;
    s.sy = scale;
    s.sprite.alpha = this.#r(SIL.alpha[0], SIL.alpha[1]);
    s.active = true;
    s.sprite.visible = true;
  }

  #spawnGroup(group, startX) {
    group.dir = this.random() < 0.5 ? 1 : -1;
    group.speed = this.#r(SCHOOL.speed[0], SCHOOL.speed[1]);
    group.spreadX = this.#r(SCHOOL.spreadX[0], SCHOOL.spreadX[1]);
    group.spreadY = this.#r(SCHOOL.spreadY[0], SCHOOL.spreadY[1]);
    group.cx = startX ?? (group.dir > 0 ? SCHOOL.xFrom : SCHOOL.xTo);
    group.cy = this.#r(SCHOOL.yMin + group.spreadY, SCHOOL.yMax - group.spreadY);
    group.driftAmp = this.#r(SCHOOL.driftAmp[0], SCHOOL.driftAmp[1]);
    group.driftW = this.#r(0.12, 0.25) * TAU;
    group.driftPhase = this.random() * TAU;
    group.alpha = this.#r(SCHOOL.alpha[0], SCHOOL.alpha[1]);
    group.active = true;
    const texW = this.schoolTexWidth || this.fish[group.first]?.sprite.texture.width || 1;
    for (let k = 0; k < group.count; k++) {
      const f = this.fish[group.first + k];
      f.ox = this.#r(-group.spreadX, group.spreadX);
      f.oy = this.#r(-group.spreadY, group.spreadY);
      f.bobAmp = this.#r(SCHOOL.bobAmp[0], SCHOOL.bobAmp[1]);
      f.bobW = this.#r(SCHOOL.bobFreq[0], SCHOOL.bobFreq[1]) * TAU;
      f.phase = this.random() * TAU;
      f.s = this.#r(SCHOOL.width[0], SCHOOL.width[1]) / texW;
      f.lag = this.#r(0.85, 1.15); // cada peixe com ritmo um pouco diferente
      f.sprite.alpha = group.alpha * this.#r(0.8, 1);
      f.sprite.visible = true;
    }
  }

  update(dt) {
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1; // aba voltando do background: não teletransporta
    const t = (this.time += dt);

    // --- Silhuetas ---
    for (let i = 0; i < this.silhouettes.length; i++) {
      const s = this.silhouettes[i];
      if (!s.active) {
        s.wait -= dt;
        if (s.wait <= 0) this.#spawnSilhouette(s);
        else continue;
      }
      s.x += s.dir * s.speed * dt;
      const a = s.bobW * t + s.phase;
      const vy = s.bobAmp * s.bobW * Math.cos(a); // derivada da onda => inclinação
      const sp = s.sprite;
      sp.x = s.x;
      sp.y = s.baseY + s.bobAmp * Math.sin(a);
      sp.rotation = s.dir * Math.atan(vy / s.speed) * s.tilt;
      sp.scale.x = s.sx * s.dir;
      sp.scale.y = s.sy * (1 + s.beatAmp * Math.sin(s.beatW * t + s.phase));
      if ((s.dir > 0 && s.x > SIL.xTo) || (s.dir < 0 && s.x < SIL.xFrom)) {
        s.active = false;
        sp.visible = false;
        s.wait = this.#r(SIL.waitMin, SIL.waitMax);
      }
    }

    // --- Cardumes ---
    for (let g = 0; g < this.groups.length; g++) {
      const group = this.groups[g];
      if (!group.active) {
        group.rest -= dt;
        if (group.rest <= 0) this.#spawnGroup(group);
        continue;
      }
      group.cx += group.dir * group.speed * dt;
      const cy = group.cy + group.driftAmp * Math.sin(group.driftW * t + group.driftPhase);
      const tail = group.spreadX + 40;
      let gone = (group.dir > 0 && group.cx - tail > SCHOOL.xTo) || (group.dir < 0 && group.cx + tail < SCHOOL.xFrom);
      for (let k = 0; k < group.count; k++) {
        const f = this.fish[group.first + k];
        const sp = f.sprite;
        if (gone) { sp.visible = false; continue; }
        const a = f.bobW * f.lag * t + f.phase;
        // offset "respira" devagar, o grupo não parece uma placa rígida
        sp.x = group.cx + f.ox + Math.sin(a * 0.37) * 8;
        sp.y = cy + f.oy + f.bobAmp * Math.sin(a);
        sp.rotation = group.dir * Math.atan((f.bobAmp * f.bobW * Math.cos(a)) / group.speed) * 0.6;
        sp.scale.x = f.s * group.dir;
        sp.scale.y = f.s * (1 + 0.08 * Math.sin(a * 3.1));
      }
      if (gone) {
        group.active = false;
        group.rest = this.#r(SCHOOL.restMin, SCHOOL.restMax);
      }
    }
  }

  /** Esconde tudo (ex.: menu) sem destruir o pool. */
  setVisible(on) {
    for (const s of this.silhouettes) s.sprite.visible = on && s.active;
    for (const g of this.groups) {
      for (let k = 0; k < g.count; k++) this.fish[g.first + k].sprite.visible = on && g.active;
    }
  }
}
