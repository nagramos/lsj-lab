// Blade Jig (Makippa 30 g): recolhimento na camada e stop-and-go no ritmo; Short e Slow intactos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JigPhysics, JigState, JIG_PROFILES, TUNING } from '../src/physics-lsj.js';
import { Rhythm } from '../src/rhythm.js';

const dt = 1 / 60;
function retrieving(id, x = 1400, y = 900) {
  const jig = new JigPhysics();
  jig.setProfile(id);
  jig.cast(0.5);
  for (let i = 0; i < 600 && jig.state !== JigState.FALL; i++) jig.update(dt);
  jig.x = x; jig.y = y; jig.vx = jig.vy = 0;
  jig.startRetrieve();
  return jig;
}

test('Blade Jig recolhe quase horizontal subindo de leve; Short e Slow seguem na diagonal antiga', () => {
  assert.equal(JIG_PROFILES.short.retrieveRise, null);
  assert.equal(JIG_PROFILES.slow.retrieveRise, null);
  const blade = retrieving('blade');
  for (let i = 0; i < 60; i++) blade.update(dt);
  const dx = 1400 - blade.x;
  const dy = 900 - blade.y;
  assert.ok(dx > 150, `andou ${dx}`);
  assert.ok(dy > 0 && dy / dx < 0.2, `subiu ${dy} em ${dx}`);
  // Short: mesma direção do alvo antigo junto ao costão (430, waterY+6)
  const short = retrieving('short');
  for (let i = 0; i < 60; i++) short.update(dt);
  assert.ok((900 - short.y) / (1400 - short.x) > 0.45, 'short sobe em diagonal');
});

test('Blade Jig: stop-and-go segura a camada e chega à vara depois de x <= autoRetrieveX', () => {
  const jig = retrieving('blade', 1500, 800);
  let minYBeforeCoast = Infinity;
  let landed = false;
  jig.onEvent = (n) => { if (n === 'landed') landed = true; };
  for (let i = 0; i < 60 * 40 && !landed; i++) {
    if (jig.x > TUNING.autoRetrieveX) {
      // 1,5 s recolhendo, 0,8 s parado
      const t = (i * dt) % 2.3;
      if (t < 1.5) jig.startRetrieve(); else jig.stopRetrieve();
      minYBeforeCoast = Math.min(minYBeforeCoast, jig.y);
    }
    jig.update(dt);
  }
  assert.ok(landed, 'saiu da água até a vara');
  assert.ok(minYBeforeCoast > 650, `ficou na camada até o costão (y mín ${minYBeforeCoast.toFixed(0)})`);
});

test('ritmo stop-and-go: recolher no verde soma; contínuo não pune; Short/Slow ignoram', () => {
  const r = new Rhythm('blade');
  r.update(1.2);                       // queda após o splash
  assert.equal(r.onRetrieveStart().hit, true);
  r.update(5);                         // recolhendo contínuo: marcador parado, sem perder a sequência
  assert.equal(r.phase, 0);
  assert.equal(r.combo, 1);
  r.onRetrieveStop();
  r.update(1.3);                       // pausa curta
  assert.equal(r.onRetrieveStart().hit, true);
  assert.equal(r.appeal, 1.5);
  r.onRetrieveStop();
  r.update(0.2);                       // toque rápido não conta nem zera
  assert.equal(r.onRetrieveStart(), null);
  assert.equal(r.combo, 2);
  for (const id of ['short', 'slow']) {
    const q = new Rhythm(id);
    q.update(1);
    assert.equal(q.onRetrieveStart(), null);
    q.onRetrieveStop();
    q.update(1);
    assert.equal(q.t, 2, `${id}: marcador segue como antes`);
  }
});
