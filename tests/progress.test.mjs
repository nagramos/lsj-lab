// Pacote 9: progresso salvo (camada de dados, sem navegador).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY, TROPHY_MAX, emptyProgress, sanitize, loadProgress, saveProgress,
  recordCatch, recordContract, nextExpedition, progressSummary,
} from '../src/progress.js';

const fakeStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
};
const fish = (o) => ({ species: 'xareu', weightKg: 3, lure: 'short-1', light: 'golden', scenario: 'costao', ...o });

test('começa do zero sem storage, com JSON quebrado ou versão desconhecida', () => {
  assert.deepEqual(loadProgress(fakeStorage()), emptyProgress());
  assert.deepEqual(loadProgress(fakeStorage({ [STORAGE_KEY]: '{oops' })), emptyProgress());
  assert.deepEqual(loadProgress(fakeStorage({ [STORAGE_KEY]: '{"v":99,"expedition":7}' })), emptyProgress());
  assert.deepEqual(loadProgress(undefined), emptyProgress());
  const throws = { getItem() { throw new Error('bloqueado'); } };
  assert.deepEqual(loadProgress(throws), emptyProgress());
});

test('grava e lê de volta igual', () => {
  const st = fakeStorage();
  let p = emptyProgress();
  p = recordCatch(p, fish({ weightKg: 4.2 })).progress;
  p = recordContract(p, 'xareu-5kg');
  p = nextExpedition(p);
  assert.equal(saveProgress(p, st), true);
  assert.deepEqual(loadProgress(st), p);
});

test('saveProgress não lança se o storage falhar (modo privado, cota cheia)', () => {
  assert.equal(saveProgress(emptyProgress(), { setItem() { throw new Error('quota'); } }), false);
});

test('recorde por espécie: só sobe, e avisa quando bate um recorde antigo', () => {
  let p = emptyProgress();
  let r = recordCatch(p, fish({ weightKg: 3 }));
  assert.equal(r.newRecord, false); // primeira captura não é "recorde batido"
  assert.equal(r.progress.records.xareu.kg, 3);
  r = recordCatch(r.progress, fish({ weightKg: 2 }));
  assert.equal(r.newRecord, false);
  assert.equal(r.progress.records.xareu.kg, 3);
  r = recordCatch(r.progress, fish({ weightKg: 5.55, light: 'noite' }));
  assert.equal(r.newRecord, true);
  assert.equal(r.prevKg, 3);
  assert.equal(r.progress.records.xareu.kg, 5.6);
  assert.equal(r.progress.records.xareu.light, 'noite');
  assert.equal(r.progress.fish, 3);
  assert.equal(r.progress.kg, 10.6);
});

test('troféus: as maiores capturas, ordenadas, no máximo TROPHY_MAX', () => {
  let p = emptyProgress();
  for (let i = 1; i <= TROPHY_MAX + 5; i++) p = recordCatch(p, fish({ weightKg: i })).progress;
  assert.equal(p.trophies.length, TROPHY_MAX);
  assert.equal(p.trophies[0].kg, TROPHY_MAX + 5);
  assert.equal(p.trophies.at(-1).kg, 6);
  const small = recordCatch(p, fish({ weightKg: 1 }));
  assert.equal(small.trophy, false);
  const big = recordCatch(p, fish({ species: 'olho_de_boi', weightKg: 22 }));
  assert.equal(big.trophy, true);
  assert.equal(big.progress.trophies[0].species, 'olho_de_boi');
});

test('captura sem espécie ou peso não muda nada', () => {
  const p = emptyProgress();
  assert.equal(recordCatch(p, { weightKg: 3 }).progress, p);
  assert.equal(recordCatch(p, fish({ weightKg: 0 })).progress, p);
});

test('contrato conta uma vez por expedição; número da expedição avança', () => {
  let p = emptyProgress();
  p = recordContract(p, 'especies-3');
  p = recordContract(p, 'especies-3');
  assert.equal(p.contracts.length, 1);
  p = nextExpedition(p);
  assert.equal(p.expedition, 2);
  p = recordContract(p, 'especies-3');
  const s = progressSummary(p);
  assert.equal(s.contractsDone, 2);
  assert.equal(s.contractsById['especies-3'], 2);
  assert.equal(s.expeditionsDone, 1);
});

test('sanitize conserta campos ruins sem perder o que é válido', () => {
  const p = sanitize({
    v: 1, expedition: -3, fish: 'x', kg: 12,
    trophies: [{ species: 'xareu', kg: 4 }, { kg: 9 }, null, { species: 'sororoca', weightKg: 2 }],
    records: { robalo_flecha: { kg: 5, light: 'noite' }, xareu: { kg: 'muito' } },
    contracts: [{ id: 'slow-2', expedition: 2 }, { expedition: 3 }, 'lixo'],
  });
  assert.equal(p.expedition, 1);
  assert.equal(p.fish, 0);
  assert.equal(p.kg, 12);
  assert.deepEqual(p.trophies.map((t) => t.species), ['xareu', 'sororoca']);
  assert.deepEqual(Object.keys(p.records), ['robalo_flecha']);
  assert.deepEqual(p.contracts, [{ id: 'slow-2', expedition: 2 }]);
});
