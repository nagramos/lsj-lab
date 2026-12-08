// Física e máquina de estados do metal jig. Não depende do PixiJS.
//
//   IDLE --action--> CAST --toca a água--> FALL <--> JERK
//                                           |         |
//                                           +--> RETRIEVE --chega à vara--> IDLE
//
// Ângulo: 0 = jig deitado com a cabeça (onde vai a linha) virada para a
// esquerda; positivo = cabeça sobe.

import { WORLD } from './camera.js';

export const JigState = Object.freeze({
  IDLE: 'IDLE', CAST: 'CAST', FALL: 'FALL', JERK: 'JERK', RETRIEVE: 'RETRIEVE',
});

export const ROD_TIP = Object.freeze({ x: 300, y: 240 });

export const TUNING = {
  gravity: 1000,          // arremesso (px/s²)
  castTime: 1.3,          // duração do voo (s)
  castTarget: [1380, 1640],
  sinkSpeed: 70,          // velocidade terminal na queda (px/s)
  flutterWidth: 26,       // amplitude do balanço lateral (px)
  flutterSpeed: 3.2,      // rad/s
  jerkTime: 0.55,
  jerkVx: -200,
  jerkVy: -130,
  jerkDrag: 4,
  strongJerk: 1.35,       // multiplicador do impulso quando acerta o ritmo
  retrieveSpeed: 220,
  autoRetrieveX: 560,     // chegou perto do costão: recolhe sozinho
  floorY: 1030,
  ceilingY: WORLD.waterY + 25,
};

