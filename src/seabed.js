// Fundo do mar (Pacote 6): leito pintado emendável + props (algas, pedras, enroscos) por cenário.
// Dados puros (sem PixiJS): posição de cada prop e a altura do leito em cada x, para testar.

export const SEABED = Object.freeze({
  scale: 0.75,            // 1536×512 → 1152×384 no mundo
  tileW: 1536,
  top: { costao: 880, praia: 872 }, // y do topo da imagem (as pedras começam ~45–200 px abaixo)
  tint: 0xd2dde6,         // um pouco mais apagado: não compete com os peixes
  propTint: 0xc2ced8,
});

// Topo visível do leito (px da imagem) a cada 64 px de largura, medido do alfa dos PNGs.
const PROFILE = {
  costao: [170, 143, 168, 188, 213, 260, 272, 252, 224, 199, 158, 149, 128, 93, 77, 58, 70, 123, 174, 191, 204, 165, 171, 175],
  praia: [246, 250, 241, 231, 235, 219, 235, 232, 221, 222, 228, 212, 186, 174, 184, 206, 209, 224, 221, 214, 217, 227, 236, 242],
};

/** y do mundo onde começa o leito (pedra ou areia) na posição x. */
export function seabedY(scenario, x) {
  const prof = PROFILE[scenario] || PROFILE.costao;
  const w = SEABED.tileW * SEABED.scale;
  const u = (((x % w) + w) % w) / SEABED.scale;      // px da imagem
  const f = u / 64 - 0.5;
  const i = Math.floor(f);
  const t = f - i;
  const a = prof[(i + prof.length) % prof.length];
  const b = prof[(i + 1) % prof.length];
  return SEABED.top[scenario] + (a + (b - a) * t) * SEABED.scale;
}

// Props: nome do arquivo (assets/cenarios/prop-<name>.png), x no mundo, tamanho em px (altura, ou largura em `w`),
// sink = quanto afunda no leito (px). sway = alga balança. Enroscos só no costão (a areia não prende).
export const PROPS = Object.freeze({
  costao: [
    { name: 'kelp-alta', x: 640, h: 300, sink: 30, sway: true },
    { name: 'mexilhoes', x: 735, w: 80, sink: 14 },
    { name: 'kelp-baixa', x: 830, h: 130, sink: 18, sway: true },
    { name: 'enrosco', x: 985, w: 110, sink: 30 },
    { name: 'estrela', x: 1110, w: 60, sink: 10 },
    { name: 'kelp-alta', x: 1200, h: 260, sink: 30, sway: true },
    { name: 'pedra', x: 1320, h: 170, sink: 40 },
    { name: 'kelp-baixa', x: 1430, h: 120, sink: 18, sway: true },
    { name: 'enrosco', x: 1570, w: 100, sink: 30 },
    { name: 'mexilhoes', x: 1660, w: 70, sink: 14 },
    { name: 'kelp-alta', x: 1780, h: 320, sink: 30, sway: true },
    { name: 'kelp-baixa', x: 2000, h: 140, sink: 18, sway: true },
  ],
  praia: [
    { name: 'kelp-baixa', x: 700, h: 110, sink: 16, sway: true },
    { name: 'estrela', x: 930, w: 60, sink: 8 },
    { name: 'pedra', x: 1240, h: 110, sink: 30 },
    { name: 'kelp-baixa', x: 1330, h: 95, sink: 16, sway: true },
    { name: 'estrela', x: 1620, w: 55, sink: 8 },
    { name: 'kelp-baixa', x: 1860, h: 120, sink: 16, sway: true },
  ],
});

export const PROP_NAMES = Object.freeze([...new Set(Object.values(PROPS).flat().map((p) => p.name))]);
