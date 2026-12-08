// Fisgada pela boca / canto da boca / foul-hook.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROD_TIP } from '../src/physics-lsj.js';
import { FishManager, FishState, SPECIES, bodyPoint, rollHookType } from '../src/fish-ai.js';
import { WORLD } from '../src/camera.js';

const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };

test('sorteio: ~70% boca, ~20% canto, ~10% foul', () => {
  const n = { mouth: 0, corner: 0, foul: 0 };
  for (let i = 0; i < 1000; i++) n[rollHookType((i + 0.5) / 1000)]++;
  assert.deepEqual(n, { mouth: 700, corner: 200, foul: 100 });
});

test('a boca fica à frente do centro e acompanha giro e espelhamento', () => {
  const f = { species: 'xareu', x: 500, y: 600, angle: 0, flipX: false, scale: SPECIES.xareu.scale };
  const right = bodyPoint(f);
  assert.ok(right.x > f.x + 40 && Math.abs(right.y - f.y) < 20);
  const left = bodyPoint({ ...f, flipX: true });
  assert.ok(left.x < f.x - 40);
  const down = bodyPoint({ ...f, angle: Math.PI / 2 });
  assert.ok(down.y > f.y + 40 && Math.abs(down.x - f.x) < 20);
});

test('fisgada: getFightInfo expõe o ponto; foul solta sozinho', () => {
  const ev = [];
  const fm = new FishManager({ rodTip: ROD_TIP, rng: () => 0.95, onEvent: (e) => ev.push(e) });
  const jig = { state: 'FALL', x: 900, y: 600, appeal: 1 };
  fm.update(1 / 60, jig, bounds);
  const f = fm.fish.find((p) => p.species === 'robalo_flecha');
  Object.assign(f, { x: 900, y: 600, state: FishState.STRIKE, stateTime: 0 });
  assert.ok(fm.onHookAction());
  const info = fm.getFightInfo();
  assert.equal(info.hookType, 'foul');
  assert.ok(Number.isFinite(info.hookX) && Number.isFinite(info.hookY));
  for (let i = 0; i < 60 * 8 && fm.hooked; i++) { fm.setReeling(false); fm.update(1 / 60, jig, bounds); }
  assert.ok(ev.some((e) => e.type === 'escaped'), 'peixe fisgado de lado escapou');
});
