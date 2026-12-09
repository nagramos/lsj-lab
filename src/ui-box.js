// Tela da Caixa de Pesca e Recordes (extraída de src/ui.js).
import { MODELS, LIGHT_LOOK, colorAppeal, lureById } from './jigs.js';
import { SPECIES_NAME, contractById, contractText } from './contracts.js';

const fmtKg = (kg) => `${String(kg).replace('.', ',')} kg`;
const lureName = (id) => { const l = lureById(id); return l ? `${l.name} ${l.color}` : ''; };

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

const UI_ART = './assets/ui';
const uiBtnSrc = (name) => `${UI_ART}/btn-${name}.png`;

export function contractLine(c, missLabel = 'Objetivo') {
  return el('div', `lsj-contract${c.done ? ' done' : ''}`,
    `<span class="lsj-ct-badge">${c.done ? '✓ Cumprido' : `<img class="lsj-ct-ic" src="${uiBtnSrc('contract')}" alt="">${missLabel}`}</span>`
    + `<span class="lsj-ct-tx">${c.text}</span>`
    + `<span class="lsj-ct-num">${c.done ? `<img class="lsj-ct-done-ic" src="${UI_ART}/icon-trophy.png" alt="Cumprido">` : `${c.have}/${c.need}`}</span>`);
}

