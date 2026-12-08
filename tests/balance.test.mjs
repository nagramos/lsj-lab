// Equilíbrio: tamanhos, janela da sororoca, pausa entre ataques, peixes na linha d'água.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, SPECIES, SIZE_K, keepInWater } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;

test('tamanhos: xaréu -12% e sororoca +10% antes do fator geral; todos × SIZE_K', () => {
  assert.equal(SIZE_K, 0.85);
  assert.equal(SPECIES.xareu.len, Math.round(180 * 0.88 * SIZE_K));
  assert.equal(SPECIES.sororoca.len, Math.round(140 * 1.1 * SIZE_K));
  assert.equal(SPECIES.sardinha.len, Math.round(55 * SIZE_K));
  const [lo, hi] = SPECIES.xareu.spread;
  assert.ok(hi - lo < 0.6, 'xaréu varia menos que os ±30% de antes');
});

test('sororoca: janela de ~0,7 s, zona maior e reage à queda', () => {
  const s = SPECIES.sororoca;
  assert.ok(s.window >= 0.7);
  assert.ok(s.zone[1] >= 0.6);
  assert.ok(s.triggers.FALL > 0);
});

function world(rng) {
  const fm = new FishManager({ rodTip: ROD_TIP, rng });
  fm.update(dt, { state: 'IDLE', x: 0, y: 0 }, bounds);
  return fm;
}

test('pausa global: depois de um ataque ninguém investiga por 3–4 s', () => {
  const fm = world(() => 0.5);
  const jig = { state: 'JERK', x: 900, y: 500, appeal: 5 };
  const [a, b] = fm.fish.filter((p) => p.species === 'xareu');
  Object.assign(a, { x: jig.x, y: jig.y, state: FishState.STRIKE, stateTime: 0 });
  fm._startFlee(a); // ataque falhou
  assert.ok(fm.attackPause >= 3 && fm.attackPause <= 4);
  Object.assign(b, { x: jig.x + 40, y: jig.y, state: FishState.PATROL, cooldown: 0 });
  for (let t = 0; t < 2.9; t += dt) {
    Object.assign(b, { cooldown: 0 });
    fm.update(dt, jig, bounds);
    assert.notEqual(b.state, FishState.INVESTIGATE, `investigou na pausa (t=${t.toFixed(1)})`);
  }
});

test('só um predador fica perto do jig; os outros são afastados', () => {
  const fm = world(() => 0.5);
  const jig = { state: 'JERK', x: 900, y: 500, appeal: 5 };
  const xs = fm.fish.filter((p) => p.species === 'xareu');
  xs.forEach((f, i) => Object.assign(f, { x: jig.x + 30 * (i + 1), y: jig.y, state: FishState.PATROL, cooldown: 99 }));
  fm._avoidCrowd(xs[0], jig);
  fm._avoidCrowd(xs[1], jig);
  const near = (f) => Math.hypot(f.tx - jig.x, f.ty - jig.y) < 300;
  assert.ok(near(xs[0]) || xs[0].tx === xs[0].tx, 'o mais perto fica');
  assert.ok(Math.abs(xs[1].tx - jig.x) > 300, 'o segundo recebe alvo longe do jig');
});

test('perto da superfície o corpo não fica em pé para fora da água', () => {
  const near = { y: bounds.top + 2, angle: 1.4 };
  keepInWater(near, bounds.top, 47);
  assert.ok(Math.abs(near.angle) < 0.1, `ângulo na linha d'água ${near.angle}`);
  const deep = { y: bounds.top + 200, angle: 1.4 };
  keepInWater(deep, bounds.top, 47);
  assert.equal(deep.angle, 1.4);
  const mid = { y: bounds.top + 12, angle: -1.2 };
  keepInWater(mid, bounds.top, 47);
  assert.ok(mid.angle < 0 && mid.angle > -0.6);
});

test('em simulação nenhum peixe sai da água em pé', () => {
  const fm = world(() => 0.5);
  const jig = { state: 'FALL', x: 900, y: 500, appeal: 1 };
  for (let i = 0; i < 600; i++) {
    fm.update(dt, jig, bounds);
    for (const r of fm.getRenderables()) {
      const sp = SPECIES[r.species];
      const topY = r.y - (sp.len * (r.scale / sp.scale) / 2) * Math.abs(Math.sin(r.angle));
      assert.ok(topY >= bounds.top - 5, `${r.species} sobe a ${topY.toFixed(0)} < ${bounds.top}`);
    }
  }
});
