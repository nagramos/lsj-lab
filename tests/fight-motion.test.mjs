// Pacote 9: briga mais natural (virada suave, corrida em S, cabeça para a linha quando arrastado).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, FIGHT_STYLE, SPECIES, facing } from '../src/fish-ai.js';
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
  assert.ok(maxJump < 10, `salto de velocidade ${maxJump}`);
  assert.ok(Math.max(...ys) - Math.min(...ys) > 5, 'corrida em linha reta');
});

test('chicotada também na arrancada da briga', () => {
  const a = new FishAnim(0);
  a.update(dt, 'swim', { hooked: true, running: false });
  assert.equal(a.kick, 0);
  a.update(dt, 'swim', { hooked: true, running: true });
  assert.ok(a.kick > 0.9);
});

test('troca de lado na briga faz curva em vez de inverter no lugar', () => {
  const { fm, f } = hookedFish('xareu');
  for (let i = 0; i < 60; i++) fm.update(dt, IDLE, bounds);
  Object.assign(f, { runTimer: 99, running: true, runSide: -1 });
  const face0 = facing(f);
  let slowest = Infinity;
  for (let i = 0; i < 90 && f.state === FishState.HOOKED; i++) {
    fm.update(dt, IDLE, bounds);
    slowest = Math.min(slowest, Math.hypot(f.vx, f.vy));
  }
  assert.equal(facing(f), -face0, 'completa a virada');
  assert.ok(f.vx * facing(f) > 40, 'corre para onde a cabeça aponta');
  assert.ok(slowest > 10, `não para no meio da virada (${slowest})`);
});

test('recolher em toques curtos não faz o peixe cansado ficar virando de lado', () => {
  for (const species of Object.keys(FIGHT_STYLE)) {
    const { fm, f } = hookedFish(species);
    Object.assign(f, { stamina: 0.2, running: false, runTimer: 99 });
    let flips = 0; let prev = f.flipX;
    for (let i = 0; i < 240 && f.state === FishState.HOOKED; i++) {
      f.stamina = 0.2; f.tension = 0.5;
      fm.reeling = i % 20 < 10;
      fm.update(dt, IDLE, bounds);
      if (f.flipX !== prev) { flips++; prev = f.flipX; }
    }
    assert.ok(flips <= 2, `${species} virou ${flips} vezes em 4 s`);
  }
});

/** Primeiros segundos de briga com a linha solta: quanto desceu, quantas viradas e a maior velocidade. */
function freeRun(species, seconds) {
  let down = 0; let flips = 0; let peak = 0;
  for (const seed of [3, 4, 5, 6, 7, 8]) {
    const { fm, f } = hookedFish(species, seed);
    const y0 = f.y; let prev = f.flipX; let low = f.y;
    for (let i = 0; i < 60 * seconds; i++) {
      f.stamina = 1; f.tension = 0.5; f.shakeTime = 0; f.slackTime = 0; f.jump = null;
      fm.update(dt, IDLE, bounds);
      if (f.flipX !== prev) { flips++; prev = f.flipX; }
      low = Math.max(low, f.y);
      peak = Math.max(peak, Math.hypot(f.vx, f.vy));
    }
    down += (low - y0) / 6;
  }
  return { down, flips, peak };
}

test('cada espécie briga do seu jeito', () => {
  const start = Object.fromEntries(Object.keys(FIGHT_STYLE).map((k) => [k, freeRun(k, 1.2)]));
  assert.ok(start.robalo_flecha.down > 2 * start.xareu.down, `robalo arranca para baixo: ${start.robalo_flecha.down} ${start.xareu.down}`);
  const long = Object.fromEntries(Object.keys(FIGHT_STYLE).map((k) => [k, freeRun(k, 6)]));
  assert.ok(long.sororoca.flips > long.xareu.flips && long.sororoca.peak > long.xareu.peak, 'sororoca corta mais e corre mais');
  assert.ok(long.olho_de_boi.down > long.xareu.down, 'olho-de-boi puxa para o fundo');
  assert.ok(SPECIES.robalo_flecha.shake > SPECIES.xareu.shake && SPECIES.robalo_flecha.jump > 0, 'robalo salta e sacode');
});
