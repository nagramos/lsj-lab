// Virada contínua do peixe (lógica pura, sem PixiJS).
//
// O peixe vira em PROFUNDIDADE: a cabeça gira primeiro e o corpo segue, como em um peixe de verdade.
// Cada ponto do corpo tem sua própria guinada (yaw): 0 = de lado olhando para a direita,
// PI/2 = de frente (ou de costas) para a câmera, PI = de lado olhando para a esquerda.
// O x de cada ponto na tela é a soma de cos(yaw) ao longo do corpo, então a mesma imagem lateral
// encurta, dobra e reabre sem trocar de desenho. A arte front/back só cobre o meio da virada,
// quando o corpo está quase de perfil para a câmera e a imagem lateral não tem o que mostrar.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const TURN = Object.freeze({
  lag: 0.45,         // quanto a cauda atrasa em relação à cabeça (fração da virada)
  depth: 0.3,        // perspectiva: o lado do corpo mais perto da câmera cresce um pouco
  cover: [0.5, 0.34], // largura visível do corpo (em L) em que a arte front/back começa a cobrir e cobre tudo
  time: Object.freeze({ xareu: 0.5, robalo_flecha: 0.5, sororoca: 0.4, olho_de_boi: 0.72, sardinha: 0.32 }), // s
  thick: 0.085,      // meia-espessura do corpo (em L): arredonda a dobra, que sem isso vira um corte reto
  heavy: 0.3,        // o indivíduo mais pesado da espécie demora 30% mais
  strikeBoost: 1.6,  // no bote e na fuga o peixe vira mais rápido
});

/** Velocidade da virada (unidades de `face` por segundo; a virada inteira anda 2). heavy: 0 … 1. */
export function turnRate(species, heavy = 0, urgent = false) {
  const t = (TURN.time[species] ?? 0.45) * (1 + TURN.heavy * clamp(heavy, 0, 1));
  return (2 / t) * (urgent ? TURN.strikeBoost : 1);
}

/** Guinada (rad) no ponto u do corpo (-0.5 cauda … +0.5 cabeça), dado face (+1 direita … -1 esquerda). */
export function yawAt(face, u) {
  const p = (1 - clamp(face, -1, 1)) / 2;
  return Math.PI * smooth(p * (1 + TURN.lag) - TURN.lag * (0.5 - u));
}

/**
 * Corpo projetado na tela, em comprimentos de corpo, com o meio do peixe em x = 0.
 * Escreve em `out` (reaproveitado, sem alocar): x[i], k[i] (escala da altura) para i = 0 (cauda) … n-1 (cabeça).
 * bulge[i] é o quanto o flanco visível avança em x por ter volume (ver bodyRound).
 * Também devolve min, max (extremos em x) e front (0 … 1, quanto a arte front/back cobre).
 */
export function turnProfile(face, n, back = false, out = { x: [], k: [], bulge: [] }) {
  const step = 1 / (n - 1);
  const dir = back ? -1 : 1; // de frente: a cabeça vem para a câmera; de costas: a cauda fica mais perto
  let x = 0;
  let z = 0;
  let prev = yawAt(face, -0.5);
  out.x[0] = 0;
  out.k[0] = 0;
  for (let i = 1; i < n; i++) {
    const y = yawAt(face, i * step - 0.5);
    const m = (prev + y) / 2;
    x += Math.cos(m) * step;
    z += Math.sin(m) * step;
    out.x[i] = x;
    out.k[i] = z;
    prev = y;
  }
  const mid = (n - 1) / 2;
  const a = Math.floor(mid);
  const b = Math.ceil(mid);
  const x0 = (out.x[a] + out.x[b]) / 2;
  const z0 = (out.k[a] + out.k[b]) / 2;
  out.min = Infinity;
  out.max = -Infinity;
  for (let i = 0; i < n; i++) {
    out.x[i] -= x0;
    out.k[i] = 1 + (out.k[i] - z0) * dir * TURN.depth;
    out.min = Math.min(out.min, out.x[i]);
    out.max = Math.max(out.max, out.x[i]);
    // normal do flanco virado para a câmera; a troca de sinal em 90° é suavizada
    const yaw = yawAt(face, i * step - 0.5);
    const u = (i * step - 0.6) / 0.42; // mais grosso logo atrás da cabeça, fino na cauda
    out.bulge[i] = -dir * Math.sin(yaw) * clamp(Math.cos(yaw) * 3, -1, 1) * TURN.thick * Math.sqrt(Math.max(0, 1 - u * u));
  }
  out.front = smooth((TURN.cover[0] - (out.max - out.min)) / (TURN.cover[0] - TURN.cover[1]));
  return out;
}

/** Volume na altura v da imagem (-0.5 topo … 0.5 base): cheio no meio do corpo, zero nas nadadeiras. */
export const bodyRound = (v) => Math.sqrt(Math.max(0, 1 - (v / 0.32) ** 2));

/** Posição x (em L) de um ponto do corpo durante a virada. Parado, vale u ou -u. */
export function turnX(face, u) {
  if (face >= 1) return u;
  if (face <= -1) return -u;
  const N = 8;
  let x = 0;
  for (let i = 0; i < N; i++) x += Math.cos(yawAt(face, ((i + 0.5) / N) * u));
  return (x * u) / N;
}
