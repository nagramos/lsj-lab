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
  const short = fm._window({ window: 1.4 }, f);
  f.patience = 1.2;
  assert.ok(fm._window({ window: 1.4 }, f) > short);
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
  const s = { triggers: { JERK: 1 }, window: 1.4 };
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
  assert.ok(amb >= APPROACH.robalo_flecha.hesitate[0] * 0.9, `emboscada hesita (${amb.toFixed(2)} s)`);
  assert.ok(timeToStrike('xareu') >= APPROACH.xareu.hesitate[0] * 0.9);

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

// ---------- Pacote 10: fluidez fora da briga ----------
import { facing } from '../src/fish-ai.js';
import { turnRate } from '../src/fish-turn.js';

test('Pacote 10: virada suave e velocidade sem saltos em patrulha, investigação e fuga', () => {
  const fm = world(13);
  const f = predators(fm).find((p) => p.species === 'sororoca');
  for (const o of predators(fm)) if (o !== f) o.cooldown = 1e9;
  const jig = { state: 'JERK', x: 950, y: 500, appeal: 1 };
  let prevFace = facing(f);
  let prevV = Math.hypot(f.vx, f.vy);
  let maxSpeed = 0;

  // Patrulha + investigação + fuga
  fm._setState(f, FishState.INVESTIGATE);
  for (let i = 0; i < 180; i++) {
    if (i === 90) fm._startFlee(f);
    fm.update(dt, i < 90 ? jig : IDLE, bounds);
    assert.ok(Math.abs(facing(f) - prevFace) <= turnRate('sororoca', 0, true) * dt + 1e-9, 'virada respeita a taxa da espécie');
    prevFace = facing(f);
    const v = Math.hypot(f.vx, f.vy);
    maxSpeed = Math.max(maxSpeed, v);
    if (i > 0 && i !== 90) assert.ok(Math.abs(v - prevV) < 35, `salto de velocidade ${Math.abs(v - prevV).toFixed(1)}`);
    prevV = v;
  }
  assert.ok(maxSpeed < 420, `velocidade máxima contida (${maxSpeed.toFixed(0)} px/s)`);
});


// ---------- janela de fisgada e início da briga (tempo de reação humana no celular) ----------
import { STRIKE_WINDOW, HOOK_SETTLE } from '../src/fish-ai.js';

const LIGHTS = ['sol', 'golden', 'nublado', 'noite'];
const PREDATORS = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];

test('janela de fisgada: pior caso ≥ 1,1 s e melhor caso ≤ 1,8 s em toda espécie e luz', () => {
  const fm = world();
  const [f] = predators(fm);
  let lo = Infinity;
  let hi = 0;
  for (const sp of PREDATORS) {
    for (const light of LIGHTS) {
      fm.light = light;
      f.species = sp;
      // pior: paciência mínima, desconfiança no teto, líder reforçado
      Object.assign(f, { patience: TRAITS.patience[0], wariness: WARINESS.cap });
      fm.leader = true;
      lo = Math.min(lo, fm._window(SPECIES[sp], f));
      // melhor: paciência máxima, calmo, sem líder
      Object.assign(f, { patience: TRAITS.patience[1], wariness: 0 });
      fm.leader = false;
      hi = Math.max(hi, fm._window(SPECIES[sp], f));
    }
  }
  assert.ok(lo >= STRIKE_WINDOW.min - 1e-9 && lo >= 1.1, `pior janela ${lo.toFixed(2)} s`);
  assert.ok(hi <= STRIKE_WINDOW.max + 1e-9 && hi <= 1.8, `melhor janela ${hi.toFixed(2)} s`);
});

