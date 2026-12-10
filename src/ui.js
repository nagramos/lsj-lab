// HUD em HTML+CSS sobre o canvas (estilo "vidro escuro", laranja só nas ações
// principais). Não conhece PixiJS nem a física: main.js liga os dois lados.

import { LURES, LIGHT_LOOK, SCENARIO_LIGHT } from './jigs.js';
import { CSS } from './ui-styles.js';
import { createBoxRenderer, el, contractLine } from './ui-box.js';

// A9: molduras 9-slice, letras de pincel e ícones pintados (assets/ui, ver docs/arte/FILA.md).
const UI_ART = './assets/ui';
const FRAME_TYPES = ['hint', 'action', 'loss', 'catch'];
const wordSrc = (w) => `${UI_ART}/word-${w}.png`;
const iconSrc = (i) => `${UI_ART}/icon-${i}.png`;

// Escala visual da profundidade no HUD (~680 px de coluna d'água = ~20 m no LSJ costeiro).
const DEPTH_PX_PER_METER = 34;

// Iscas da caixa (todos os modelos × cores): dados em jigs.js.
export const JIGS = LURES;

export const SCENARIOS = Object.freeze([
  { id: 'costao', name: 'Costão Rochoso', sub: 'risco: enrosco', img: './assets/cenarios/costao-rochoso.png' },
  { id: 'praia', name: 'Praia de Arrebentação', sub: 'risco: correnteza', img: './assets/cenarios/praia-arrebentacao.png' },
]);

export const BOX_SIZE = JIGS.length;

