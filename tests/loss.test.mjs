// Perda real de isca: enrosco no fundo (costão) e dentuço sem líder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JigPhysics, JigState, ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, SPECIES } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const dt = 1 / 60;
const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };

function onBottom(snagEnabled) {
  const events = [];
  const jig = new JigPhysics({ onEvent: (n) => events.push(n) });
  jig.snagEnabled = snagEnabled;
  jig.cast(1);
  for (let i = 0; i < 6000 && !jig.onBottom; i++) jig.update(dt);
  assert.ok(jig.onBottom);
  return { jig, events };
}

test('parado no fundo do costão a isca enrosca; na praia (areia) não', () => {
  const a = onBottom(true);
  for (let i = 0; i < 60 * 5; i++) a.jig.update(dt);
  assert.ok(a.events.includes('snag'), 'enroscou');
  const b = onBottom(false);
  for (let i = 0; i < 60 * 8; i++) b.jig.update(dt);
  assert.ok(!b.events.includes('snag'));
});

test('jerk no fundo alivia o enrosco', () => {
  const { jig, events } = onBottom(true);
  for (let i = 0; i < 60 * 2.5; i++) jig.update(dt); // ~75% do medidor
  assert.ok(jig.snagMeter > 0.6 && jig.snagMeter < 1);
  jig.jerk();
  assert.ok(jig.snagMeter < 0.3, `medidor aliviado (${jig.snagMeter.toFixed(2)})`);
  for (let i = 0; i < 90; i++) jig.update(dt);
  assert.ok(!events.includes('snag'));
});

function hookToothy(leader) {
  const ev = [];
  const fm = new FishManager({ rodTip: ROD_TIP, onEvent: (e) => ev.push(e) });
  fm.leader = leader;
  const jig = new JigPhysics();
  fm.update(dt, jig, bounds);
  const f = fm.fish.find((p) => p.species === 'xareu');
  SPECIES.xareu.toothy = true;
  try {
    jig.cast(1);
    for (let i = 0; i < 600 && jig.state === JigState.CAST; i++) jig.update(dt);
    Object.assign(f, { x: jig.x, y: jig.y, state: FishState.STRIKE, stateTime: 0 });
    assert.ok(fm.onHookAction());
    for (let i = 0; i < 60 * 5 && !ev.some((e) => e.type === 'escaped'); i++) {
      const fight = fm.getFightInfo();
      fm.setReeling(fight ? fight.tension < 0.6 : false);
      if (fight) { jig.x = fight.x; jig.y = fight.y; }
      fm.update(dt, jig, bounds);
    }
  } finally { delete SPECIES.xareu.toothy; }
  return ev.find((e) => e.type === 'escaped');
}

test('dentuço sem líder corta a linha; com líder não', () => {
  assert.equal(hookToothy(false)?.reason, 'bite_off');
  assert.notEqual(hookToothy(true)?.reason, 'bite_off');
});

test('sororoca é dentada com chance sorteada; líder reduz a chance e encurta a janela', () => {
  const fm = new FishManager({ rodTip: ROD_TIP });
  const s = SPECIES.sororoca;
  assert.equal(fm._biteChance(s), 0.35);
  assert.equal(fm._biteChance(SPECIES.xareu), 0);
  const w = fm._window(s);
  fm.leader = true;
  assert.equal(fm._biteChance(s), 0.1);
  assert.ok(fm._window(s) < w);
});

test('sorteio na fisgada: rng baixo = corta a linha, rng alto = não corta', () => {
  for (const [r, expectCut] of [[0.01, true], [0.99, false]]) {
    const fm = new FishManager({ rodTip: ROD_TIP, rng: () => r });
    const f = { species: 'sororoca', x: 900, y: 600, vx: 0, vy: 0, angle: 0 };
    fm.bounds = bounds; fm.u = 1;
    fm._hook(f);
    assert.equal(f.biteT !== undefined, expectCut);
  }
});
