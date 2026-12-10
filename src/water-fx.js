// Pacote 3C — Shaders e Efeitos: parte pura (sem PIXI), testável em node.
// - WATER_LOOK: como cada luz/clima pinta a superfície, as cáusticas e os god rays.
// - FxPool: partículas de ação (bolhas, gotas, anéis, espuma, brilho) num pool fixo, sem alocar por frame.
// - Presets: entrada do jig, ataque, fisgada, salto e reentrada do peixe.
// - FxGovernor: derruba a qualidade se o FPS cair de forma sustentada (60 FPS no celular).
// - glCompileCheck: confere se um programa GLSL compila/linka (fallback seguro dos shaders).

/**
 * Por luz (chaves de LIGHT_LOOK em jigs.js):
 * spec = brilho especular da superfície, foam = espuma na crista, wave = amplitude das ondas,
 * caustic = força das cáusticas, causticColor = cor (rgb 0–1), rayFloor = mínimo dos god rays
 * (a noite não tem raio de sol, mas fica um luar fraco), rayColor = tint dos raios, glint = cor do brilho.
 */
export const WATER_LOOK = Object.freeze({
  sol: Object.freeze({ spec: 1.0, foam: 0.55, wave: 1.0, caustic: 1.0, causticColor: [1.0, 0.97, 0.84], rayFloor: 0, rayColor: 0xfff8e4, glint: [1.0, 0.98, 0.9] }),
  golden: Object.freeze({ spec: 0.85, foam: 0.5, wave: 1.0, caustic: 0.8, causticColor: [1.0, 0.8, 0.52], rayFloor: 0, rayColor: 0xffdcaa, glint: [1.0, 0.85, 0.6] }),
  nublado: Object.freeze({ spec: 0.22, foam: 0.42, wave: 1.15, caustic: 0.22, causticColor: [0.78, 0.86, 0.9], rayFloor: 0, rayColor: 0xd8e6ec, glint: [0.85, 0.92, 0.95] }),
  noite: Object.freeze({ spec: 0.35, foam: 0.28, wave: 0.85, caustic: 0.07, causticColor: [0.55, 0.72, 1.0], rayFloor: 0.22, rayColor: 0x9db6ff, glint: [0.7, 0.82, 1.0] }),
});
export const DEFAULT_WATER_LOOK = 'golden';

export function waterLook(light) {
  return WATER_LOOK[light] ?? WATER_LOOK[DEFAULT_WATER_LOOK];
}

// ---------- partículas de ação ----------

export const FX = Object.freeze({ BUBBLE: 0, DROP: 1, RING: 2, FOAM: 3, SPARK: 4 });
const GRAVITY = 900;

/** Pool de tamanho fixo: emitir com o pool cheio só descarta a partícula nova (nunca cresce). */
export class FxPool {
  constructor(max = 160) {
    this.max = max;
    this.items = Array.from({ length: max }, () => ({
      alive: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, r: 1, vr: 0, age: 0, life: 1, phase: 0, alpha: 1,
    }));
    this.count = 0;
  }

  emit(kind, x, y, { vx = 0, vy = 0, r = 2, vr = 0, life = 1, phase = 0 } = {}) {
    if (this.count >= this.max) return null;
    const p = this.items.find((it) => !it.alive);
    Object.assign(p, { alive: true, kind, x, y, vx, vy, r, vr, age: 0, life, phase, alpha: 1 });
    this.count++;
    return p;
  }

  kill(p) {
    if (!p.alive) return;
    p.alive = false;
    this.count--;
  }

  clear() {
    for (const p of this.items) p.alive = false;
    this.count = 0;
  }

