// Inicialização: liga câmera, cenário e física, desenha os placeholders
// e trata toque / clique / teclado.

import { Camera25D, WORLD } from './camera.js';
import { WaterScene } from './scene-water.js';
import { JigPhysics, JigState, ROD_TIP } from './physics-lsj.js';
import { FishManager, FishState, SPECIES } from './fish-ai.js';
import { SoundEngine } from './audio.js';

const { Application, Assets, Container, Graphics, Sprite, Text } = globalThis.PIXI;

const HOLD_MS = 450; // segurar por esse tempo = recolher
const NOSE = 16;     // distância do centro do jig até a argola da linha

const HINTS = {
  [JigState.IDLE]: 'Toque ou Espaço para arremessar',
  [JigState.CAST]: 'Arremesso…',
  [JigState.FALL]: 'Toque = jerk  •  Segure = recolher',
  [JigState.JERK]: 'Jerk!',
  [JigState.RETRIEVE]: 'Recolhendo…',
};

const SPECIES_LABEL = {
  xareu: 'Xaréu',
  robalo_flecha: 'Robalo-flecha',
  sororoca: 'Sororoca',
  olho_de_boi: 'Olho-de-boi',
  sardinha: 'Sardinha',
};

const SPECIES_LEN = {
  xareu: 90,
  robalo_flecha: 100,
  sororoca: 92,
  olho_de_boi: 108,
  sardinha: 46,
};

