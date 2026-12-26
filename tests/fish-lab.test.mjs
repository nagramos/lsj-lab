import test from 'node:test';
import assert from 'node:assert/strict';
import { poseFor } from '../src/fish-anim.js';

globalThis.PIXI ??= {}; // fish-view.js só lê as classes ao carregar
globalThis.location ??= { search: '' };
const { LabFish, LAB_ACTIONS, wantsFishLab } = await import('../src/fish-lab.js');

test('modo de teste abre só quando pedido', () => {
  assert.ok(wantsFishLab({ hash: '#peixes' }) && wantsFishLab({ search: '?peixes' }));
  assert.ok(!wantsFishLab({ hash: '', search: '?debug' }));
});

test('cada ação mostra a pose certa e volta ao nado', () => {
  const pose = { bote: 'strike', sacudida: 'shake', salto: 'jump', cansado: 'tired' };
  for (const [name, want] of Object.entries(pose)) {
    const f = new LabFish('robalo_flecha');
    f.act(name);
    assert.equal(poseFor(f), want);
    for (let i = 0; i < 60 * (LAB_ACTIONS[name].time + 0.1); i++) f.update(1 / 60);
    assert.equal(poseFor(f), 'swim', name);
  }
});

test('os botões de virar mostram o lado pedido e completam a virada', () => {
  const f = new LabFish();
  f.act('costas');
  assert.ok(f.turnBack);
  for (let i = 0; i < 60; i++) f.update(1 / 60);
  assert.equal(f.face, -1);
  f.act('frente');
  assert.ok(!f.turnBack);
});
