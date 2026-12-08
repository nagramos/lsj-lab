import test from 'node:test';
import assert from 'node:assert/strict';
import { Haptics, HAPTIC_PATTERNS } from '../src/haptics.js';

const memStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('desligada por padrão: não vibra', () => {
  const calls = [];
  const h = new Haptics({ nav: { vibrate: (p) => calls.push(p) }, storage: memStorage() });
  assert.equal(h.enabled, false);
  assert.equal(h.play('strike'), false);
  assert.equal(calls.length, 0);
});

test('ligada: vibra strike/jump/hooked e a escolha fica salva', () => {
  const calls = [];
  const storage = memStorage();
  const nav = { vibrate: (p) => { calls.push(p); return true; } };
  new Haptics({ nav, storage }).setEnabled(true);
  const h = new Haptics({ nav, storage });
  assert.equal(h.enabled, true, 'lembra entre sessões');
  for (const k of ['strike', 'jump', 'hooked']) assert.ok(h.play(k));
  assert.deepEqual(calls.slice(-3), [HAPTIC_PATTERNS.strike, HAPTIC_PATTERNS.jump, HAPTIC_PATTERNS.hooked]);
  assert.equal(h.play('nada'), false);
});

test('aparelho sem vibração (iOS) ou sem storage: não quebra', () => {
  const h = new Haptics({ nav: {}, storage: undefined });
  h.setEnabled(true);
  assert.equal(h.supported, false);
  assert.equal(h.play('strike'), false);
});