export function createBoxRenderer({
  overlay, inner, box, jigs, scenarios, boxSize, iconSrc, remaining,
  onCloseConfirm, onClose = () => overlay.classList.remove('open'), onRenderBtn, onEndExpedition, onForceRetrieve,
}) {
  function lightNote(j) {
    const light = box.lights[box.scenario];
    const pct = Math.round((colorAppeal(j.id, light) - 1) * 100);
    const name = (LIGHT_LOOK[light] || LIGHT_LOOK.golden).name;
    const say = pct > 0 ? `<b>+${pct}%</b> de atração` : pct < 0 ? `<b>${pct}%</b> de atração` : 'atração normal';
    return `<div class="lsj-light-note">Cor nesta luz (${name}): ${say}</div>`;
  }

  const where = (r) => [
    lureName(r.lure),
    LIGHT_LOOK[r.light]?.name,
    scenarios.find((s) => s.id === r.scenario)?.name,
    r.expedition && `exp. #${r.expedition}`,
  ].filter(Boolean).join(' • ');

  function renderRecords() {
    const p = box.progress || { expeditionsDone: 0, fish: 0, kg: 0, contractsDone: 0, contractsById: {}, records: {}, trophies: [] };
    inner.innerHTML = '';
    inner.classList.add('lsj-rec');
    const top = el('div', 'lsj-box-top', `<h2><img class="lsj-h-ic" src="${iconSrc('trophy')}" alt="">Recordes</h2>`);
    const back = el('button', 'lsj-back', `<img class="lsj-btn-ic" src="${uiBtnSrc('back')}" alt=""><span>Caixa</span>`);
    back.type = 'button';
    back.addEventListener('click', () => { box.view = 'box'; renderBox(); overlay.scrollTop = 0; });
    top.appendChild(back);
    inner.appendChild(top);
    inner.appendChild(el('div', 'lsj-rec-stats',
      `<div>${p.expeditionsDone}<small>expedições</small></div><div>${p.fish}<small>peixes</small></div>`
      + `<div>${p.contractsDone}<small>objetivos</small></div>`));
    inner.appendChild(el('h3', '', `<img class="lsj-sec-ic" src="${uiBtnSrc('peixes')}" alt="">RECORDE POR ESPÉCIE`));
    const rec = el('ul');
    for (const sp of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
      const r = p.records[sp];
      rec.appendChild(r
        ? el('li', '', `<span>${SPECIES_NAME[sp]}</span><b>${fmtKg(r.kg)}</b><small>${where(r)}</small>`)
        : el('li', 'none', `<span>${SPECIES_NAME[sp]}</span><b>—</b><small>ainda não capturado</small>`));
    }
    inner.appendChild(rec);
    inner.appendChild(el('h3', '', 'TROFÉUS (MAIORES CAPTURAS)'));
    const tr = el('ul');
    if (!p.trophies.length) tr.appendChild(el('li', 'none', '<span>Nenhuma captura ainda</span>'));
    p.trophies.forEach((t, i) => tr.appendChild(el('li', '', `<span>${i + 1}. ${SPECIES_NAME[t.species] || t.species}</span><b>${fmtKg(t.kg)}</b><small>${where(t)}</small>`)));
    inner.appendChild(tr);
    const ids = Object.keys(p.contractsById);
    if (ids.length) {
      inner.appendChild(el('h3', '', 'OBJETIVOS CUMPRIDOS'));
      const cl = el('ul');
      for (const id of ids) {
        const c = contractById(id);
        cl.appendChild(el('li', '', `<span>${c ? contractText(c) : id}</span><b>×${p.contractsById[id]}</b>`));
      }
      inner.appendChild(cl);
    }
    inner.appendChild(el('div', 'lsj-light-note', `Total: ${fmtKg(Math.round(p.kg * 10) / 10)} • salvo neste aparelho`));
  }

  function renderBox() {
    if (box.view === 'records') return renderRecords();
    inner.classList.remove('lsj-rec');
    const j = jigs[box.jig];
    const spotLight = box.lights[box.scenario];
    const spotLook = LIGHT_LOOK[spotLight] || LIGHT_LOOK.golden;
    inner.innerHTML = '';

    const top = el('div', 'lsj-box-top',
      `<h2><img class="lsj-h-ic" src="${uiBtnSrc('lure-box')}" alt="">Caixa de pesca</h2>`);
    const topR = el('div', 'lsj-box-top-r', `<span>Exp. #${box.expedition}</span>`);
    const recMini = el('button', 'lsj-rec-mini', `<img class="lsj-btn-ic" src="${uiBtnSrc('peixes')}" alt=""><span>Recordes</span>`);
    recMini.type = 'button';
    recMini.addEventListener('click', () => { box.view = 'records'; renderBox(); overlay.scrollTop = 0; });
    const closeBtn = el('button', 'lsj-box-close', `<img src="${uiBtnSrc('close')}" alt="">`);
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Fechar caixa de pesca');
    closeBtn.addEventListener('click', () => onClose());
    topR.append(recMini, closeBtn);
    top.appendChild(topR);
    inner.appendChild(top);

    if (box.contract.text) inner.appendChild(contractLine(box.contract));

    inner.appendChild(el('div', 'lsj-sec', 'Ponto de pesca'));
    const spotRow = el('div', 'lsj-spot-row');
    const scn = el('div', 'lsj-scn');
    for (const s of scenarios) {
      const look = LIGHT_LOOK[box.lights[s.id]] || LIGHT_LOOK.golden;
      const b = el('button', box.scenario === s.id ? 'sel' : '', `<i class="lsj-scn-bg"></i><span>${s.name}<small>${s.sub}</small></span>`);
      b.type = 'button';
      const bg = b.querySelector('.lsj-scn-bg');
      bg.style.backgroundImage = `url(${s.img})`;
      bg.style.filter = look.css;
      b.disabled = box.locked;
      b.addEventListener('click', () => { box.scenario = s.id; renderBox(); });
      scn.appendChild(b);
    }
    spotRow.appendChild(scn);
    spotRow.appendChild(el('div', 'lsj-weather-spot',
      `<span class="lsj-ws-ic" aria-hidden="true">${spotLook.icon}</span>`
      + `<div class="lsj-ws-tx"><b>${spotLook.name}</b><small>${spotLook.hint}</small></div>`));
    inner.appendChild(spotRow);

    inner.appendChild(el('div', 'lsj-sec', `<span><img class="lsj-seal-ic" src="${uiBtnSrc('jigs')}" alt="">Iscas por modelo</span><b>${remaining()} / ${boxSize} restantes</b>`));

    if (box.locked) {
      const lockBanner = el('div', 'lsj-lock-banner',
        '<span>🔒 Jig na água — recolha para trocar de isca ou ponto</span>');
      if (onForceRetrieve) {
        const pullBtn = el('button', '', 'Recolher e trocar');
        pullBtn.type = 'button';
        pullBtn.addEventListener('click', () => {
          onForceRetrieve();
          box.locked = false;
          renderBox();
        });
        lockBanner.appendChild(pullBtn);
      }
      inner.appendChild(lockBanner);
    }

    const tray = el('div', `lsj-tray${box.locked ? ' locked' : ''}`);
    const scrollRestores = [];
    const contractTextLow = !box.contract.done && box.contract.text ? box.contract.text.toLowerCase() : '';
    for (const model of Object.values(MODELS)) {
      const items = jigs.map((jg, i) => ({ jg, i })).filter(({ jg }) => jg.model === model.id);
      if (!items.length) continue;

      const row = el('div', 'lsj-model-row');
      const selInModel = items.findIndex(({ i }) => i === box.jig);
      const activeIdx = selInModel >= 0 ? selInModel : 0;
      const isGoalModel = contractTextLow && contractTextLow.includes(model.name.toLowerCase());
      const goalBadge = isGoalModel ? `<span class="lsj-car-goal" title="Pedido no objetivo atual"><img src="${uiBtnSrc('contract')}" alt="Objetivo"></span>` : '';
      const head = el('div', 'lsj-car-head',
        `<div class="lsj-car-title">${model.name} · ${model.grams} g ${goalBadge}</div>`);
      const nav = el('div', 'lsj-car-nav');
      const prevBtn = el('button', '', '‹');
      prevBtn.type = 'button';
      prevBtn.setAttribute('aria-label', `Cor anterior de ${model.name}`);
      const nextBtn = el('button', '', '›');
      nextBtn.type = 'button';
      nextBtn.setAttribute('aria-label', `Próxima cor de ${model.name}`);
      nav.append(prevBtn, nextBtn);
      head.appendChild(nav);
      row.appendChild(head);

      const track = el('div', 'lsj-car-track');
      items.forEach(({ jg, i }) => {
        const pct = Math.round((colorAppeal(jg.id, spotLight) - 1) * 100);
        const tagHtml = pct !== 0 ? `<span class="ctag${pct < 0 ? ' neg' : ''}">${pct > 0 ? `+${pct}%` : `${pct}%`}</span>` : '';
        const artHtml = jg.model === 'blade'
          ? `<span class="lsj-jig-art has-blade"><img class="jig-body" src="./assets/jigs/${jg.id}.png" alt="${jg.name} ${jg.color}"><img class="jig-blade" src="./assets/jigs/blade-spin.png" alt=""></span>`
          : `<img src="./assets/jigs/${jg.id}.png" alt="${jg.name} ${jg.color}">`;
        const card = el('button', `lsj-car-item${box.jig === i ? ' sel' : ''}${box.lost[i] ? ' lost' : ''}`,
          `${artHtml}${tagHtml}`);
        card.type = 'button';
        card.title = `${jg.name} — ${jg.color}`;
        card.setAttribute('aria-label', `${jg.name} ${jg.color}${pct !== 0 ? ` (${pct > 0 ? `+${pct}%` : `${pct}%`})` : ''}`);
        card.disabled = box.locked || box.lost[i];
        card.addEventListener('click', () => {
          let nextScroll = track.scrollLeft;
          const left = card.offsetLeft;
          const right = left + card.offsetWidth;
          const viewLeft = track.scrollLeft;
          const viewRight = viewLeft + track.clientWidth;
          if (left < viewLeft) {
            nextScroll = Math.max(0, left - 8);
          } else if (right > viewRight) {
            nextScroll = right - track.clientWidth + 16;
          }
          box.scrollByModel[model.id] = nextScroll;
          box.jig = i;
          renderBox();
        });
        track.appendChild(card);
      });

      const scrollModel = (dir) => {
        const cardW = track.firstElementChild ? track.firstElementChild.offsetWidth + 8 : 136;
        track.scrollBy({ left: dir * cardW, behavior: 'smooth' });
      };
      prevBtn.setAttribute('aria-label', `Rolar ${model.name} para a esquerda`);
      nextBtn.setAttribute('aria-label', `Rolar ${model.name} para a direita`);
      prevBtn.addEventListener('click', () => scrollModel(-1));
      nextBtn.addEventListener('click', () => scrollModel(1));
      track.addEventListener('scroll', () => { box.scrollByModel[model.id] = track.scrollLeft; }, { passive: true });

      row.appendChild(track);
      tray.appendChild(row);

      scrollRestores.push(() => {
        const restore = () => {
          const saved = box.scrollByModel[model.id];
          if (typeof saved === 'number') {
            track.scrollLeft = saved;
          } else if (selInModel >= 0) {
            const target = track.children[activeIdx];
            if (target) track.scrollLeft = Math.max(0, target.offsetLeft - (track.clientWidth - target.clientWidth) / 2);
          }
        };
        if (track.clientWidth > 0) restore();
        else requestAnimationFrame(restore);
      });
    }

    tray.appendChild(el('div', `lsj-tray-foot${box.locked ? '' : ' end'}`,
      (box.locked ? '<span>Jig em campo: recolha para trocar</span>' : '')
      + '<span>Perdeu 1 = −1 isca</span>'));
    inner.appendChild(tray);
    for (const fn of scrollRestores) fn();

    const [fall, reach, vib] = j.bars;
    inner.appendChild(el('div', 'lsj-card',
      `<div class="lsj-jig-desc"><b>${j.name} ${j.grams} g</b></div>`
      + lightNote(j)
      + `<div class="lsj-bars"><span>Queda</span><i><u style="width:${fall * 100}%"></u></i>`
      + `<span>Alcance</span><i><u style="width:${reach * 100}%"></u></i>`
      + `<span>Vibração</span><i><u style="width:${vib * 100}%"></u></i></div>`));

    const leaderBtn = el('button', `lsj-leader-btn${box.leader ? ' on' : ''}`,
      `<div class="lsj-leader-body">`
      + `<div class="lsj-leader-head"><span>🪢 Líder reforçado</span>`
      + `<span class="lsj-switch" aria-hidden="true"><i></i><b>${box.leader ? 'ON' : 'OFF'}</b></span></div>`
      + `<div class="lsj-leader-metrics">`
      + `<div class="lsj-lm gain"><span>🛡️ Corte Sororoca</span><b>${box.leader ? '35% → 10%' : '35% risco'}</b><i><u style="width:${box.leader ? 90 : 35}%"></u></i></div>`
      + `<div class="lsj-lm loss"><span>⏱️ Janela fisgada</span><b>${box.leader ? '−15% tempo' : 'Normal'}</b><i><u style="width:${box.leader ? 70 : 100}%"></u></i></div>`
      + `</div></div>`);
    leaderBtn.type = 'button';
    leaderBtn.disabled = box.locked;
    leaderBtn.setAttribute('aria-pressed', String(box.leader));
    leaderBtn.addEventListener('click', () => {
      box.leader = !box.leader;
      renderBox();
    });
    inner.appendChild(leaderBtn);

    const actions = el('div', `lsj-box-actions${box.locked || !onEndExpedition ? ' single' : ''}`);
    if (!box.locked && onEndExpedition) {
      const restart = el('button', `lsj-restart${box.confirmEnd ? ' warn' : ''}`,
        `<img class="lsj-btn-ic" src="${uiBtnSrc('exit')}" alt=""><span>${box.confirmEnd ? 'Confirmar?' : 'Recomeçar'}</span>`);
      restart.type = 'button';
      restart.addEventListener('click', () => {
        if (!box.confirmEnd) { box.confirmEnd = true; renderBox(); return; }
        box.confirmEnd = false;
        overlay.classList.remove('open');
        onRenderBtn();
        onEndExpedition();
      });
      actions.appendChild(restart);
    }
    const cta = el('button', 'lsj-cta',
      box.locked ? `<img class="lsj-btn-ic" src="${uiBtnSrc('back')}" alt=""><span>Voltar</span>` : 'Pescar! ▸');
    cta.type = 'button';
    cta.addEventListener('click', () => onCloseConfirm());
    actions.appendChild(cta);
    inner.appendChild(actions);
  }

  return { renderBox, renderRecords };
}
