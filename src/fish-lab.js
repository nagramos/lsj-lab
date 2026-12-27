// Modo de teste dos peixes: um peixe grande na tela e um botão para cada ação, com câmera lenta.
// Abre com #peixes (ou ?peixes). Usa a mesma malha, os mesmos movimentos e a mesma virada do jogo.

import { SPECIES, SHAKE_ROLL } from './fish-ai.js';
import { createFishView, animateFishView } from './fish-view.js';
import { turnRate } from './fish-turn.js';

export const wantsFishLab = ({ hash = '', search = '' }) => hash === '#peixes' || new URLSearchParams(search).has('peixes');

/** Ações: o que muda no peixe e por quantos segundos. */
export const LAB_ACTIONS = Object.freeze({
  frente: { label: 'Virar de frente', turn: 'front' },
  costas: { label: 'Virar de costas', turn: 'back' },
  bote: { label: 'Bote', time: 0.9, set: { state: 'STRIKE', speed: 300 } },
  sacudida: { label: 'Sacudida', time: 0.8, set: { state: 'HOOKED', hooked: true, shaking: true, speed: 60 } },
  salto: { label: 'Salto', time: 1.1, set: { state: 'HOOKED', hooked: true, jumping: true, speed: 200 } },
  cansado: { label: 'Cansado', time: 2.5, set: { state: 'HOOKED', hooked: true, stamina: 0.1, speed: 20 } },
  fuga: { label: 'Fuga', turn: 'front', time: 1.6, set: { state: 'FLEE', speed: 260 } },
});

const SWIM = Object.freeze({ state: 'PATROL', hooked: false, shaking: false, jumping: false, running: false, raiding: false, stamina: 1, speed: 90, vy: 0 });

/** Estado do peixe de teste (sem PixiJS, testável). */
export class LabFish {
  constructor(species = 'xareu') {
    this.setSpecies(species);
  }

  setSpecies(species) {
    Object.assign(this, SWIM, { species, face: 1, want: 1, turnBack: false, left: 0, t: 0, angle: 0 });
  }

  act(name) {
    const a = LAB_ACTIONS[name];
    if (!a) return;
    Object.assign(this, SWIM, a.set);
    this.left = a.time ?? 0;
    if (!a.turn) return;
    if (Math.abs(this.face) === 1) this.turnBack = a.turn === 'back';
    this.want = -this.want;
  }

  update(dt) {
    this.t += dt;
    if (this.left > 0 && (this.left -= dt) <= 0) Object.assign(this, SWIM);
    const step = turnRate(this.species, 0.3, this.state === 'FLEE') * dt;
    this.face += Math.max(-step, Math.min(step, this.want - this.face));
    this.angle = this.shaking ? Math.sin(this.t * SHAKE_ROLL.rate) * SHAKE_ROLL.angle : 0; // igual a getRenderables()
  }
}

export function openFishLab({ app, world, fishTextures, poseTextures, labels }) {
  const { Container, Graphics } = globalThis.PIXI;
  world.visible = false;
  const root = new Container();
  const bg = new Graphics();
  root.addChild(bg);
  app.stage.addChild(root);

  const fish = new LabFish();
  let view = null;
  let slow = false;
  const show = (species) => {
    view?.destroy({ children: true });
    fish.setSpecies(species);
    view = createFishView(species, fishTextures, poseTextures);
    root.addChild(view);
  };
  show('xareu');

  const panel = document.createElement('div');
  panel.id = 'fish-lab';
  panel.innerHTML = `<style>
    .lsj-ui{display:none!important}
    #fish-lab{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;
      padding:max(12px,env(safe-area-inset-top)) 12px max(16px,env(safe-area-inset-bottom));font:700 14px "Trebuchet MS",Arial,sans-serif;color:#e8f4f2}
    #fish-lab div{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
    #fish-lab button{pointer-events:auto;min-height:44px;padding:0 14px;border-radius:12px;border:1.5px solid #7dd3fc66;background:#04283ccc;color:inherit;font:inherit}
    #fish-lab button.on{background:#ffd75e;color:#3b2200;border-color:#ffd75e}
  </style><div class="sp"></div><div class="ac"></div>`;
  const button = (row, text, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', () => fn(b));
    panel.querySelector(row).appendChild(b);
    return b;
  };
  const chips = Object.keys(fishTextures).map((sp) => button('.sp', labels[sp] || sp, (b) => {
    show(sp);
    chips.forEach((c) => c.classList.toggle('on', c === b));
  }));
  chips[0].classList.add('on');
  for (const [name, a] of Object.entries(LAB_ACTIONS)) button('.ac', a.label, () => fish.act(name));
  button('.ac', 'Câmera lenta', (b) => { slow = !slow; b.classList.toggle('on', slow); });
  document.body.appendChild(panel);

  const tick = (ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.05) * (slow ? 0.2 : 1);
    const { width, height } = app.screen;
    bg.clear().rect(0, 0, width, height).fill({ color: 0x0c5569 });
    fish.update(dt);
    animateFishView(view, fish, dt);
    view.scale.set((Math.min(width, 700) * 0.72) / SPECIES[fish.species].len);
    view.position.set(width / 2 + Math.sin(fish.t * 0.9) * 8, height * 0.44 + Math.sin(fish.t * 1.3) * 5);
    view.rotation = fish.angle;
  };
  app.ticker.add(tick);
  return { fish, tick };
}
