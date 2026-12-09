import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoxRenderer } from '../src/ui-box.js';
import { LURES } from '../src/jigs.js';

function createFakeDom() {
  const rafQueue = [];
  let innerRef = null;

  class FakeEl {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = '';
      this.children = [];
      this.parentNode = null;
      this.listeners = {};
      this.attributes = {};
      this.style = {};
      this.disabled = false;
      this.type = '';
      this.title = '';
      this._scrollLeft = 0;
      this._innerHTML = '';
    }
    get innerHTML() { return this._innerHTML; }
    set innerHTML(v) {
      this._innerHTML = v;
      if (v === '') this.children = [];
    }
    get firstElementChild() { return this.children[0] || null; }
    get isConnectedToInner() {
      let cur = this;
      while (cur) {
        if (cur === innerRef) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get clientWidth() {
      if (!this.isConnectedToInner || innerRef._hidden) return 0;
      if (this.className.includes('lsj-car-track')) return 280;
      return 130;
    }
    get offsetWidth() { return 130; }
    get offsetLeft() {
      if (!this.parentNode) return 0;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? idx * 138 : 0;
    }
    get scrollLeft() { return this._scrollLeft; }
    set scrollLeft(val) {
      // Simulate real browser behavior: detached or hidden elements clamp scrollLeft to 0.
      if (!this.isConnectedToInner || innerRef._hidden) {
        this._scrollLeft = 0;
        return;
      }
      this._scrollLeft = Math.max(0, Number(val) || 0);
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    append(...nodes) {
      for (const n of nodes) this.appendChild(n);
    }
    addEventListener(ev, fn) {
      (this.listeners[ev] ||= []).push(fn);
    }
    click() {
      for (const fn of this.listeners.click || []) fn();
    }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    querySelector(sel) {
      if (sel === '.lsj-scn-bg') return new FakeEl('i');
      return null;
    }
    classList = {
      add: () => {},
      remove: () => {},
    };
  }

  innerRef = new FakeEl('div');
  innerRef._hidden = false;

  globalThis.document = {
    createElement: (tag) => new FakeEl(tag),
  };
  globalThis.requestAnimationFrame = (fn) => {
    rafQueue.push(fn);
    return rafQueue.length;
  };

  return {
    inner: innerRef,
    overlay: new FakeEl('div'),
    flushRaf: () => {
      while (rafQueue.length) rafQueue.shift()();
    },
  };
}

function findTracks(node, out = []) {
  if (node.className && node.className.includes('lsj-car-track')) out.push(node);
  for (const ch of node.children || []) findTracks(ch, out);
  return out;
}

test('clicar no 3o+ jig preservando scroll depois de montar no DOM', () => {
  const { inner, overlay, flushRaf } = createFakeDom();
  const box = {
    view: 'box',
    jig: 0,
    scenario: 'costao',
    expedition: 1,
    locked: false,
    leader: false,
    confirmEnd: false,
    lost: [],
    lights: { costao: 'golden', arrebentacao: 'golden' },
    contract: { text: '', done: false },
    scrollByModel: {},
  };

  const { renderBox } = createBoxRenderer({
    overlay,
    inner,
    box,
    jigs: LURES,
    scenarios: [{ id: 'costao', name: 'Costão', sub: '', img: '' }],
    boxSize: LURES.length,
    iconSrc: () => '',
    remaining: () => LURES.length,
    onCloseConfirm: () => {},
    onRenderBtn: () => {},
  });

  renderBox();
  flushRaf();

  // Simula usuário rolando o primeiro modelo (Short Jig) para ver o 3o e 4o jigs
  let tracks = findTracks(inner);
  const firstTrack = tracks[0];
  firstTrack.scrollLeft = 220;
  // Clica no 4o jig (índice 3)
  firstTrack.children[3].click();
  flushRaf();

  tracks = findTracks(inner);
  assert.equal(box.jig, 3);
  assert.ok(tracks[0].scrollLeft >= 220, `scrollLeft deveria permanecer >= 220, mas ficou ${tracks[0].scrollLeft}`);
});

test('clicar em jig parcialmente visível na borda direita rola para exibi-lo por completo', () => {
  const { inner, overlay, flushRaf } = createFakeDom();
  const box = {
    view: 'box',
    jig: 0,
    scenario: 'costao',
    expedition: 1,
    locked: false,
    leader: false,
    confirmEnd: false,
    lost: [],
    lights: { costao: 'golden', arrebentacao: 'golden' },
    contract: { text: '', done: false },
    scrollByModel: { short: 0 },
  };

  const { renderBox } = createBoxRenderer({
    overlay,
    inner,
    box,
    jigs: LURES,
    scenarios: [{ id: 'costao', name: 'Costão', sub: '', img: '' }],
    boxSize: LURES.length,
    iconSrc: () => '',
    remaining: () => LURES.length,
    onCloseConfirm: () => {},
    onRenderBtn: () => {},
  });

  renderBox();
  flushRaf();

  let tracks = findTracks(inner);
  // Com scrollLeft = 0 e clientWidth = 280, o 3o card (offsetLeft = 276, width = 130 -> right = 406) está cortado na direita
  tracks[0].children[2].click();
  flushRaf();

  tracks = findTracks(inner);
  const card3 = tracks[0].children[2];
  assert.ok(
    card3.offsetLeft + card3.offsetWidth <= tracks[0].scrollLeft + tracks[0].clientWidth,
    `3o card deveria ficar totalmente visível (right=${card3.offsetLeft + card3.offsetWidth}, viewRight=${tracks[0].scrollLeft + tracks[0].clientWidth})`,
  );
});
