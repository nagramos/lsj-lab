// Pacote 5 — peixes vivos: traços individuais, desconfiança, patrulha, fuga e bote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, TRAITS, TURN_RATE, facing } from '../src/fish-ai.js';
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

// ---------- A4: investigação e bote por espécie ----------
import { APPROACH, SPECIES } from '../src/fish-ai.js';

function approach(species) {
  const fm = world(6);
  const f = predators(fm).find((p) => p.species === species);
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  const jig = { state: 'JERK', x: 1000, y: 700, appeal: 1 };
  Object.assign(f, { x: jig.x - 150, y: jig.y, vx: 0, vy: 0, interest: 0.5, patience: 1, speedFactor: 1 });
  fm._setState(f, FishState.INVESTIGATE);
  return { fm, f, jig };
}

test('A4: robalo e olho-de-boi esperam por baixo; xaréu e sororoca, de lado', () => {
  for (const [sp, below] of [['robalo_flecha', true], ['olho_de_boi', true], ['xareu', false], ['sororoca', false]]) {
    const { fm, f, jig } = approach(sp);
    let t = 0;
    while (f.state === FishState.INVESTIGATE && t < 2) { fm.update(dt, jig, bounds); t += dt; }
    const wait = [];
    // observa o ponto de espera enquanto hesita (ou na hora do bote)
    assert.ok(f.state === FishState.STRIKE || f.state === FishState.INVESTIGATE, sp);
    wait.push(f.y - jig.y);
    if (below) assert.ok(wait[0] > 15, `${sp} por baixo: dy=${wait[0].toFixed(0)}`);
    else assert.ok(Math.abs(wait[0]) < 25, `${sp} de lado: dy=${wait[0].toFixed(0)}`);
  }
});

test('A4: há hesitação antes do bote, maior na emboscada, e o bote acelera', () => {
  const timeToStrike = (sp) => {
    const { fm, f, jig } = approach(sp);
    f.interest = 1.5; // já decidido: só falta chegar e hesitar
    let t = 0;
    while (f.state !== FishState.STRIKE && t < 3) { fm.update(dt, jig, bounds); t += dt; }
    assert.equal(f.state, FishState.STRIKE, sp);
    return t;
  };
  const amb = timeToStrike('robalo_flecha');
  assert.ok(amb >= APPROACH.ambush.hesitate[0] * 0.9, `emboscada hesita (${amb.toFixed(2)} s)`);
  assert.ok(timeToStrike('xareu') >= APPROACH.chase.hesitate[0] * 0.9);

  const { fm, f, jig } = approach('xareu');
  f.interest = 1.5;
  while (f.state !== FishState.STRIKE) fm.update(dt, jig, bounds);
  const v = [];
  for (let i = 0; i < 20 && f.state === FishState.STRIKE; i++) { fm.update(dt, jig, bounds); v.push(Math.hypot(f.vx, f.vy)); }
  assert.ok(v[v.length - 1] > v[0], 'velocidade cresce no início do bote');
  assert.ok(SPECIES.xareu.strikeSpeed > 0);
});

test('A4: se o jig some durante a hesitação, o peixe não ataca no vazio', () => {
  const { fm, f, jig } = approach('olho_de_boi');
  f.interest = 1.5;
  for (let i = 0; i < 400 && f.state === FishState.INVESTIGATE; i++) fm.update(dt, jig, bounds);
  fm.update(dt, IDLE, bounds);
  fm.update(dt, IDLE, bounds);
  assert.notEqual(f.state, FishState.HOOKED);
});

// ---------- virada suave e curva fora da briga (patrulha e investigação) ----------
test('patrulha: inversão de rumo faz curva suave sem salto brusco de vx ou face', () => {
  const fm = world(11);
  const f = predators(fm).find((p) => p.species === 'xareu');
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  const v0 = SPECIES.xareu.speed * fm.u;
  Object.assign(f, {
    x: 1100, y: 600, vx: v0, vy: 0, flipX: false, face: 1,
    tx: 400, ty: 600, glideT: 0, cooldown: 1e9, stateTime: 0,
  });

  let prevVx = f.vx;
  let prevFace = facing(f);
  let maxDv = 0;
  let maxVy = 0;
  for (let i = 0; i < 120; i++) {
    fm.update(dt, IDLE, bounds);
    assert.equal(f.state, FishState.PATROL);
    maxDv = Math.max(maxDv, Math.abs(f.vx - prevVx));
    maxVy = Math.max(maxVy, Math.abs(f.vy));
    assert.ok(Math.abs(facing(f) - prevFace) <= TURN_RATE * dt + 1e-9, 'face respeita TURN_RATE');
    prevVx = f.vx;
    prevFace = facing(f);
  }
  assert.ok(maxDv < 12, `salto máximo de vx por frame: ${maxDv.toFixed(2)}`);
  assert.ok(maxVy > 15, `virada em curva deve gerar componente vertical (maxVy=${maxVy.toFixed(1)})`);
  assert.ok(f.vx < 0 && facing(f) < 0, 'completou a virada para a esquerda');
});

test('patrulha: espécie mais pesada vira mais devagar que espécie leve', () => {
  const measureHeadingTurn = (species) => {
    const fm = world(12);
    const f = predators(fm).find((p) => p.species === species);
    for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
    const v0 = SPECIES[species].speed * fm.u;
    Object.assign(f, {
      x: 1100, y: 600, vx: v0, vy: 0, flipX: false, face: 1,
      tx: 400, ty: 600, glideT: 0, cooldown: 1e9, stateTime: 0,
    });
    for (let i = 0; i < 20; i++) fm.update(dt, IDLE, bounds);
    return Math.abs(Math.atan2(f.vy, f.vx));
  };
  const lightTurn = measureHeadingTurn('sororoca');
  const heavyTurn = measureHeadingTurn('olho_de_boi');
  assert.ok(lightTurn > heavyTurn, `sororoca (${lightTurn.toFixed(2)}) > olho-de-boi (${heavyTurn.toFixed(2)})`);
});

test('investigação: entrada de costas vira progressivamente (vx/face) e ainda chega ao bote', () => {
  const fm = world(13);
  const f = predators(fm).find((p) => p.species === 'xareu');
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  const jig = { state: 'JERK', x: 800, y: 600, appeal: 1 };
  const v0 = SPECIES.xareu.speed * fm.u;
  Object.assign(f, {
    x: jig.x + 170, y: jig.y, vx: v0, vy: 0, flipX: false, face: 1,
    interest: 1.2, patience: 1, speedFactor: 1, cooldown: 0,
  });
  fm._setState(f, FishState.INVESTIGATE);

  let prevVx = f.vx;
  let prevFace = facing(f);
  let maxDv = 0;
  for (let i = 0; i < 180 && f.state === FishState.INVESTIGATE; i++) {
    fm.update(dt, jig, bounds);
    maxDv = Math.max(maxDv, Math.abs(f.vx - prevVx));
    assert.ok(Math.abs(facing(f) - prevFace) <= TURN_RATE * dt + 1e-9, 'face respeita TURN_RATE na investigação');
    prevVx = f.vx;
    prevFace = facing(f);
  }
  assert.ok(maxDv < 15, `salto máximo de vx por frame: ${maxDv.toFixed(2)}`);
  assert.equal(f.state, FishState.STRIKE, 'chegou ao bote normalmente');
});

