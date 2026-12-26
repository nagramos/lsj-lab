// Virada contínua: a cabeça gira primeiro, o corpo segue e nada salta de um quadro para o outro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TURN, bodyRound, turnProfile, turnRate, turnX, yawAt } from '../src/fish-turn.js';
import { FishManager, FishState, SPECIES, facing } from '../src/fish-ai.js';
import { ROD_TIP } from '../src/physics-lsj.js';
import { WORLD } from '../src/camera.js';

const N = 24;
const dt = 1 / 60;
const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const IDLE = { state: 'IDLE', x: 0, y: 0 };
const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

test('parado de lado, o corpo é a imagem original (ou o espelho dela)', () => {
  for (const face of [1, -1]) {
    const p = turnProfile(face, N);
    assert.ok(Math.abs(p.x[N - 1] - 0.5 * face) < 1e-9 && Math.abs(p.x[0] + 0.5 * face) < 1e-9);
    assert.ok(p.k.every((k) => Math.abs(k - 1) < 1e-9));
    assert.equal(p.front, 0);
  }
});

test('a cabeça lidera a virada e a cauda segue', () => {
  assert.ok(yawAt(0.4, 0.5) > yawAt(0.4, 0) && yawAt(0.4, 0) > yawAt(0.4, -0.5));
});

test('nenhum ponto do corpo salta entre dois quadros, nem na sororoca em fuga', () => {
  const step = turnRate('sororoca', 0, true) * dt;
  let prev = null;
  for (let face = 1; face >= -1; face -= step) {
    const p = turnProfile(face, N);
    if (prev) for (let i = 0; i < N; i++) assert.ok(Math.abs(p.x[i] - prev[i]) < 0.22, `ponto ${i} andou ${Math.abs(p.x[i] - prev[i])}`);
    prev = [...p.x];
  }
});

test('a arte de frente/costas cobre só o meio da virada', () => {
  let n = 0; let full = 0;
  for (let i = 0; i <= 200; i++) { const { front } = turnProfile(1 - i / 100, N); if (front > 0) n++; if (front === 1) full++; }
  assert.ok(full > 0, 'cobre o corpo quando ele está de perfil para a câmera');
  assert.ok(n / 201 < 0.4, `aparece em ${(100 * n / 201).toFixed(0)}% da virada`);
});

test('o volume do corpo só aparece na virada e não mexe nas nadadeiras', () => {
  assert.ok(turnProfile(1, N).bulge.every((b) => Math.abs(b) < 1e-9));
  assert.ok(Math.max(...turnProfile(-0.3, N).bulge.map(Math.abs)) > 0.04);
  assert.equal(bodyRound(0), 1);
  assert.equal(bodyRound(0.45), 0);
});

test('de costas, a cauda fica mais perto da câmera; de frente, a cabeça', () => {
  const f = [...turnProfile(0, N, false).k];
  const b = turnProfile(0, N, true).k;
  assert.ok(Math.sign(f[N - 1] - f[0]) === -Math.sign(b[N - 1] - b[0]));
});

test('turnX acompanha o corpo desenhado (anzol na boca durante a virada)', () => {
  for (const face of [1, 0.5, 0.1, -0.3, -1]) {
    const p = turnProfile(face, 201);
    assert.ok(Math.abs(turnX(face, 0.5) - p.x[200]) < 0.02, `face ${face}`);
  }
});

test('olho-de-boi vira mais devagar que sororoca, e o pesado mais devagar que o leve', () => {
  assert.ok(turnRate('olho_de_boi') < turnRate('sororoca') * 0.7);
  assert.ok(turnRate('xareu', 1) < turnRate('xareu', 0));
  for (const sp of Object.keys(SPECIES)) assert.ok(TURN.time[sp] > 0, sp);
});

test('no jogo: aparecem viradas de frente e de costas, e o corpo não empina ao inverter o lado', () => {
  const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(7) });
  let front = 0; let back = 0; let steep = 0; let turning = 0;
  for (let i = 0; i < 60 * 120; i++) {
    fm.update(dt, IDLE, bounds);
    for (const r of fm.getRenderables()) {
      if (r.species === 'sardinha' || Math.abs(r.face) === 1) continue;
      if (r.turnBack) back++; else front++;
      if (r.state !== FishState.PATROL || r.raiding) continue;
      turning++;
      if (Math.abs(r.angle) > 0.7) steep++;
    }
  }
  assert.ok(front > 50 && back > 50, `frente ${front}, costas ${back}`);
  assert.ok(steep / turning < 0.05, `empinado em ${(100 * steep / turning).toFixed(1)}% da virada`);
  assert.ok(Number.isFinite(facing(fm.fish[0])));
});
