import test from 'node:test';
import assert from 'node:assert/strict';
import { FishAnim, poseFor, POSES } from '../src/fish-anim.js';

test('poseFor: salto > cabeçada > cansado > nado', () => {
  assert.equal(poseFor({ jumping: true, shaking: true }), 'jump');
  assert.equal(poseFor({ shaking: true }), 'shake');
  assert.equal(poseFor({ hooked: true, stamina: 0.1 }), 'tired');
  assert.equal(poseFor({ hooked: true, stamina: 0.8 }), 'swim');
  assert.equal(poseFor({ state: 'STRIKE' }), 'strike');
  assert.equal(poseFor({ state: 'STRIKE', jumping: true }), 'jump');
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

test('com pose desenhada a deformação diminui', () => {
  const amp = (hasArt) => {
    const a = settle('shake', { hasArt });
    let m = 0;
    for (let i = 0; i < 120; i++) { a.update(1 / 60, 'shake', { hasArt }); m = Math.max(m, Math.abs(a.offset(0.5))); }
    return m;
  };
  assert.ok(amp(true) < amp(false) * 0.5);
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

test('Pacote 10: a chicotada não é reduzida pela pose desenhada e marca o frame da arrancada', async () => {
  const { FishAnim } = await import('../src/fish-anim.js');
  const peak = (hasArt) => {
    const a = new FishAnim(0);
    a.update(1 / 60, 'swim', { hasArt, state: 'PATROL' });
    a.update(1 / 60, 'swim', { hasArt, state: 'FLEE' });
    assert.equal(a.burstNow, true);
    let m = 0;
    for (let i = 0; i < 20; i++) { a.update(1 / 60, 'swim', { hasArt, state: 'FLEE' }); m = Math.max(m, Math.abs(a.offset(-0.5))); }
    return m;
  };
  assert.ok(peak(true) > peak(false) * 0.6, `${peak(true)} vs ${peak(false)}`);
});
