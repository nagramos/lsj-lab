import test from 'node:test';
import assert from 'node:assert/strict';
import { MessageQueue, TEXT } from '../src/messages.js';

test('uma mensagem por vez; a segunda espera a primeira acabar', () => {
  const q = new MessageQueue();
  q.push('loss', 'Cortou!', { sec: 2 });
  q.push('catch', 'Na caixa!', { sec: 1 });
  assert.equal(q.update(0.1).text, 'Cortou!');
  assert.equal(q.update(1.0).text, 'Cortou!');
  assert.equal(q.update(1.0).text, 'Na caixa!'); // 2,1 s: a perda acabou
});

test('ação (FISGUE!) interrompe qualquer coisa; a perda interrompida volta depois', () => {
  const q = new MessageQueue();
  q.push('loss', 'Cortou!', { sec: 3 });
  q.update(0.1);
  q.push('action', 'FISGUE!', { sec: 1 });
  assert.equal(q.update(0.1).text, 'FISGUE!');
  assert.equal(q.update(1.0).text, 'Cortou!');
});

test('dica de fase não interrompe nem espera: some se não couber', () => {
  const q = new MessageQueue();
  q.push('loss', 'Cortou!', { sec: 3 });
  q.update(0.1);
  q.push('hint', 'Jerk!');
  assert.equal(q.update(0.1).text, 'Cortou!');
  assert.equal(q.update(1).text, 'Cortou!');
  assert.equal(q.pending.length, 0, 'a dica expirou na fila');
});

test('ação atrasada é descartada (a janela de fisgada já passou)', () => {
  const q = new MessageQueue();
  q.push('action', 'A', { sec: 2 });
  q.update(0.1);
  q.push('action', 'B', { sec: 2 }); // mesma prioridade: espera
  q.update(0.5);
  assert.equal(q.pending.length, 0);
});

test('mesma key atualiza em vez de empilhar', () => {
  const q = new MessageQueue();
  q.push('action', 'SALTO!', { sec: 1, key: 'jump' });
  q.update(0.5);
  q.push('action', 'SALTO!', { sec: 1, key: 'jump' });
  assert.equal(q.pending.length, 0);
  assert.ok(q.current.left > 0.9);
});

test('fila limitada e sem mensagens quando vazia', () => {
  const q = new MessageQueue();
  assert.equal(q.update(1), null);
  q.push('loss', 'x', { sec: 9 });
  for (let i = 0; i < 20; i++) q.push('loss', `m${i}`, { sec: 1 });
  assert.ok(q.pending.length <= 4);
});

test('textos com a voz do jogo', () => {
  assert.equal(TEXT.biteOff('Sororoca'), 'Cortou! A sororoca levou a isca.');
  assert.equal(TEXT.lureCount(3), '3 iscas na caixa');
  assert.equal(TEXT.lureCount(1), '1 isca na caixa');
  assert.equal(TEXT.snagWarn().startsWith('Preso nas pedras!'), true);
});

test('A9: mensagem leva letra de pincel e ícone; cada exibição tem id próprio', async () => {
  const { MSG_ART } = await import('../src/messages.js');
  const fs = await import('node:fs');
  for (const [k, art] of Object.entries(MSG_ART)) {
    assert.ok(typeof TEXT[k] === 'function', `TEXT.${k} existe`);
    if (art.word) assert.ok(fs.existsSync(`assets/ui/word-${art.word}.png`), art.word);
    if (art.icon) assert.ok(fs.existsSync(`assets/ui/icon-${art.icon}.png`), art.icon);
  }
  const q = new MessageQueue();
  q.push('action', TEXT.strike(), { ...MSG_ART.strike });
  const a = q.update(0.01);
  assert.equal(a.word, 'fisgue');
  assert.equal(a.icon, 'hook');
  q.push('loss', 'Outra');
  const b = q.update(2);
  assert.notEqual(a.id, b.id);
});
