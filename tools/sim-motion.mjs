// Mede como os predadores mudam de rumo, por comportamento (sem navegador).
//   node tools/sim-motion.mjs [--min 4] [--seed 7] [--ai caminho/fish-ai.js]
// ré: % do tempo indo para o lado contrário da cabeça desenhada
// parado: % do tempo da virada quase sem andar (contando só a tela: vx e vy)
// guinada: mudança de velocidade por segundo, no percentil 99, em múltiplos da velocidade da espécie
// viradas/min: inversões de lado por minuto, por peixe
import { WORLD } from '../src/camera.js';
import { ROD_TIP } from '../src/physics-lsj.js';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const { FishManager, SPECIES } = await import(new URL(arg('ai', 'src/fish-ai.js'), `file://${process.cwd()}/`).href);
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = mulberry(+arg('seed', 7));
const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const fm = new FishManager({ rodTip: ROD_TIP, rng });
const dt = 1 / 60;
const jig = { state: 'IDLE', x: 0, y: 0, vx: 0, vy: 0 };
const st = {};
const prev = new Map();
for (let i = 0; i < arg('min', 4) * 3600; i++) {
  // isca na água em metade do tempo, subindo e descendo devagar, para haver investigação, bote e fuga
  const t = i * dt;
  const on = t % 40 > 20;
  Object.assign(jig, on ? { state: t % 3 < 1 ? 'JERK' : 'FALL', x: 900 + 500 * Math.sin(t / 30), y: 700 + 250 * Math.sin(t / 5) } : { state: 'IDLE' });
  fm.update(dt, jig, bounds);
  for (const f of fm.fish) {
    const p = prev.get(f.id);
    prev.set(f.id, { vx: f.vx, vy: f.vy, flipX: f.flipX, state: f.state });
    if (!p || p.state !== f.state) continue;
    const s = (st[f.raid ? 'RASANTE' : f.state] ??= { n: 0, back: 0, turn: 0, still: 0, acc: [], flips: 0 });
    const v0 = SPECIES[f.species].speed * fm.u;
    const face = f.face ?? 1;
    s.n++;
    if (f.vx * face < 0 && Math.abs(f.vx) > 0.15 * v0) s.back++;
    if (Math.abs(face) < 1) { s.turn++; if (Math.hypot(f.vx, f.vy) < 0.25 * v0) s.still++; }
    if (p.flipX !== f.flipX) s.flips++;
    s.acc.push(Math.hypot(f.vx - p.vx, f.vy - p.vy) / dt / v0);
  }
}
console.log('estado       tempo(s)  ré%   parado%  guinada  viradas/min');
for (const [k, s] of Object.entries(st)) {
  s.acc.sort((a, b) => a - b);
  console.log(k.padEnd(12), (s.n * dt).toFixed(0).padStart(7), (100 * s.back / s.n).toFixed(1).padStart(6),
    (100 * s.still / (s.turn || 1)).toFixed(0).padStart(8), s.acc[Math.floor(s.acc.length * 0.99)].toFixed(1).padStart(8), (s.flips / (s.n * dt / 60)).toFixed(1).padStart(10));
}
