// Pacote 5 — peixes vivos: traços individuais, desconfiança, patrulha, fuga e bote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, TRAITS } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;
const IDLE = { state: 'IDLE', x: 0, y: 0 };

function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function world(seed = 1) {
  const fm = new FishManager({ rodTip: ROD_TIP, rng: seeded(seed) });
  fm.update(dt, IDLE, bounds);
  return fm;
}

const predators = (fm) => fm.fish.filter((f) => f.species !== 'sardinha');

test('A2: todo predador nasce com traços dentro das faixas e média perto de 1', () => {
  const sums = { speedFactor: 0, boldness: 0, patience: 0 };
  let n = 0;
  for (let seed = 1; seed <= 40; seed++) {
    for (const f of predators(world(seed))) {
      for (const k of Object.keys(TRAITS)) {
        assert.ok(f[k] >= TRAITS[k][0] && f[k] <= TRAITS[k][1], `${k}=${f[k]}`);
        sums[k] += f[k];
      }
      n++;
    }
  }
  for (const k of Object.keys(sums)) assert.ok(Math.abs(sums[k] / n - 1) < 0.05, `média de ${k}`);
});

test('A2: peixes da mesma espécie não são idênticos', () => {
  const xs = predators(world(3)).filter((f) => f.species === 'xareu');
  assert.ok(new Set(xs.map((f) => f.boldness.toFixed(3))).size > 1);
});

test('A2: ousadia aumenta a atração e a paciência alonga a mordida', () => {
  const fm = world();
  const [f] = predators(fm);
  const s = { triggers: { JERK: 1 } };
  const jig = { state: 'JERK', appeal: 1 };
  f.boldness = 0.7;
  const shy = fm._appeal(f, s, jig);
  f.boldness = 1.3;
  assert.ok(fm._appeal(f, s, jig) > shy);
  f.patience = 0.8;
  const short = fm._window({ window: 1 }, f);
  f.patience = 1.2;
  assert.ok(fm._window({ window: 1 }, f) > short);
});

test('API pública do FishManager continua a mesma', () => {
  const fm = world();
  for (const m of ['reset', 'setReeling', 'setGiving', 'onHookAction', 'getFightInfo', 'update']) {
    assert.equal(typeof fm[m], 'function', m);
  }
  assert.ok('strikeActive' in FishManager.prototype || 'strikeActive' in fm);
});

// ---------- A3: desconfiança ----------
import { WARINESS } from '../src/fish-ai.js';

test('A3: bote errado e escape aumentam a desconfiança, com teto', () => {
  const fm = world();
  const [f] = predators(fm);
  const jig = { state: 'JERK', x: 900, y: 500, appeal: 1 };
  Object.assign(f, { x: jig.x, y: jig.y, state: FishState.STRIKE, stateTime: 99 });
  fm.update(dt, jig, bounds); // janela vencida: errou
  assert.ok(f.wariness >= WARINESS.onMiss - 1e-9);
  for (let i = 0; i < 10; i++) fm._addWariness(f, WARINESS.onEscape);
  assert.equal(f.wariness, WARINESS.cap);
});

test('A3: desconfiança reduz atração e janela e decai com o tempo', () => {
  const fm = world();
  const [f] = predators(fm);
  const s = { triggers: { JERK: 1 }, window: 1 };
  const jig = { state: 'JERK', appeal: 1 };
  const calm = { a: fm._appeal(f, s, jig), w: fm._window(s, f) };
  f.wariness = WARINESS.cap;
  assert.ok(fm._appeal(f, s, jig) < calm.a);
  assert.ok(fm._window(s, f) < calm.w);
  f.state = FishState.PATROL;
  for (let i = 0; i < 60 * 40; i++) fm.update(dt, IDLE, bounds);
  assert.ok(f.wariness < WARINESS.cap, 'decaiu');
  assert.equal(f.wariness, 0, 'zerou em ~35 s');
});

// ---------- A1: patrulha orgânica ----------
test('A1: patrulha serpenteia (não é reta), varia a velocidade e planeia', () => {
  const fm = world(5);
  const f = predators(fm).find((p) => p.species === 'xareu');
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  Object.assign(f, { x: bounds.left + 20, y: 600, tx: bounds.right - 20, ty: 600, cooldown: 1e9 });
  let maxDev = 0;
  let minV = Infinity;
  let maxV = 0;
  for (let i = 0; i < 60 * 20; i++) {
    fm.update(dt, IDLE, bounds);
    assert.equal(f.state, FishState.PATROL);
    if (i > 60) {
      const v = Math.hypot(f.vx, f.vy);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    if (f.ty === 600 && f.tx === bounds.right - 20) maxDev = Math.max(maxDev, Math.abs(f.y - 600));
  }
  assert.ok(maxDev > 5, `desvio lateral ${maxDev.toFixed(1)}px`);
  assert.ok(minV < maxV * 0.5, `velocidade ${minV.toFixed(1)}–${maxV.toFixed(1)}`);
  assert.ok(f.x >= bounds.left && f.x <= bounds.right && f.y >= bounds.top && f.y <= bounds.bottom);
});

test('A1: determinístico com o mesmo rng', () => {
  const run = () => {
    const fm = world(9);
    for (let i = 0; i < 600; i++) fm.update(dt, IDLE, bounds);
    return predators(fm).map((f) => [f.x.toFixed(2), f.y.toFixed(2)].join(','));
  };
  assert.deepEqual(run(), run());
});

// ---------- A5: fuga em arco ----------
import { FLEE } from '../src/fish-ai.js';

function flee(species = 'xareu', x = 900, y = 420) {
  const fm = world(4);
  const f = predators(fm).find((p) => p.species === species);
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  Object.assign(f, { x, y, vx: 0, vy: 0 });
  fm._startFlee(f);
  return { fm, f };
}

test('A5: fuga mergulha em arco, desacelera e volta à patrulha', () => {
  const { fm, f } = flee('xareu', 900, 420);
  const y0 = f.y;
  const sp = [];
  for (let i = 0; i < 60 * 3; i++) {
    fm.update(dt, IDLE, bounds);
    sp.push(Math.hypot(f.vx, f.vy));
    assert.ok(f.x >= bounds.left && f.x <= bounds.right && f.y >= bounds.top && f.y <= bounds.bottom);
    if (f.state !== FishState.FLEE) break;
  }
  assert.equal(f.state, FishState.PATROL, 'termina em patrulha');
  assert.ok(f.y > y0 + 20, `mergulhou ${(f.y - y0).toFixed(0)}px`);
  assert.ok(sp[Math.floor(sp.length * 0.9)] < Math.max(...sp) * 0.6, 'desacelerou');
});

test('A5: a fuga não vai em linha reta até a borda e não ultrapassa o refúgio', () => {
  const { fm, f } = flee('xareu', 900, 420);
  const startX = f.x;
  const refuge = f.ty;
  let maxY = f.y;
  for (let i = 0; i < 60 * FLEE.duration; i++) {
    fm.update(dt, IDLE, bounds);
    maxY = Math.max(maxY, f.y);
  }
  assert.ok(Math.abs(f.x - startX) < bounds.right - bounds.left - 200, 'não cruzou a tela');
  assert.ok(maxY <= refuge + 40, 'parou perto do refúgio');
});

test('A5: perto da borda, foge para o lado aberto', () => {
  const { f } = flee('xareu', bounds.right - 30, 420);
  assert.equal(f.fleeDir, -1);
});
