// Física e máquina de estados do metal jig. Não depende do PixiJS.
//
//   IDLE --action--> CAST --toca a água--> FALL <--> JERK
//                                           |         |
//                                           +--> RETRIEVE --chega à vara--> IDLE
//
// Ângulo: 0 = jig deitado com a cabeça (onde vai a linha) virada para a
// esquerda; positivo = cabeça sobe.

import { WORLD } from './camera.js';
import { MODELS, DEFAULT_MODEL, DEFAULT_LIGHT, modelOf, colorAppeal } from './jigs.js';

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
  snagFillBottom: 0.3,    // /s parado no fundo (enrosco em ~3,3 s)
  snagFillDrag: 0.5,      // /s recolhendo arrastado no fundo
  snagFree: 0.55,         // um jerk bem dado alivia isto do medidor
  autoRetrieveX: 560,     // chegou perto do costão: recolhe sozinho
  entryTime: 0.3,         // s de frenagem na entrada da água (A13a: sem degrau de velocidade)
  entryDrag: 16,          // 1/s: quão rápido a água freia o jig nessa janela
  floorY: 1030,
  ceilingY: WORLD.waterY + 25,
};

// Perfis por MODELO de isca, gerados de src/jigs.js (a cor não muda a física).
//   sinkSpeed   velocidade média de queda (px/s)
//   flutterWidth/flutterSpeed  amplitude (px) e frequência (rad/s) do balanço lateral
//   leaf        0..1 quanto a queda acelera no meio do balanço e freia na virada
//   tilt        inclinação máxima (rad) acompanhando o balanço
//   jerkVx/Vy/Time  dardo no jerk
//   settle      0..1 amplitude do balanço logo após o jerk (cresce até 1 na queda)
//   retrieveSpeed/Wobble/Freq/Sway  recolhimento: velocidade, inclinação que ondula, frequência, balanço lateral
//   retrieveRise  opcional: nado horizontal subindo de leve (px de subida por px andado) até autoRetrieveX;
//                 null = recolhimento antigo (diagonal direto à superfície junto ao costão)
//   castTarget  alcance do arremesso (px)
export const JIG_PROFILES = Object.freeze(Object.fromEntries(Object.values(MODELS).map((m) => [m.id, Object.freeze({
  ...m.fall,
  jerkVx: m.jerk.vx, jerkVy: m.jerk.vy, jerkTime: m.jerk.time,
  retrieveSpeed: m.retrieve.speed, retrieveWobble: m.retrieve.wobble, retrieveFreq: m.retrieve.freq, retrieveSway: m.retrieve.sway,
  retrieveRise: m.retrieve.rise ?? null,
  castTarget: m.cast,
  rollFall: m.roll?.fall ?? 0, rollRetrieve: m.roll?.retrieve ?? 0,
})])));