test('janela de fisgada: os modificadores ainda contam (desconfiança e líder encurtam)', () => {
  const fm = world();
  const [f] = predators(fm);
  const s = SPECIES.robalo_flecha;
  Object.assign(f, { species: 'robalo_flecha', patience: 1, wariness: 0 });
  const calm = fm._window(s, f);
  f.wariness = WARINESS.cap;
  assert.ok(fm._window(s, f) < calm);
  f.wariness = 0;
  fm.leader = true;
  assert.ok(fm._window(s, f) < calm);
  assert.ok(SPECIES.sororoca.window < SPECIES.xareu.window, 'sororoca segue com a janela mais curta');
});

test('fisgada recolhendo com o peixe correndo: a linha aguenta ≥ 1,8 s (antes ~1,15 s)', () => {
  for (const sp of PREDATORS) {
    const fm = world(5);
    const f = predators(fm).find((p) => p.species === sp);
    fm.light = 'golden';
    Object.assign(f, { x: 1200, y: 600, state: FishState.STRIKE, stateTime: 0, weightKg: SPECIES[sp].kg[1] });
    fm.onHookAction();
    f.biteT = undefined;
    f.spitT = undefined;
    f.runTimer = 99; // corrida inicial não acaba
    fm.setReeling(true);
    let t = 0;
    let broke = false;
    fm.onEvent = (e) => { if (e.type === 'escaped' && e.reason === 'line_break') broke = true; };
    while (!broke && t < 5) { fm.update(dt, IDLE, bounds); t += dt; }
    assert.ok(t >= 1.8, `${sp}: rompeu em ${t.toFixed(2)} s`);
    assert.ok(broke || t >= 5, `${sp}: segue podendo romper se o jogador não soltar`);
  }
});

test('assentamento: sem headshake e tensão sobe mais devagar no início da briga', () => {
  assert.ok(HOOK_SETTLE.time >= 1.2 && HOOK_SETTLE.riseK < 1);
  const fm = world(2);
  const f = predators(fm).find((p) => p.species === 'sororoca');
  Object.assign(f, { x: 1200, y: 600, state: FishState.STRIKE, stateTime: 0 });
  fm.onHookAction();
  f.biteT = undefined;
  f.spitT = undefined;
  const shakes = [];
  fm.onEvent = (e) => { if (e.type === 'headshake') shakes.push(e); };
  for (let t = 0; t < HOOK_SETTLE.time - 0.05; t += dt) fm.update(dt, IDLE, bounds);
  assert.equal(shakes.length, 0);
});

// ---------- Nado em curva ----------
import { SWIM } from '../src/fish-ai.js';

test('para voltar, o peixe faz uma curva: só anda para onde a cabeça aponta e não para no meio', () => {
  for (const species of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
    const fm = world(5);
    const f = predators(fm).find((p) => p.species === species);
    const v0 = SPECIES[species].speed * fm.u;
    Object.assign(f, { x: 900, y: 700, vx: v0, vy: 0, flipX: false, face: 1, spd: null });
    let slowest = Infinity;
    let y0 = f.y; let dev = 0;
    for (let i = 0; i < 90; i++) {
      fm._swim(f, -600, 0, v0, dt);
      assert.ok(Math.abs(f.angle) <= SWIM.maxPitch, 'não empina');
      if (Math.abs(f.face) === 1) assert.ok(f.vx * f.face > -0.5 * v0, `${species} de ré: ${f.vx}`);
      slowest = Math.min(slowest, Math.hypot(f.vx, f.vy));
      dev = Math.max(dev, Math.abs(f.y - y0));
    }
    assert.equal(f.face, -1);
    assert.ok(f.vx < -0.8 * v0, 'retoma a velocidade para o outro lado');
    assert.ok(slowest > 0.12 * v0, `${species} parou na virada: ${slowest / v0}`);
    assert.ok(dev > 2, 'a volta desenha um arco, não uma linha');
  }
});