  /** Avança todas as partículas. waterY = linha d'água; t = relógio (ondulação das bolhas). */
  step(dt, waterY, t = 0) {
    for (const p of this.items) {
      if (!p.alive) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { this.kill(p); continue; }
      switch (p.kind) {
        case FX.BUBBLE: {
          p.vy += (-70 - p.vy) * Math.min(1, dt * 2.5); // empuxo: tende a subir a ~70 px/s
          p.vx *= 1 - Math.min(1, dt * 3);
          p.x += (p.vx + Math.sin(t * 7 + p.phase) * 14) * dt;
          p.y += p.vy * dt;
          p.alpha = Math.min(1, p.age * 8) * (1 - k * k);
          if (p.y <= waterY + 2) this.kill(p); // estoura na superfície
          break;
        }
        case FX.DROP: {
          p.vy += GRAVITY * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha = 0.9;
          if (p.vy > 0 && p.y > waterY) {
            this.kill(p);
            if (p.r > 3.2) this.emit(FX.FOAM, p.x, waterY, { vx: p.vx * 0.1, r: p.r * 1.6, life: 0.7 });
          }
          break;
        }
        case FX.RING:
        case FX.SPARK:
          p.r += p.vr * dt;
          p.alpha = (1 - k) * (1 - k);
          break;
        case FX.FOAM:
          p.x += p.vx * dt;
          p.vx *= 1 - Math.min(1, dt * 1.5);
          p.y = waterY;
          p.alpha = 1 - k;
          break;
        default:
          this.kill(p);
      }
    }
  }
}

const between = (rng, a, b) => a + rng() * (b - a);

/** Entrada do jig: respingo curto, anel, espuminha e um rastro de bolhas que desce com a isca. */
export function jigEntryFx(pool, x, waterY, rng = Math.random) {
  for (let i = 0; i < 12; i++) pool.emit(FX.DROP, x + between(rng, -6, 6), waterY, { vx: between(rng, -120, 120), vy: between(rng, -330, -110), r: between(rng, 2, 4.5), life: 2 });
  pool.emit(FX.RING, x, waterY, { r: 6, vr: 70, life: 0.9 });
  for (let i = 0; i < 5; i++) pool.emit(FX.FOAM, x + between(rng, -18, 18), waterY, { vx: between(rng, -30, 30), r: between(rng, 3, 6), life: between(rng, 0.8, 1.4) });
  for (let i = 0; i < 14; i++) {
    pool.emit(FX.BUBBLE, x + between(rng, -10, 10), waterY + between(rng, 8, 70), {
      vx: between(rng, -20, 20), vy: between(rng, 10, 60), r: between(rng, 1.2, 3.2), life: between(rng, 1.2, 2.4), phase: rng() * 6.28,
    });
  }
}

/** Ataque do peixe (FISGUE!): bolhas que estouram da boca, sem esconder a isca. */
export function strikeFx(pool, x, y, rng = Math.random) {
  for (let i = 0; i < 10; i++) {
    const a = rng() * Math.PI * 2;
    const s = between(rng, 40, 110);
    pool.emit(FX.BUBBLE, x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: between(rng, 1.2, 2.8), life: between(rng, 0.7, 1.3), phase: rng() * 6.28 });
  }
}

/** Fisgada: clarão rápido + anel que se abre + nuvem de bolhas (destaque visual do momento). */
export function hookFx(pool, x, y, rng = Math.random) {
  pool.emit(FX.SPARK, x, y, { r: 10, vr: 160, life: 0.35 });
  pool.emit(FX.RING, x, y, { r: 8, vr: 140, life: 0.55 });
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const s = between(rng, 60, 160);
    pool.emit(FX.BUBBLE, x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: between(rng, 1.4, 3.4), life: between(rng, 0.9, 1.6), phase: rng() * 6.28 });
  }
}

/** Saída do peixe no salto: coluna de gotas, anéis e espuma. size ~ 1 (peixe médio). */
export function jumpFx(pool, x, waterY, size = 1, rng = Math.random) {
  const n = Math.round(16 * size);
  for (let i = 0; i < n; i++) pool.emit(FX.DROP, x + between(rng, -14, 14), waterY, { vx: between(rng, -150, 150), vy: between(rng, -460, -180), r: between(rng, 2, 5), life: 2 });
  pool.emit(FX.RING, x, waterY, { r: 10, vr: 90, life: 1.1 });
  pool.emit(FX.RING, x, waterY, { r: 4, vr: 55, life: 1.4 });
  for (let i = 0; i < 8; i++) pool.emit(FX.FOAM, x + between(rng, -30, 30), waterY, { vx: between(rng, -50, 50), r: between(rng, 4, 8), life: between(rng, 1, 1.8) });
  for (let i = 0; i < 8; i++) pool.emit(FX.BUBBLE, x + between(rng, -16, 16), waterY + between(rng, 6, 40), { vx: between(rng, -30, 30), vy: between(rng, -10, 40), r: between(rng, 1.4, 3), life: between(rng, 0.8, 1.6), phase: rng() * 6.28 });
}

