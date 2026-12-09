// Pacote 9: progresso salvo entre sessões (localStorage, sem servidor). Lógica pura: as funções recebem e
// devolvem o estado; só loadProgress/saveProgress tocam no storage (injetado, para testar sem navegador).
//
// Estado (v1):
//   expedition     número da expedição atual (1, 2, 3...)
//   trophies       as TROPHY_MAX maiores capturas de todos os tempos, da maior para a menor
//   records        recorde por espécie: { kg, lure, light, scenario, expedition }
//   contracts      contratos cumpridos: [{ id, expedition }], um por expedição
//   fish, kg       totais de todas as expedições

export const STORAGE_KEY = 'lsj-lab:progress';
export const VERSION = 1;
export const TROPHY_MAX = 10;
const CONTRACT_LOG_MAX = 200;

export function emptyProgress() {
  return { v: VERSION, expedition: 1, trophies: [], records: {}, contracts: [], fish: 0, kg: 0 };
}

const num = (x, d = 0) => (Number.isFinite(x) ? x : d);
const str = (x) => (typeof x === 'string' ? x : '');
const cleanCatch = (c) => ({
  species: str(c?.species), kg: Math.round(num(c?.kg ?? c?.weightKg) * 10) / 10,
  lure: str(c?.lure), light: str(c?.light), scenario: str(c?.scenario), expedition: Math.max(1, Math.floor(num(c?.expedition, 1))),
});

/** Corrige o que vier do storage: campos faltando, tipos errados, versão desconhecida. Nunca lança. */
export function sanitize(raw) {
  const p = emptyProgress();
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return p;
  p.expedition = Math.max(1, Math.floor(num(raw.expedition, 1)));
  p.fish = Math.max(0, Math.floor(num(raw.fish)));
  p.kg = Math.max(0, num(raw.kg));
  if (Array.isArray(raw.trophies)) {
    p.trophies = raw.trophies.map(cleanCatch).filter((t) => t.species && t.kg > 0)
      .sort((a, b) => b.kg - a.kg).slice(0, TROPHY_MAX);
  }
  if (raw.records && typeof raw.records === 'object') {
    for (const [sp, r] of Object.entries(raw.records)) {
      const c = cleanCatch({ ...r, species: sp });
      if (c.kg > 0) { delete c.species; p.records[sp] = c; }
    }
  }
  if (Array.isArray(raw.contracts)) {
    p.contracts = raw.contracts.filter((c) => c && str(c.id))
      .map((c) => ({ id: c.id, expedition: Math.max(1, Math.floor(num(c.expedition, 1))) }))
      .slice(-CONTRACT_LOG_MAX);
  }
  return p;
}

/** Lê do storage (localStorage ou um falso nos testes). Storage ausente, bloqueado ou JSON quebrado: começa do zero. */
export function loadProgress(storage = globalThis.localStorage) {
  try {
    const txt = storage?.getItem(STORAGE_KEY);
    return txt ? sanitize(JSON.parse(txt)) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

/** Grava; devolve false se não deu (modo privado, cota cheia). O jogo segue sem salvar. */
export function saveProgress(p, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

/**
 * Registra uma captura ({ species, weightKg, lure, light, scenario }).
 * Devolve { progress, newRecord, prevKg, trophy } — newRecord só quando bate um recorde que já existia.
 */
export function recordCatch(p, c) {
  const t = cleanCatch({ ...c, expedition: p.expedition });
  if (!t.species || !(t.kg > 0)) return { progress: p, newRecord: false, prevKg: null, trophy: false };
  const prev = p.records[t.species];
  const beats = !prev || t.kg > prev.kg;
  const records = { ...p.records };
  if (beats) { const { species, ...r } = t; records[t.species] = r; }
  const trophies = [...p.trophies, t].sort((a, b) => b.kg - a.kg).slice(0, TROPHY_MAX);
  const next = { ...p, records, trophies, fish: p.fish + 1, kg: Math.round((p.kg + t.kg) * 10) / 10 };
  return { progress: next, newRecord: Boolean(prev) && beats, prevKg: prev ? prev.kg : null, trophy: trophies.includes(t) };
}

/** Marca o contrato desta expedição como cumprido (uma vez por expedição). */
export function recordContract(p, id) {
  if (!id || p.contracts.some((c) => c.expedition === p.expedition)) return p;
  return { ...p, contracts: [...p.contracts, { id, expedition: p.expedition }].slice(-CONTRACT_LOG_MAX) };
}

/** Passa para a próxima expedição. */
export const nextExpedition = (p) => ({ ...p, expedition: p.expedition + 1 });

/** Resumo para a tela de recordes. */
export function progressSummary(p) {
  const done = {};
  for (const c of p.contracts) done[c.id] = (done[c.id] || 0) + 1;
  return {
    expedition: p.expedition,
    expeditionsDone: p.expedition - 1,
    fish: p.fish,
    kg: p.kg,
    contractsDone: p.contracts.length,
    contractsById: done,
    records: p.records,
    trophies: p.trophies,
  };
}
