// HUD em HTML+CSS sobre o canvas (estilo "vidro escuro", laranja só nas ações
// principais). Não conhece PixiJS nem a física: main.js liga os dois lados.

export const JIGS = Object.freeze([
  { id: 'jig-1', name: 'Micro Dart', grams: 7, note: 'alcance curto, canal raso, peixes ariscos', bars: [0.55, 0.3, 0.45] },
  { id: 'jig-2', name: 'Compact Bullet', grams: 15, note: 'afunda rápido, corta vento e correnteza', bars: [0.9, 0.6, 0.35] },
  { id: 'jig-3', name: 'Slow Flutter', grams: 20, note: 'queda lenta em folha seca, letal na descida', bars: [0.3, 0.7, 0.95] },
  { id: 'jig-4', name: 'Sardine Long', grams: 28, note: 'arremesso máximo, atrai grandes predadores', bars: [0.7, 1.0, 0.6] },
  { id: 'jig-5', name: 'Skipper Pencil', grams: 18, note: 'trabalho de superfície, explosões na flor d\'água', bars: [0.15, 0.65, 0.8] },
]);

export const SCENARIOS = Object.freeze([
  { id: 'costao', name: 'Costão Rochoso', sub: 'Amanhecer • risco: enrosco', img: './assets/cenarios/costao-rochoso.png' },
  { id: 'praia', name: 'Praia de Arrebentação', sub: 'Entardecer • risco: correnteza', img: './assets/cenarios/praia-arrebentacao.png' },
]);

export const CONTRACT = Object.freeze({
  text: 'Capturar 1 Xaréu > 2 kg ou 3 espécies diferentes do costão',
  species: 'xareu',
  minKg: 2,
  distinct: 3,
});

export const BOX_SIZE = 5;

