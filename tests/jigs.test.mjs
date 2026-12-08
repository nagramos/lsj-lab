// Contrato das iscas: modelos × cores, arte presente, leitores (física, ritmo, IA) ligados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MODELS, LURES, BOX_LURES, LIGHTS, modelOf, colorAppeal } from '../src/jigs.js';
import { JIG_PROFILES, JigPhysics } from '../src/physics-lsj.js';
import { RHYTHM_PROFILES } from '../src/rhythm.js';

const SPECIES = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];

test('dois modelos, seis cores cada, todos os campos', () => {
  assert.deepEqual(Object.keys(MODELS), ['short', 'slow']);
  for (const m of Object.values(MODELS)) assert.equal(m.colors.length, 6, m.id);
  assert.equal(LURES.length, 12);
  for (const m of Object.values(MODELS)) {
    for (const k of ['fall', 'jerk', 'retrieve', 'rhythm', 'cast', 'lure', 'species', 'bars']) assert.ok(m[k], `${m.id}.${k}`);
    for (const ph of ['JERK', 'FALL', 'RETRIEVE']) assert.ok(m.lure[ph] > 0);
    for (const sp of SPECIES) assert.ok(m.species[sp] > 0, `${m.id}.species.${sp}`);
    assert.ok(JIG_PROFILES[m.id] && RHYTHM_PROFILES[m.id]);
  }
});

test('toda isca tem PNG e resolve para o seu modelo', () => {
  for (const l of LURES) {
    assert.ok(existsSync(new URL(`../assets/jigs/${l.id}.png`, import.meta.url)), l.id);
    assert.equal(modelOf(l.id).id, l.model);
  }
  assert.ok(BOX_LURES.every(Boolean) && BOX_LURES.some((l) => l.model === 'short') && BOX_LURES.some((l) => l.model === 'slow'));
});

test('o jig expõe a atração do modelo para a IA (cor não muda nada)', () => {
  const a = new JigPhysics(); a.setProfile('isca2-1');
  const b = new JigPhysics(); b.setProfile('isca2-6');
  assert.equal(a.lure, MODELS.slow.lure);
  assert.deepEqual(a.p, b.p);
  assert.ok(a.lure.FALL > MODELS.short.lure.FALL);
});

test('cor: atração por luz entre 0,8 e 1,2; glow ganha à noite, prata/holo com sol', () => {
  for (const l of LURES) for (const li of LIGHTS) {
    const v = colorAppeal(l.id, li);
    assert.ok(v >= 0.8 && v <= 1.2, `${l.id} ${li} ${v}`);
  }
  assert.ok(colorAppeal('isca2-4', 'noite') > colorAppeal('isca2-6', 'noite'));
  assert.ok(colorAppeal('isca2-6', 'sol') > colorAppeal('isca2-4', 'sol'));
  assert.equal(colorAppeal('slow'), 1, 'modelo sem cor = neutro (simulador)');
  const j = new JigPhysics(); j.setProfile('isca2-3'); j.light = 'noite';
  assert.equal(j.colorAppeal, 0.8);
});
