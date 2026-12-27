import test from 'node:test';
import assert from 'node:assert/strict';
import { FishAnim, bendSpine, bodyArt, poseFor, POSES, spinePoint } from '../src/fish-anim.js';

test('poseFor: salto > cabeçada > cansado > nado', () => {
  assert.equal(poseFor({ jumping: true, shaking: true }), 'jump');
  assert.equal(poseFor({ shaking: true }), 'shake');
  assert.equal(poseFor({ hooked: true, stamina: 0.1 }), 'tired');
  assert.equal(poseFor({ hooked: true, stamina: 0.8 }), 'swim');
  assert.equal(poseFor({ state: 'STRIKE' }), 'strike');
  assert.equal(poseFor({ state: 'STRIKE', jumping: true }), 'jump');
  assert.equal(poseFor({ species: 'sardinha', state: 'FLEE' }), 'fight');
  assert.equal(poseFor({}), 'swim');
  for (const p of POSES) assert.ok(typeof p === 'string');
});

function settle(pose, opts) {
  const a = new FishAnim(1);
  for (let i = 0; i < 120; i++) a.update(1 / 60, pose, opts);
  return a;
}

test('salto arqueia o corpo: extremidades abaixo do centro', () => {
  const a = settle('jump');
  // média sobre a fase para ignorar a onda
  let ends = 0; let mid = 0;
  for (let i = 0; i < 60; i++) { a.update(1 / 60, 'jump'); ends += a.offset(0.5) + a.offset(-0.5); mid += 2 * a.offset(0); }
  assert.ok(ends / 60 > mid / 60 + 0.1, 'cabeça e cauda caem em relação ao centro');
});

test('deslocamentos são finitos e limitados em todas as poses', () => {
  for (const pose of ['swim', 'shake', 'jump', 'tired', 'strike']) {
    const a = settle(pose, { hooked: true, speed: 500 });
    for (let u = -0.5; u <= 0.5; u += 0.05) {
      const o = a.offset(u);
      assert.ok(Number.isFinite(o) && Math.abs(o) < 0.3, `${pose} u=${u} o=${o}`);
    }
  }
});

test('sacudida e salto dobram o corpo para os dois lados, sem pular entre quadros', () => {
  for (const pose of ['shake', 'jump']) {
    const a = settle(pose);
    let lo = 0; let hi = 0; let jump = 0; let prev = a.offset(0.5);
    for (let i = 0; i < 120; i++) {
      a.update(1 / 60, pose);
      const o = a.offset(0.5);
      jump = Math.max(jump, Math.abs(o - prev));
      lo = Math.min(lo, o); hi = Math.max(hi, o); prev = o;
    }
    assert.ok(lo < -0.02 && hi > 0.05, `${pose} ${lo} ${hi}`);
    assert.ok(jump < 0.06, `${pose} salto por quadro ${jump}`);
  }
});

test('nenhuma troca de ação faz o corpo pular: a forma muda aos poucos', () => {
  const a = settle('swim', { hooked: true });
  for (const pose of ['shake', 'swim', 'jump', 'tired', 'strike', 'swim']) {
    for (let i = 0; i < 20; i++) {
      const before = [-0.5, 0, 0.5].map((u) => a.offset(u));
      a.update(1 / 60, pose, { hooked: true });
      [-0.5, 0, 0.5].forEach((u, j) => assert.ok(Math.abs(a.offset(u) - before[j]) < 0.07, `${pose} quadro ${i} u=${u}`));
    }
  }
});

test('a boca abre no bote, na sacudida e no salto; sem a arte, usa o desenho de nado', () => {
  const art = { mouth: 'boca', front: 'frente' };
  for (const pose of ['strike', 'shake', 'jump']) assert.equal(bodyArt(pose, art), 'boca');
  for (const pose of ['swim', 'fight', 'tired']) assert.equal(bodyArt(pose, art), null);
  assert.equal(bodyArt('strike', {}), null);
});

const COLS = 24;
const spineOf = (off, face = 1) => {
  const us = Array.from({ length: COLS }, (_, i) => i / (COLS - 1) - 0.5);
  return bendSpine(us.map(off), us.map((u) => u * face), COLS, { x: [], y: [], nx: [], ny: [] });
};

