// Câmera 2.5D: segue o jig com lerp, zoom por estado, parallax horizontal
// e limites que nunca deixam aparecer nada fora do mundo lógico.

export const WORLD = Object.freeze({ width: 1920, height: 1080, waterY: 360 });

// Faixas extras que o cenário desenha além do mundo (céu acima, água abaixo e
// dos lados). A câmera só as mostra quando o zoom aberto não cabe no mundo.
export const WORLD_EXT = Object.freeze({ left: -400, right: 2320, top: -600, bottom: 1280 });

// zoom é relativo à escala "cover": 1 = o mundo cobre a tela sem sobras.
// horizon puxa o enquadramento vertical para a linha d'água (0 = só o jig).
// Zoom < 1 abre o plano além do mundo: o cenário desenha faixas extras de céu
// e água (WORLD_EXT) e a câmera nunca mostra nada fora delas.
const SHOTS = {
  IDLE:     { zoom: 0.8,  horizon: 0.75 }, // pronto p/ arremessar: costão, céu e água
  CAST:     { zoom: 0.62, horizon: 0.8 },  // panorama durante o voo do jig
  FALL:     { zoom: 1.6,  horizon: 0.0 },
  JERK:     { zoom: 1.5,  horizon: 0.0 },
  RETRIEVE: { zoom: 1.3,  horizon: 0.3 },
  FIGHT:    { zoom: 1.3,  horizon: 0.2 },
};

const IDLE_CLOSE = 1.5;
// Pacote 10: mola lenta da média do jig na queda (s) e tempo para entrar/sair desse modo.
export const CALM = Object.freeze({ follow: 1.1, blend: 0.6 }); // zoom no jig/vara antes de carregar a força

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback);
// Dentro do mundo enquanto a janela cabe nele; quando não cabe (zoom aberto),
// só pode ir até as faixas extras. Centraliza se nem estas bastarem.
function clampAxis(v, half, min, max, extMin, extMax) {
  if (half * 2 <= max - min) return clamp(v, min + half, max - half);
  const lo = extMin + half;
  const hi = extMax - half;
  return lo > hi ? (extMin + extMax) / 2 : clamp(v, lo, hi);
}

// Mola criticamente amortecida (SmoothDamp): a velocidade é contínua, então a
// câmera não dá "degrau" quando o alvo muda de repente (ex.: jig cai na água).
function smooth(state, key, target, smoothTime, dt) {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = state[key] - target;
  const temp = (state.vel[key] + omega * change) * dt;
  state.vel[key] = (state.vel[key] - omega * temp) * e;
  state[key] = target + (change + temp) * e;
}

export class Camera25D {
  constructor({ followTime = 0.3, zoomTime = 1.1, lookAhead = 0.08 } = {}) {
    this.followTime = followTime; // s para alcançar o alvo (mola)
    this.zoomTime = zoomTime;
    this.lookAhead = lookAhead; // segundos de antecipação pela velocidade
    this.x = WORLD.width / 2;
    this.y = WORLD.height / 2;
    this.zoom = 1;
    this.viewWidth = WORLD.width;
    this.viewHeight = WORLD.height;
    this.layers = [];
    this.power = 0;       // força do arremesso (0..1): começa no jig e abre até o panorama
    this.insetBottom = 0; // px da base da tela reservados aos botões
    this.horizon = SHOTS.IDLE.horizon;
    this.vel = { zoom: 0, x: 0, y: 0, horizon: 0, leadX: 0, leadY: 0 };
    this.leadX = 0; // antecipação suavizada (A13a: a velocidade do jig cai de repente no splash)
    this.leadY = 0;
    this.leadTime = 0.35;
    // Pacote 10: na queda a câmera segue a posição MÉDIA do jig no eixo x (mola lenta), para o
    // balanço lateral (hira-hira do Slow Jig) aparecer na tela em vez de ser seguido e sumir.
    this.steadyX = this.x;
    this.calm = 0; // 0 = segue o jig; 1 = segue a média
    this.vel.steadyX = 0;
    this.vel.calm = 0;
  }

  /** factor: 0 = preso à tela, 1 = anda junto com o mundo. */
  addLayer(node, factor) {
    this.layers.push({ node, factor: clamp(factor, 0, 1) });
  }

  resize(width, height) {
    this.viewWidth = width;
    this.viewHeight = height;
  }

  /** Altura útil da tela (acima dos botões). */
  get usableHeight() {
    return Math.max(1, this.viewHeight - this.insetBottom);
  }

  /** Enquadramento do estado; em IDLE o zoom abre com a força do arremesso. */
  shotFor(target) {
    const shot = SHOTS[target.state] ?? SHOTS.IDLE;
    if ((target.state ?? 'IDLE') !== 'IDLE') return shot;
    const p = clamp(this.power, 0, 1);
    return { ...shot, zoom: IDLE_CLOSE + (shot.zoom - IDLE_CLOSE) * p };
  }

