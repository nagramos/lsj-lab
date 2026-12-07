// Inicialização: liga câmera, cenário e física, desenha os placeholders
// e trata toque / clique / teclado.

import { Camera25D } from './camera.js';
import { WaterScene } from './scene-water.js';
import { JigPhysics, JigState, ROD_TIP } from './physics-lsj.js';

const { Application, Assets, Container, Graphics, Sprite, Text } = globalThis.PIXI;

const HOLD_MS = 450; // segurar por esse tempo = recolher
const NOSE = 34;     // distância do centro do jig até a argola da linha

const HINTS = {
  [JigState.IDLE]: 'Toque ou Espaço para arremessar',
  [JigState.CAST]: 'Arremesso…',
  [JigState.FALL]: 'Toque = jerk  •  Segure = recolher',
  [JigState.JERK]: 'Jerk!',
  [JigState.RETRIEVE]: 'Recolhendo…',
};

function createJigView(texture) {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5, 0.5);
  const scale = (NOSE * 2) / sprite.width;
  sprite.scale.set(scale);
  return sprite;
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

  const [shoreTex, beachTex, jigTex] = await Promise.all([
    Assets.load('./assets/cenarios/costao-rochoso.png'),
    Assets.load('./assets/cenarios/praia-arrebentacao.png'),
    Assets.load('./assets/jigs/jig-1.png'),
  ]);

  const water = new WaterScene();
  const jig = new JigPhysics({
    onEvent: (name, { x }) => { if (name === 'splash') water.splash(x); },
  });

  const scenarioBg = new Sprite(shoreTex);
  scenarioBg.width = 1920;
  scenarioBg.height = 460;
  scenarioBg.alpha = 0.9;

  // Permite alternar cenário via console (?debug) se necessário
  const scenarios = { costao: shoreTex, praia: beachTex };

  const world = new Container();
  const line = new Graphics();
  const jigView = createJigView(jigTex);
  world.addChild(water.back, scenarioBg, line, jigView, water.front);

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