test('bendSpine: reto não muda nada; dobrado conserva o comprimento e gira as colunas', () => {
  const flat = spineOf(() => 0);
  flat.x.forEach((x, i) => assert.ok(Math.abs(x - (i / (COLS - 1) - 0.5)) < 1e-9 && flat.y[i] === 0 && flat.ny[i] === 1));
  for (const face of [1, -1]) {
    const s = spineOf((u) => 0.12 * 4 * u * u, face);
    let len = 0;
    for (let i = 1; i < COLS; i++) len += Math.hypot(s.x[i] - s.x[i - 1], s.y[i] - s.y[i - 1]);
    assert.ok(Math.abs(len - 1) < 1e-6, `comprimento ${len}`);
    assert.ok(s.y[0] > 0.05 && s.y[COLS - 1] > 0.05, 'cabeça e cauda para baixo');
    // a direção da barriga é perpendicular à espinha
    const tx = s.x[COLS - 1] - s.x[COLS - 3]; const ty = s.y[COLS - 1] - s.y[COLS - 3];
    assert.ok(Math.abs(tx * s.nx[COLS - 2] + ty * s.ny[COLS - 2]) < 0.01);
  }
});

test('as dobras mais fortes não cruzam o corpo (xaréu, o mais alto)', () => {
  const half = 0.17; // meia altura do corpo sem as nadadeiras, em comprimentos
  for (const pose of ['shake', 'jump', 'strike', 'swim']) {
    const a = settle(pose, { hooked: pose === 'swim' });
    a.startKick(1);
    for (let f = 0; f < 60; f++) {
      a.update(1 / 60, pose, { hooked: true });
      const s = spineOf((u) => a.offset(u));
      for (let i = 1; i < COLS; i++) {
        for (const v of [-half, half]) {
          assert.ok(s.x[i] + s.nx[i] * v > s.x[i - 1] + s.nx[i - 1] * v, `${pose} quadro ${f} coluna ${i}`);
        }
      }
    }
  }
});

test('spinePoint: o anzol acompanha a boca desenhada', () => {
  const flat = spinePoint(spineOf(() => 0), COLS, 0.47, 0.03);
  assert.ok(Math.abs(flat.x - 0.47) < 1e-9 && Math.abs(flat.y - 0.03) < 1e-9);
  assert.ok(spinePoint(spineOf((u) => 0.1 * 4 * u * u), COLS, 0.47, 0.03).y > 0.08, 'cabeça baixa leva o anzol junto');
});

test('cabeça fica parada no nado; cauda se mexe mais', () => {
  const a = settle('swim');
  let head = 0; let tail = 0;
  for (let i = 0; i < 120; i++) { a.update(1 / 60, 'swim'); head = Math.max(head, Math.abs(a.offset(0.5))); tail = Math.max(tail, Math.abs(a.offset(-0.5))); }
  assert.ok(tail > head * 5);
});

import { fitPose, POSE_ART } from '../src/fish-anim.js';
import { existsSync } from 'node:fs';

test('fitPose mantém a largura do nado e muda só a altura', () => {
  const r = fitPose(1024, 512, 879);
  assert.equal(r.w, 879);
  assert.equal(Math.round(r.h), 440);
});

test('toda pose registrada em POSE_ART tem o arquivo no repositório', () => {
  for (const [sp, poses] of Object.entries(POSE_ART)) {
    for (const p of poses) assert.ok(existsSync(new URL(`../assets/peixes/${sp}_${p}.png`, import.meta.url)), `${sp}_${p}.png`);
  }
});

import { catchImage } from '../src/fish-anim.js';
test('catchImage usa a pose catch quando existe, senão o sprite de nado', () => {
  assert.equal(catchImage('sororoca'), './assets/peixes/sororoca_catch.png');
  for (const sp of ['xareu', 'robalo_flecha', 'olho_de_boi']) assert.equal(catchImage(sp), `./assets/peixes/${sp}_catch.png`);
  assert.equal(catchImage('sardinha'), './assets/peixes/sardinha.png');
});

test('A8: depthTint escurece com a profundidade, sem mexer na superfície', async () => {
  const { depthTint, DEPTH_TINT } = await import('../src/fish-anim.js');
  assert.equal(depthTint(DEPTH_TINT.top - 50), 0xffffff, 'acima/na superfície: cor original');
  const rgb = (c) => [c >> 16, (c >> 8) & 255, c & 255];
  const mid = rgb(depthTint((DEPTH_TINT.top + DEPTH_TINT.bottom) / 2));
  const deep = rgb(depthTint(DEPTH_TINT.bottom + 100));
  for (let i = 0; i < 3; i++) assert.ok(deep[i] < mid[i] && mid[i] < 255);
  assert.ok(deep[0] < deep[2], 'o fundo puxa para o azul');
  assert.ok(deep[0] >= 130, 'escurecimento leve: o peixe ainda aparece');
});

// ---------- Pacote 7: A7, chicotada de cauda e bote ----------
import { KICK } from '../src/fish-anim.js';

const tailSwing = (a, pose, opts, frames) => {
  let m = 0;
  for (let i = 0; i < frames; i++) { a.update(1 / 60, pose, opts); m = Math.max(m, Math.abs(a.offset(-0.5))); }
  return m;
};

