import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROPS, PROP_NAMES, seabedY } from '../src/seabed.js';
import { TUNING } from '../src/physics-lsj.js';

test('todo prop listado tem arquivo em assets/cenarios', () => {
  for (const n of PROP_NAMES) assert.ok(fs.existsSync(`assets/cenarios/prop-${n}.png`), n);
  assert.ok(fs.existsSync('assets/cenarios/leito-costao.png') && fs.existsSync('assets/cenarios/leito-praia.png'));
});

test('o leito fica em volta do fundo do jig: ele pousa entre as pedras/na areia, não flutua', () => {
  for (const sc of ['costao', 'praia']) {
    let min = Infinity, max = -Infinity;
    for (let x = 560; x <= 1920; x += 10) { const y = seabedY(sc, x); min = Math.min(min, y); max = Math.max(max, y); }
    assert.ok(min > 900 && max < 1100, `${sc}: ${min.toFixed(0)}..${max.toFixed(0)}`);
    assert.ok(Math.abs((min + max) / 2 - TUNING.floorY) < 80, `${sc}: meio do leito perto do fundo do jig`);
  }
});

test('enrosco só no costão; leito emenda (mesma altura a cada repetição)', () => {
  assert.ok(PROPS.costao.some((p) => p.name === 'enrosco'));
  assert.ok(!PROPS.praia.some((p) => p.name === 'enrosco'));
  assert.equal(seabedY('costao', 100), seabedY('costao', 100 + 1152));
});