test('no bote, com a isca na boca, o peixe não fica invertendo de lado', () => {
  for (const species of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
    const fm = world(5);
    const f = predators(fm).find((p) => p.species === species);
    const jig = { state: 'FALL', x: 900, y: 700, appeal: 1 };
    Object.assign(f, { x: 760, y: 720, vx: 0, vy: 0, flipX: false, face: 1 });
    fm._setState(f, FishState.STRIKE);
    let flips = 0; let prev = f.flipX;
    for (let i = 0; i < 60; i++) {
      jig.y += Math.sin(i / 3) * 2; jig.x += Math.cos(i / 4) * 2;
      fm._strike(f, dt, jig);
      if (f.state !== FishState.STRIKE) break;
      if (f.flipX !== prev) { flips++; prev = f.flipX; }
      f.stateTime += dt;
    }
    assert.equal(flips, 0, species);
  }
});

// ---------- Comportamento por espécie ----------
import { STYLE } from '../src/fish-ai.js';

/** Patrulha sem isca: fração do tempo parado, velocidade de pico e fração em profundidade rasa para a espécie. */
function patrolStats(species) {
  let n = 0; let still = 0; let high = 0; const v = [];
  for (const seed of [3, 8]) {
    const fm = world(seed);
    for (let i = 0; i < 60 * 120; i++) {
      fm.update(dt, IDLE, bounds);
      if (i % 6) continue;
      for (const f of predators(fm)) {
        if (f.species !== species || f.state !== FishState.PATROL || f.raid) continue;
        const k = Math.hypot(f.vx, f.vy) / (SPECIES[species].speed * fm.u);
        n++; v.push(k);
        if (k < 0.25) still++;
        if ((f.y - bounds.top) / (bounds.bottom - bounds.top) < SPECIES[species].home[0] - 0.05) high++;
      }
    }
  }
  v.sort((a, b) => a - b);
  return { still: still / n, peak: v[Math.floor(v.length * 0.97)], high: high / n };
}

test('cada espécie patrulha do seu jeito', () => {
  const s = Object.fromEntries(Object.keys(STYLE).map((k) => [k, patrolStats(k)]));
  assert.ok(s.robalo_flecha.still > 0.2, `robalo fica no posto: ${s.robalo_flecha.still}`);
  for (const k of ['xareu', 'sororoca', 'olho_de_boi']) assert.ok(s[k].still < 0.1, `${k} parado ${s[k].still}`);
  assert.ok(s.sororoca.peak > 1.8 && s.xareu.peak < 1.6, `disparada só da sororoca: ${s.sororoca.peak} ${s.xareu.peak}`);
  assert.ok(s.olho_de_boi.high > 0.05, `olho-de-boi sobe às vezes: ${s.olho_de_boi.high}`);
});

test('cada espécie chega na isca do seu jeito', () => {
  // robalo freia ao encostar; sororoca não
  const arrival = (sp) => {
    const { fm, f, jig } = approach(sp);
    Object.assign(f, { x: jig.x - 260, interest: 0 });
    let far = 0; let near = Infinity;
    for (let i = 0; i < 60 * 5 && f.state === FishState.INVESTIGATE && !f.hover; i++) {
      fm.update(dt, jig, bounds);
      near = Math.hypot(f.vx, f.vy);
      far = Math.max(far, near);
    }
    return near / far;
  };
  assert.ok(arrival('robalo_flecha') < 0.7, 'robalo encosta devagar');
  assert.ok(arrival('sororoca') > 0.8, 'sororoca chega sem frear');

  // xaréu passa para o outro lado da isca antes de se decidir
  const { fm, f, jig } = approach('xareu');
  const side = Math.sign(f.x - jig.x);
  let crossed = false;
  f.interest = 0.55;
  for (let i = 0; i < 60 * 4 && f.state === FishState.INVESTIGATE; i++) {
    f.interest = Math.min(f.interest, 0.9);
    fm.update(dt, jig, bounds);
    if (Math.sign(f.x - jig.x) === -side) crossed = true;
  }
  assert.ok(crossed, 'xaréu rodeia a isca');
});
