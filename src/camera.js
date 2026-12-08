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

// Lerp independente de frame rate (mesma sensação a 30, 60 ou 120 FPS).
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class Camera25D {
  constructor({ followRate = 4.5, zoomRate = 2.2, lookAhead = 0.08 } = {}) {
    this.followRate = followRate;
    this.zoomRate = zoomRate;
    this.lookAhead = lookAhead; // segundos de antecipação pela velocidade
    this.x = WORLD.width / 2;
    this.y = WORLD.height / 2;
    this.zoom = 1;
    this.viewWidth = WORLD.width;
    this.viewHeight = WORLD.height;
    this.layers = [];
  }

  /** factor: 0 = preso à tela, 1 = anda junto com o mundo. */
  addLayer(node, factor) {
    this.layers.push({ node, factor: clamp(factor, 0, 1) });
  }

  resize(width, height) {
    this.viewWidth = width;
    this.viewHeight = height;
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
    const shot = SHOTS[target.state] ?? SHOTS.IDLE;
    this.zoom = Math.max(this.minZoom, damp(this.zoom, shot.zoom, this.zoomRate, dt));

    const tx = finite(target.x, this.x) + finite(target.vx, 0) * this.lookAhead;
    const ty = finite(target.y, this.y) + finite(target.vy, 0) * this.lookAhead;
    this.x = damp(this.x, tx, this.followRate, dt);
    this.y = damp(this.y, ty + (WORLD.waterY - ty) * shot.horizon, this.followRate, dt);
    this.#clampToWorld();
  }

  /** Salta direto para o alvo (início do jogo). */
  snap(target) {
    const shot = SHOTS[target.state] ?? SHOTS.IDLE;
    this.zoom = Math.max(this.minZoom, shot.zoom);
    this.x = target.x;
    this.y = target.y + (WORLD.waterY - target.y) * shot.horizon;
    this.#clampToWorld();
  }

  apply(world) {
    const s = this.scale;
    world.scale.set(s);
    world.position.set(this.viewWidth / 2 - this.x * s, this.viewHeight / 2 - this.y * s);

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
    const halfH = this.viewHeight / (2 * this.scale);
    this.x = clampAxis(this.x, halfW, 0, WORLD.width, WORLD_EXT.left, WORLD_EXT.right);
    this.y = clampAxis(this.y, halfH, 0, WORLD.height, WORLD_EXT.top, WORLD_EXT.bottom);
  }
}
