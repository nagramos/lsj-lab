// Inicialização: liga câmera, cenário e física, desenha os placeholders
// e trata toque / clique / teclado.

import { Camera25D } from './camera.js';
import { WaterScene } from './scene-water.js';
import { JigPhysics, JigState, ROD_TIP } from './physics-lsj.js';

const { Application, Container, Graphics, Text } = globalThis.PIXI;

const HOLD_MS = 450; // segurar por esse tempo = recolher
const NOSE = 34;     // distância do centro do jig até a argola da linha

const HINTS = {
  [JigState.IDLE]: 'Toque ou Espaço para arremessar',
  [JigState.CAST]: 'Arremesso…',
  [JigState.FALL]: 'Toque = jerk  •  Segure = recolher',
  [JigState.JERK]: 'Jerk!',
  [JigState.RETRIEVE]: 'Recolhendo…',
};

// Placeholder do jig. Quando o sprite chegar, troque só esta função
// (âncora no centro, cabeça virada para a esquerda).
function createJigView() {
  return new Graphics()
    .poly([-NOSE, 0, -14, -9, 14, -10, 32, -3, 32, 3, 10, 10, -16, 8]).fill(0xdfe9f2)
    .poly([-NOSE, 0, -14, -9, 14, -10, 32, -3, 4, -2]).fill(0xff4f7b)
    .circle(-22, -1, 3).fill(0x10151c)
    .moveTo(32, 0).quadraticCurveTo(48, 2, 44, 14).quadraticCurveTo(38, 18, 36, 11)
    .stroke({ width: 2.5, color: 0xffd34d });
}

// Placeholder do costão, pescador e vara.
function createShore() {
  return new Graphics()
    .poly([0, 300, 120, 292, 250, 318, 300, 372, 322, 520, 400, 850, 520, 1048, 560, 1080, 0, 1080])
    .fill(0x2b3036)
    .poly([0, 300, 120, 292, 250, 318, 300, 372, 190, 350, 0, 344]).fill(0x4a5158)
    .circle(160, 218, 14).fill(0x15181c)
    .roundRect(146, 232, 28, 46, 10).fill(0x15181c)
    .moveTo(153, 274).lineTo(146, 302).moveTo(167, 274).lineTo(176, 304)
    .stroke({ width: 9, color: 0x15181c, cap: 'round' })
    .moveTo(166, 252).lineTo(ROD_TIP.x, ROD_TIP.y)
    .stroke({ width: 4, color: 0x20252b, cap: 'round' });
}

async function start() {
  const host = document.getElementById('game-container');
  const dpr = window.devicePixelRatio || 1;

  const app = new Application();
  await app.init({
    resizeTo: host,
    preference: 'webgl',
    powerPreference: 'high-performance',
    antialias: dpr < 2,                // em telas densas o MSAA não compensa
    resolution: Math.min(dpr, 2),      // limita o fill rate no celular
    autoDensity: true,
    background: 0x020c1c,
  });
  app.ticker.maxFPS = 60;
  host.appendChild(app.canvas);

  const water = new WaterScene();
  const jig = new JigPhysics({
    onEvent: (name, { x }) => { if (name === 'splash') water.splash(x); },
  });

  const world = new Container();
  const line = new Graphics();
  const jigView = createJigView();
  world.addChild(water.back, createShore(), line, jigView, water.front);

  const hud = new Text({
    text: '',
    style: {
      fontFamily: 'system-ui, sans-serif', fontSize: 16, fontWeight: '600',
      fill: 0xffffff, align: 'center', stroke: { color: 0x04202f, width: 4 },
    },
  });
  hud.anchor.set(0.5, 1);
  app.stage.addChild(world, hud);

  const camera = new Camera25D();
  for (const { node, factor } of water.parallaxLayers) camera.addLayer(node, factor);
  camera.resize(app.screen.width, app.screen.height);
  camera.snap(jig);

  bindInput(app.canvas, jig);

  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);

    jig.update(dt);
    water.update(dt);

    jigView.position.set(jig.x, jig.y);
    jigView.rotation = jig.angle;
    drawLine(line, jig);

    camera.resize(app.screen.width, app.screen.height);
    camera.update(dt, jig);
    camera.apply(world);

    if (hud.text !== HINTS[jig.state]) hud.text = HINTS[jig.state];
    hud.position.set(app.screen.width / 2, app.screen.height - 16);
  });

  // útil para ajustar parâmetros no console: abra com ?debug
  if (new URLSearchParams(location.search).has('debug')) {
    globalThis.lsj = { app, camera, jig, water };
  }
}

function drawLine(line, jig) {
  const noseX = jig.x - Math.cos(jig.angle) * NOSE;
  const noseY = jig.y - Math.sin(jig.angle) * NOSE;
  // barriga na queda, linha esticada no jerk e no recolhimento
  const taut = jig.state === JigState.JERK || jig.state === JigState.RETRIEVE;
  const sag = jig.state === JigState.IDLE || taut ? 0 : 60;
  line.clear()
    .moveTo(ROD_TIP.x, ROD_TIP.y)
    .quadraticCurveTo((ROD_TIP.x + noseX) / 2, (ROD_TIP.y + noseY) / 2 + sag, noseX, noseY)
    .stroke({ width: 1.6, color: 0xffffff, alpha: 0.7 });
}

function bindInput(canvas, jig) {
  let holdTimer = 0;
  let pressed = false;

  const press = () => {
    if (pressed) return;
    pressed = true;
    jig.action(); // responde na hora; segurar depois vira recolhimento
    holdTimer = setTimeout(() => jig.startRetrieve(), HOLD_MS);
  };
  const release = () => {
    if (!pressed) return;
    pressed = false;
    clearTimeout(holdTimer);
    jig.stopRetrieve();
  };

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { if (e.isPrimary && e.button === 0) press(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
}

start().catch((error) => {
  console.error(error);
  document.getElementById('game-container').textContent = 'Não foi possível iniciar o jogo (WebGL).';
});