const CSS = `
:root{
  --ui-ink:#e8f4f2; --ui-dim:#9fd8e8; --ui-gold:#ffd75e; --ui-accent:#ef593f;
  --ui-glass:rgba(3,18,32,.62); --ui-line:rgba(125,211,252,.38);
}
.lsj-ui,.lsj-ui *{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;
  -webkit-tap-highlight-color:transparent;touch-action:none}
.lsj-ui{position:fixed;inset:0;z-index:20;pointer-events:none;color:var(--ui-ink);
  font-family:"Trebuchet MS",system-ui,Arial,sans-serif}
.lsj-ui button{font-family:inherit;color:inherit;cursor:pointer;pointer-events:auto}
.lsj-hud{position:absolute;left:0;right:0;top:max(10px,env(safe-area-inset-top));padding:0 12px;
  display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.lsj-pill{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:14px;
  box-shadow:0 4px 14px #0007,inset 0 1px 0 rgba(255,255,255,.12);
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  padding:7px 10px;font-weight:900;font-size:12px;line-height:1.15;
  display:flex;align-items:center;gap:7px;text-align:left}
.lsj-pill small{display:block;font-size:10px;font-weight:700;opacity:.8}
.lsj-pill img{width:30px;height:18px;object-fit:contain}
.lsj-pill:disabled{opacity:.55}
.lsj-pill .n{background:var(--ui-accent);color:#fff;border-radius:9px;padding:2px 6px;font-size:11px}
.lsj-pill.round{width:38px;height:38px;padding:0;justify-content:center;border-radius:50%;font-size:16px}
.lsj-hud-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.lsj-readout{text-align:right}

/* ---------- caixa de pesca ---------- */
.lsj-box{position:absolute;inset:0;pointer-events:auto;overflow-y:auto;
  background:linear-gradient(180deg,#0b6f86 0%,#073b50 55%,#041a2e 100%);
  padding:max(26px,env(safe-area-inset-top)) 14px max(18px,env(safe-area-inset-bottom));
  display:none;touch-action:pan-y}
.lsj-box.open{display:block}
.lsj-box *{touch-action:pan-y}
.lsj-box-in{max-width:460px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;gap:10px}
.lsj-box h2{font-size:24px;font-style:italic;letter-spacing:.5px;text-shadow:0 2px 4px #003a52}
.lsj-box-top{display:flex;justify-content:space-between;align-items:flex-end}
.lsj-box-top span{font-size:11px;color:#bfe8e4}
.lsj-sec{font-size:11px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:#bfe8e4;
  display:flex;justify-content:space-between;margin:2px 2px -2px}
.lsj-sec b{color:var(--ui-gold)}
.lsj-scn{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.lsj-scn button{position:relative;border:2px solid #fff;border-radius:14px;overflow:hidden;height:96px;background:#087789 center 30%/cover}
.lsj-scn span{position:absolute;left:0;right:0;bottom:0;padding:18px 8px 6px;text-align:left;
  background:linear-gradient(0deg,#021423ee,transparent);font-size:12px;font-weight:900;line-height:1.15}
.lsj-scn small{display:block;font-weight:700;font-size:10px;color:var(--ui-gold)}
.lsj-scn .sel,.lsj-slot.sel{outline:3px solid #ff5a35;outline-offset:-3px}
.lsj-scn .sel::after,.lsj-slot.sel::after{content:"✓";position:absolute;top:5px;right:5px;width:20px;height:20px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 12px Arial;color:#fff}
.lsj-tray{background:linear-gradient(135deg,#b4d5cd,#d9e2cc 42%,#8abbb4);border:4px solid #d7e8de;
  outline:2px solid #276878;border-radius:18px;padding:10px;box-shadow:0 6px 18px #003b4d85}
.lsj-tray-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.lsj-slot{position:relative;height:74px;border-radius:10px;border:2px solid transparent;background:#5f8f8a33;
  overflow:hidden;color:#12323a}
.lsj-slot img{position:absolute;left:8px;top:6px;width:calc(100% - 16px);height:38px;object-fit:contain;
  filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.lsj-slot .n{position:absolute;left:7px;bottom:5px;font:800 11px/1.05 "Comic Sans MS","Segoe Print",cursive}
.lsj-slot .g{position:absolute;right:7px;bottom:4px;font:900 13px "Comic Sans MS",cursive;color:#bd2626}
.lsj-slot.lost{opacity:.4;filter:grayscale(1)}
.lsj-slot.empty{border:2px dashed #3d6d7766;display:grid;place-items:center;font-size:11px;font-weight:800;color:#3d6d77}
.lsj-slot:disabled{cursor:default}
.lsj-tray-foot{display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#164a52;margin-top:7px;padding:0 2px}
.lsj-card{background:#06384ae8;border:2px solid #ffffff44;border-radius:14px;padding:9px 11px;font-size:12px;line-height:1.4}
.lsj-card b{color:var(--ui-gold)}
.lsj-bars{display:grid;grid-template-columns:auto 1fr;gap:3px 8px;margin-top:5px;font-size:10px;font-weight:800;color:var(--ui-dim)}
.lsj-bars i{display:block;height:7px;border-radius:4px;background:#ffffff25;overflow:hidden;align-self:center}
.lsj-bars u{display:block;height:100%;background:#ffd34d}
.lsj-contract{border:2px solid #ffffff44;border-radius:999px;padding:8px 12px;font-size:12px;font-weight:800;
  background:#06384ae8;text-align:center}
.lsj-contract.done{border-color:var(--ui-gold);color:var(--ui-gold)}
.lsj-cta{margin-top:auto;border:1.5px solid #ffd9cf88;border-radius:16px;padding:15px;font:900 17px "Trebuchet MS",Arial;
  color:#fff;background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));
  box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55;width:100%}
.lsj-cta:active{transform:translateY(2px)}
`;

const el = (tag, cls, html) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
};

