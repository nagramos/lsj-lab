// Pacote 7 — A6: cardume com coesão/alinhamento e rasante de predador que dispersa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;
const IDLE = { state: 'IDLE', x: 0, y: 0 };
function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const spread = (c) => {
  const xs = c.members.map((f) => Math.hypot(f.x - c.cx, f.y - c.cy));
  return xs.reduce((a, b) => a + b, 0) / xs.length;
};

/** Mundo só com sardinhas (predadores longe) para medir o cardume sem ameaça. */
function calmWorld(seed) {
  const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(seed), counts: { xareu: 0, robalo_flecha: 0, sororoca: 0, olho_de_boi: 0 } });
  fm.update(dt, IDLE, bounds);
  return fm;
}

test('A6: sem ameaça o cardume fica junto, sem sardinhas sobrepostas, e nada para de nadar', () => {
  const fm = calmWorld(3);
  for (let i = 0; i < 60 * 20; i++) fm.update(dt, IDLE, bounds);
  for (const c of fm.schools) {
    assert.ok(spread(c) < 110 * fm.u, `espalhamento ${spread(c)}`);
    assert.ok(c.members.every((f) => f.state === FishState.SCHOOL));
    assert.ok(c.members.every((f) => Number.isFinite(f.x) && Number.isFinite(f.vx)));
  }
});

test('A6: alinhamento — sardinhas do mesmo cardume nadam no mesmo rumo', () => {
  const fm = calmWorld(5);
  let agree = 0; let n = 0;
  for (let i = 0; i < 60 * 30; i++) {
    fm.update(dt, IDLE, bounds);
    if (i % 30) continue;
    for (const c of fm.schools) {
      let ax = 0; let ay = 0; let m = 0;
      for (const f of c.members) { const s = Math.hypot(f.vx, f.vy) || 1; ax += f.vx / s; ay += f.vy / s; m++; }
      agree += Math.hypot(ax, ay) / m; n++;
    }
  }
  assert.ok(agree / n > 0.6, `ordem média ${agree / n}`);
});

test('A6: rasante de predador dispersa o cardume, que depois se reagrupa', () => {
  const fm = calmWorld(7);
  for (let i = 0; i < 60 * 5; i++) fm.update(dt, IDLE, bounds);
  const c = fm.schools[1];
  const before = spread(c);
  // um xaréu em rasante atravessando o cardume
  const f = { id: 999, species: 'xareu', state: FishState.PATROL, x: c.cx - 200 * fm.u, y: c.cy, vx: 0, vy: 0, angle: 0, flipX: false,
    scale: 1, cooldown: 0, wariness: 0, stateTime: 0, shakeTime: 0, tx: 0, ty: 0, wPhase: 0, wRate: 1, pPhase: 0, glideT: 0 };
  f.raid = { school: c, t: 0, time: 1.2, tx: c.cx + 110 * fm.u, ty: c.cy };
  fm.fish.push(f);
  let maxSpread = 0; let fled = 0;
  for (let i = 0; i < 60 * 1.5; i++) {
    fm.update(dt, IDLE, bounds);
    maxSpread = Math.max(maxSpread, spread(c));
    fled = Math.max(fled, c.members.filter((s) => s.state === FishState.FLEE).length);
  }
  assert.ok(fled >= c.members.length * 0.5, `fugiram ${fled}`);
  assert.ok(maxSpread > before * 1.4, `antes ${before} pico ${maxSpread}`);
  assert.equal(f.raid, null, 'rasante termina');
  assert.ok(f.raidCd > 0, 'rasante tem recarga');
  fm.fish.pop();
  for (let i = 0; i < 60 * 12; i++) fm.update(dt, IDLE, bounds);
  assert.ok(c.members.every((s) => s.state === FishState.SCHOOL), 'voltam ao cardume');
  assert.ok(spread(c) < maxSpread * 0.8, 'reagrupa');
});

test('A6: predadores dão rasantes de vez em quando', () => {
  // média de 5 sorteios: num só, o número varia de uns 48 a 66
  let raids = 0;
  for (const seed of [9, 21, 34, 55, 89]) {
    const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(seed) });
    fm.onEvent = (e) => { if (e.type === 'raid') raids++; };
    for (let i = 0; i < 60 * 180; i++) fm.update(dt, IDLE, bounds);
  }
  assert.ok(raids / 5 >= 2 && raids / 5 < 65, `rasantes em 3 min: ${raids / 5}`);
});

test('sardinha desvia de FALL lento sem pânico, mas foge de JERK', () => {
  const fm = calmWorld(11);
  for (let i = 0; i < 60 * 3; i++) fm.update(dt, IDLE, bounds);
  const c = fm.schools[1];
  const slowJig = { state: 'FALL', x: c.cx, y: c.cy, vx: 0, vy: 40 };
  for (let i = 0; i < 15; i++) fm.update(dt, slowJig, bounds);
  assert.ok(c.members.every((s) => s.state === FishState.SCHOOL), 'FALL lento não gera pânico');

  const jerkJig = { state: 'JERK', x: c.cx, y: c.cy, vx: 40, vy: -240 };
  for (let i = 0; i < 10; i++) fm.update(dt, jerkJig, bounds);
  assert.ok(c.members.some((s) => s.state === FishState.FLEE), 'JERK assusta e dispara fuga');
});