test('A7: entrar em FLEE dá uma chicotada de cauda que some sozinha', () => {
  const calm = settle('swim', { speed: 200, state: 'PATROL' });
  const base = tailSwing(calm, 'swim', { speed: 200, state: 'PATROL' }, 30);
  const a = settle('swim', { speed: 200, state: 'PATROL' });
  const burst = tailSwing(a, 'swim', { speed: 200, state: 'FLEE' }, 20);
  assert.ok(burst > base * 1.8, `cauda ${burst} vs ${base}`);
  for (let i = 0; i < 60 * KICK.time; i++) a.update(1 / 60, 'swim', { speed: 200, state: 'FLEE' });
  assert.equal(a.kick, 0, 'chicotada acaba');
  assert.ok(tailSwing(a, 'swim', { speed: 200, state: 'FLEE' }, 30) < burst * 0.7, 'não repete enquanto segue em fuga');
});

test('A7: rasante também começa com chicotada e usa a pose de bote', () => {
  const a = settle('swim', { state: 'PATROL' });
  a.update(1 / 60, 'swim', { state: 'PATROL', raiding: true });
  assert.ok(a.kick > 0.9);
  assert.equal(poseFor({ state: 'PATROL', raiding: true }), 'strike');
});

test('A7: no bote o corpo estica e afina; fora dele volta ao normal', () => {
  const a = settle('strike', { speed: 300, vy: 0, state: 'STRIKE' });
  const s = a.stretch();
  assert.ok(s.sx > 1.08 && s.sy < 0.95, JSON.stringify(s));
  for (let i = 0; i < 60; i++) a.update(1 / 60, 'swim', { speed: 100 });
  const n = a.stretch();
  assert.ok(Math.abs(n.sx - 1) < 0.01 && Math.abs(n.sy - 1) < 0.01);
  // peixe fisgado não estica (pose de briga é outra)
  assert.ok(settle('strike', { hooked: true }).stretch().sx < 1.01);
});

test('A7: no bote a cabeça inclina para o lado do mergulho', () => {
  const head = (vy) => {
    const a = settle('strike', { speed: 300, vy, state: 'STRIKE' });
    let m = 0;
    for (let i = 0; i < 60; i++) { a.update(1 / 60, 'strike', { speed: 300, vy, state: 'STRIKE' }); m += a.offset(0.5); }
    return m / 60;
  };
  assert.ok(head(250) > 0.02 && head(-250) < -0.02);
});

test('Pacote 10: ondulação acompanha a velocidade fora da briga (planando vs rápido)', () => {
  const slow = settle('swim', { speed: 15, state: 'PATROL' });
  const fast = settle('swim', { speed: 220, state: 'FLEE' });
  assert.ok(fast.cur.freq > slow.cur.freq * 2, `freq ${fast.cur.freq.toFixed(2)} vs ${slow.cur.freq.toFixed(2)}`);
  assert.ok(fast.cur.amp > slow.cur.amp * 2, `amp ${fast.cur.amp.toFixed(4)} vs ${slow.cur.amp.toFixed(4)}`);
});

import { poseFade, turnView } from '../src/fish-anim.js';

test('Pacote 11: fitPose ajusta front/back pela altura do nado (swimH)', () => {
  const f = fitPose(512, 512, 879, 256, 'front');
  assert.equal(f.h, 256);
  assert.equal(f.w, 256);
  const b = fitPose(400, 500, 879, 250, 'back');
  assert.equal(b.h, 250);
  assert.equal(b.w, 200);
});

test('a virada não troca a pose: o desenho do corpo segue o mesmo com qualquer face', () => {
  for (const face of [1, 0.4, 0, -0.4, -1]) assert.equal(poseFor({ face, species: 'xareu', turnBack: true }), 'swim');
});

test('turnView escolhe a vista pedida, a outra se faltar, ou nenhuma', () => {
  assert.equal(turnView(false, { front: 1, back: 1 }), 'front');
  assert.equal(turnView(true, { front: 1, back: 1 }), 'back');
  assert.equal(turnView(true, { front: 1 }), 'front');
  assert.equal(turnView(false, {}), null);
});

test('troca de pose: sempre há um desenho opaco e o bote aparece em até 0,05 s', () => {
  for (const pose of ['strike', 'shake', 'swim']) {
    for (let t = 0; t <= 0.2; t += 0.005) {
      const [a, b] = poseFade(pose, t);
      assert.ok(Math.max(a, b) > 0.95, `${pose} t=${t.toFixed(3)} ${a} ${b}`);
    }
  }
  assert.deepEqual(poseFade('strike', 0.05), [1, 0]);
  assert.deepEqual(poseFade('swim', 9), [1, 0]);
});