  /** Menor zoom que ainda cabe dentro do mundo + faixas extras. */
  get minZoom() {
    const cover = Math.max(this.viewWidth / WORLD.width, this.viewHeight / WORLD.height);
    const need = Math.max(
      this.viewWidth / (WORLD_EXT.right - WORLD_EXT.left),
      this.viewHeight / (WORLD_EXT.bottom - WORLD_EXT.top),
    );
    return cover > 0 ? need / cover : 1;
  }

  /** Pixels de tela por unidade do mundo. */
  get scale() {
    const cover = Math.max(this.viewWidth / WORLD.width, this.viewHeight / WORLD.height);
    return cover * this.zoom;
  }

  /** target: { x, y, vx, vy, state } (o próprio JigPhysics serve). */
  update(dt, target) {
    const shot = this.shotFor(target);
    dt = Math.min(dt, 0.05);
    // zoom e enquadramento seguem molas: transições longas e sem quebra
    smooth(this, 'zoom', shot.zoom, this.zoomTime, dt);
    smooth(this, 'horizon', shot.horizon, this.zoomTime * 0.7, dt);
    this.zoom = Math.max(this.minZoom, finite(this.zoom, 1));

    smooth(this, 'leadX', finite(target.vx, 0) * this.lookAhead, this.leadTime, dt);
    smooth(this, 'leadY', finite(target.vy, 0) * this.lookAhead, this.leadTime, dt);
    this.leadX = finite(this.leadX, 0);
    this.leadY = finite(this.leadY, 0);
    const calmWant = target.state === 'FALL' ? 1 : 0;
    smooth(this, 'calm', calmWant, CALM.blend, dt);
    smooth(this, 'steadyX', finite(target.x, this.x), CALM.follow, dt);
    this.steadyX = finite(this.steadyX, this.x);
    const fx = finite(target.x, this.x) + this.leadX;
    const tx = fx + (this.steadyX - fx) * clamp(this.calm, 0, 1);
    const ty = finite(target.y, this.y) + this.leadY;
    smooth(this, 'x', tx, this.followTime, dt);
    smooth(this, 'y', ty + (WORLD.waterY - ty) * this.horizon, this.followTime, dt);
    this.#clampToWorld();
  }

  /** Salta direto para o alvo (início do jogo). */
  snap(target) {
    const shot = this.shotFor(target);
    this.zoom = Math.max(this.minZoom, shot.zoom);
    this.horizon = shot.horizon;
    this.vel = { zoom: 0, x: 0, y: 0, horizon: 0, leadX: 0, leadY: 0, steadyX: 0, calm: 0 };
    this.leadX = 0;
    this.leadY = 0;
    this.steadyX = target.x;
    this.calm = 0;
    this.x = target.x;
    this.y = target.y + (WORLD.waterY - target.y) * shot.horizon;
    this.#clampToWorld();
  }

  /** Retângulo do mundo visível agora (+ margem em unidades do mundo). A14: culling dos peixes. */
  viewRect(margin = 0) {
    const s = this.scale > 0 ? this.scale : 1;
    const halfW = this.viewWidth / (2 * s);
    const halfH = this.usableHeight / (2 * s);
    return { left: this.x - halfW - margin, right: this.x + halfW + margin, top: this.y - halfH - margin, bottom: this.y + halfH + margin };
  }

  apply(world) {
    const s = this.scale;
    world.scale.set(s);
    world.position.set(this.viewWidth / 2 - this.x * s, this.usableHeight / 2 - this.y * s);

    // Parallax só no eixo X, para o horizonte continuar alinhado à água.
    // Como o deslocamento é uma fração do da câmera, não abre bordas.
    const offset = this.x - WORLD.width / 2;
    for (const { node, factor } of this.layers) node.x = offset * (1 - factor);
  }

  #clampToWorld() {
    // um NaN aqui apagaria a tela para sempre: volta ao centro
    this.zoom = Math.max(this.minZoom, finite(this.zoom, 1));
    this.x = finite(this.x, WORLD.width / 2);
    this.y = finite(this.y, WORLD.height / 2);
    if (!(this.scale > 0)) return; // canvas ainda sem tamanho
    const halfW = this.viewWidth / (2 * this.scale);
    const halfH = this.usableHeight / (2 * this.scale);
    this.x = clampAxis(this.x, halfW, 0, WORLD.width, WORLD_EXT.left, WORLD_EXT.right);
    this.y = clampAxis(this.y, halfH, 0, WORLD.height, WORLD_EXT.top, WORLD_EXT.bottom);
  }
}
