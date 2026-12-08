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
