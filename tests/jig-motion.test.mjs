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

test('Short Jig cai bem mais rápido que o Slow Jig; a cor não muda a física', () => {
  // segundos da superfície até o fundo (pesquisa: slow jig tem queda longa)
  const secs = {};
  for (const id of [...Object.keys(JIG_PROFILES), 'jig-4', 'isca2-5']) {
    const jig = toFall(id);
    let i = 0;
    while (!jig.onBottom && i < 60 * 40) { jig.update(dt); i++; }
    secs[id] = i * dt;
  }
  assert.ok(secs.short > 5 && secs.short < 9, JSON.stringify(secs));
  assert.ok(secs.slow > 12 && secs.slow < 18, JSON.stringify(secs));
  assert.equal(secs['jig-4'], secs.short);
  assert.equal(secs['isca2-5'], secs.slow);
});

test('Slow Jig: queda planando com balanço mais largo e lift mais baixo que o Short', () => {
  const swing = {}, lift = {};
  for (const id of ['short', 'slow']) {
    const jig = toFall(id);
    for (let i = 0; i < 120; i++) jig.update(dt);
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < 300; i++) { jig.update(dt); minX = Math.min(minX, jig.x); maxX = Math.max(maxX, jig.x); }
    swing[id] = maxX - minX;
    const y0 = jig.y;
    let top = y0;
    jig.jerk(false);
    while (jig.state === JigState.JERK) { jig.update(dt); top = Math.min(top, jig.y); }
    lift[id] = y0 - top;
  }
  assert.ok(swing.slow > 2 * swing.short, JSON.stringify(swing));
  assert.ok(lift.slow < 0.75 * lift.short && lift.slow > 0, JSON.stringify(lift));
});

test('recolhimento: Short reto e rápido; Slow mais lento e ondulando de lado (hira-hira)', () => {
  const run = (id) => {
    const jig = toFall(id);
    for (let i = 0; i < 60; i++) jig.update(dt);
    jig.startRetrieve();
    const x0 = jig.x;
    let maxAng = 0, maxDev = 0;
    const a = { x: jig.x, y: jig.y };
    for (let i = 0; i < 90; i++) {
      jig.update(dt);
      const heading = Math.atan2(-jig.vy, -jig.vx);
      maxAng = Math.max(maxAng, Math.abs(jig.angle - Math.atan2(a.y - jig.y, a.x - jig.x)));
      void heading;
    }
    // desvio lateral: distância da reta entre o início e o fim
    return { dist: x0 - jig.x, maxAng };
  };
  const s = run('short'), w = run('slow');
  assert.ok(w.dist < 0.85 * s.dist, `distância ${s.dist.toFixed(0)} × ${w.dist.toFixed(0)}`);
  assert.ok(w.maxAng > 2 * s.maxAng, `ondulação ${s.maxAng.toFixed(2)} × ${w.maxAng.toFixed(2)}`);
});

test('queda balança para os dois lados e o jerk não tem degrau de velocidade', () => {
  const jig = toFall('slow');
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

test('A13a: entrada na água sem degrau — a velocidade cai em vários frames, não em um', () => {
  for (const id of ['short', 'slow']) {
    const jig = new JigPhysics();
    jig.setProfile(id);
    jig.cast(1);
    let prev = null, worst = 0, impact = 0;
    for (let i = 0; i < 600 && jig.state === JigState.CAST; i++) { prev = { vx: jig.vx, vy: jig.vy }; jig.update(dt); }
    impact = Math.hypot(prev.vx, prev.vy);
    worst = Math.hypot(jig.vx - prev.vx, jig.vy - prev.vy); // o próprio frame do splash
    for (let i = 0; i < 40; i++) {
      const before = { vx: jig.vx, vy: jig.vy };
      jig.update(dt);
      worst = Math.max(worst, Math.hypot(jig.vx - before.vx, jig.vy - before.vy));
    }
    assert.ok(worst < 0.3 * impact, `${id}: maior queda por frame ${worst.toFixed(0)} de ${impact.toFixed(0)} px/s`);
    assert.ok(jig.speed < 160, `${id}: depois de ~0,7 s já está na queda normal (${jig.speed.toFixed(0)})`);
  }
});