function createFishView(species, fishTextures) {
  const container = new Container();
  const tex = fishTextures[species] || fishTextures.xareu;
  const sprite = new Sprite(tex);
  sprite.anchor.set(0.5, 0.5);
  const targetLen = SPECIES_LEN[species] || 64;
  const baseScale = targetLen / sprite.width;
  sprite.scale.set(baseScale);
  container.addChild(sprite);
  return container;
}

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

  const sound = new SoundEngine();
  const unlockEvents = ['pointerup', 'touchend', 'click', 'keydown'];
  const unlock = async () => {
    if (await sound.unlock()) {
      unlockEvents.forEach((e) => window.removeEventListener(e, unlock));
    }
  };
  unlockEvents.forEach((e) => window.addEventListener(e, unlock));

  const [
    shoreTex, beachTex,
    jig1Tex, jig2Tex, jig3Tex, jig4Tex, jig5Tex,
    xareuTex, robaloTex, sororocaTex, olhoTex, sardinhaTex,
  ] = await Promise.all([
    Assets.load('./assets/cenarios/costao-rochoso.png'),
    Assets.load('./assets/cenarios/praia-arrebentacao.png'),
    Assets.load('./assets/jigs/jig-1.png'),
    Assets.load('./assets/jigs/jig-2.png'),
    Assets.load('./assets/jigs/jig-3.png'),
    Assets.load('./assets/jigs/jig-4.png'),
    Assets.load('./assets/jigs/jig-5.png'),
    Assets.load('./assets/peixes/xareu.png'),
    Assets.load('./assets/peixes/robalo_flecha.png'),
    Assets.load('./assets/peixes/sororoca.png'),
    Assets.load('./assets/peixes/olho_de_boi.png'),
    Assets.load('./assets/peixes/sardinha.png'),
  ]);
  const jigTextures = {
    'jig-1': jig1Tex,
    'jig-2': jig2Tex,
    'jig-3': jig3Tex,
    'jig-4': jig4Tex,
    'jig-5': jig5Tex,
  };
  const fishTextures = {
    xareu: xareuTex,
    robalo_flecha: robaloTex,
    sororoca: sororocaTex,
    olho_de_boi: olhoTex,
    sardinha: sardinhaTex,
  };

  const water = new WaterScene();
  const jig = new JigPhysics({
    onEvent: (name, { x }) => {
      if (name === 'splash') {
        water.splash(x);
        sound.playSplash(0.6);
      } else if (name === 'cast') {
        sound.playCast();
      } else if (name === 'jerk') {
        sound.playJerk();
      }
    },
  });

  const waterBounds = {
    left: 80,
    right: WORLD.width - 60,
    top: WORLD.waterY,
    bottom: WORLD.height - 30,
  };

  let bannerText = '';
  let bannerTimer = 0;
  const setBanner = (msg, sec = 2.2) => {
    bannerText = msg;
    bannerTimer = sec;
  };

  const fishManager = new FishManager({
    rodTip: ROD_TIP,
    onEvent: (e) => {
      if (e.type === 'splash') {
        water.splash(e.x);
        sound.playSplash(0.6);
      } else if (e.type === 'strike') {
        setBanner('FISGUE! Toque ou Espaço!', 0.9);
        sound.playStrike();
      } else if (e.type === 'hooked') {
        setBanner(`Fisgou ${SPECIES_LABEL[e.species]} (${e.weightKg} kg)! Segure para recolher`, 2.0);
      } else if (e.type === 'jump') {
        setBanner('Salto! Cuidado com a linha!', 1.2);
      } else if (e.type === 'caught') {
        setBanner(`Capturado: ${SPECIES_LABEL[e.species]} (${e.weightKg} kg)!`, 2.6);
        sound.playCaught();
        jig.state = JigState.IDLE;
        jig.x = ROD_TIP.x;
        jig.y = ROD_TIP.y;
        jig.vx = 0;
        jig.vy = 0;
      } else if (e.type === 'escaped') {
        const why = e.reason === 'line_break' ? 'linha estourou' : 'linha frouxa';
        setBanner(`Escapou (${why})!`, 2.2);
      }
    },
  });

  const scenarioBg = new Sprite(shoreTex);
  scenarioBg.width = 1920;
  scenarioBg.height = 460;
  scenarioBg.alpha = 0.9;

  const fadeCanvas = document.createElement('canvas');
  fadeCanvas.width = 1;
  fadeCanvas.height = 460;
  const fctx = fadeCanvas.getContext('2d');
  const grad = fctx.createLinearGradient(0, 0, 0, 460);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.74, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  fctx.fillStyle = grad;
  fctx.fillRect(0, 0, 1, 460);
  const scenarioMask = Sprite.from(fadeCanvas);
  scenarioMask.width = 1920;
  scenarioMask.height = 460;
  scenarioBg.mask = scenarioMask;

  // Permite alternar cenário via console (?debug) se necessário
  const scenarios = { costao: shoreTex, praia: beachTex };

  const world = new Container();
  const fishLayer = new Container();
  const fishViews = new Map();
  const line = new Graphics();
  const jigView = createJigView(jigTextures['jig-1']);
  world.addChild(water.back, scenarioBg, scenarioMask, fishLayer, line, jigView, water.front);

  const hud = new Text({
    text: '',
    style: {
      fontFamily: 'system-ui, sans-serif', fontSize: 16, fontWeight: '600',
      fill: 0xffffff, align: 'center', stroke: { color: 0x04202f, width: 4 },
    },
  });
  hud.anchor.set(0.5, 1);

  const fightBar = new Graphics();
  app.stage.addChild(world, fightBar, hud);

  createTopHud({
    onScenarioChange: (key) => { scenarioBg.texture = scenarios[key]; },
    onJigChange: (id) => {
      const tex = jigTextures[id];
      if (!tex) return;
      jigView.texture = tex;
      jigView.scale.set((NOSE * 2) / tex.width);
    },
    onMuteToggle: (muted) => { sound.setMuted(muted); },
  });

  const camera = new Camera25D();
  for (const { node, factor } of water.parallaxLayers) camera.addLayer(node, factor);
  camera.resize(app.screen.width, app.screen.height);
  camera.snap(jig);

  bindInput(app.canvas, jig, fishManager);

  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

    const fight = fishManager.getFightInfo();
    if (!fight) {
      jig.update(dt);
    } else {
      jig.x = fight.x;
      jig.y = fight.y;
      sound.updateDrag(fight.tension, fight.running);
    }

    fishManager.update(dt, jig, waterBounds);
    water.update(dt);

    syncFishViews(fishManager.getRenderables(), fishViews, fishLayer, fishTextures);

    jigView.position.set(jig.x, jig.y);
    jigView.rotation = jig.angle;
    drawLine(line, jig, Boolean(fight));

    const camTarget = fight ?? jig;
    camera.resize(app.screen.width, app.screen.height);
    camera.update(dt, camTarget);
    camera.apply(world);

    drawFightBar(fightBar, fight, app.screen.width, app.screen.height);

    const hint = bannerTimer > 0
      ? bannerText
      : (fight
        ? `${SPECIES_LABEL[fight.species]} (${fight.weightKg} kg) • Segure = recolher • Solte = ceder`
        : HINTS[jig.state]);
    if (hud.text !== hint) hud.text = hint;
    hud.position.set(app.screen.width / 2, app.screen.height - 16);
  });

  // útil para ajustar parâmetros no console: abra com ?debug
  if (new URLSearchParams(location.search).has('debug')) {
    globalThis.lsj = { app, camera, jig, water, fishManager, scenarios };
  }
}

function syncFishViews(renderables, fishViews, fishLayer, fishTextures) {
  const alive = new Set();
  for (const f of renderables) {
    if (f.state === FishState.CAUGHT) continue;
    alive.add(f.id);
    let view = fishViews.get(f.id);
    if (!view) {
      view = createFishView(f.species, fishTextures);
      fishViews.set(f.id, view);
      fishLayer.addChild(view);
    }
    view.position.set(f.x, f.y);
    // f.scale já inclui a escala da espécie; aqui fica só a variação individual
    const k = f.scale / SPECIES[f.species].scale;
    view.scale.set(f.flipX ? -k : k, k);
    view.rotation = f.angle;
  }
  for (const [id, view] of fishViews.entries()) {
    if (!alive.has(id)) {
      fishLayer.removeChild(view);
      view.destroy();
      fishViews.delete(id);
    }
  }
}

