// Pacote 9: briga mais natural (virada suave, corrida em S, cabeça para a linha quando arrastado).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, FIGHT_MOVE, facing } from '../src/fish-ai.js';
import { turnRate } from '../src/fish-turn.js';
import { FishAnim } from '../src/fish-anim.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;
const IDLE = { state: 'IDLE', x: 0, y: 0 };
const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

function hookedFish(species, seed = 3) {
  const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(seed) });
  fm.update(dt, IDLE, bounds);
  const f = fm.fish.find((p) => p.species === species);
  Object.assign(f, { x: 900, y: 650, vx: 0, vy: 0 });
  fm._hook(f);
  f.biteT = undefined; f.spitT = undefined;
  return { fm, f };
}

test('virada suave: face anda no máximo a taxa da espécie por segundo', () => {
  const { fm, f } = hookedFish('xareu');
  let prev = facing(f);
  for (let i = 0; i < 600 && f.state === FishState.HOOKED; i++) {
    fm.update(dt, IDLE, bounds);
    assert.ok(Math.abs(facing(f) - prev) <= turnRate('xareu') * dt + 1e-9);
    prev = facing(f);
  }
});

test('arrastado pelo recolhimento (cansado), o peixe vira a cabeça para a linha', () => {
  const { fm, f } = hookedFish('sororoca');
  f.stamina = 0.1; f.running = false; f.runTimer = 99;
  fm.reeling = true;
  for (let i = 0; i < 90 && f.state === FishState.HOOKED; i++) fm.update(dt, IDLE, bounds);
  // a vara fica à esquerda: cabeça para a esquerda
  assert.ok(facing(f) < 0, `face=${facing(f)}`);
});

test('correndo, a velocidade não salta (inércia) e o rumo ondula', () => {
  const { fm, f } = hookedFish('sororoca');
  let maxJump = 0;
  let prev = Math.hypot(f.vx, f.vy);
  const ys = [];
  for (let i = 0; i < 120 && f.state === FishState.HOOKED; i++) {
    fm.update(dt, IDLE, bounds);
    const v = Math.hypot(f.vx, f.vy);
    maxJump = Math.max(maxJump, Math.abs(v - prev));
    prev = v;
    ys.push(f.vy);
  }
  assert.ok(maxJump < 8, `salto de velocidade ${maxJump}`);
  assert.ok(Math.max(...ys) - Math.min(...ys) > 5, 'corrida em linha reta');
  assert.ok(FIGHT_MOVE.speedK < 1);
});

test('chicotada também na arrancada da briga', () => {
  const a = new FishAnim(0);
  a.update(dt, 'swim', { hooked: true, running: false });
  assert.equal(a.kick, 0);
  a.update(dt, 'swim', { hooked: true, running: true });
  assert.ok(a.kick > 0.9);
});

test('Pacote 11: troca de runSide faz curva em U suave em vez de inverter no lugar', () => {
  const { fm, f } = hookedFish('xareu');
  f.runTimer = 99;
  f.running = true;
  f.runSide = -1;
  f.arcSign = 1;
  f.smoothSide = 1;
  let maxAbsVy = 0;
  let minSpeedMidTurn = Infinity;
  for (let i = 0; i < 60 && f.state === FishState.HOOKED; i++) {
    fm.update(dt, IDLE, bounds);
    maxAbsVy = Math.max(maxAbsVy, Math.abs(f.vy));
    if (Math.abs(f.smoothSide) < 0.3) {
      minSpeedMidTurn = Math.min(minSpeedMidTurn, Math.hypot(f.vx, f.vy));
    }
  }
  assert.ok(f.smoothSide < 0, `smoothSide deve caminhar até -1 (ficou ${f.smoothSide})`);
  assert.ok(maxAbsVy > 40, `curva em U deve gerar arco vertical (maxAbsVy=${maxAbsVy})`);
  assert.ok(minSpeedMidTurn > 30, `não deve zerar velocidade no meio da virada (${minSpeedMidTurn})`);
});

