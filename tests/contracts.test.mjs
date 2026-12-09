// A12a: contratos que giram por expedição.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACTS, pickContract, contractProgress, contractText, contractSeal, contractById, isContractTarget } from '../src/contracts.js';
import { LIGHTS, MODELS } from '../src/jigs.js';

const SPECIES = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];
const KG = { xareu: [2, 8], robalo_flecha: [1.5, 7], sororoca: [0.8, 4], olho_de_boi: [6, 25] };
const fish = (o) => ({ species: 'xareu', weightKg: 3, lure: 'jig-1', model: 'short', light: 'golden', scenario: 'costao', ...o });

test('lista válida: ids únicos, filtros conhecidos e peso alcançável (nem trivial nem impossível)', () => {
  assert.ok(CONTRACTS.length >= 8);
  assert.equal(new Set(CONTRACTS.map((c) => c.id)).size, CONTRACTS.length);
  for (const c of CONTRACTS) {
    assert.ok(['count', 'distinct', 'sameLure'].includes(c.kind), c.id);
    assert.ok(c.n >= 1, c.id);
    const w = c.where;
    if (w.species) assert.ok(SPECIES.includes(w.species), c.id);
    if (w.light) assert.ok(LIGHTS.includes(w.light), c.id);
    if (w.model) assert.ok(MODELS[w.model], c.id);
    if (w.minKg != null) {
      const [a, b] = KG[w.species];
      assert.ok(w.minKg > a && w.minKg < b, `${c.id}: ${w.minKg} fora de ${a}–${b}`);
    }
    assert.ok(contractText(c).startsWith('Capturar'), c.id);
  }
  // os quatro tipos do plano: peso, espécies, isca e luz/cenário
  assert.ok(CONTRACTS.some((c) => c.where.minKg));
  assert.ok(CONTRACTS.some((c) => c.kind === 'distinct'));
  assert.ok(CONTRACTS.some((c) => c.kind === 'sameLure' || c.where.model));
  assert.ok(CONTRACTS.some((c) => c.where.light) && CONTRACTS.some((c) => c.where.scenario));
});

test('sorteio nunca repete o contrato anterior e cobre a lista', () => {
  let prev = null;
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const c = pickContract(Math.random, prev?.id);
    assert.notEqual(c.id, prev?.id);
    seen.add(c.id);
    prev = c;
  }
  assert.equal(seen.size, CONTRACTS.length);
  assert.ok(pickContract(() => 0.9999999, null)); // borda do rng
});

test('progresso por tipo', () => {
  const kg = contractById('xareu-5kg');
  assert.equal(contractProgress(kg, [fish({ weightKg: 5 })]).done, false); // "acima de" é estrito
  assert.equal(contractProgress(kg, [fish({ weightKg: 5.1 })]).done, true);
  assert.equal(contractProgress(kg, [fish({ species: 'robalo_flecha', weightKg: 6 })]).done, false);

  const d3 = contractById('especies-3');
  const two = [fish(), fish({ species: 'sororoca' }), fish()];
  assert.deepEqual(contractProgress(d3, two), { have: 2, need: 3, done: false });
  assert.equal(contractProgress(d3, [...two, fish({ species: 'olho_de_boi' })]).done, true);

  const same = contractById('mesma-isca-3');
  assert.equal(contractProgress(same, [fish(), fish({ lure: 'jig-5' }), fish()]).have, 2);
  assert.equal(contractProgress(same, [fish(), fish(), fish({ species: 'sororoca' })]).done, true);
  assert.equal(contractProgress(same, []).have, 0);

  const slow = contractById('slow-2');
  assert.equal(contractProgress(slow, [fish(), fish({ model: 'slow' })]).have, 1);

  const noite = contractById('noite-2');
  assert.equal(contractProgress(noite, [fish({ light: 'noite' }), fish({ light: 'nublado' })]).have, 1);
  assert.equal(contractProgress(noite, [fish({ light: 'noite' }), fish({ light: 'noite' }), fish({ light: 'noite' })]).have, 2); // limita no alvo

  const praia = contractById('praia-2-especies');
  assert.equal(contractProgress(praia, [fish(), fish({ species: 'sororoca' })]).have, 0);
  assert.equal(contractProgress(praia, [fish({ scenario: 'praia' }), fish({ scenario: 'praia', species: 'sororoca' })]).done, true);
});

test('textos e selo da cartela', () => {
  assert.equal(contractText(contractById('xareu-5kg')), 'Capturar 1 Xaréu > 5 kg');
  assert.equal(contractText(contractById('sororoca-2kg')), 'Capturar 2 Sororocas > 2 kg');
  assert.equal(contractText(contractById('nublado-robalo')), 'Capturar 1 Robalo-flecha com tempo nublado');
  assert.equal(contractText(contractById('slow-2')), 'Capturar 2 peixes com o Slow Jig');
  const s = contractSeal(contractById('especies-3'), [fish()]);
  assert.equal(s.done, false);
  assert.match(s.text, /1\/3/);
});

test('isContractTarget indica apenas peixes que contam para o objetivo', () => {
  const x5 = contractById('xareu-5kg');
  assert.equal(isContractTarget(x5, fish({ species: 'xareu', weightKg: 5.5 })), true);
  assert.equal(isContractTarget(x5, fish({ species: 'xareu', weightKg: 4.5 })), false);
  assert.equal(isContractTarget(x5, fish({ species: 'sororoca', weightKg: 6 })), false);
  assert.equal(isContractTarget(x5, fish({ species: 'sardinha', weightKg: 1 })), false);

  const d3 = contractById('especies-3');
  const caught = new Set(['xareu']);
  assert.equal(isContractTarget(d3, fish({ species: 'xareu' }), caught), false);
  assert.equal(isContractTarget(d3, fish({ species: 'robalo_flecha' }), caught), true);
  assert.equal(isContractTarget(d3, fish({ species: 'sardinha' }), caught), false);

  assert.equal(isContractTarget(contractById('slow-2'), fish({ species: 'xareu' })), false);
});