export function createUI({ onStart, onMuteToggle, onOpenBox, onEndExpedition, onForceRetrieve, vibrate = null }) {
  const style = el('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = el('div', 'lsj-ui');
  root.dataset.mode = 'idle';
  if (!new URLSearchParams(location.search).has('molduras')) root.classList.add('glass');
  for (const k of FRAME_TYPES) root.style.setProperty(`--frame-${k}`, `url("${UI_ART}/frame-${k}.png")`);
  // baixa as letras e ícones antes: a primeira vez não aparece vazia
  for (const w of ['fisgue', 'otimo', 'salto', 'cortou', 'enroscou', 'escapou', 'na-caixa', 'especie-nova']) { const im = new Image(); im.src = wordSrc(w); }
  document.body.appendChild(root);

  // ---------- estado da caixa ----------
  const box = {
    scenario: 'costao',
    jig: 0,                          // índice em JIGS
    lost: new Array(BOX_SIZE).fill(false),
    locked: false,                   // true = só consulta (jig em campo)
    leader: false,                   // líder reforçado (reduz corte de dentes; peixe desconfia mais)
    expedition: 1,
    progress: null,                  // Pacote 9: resumo do progresso salvo (main.js manda por setProgress)
    view: 'box',                     // 'box' | 'records'
    lights: { ...SCENARIO_LIGHT },   // Pacote 8: luz de cada ponto nesta expedição (main.js sorteia)
    confirmEnd: false,               // A12b: 1º toque em "Encerrar" pede confirmação
    contract: { text: '', have: 0, need: 1, done: false },
    scrollByModel: {},               // preserva posição horizontal dos carrosséis por modelo
  };
  const remaining = () => box.lost.filter((l) => !l).length;

  // ---------- HUD ----------
  const topWrap = el('div', 'lsj-top-wrap');
  const hud = el('div', 'lsj-hud');
  const boxBtn = el('button', 'lsj-pill');
  boxBtn.type = 'button';
  boxBtn.setAttribute('aria-label', 'Abrir caixa de pesca');
  const muteBtn = el('button', 'lsj-pill round icon-btn');
  muteBtn.type = 'button';
  muteBtn.setAttribute('aria-label', 'Mutar / desmutar áudio');
  const paintMute = () => {
    muteBtn.innerHTML = `<img src="${UI_ART}/btn-sound${muted ? '-off' : ''}.png" alt="">`;
  };
  const right = el('div', 'lsj-hud-right');
  const rightBtns = el('div', 'lsj-hud-btns');
  rightBtns.appendChild(muteBtn);
  // A10: vibração opcional (só aparece onde o aparelho vibra)
  if (vibrate?.supported) {
    const vibBtn = el('button', 'lsj-pill round icon-btn');
    vibBtn.type = 'button';
    const paint = () => {
      vibBtn.innerHTML = `<img src="${UI_ART}/btn-vibrate${vibrate.enabled ? '' : '-off'}.png" alt="">`;
      vibBtn.setAttribute('aria-pressed', String(vibrate.enabled));
      vibBtn.setAttribute('aria-label', vibrate.enabled ? 'Vibração ligada' : 'Vibração desligada');
    };
    vibBtn.addEventListener('click', () => { vibrate.setEnabled(!vibrate.enabled); paint(); });
    paint();
    rightBtns.appendChild(vibBtn);
  }
  right.appendChild(rightBtns);
  const depthPill = el('div', 'lsj-depth-pill', '▾ 0,0 m');
  depthPill.setAttribute('aria-label', 'Profundidade do jig');
  right.appendChild(depthPill);

  hud.append(boxBtn, right);
  const goalPill = el('div', 'lsj-goal-pill');
  topWrap.append(hud, goalPill);
  root.appendChild(topWrap);

  let muted = false;
  paintMute();
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    paintMute();
    onMuteToggle(muted);
  });

  function renderBoxBtn() {
    const j = JIGS[box.jig];
    const look = LIGHT_LOOK[box.lights[box.scenario]] || LIGHT_LOOK.golden;
    const iconHtml = j.model === 'blade'
      ? `<span class="lsj-jig-art has-blade"><img class="jig-body" src="./assets/jigs/${j.id}.png" alt=""><img class="jig-blade" src="./assets/jigs/blade-spin.png" alt=""></span>`
      : `<img src="./assets/jigs/${j.id}.png" alt="">`;
    boxBtn.innerHTML = iconHtml
      + `<span>Caixa<small>${j.name} ${j.grams} g · ${look.icon} ${look.name}${box.leader ? ' · 🪢 Líder' : ''}</small></span>`
      + `<span class="n">${remaining()}</span>`;
    if (!box.contract.text) {
      goalPill.style.display = 'none';
    } else {
      goalPill.style.display = 'flex';
      goalPill.className = `lsj-goal-pill${box.contract.done ? ' done' : ''}`;
      goalPill.innerHTML = box.contract.done
        ? `<b>✓ Objetivo cumprido</b> <span>${box.contract.text}</span>`
        : `<img class="lsj-goal-ic" src="${UI_ART}/btn-contract.png" alt=""><span>${box.contract.text}</span>${box.contract.need > 1 ? ` <b>${box.contract.have}/${box.contract.need}</b>` : ''}`;
    }
  }

  // ---------- tela da Caixa ----------
  const overlay = el('div', 'lsj-box');
  const inner = el('div', 'lsj-box-in');
  overlay.appendChild(inner);
  root.appendChild(overlay);
  const endBox = el('div', 'lsj-box');
  const catchBox = el('div', 'lsj-catch');
  root.appendChild(catchBox);
  root.appendChild(endBox);

  const { renderBox } = createBoxRenderer({
    overlay,
    inner,
    box,
    jigs: JIGS,
    scenarios: SCENARIOS,
    boxSize: BOX_SIZE,
    iconSrc,
    remaining,
    onCloseConfirm: () => api.closeBox(true),
    onClose: () => api.closeBox(false),
    onRenderBtn: renderBoxBtn,
    onEndExpedition,
    onForceRetrieve,
  });

  // ---------- status + dock ----------
  const status = el('div', 'lsj-status empty', '<img class="ic" alt=""><span class="tx"></span>');
  status.dataset.type = 'hint';
  topWrap.appendChild(status);
  const statusIc = status.querySelector('.ic');
  const statusTx = status.querySelector('.tx');
  const word = el('img', 'lsj-word');
  word.alt = '';
  root.appendChild(word);
  let lastMsgId = 0;
  // A11: tocar numa dica do micro-tutorial pula todas
  let onSkip = null;
  status.addEventListener('click', () => { if (status.dataset.type === 'tip') onSkip?.(); });

  const dock = el('div', 'lsj-dock');
  dock.dataset.mode = 'idle';
  const dockIn = el('div', 'lsj-dock-in');
  const panel = el('div', 'lsj-panel');
  const row = el('div', 'lsj-row');
  dockIn.append(panel, row);
  dock.appendChild(dockIn);
  root.appendChild(dock);

  const ICON = {
    reel: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
  };
  const active = new Map(); // botão -> up()
  function hold(cls, html, { down, up }) {
    const b = el('button', `lsj-btn ${cls}`, html);
    b.type = 'button';
    const release = () => {
      if (!active.has(b)) return;
      active.delete(b);
      b.classList.remove('on');
      up?.();
    };
    b.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary && e.pointerType === 'mouse') return;
      e.preventDefault();
      if (active.has(b) || b.disabled) return;
      try { b.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
      active.set(b, up);
      b.classList.add('on');
      down?.();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    row.appendChild(b);
    return b;
  }
  const label = (icon, text, sub) => `${icon}<span>${text}</span><small>${sub}</small>`;

  hold('steel b-reel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnJerk = hold('steel b-jerk', label(ICON.up, 'JERK', 'no ritmo verde'), {
    down: () => handlers.onJerk?.(),
  });
  hold('steel b-give', label(ICON.left, 'CEDER', 'dar linha'), {
    down: () => handlers.onGive?.(true), up: () => handlers.onGive?.(false),
  });
  const btnPump = hold('steel b-pump', label(ICON.up, 'PUXAR', 'trazer o peixe'), {
    down: () => handlers.onPump?.(),
  });
  hold('steel b-fightreel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnCast = hold('steel big b-cast', label('', 'ARREMESSAR', 'segure e solte'), {
    down: () => handlers.onCastDown?.(), up: () => handlers.onCastUp?.(),
  });

  const power = el('div', 'lsj-power',
    '<div class="hd"><span>FORÇA DO ARREMESSO</span><b>≈ 40 m</b></div><div class="bar"><i></i></div>');
  const powerFill = power.querySelector('i');
  const powerLabel = power.querySelector('b');

  const rhythmEl = el('div', 'lsj-rhythm',
    '<span class="l1">RITMO</span><div class="pips"></div><span class="l2">aguardando jerk</span>'
    + '<div class="track"><div class="sweet"></div><div class="hist"></div></div><div class="trail"></div><div class="mark"></div><div class="fb"></div>');
  const rhythmSweet = rhythmEl.querySelector('.sweet');
  const rhythmPips = rhythmEl.querySelector('.pips');
  let lastSweet = '';
  const rhythmMark = rhythmEl.querySelector('.mark');
  const rhythmHist = rhythmEl.querySelector('.hist');
  const rhythmTag = rhythmEl.querySelector('.l2');
  const rhythmTrail = rhythmEl.querySelector('.trail');
  const rhythmFb = rhythmEl.querySelector('.fb');
  let fbTimer = 0;
  let sweetFlash = 0;

  const tensionEl = el('div', 'lsj-tension',
    '<div class="lsj-fight-meta"><span class="dist">📍 ~15 m</span><span class="state">Fisgado</span></div>'
    + '<div class="hd"><span>TENSÃO DA LINHA</span><b>ideal: zona verde</b></div>'
    + '<div class="bar"><div class="zones"></div><div class="fill"></div>'
    + '<span class="lim" style="left:20%"></span><span class="lim" style="left:85%"></span>'
    + '<span class="hz lo" aria-hidden="true">≈</span><span class="hz hi" aria-hidden="true">⚠</span>'
    + '<span class="needle"></span></div>'
    + '<div class="stam"><i></i></div>');
  const tDist = tensionEl.querySelector('.lsj-fight-meta .dist');
  const tState = tensionEl.querySelector('.lsj-fight-meta .state');
  const tFill = tensionEl.querySelector('.fill');
  const tNeedle = tensionEl.querySelector('.needle');
  const tTag = tensionEl.querySelector('.hd b');
  const tStam = tensionEl.querySelector('.stam i');
  root.appendChild(rhythmEl); // ao lado do jig: dá para ver o jig e o ritmo juntos

  const handlers = {};
  let mode = 'idle';
  panel.appendChild(power);
  const PANELS = {};
  PANELS.idle = [power];
  PANELS.fight = [tensionEl];
  function setMode(next) {
    if (next === mode) return;
    // solta tudo o que estava preso: o botão pode ter sumido da tela
    for (const [b, up] of [...active]) { active.delete(b); b.classList.remove('on'); up?.(); }
    mode = next;
    root.dataset.mode = next;
    dock.dataset.mode = next;
    if (next !== 'fight') dock.dataset.jump = '0';
    btnCast.disabled = next === 'cast';
    panel.replaceChildren(...(PANELS[next] ?? []));
    const inWaterMode = next === 'water' || next === 'strike';
    rhythmEl.style.display = inWaterMode ? 'block' : 'none';
    depthPill.style.display = inWaterMode ? 'inline-flex' : 'none';
    api.onModeChange?.(next, panel);
  }

  let lastDepthText = '';
  let lastDepthBottom = false;

  const fightGuide = el('div', 'lsj-fight-guide',
    '<div class="lsj-fg-card">'
    + '<h3>Como brigar com o peixe</h3>'
    + '<div class="lsj-fg-tension">'
    + '<div class="lsj-fg-bar"><span class="lo">Solta</span><span class="ok">Ideal</span><span class="hi">Estoura</span></div>'
    + '<div class="lsj-fg-note">Mantenha a tensão na <b>zona verde</b></div>'
    + '</div>'
    + '<div class="lsj-fg-cols">'
    + '<div class="lsj-fg-col"><i class="fg-ico reel"></i><b>RECOLHER</b><small>Segure quando acalmar</small></div>'
    + '<div class="lsj-fg-col"><i class="fg-ico give"></i><b>CEDER</b><small>Segure se correr ou saltar</small></div>'
    + '<div class="lsj-fg-col"><i class="fg-ico pump"></i><b>PUXAR</b><small>Toque quando descansar</small></div>'
    + '</div>'
    + '<button type="button" class="go">Entendi, brigar! ▸</button>'
    + '</div>');
  const fightGuideBtn = fightGuide.querySelector('.go');
  root.appendChild(fightGuide);
  const FIGHT_GUIDE_KEY = 'lsj-fight-guide-v1';

  const api = {
    root,
    box,
    get isOpen() { return overlay.classList.contains('open') || catchBox.classList.contains('open') || endBox.classList.contains('open') || fightGuide.classList.contains('open'); },
    showFightGuide(onDone) {
      let seen = false;
      try { seen = localStorage.getItem(FIGHT_GUIDE_KEY) === '1'; } catch { /* sem storage */ }
      if (seen) return false;
      fightGuide.classList.add('open');
      fightGuideBtn.disabled = true;
      setTimeout(() => { fightGuideBtn.disabled = false; }, 450);
      fightGuideBtn.onclick = () => {
        try { localStorage.setItem(FIGHT_GUIDE_KEY, '1'); } catch { /* sem storage */ }
        fightGuide.classList.remove('open');
        onDone?.();
      };
      return true;
    },

    openBox({ locked = false } = {}) {
      box.locked = locked;
      box.confirmEnd = false;
      box.view = 'box';
      renderBox();
      overlay.classList.add('open');
      overlay.scrollTop = 0;
      onOpenBox?.();
    },
    closeBox(confirm = false) {
      overlay.classList.remove('open');
      renderBoxBtn();
      if (confirm) onStart({ scenario: box.scenario, jig: JIGS[box.jig], leader: box.leader, locked: box.locked });
    },
    /** Isca perdida (enrosco / dentuço sem líder): sai da bandeja. */
    loseCurrent() {
      box.lost[box.jig] = true;
      const next = box.lost.findIndex((l) => !l);
      if (next >= 0) box.jig = next;
      renderBoxBtn();
      return remaining();
    },
    /** Recompensa ao cumprir objetivo: devolve 1 isca perdida para a caixa, se houver. */
    restoreOneLure() {
      const idx = box.lost.findIndex(Boolean);
      if (idx < 0) return null;
      box.lost[idx] = false;
      renderBoxBtn();
      return JIGS[idx];
    },
    remaining,
    /** Cartela da captura: espécie, peso, comprimento, pontos e selo do contrato. */
    showCatch({ species, image, label: fishLabel, weightKg, seal, sealDone, isNew = false, isRecord = false }, { onBox, onAgain }) {
      const cm = Math.round(41 * Math.cbrt(weightKg));
      const points = Math.round(weightKg * 80 + 50) + (sealDone ? 100 : 0);
      const kg = String(weightKg).replace('.', ',');
      const badges = [
        isNew ? '<span class="lsj-catch-badge">★ Espécie nova</span>' : '',
        isRecord ? '<span class="lsj-catch-badge">🏆 Novo recorde</span>' : '',
      ].filter(Boolean).join('');
      catchBox.innerHTML = `<div class="lsj-catch-in">`
        + (badges ? `<div class="lsj-catch-badges">${badges}</div>` : '')
        + `<h3>Capturado!</h3><div class="nm">${fishLabel}</div>`
        + `<img src="${image || `./assets/peixes/${species}.png`}" alt="">`
        + `<div class="selo${sealDone ? ' done' : ''}">${sealDone ? `<img class="lsj-seal-ic" src="${iconSrc('trophy')}" alt="">` : `<img class="lsj-seal-ic" src="${UI_ART}/btn-contract.png" alt="">`}${seal}</div>`
        + `<div class="stats"><div><small>Peso</small>${kg} kg</div><div><small>Comprimento</small>${cm} cm</div>`
        + `<div><small>Pontos</small>+${points}</div></div><div class="next"></div></div>`;
      const next = catchBox.querySelector('.next');
      const mk = (text, cls, fn) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', () => { catchBox.classList.remove('open'); fn(); });
        next.appendChild(b);
      };
      mk(`<img class="lsj-btn-ic" src="${UI_ART}/btn-lure-box.png" alt=""><span>Caixa</span>`, '', onBox);
      mk('Arremessar de novo ▸', 'go', onAgain);
      catchBox.classList.add('open');
      return points;
    },
    currentJig() { return JIGS[box.jig]; },
    /** Fim da expedição (bandeja vazia ou "Encerrar expedição"): troféus e contrato. */
    showExpeditionEnd({ catches, contract, reason }, onAgain) {
      const total = catches.reduce((a, c) => a + c.weightKg, 0);
      endBox.innerHTML = '';
      const endInner = el('div', 'lsj-box-in lsj-end');
      endInner.appendChild(el('h2', '', `<img class="lsj-h-ic" src="${iconSrc('trophy')}" alt="">Expedição encerrada`));
      endInner.appendChild(el('div', 'lsj-card', reason));
      endInner.appendChild(contractLine(contract, 'Objetivo não cumprido'));
      const list = el('ul');
      if (!catches.length) list.appendChild(el('li', '', 'Nenhum peixe desta vez'));
      for (const c of catches) list.appendChild(el('li', '', `<span>${c.label}</span><b>${c.weightKg} kg</b>`));
      endInner.appendChild(list);
      endInner.appendChild(el('div', 'lsj-card', `<b>${catches.length}</b> peixes • <b>${total.toFixed(1)} kg</b> no total`));
      const again = el('button', 'lsj-cta', 'Nova expedição ▸');
      again.type = 'button';
      again.addEventListener('click', () => {
        endBox.classList.remove('open');
        box.lost.fill(false);
        box.jig = 0;
        renderBoxBtn();
        onAgain();
      });
      endInner.appendChild(again);
      endBox.appendChild(endInner);
      endBox.classList.add('open');
    },
    /** Luz de cada ponto de pesca nesta expedição: { costao: 'noite', praia: 'sol' }. */
    setLights(lights) { box.lights = { ...lights }; renderBoxBtn(); },
    /** Contrato da expedição: { text, have, need, done }. */
    setContract(c) { box.contract = c; renderBoxBtn(); },
    /** Pacote 9: resumo do progresso salvo (progressSummary); também dá o número da expedição. */
    setProgress(p) { box.progress = p; box.expedition = p.expedition; },
    /** Liga o "toque para pular" das dicas do micro-tutorial. */
    setTipsSkippable(on, skip) { onSkip = on ? skip : null; },
    setBoxEnabled(enabled) { boxBtn.disabled = !enabled; },
    refresh() { renderBoxBtn(); },

    handlers,
    get mode() { return mode; },
    setMode,
    panel,
    /** Y (px, a partir do topo do jogo) em que começa a base com barras e botões; o peixe não passa daqui. */
    dockTop() {
      const host = root.getBoundingClientRect();
      return dockIn.getBoundingClientRect().top - host.top;
    },
    /** type: hint | tip | action | loss | catch (molduras 9-slice). art: { id, word, icon } da fila de mensagens. */
    setMessage(text, type = 'hint', art = null) {
      status.classList.toggle('empty', !text);
      if (statusTx.textContent !== text) statusTx.textContent = text;
      if (status.dataset.type !== type) status.dataset.type = type;
      const ic = art?.icon ? iconSrc(art.icon) : '';
      if ((statusIc.getAttribute('src') || '') !== ic) { if (ic) statusIc.src = ic; else statusIc.removeAttribute('src'); }
      if (art?.id && art.id !== lastMsgId) {
        lastMsgId = art.id;
        if (art.word) {
          word.src = wordSrc(art.word);
          word.classList.remove('pop');
          void word.offsetWidth; // reinicia a animação
          word.classList.add('pop');
        }
      }
    },
    setPower(p, meters) {
      powerFill.style.width = `${Math.round(p * 100)}%`;
      powerLabel.textContent = `≈ ${meters} m`;
      dock.dataset.charging = p > 0 ? '1' : '0';
      btnCast.classList.toggle('is-charging', p > 0);
    },
    /** Profundidade discreta no HUD durante FALL / JERK / RETRIEVE. */
    setDepth(depthPx, onBottom = false) {
      const meters = (Math.max(0, depthPx) / DEPTH_PX_PER_METER).toFixed(1).replace('.', ',');
      const text = onBottom ? `⚓ ${meters} m · FUNDO` : `▾ ${meters} m`;
      if (text !== lastDepthText) {
        lastDepthText = text;
        depthPill.textContent = text;
      }
      if (Boolean(onBottom) !== lastDepthBottom) {
        lastDepthBottom = Boolean(onBottom);
        depthPill.classList.toggle('bottom', lastDepthBottom);
      }
    },
    /** Configura a faixa verde (uma vez) e atualiza marcador / sequência. */
    setRhythm({ phase, combo, history, sweet, flash, inSweet, pattern }) {
      // o marcador sobe como o jig: da base (0) ao topo (1)
      rhythmSweet.style.top = `${(1 - sweet[1]) * 100}%`;
      rhythmSweet.style.height = `${(sweet[1] - sweet[0]) * 100}%`;
      const sk = sweet.join();
      if (lastSweet && sk !== lastSweet) { // o verde mudou de lugar: destaca
        rhythmSweet.classList.remove('pop');
        void rhythmSweet.offsetWidth;
        rhythmSweet.classList.add('pop');
      }
      lastSweet = sk;
      // bolinhas = cadência do padrão; a acesa é o passo atual (só nas iscas com mais de um passo)
      const pk = pattern && pattern.total > 1 ? `${pattern.index}/${pattern.total}` : '';
      if (rhythmPips.dataset.k !== pk) {
        rhythmPips.dataset.k = pk;
        rhythmPips.innerHTML = pk ? Array.from({ length: pattern.total }, (_, i) => `<i class="${i === pattern.index ? 'on' : ''}"></i>`).join('') : '';
      }
      rhythmMark.style.top = `${(1 - phase) * 100}%`;
      rhythmTrail.style.top = `${(1 - phase) * 100}%`;
      // o botão acende e avisa quando é a hora de apertar
      const go = Boolean(inSweet) && mode === 'water';
      btnJerk.classList.toggle('go', go);
      const sub = btnJerk.querySelector('small');
      const want = mode === 'strike' ? 'toque agora!' : (go ? 'AGORA!' : 'no ritmo verde');
      if (sub.textContent !== want) sub.textContent = want;
      if (flash) sweetFlash = 0.18;
      else sweetFlash = Math.max(0, sweetFlash - 0.016);
      rhythmSweet.classList.toggle('flash', sweetFlash > 0);
      const tag = combo >= 3 ? `ÓTIMO ×${combo}` : (combo > 0 ? `BOM ×${combo}` : `${pattern ? pattern.label : ''}`);
      if (rhythmTag.textContent !== tag) rhythmTag.textContent = tag;
      const key = history.map((h) => (h ? 1 : 0)).join('');
      if (rhythmHist.dataset.k !== key) {
        rhythmHist.dataset.k = key;
        rhythmHist.innerHTML = history.map((h) => `<i class="${h ? '' : 'miss'}"></i>`).join('');
      }
    },
    /** Briga: zonas frouxa (<20%), segura e risco (>85%) + energia do peixe + distância/estado. */
    setTension({ tension, stamina, jumping, running = false, distance = 0 }) {
      const pct = Math.round(tension * 100);
      tFill.style.width = `${pct}%`;
      tNeedle.style.left = `${pct}%`;
      const high = tension > 0.85;
      const slack = tension < 0.2;
      const color = high ? '#ef4444' : (slack ? '#f59e0b' : '#3ddc97');
      tFill.style.background = color;
      tFill.style.color = color;
      tFill.classList.toggle('danger', high);
      tFill.classList.toggle('slack', slack);
      tStam.style.width = `${Math.round(stamina * 100)}%`;
      const meters = Math.max(1, Math.round(distance / 14));
      tDist.textContent = `📍 ~${meters} m`;
      const danger = jumping || high;
      const pumpReady = !danger && !slack && (!running || stamina < 0.35);
      btnPump.classList.toggle('ready', pumpReady);
      let stateText = '🎣 Brecha — Puxe!';
      let stateCls = 'state go';
      let tag = 'ideal: zona verde';
      let bad = false;
      if (jumping) {
        stateText = '⚡ Saltando! Ceda';
        stateCls = 'state warn';
        tag = 'segure CEDER';
        bad = true;
      } else if (high) {
        stateText = '⚠ Risco de estourar!';
        stateCls = 'state warn';
        tag = 'segure CEDER';
        bad = true;
      } else if (slack) {
        stateText = '〰 Linha frouxa';
        stateCls = 'state warn';
        tag = 'segure RECOLHER';
        bad = true;
      } else if (running && stamina >= 0.35) {
        stateText = '💨 Correndo';
        stateCls = 'state warn';
        tag = 'mantenha na zona verde';
      } else if (stamina < 0.28) {
        stateText = '😮‍💨 Cansado — Puxe!';
        tag = 'toque PUXAR / RECOLHER';
      }
      if (tState.textContent !== stateText) tState.textContent = stateText;
      if (tState.className !== stateCls) tState.className = stateCls;
      if (tTag.textContent !== tag) tTag.textContent = tag;
      tTag.classList.toggle('bad', bad);
      tensionEl.classList.toggle('jump', Boolean(jumping));
      dock.dataset.jump = jumping ? '1' : '0';
    },
    clearJumpFrame() { dock.dataset.jump = '0'; tensionEl.classList.remove('jump'); },
    rhythmFeedback(text, good) {
      if (good) rhythmFb.innerHTML = `<img src="${wordSrc('otimo')}" alt="${text}">`;
      else rhythmFb.textContent = text;
      rhythmFb.className = `fb show ${good ? 'ok' : 'bad'}`;
      clearTimeout(fbTimer);
      fbTimer = setTimeout(() => rhythmFb.classList.remove('show'), 600);
    },
    setStrikeLabel(on) {
      btnJerk.querySelector('span').textContent = on ? 'FISGAR!' : 'JERK';
    },
  };

  boxBtn.addEventListener('click', () => api.openBox({ locked: boxBtn.dataset.locked === '1' }));
  api.setBoxLocked = (locked) => { boxBtn.dataset.locked = locked ? '1' : '0'; };

  renderBoxBtn();
  return api;
}
