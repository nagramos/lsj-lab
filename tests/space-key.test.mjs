import test from 'node:test';
import assert from 'node:assert/strict';
import { SpaceKey } from '../src/space-key.js';

function setup({ open = false } = {}) {
  const log = [];
  const pending = new Map();
  let id = 0;
  const timers = {
    set: (fn) => { pending.set(++id, fn); return id; },
    clear: (t) => pending.delete(t),
  };
  const state = { open };
  const key = new SpaceKey({
    isOpen: () => state.open,
    down: () => { log.push('down'); return true; },
    up: () => log.push('up'),
    hold: () => log.push('hold'),
  }, { timers });
  const fire = () => { for (const [t, fn] of [...pending]) { pending.delete(t); fn(); } };
  return { key, log, pending, fire, state };
}

test('toque curto: down e up, sem recolher', () => {
  const { key, log, pending } = setup();
  key.press();
  key.release();
  assert.deepEqual(log, ['down', 'up']);
  assert.equal(pending.size, 0, 'timer do segurar foi limpo');
});

test('segurar: o timer dispara o recolher', () => {
  const { key, log, fire } = setup();
  key.press();
  fire();
  key.release();
  assert.deepEqual(log, ['down', 'hold', 'up']);
});

test('A15: tela abre no meio do toque → o recolher atrasado não dispara e o up roda uma vez', () => {
  const { key, log, fire, pending, state } = setup();
  key.press();
  state.open = true;
  key.cancel();
  assert.equal(pending.size, 0);
  fire();
  key.release(); // soltar depois não repete o up
  assert.deepEqual(log, ['down', 'up']);
});

test('com a tela aberta a tecla é ignorada, e o próximo toque funciona normal', () => {
  const { key, log, state } = setup({ open: true });
  key.press();
  key.release();
  assert.deepEqual(log, []);
  state.open = false;
  key.press();
  key.release();
  assert.deepEqual(log, ['down', 'up']);
});

test('auto-repeat do teclado não repete o down', () => {
  const { key, log } = setup();
  key.press();
  key.press({ repeat: true });
  key.press();
  assert.deepEqual(log, ['down']);
});
