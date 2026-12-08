// Espaço no desktop: toque curto = jerk, segurar = recolher (sem DOM/PixiJS: testável em node).
// A15: ao abrir a Caixa, a cartela de captura ou o fim de expedição, cancel() solta tudo,
// para o recolher atrasado (setTimeout) não disparar com a tela aberta nem prender o próximo toque.

export class SpaceKey {
  /**
   * actions: { isOpen(), down() → true se o toque pode virar "segurar", up(), hold() }; holdMs: tempo para virar "segurar".
   * timers injetáveis (testes): { set(fn, ms), clear(id) }.
   */
  constructor(actions, { holdMs = 450, timers = { set: setTimeout, clear: clearTimeout } } = {}) {
    this.actions = actions;
    this.holdMs = holdMs;
    this.timers = timers;
    this.timer = null;
    this.pressed = false;   // tecla física abaixada
    this.engaged = false;   // o down() rodou (a tela estava fechada)
  }

  press({ repeat = false } = {}) {
    if (repeat || this.pressed) return;
    this.pressed = true;
    if (this.actions.isOpen()) return; // tela aberta: a tecla não faz nada até soltar
    this.engaged = true;
    if (this.actions.down()) this.timer = this.timers.set(() => { this.timer = null; if (this.engaged) this.actions.hold(); }, this.holdMs);
  }

  release() {
    if (!this.pressed) return;
    this.pressed = false;
    this.#clearTimer();
    if (!this.engaged) return;
    this.engaged = false;
    this.actions.up();
  }

  /** Uma tela abriu (ou a janela perdeu o foco): solta a ação em curso uma vez e esquece o toque. */
  cancel() {
    this.#clearTimer();
    if (this.engaged) { this.engaged = false; this.actions.up(); }
  }

  #clearTimer() {
    if (this.timer !== null) { this.timers.clear(this.timer); this.timer = null; }
  }
}