function drawFightBar(g, fight, w, h) {
  g.clear();
  if (!fight) return;
  const bw = Math.min(260, w - 40);
  const x = (w - bw) / 2;
  const y = h - 56;

  // Tensão da linha
  g.roundRect(x, y, bw, 10, 5).fill({ color: 0x04202f, alpha: 0.75 });
  const tColor = fight.tension > 0.85 ? 0xef4444 : (fight.tension < 0.2 ? 0xf59e0b : 0x22c55e);
  g.roundRect(x, y, bw * fight.tension, 10, 5).fill(tColor);

  // Energia do peixe
  g.roundRect(x, y + 14, bw, 6, 3).fill({ color: 0x04202f, alpha: 0.65 });
  g.roundRect(x, y + 14, bw * fight.stamina, 6, 3).fill(0x38bdf8);
}

function drawLine(line, jig, tautFight = false) {
  const noseX = jig.x - Math.cos(jig.angle) * NOSE;
  const noseY = jig.y - Math.sin(jig.angle) * NOSE;
  // barriga na queda, linha esticada no jerk, recolhimento e briga
  const taut = tautFight || jig.state === JigState.JERK || jig.state === JigState.RETRIEVE;
  const sag = jig.state === JigState.IDLE || taut ? 0 : 60;
  line.clear()
    .moveTo(ROD_TIP.x, ROD_TIP.y)
    .quadraticCurveTo((ROD_TIP.x + noseX) / 2, (ROD_TIP.y + noseY) / 2 + sag, noseX, noseY)
    .stroke({ width: 1.6, color: 0xffffff, alpha: 0.7 });
}

function bindInput(canvas, jig, fishManager) {
  let holdTimer = 0;
  let pressed = false;

  const press = () => {
    if (pressed) return;
    pressed = true;
    if (fishManager.getFightInfo()) {
      fishManager.setReeling(true);
      return;
    }
    if (fishManager.onHookAction()) {
      fishManager.setReeling(true);
      return;
    }
    jig.action(); // responde na hora; segurar depois vira recolhimento
    holdTimer = setTimeout(() => jig.startRetrieve(), HOLD_MS);
  };
  const release = () => {
    if (!pressed) return;
    pressed = false;
    clearTimeout(holdTimer);
    fishManager.setReeling(false);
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

function createTopHud({ onScenarioChange, onJigChange, onMuteToggle }) {
  const bar = document.createElement('div');
  bar.style.cssText = [
    'position:fixed', 'top:10px', 'left:50%', 'transform:translateX(-50%)',
    'display:flex', 'align-items:center', 'gap:8px', 'z-index:20',
    'padding:5px 10px', 'border-radius:999px',
    'background:rgba(2,12,28,0.58)', 'backdrop-filter:blur(6px)',
    'border:1px solid rgba(125,211,252,0.22)',
    'font:600 12px/1 system-ui,sans-serif', 'color:#e2e8f0',
    'user-select:none',
  ].join(';');

  const ctrlCss = [
    'background:rgba(15,23,42,0.75)', 'color:#e2e8f0',
    'border:1px solid rgba(148,163,184,0.28)', 'border-radius:999px',
    'padding:4px 8px', 'font:inherit', 'cursor:pointer', 'outline:none',
  ].join(';');

  const scenarioSel = document.createElement('select');
  scenarioSel.style.cssText = ctrlCss;
  scenarioSel.setAttribute('aria-label', 'Cenário');
  scenarioSel.innerHTML = '<option value="costao">Costão</option><option value="praia">Praia</option>';
  scenarioSel.addEventListener('change', () => onScenarioChange(scenarioSel.value));

  const jigSel = document.createElement('select');
  jigSel.style.cssText = ctrlCss;
  jigSel.setAttribute('aria-label', 'Jig');
  for (let i = 1; i <= 5; i++) {
    const opt = document.createElement('option');
    opt.value = `jig-${i}`;
    opt.textContent = `Jig ${i}`;
    jigSel.appendChild(opt);
  }
  jigSel.addEventListener('change', () => onJigChange(jigSel.value));

  let muted = false;
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.style.cssText = ctrlCss;
  muteBtn.textContent = '🔊';
  muteBtn.title = 'Mutar / desmutar áudio';
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
    onMuteToggle(muted);
  });

  bar.append(scenarioSel, jigSel, muteBtn);
  document.body.appendChild(bar);
}

start().catch((error) => {
  console.error(error);
  document.getElementById('game-container').textContent = 'Não foi possível iniciar o jogo (WebGL).';
});
