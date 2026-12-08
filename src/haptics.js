// Vibração opcional (A10). Sem DOM direto: recebe o navigator e o storage (testável em node).
// Desligada por padrão; a escolha fica salva. Só vibra onde o aparelho suporta (Android; iOS ignora).

export const HAPTIC_PATTERNS = Object.freeze({
  strike: [60, 40, 60],   // FISGUE!: dois toques curtos
  hooked: [140],          // fisgou: um toque firme
  jump: [30, 30, 30, 30, 30], // salto: tremido
});

const KEY = 'lsj.vibrate';

export class Haptics {
  constructor({ nav = globalThis.navigator, storage = globalThis.localStorage } = {}) {
    this.nav = nav;
    this.storage = storage;
    let saved = null;
    try { saved = storage?.getItem(KEY); } catch { /* modo privado */ }
    this.enabled = saved === '1';
  }

  get supported() { return typeof this.nav?.vibrate === 'function'; }

  setEnabled(on) {
    this.enabled = Boolean(on);
    try { this.storage?.setItem(KEY, this.enabled ? '1' : '0'); } catch { /* sem storage */ }
    if (this.enabled) this.play('hooked'); // confirma ao ligar
  }

  /** Retorna true se pediu a vibração. */
  play(name) {
    const pattern = HAPTIC_PATTERNS[name];
    if (!this.enabled || !pattern || !this.supported) return false;
    try { return this.nav.vibrate(pattern) !== false; } catch { return false; }
  }
}
