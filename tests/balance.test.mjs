// Equilíbrio: tamanhos, janela da sororoca, pausa entre ataques, peixes na linha d'água.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, SPECIES, SIZE_K } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;

test('tamanhos: xaréu -12% e sororoca +10% antes do fator geral; todos × SIZE_K', () => {
  assert.equal(SIZE_K, 0.85);
  assert.equal(SPECIES.xareu.len, Math.round(180 * 0.88 * SIZE_K));
  assert.equal(SPECIES.sororoca.len, Math.round(140 * 1.1 * SIZE_K));
  assert.equal(SPECIES.sardinha.len, Math.round(55 * SIZE_K));
  const [lo, hi] = SPECIES.xareu.spread;
  assert.ok(hi - lo < 0.6, 'xaréu varia menos que os ±30% de antes');
});

test('sororoca: janela de ~0,7 s, zona maior e reage à queda', () => {
  const s = SPECIES.sororoca;
  assert.ok(s.window >= 0.7);
  assert.ok(s.zone[1] >= 0.6);
  assert.ok(s.triggers.FALL > 0);
});
