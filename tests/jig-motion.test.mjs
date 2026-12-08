// Movimento do jig: perfis distintos, sem degraus de velocidade, balanço de folha seca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JigPhysics, JigState, JIG_PROFILES } from '../src/physics-lsj.js';

const dt = 1 / 60;
function toFall(id) {
  const jig = new JigPhysics();
  jig.setProfile(id);
  jig.cast(0.5);
  for (let i = 0; i < 600 && jig.state !== JigState.FALL; i++) jig.update(dt);
  return jig;
}

test('cada isca cai com velocidade média própria', () => {
  const depth = {};
  for (const id of Object.keys(JIG_PROFILES)) {
    const jig = toFall(id);
    const y0 = jig.y;
    for (let i = 0; i < 240; i++) jig.update(dt);
    depth[id] = jig.y - y0;
  }
  assert.ok(depth['jig-2'] > depth['jig-4'] && depth['jig-4'] > depth['jig-1'] && depth['jig-1'] > depth['jig-3'],
    JSON.stringify(depth));
});

test('queda balança para os dois lados e o jerk não tem degrau de velocidade', () => {
  const jig = toFall('jig-3');
  let minVx = 0, maxVx = 0;
  for (let i = 0; i < 300; i++) { jig.update(dt); minVx = Math.min(minVx, jig.vx); maxVx = Math.max(maxVx, jig.vx); }
  assert.ok(minVx < -20 && maxVx > 20, `balanço ${minVx.toFixed(0)}..${maxVx.toFixed(0)}`);

  let prev = { vx: jig.vx, vy: jig.vy }, worst = 0;
  jig.jerk(true);
  for (let i = 0; i < 180; i++) {
    jig.update(dt);
    worst = Math.max(worst, Math.hypot(jig.vx - prev.vx, jig.vy - prev.vy));
    prev = { vx: jig.vx, vy: jig.vy };
  }
  assert.ok(worst < 80, `maior salto de velocidade por frame: ${worst.toFixed(1)} px/s`);
  assert.equal(jig.state, JigState.FALL, 'jerk termina em queda');
});
