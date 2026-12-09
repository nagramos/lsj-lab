// A12a: contratos que giram por expedição. Lógica pura (sem DOM nem Pixi): main.js guarda as capturas,
// ui.js só mostra o texto e o progresso. Cada captura: { species, weightKg, lure, model, light, scenario }.
//
// Contrato = filtro (where) + meta (kind, n):
//   count     N capturas que passam no filtro
//   distinct  N espécies diferentes entre as capturas que passam no filtro
//   sameLure  N capturas com a MESMA isca (modelo × cor)

export const SPECIES_NAME = Object.freeze({
  xareu: 'Xaréu', robalo_flecha: 'Robalo-flecha', sororoca: 'Sororoca', olho_de_boi: 'Olho-de-boi', sardinha: 'Sardinha',
});
export const LIGHT_NAME = Object.freeze({ sol: 'Sol', golden: 'Hora dourada', nublado: 'Nublado', noite: 'Noite' });
const LIGHT_IN = { sol: 'com sol', golden: 'na hora dourada', nublado: 'com tempo nublado', noite: 'à noite' };
const SCENARIO_IN = { costao: 'no costão', praia: 'na praia' };
const MODEL_NAME = { short: 'Short Jig', slow: 'Slow Jig' };
const PLURAL = { xareu: 'Xaréus', robalo_flecha: 'Robalos-flecha', sororoca: 'Sororocas', olho_de_boi: 'Olhos-de-boi' };

const k = (id, kind, n, where = {}) => Object.freeze({ id, kind, n, where: Object.freeze(where) });

// Pesos possíveis (fish-ai.js, SPECIES.kg): xaréu 2–8, robalo 1,5–7, sororoca 0,8–4, olho-de-boi 6–25.
export const CONTRACTS = Object.freeze([
  k('xareu-5kg', 'count', 1, { species: 'xareu', minKg: 5 }),
  k('robalo-4kg', 'count', 1, { species: 'robalo_flecha', minKg: 4 }),
  k('sororoca-2kg', 'count', 2, { species: 'sororoca', minKg: 2 }),
  k('olho-15kg', 'count', 1, { species: 'olho_de_boi', minKg: 15 }),
  k('especies-3', 'distinct', 3),
  k('especies-4', 'distinct', 4),
  k('mesma-isca-3', 'sameLure', 3),
  k('slow-2', 'count', 2, { model: 'slow' }),
  k('short-sororoca', 'count', 2, { model: 'short', species: 'sororoca' }),
  k('noite-2', 'count', 2, { light: 'noite' }),
  k('nublado-robalo', 'count', 1, { light: 'nublado', species: 'robalo_flecha' }),
  k('praia-2-especies', 'distinct', 2, { scenario: 'praia' }),
]);

const BY_ID = Object.fromEntries(CONTRACTS.map((c) => [c.id, c]));
export const contractById = (id) => BY_ID[id];

/** Sorteia o contrato da expedição, nunca igual ao anterior. */
export function pickContract(rng = Math.random, prevId = null) {
  const pool = CONTRACTS.filter((c) => c.id !== prevId);
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

export function matches(where, c) {
  if (where.species && c.species !== where.species) return false;
  if (where.minKg != null && !(c.weightKg > where.minKg)) return false;
  if (where.model && c.model !== where.model) return false;
  if (where.light && c.light !== where.light) return false;
  if (where.scenario && c.scenario !== where.scenario) return false;
  return true;
}

/** { have, need, done } do contrato com as capturas da expedição. */
export function contractProgress(contract, catches = []) {
  const ok = catches.filter((c) => matches(contract.where, c));
  let have;
  if (contract.kind === 'distinct') have = new Set(ok.map((c) => c.species)).size;
  else if (contract.kind === 'sameLure') {
    const per = {};
    for (const c of ok) per[c.lure] = (per[c.lure] || 0) + 1;
    have = Math.max(0, ...Object.values(per));
  } else have = ok.length;
  const need = contract.n;
  return { have: Math.min(have, need), need, done: have >= need };
}

/** Texto curto do contrato (Caixa, cartela e fim de expedição). */
export function contractText({ kind, n, where }) {
  const w = where;
  const sp = w.species ? SPECIES_NAME[w.species] : null;
  const kg = w.minKg != null ? ` > ${String(w.minKg).replace('.', ',')} kg` : '';
  const tail = [
    w.model && `com o ${MODEL_NAME[w.model]}`,
    w.light && LIGHT_IN[w.light],
    w.scenario && SCENARIO_IN[w.scenario],
  ].filter(Boolean).join(' ');
  let head;
  if (kind === 'distinct') head = `Capturar ${n} espécies diferentes`;
  else if (kind === 'sameLure') head = `Capturar ${n} peixes com a mesma isca`;
  else if (sp) head = `Capturar ${n} ${n > 1 ? PLURAL[w.species] : sp}${kg}`;
  else head = `Capturar ${n} peixe${n > 1 ? 's' : ''}${kg}`;
  return tail ? `${head} ${tail}` : head;
}

/** Selo curto para a cartela: "Objetivo: 1/3 espécies" ou "Objetivo cumprido". */
export function contractSeal(contract, catches) {
  const p = contractProgress(contract, catches);
  return p.done ? { text: `Objetivo cumprido: ${contractText(contract)}`, done: true }
    : { text: `Objetivo: ${p.have}/${p.need} · ${contractText(contract)}`, done: false };
}

/** Indica se um peixe vivo na água é alvo direto do contrato atual (para seta indicadora). */
export function isContractTarget(contract, fish, caughtSpecies = new Set()) {
  if (!contract || !fish || fish.species === 'sardinha') return false;
  const w = contract.where || {};
  if (w.species) {
    if (fish.species !== w.species) return false;
    if (w.minKg != null && !(fish.weightKg > w.minKg)) return false;
    return true;
  }
  if (contract.kind === 'distinct') return !caughtSpecies.has(fish.species);
  return false;
}

