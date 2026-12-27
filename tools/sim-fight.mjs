// Mede como cada espécie briga (sem navegador), com um jogador robô que mantém a tensão no meio.
//   node tools/sim-fight.mjs [--n 60] [--seed 7] [--ai caminho/fish-ai.js]
// larg/alt: área percorrida (px da lâmina de 500) | pico: velocidade p97 | trocas: inversões de lado por minuto
// ré: % do tempo, com a linha solta há mais de 0,4 s, indo para o lado contrário da cabeça desenhada
import { WORLD } from '../src/camera.js';
import { ROD_TIP } from '../src/physics-lsj.js';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const { FishManager } = await import(new URL(arg('ai', 'src/fish-ai.js'), `file://${process.cwd()}/`).href);
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;
const jig = { state: 'IDLE', x: 0, y: 0, vx: 0, vy: 0 };
const N = +arg('n', 60);
console.log('espécie        capturas  tempo(s)  escapes                          larg   alt  prof  pico  trocas  saltos  sacudidas  ré%');
for (const sp of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
  const r = { caught: 0, time: 0, out: {}, w: 0, h: 0, d: 0, v: [], flips: 0, jump: 0, shake: 0, back: 0, free: 0, n: 0 };
  for (let i = 0; i < N; i++) {
    const rng = mulberry(+arg('seed', 7) * 1000 + i);
    const fm = new FishManager({ rodTip: ROD_TIP, rng });
    fm.update(dt, jig, bounds);
    const f = fm.fish.find((p) => p.species === sp);
    Object.assign(f, { x: 700 + 700 * rng(), vx: 0, vy: 0, y: fm._depthY(0.3 + 0.5 * rng()) });
    fm._hook(f);
    let end = null; let t = 0; let loose = 0; let flip = f.flipX;
    const x = [f.x, f.x]; const y = [f.y, f.y];
    fm.onEvent = (e) => {
      if (e.id !== f.id) return;
      if (e.type === 'caught') end = 'caught';
      if (e.type === 'escaped') end = e.reason;
      if (e.type === 'jump') r.jump++;
      if (e.type === 'headshake') r.shake++;
    };
    while (!end && t < 120) {
      fm.setReeling(f.tension < 0.62); fm.setGiving(f.tension > 0.88);
      fm.update(dt, jig, bounds);
      t += dt; r.n++;
      x[0] = Math.min(x[0], f.x); x[1] = Math.max(x[1], f.x); y[0] = Math.min(y[0], f.y); y[1] = Math.max(y[1], f.y);
      r.d += (f.y - bounds.top) / (bounds.bottom - bounds.top);
      r.v.push(Math.hypot(f.vx, f.vy) / fm.u);
      if (f.flipX !== flip) { r.flips++; flip = f.flipX; }
      loose = fm.reeling || f.jump ? 0 : loose + dt;
      if (loose > 0.4) { r.free++; if (f.vx * (f.face ?? 1) < -10 * fm.u) r.back++; }
    }
    if (end === 'caught') { r.caught++; r.time += t; } else r.out[end ?? 'tempo'] = (r.out[end ?? 'tempo'] ?? 0) + 1;
    r.w += (x[1] - x[0]) / fm.u; r.h += (y[1] - y[0]) / fm.u;
  }
  r.v.sort((a, b) => a - b);
  const min = r.n * dt / 60;
  console.log(sp.padEnd(14), `${Math.round(100 * r.caught / N)}%`.padStart(7), (r.time / (r.caught || 1)).toFixed(1).padStart(9), ' ', JSON.stringify(r.out).padEnd(32),
    (r.w / N).toFixed(0).padStart(4), (r.h / N).toFixed(0).padStart(5), (r.d / r.n).toFixed(2).padStart(5), r.v[Math.floor(r.v.length * 0.97)].toFixed(0).padStart(5),
    (r.flips / min).toFixed(0).padStart(6), (r.jump / N).toFixed(1).padStart(7), (r.shake / N).toFixed(1).padStart(9), (100 * r.back / (r.free || 1)).toFixed(1).padStart(7));
}
