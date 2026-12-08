// Ritmo do jerk por isca. Sem dependências.
// O marcador sobe a partir do último jerk (ou da entrada na água) e REINICIA a cada jerk.
// O verde é o intervalo ideal (em segundos) até o PRÓXIMO jerk, definido por isca; um padrão
// pode ter vários passos (ex.: 2 jerks curtos + queda longa) e se repete em ciclo.
// O jogador é livre: jerk fora do verde só zera a sequência de acertos (sem punição).

export const RHYTHM = Object.freeze({
  maxCombo: 4,
  bonusPerHit: 0.25, // cada acerto em sequência soma 25% de atração
  historySize: 6,
});

// span = segundos que o marcador leva para ir de 0 a 100% da barra.
// steps = janela ideal [de, até] em segundos desde o jerk anterior, em ciclo.
export const RHYTHM_PROFILES = Object.freeze({
  'jig-1': { name: 'Micro Dart', span: 2.0, steps: [[0.9, 1.4]], label: 'jerk curto, queda curta' },
  'jig-2': { name: 'Compact Bullet', span: 2.6, steps: [[0.5, 0.9], [0.5, 0.9], [1.6, 2.2]], label: '2 jerks + queda' },
  'jig-3': { name: 'Slow Flutter', span: 3.4, steps: [[2.0, 2.9]], label: 'queda longa, 1 jerk' },
  'jig-4': { name: 'Sardine Long', span: 3.0, steps: [[0.9, 1.4], [1.9, 2.6]], label: 'jerk, jerk, queda' },
  'jig-5': { name: 'Skipper Pencil', span: 1.4, steps: [[0.55, 0.9]], label: 'ritmo curto e constante' },
});

const DEFAULT_PROFILE = 'jig-3';

export class Rhythm {
  constructor(profileId = DEFAULT_PROFILE, cfg = RHYTHM) {
    this.cfg = cfg;
    this.setProfile(profileId);
  }

  setProfile(id) {
    this.profileId = RHYTHM_PROFILES[id] ? id : DEFAULT_PROFILE;
    this.profile = RHYTHM_PROFILES[this.profileId];
    this.reset();
  }

  reset() {
    this.t = 0;      // s desde o último jerk
    this.step = 0;   // passo atual do padrão
    this.combo = 0;
    this.history = []; // true = acerto, false = erro (mais recente por último)
  }

  /** Reinicia o relógio e o padrão (ao entrar na água), mantendo a sequência de acertos. */
  restartClock() {
    this.t = 0;
    this.step = 0;
  }

  update(dt) {
    this.t += dt;
  }

  /** Janela ideal do passo atual, em segundos. */
  get window() {
    return this.profile.steps[this.step % this.profile.steps.length];
  }

  /** Verde da barra como fração [0..1]. */
  get sweet() {
    const [a, b] = this.window;
    return [Math.min(1, a / this.profile.span), Math.min(1, b / this.profile.span)];
  }

  /** Verde do PRÓXIMO passo (fração), ou null se o padrão tem um passo só. */
  get nextSweet() {
    const st = this.profile.steps;
    if (st.length < 2) return null;
    const [a, b] = st[(this.step + 1) % st.length];
    return [Math.min(1, a / this.profile.span), Math.min(1, b / this.profile.span)];
  }

  /** Posição do marcador (0..1); trava no topo se o jogador demorar demais. */
  get phase() {
    return Math.min(1, this.t / this.profile.span);
  }

  /** Passos do padrão (para o indicador "2 jerks + queda"): { index, total }. */
  get patternInfo() {
    return { index: this.step % this.profile.steps.length, total: this.profile.steps.length, label: this.profile.label };
  }

  isInSweet(t = this.t) {
    const [a, b] = this.window;
    return t >= a && t <= b;
  }

  /** Registra um jerk, reinicia o marcador e avança o padrão. Retorna { hit, combo, timing }. */
  press() {
    const [a] = this.window;
    const hit = this.isInSweet();
    const timing = hit ? 'ok' : (this.t < a ? 'cedo' : 'tarde');
    this.combo = hit ? Math.min(this.cfg.maxCombo, this.combo + 1) : 0;
    this.history.push(hit);
    if (this.history.length > this.cfg.historySize) this.history.shift();
    this.step = (this.step + 1) % this.profile.steps.length;
    this.t = 0;
    return { hit, combo: this.combo, timing };
  }

  /** Multiplicador de atração dos peixes (1 = sem bônus). */
  get appeal() {
    return 1 + this.cfg.bonusPerHit * this.combo;
  }
}
