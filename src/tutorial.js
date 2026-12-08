// Micro-tutorial (A11): dicas contextuais nos 2 primeiros arremessos, uma vez cada.
// Sem DOM: recebe eventos do jogo e devolve o texto da dica (ou null). Dispensável e lembrado no storage.

export const TIPS = Object.freeze({
  idle: 'Segure ARREMESSAR e solte: mais força, mais longe',
  fall: 'Aperte JERK quando o marcador passar no verde: atrai mais peixe',
  hooked: 'Tensão no verde: RECOLHER puxa, CEDER dá linha',
  jump: 'No salto, segure CEDER para não soltar',
});

const KEY = 'lsj.tutorial';
export const TUTORIAL_CASTS = 2;

export class Tutorial {
  constructor({ storage = globalThis.localStorage } = {}) {
    this.storage = storage;
    let done = null;
    try { done = storage?.getItem(KEY); } catch { /* sem storage */ }
    this.active = done !== 'done';
    this.casts = 0;
    this.seen = new Set();
  }

  /** Evento do jogo: 'idle' | 'cast' | 'fall' | 'hooked' | 'jump'. Retorna a dica a mostrar, ou null. */
  on(event) {
    if (!this.active) return null;
    if (event === 'cast') {
      this.casts += 1;
      if (this.casts > TUTORIAL_CASTS) this.finish();
      return null;
    }
    if (event === 'idle' && this.casts >= TUTORIAL_CASTS) return null;
    const tip = TIPS[event];
    if (!tip || this.seen.has(event)) return null;
    this.seen.add(event);
    if (this.seen.size === Object.keys(TIPS).length) this.finish();
    return tip;
  }

  /** Encerra (pulou ou terminou): não mostra mais dicas, nem nas próximas sessões. */
  finish() {
    this.active = false;
    try { this.storage?.setItem(KEY, 'done'); } catch { /* sem storage */ }
  }
}
