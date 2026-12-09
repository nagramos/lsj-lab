// Simulação em lote (sem navegador) para ajustar o equilíbrio com número.
//   node tools/sim-balance.mjs [--casts 200] [--seed 7] [--scenario costao|praia] [--leader] [--hit 0.7] [--ai caminho/fish-ai.js] [--react-min 0.5] [--react-max 1.1] [--light sol|golden|nublado|noite] [--raso]
// --light: roda as 6 iscas da Caixa (modelo × cor) nessa luz; sem ele, roda só os modelos com cor neutra.
// Um "jogador robô" arremessa, trabalha a isca no ritmo (acerta o verde com a taxa --hit),
// fisga com tempo de reação humano (0,5–1,1 s, medido em vídeo de teste real: ~1 s) e briga mantendo a tensão no meio.
import { JigPhysics, JigState, ROD_TIP, JIG_PROFILES } from '../src/physics-lsj.js';
import { Rhythm } from '../src/rhythm.js';
import { WORLD } from '../src/camera.js';
import { BOX_LURES, LIGHTS } from '../src/jigs.js';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || i + 1 >= process.argv.length ? true : process.argv[i + 1]); };
// --ai <arquivo.js>: simula outra versão do fish-ai (ex.: a de antes de uma mudança) para comparar
const AI = arg('ai', null);
const { FishManager } = await import(AI ? new URL(AI, `file://${process.cwd()}/`).href : '../src/fish-ai.js');
const CASTS = +arg('casts', 200);
const SEED = +arg('seed', 7);
const SCENARIO = arg('scenario', 'costao');
const LEADER = Boolean(arg('leader', false));
const HIT = +arg('hit', 0.7);
const LIGHT = arg('light', null);
// --raso: imita quem trabalha a isca logo abaixo da superfície e recolhe cedo (Pacote 10: robalo sumia no celular)
const RASO = Boolean(arg('raso', false));
if (LIGHT && !LIGHTS.includes(LIGHT)) throw new Error(`--light: use ${LIGHTS.join('|')}`);
const REACT = [+arg('react-min', 0.5), +arg('react-max', 1.1)]; // reação humana à mordida (s)

const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const bounds = { left: 80, right: WORLD.width - 60, top: WORLD.waterY, bottom: WORLD.height - 30 };
const dt = 1 / 60;
const SP = ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi'];
const blank = () => ({ minutes: 0, casts: 0, snags: 0, lost: 0, ...Object.fromEntries(SP.flatMap((s) => [[`${s}:investigate`, 0], [`${s}:strike`, 0], [`${s}:hooked`, 0], [`${s}:caught`, 0], [`${s}:escaped`, 0]])), missed: 0 });

function runJig(jigId) {
  const rng = mulberry(SEED);
  const st = blank();
  const fm = new FishManager({ rodTip: ROD_TIP, rng, onEvent: (e) => {
    if (SP.includes(e.species) && `${e.species}:${e.type}` in st) st[`${e.species}:${e.type}`]++;
    if (e.type === 'missed') st.missed++;
  } });
  fm.leader = LEADER;
  const jig = new JigPhysics({ onEvent: (n) => { if (n === 'snag') { st.snags++; snagged = true; } } });
  jig.setProfile(jigId);
  if (LIGHT) jig.light = LIGHT;
  jig.snagEnabled = SCENARIO === 'costao';
  const rhythm = new Rhythm(jigId);
  let snagged = false;
  let t = 0;
  fm.update(dt, jig, bounds);

  for (let c = 0; c < CASTS; c++) {
    jig.reset(); rhythm.reset(); snagged = false;
    jig.cast(0.4 + 0.6 * rng());
    st.casts++;
    let jerks = 0;
    let reaction = 0;
    let reactAt = 0;
    let nextJerkAt = 0;
    let retrieving = false;
    const workDepth = RASO ? 0.05 + 0.25 * rng() : 0.1 + 0.85 * rng(); // deixa afundar até aqui e só então começa a trabalhar a isca
    const castStart = t;
    while (t - castStart < 120) {
      const fight = fm.getFightInfo();
      if (fight) {
        fm.setReeling(fight.tension < 0.62);
        fm.setGiving(fight.tension > 0.88);
        jig.x = fight.hookX; jig.y = fight.hookY;
      } else {
        jig.update(dt);
        fm.setReeling(false); fm.setGiving(false);
      }
      const evs = fm.update(dt, jig, bounds);
      t += dt;
      if (evs.some((e) => e.type === 'escaped')) jig.onBottom = false; // o jig volta a cair (como no main.js)
      if (evs.some((e) => e.type === 'escaped' && e.reason === 'bite_off')) { st.lost++; break; }
      if (evs.some((e) => e.type === 'caught')) break;
      if (snagged) { st.lost++; break; }
      if (fight) { reaction = 0; continue; }
      if (jig.state === JigState.IDLE && t - castStart > 2) break;
      if (jig.state === JigState.CAST) continue;

      rhythm.update(dt);
      // reação à mordida
      if (fm.strikeActive) {
        if (reaction === 0) reactAt = REACT[0] + (REACT[1] - REACT[0]) * rng(); // sorteia uma vez por mordida
        reaction += dt;
        if (reaction > reactAt) { fm.onHookAction(); fm.setReeling(true); reaction = 0; }
        continue;
      }
      reaction = 0;
      if (retrieving) { jig.startRetrieve(); continue; }
      if (jig.state === JigState.FALL || jig.state === JigState.JERK) {
        if (jig.onBottom && jig.state === JigState.FALL) { rhythm.press(); jig.jerk(true); jerks++; continue; }
        // jerk quando o marcador está no verde (acerta com prob. HIT) ou aleatório (erra)
        const depth = (jig.y - bounds.top) / (bounds.bottom - bounds.top);
        if (depth < workDepth && !jig.onBottom) continue;
        if (t >= nextJerkAt && jig.state === JigState.FALL) {
          const aim = rng() < HIT;
          if (aim ? rhythm.isInSweet() : rhythm.phase < 0.4) {
            const { hit } = rhythm.press();
            jig.jerk(hit); jig.appeal = rhythm.appeal; jerks++;
            nextJerkAt = t + 0.5;
          }
        }
        if (jerks >= (RASO ? 5 : 8) && jig.state === JigState.FALL) retrieving = true;
      }
    }
    if (fm.hooked) fm.hooked = null;
  }
  st.minutes = t / 60;
  return st;
}

