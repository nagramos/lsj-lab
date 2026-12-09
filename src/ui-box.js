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

export function contractLine(c, missLabel = 'Objetivo') {
  return el('div', `lsj-contract${c.done ? ' done' : ''}`,
    `<span class="lsj-ct-badge">${c.done ? '✓ Cumprido' : `🎯 ${missLabel}`}</span>`
    + `<span class="lsj-ct-tx">${c.text}</span>`
    + `<span class="lsj-ct-num">${c.done ? '🏆' : `${c.have}/${c.need}`}</span>`);
}

export function createBoxRenderer({
  overlay, inner, box, jigs, scenarios, boxSize, iconSrc, remaining,
  onCloseConfirm, onRenderBtn, onEndExpedition, onForceRetrieve,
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
    const back = el('button', 'lsj-back', '◂ Caixa');
    back.type = 'button';
    back.addEventListener('click', () => { box.view = 'box'; renderBox(); overlay.scrollTop = 0; });
    top.appendChild(back);
    inner.appendChild(top);
    inner.appendChild(el('div', 'lsj-rec-stats',
      `<div>${p.expeditionsDone}<small>expedições</small></div><div>${p.fish}<small>peixes</small></div>`
      + `<div>${p.contractsDone}<small>objetivos</small></div>`));
    inner.appendChild(el('h3', '', 'RECORDE POR ESPÉCIE'));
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
      `<h2><img class="lsj-h-ic" src="./assets/icons/icon-192.png" alt="" style="border-radius:50%">Caixa de pesca</h2>`);
    const topR = el('div', 'lsj-box-top-r', `<span>Exp. #${box.expedition}</span>`);
    const recMini = el('button', 'lsj-rec-mini', '🏆 Recordes');
    recMini.type = 'button';
    recMini.addEventListener('click', () => { box.view = 'records'; renderBox(); overlay.scrollTop = 0; });
    topR.appendChild(recMini);
    top.appendChild(topR);
    inner.appendChild(top);

    if (box.contract.text) inner.appendChild(contractLine(box.contract));

    inner.appendChild(el('div', 'lsj-sec', 'Ponto de pesca'));
    const scn = el('div', 'lsj-scn');
    for (const s of scenarios) {
      const look = LIGHT_LOOK[box.lights[s.id]] || LIGHT_LOOK.golden;
      const b = el('button', box.scenario === s.id ? 'sel' : '', `<i class="lsj-scn-bg"></i><span>${s.name}<small>${look.icon} ${look.name} • ${s.sub}</small></span>`);
      b.type = 'button';
      const bg = b.querySelector('.lsj-scn-bg');
      bg.style.backgroundImage = `url(${s.img})`;
      bg.style.filter = look.css;
      b.disabled = box.locked;
      b.addEventListener('click', () => { box.scenario = s.id; renderBox(); });
      scn.appendChild(b);
    }
    inner.appendChild(scn);

    inner.appendChild(el('div', 'lsj-weather-bar',
      `<span><b>${spotLook.icon} ${spotLook.name}</b> · ${spotLook.hint}</span>`));

    inner.appendChild(el('div', 'lsj-sec', `<span><img class="lsj-seal-ic" src="${iconSrc('jig')}" alt="">Iscas por modelo</span><b>${remaining()} / ${boxSize}</b>`));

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
    for (const model of Object.values(MODELS)) {
      const items = jigs.map((jg, i) => ({ jg, i })).filter(({ jg }) => jg.model === model.id);
      if (!items.length) continue;

      const row = el('div', 'lsj-model-row');
      const selInModel = items.findIndex(({ i }) => i === box.jig);
      const activeIdx = selInModel >= 0 ? selInModel : 0;
      const head = el('div', 'lsj-car-head',
        `<div class="lsj-car-title">${model.name} · ${model.grams} g <small>${selInModel >= 0 ? items[selInModel].jg.color : `${items.length} cores`}</small></div>`);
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
          `${tagHtml}${artHtml}`
          + `<span class="cname">${jg.color}</span>`);
        card.type = 'button';
        card.title = `${jg.name} — ${jg.color}`;
        card.disabled = box.locked || box.lost[i];
        card.addEventListener('click', () => {
          box.scrollByModel[model.id] = track.scrollLeft;
          box.jig = i;
          renderBox();
        });
        track.appendChild(card);
      });

      const stepModel = (dir) => {
        if (box.locked) return;
        const avail = items.filter(({ i }) => !box.lost[i]);
        if (!avail.length) return;
        const curPos = avail.findIndex(({ i }) => i === box.jig);
        const nextPos = curPos < 0 ? 0 : (curPos + dir + avail.length) % avail.length;
        box.jig = avail[nextPos].i;
        box.scrollByModel[model.id] = null;
        renderBox();
      };
      prevBtn.disabled = box.locked;
      nextBtn.disabled = box.locked;
      prevBtn.addEventListener('click', () => stepModel(-1));
      nextBtn.addEventListener('click', () => stepModel(1));
      track.addEventListener('scroll', () => { box.scrollByModel[model.id] = track.scrollLeft; }, { passive: true });

      row.appendChild(track);
      tray.appendChild(row);

      requestAnimationFrame(() => {
        const saved = box.scrollByModel[model.id];
        if (typeof saved === 'number') {
          track.scrollLeft = saved;
        } else if (selInModel >= 0) {
          const target = track.children[activeIdx];
          if (target) track.scrollLeft = Math.max(0, target.offsetLeft - (track.clientWidth - target.clientWidth) / 2);
        }
      });
    }

    tray.appendChild(el('div', 'lsj-tray-foot',
      `<span>${box.locked ? 'Jig em campo: recolha para trocar' : 'Arraste para o lado para ver as cores'}</span>`
      + `<span>Perdeu 1 = −1 isca</span>`));
    inner.appendChild(tray);

    const [fall, reach, vib] = j.bars;
    inner.appendChild(el('div', 'lsj-card',
      `<div class="lsj-jig-desc"><b>${j.name} ${j.grams} g</b> (${j.color}) — ${j.note}.</div>`
      + lightNote(j)
      + `<div class="lsj-bars"><span>Queda</span><i><u style="width:${fall * 100}%"></u></i>`
      + `<span>Alcance</span><i><u style="width:${reach * 100}%"></u></i>`
      + `<span>Vibração</span><i><u style="width:${vib * 100}%"></u></i></div>`));

    const leaderBtn = el('button', `lsj-leader-btn${box.leader ? ' on' : ''}`,
      `<span class="lsj-leader-tx"><span>🪢 Líder reforçado</span>`
      + `<small>${box.leader ? '<b>Ativo</b> · corte da Sororoca 35% → 10% · −15% janela de fisgada' : 'Líder padrão · reduz corte da Sororoca, mas deixa peixes mais desconfiados'}</small></span>`
      + `<span class="lsj-leader-pill">${box.leader ? 'ON' : 'OFF'}</span>`);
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
        box.confirmEnd ? 'Confirmar?' : 'Recomeçar');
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
    const cta = el('button', 'lsj-cta', box.locked ? 'Voltar ▸' : 'Pescar! ▸');
    cta.type = 'button';
    cta.addEventListener('click', () => onCloseConfirm());
    actions.appendChild(cta);
    inner.appendChild(actions);
  }

  return { renderBox, renderRecords };
}
