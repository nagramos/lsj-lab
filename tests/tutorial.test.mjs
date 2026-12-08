import test from 'node:test';
import assert from 'node:assert/strict';
import { Tutorial, TIPS } from '../src/tutorial.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('cada dica aparece uma vez, na hora certa', () => {
  const t = new Tutorial({ storage: mem() });
  assert.equal(t.on('idle'), TIPS.idle);
  assert.equal(t.on('idle'), null);
  t.on('cast');
  assert.equal(t.on('fall'), TIPS.fall);
  assert.equal(t.on('fall'), null);
  assert.equal(t.on('strike'), null, 'FISGUE! já é a dica do bote');
});

test('acaba no 3º arremesso e não volta na próxima sessão', () => {
  const storage = mem();
  const t = new Tutorial({ storage });
  t.on('cast'); t.on('cast'); t.on('cast');
  assert.equal(t.active, false);
  assert.equal(t.on('hooked'), null);
  assert.equal(new Tutorial({ storage }).active, false);
});

test('pular encerra na hora', () => {
  const t = new Tutorial({ storage: mem() });
  t.finish();
  assert.equal(t.on('idle'), null);
});

test('depois de ver todas as dicas, encerra sozinho', () => {
  const t = new Tutorial({ storage: mem() });
  for (const k of Object.keys(TIPS)) assert.ok(t.on(k));
  assert.equal(t.active, false);
});