const rows = [];
for (const id of LIGHT ? BOX_LURES.map((l) => l.id) : Object.keys(JIG_PROFILES)) rows.push([id, runJig(id)]);

const f1 = (n) => n.toFixed(1);
const out = [];
out.push(`# Equilíbrio (simulação) — ${CASTS} arremessos por isca, seed ${SEED}, cenário ${SCENARIO}${LIGHT ? `, luz ${LIGHT}` : ''}, líder ${LEADER ? 'sim' : 'não'}, acerto do ritmo ${Math.round(HIT * 100)}%${RASO ? ', jogador raso' : ''}`);
out.push('');
out.push('Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.');
out.push('');
const head = ['Isca', 'min', 'ataques', 'ataques/min', 'fisgadas', 'fisgada/ataque', 'capturas', 'capt./min', 'enroscos', 'cortes'];
out.push(`| ${head.join(' | ')} |`); out.push(`|${head.map(() => '---').join('|')}|`);
const sum = (st, k) => SP.reduce((a, s) => a + st[`${s}:${k}`], 0);
for (const [id, st] of rows) {
  const a = sum(st, 'strike'); const h = sum(st, 'hooked'); const cgt = sum(st, 'caught');
  out.push(`| ${id} | ${f1(st.minutes)} | ${a} | ${f1(a / st.minutes)} | ${h} | ${a ? Math.round(100 * h / a) : 0}% | ${cgt} | ${f1(cgt / st.minutes)} | ${st.snags} | ${st.lost - st.snags} |`);
}
out.push('');
out.push('## Por espécie (soma dos modelos)');
out.push('');
const head2 = ['Espécie', 'investigou', 'ataques', 'fisgadas', 'fisgada/ataque', 'capturas', 'escapes'];
out.push(`| ${head2.join(' | ')} |`); out.push(`|${head2.map(() => '---').join('|')}|`);
for (const s of SP) {
  const g = (k) => rows.reduce((a, [, st]) => a + st[`${s}:${k}`], 0);
  const a = g('strike'); const h = g('hooked');
  out.push(`| ${s} | ${g('investigate')} | ${a} | ${h} | ${a ? Math.round(100 * h / a) : 0}% | ${g('caught')} | ${g('escaped')} |`);
}
out.push('');
out.push('## Por isca × espécie (ataques / fisgadas)');
out.push('');
out.push(`| Isca | ${SP.join(' | ')} |`); out.push(`|---|${SP.map(() => '---').join('|')}|`);
for (const [id, st] of rows) out.push(`| ${id} | ${SP.map((s) => `${st[`${s}:strike`]} / ${st[`${s}:hooked`]}`).join(' | ')} |`);
console.log(out.join('\n'));
