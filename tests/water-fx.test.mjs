import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WATER_LOOK, waterLook, FX, FxPool, FxGovernor, fxTierFromQuery, glCompileCheck,
  jigEntryFx, strikeFx, hookFx, jumpFx, reentryFx,
} from '../src/water-fx.js';
import { LIGHTS } from '../src/jigs.js';

const WATER = 360;
const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const kinds = (pool) => pool.items.filter((p) => p.alive).map((p) => p.kind);

test('WATER_LOOK cobre as 4 luzes e gradua cáusticas/especular por clima', () => {
  for (const l of LIGHTS) {
    const w = WATER_LOOK[l];
    assert.ok(w, `falta ${l}`);
    for (const k of ['spec', 'foam', 'wave', 'caustic', 'rayFloor']) assert.equal(typeof w[k], 'number', `${l}.${k}`);
    assert.equal(w.causticColor.length, 3);
    assert.equal(w.glint.length, 3);
  }
  const c = (l) => WATER_LOOK[l].caustic;
  assert.ok(c('sol') >= c('golden') && c('golden') > c('nublado') && c('nublado') > c('noite'));
  assert.ok(c('noite') > 0 && c('noite') < 0.15, 'noite: mínimo, mas não zero');
  const [r, , b] = WATER_LOOK.noite.causticColor;
  assert.ok(b > r, 'noite azulada');
  assert.ok(WATER_LOOK.noite.rayFloor > 0, 'luar fraco à noite');
  assert.ok(WATER_LOOK.sol.spec > WATER_LOOK.nublado.spec);
  assert.equal(waterLook('inexistente'), WATER_LOOK.golden);
});

test('FxPool tem tamanho fixo e descarta emissões com o pool cheio', () => {
  const pool = new FxPool(10);
  for (let i = 0; i < 25; i++) pool.emit(FX.DROP, 0, WATER, { vy: -100 });
  assert.equal(pool.count, 10);
  assert.equal(pool.items.length, 10);
  pool.clear();
  assert.equal(pool.count, 0);
});

test('bolhas sobem e estouram na superfície; gotas caem de volta e somem', () => {
  const pool = new FxPool(8);
  const bubble = pool.emit(FX.BUBBLE, 100, WATER + 80, { life: 10 });
  const drop = pool.emit(FX.DROP, 200, WATER, { vy: -300, r: 2, life: 10 });
  let minDropY = WATER;
  for (let i = 0; i < 240; i++) {
    pool.step(1 / 60, WATER, i / 60);
    if (drop.alive) minDropY = Math.min(minDropY, drop.y);
  }
  assert.equal(bubble.alive, false, 'bolha estourou');
  assert.equal(drop.alive, false, 'gota voltou para a água');
  assert.ok(minDropY < WATER - 30, 'gota subiu antes de cair');
  assert.equal(pool.count, 0);
});

test('gota grande deixa espuma ao cair; anel cresce e some', () => {
  const pool = new FxPool(8);
  pool.emit(FX.DROP, 50, WATER, { vy: -200, r: 4, life: 10 });
  const ring = pool.emit(FX.RING, 0, WATER, { r: 5, vr: 50, life: 0.5 });
  pool.step(0.25, WATER);
  assert.ok(ring.r > 5 && ring.alpha < 1);
  for (let i = 0; i < 40; i++) pool.step(1 / 60, WATER);
  assert.ok(kinds(pool).includes(FX.FOAM), 'espuma da gota');
  assert.equal(ring.alive, false);
});

