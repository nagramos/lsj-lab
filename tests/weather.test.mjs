import test from 'node:test';
import assert from 'node:assert/strict';
import { FishManager, SPECIES, SPECIES_WEATHER, weatherMod } from '../src/fish-ai.js';
import { LIGHTS, LIGHT_LOOK, rollLights } from '../src/jigs.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };

test('SPECIES_WEATHER cobre todas as espécies predadoras e climas com diferenciação', () => {
  for (const sp of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
    assert.ok(SPECIES_WEATHER[sp], `falta clima para ${sp}`);
    for (const light of LIGHTS) {
      const m = weatherMod(sp, light);
      assert.ok(m.activity > 0, `${sp}.${light}.activity`);
      assert.ok(m.window > 0, `${sp}.${light}.window`);
      assert.equal(typeof m.depthShift, 'number');
    }
  }
  assert.ok(weatherMod('robalo_flecha', 'noite').activity > weatherMod('robalo_flecha', 'sol').activity);
  assert.ok(weatherMod('robalo_flecha', 'noite').depthShift < weatherMod('robalo_flecha', 'sol').depthShift);
  assert.ok(weatherMod('sororoca', 'sol').activity > weatherMod('sororoca', 'noite').activity);
});

test('FishManager aplica o clima ativo na atração, profundidade e janela de fisgada', () => {
  const fm = new FishManager({ rodTip: { x: 100, y: 100 } });
  fm.update(1 / 60, { x: 300, y: 400, state: 'FALL', light: 'sol' }, bounds);
  const robalo = fm.fish.find((f) => f.species === 'robalo_flecha');
  const s = SPECIES.robalo_flecha;
  const jigBase = { x: 300, y: 400, state: 'FALL', appeal: 1, colorAppeal: 1, lure: { FALL: 1 }, species: { robalo_flecha: 1 } };

  fm.light = 'sol';
  const appealSol = fm._appeal(robalo, s, { ...jigBase, light: 'sol' }, false);
  const zoneSol = fm._zoneOf(robalo, s);
  const winSol = fm._window(s, robalo);

  fm.light = 'noite';
  const appealNoite = fm._appeal(robalo, s, { ...jigBase, light: 'noite' }, false);
  const zoneNoite = fm._zoneOf(robalo, s);
  const winNoite = fm._window(s, robalo);

  assert.ok(appealNoite > appealSol, 'robalo mais ativo à noite');
  assert.ok(zoneNoite[0] < zoneSol[0], 'robalo sobe na coluna d\'água à noite');
  assert.ok(winNoite > winSol, 'robalo tem janela maior à noite');
});

test('LIGHT_LOOK possui ícone e dica de clima e rollLights varia entre expedições', () => {
  for (const l of LIGHTS) {
    assert.ok(LIGHT_LOOK[l].icon);
    assert.ok(LIGHT_LOOK[l].hint);
  }
  const combos = new Set();
  for (let i = 0; i < 40; i++) {
    const r = rollLights();
    combos.add(`${r.costao}|${r.praia}`);
  }
  assert.ok(combos.size >= 4, `variedade de climas: ${combos.size}`);
});
