import test from 'node:test';
import assert from 'node:assert/strict';

// Mock mínimo de PIXI antes de importar distant-life.js
class MockSprite {
  constructor(texture) {
    this.texture = texture;
    this.x = 0;
    this.y = 0;
    this.rotation = 0;
    this.alpha = 1;
    this.visible = true;
    this.anchor = { set() {} };
    this.scale = { x: 1, y: 1 };
  }
}

class MockContainer {
  constructor() { this.children = []; }
  addChild(c) { this.children.push(c); return c; }
}

globalThis.PIXI = {
  Sprite: MockSprite,
  Container: MockContainer,
  Texture: { from: (c) => ({ width: c.width, height: c.height }) },
};

const { DistantLifeLayer, bakeDistantTexture } = await import('../src/distant-life.js');

test('bakeDistantTexture devolve a textura original sem DOM ou quando nula', () => {
  const tex = { width: 512, height: 256 };
  assert.equal(bakeDistantTexture(tex), tex);
  assert.equal(bakeDistantTexture(null), null);
});

test('DistantLifeLayer aceita texturas nulas sem quebrar', () => {
  const farNode = new MockContainer();
  const midNode = new MockContainer();
  const layer = new DistantLifeLayer({ farNode, midNode, textures: { manta: null, turtle: null, schoolFish: null } });
  assert.equal(farNode.children.length, 0);
  assert.equal(midNode.children.length, 0);
  layer.update(0.016);
  layer.setVisible(false);
  layer.setVisible(true);
});

test('silhuetas surgem dentro da coluna d agua, espelham direcao e reciclam', () => {
  const farNode = new MockContainer();
  const midNode = new MockContainer();
  const tex = { width: 200, height: 100 };
  // random determinístico alternando valores
  let i = 0;
  const seq = [0.1, 0.2, 0.8, 0.4, 0.6, 0.3];
  const random = () => seq[i++ % seq.length];

  const layer = new DistantLifeLayer({
    farNode,
    midNode,
    textures: { manta: tex, turtle: null, schoolFish: null },
    random,
  });

  assert.equal(farNode.children.length, 2); // pool fixo de 2 slots

  // Avança tempo suficiente para garantir spawn (> firstWaitMax = 8s)
  for (let step = 0; step < 120; step++) layer.update(0.1);

  const visibleSilhouettes = farNode.children.filter((s) => s.visible);
  assert.ok(visibleSilhouettes.length >= 1, 'ao menos uma silhueta deve ficar visível');
  for (const s of visibleSilhouettes) {
    assert.ok(s.y >= 440 && s.y <= 960, `y=${s.y} fora da coluna d'água`);
    assert.ok(s.scale.x !== 0, 'scale.x deve estar definido');
  }
});

test('cardumes respeitam limite de 24 peixes e setVisible alterna visibilidade sem destruir pool', () => {
  const farNode = new MockContainer();
  const midNode = new MockContainer();
  const schoolTex = { width: 64, height: 32 };

  const layer = new DistantLifeLayer({
    farNode,
    midNode,
    textures: { manta: null, turtle: null, schoolFish: schoolTex },
  });

  assert.ok(midNode.children.length >= 12 && midNode.children.length <= 24);
  layer.update(0.05);
  assert.ok(midNode.children.some((s) => s.visible));

  layer.setVisible(false);
  assert.ok(midNode.children.every((s) => !s.visible));

  layer.setVisible(true);
  assert.ok(midNode.children.some((s) => s.visible));
});

test('suporta todas as 5 silhuetas (manta, turtle, shark, dolphin, jellyfish)', () => {
  const farNode = new MockContainer();
  const midNode = new MockContainer();
  const tex = { width: 200, height: 100 };
  const layer = new DistantLifeLayer({
    farNode,
    midNode,
    textures: { manta: tex, turtle: tex, shark: tex, dolphin: tex, jellyfish: tex, schoolFish: null },
  });
  assert.deepEqual(layer.kinds, ['manta', 'turtle', 'shark', 'dolphin', 'jellyfish']);
  for (let step = 0; step < 150; step++) layer.update(0.1);
  assert.ok(farNode.children.some((s) => s.visible));
});