export function createUI({ onStart, onMuteToggle, onOpenBox }) {
  const style = el('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = el('div', 'lsj-ui');
  document.body.appendChild(root);

  // ---------- estado da caixa ----------
  const box = {
    scenario: 'costao',
    jig: 0,                          // índice em JIGS
    lost: new Array(BOX_SIZE).fill(false),
    locked: false,                   // true = só consulta (jig em campo)
  };
  const remaining = () => box.lost.filter((l) => !l).length;

  // ---------- HUD ----------
  const hud = el('div', 'lsj-hud');
  const boxBtn = el('button', 'lsj-pill');
  boxBtn.type = 'button';
  boxBtn.setAttribute('aria-label', 'Abrir caixa de pesca');
  const muteBtn = el('button', 'lsj-pill round', '🔊');
  muteBtn.type = 'button';
  muteBtn.setAttribute('aria-label', 'Mutar / desmutar áudio');
  const right = el('div', 'lsj-hud-right');
  right.appendChild(muteBtn);
  hud.append(boxBtn, right);
  root.appendChild(hud);

  let muted = false;
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
    onMuteToggle(muted);
  });

  function renderBoxBtn() {
    const j = JIGS[box.jig];
    boxBtn.innerHTML = `<img src="./assets/jigs/${j.id}.png" alt="">`
      + `<span>Caixa<small>${j.name} ${j.grams} g</small></span>`
      + `<span class="n">${remaining()}</span>`;
  }

  // ---------- tela da Caixa ----------
  const overlay = el('div', 'lsj-box');
  const inner = el('div', 'lsj-box-in');
  overlay.appendChild(inner);
  root.appendChild(overlay);

  function renderBox() {
    const j = JIGS[box.jig];
    inner.innerHTML = '';
    inner.appendChild(el('div', 'lsj-box-top', '<h2>Caixa de pesca</h2><span>Expedição #1</span>'));

    inner.appendChild(el('div', 'lsj-sec', 'Ponto de pesca'));
    const scn = el('div', 'lsj-scn');
    for (const s of SCENARIOS) {
      const b = el('button', box.scenario === s.id ? 'sel' : '', `<span>${s.name}<small>${s.sub}</small></span>`);
      b.type = 'button';
      b.style.backgroundImage = `url(${s.img})`;
      b.disabled = box.locked;
      b.addEventListener('click', () => { box.scenario = s.id; renderBox(); });
      scn.appendChild(b);
    }
    inner.appendChild(scn);

    inner.appendChild(el('div', 'lsj-sec', `Iscas da caixa<b>${remaining()} / ${BOX_SIZE}</b>`));
    const tray = el('div', 'lsj-tray');
    const grid = el('div', 'lsj-tray-grid');
    JIGS.forEach((jg, i) => {
      const s = el('button', `lsj-slot${box.jig === i ? ' sel' : ''}${box.lost[i] ? ' lost' : ''}`,
        `<img src="./assets/jigs/${jg.id}.png" alt=""><span class="n">${jg.name}</span><span class="g">${jg.grams} g</span>`);
      s.type = 'button';
      s.disabled = box.locked || box.lost[i];
      s.addEventListener('click', () => { box.jig = i; renderBox(); });
      grid.appendChild(s);
    });
    grid.appendChild(el('div', 'lsj-slot empty', '+ iscas extras<br>(fase 2)'));
    tray.appendChild(grid);
    tray.appendChild(el('div', 'lsj-tray-foot',
      `<span>${box.locked ? 'Jig em campo: troca só depois de recolher' : 'Toque na isca para ver os detalhes'}</span>`
      + `<span>Perdeu 1 = −1 isca</span>`));
    inner.appendChild(tray);

    const [fall, reach, vib] = j.bars;
    inner.appendChild(el('div', 'lsj-card',
      `<b>${j.name} ${j.grams} g</b> — ${j.note}.`
      + `<div class="lsj-bars"><span>Queda</span><i><u style="width:${fall * 100}%"></u></i>`
      + `<span>Alcance</span><i><u style="width:${reach * 100}%"></u></i>`
      + `<span>Vibração</span><i><u style="width:${vib * 100}%"></u></i></div>`));

    inner.appendChild(el('div', `lsj-contract${box.contractDone ? ' done' : ''}`,
      `${box.contractDone ? '★ Contrato cumprido' : '🎯 Contrato'}: ${CONTRACT.text}`));

    const cta = el('button', 'lsj-cta', box.locked ? 'Voltar ▸' : 'Ir para o ponto ▸');
    cta.type = 'button';
    cta.addEventListener('click', () => api.closeBox(true));
    inner.appendChild(cta);
  }

  const api = {
    root,
    box,
    get isOpen() { return overlay.classList.contains('open'); },

    openBox({ locked = false } = {}) {
      box.locked = locked;
      renderBox();
      overlay.classList.add('open');
      overlay.scrollTop = 0;
      onOpenBox?.();
    },
    closeBox(confirm = false) {
      overlay.classList.remove('open');
      renderBoxBtn();
      if (confirm) onStart({ scenario: box.scenario, jig: JIGS[box.jig], locked: box.locked });
    },
    /** Isca perdida (enrosco / dentuço sem líder): sai da bandeja. */
    loseCurrent() {
      box.lost[box.jig] = true;
      const next = box.lost.findIndex((l) => !l);
      if (next >= 0) box.jig = next;
      renderBoxBtn();
      return remaining();
    },
    remaining,
    setContractDone(done) { box.contractDone = done; },
    setBoxEnabled(enabled) { boxBtn.disabled = !enabled; },
    refresh() { renderBoxBtn(); },
  };

  boxBtn.addEventListener('click', () => api.openBox({ locked: boxBtn.dataset.locked === '1' }));
  api.setBoxLocked = (locked) => { boxBtn.dataset.locked = locked ? '1' : '0'; };

  renderBoxBtn();
  return api;
}
