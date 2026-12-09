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
// time (opcional): segundos da transição AO ENTRAR no plano (zoom e horizonte juntos).
// FALL e JERK têm o mesmo enquadramento: o jigging alterna os dois a cada toque e
// qualquer diferença viraria um "bombeamento" de zoom.
const SHOTS = {
  IDLE:     { zoom: 0.8,  horizon: 0.75 }, // pronto p/ arremessar: costão, céu e água
  CAST:     { zoom: 0.62, horizon: 0.8 },  // panorama durante o voo do jig
  FALL:     { zoom: 1.55, horizon: 0.0, time: 1.6 }, // entrada na água: fecha devagar
  JERK:     { zoom: 1.55, horizon: 0.0, time: 1.6 },
  RETRIEVE: { zoom: 1.4,  horizon: 0.2, time: 1.4 },
  FIGHT:    { zoom: 1.3,  horizon: 0.2 },
};

const IDLE_CLOSE = 1.5; // zoom no jig/vara antes de carregar a força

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
    this.vel = { logZoom: 0, x: 0, y: 0, horizon: 0, leadX: 0, leadY: 0 };
    this.leadX = 0; // antecipação suavizada (A13a: a velocidade do jig cai de repente no splash)
    this.leadY = 0;
    this.leadTime = 0.35;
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
    // zoom e enquadramento seguem molas: transições longas e sem quebra.
    // O zoom anda em escala log (0,62→1,55 parece uniforme, sem "puxão" no começo) e o
    // horizonte usa o MESMO tempo: chegam juntos, sem o y correr na frente do zoom.
    const shotTime = shot.time ?? this.zoomTime;
    const minZoom = this.minZoom;
    this.logZoom = Math.log(Math.max(minZoom, finite(this.zoom, 1)));
    smooth(this, 'logZoom', Math.log(Math.max(minZoom, shot.zoom)), shotTime, dt);
    this.zoom = Math.max(minZoom, finite(Math.exp(this.logZoom), 1));
    if (this.zoom === minZoom && this.vel.logZoom < 0) this.vel.logZoom = 0;
    smooth(this, 'horizon', shot.horizon, shotTime, dt);

    smooth(this, 'leadX', finite(target.vx, 0) * this.lookAhead, this.leadTime, dt);
    smooth(this, 'leadY', finite(target.vy, 0) * this.lookAhead, this.leadTime, dt);
    this.leadX = finite(this.leadX, 0);
    this.leadY = finite(this.leadY, 0);
    const tx = finite(target.x, this.x) + this.leadX;
    const ty = finite(target.y, this.y) + this.leadY;
    // limite "macio": o ALVO já vem preso ao mundo, então a mola desacelera até a borda
    // em vez de bater nela; o #clampToWorld fica só como rede de segurança.
    const soft = this.#clampPoint(tx, ty + (WORLD.waterY - ty) * this.horizon);
    smooth(this, 'x', soft.x, this.followTime, dt);
    smooth(this, 'y', soft.y, this.followTime, dt);
    this.#clampToWorld();
  }

  /** Salta direto para o alvo (início do jogo). */
  snap(target) {
    const shot = this.shotFor(target);
    this.zoom = Math.max(this.minZoom, shot.zoom);
    this.horizon = shot.horizon;
    this.vel = { logZoom: 0, x: 0, y: 0, horizon: 0, leadX: 0, leadY: 0 };
    this.leadX = 0;
    this.leadY = 0;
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
    const c = this.#clampPoint(this.x, this.y);
    // bateu no limite: zera a velocidade que empurra para fora, senão a mola guarda
    // esse resto e devolve num tranco quando o zoom ou o estado mudam
    if (c.x !== this.x && Math.sign(this.vel.x) === Math.sign(this.x - c.x)) this.vel.x = 0;
    if (c.y !== this.y && Math.sign(this.vel.y) === Math.sign(this.y - c.y)) this.vel.y = 0;
    this.x = c.x;
    this.y = c.y;
  }

  #clampPoint(x, y) {
    if (!(this.scale > 0)) return { x, y }; // canvas ainda sem tamanho
    const halfW = this.viewWidth / (2 * this.scale);
    const halfH = this.usableHeight / (2 * this.scale);
    return {
      x: clampAxis(x, halfW, 0, WORLD.width, WORLD_EXT.left, WORLD_EXT.right),
      y: clampAxis(y, halfH, 0, WORLD.height, WORLD_EXT.top, WORLD_EXT.bottom),
    };
  }
}
