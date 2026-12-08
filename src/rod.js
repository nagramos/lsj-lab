// Caniço (A13b): curva quadrática da mão do pescador (no costão) até a ponteira (ROD_TIP).
// Só visual: a ponteira fica fixa (a linha e a física partem dela); o meio verga para o lado
// da linha conforme a carga (força do arremesso, tensão da briga, jerk). Sem PixiJS: testável.

import { ROD_TIP } from './physics-lsj.js';

export const ROD = Object.freeze({
  base: { x: 112, y: 344 }, // cabo apoiado nas pedras do costão, rente à água: o caniço sobe até a ponteira
  rest: 5,       // px de curva parado (o blank já tem um pouco de arco)
  power: 26,     // px a mais com a força do arremesso no máximo
  tension: 48,   // px a mais com a tensão da briga no máximo
  jerk: 16,      // px no puxão do jerk
});

/** Quanto o caniço verga (px no meio), a partir da carga do momento. */
export function rodBend({ power = 0, tension = 0, jerk = 0 } = {}) {
  const c = (v) => Math.min(1, Math.max(0, v || 0));
  return ROD.rest + ROD.power * c(power) + ROD.tension * c(tension) + ROD.jerk * c(jerk);
}

/**
 * Pontos da curva: { base, ctrl, tip }. `toward` = para onde a linha puxa (o jig ou o peixe);
 * o meio do caniço verga para esse lado (perpendicular ao blank).
 */
export function rodCurve(bend, toward, base = ROD.base, tip = ROD_TIP) {
  const dx = tip.x - base.x;
  const dy = tip.y - base.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  const tx = (toward?.x ?? tip.x) - tip.x;
  const ty = (toward?.y ?? tip.y + 1) - tip.y;
  if (nx * tx + ny * ty < 0) { nx = -nx; ny = -ny; } // verga para o lado da linha
  return {
    base,
    ctrl: { x: (base.x + tip.x) / 2 + nx * bend, y: (base.y + tip.y) / 2 + ny * bend },
    tip,
  };
}
