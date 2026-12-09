import test from 'node:test';
import assert from 'node:assert/strict';
import { Camera25D, WORLD, WORLD_EXT } from '../src/camera.js';

const viewport = (cam) => {
  const half = { w: cam.viewWidth / (2 * cam.scale), h: cam.viewHeight / (2 * cam.scale) };
  return { l: cam.x - half.w, r: cam.x + half.w, t: cam.y - half.h, b: cam.y + half.h };
};

for (const [w, h] of [[390, 844], [844, 390], [1920, 1080], [768, 1024]]) {
  test(`nunca mostra nada fora do mundo + faixas extras (${w}x${h})`, () => {
    const cam = new Camera25D();
    cam.resize(w, h);
    const targets = [
      { x: 300, y: 280, vx: 0, vy: 0, state: 'IDLE' },
      { x: 900, y: 200, vx: 900, vy: -200, state: 'CAST' },
      { x: 1900, y: 1040, vx: 0, vy: 70, state: 'FALL' },
      { x: 20, y: 20, vx: 0, vy: 0, state: 'RETRIEVE' },
    ];
    cam.snap(targets[0]);
    for (const t of targets) {
      for (let i = 0; i < 400; i++) {
        cam.update(1 / 60, t);
        const v = viewport(cam);
        const eps = 0.5;
        assert.ok(v.l >= WORLD_EXT.left - eps && v.r <= WORLD_EXT.right + eps, 'x fora');
        assert.ok(v.t >= WORLD_EXT.top - eps && v.b <= WORLD_EXT.bottom + eps, 'y fora');
        if (cam.zoom >= 1) {
          // zoom fechado: só o mundo
          assert.ok(v.l >= -eps && v.r <= WORLD.width + eps && v.t >= -eps && v.b <= WORLD.height + eps);
        }
      }
    }
  });
}

test('zoom abre no arremesso e fecha no jig ao cair na água', () => {
  const cam = new Camera25D();
  cam.resize(390, 844);
  cam.snap({ x: 300, y: 240, state: 'IDLE' });
  for (let i = 0; i < 200; i++) cam.update(1 / 60, { x: 1200, y: 300, vx: 800, vy: 0, state: 'CAST' });
  const open = cam.zoom;
  for (let i = 0; i < 300; i++) cam.update(1 / 60, { x: 1500, y: 400, vx: 0, vy: 70, state: 'FALL' });
  assert.ok(open < 0.8, `zoom aberto no arremesso (${open})`);
  assert.ok(cam.zoom > 1.4, `fecha no jig (${cam.zoom})`);
});

test('zoom inicial no jig abre com a força do arremesso', () => {
  const cam = new Camera25D();
  cam.resize(390, 844);
  cam.power = 0;
  cam.snap({ x: 300, y: 280, state: 'IDLE' });
  const close = cam.zoom;
  cam.power = 1;
  for (let i = 0; i < 300; i++) cam.update(1 / 60, { x: 300, y: 280, state: 'IDLE' });
  assert.ok(close >= 1.4, `fechado sem força (${close})`);
  assert.ok(cam.zoom < close - 0.5, `abre com força (${cam.zoom})`);
});

test('base reservada: o alvo fica acima dos botões', () => {
  const cam = new Camera25D();
  cam.resize(390, 844);
  cam.insetBottom = 844 * 0.27;
  cam.snap({ x: 1000, y: 1000, state: 'FIGHT' });
  for (let i = 0; i < 300; i++) cam.update(1 / 60, { x: 1000, y: 1000, state: 'FIGHT' });
  const screenY = (1000 - cam.y) * cam.scale + cam.usableHeight / 2;
  assert.ok(screenY <= cam.usableHeight, `alvo em ${screenY.toFixed(0)} dentro de ${cam.usableHeight}`);
});

test('A13a: antecipação suavizada — o alvo parar de repente (splash) não dá tranco na câmera', () => {
  const cam = new Camera25D();
  cam.resize(390, 844);
  cam.snap({ x: 900, y: 360, state: 'FALL' });
  for (let i = 0; i < 120; i++) cam.update(1 / 60, { x: 900, y: 360, vx: 0, vy: 0, state: 'FALL' });
  let prevX = cam.x, prevStep = 0, worstJerk = 0;
  for (let i = 0; i < 60; i++) {
    const moving = i < 20;
    cam.update(1 / 60, { x: 900, y: 360, vx: moving ? 900 : 0, vy: 0, state: 'FALL' });
    const step = cam.x - prevX;
    if (i > 0) worstJerk = Math.max(worstJerk, Math.abs(step - prevStep));
    prevStep = step; prevX = cam.x;
  }
  assert.ok(worstJerk < 0.4, `maior mudança de passo por frame: ${worstJerk.toFixed(2)} px`);
});

test('A14: viewRect cobre exatamente a área útil da tela (+ margem)', () => {
  const cam = new Camera25D();
  cam.resize(390, 844);
  cam.insetBottom = 200;
  cam.snap({ x: 1000, y: 700, state: 'FALL' });
  const r = cam.viewRect(0);
  assert.ok(Math.abs((r.right - r.left) * cam.scale - 390) < 1e-6);
  assert.ok(Math.abs((r.bottom - r.top) * cam.scale - 644) < 1e-6);
  assert.ok(r.left < cam.x && cam.x < r.right && r.top < cam.y && cam.y < r.bottom);
  const m = cam.viewRect(100);
  assert.equal(m.left, r.left - 100);
  assert.equal(m.bottom, r.bottom + 100);
});

// Pacote 10: na queda a câmera não persegue o balanço lateral; o hira-hira do Slow aparece na tela.
test('na queda o balanço lateral do jig aparece na tela (Slow bem mais que Short)', async () => {
  const { JigPhysics } = await import('../src/physics-lsj.js');
  const swingOnScreen = (model) => {
    const cam = new Camera25D();
    cam.resize(390, 844);
    const jig = new JigPhysics();
    jig.setProfile(model);
    jig.cast(0.6);
    cam.snap(jig);
    const xs = [];
    for (let i = 0; i < 60 * 14; i++) {
      jig.update(1 / 60);
      cam.update(1 / 60, jig);
      if (jig.state === 'FALL' && jig.stateTime > 3 && !jig.onBottom) xs.push((jig.x - cam.x) * cam.scale);
    }
    return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  };
  const slow = swingOnScreen('slow');
  const short = swingOnScreen('short');
  assert.ok(slow > 40, `slow ${slow}px`);
  assert.ok(slow > short * 2, `slow ${slow} × short ${short}`);
});