const smoothstep = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const approach = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class JigPhysics {
  /** onEvent(nome, jig): 'cast', 'splash', 'jerk', 'bottom', 'landed' */
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.snagEnabled = false; // costão: o fundo prende; praia (areia): não
    this.appeal = 1; // multiplicador de atração (ritmo do jerk), lido por fish-ai
    this.light = DEFAULT_LIGHT; // luz do cenário: muda a atração da cor
    this.setProfile(DEFAULT_MODEL);
    this.reset();
  }

  /** Troca o comportamento: aceita id de modelo ('slow') ou de isca ('isca2-3'). */
  setProfile(id) {
    const m = modelOf(id);
    this.profileId = m.id;
    this.p = { ...TUNING, ...JIG_PROFILES[m.id] };
    this.lure = m.lure;       // atração por fase, lida por fish-ai
    this.species = m.species; // atração por espécie, lida por fish-ai
    this.lureId = id;
  }

  /** Atração da cor na luz atual (lida por fish-ai). */
  get colorAppeal() { return colorAppeal(this.lureId, this.light); }

  reset() {
    this.x = ROD_TIP.x;
    this.y = ROD_TIP.y + 40;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI / 2;
    this.onBottom = false;
    this.lifting = false;
    this.appeal = 1;
    this.phase = Math.PI / 2;
    this.swing = 1;
    this.roll = 1; // Pacote 9: 1 = isca de frente; <1 = folha girando de lado (visual)
    this.snagMeter = 0;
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
    const [min, max] = this.p.castTarget;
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
      if (this.stateTime > this.p.jerkTime * 0.5) this.queuedJerk = true;
      return;
    }
    if (this.state !== JigState.FALL) return;
    const k = strong ? TUNING.strongJerk : 1;
    if (this.onBottom) this.snagMeter = Math.max(0, this.snagMeter - TUNING.snagFree);
    this.jerkFrom = { vx: this.vx, vy: this.onBottom ? 0 : this.vy };
    this.jerkPeak = { vx: this.p.jerkVx * k, vy: this.p.jerkVy * k };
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
      // A13a: a velocidade do voo não zera num frame; a água freia o jig em ~0,3 s (ver #updateFall)
      this.vy = Math.min(this.vy, 600);
      this.phase = Math.PI / 2;
      this.swing = 1;
      this.#enter(JigState.FALL);
      this.splashing = true;
      this.onEvent('splash', this);
    }
  }

  #updateFall(dt) {
    const p = this.p;
    if (this.onBottom) {
      this.vx = this.vy = 0;
      this.angle = approach(this.angle, 0, 8, dt);
      this.#snag(dt, TUNING.snagFillBottom);
      return;
    }
    // folha seca: o balanço cresce aos poucos depois do jerk (linha frouxa)
    this.swing = approach(this.swing, 1, 1.1, dt);
    this.phase += p.flutterSpeed * dt;
    const c = Math.cos(this.phase);
    const targetVx = c * p.flutterWidth * p.flutterSpeed * this.swing;
    // desce mais rápido no meio do balanço (mergulho) e freia na virada
    const targetVy = p.sinkSpeed * (1 + p.leaf * Math.cos(2 * this.phase) * this.swing);
    // logo após o splash a água freia forte (sem degrau); depois, a queda normal
    const entry = this.splashing && this.stateTime < TUNING.entryTime;
    if (!entry) this.splashing = false;
    this.vx = approach(this.vx, targetVx, entry ? TUNING.entryDrag : 3.2, dt);
    this.vy = approach(this.vy, targetVy, entry ? TUNING.entryDrag * 0.8 : 2.6, dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle = approach(this.angle, p.tilt * c * this.swing, 5, dt);
    // Pacote 9: a folha gira de lado na virada do balanço (só visual: main.js afina a isca e dá um brilho)
    this.roll = 1 - p.rollFall * this.swing * (0.5 + 0.5 * Math.cos(2 * this.phase));

    if (this.y >= TUNING.floorY) {
      this.y = TUNING.floorY;
      this.onBottom = true;
      this.onEvent('bottom', this);
    }
    if (this.x <= TUNING.autoRetrieveX) this.startRetrieve();
  }

  #updateJerk(dt) {
    // dardo suave: entra em ~0,14 s (sem degrau), depois desacelera e vira queda
    const p = this.p;
    const t = this.stateTime;
    const s = smoothstep(t / 0.14);
    const env = t < 0.14 ? 1 : Math.exp(-TUNING.jerkDrag * (t - 0.14));
    this.vx = this.jerkFrom.vx * (1 - s) + this.jerkPeak.vx * env * s;
    this.vy = this.jerkFrom.vy * (1 - s) + this.jerkPeak.vy * env * s;
    this.x += this.vx * dt;
    this.y = Math.max(TUNING.ceilingY, this.y + this.vy * dt);
    this.angle = approach(this.angle, 0.9 * Math.min(1, this.jerkPeak.vx / p.jerkVx), 10, dt);

    if (this.x <= TUNING.autoRetrieveX) {
      this.startRetrieve();
    } else if (t >= p.jerkTime) {
      const again = this.queuedJerk;
      // mantém a inércia: a queda herda a velocidade e planeia para o lado oposto
      this.phase = this.vx < 0 ? Math.PI : 0;
      this.swing = p.settle;
      this.#enter(JigState.FALL);
      if (again) this.jerk();
    }
  }

  #snag(dt, rate) {
    if (!this.snagEnabled) return;
    this.snagMeter = Math.min(1, this.snagMeter + rate * dt);
    if (this.snagMeter >= 1) {
      this.snagMeter = 0;
      this.onEvent('snag', this);
    }
  }

  #updateRetrieve(dt) {
    // 1) sobe até a superfície junto ao costão; 2) sai da água até a vara
    // Blade Jig (retrieveRise): antes disso nada na camada, quase horizontal subindo de leve,
    // até chegar perto do costão (autoRetrieveX) ou da superfície (ceilingY)
    const rise = this.p.retrieveRise;
    const swim = !this.lifting && rise != null && this.x > TUNING.autoRetrieveX && this.y > TUNING.ceilingY;
    const goal = this.lifting ? ROD_TIP
      : swim ? { x: this.x - 1000, y: this.y - 1000 * rise } // alvo longe na direção do nado: nunca é alcançado
        : { x: 430, y: WORLD.waterY + 6 };
    const dx = goal.x - this.x;
    const dy = goal.y - this.y;
    const distance = Math.hypot(dx, dy);
    const speed = this.lifting ? TUNING.retrieveSpeed : this.p.retrieveSpeed;
    const step = speed * dt;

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
    this.vx = (dx / distance) * speed;
    this.vy = (dy / distance) * speed;
    if (!this.lifting && this.p.retrieveSway) {
      // hira-hira: balança de lado (perpendicular ao caminho) mesmo no recolhimento reto
      const sway = Math.sin(this.stateTime * this.p.retrieveFreq) * this.p.retrieveSway * Math.min(1, this.stateTime * 2);
      this.vx += (-dy / distance) * sway;
      this.vy += (dx / distance) * sway;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (!this.lifting && this.y > TUNING.floorY - 30) this.#snag(dt, TUNING.snagFillDrag);
    else this.snagMeter = Math.max(0, this.snagMeter - dt * 0.4);
    if (this.state !== JigState.RETRIEVE) return;
    this.roll = this.lifting ? 1 : 1 - this.p.rollRetrieve * (0.5 + 0.5 * Math.sin(this.stateTime * this.p.retrieveFreq * 2)) * Math.min(1, this.stateTime * 2);
    const heading = Math.atan2(-this.vy, -this.vx); // cabeça aponta para onde vai
    const target = this.lifting ? Math.PI / 2 : heading + Math.sin(this.stateTime * this.p.retrieveFreq) * this.p.retrieveWobble;
    this.angle = approach(this.angle, target, 10, dt);
  }
}
