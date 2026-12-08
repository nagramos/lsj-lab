// Ritmo do jerk (sweet spot). Sem dependências: o marcador percorre a faixa a
// cada `period` segundos e o jerk é "ótimo" se for dado dentro da faixa verde.
// Errar só zera a sequência de acertos: não há fadiga nem punição no toque.

export const RHYTHM = Object.freeze({
  period: 1.5,          // 1 batida a cada 1,5 s (calmo, dá tempo de ler)
  sweet: [0.6, 0.84],   // faixa verde, larga (fração da barra)
  maxCombo: 4,
  bonusPerHit: 0.25,    // cada acerto em sequência soma 25% de atração
  historySize: 6,
});

export class Rhythm {
  constructor(cfg = RHYTHM) {
    this.cfg = cfg;
    this.reset();
  }

  reset() {
    this.t = 0;
    this.combo = 0;
    this.history = []; // true = acerto, false = erro (mais recente por último)
  }

  /** Reinicia só o relógio (ao entrar na água), mantendo a sequência. */
  restartClock() {
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
  }

  get phase() {
    const p = (this.t % this.cfg.period) / this.cfg.period;
    return p < 0 ? p + 1 : p;
  }

  isInSweet(phase = this.phase) {
    return phase >= this.cfg.sweet[0] && phase <= this.cfg.sweet[1];
  }

  /** Registra um jerk. Retorna { hit, combo }. */
  press() {
    const hit = this.isInSweet();
    this.combo = hit ? Math.min(this.cfg.maxCombo, this.combo + 1) : 0;
    const phase = this.phase;
    this.history.push(hit);
    if (this.history.length > this.cfg.historySize) this.history.shift();
    const timing = hit ? 'ok' : (phase < this.cfg.sweet[0] ? 'cedo' : 'tarde');
    return { hit, combo: this.combo, timing };
  }

  /** Multiplicador de atração dos peixes (1 = sem bônus). */
  get appeal() {
    return 1 + this.cfg.bonusPerHit * this.combo;
  }
}
