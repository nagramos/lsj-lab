// Ritmo do jerk por modelo de isca (dados em jigs.js).
import { MODELS, DEFAULT_MODEL, modelOf } from './jigs.js';

// O marcador sobe a partir do último jerk (ou da entrada na água) e REINICIA a cada jerk.
// O verde é o intervalo ideal (em segundos) até o PRÓXIMO jerk, definido por isca; um padrão
// pode ter vários passos (ex.: 2 jerks curtos + queda longa) e se repete em ciclo.
// O jogador é livre: jerk fora do verde só zera a sequência de acertos (sem punição).
// Stop-and-go (perfil com stopGo, ex.: Blade Jig): soltar o recolhimento reinicia o marcador e
// voltar a recolher dentro do verde conta como um jerk no ritmo. Recolher contínuo congela o
// marcador e não mexe na sequência. Perfis sem stopGo ignoram esses eventos.

export const RHYTHM = Object.freeze({
  maxCombo: 4,
  bonusPerHit: 0.25, // cada acerto em sequência soma 25% de atração
  historySize: 6,
  stopGoMin: 0.5, // stop-and-go: voltar a recolher antes disso não conta (toque rápido, Espaço segurado após o jerk)
});

// span = segundos que o marcador leva para ir de 0 a 100% da barra.
// steps = janela ideal [de, até] em segundos desde o jerk anterior, em ciclo.
export const RHYTHM_PROFILES = Object.freeze(Object.fromEntries(Object.values(MODELS).map((m) => [m.id, Object.freeze({ name: m.name, ...m.rhythm })])));

export class Rhythm {
  constructor(profileId = DEFAULT_MODEL, cfg = RHYTHM) {
    this.cfg = cfg;
    this.setProfile(profileId);
  }

  setProfile(id) {
    this.profileId = modelOf(id).id; // aceita modelo ('slow') ou isca ('isca2-3')
    this.profile = RHYTHM_PROFILES[this.profileId];
    this.reset();
  }

  reset() {
    this.t = 0;      // s desde o último jerk
    this.step = 0;   // passo atual do padrão
    this.combo = 0;
    this.history = []; // true = acerto, false = erro (mais recente por último)
    this.reeling = false; // stop-and-go: recolhendo agora (marcador parado)
  }

  /** Reinicia o relógio e o padrão (ao entrar na água), mantendo a sequência de acertos. */
  restartClock() {
    this.t = 0;
    this.step = 0;
    this.reeling = false;
  }

  update(dt) {
    if (!this.reeling) this.t += dt;
  }

  /** O modelo aceita stop-and-go (recolher no verde também conta)? */
  get stopGo() {
    return Boolean(this.profile.stopGo);
  }

  /** Começou a recolher. Stop-and-go: avalia como um press(); senão (ou cedo demais) retorna null. */
  onRetrieveStart() {
    if (!this.stopGo || this.reeling) return null;
    this.reeling = true;
    if (this.t < this.cfg.stopGoMin) { this.t = 0; return null; }
    return this.press();
  }

  /** Soltou o recolhimento: a pausa (queda) começa a contar do zero. */
  onRetrieveStop() {
    if (!this.stopGo || !this.reeling) return;
    this.reeling = false;
    this.t = 0;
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