/** Reentrada do peixe (cai de volta): respingo maior, espuma larga e bolhas que afundam com ele. */
export function reentryFx(pool, x, waterY, size = 1, rng = Math.random) {
  const n = Math.round(20 * size);
  for (let i = 0; i < n; i++) pool.emit(FX.DROP, x + between(rng, -18, 18), waterY, { vx: between(rng, -190, 190), vy: between(rng, -380, -140), r: between(rng, 2.2, 5.5), life: 2 });
  pool.emit(FX.RING, x, waterY, { r: 12, vr: 110, life: 1.2 });
  pool.emit(FX.RING, x, waterY, { r: 6, vr: 60, life: 1.6 });
  for (let i = 0; i < 10; i++) pool.emit(FX.FOAM, x + between(rng, -40, 40), waterY, { vx: between(rng, -60, 60), r: between(rng, 4, 9), life: between(rng, 1.2, 2) });
  for (let i = 0; i < 18; i++) pool.emit(FX.BUBBLE, x + between(rng, -20, 20), waterY + between(rng, 10, 90), { vx: between(rng, -40, 40), vy: between(rng, 30, 110), r: between(rng, 1.4, 3.6), life: between(rng, 1.2, 2.2), phase: rng() * 6.28 });
}

// ---------- qualidade adaptativa ----------

/**
 * Tiers: 2 = tudo; 1 = sem cáusticas; 0 = sem cáusticas, sem brilho especular e menos partículas.
 * Desce um tier quando a média de frame fica acima de `slowMs` por `holdS` segundos seguidos.
 * Nunca sobe sozinho (evita piscar efeito liga/desliga); start define o tier inicial (?fx=baixo).
 */
export class FxGovernor {
  constructor({ start = 2, slowMs = 1000 / 48, holdS = 3 } = {}) {
    this.tier = start;
    this.slowMs = slowMs;
    this.holdS = holdS;
    this.avgMs = 1000 / 60;
    this.slowFor = 0;
  }

  /** dt em segundos (0 = pausado, ignorado). Retorna true quando o tier mudou. */
  update(dt) {
    if (!(dt > 0) || this.tier === 0) return false;
    this.avgMs += (dt * 1000 - this.avgMs) * Math.min(1, dt * 2);
    this.slowFor = this.avgMs > this.slowMs ? this.slowFor + dt : 0;
    if (this.slowFor < this.holdS) return false;
    this.tier--;
    this.slowFor = 0;
    this.avgMs = 1000 / 60;
    return true;
  }
}

/** Tier inicial pela URL: ?fx=0|baixo → 0, ?fx=1|medio → 1, senão 2. */
export function fxTierFromQuery(search = '') {
  const v = new URLSearchParams(search).get('fx');
  if (v === '0' || v === 'baixo' || v === 'off') return 0;
  if (v === '1' || v === 'medio' || v === 'médio') return 1;
  return 2;
}

// ---------- fallback dos shaders ----------

/**
 * Compila e linka vertex+fragment num contexto WebGL. Retorna { ok, log }.
 * Sem gl (WebGPU/canvas) ou com qualquer exceção, ok = false: quem chama desliga o shader.
 */
export function glCompileCheck(gl, vertex, fragment) {
  if (!gl || !vertex || !fragment) return { ok: false, log: 'sem WebGL' };
  const made = [];
  try {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      made.push(() => gl.deleteShader(s));
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'compile');
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    const prog = gl.createProgram();
    made.push(() => gl.deleteProgram(prog));
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    return { ok: true, log: '' };
  } catch (err) {
    return { ok: false, log: String(err?.message ?? err) };
  } finally {
    for (const del of made) { try { del(); } catch { /* contexto perdido */ } }
  }
}
