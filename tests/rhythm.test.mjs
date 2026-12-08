import test from 'node:test';
import assert from 'node:assert/strict';
import { Rhythm, RHYTHM_PROFILES } from '../src/rhythm.js';

test('acerto na janela da isca soma sequência e atração; o marcador reinicia', () => {
  const r = new Rhythm('jig-3');
  r.update(2.4);
  assert.equal(r.press().hit, true);
  assert.equal(r.t, 0, 'marcador reinicia a cada jerk');
  r.update(2.4);
  assert.equal(r.press().combo, 2);
  assert.ok(r.appeal > 1.4);
});

test('errar só perde o bônus (cedo/tarde)', () => {
  const r = new Rhythm('jig-3');
  r.update(2.4);
  r.press();
  r.update(0.5);
  const res = r.press();
  assert.equal(res.hit, false);
  assert.equal(res.timing, 'cedo');
  assert.equal(r.combo, 0);
  assert.equal(r.appeal, 1);
  r.update(5);
  assert.equal(r.press().timing, 'tarde');
});

test('cada isca tem verde próprio', () => {
  const sweets = Object.keys(RHYTHM_PROFILES).map((id) => new Rhythm(id).sweet.join('-'));
  assert.equal(new Set(sweets).size, sweets.length);
});

test('padrão "2 jerks + queda" (Compact Bullet) avança em ciclo', () => {
  const r = new Rhythm('jig-2');
  const seq = [0.7, 0.7, 1.9, 0.7, 0.7, 1.9];
  const hits = seq.map((s) => { r.update(s); return r.press().hit; });
  assert.deepEqual(hits, [true, true, true, true, true, true]);
  // a queda longa no lugar de um jerk curto erra
  const q = new Rhythm('jig-2');
  q.update(1.9);
  assert.equal(q.press().hit, false);
  assert.equal(q.patternInfo.index, 1);
});

test('janelas cabem na barra e dão tempo ao jerk (>= 0,45 s)', () => {
  for (const p of Object.values(RHYTHM_PROFILES)) {
    for (const [a, b] of p.steps) { assert.ok(a >= 0.45 && b < p.span); }
  }
});

test('marcador trava no topo', () => {
  const r = new Rhythm('jig-5');
  r.update(99);
  assert.equal(r.phase, 1);
});

test('o verde muda de lugar a cada passo e mostra o próximo', () => {
  const r = new Rhythm('jig-2');
  const a = r.sweet.join();
  r.update(0.7); r.press();
  assert.notEqual(r.nextSweet.join(), r.sweet.join(), 'próximo passo (queda longa) fica em outro lugar');
  r.update(0.7); r.press();
  assert.notEqual(r.sweet.join(), a, 'terceiro passo: verde mais alto');
  assert.equal(new Rhythm('jig-3').nextSweet, null);
});
