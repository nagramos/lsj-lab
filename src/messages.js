// Fila de mensagens do jogo (sem PixiJS/DOM: testável em node).
// Uma mensagem por vez; tipos: hint (dica de fase), action (ação: ritmo, fisgada, salto),
// tip (micro-tutorial), loss (perda) e catch (captura). Prioridade maior interrompe a atual; as demais esperam a vez.

export const MSG_TYPES = Object.freeze({
  hint:   { priority: 0, sec: 2.2, maxWait: 0.6 },  // dica de fase: não vale esperar
  tip:    { priority: 0.5, sec: 3.4, maxWait: 2.5 }, // micro-tutorial (A11): espera um pouco, cede a tudo
  catch:  { priority: 1, sec: 1.8, maxWait: 6 },
  loss:   { priority: 2, sec: 2.4, maxWait: 8 },
  action: { priority: 3, sec: 1.2, maxWait: 0.25 }, // tempo crítico: aparece já ou nem aparece
});

const MAX_PENDING = 4;

export class MessageQueue {
  constructor() {
    this.seq = 0;        // id de cada mensagem mostrada (a UI anima a letra de pincel uma vez por id)
    this.current = null; // { id, type, text, left, key, word, icon }
    this.pending = [];   // { type, text, sec, key, waited }
  }

  /**
   * push('loss', 'Cortou!', { sec, key, word, icon }). Mesma `key` substitui a mensagem anterior (sem repetir).
   * word: letra de pincel (assets/ui/word-<word>.png) que estoura ao aparecer; icon: assets/ui/icon-<icon>.png.
   */
  push(type, text, { sec, key = null, word = null, icon = null } = {}) {
    const def = MSG_TYPES[type];
    if (!def || !text) return;
    const msg = { type, text, sec: sec ?? def.sec, key, word, icon, waited: 0 };
    if (key && this.current?.key === key) { // atualiza a que já está na tela
      this.current.text = text;
      this.current.left = Math.max(this.current.left, msg.sec);
      return;
    }
    if (key) this.pending = this.pending.filter((m) => m.key !== key);

    if (!this.current) return this.#show(msg);
    const cur = MSG_TYPES[this.current.type];
    if (def.priority > cur.priority) {
      // a interrompida só volta se valia esperar (hint/ação não voltam)
      if (this.current.left > 0.5 && MSG_TYPES[this.current.type].maxWait > 1) {
        this.pending.unshift({ ...this.current, sec: this.current.left, waited: 0 });
      }
      return this.#show(msg);
    }
    this.pending.push(msg);
    this.#trim();
  }

  /** Remove da fila/tela as mensagens de um tipo (ex.: ao soltar o peixe, a dica de ação some). */
  clear(type) {
    this.pending = this.pending.filter((m) => m.type !== type);
    if (this.current?.type === type) this.current = null;
    if (!this.current) this.#next();
  }

  /** Esvazia tudo (nova expedição). */
  reset() {
    this.current = null;
    this.pending = [];
  }

  update(dt) {
    for (const m of this.pending) m.waited += dt;
    this.pending = this.pending.filter((m) => m.waited <= MSG_TYPES[m.type].maxWait);
    if (this.current) {
      this.current.left -= dt;
      if (this.current.left <= 0) {
        this.current = null;
        this.#next();
      }
    } else {
      this.#next();
    }
    return this.current;
  }

  #show(msg) {
    this.current = { id: ++this.seq, type: msg.type, text: msg.text, left: msg.sec, key: msg.key, word: msg.word, icon: msg.icon };
  }

  #next() {
    if (!this.pending.length) return;
    let best = 0;
    for (let i = 1; i < this.pending.length; i++) {
      if (MSG_TYPES[this.pending[i].type].priority > MSG_TYPES[this.pending[best].type].priority) best = i;
    }
    this.#show(this.pending.splice(best, 1)[0]);
  }

  #trim() {
    while (this.pending.length > MAX_PENDING) {
      let worst = 0;
      for (let i = 1; i < this.pending.length; i++) {
        if (MSG_TYPES[this.pending[i].type].priority <= MSG_TYPES[this.pending[worst].type].priority) worst = i;
      }
      this.pending.splice(worst, 1);
    }
  }
}

// ---- arte de cada mensagem (A9): letra de pincel e ícone, por nome de TEXT ----
export const MSG_ART = Object.freeze({
  strike: { word: 'fisgue', icon: 'hook' },
  hooked: { icon: 'hook' },
  jump: { word: 'salto', icon: 'jump' },
  caught: { word: 'na-caixa', icon: 'trophy' },
  newSpecies: { word: 'especie-nova', icon: 'new-species' },
  newRecord: { word: 'otimo', icon: 'trophy' },
  escaped: { word: 'escapou' },
  biteOff: { word: 'cortou', icon: 'line-cut' },
  snagWarn: { icon: 'snag' },
  snagLost: { word: 'enroscou', icon: 'snag' },
  lureCount: { icon: 'lure-box' },
});

// ---- textos (voz do jogo: curtos, no pretérito, sem enrolação) ----
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export const TEXT = Object.freeze({
  strike: () => 'Toque em FISGAR!', // a letra de pincel FISGUE! estoura junto
  hooked: (label, kg, where) => (where === 'foul' ? `Fisgou de lado! ${label} ${kg} kg, pode soltar`
    : where === 'corner' ? `Fisgou no canto! ${label} ${kg} kg`
      : `Fisgou! ${label} ${kg} kg`),
  jump: () => 'SALTO! Linha tensa!',
  caught: (label, kg) => `Na caixa! ${label} ${kg} kg`,
  newSpecies: (label) => `Espécie nova: ${label}`,
  newRecord: (label, kg) => `Recorde de ${label.toLowerCase()}: ${String(kg).replace('.', ',')} kg!`,
  escaped: (reason) => (reason === 'line_break' ? 'A linha estourou!'
    : reason === 'unhooked' ? 'O anzol soltou!' : 'Linha frouxa, escapou!'),
  biteOff: (label) => `Cortou! A ${label.toLowerCase()} levou a isca.`,
  snagWarn: () => 'Preso nas pedras! Jerk para soltar',
  snagLost: () => 'Enroscou! A isca ficou nas pedras.',
  lureCount: (n) => `${plural(n, 'isca', 'iscas')} na caixa`,
});
