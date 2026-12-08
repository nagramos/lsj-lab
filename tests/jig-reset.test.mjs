// Bug: depois de capturar um peixe fisgado no fundo, o arremesso seguinte parava
// na superfície (onBottom ficava true e o jig não afundava mais).
import test from 'node:test';
import assert from 'node:assert/strict';
import { JigPhysics, JigState, ROD_TIP, TUNING } from '../src/physics-lsj.js';
import { FishManager, FishState } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };

function seeded(seed = 7) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function runUntil(cond, step, max = 20000) {
  for (let i = 0; i < max; i++) { step(); if (cond()) return i; }
  throw new Error('condição não atingida');
}

/** Joga até o jig tocar o fundo, fisga um peixe ali e leva até a captura (como o main.js). */
function catchOnBottom() {
  const jig = new JigPhysics();
  const events = [];
  const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(), onEvent: (e) => events.push(e) });
  const dt = 1 / 60;
  fm.update(dt, jig, bounds); // cria os peixes

  jig.cast(1);
  runUntil(() => jig.onBottom, () => { jig.update(dt); fm.update(dt, jig, bounds); });
  assert.equal(jig.onBottom, true, 'chegou ao fundo');

  const f = fm.fish.find((p) => p.species === 'robalo_flecha');
  Object.assign(f, { x: jig.x, y: jig.y - 5, state: FishState.STRIKE, stateTime: 0 });
  assert.equal(fm.onHookAction(), true, 'fisgou');

  runUntil(() => events.some((e) => e.type === 'caught' || e.type === 'escaped'), () => {
    const fight = fm.getFightInfo();
    // jogador equilibrando a tensão
    fm.setReeling(fight ? fight.tension < 0.6 : false);
    if (fight) { jig.x = fight.x; jig.y = fight.y; } else jig.update(dt);
    fm.update(dt, jig, bounds);
  });
  return { jig, fm, events, dt };
}

test('estado sujo (onBottom) não impede o próximo arremesso de afundar', () => {
  const jig = new JigPhysics();
  jig.onBottom = true; // sobra de uma briga no fundo, zerada "à mão" como no main antigo
  jig.cast(0.5);
  runUntil(() => jig.state === JigState.FALL, () => jig.update(1 / 60));
  const y0 = jig.y;
  for (let i = 0; i < 120; i++) jig.update(1 / 60);
  assert.ok(jig.y > y0 + TUNING.sinkSpeed * 0.8, `jig afunda (y ${y0} -> ${jig.y})`);
});

test('fisgar no fundo -> capturar -> jig.reset() -> arremessar: o jig afunda', () => {
  const { jig, fm, events, dt } = catchOnBottom();
  const result = events.find((e) => e.type === 'caught' || e.type === 'escaped');
  assert.equal(result.type, 'caught', `captura esperada (veio ${result.type}/${result.reason})`);
  assert.equal(fm.getFightInfo(), null, 'FishManager saiu da briga');

  jig.reset(); // o que o main faz no 'caught'
  assert.equal(jig.state, JigState.IDLE);
  assert.equal(jig.onBottom, false);
  assert.deepEqual([jig.x, jig.y], [ROD_TIP.x, ROD_TIP.y + 40]);

  jig.cast(0.8);
  runUntil(() => jig.state === JigState.FALL, () => { jig.update(dt); fm.update(dt, jig, bounds); });
  const y0 = jig.y;
  for (let i = 0; i < 180; i++) { jig.update(dt); fm.update(dt, jig, bounds); }
  assert.ok(jig.y > y0 + 100, `jig continua afundando (y ${y0} -> ${jig.y})`);
});
