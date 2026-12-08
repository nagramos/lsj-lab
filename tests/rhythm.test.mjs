import test from 'node:test';
import assert from 'node:assert/strict';
import { Rhythm, RHYTHM } from '../src/rhythm.js';

test('acerto na faixa verde soma sequência e atração', () => {
  const r = new Rhythm();
  r.update(RHYTHM.period * 0.68);
  assert.equal(r.press().hit, true);
  r.update(RHYTHM.period); // mesma fase da batida seguinte
  assert.equal(r.press().combo, 2);
  assert.ok(r.appeal > 1.4);
});

test('errar só perde o bônus', () => {
  const r = new Rhythm();
  r.update(RHYTHM.period * 0.68);
  r.press();
  r.update(RHYTHM.period * 0.25);
  const res = r.press();
  assert.equal(res.hit, false);
  assert.equal(r.combo, 0);
  assert.equal(r.appeal, 1);
});
