// Áudio procedural (Web Audio API), sem arquivos de som.
// Interface usada por main.js: unlock, setMuted, playCast, playSplash,
// playJerk, playStrike, playCaught, updateDrag.

const VOLUME = 0.6;

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.nextClick = 0;
  }

  /** Chamar dentro de um gesto do usuário. true quando o áudio está liberado. */
  async unlock() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return true; // sem suporte: não adianta tentar de novo
    if (!this.ctx) this.#build(new AC());
    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) this.master.gain.value = this.muted ? 0 : VOLUME;
  }

  playCast() {
    this.#noise({ dur: 0.45, from: 500, to: 3200, gain: 0.25, attack: 0.15, q: 1.5 });
  }

  playSplash(intensity = 0.6) {
    this.#noise({ dur: 0.5, from: 2200, to: 300, gain: 0.7 * intensity, type: 'lowpass' });
  }

  playJerk() {
    this.#noise({ dur: 0.16, from: 900, to: 2400, gain: 0.2, attack: 0.03, q: 2 });
  }

  playStrike() {
    this.#tone({ freq: 180, to: 70, dur: 0.18, gain: 0.5 });
    this.#tone({ freq: 880, dur: 0.1, gain: 0.2, delay: 0.04, type: 'triangle' });
  }

  playCaught() {
    [523, 659, 784].forEach((freq, i) => {
      this.#tone({ freq, dur: 0.35, gain: 0.25, delay: i * 0.12, type: 'triangle' });
    });
  }

  /**
   * Cliques da fricção. Chamar a cada frame da briga; quando as chamadas
   * param, o som para sozinho.
   */
  updateDrag(tension, fishPulling) {
    if (!this.#ready() || !fishPulling || !(tension > 0.4)) return;
    const now = this.ctx.currentTime;
    if (now < this.nextClick) return;
    const t = Math.min(1, tension);
    this.nextClick = now + 0.09 - 0.065 * t; // mais tensão, cliques mais rápidos
    this.#tone({ freq: 1400 + 1200 * t, dur: 0.018, gain: 0.12, type: 'square' });
  }

  #build(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : VOLUME;
    this.master.connect(ctx.destination);

    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  #ready() {
    return !this.muted && this.ctx?.state === 'running';
  }

  #envelope(start, dur, gain, attack) {
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    amp.connect(this.master);
    return amp;
  }

  #tone({ freq, to = freq, dur, gain, delay = 0, type = 'sine' }) {
    if (!this.#ready()) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    osc.connect(this.#envelope(start, dur, gain, 0.005));
    osc.start(start);
    osc.stop(start + dur);
  }

  #noise({ dur, from, to, gain, attack = 0.01, type = 'bandpass', q = 0.8 }) {
    if (!this.#ready()) return;
    const start = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + dur);
    source.connect(filter);
    filter.connect(this.#envelope(start, dur, gain, attack));
    source.start(start);
    source.stop(start + dur);
  }
}