const approach = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class JigPhysics {
  /** onEvent(nome, jig): 'cast', 'splash', 'jerk', 'bottom', 'landed' */
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.appeal = 1; // multiplicador de atração (ritmo do jerk), lido por fish-ai
    this.reset();
  }

  reset() {
    this.x = ROD_TIP.x;
    this.y = ROD_TIP.y + 40;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI / 2;
    this.onBottom = false;
    this.lifting = false;
    this.appeal = 1;
    this.#enter(JigState.IDLE);
  }

  get speed() { return Math.hypot(this.vx, this.vy); }
  get depth() { return Math.max(0, this.y - WORLD.waterY); }

  /** Espaço no desktop: arremessa ou dá jerk. */
  action() {
    if (this.state === JigState.IDLE) this.cast();
    else this.jerk();
  }

  /** power: 0..1 (barra de força). Sem valor, sorteia dentro do alcance. */
  cast(power = Math.random()) {
    if (this.state !== JigState.IDLE) return;
    const T = TUNING.castTime;
    const [min, max] = TUNING.castTarget;
    const targetX = min + Math.min(1, Math.max(0, power)) * (max - min);
    this.onBottom = false; // sobra de uma briga no fundo não pode prender o jig
    this.lifting = false;
    this.x = ROD_TIP.x;
    this.y = ROD_TIP.y;
    this.vx = (targetX - this.x) / T;
    this.vy = (WORLD.waterY - this.y - 0.5 * TUNING.gravity * T * T) / T;
    this.#enter(JigState.CAST);
    this.onEvent('cast', this);
  }

  /** strong: jerk no ritmo certo (impulso maior + evento 'jerk' com strong). */
  jerk(strong = false) {
    if (this.state === JigState.JERK) {
      // toque no fim do jerk fica na fila, para o ritmo não "engolir" comandos
      if (this.stateTime > TUNING.jerkTime * 0.5) this.queuedJerk = true;
      return;
    }
    if (this.state !== JigState.FALL) return;
    const k = strong ? TUNING.strongJerk : 1;
    this.vx = TUNING.jerkVx * k;
    this.vy = TUNING.jerkVy * k;
    this.onBottom = false;
    this.#enter(JigState.JERK);
    this.strong = strong;
    this.onEvent('jerk', this);
  }

  startRetrieve() {
    if (this.state !== JigState.FALL && this.state !== JigState.JERK) return;
    this.onBottom = false;
    this.lifting = false;
    this.#enter(JigState.RETRIEVE);
  }

  /** Solta o recolhimento (sem efeito se já está saindo da água). */
  stopRetrieve() {
    if (this.state !== JigState.RETRIEVE || this.lifting) return;
    if (this.x <= TUNING.autoRetrieveX) return;
    this.#enter(JigState.FALL);
  }

  update(dt) {
    dt = Math.min(dt, 0.05); // aba em segundo plano não teletransporta o jig
    this.stateTime += dt;
    switch (this.state) {
      case JigState.CAST: this.#updateCast(dt); break;
      case JigState.FALL: this.#updateFall(dt); break;
      case JigState.JERK: this.#updateJerk(dt); break;
      case JigState.RETRIEVE: this.#updateRetrieve(dt); break;
    }
  }

  #enter(state) {
    this.state = state;
    this.stateTime = 0;
    this.queuedJerk = false;
  }

  #updateCast(dt) {
    // integração exata da parábola: o alcance não varia com o FPS
    this.x += this.vx * dt;
    this.y += this.vy * dt + 0.5 * TUNING.gravity * dt * dt;
    this.vy += TUNING.gravity * dt;
    this.angle = Math.atan2(this.vy, this.vx); // peso na frente, linha atrás
    if (this.vy > 0 && this.y >= WORLD.waterY) {
      this.y = WORLD.waterY;
      this.vx *= 0.12;
      this.vy *= 0.4;
      this.#enter(JigState.FALL);
      this.onEvent('splash', this);
    }
  }

  #updateFall(dt) {
    if (this.onBottom) {
      this.vx = this.vy = 0;
      this.angle = approach(this.angle, 0, 8, dt);
      return;
    }
    const phase = this.stateTime * TUNING.flutterSpeed;
    const flutterVx = Math.cos(phase) * TUNING.flutterWidth * TUNING.flutterSpeed;
    this.vx = approach(this.vx, flutterVx, 5, dt);
    this.vy = approach(this.vy, TUNING.sinkSpeed, 3, dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle = approach(this.angle, Math.sin(phase) * 0.55, 7, dt);

    if (this.y >= TUNING.floorY) {
      this.y = TUNING.floorY;
      this.onBottom = true;
      this.onEvent('bottom', this);
    }
    if (this.x <= TUNING.autoRetrieveX) this.startRetrieve();
  }

  #updateJerk(dt) {
    const drag = Math.exp(-TUNING.jerkDrag * dt);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y = Math.max(TUNING.ceilingY, this.y + this.vy * dt);
    this.angle = approach(this.angle, 0.9, 18, dt);

    if (this.x <= TUNING.autoRetrieveX) {
      this.startRetrieve();
    } else if (this.stateTime >= TUNING.jerkTime) {
      const again = this.queuedJerk;
      this.vy *= 0.3;
      this.#enter(JigState.FALL);
      if (again) this.jerk();
    }
  }

  #updateRetrieve(dt) {
    // 1) sobe até a superfície junto ao costão; 2) sai da água até a vara
    const goal = this.lifting ? ROD_TIP : { x: 430, y: WORLD.waterY + 6 };
    const dx = goal.x - this.x;
    const dy = goal.y - this.y;
    const distance = Math.hypot(dx, dy);
    const step = TUNING.retrieveSpeed * dt;

    if (distance <= step) {
      this.x = goal.x;
      this.y = goal.y;
      if (this.lifting) {
        this.reset();
        this.onEvent('landed', this);
      } else {
        this.lifting = true;
      }
      return;
    }
    this.vx = (dx / distance) * TUNING.retrieveSpeed;
    this.vy = (dy / distance) * TUNING.retrieveSpeed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const heading = Math.atan2(-this.vy, -this.vx); // cabeça aponta para onde vai
    const target = this.lifting ? Math.PI / 2 : heading + Math.sin(this.stateTime * 22) * 0.12;
    this.angle = approach(this.angle, target, 10, dt);
  }
}