test('presets emitem os tipos esperados (jig, ataque, fisgada, salto, reentrada)', () => {
  const rng = seeded();
  const run = (fn) => { const p = new FxPool(200); fn(p); return kinds(p); };
  const entry = run((p) => jigEntryFx(p, 500, WATER, rng));
  assert.ok(entry.includes(FX.DROP) && entry.includes(FX.BUBBLE) && entry.includes(FX.RING) && entry.includes(FX.FOAM));
  const strike = run((p) => strikeFx(p, 500, 600, rng));
  assert.ok(strike.length > 0 && strike.every((k) => k === FX.BUBBLE));
  const hook = run((p) => hookFx(p, 500, 600, rng));
  assert.ok(hook.includes(FX.SPARK) && hook.includes(FX.RING) && hook.includes(FX.BUBBLE));
  const jump = run((p) => jumpFx(p, 500, WATER, 1, rng));
  const big = run((p) => reentryFx(p, 500, WATER, 1.4, rng));
  const small = run((p) => reentryFx(p, 500, WATER, 0.8, rng));
  assert.ok(jump.includes(FX.DROP) && jump.includes(FX.FOAM));
  assert.ok(big.filter((k) => k === FX.DROP).length > small.filter((k) => k === FX.DROP).length, 'peixe maior respinga mais');
  // bolhas da entrada nascem embaixo d'água
  const p = new FxPool(200);
  jigEntryFx(p, 500, WATER, rng);
  for (const it of p.items) if (it.alive && it.kind === FX.BUBBLE) assert.ok(it.y > WATER);
});

test('presets sem pool cheio não passam do limite em sequência rápida', () => {
  const pool = new FxPool(160);
  const rng = seeded(3);
  for (let i = 0; i < 10; i++) { jumpFx(pool, 300, WATER, 1.4, rng); reentryFx(pool, 300, WATER, 1.4, rng); }
  assert.equal(pool.count, 160);
  for (let i = 0; i < 600; i++) pool.step(1 / 60, WATER, i / 60);
  assert.equal(pool.count, 0, 'tudo morre em até 10 s');
});

test('FxGovernor só derruba a qualidade com FPS baixo sustentado', () => {
  const g = new FxGovernor({ start: 2, holdS: 3 });
  for (let i = 0; i < 600; i++) g.update(1 / 60);
  assert.equal(g.tier, 2, '60 FPS mantém tudo');
  for (let i = 0; i < 20; i++) g.update(1 / 20); // engasgo de 1 s
  for (let i = 0; i < 120; i++) g.update(1 / 60);
  assert.equal(g.tier, 2, 'engasgo curto não derruba');
  let changed = 0;
  for (let i = 0; i < 30 * 5; i++) if (g.update(1 / 30)) changed++;
  assert.equal(g.tier, 1);
  assert.equal(changed, 1);
  g.update(0); // pausado: ignora
  for (let i = 0; i < 30 * 10; i++) g.update(1 / 30);
  assert.equal(g.tier, 0);
  assert.equal(g.update(1), false, 'no tier 0 não desce mais');
});

test('fxTierFromQuery lê ?fx', () => {
  assert.equal(fxTierFromQuery(''), 2);
  assert.equal(fxTierFromQuery('?fx=baixo'), 0);
  assert.equal(fxTierFromQuery('?luz=noite&fx=medio'), 1);
  assert.equal(fxTierFromQuery('?fx=xyz'), 2);
});

test('glCompileCheck: fallback quando não há WebGL ou o shader falha', () => {
  assert.equal(glCompileCheck(null, 'v', 'f').ok, false);
  const fakeGl = (failOn) => ({
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    deleted: 0,
    createShader(type) { return { type }; },
    shaderSource() {}, compileShader() {},
    getShaderParameter(s) { return failOn !== s.type; },
    getShaderInfoLog() { return 'ERROR: 0:1 erro'; },
    createProgram() { return {}; }, attachShader() {}, linkProgram() {},
    getProgramParameter() { return failOn !== 'link'; },
    getProgramInfoLog() { return 'link falhou'; },
    deleteShader() { this.deleted++; }, deleteProgram() { this.deleted++; },
  });
  const ok = fakeGl(null);
  assert.deepEqual(glCompileCheck(ok, 'v', 'f'), { ok: true, log: '' });
  assert.equal(ok.deleted, 3, 'limpa shaders e programa');
  const badFrag = glCompileCheck(fakeGl(2), 'v', 'f');
  assert.equal(badFrag.ok, false);
  assert.match(badFrag.log, /erro/);
  assert.equal(glCompileCheck(fakeGl('link'), 'v', 'f').ok, false);
  const throws = { createShader() { throw new Error('context lost'); } };
  assert.equal(glCompileCheck(throws, 'v', 'f').ok, false);
});
