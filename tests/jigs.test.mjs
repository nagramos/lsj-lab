// Contrato das iscas: modelos × cores, arte presente, leitores (física, ritmo, IA) ligados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MODELS, LURES, BOX_LURES, LIGHTS, modelOf, colorAppeal, SKY_ART, skyArtUrl, skyTint } from '../src/jigs.js';
import { JIG_PROFILES, JigPhysics } from '../src/physics-lsj.js';
import { RHYTHM_PROFILES } from '../src/rhythm.js';

const SPECIES = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];

test('três modelos, seis cores cada, todos os campos', () => {
  assert.deepEqual(Object.keys(MODELS), ['short', 'slow', 'blade']);
  for (const m of Object.values(MODELS)) assert.equal(m.colors.length, 6, m.id);
  assert.equal(LURES.length, 18);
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
  assert.ok(existsSync(new URL('../assets/jigs/blade-spin.png', import.meta.url)), 'blade-spin.png');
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

test('Pacote 8: luz por expedição (sorteio, contrato garante a luz pedida, aparência de cada luz)', async () => {
  const { rollLights, LIGHT_LOOK, SCENARIO_LIGHT, softTint } = await import('../src/jigs.js');
  for (const l of LIGHTS) {
    const k = LIGHT_LOOK[l];
    assert.ok(k && k.name && k.tint >= 0 && k.rays >= 0 && k.glow > 0 && k.weight > 0, l);
  }
  assert.ok(LIGHT_LOOK.noite.glow > LIGHT_LOOK.sol.glow && LIGHT_LOOK.noite.rays < LIGHT_LOOK.sol.rays);
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const r = rollLights();
    assert.deepEqual(Object.keys(r), Object.keys(SCENARIO_LIGHT));
    for (const v of Object.values(r)) { assert.ok(LIGHTS.includes(v)); seen.add(v); }
    assert.ok(Object.values(rollLights(Math.random, { light: 'noite' })).includes('noite'));
    assert.equal(rollLights(Math.random, { light: 'nublado', scenario: 'praia' }).praia, 'nublado');
  }
  assert.equal(seen.size, LIGHTS.length);
  assert.equal(softTint(0xffffff), 0xffffff);
  assert.equal(softTint(0x000000), 0x7f7f7f);
});

test('Pacote 8: glow só nas cores glow, mais forte à noite e no fundo', async () => {
  const { glowColor, glowStrength } = await import('../src/jigs.js');
  const glows = LURES.filter((l) => glowColor(l.id));
  assert.ok(glows.length >= 3 && glows.some((l) => l.model === 'short') && glows.some((l) => l.model === 'slow'));
  for (const l of LURES) {
    if (!glowColor(l.id)) { assert.equal(glowStrength(l.id, 'noite', 1), 0, l.id); continue; }
    assert.ok(glowStrength(l.id, 'noite', 0.5) > glowStrength(l.id, 'sol', 0.5), l.id);
    assert.ok(glowStrength(l.id, 'nublado', 1) > glowStrength(l.id, 'nublado', 0), l.id);
    for (const li of LIGHTS) for (const d of [0, 1, 2]) { const v = glowStrength(l.id, li, d); assert.ok(v >= 0 && v <= 1); }
  }
  assert.equal(glowColor('short'), null);
});

// Pacote 9: céu por luz

test('céu por luz: só lista arte que existe; sem arte, o tint inteiro; com arte, ajuste fino', () => {
  for (const [scn, byLight] of Object.entries(SKY_ART)) {
    for (const [light, { file, horizon }] of Object.entries(byLight)) {
      assert.ok(LIGHTS.includes(light), `${scn}/${light}`);
      assert.ok(existsSync(new URL(`../assets/cenarios/${file}`, import.meta.url)), file);
      assert.ok(horizon > 0.2 && horizon < 0.95, `${file}: horizonte ${horizon}`);
    }
  }
  assert.equal(skyArtUrl('costao', 'golden'), null);
  assert.equal(skyTint(0x4d6390, false), 0x4d6390);
  const fine = skyTint(0x4d6390, true);
  assert.ok(((fine >> 16) & 255) > 0x4d && (fine & 255) > 0x90);
  assert.equal(skyTint(0xffffff, true), 0xffffff);
});
