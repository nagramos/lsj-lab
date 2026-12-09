import test from 'node:test';
import assert from 'node:assert/strict';
import { rodBend, rodCurve, idleRodTip, ROD } from '../src/rod.js';
import { ROD_TIP } from '../src/physics-lsj.js';

test('A13b: o caniço verga mais com força e com tensão, sem passar do limite', () => {
  const rest = rodBend();
  assert.equal(rest, ROD.rest);
  assert.ok(rodBend({ power: 1 }) > rest);
  assert.ok(rodBend({ tension: 1 }) > rodBend({ tension: 0.5 }));
  assert.equal(rodBend({ tension: 5 }), rodBend({ tension: 1 }), 'carga limitada a 1');
});

test('A13b: a ponteira fica fixa em ROD_TIP e o meio verga para o lado da linha', () => {
  const fish = { x: 1400, y: 900 };
  const c = rodCurve(40, fish);
  assert.deepEqual(c.tip, ROD_TIP, 'a linha continua saindo da ponteira');
  const mid = { x: (ROD.base.x + ROD_TIP.x) / 2, y: (ROD.base.y + ROD_TIP.y) / 2 };
  const toFish = (c.ctrl.x - mid.x) * (fish.x - ROD_TIP.x) + (c.ctrl.y - mid.y) * (fish.y - ROD_TIP.y);
  assert.ok(toFish > 0, 'verga para o peixe');
  assert.ok(Math.abs(Math.hypot(c.ctrl.x - mid.x, c.ctrl.y - mid.y) - 40) < 1e-6);
});

test('caniço começa na vertical e inclina para trás ao carregar força do arremesso', () => {
  const restTip = idleRodTip(0);
  const fullTip = idleRodTip(1);
  assert.ok(Math.abs(restTip.x - ROD.base.x) < 40, 'ponteira parada fica próxima da vertical da base');
  assert.ok(restTip.y < ROD.base.y - 150, 'ponteira parada fica bem acima da base');
  assert.ok(fullTip.x < restTip.x, 'ao carregar, a ponteira vai para trás (esquerda)');
  assert.ok(fullTip.y > restTip.y, 'ao carregar, a ponteira abaixa um pouco para trás');
});
