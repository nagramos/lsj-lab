// Inicialização: liga câmera, cenário e física, desenha os placeholders
// e trata toque / clique / teclado.

import { Camera25D, WORLD } from './camera.js';
import { WaterScene } from './scene-water.js';
import { fxTierFromQuery } from './water-fx.js';
import { JigPhysics, JigState, ROD_TIP } from './physics-lsj.js';
import { FishManager, FishState, SPECIES } from './fish-ai.js';
import { SoundEngine } from './audio.js';
import { createUI } from './ui.js';
import { Rhythm } from './rhythm.js';
import { LURES, LIGHTS, LIGHT_LOOK, DEFAULT_LIGHT, modelOf, rollLights, softTint, skyArtUrl, skyArtHorizon, glowColor, glowStrength } from './jigs.js';
import { pickContract, contractProgress, contractText, contractSeal, isContractTarget } from './contracts.js';
import { loadProgress, saveProgress, recordCatch, recordContract, nextExpedition, progressSummary } from './progress.js';
import { MessageQueue, TEXT, MSG_ART } from './messages.js';
import { SpaceKey } from './space-key.js';
import { Haptics } from './haptics.js';
import { Tutorial } from './tutorial.js';
import { rodBend, rodCurve, idleRodTip, ROD } from './rod.js';
import { PROP_NAMES } from './seabed.js';
import { CARD_POSE, FishAnim, SPECIES_WAVE, FISH_DEFORM, POSE_ART, catchImage, depthTint, fitPose, poseFor, turnTransform } from './fish-anim.js';
import { bakeDistantTexture } from './distant-life.js';

const { Application, Assets, Container, Graphics, Sprite, Texture } = globalThis.PIXI;

const HOLD_MS = 450; // Espaço: segurar por esse tempo = recolher
const JIG_LEN = 40;  // comprimento do jig em px
const NOSE = JIG_LEN / 2; // distância do centro do jig até a argola da linha

const HINTS = {
  [JigState.IDLE]: '',
  [JigState.CAST]: 'Arremesso…',
  [JigState.FALL]: 'Queda… quase todo ataque vem agora',
  [JigState.JERK]: 'Jerk!',
  [JigState.RETRIEVE]: 'Recolhendo…',
};

const DOCK_RESERVE = 0.27; // fração da altura da tela reservada à base (botões e barras)
const CHARGE_TIME = 1.3; // s para a barra de força ir de 0 a 100%
const castMeters = (p) => Math.round(40 + 40 * p);

const SPECIES_LABEL = {
  xareu: 'Xaréu',
  robalo_flecha: 'Robalo-flecha',
  sororoca: 'Sororoca',
  olho_de_boi: 'Olho-de-boi',
  sardinha: 'Sardinha',
};

const { MeshPlane } = globalThis.PIXI;
const MESH_COLS = 14; // divisões ao longo do corpo
const MESH_ROWS = 2;
// ?flat desliga a deformação e volta a usar só a imagem de nado.
// Pacote 3C: tamanho do respingo/salto pela espécie (olho-de-boi grande, sororoca menor)
const fxSize = (species) => Math.min(1.4, Math.max(0.8, SPECIES[species]?.scale ?? 1));
const DEFORM = FISH_DEFORM && !new URLSearchParams(location.search).has('flat');

/**
 * Peixe = imagem de nado (+ poses desenhadas, se existirem) num MeshPlane deformável.
 * Se o MeshPlane falhar por qualquer motivo, cai para Sprite (só imagem).
 */
function createFishView(species, fishTextures, poseTextures = {}) {
  const container = new Container();
  const tex = fishTextures[species] || fishTextures.xareu;
  const targetLen = SPECIES[species]?.len || 64; // comprimento em px (fish-ai.js)
  const baseScale = targetLen / tex.width;
  container.fishAnim = null;

  if (DEFORM && MeshPlane) {
    const cols = species === 'sardinha' ? 8 : MESH_COLS;
    try {
      const mesh = new MeshPlane({ texture: tex, verticesX: cols, verticesY: MESH_ROWS });
      mesh.pivot.set(tex.width / 2, tex.height / 2);
      mesh.scale.set(baseScale);
      container.addChild(mesh);
      container.fishAnim = {
        anim: new FishAnim(Math.random() * 6, SPECIES_WAVE[species] ?? 1),
        mesh, cols, swim: tex, poses: poseTextures[species] || {},
        buf: mesh.geometry.getBuffer('aPosition'), shown: null,
      };
      return container;
    } catch (err) {
      console.warn('MeshPlane indisponível; peixe usa só a imagem', err);
    }
  }
  const sprite = new Sprite(tex);
  sprite.anchor.set(0.5, 0.5);
  sprite.scale.set(baseScale);
  container.addChild(sprite);
  return container;
}

/** Aplica pose e deformação de um frame ao peixe. */
function animateFishView(view, f, dt) {
  const fa = view.fishAnim;
  if (!fa) return 'swim';
  const pose = poseFor(f, { poses: fa.poses });
  const art = fa.poses[pose];
  fa.anim.update(dt, pose, { hooked: f.hooked, speed: f.speed, hasArt: Boolean(art), state: f.state, raiding: f.raiding, vy: f.vy, running: f.running });
  const tex = art || fa.swim;
  const { w, h } = fitPose(tex.width, tex.height, fa.swim.width, fa.swim.height, pose);
  if (fa.shown !== tex) { fa.mesh.texture = tex; fa.mesh.pivot.set(w / 2, h / 2); fa.shown = tex; }
  const data = fa.buf.data;
  const cols = fa.cols || MESH_COLS;
  const { sx, sy } = fa.anim.stretch(); // A7: estiramento no bote (em volta do centro)
  let n = 0;
  for (let j = 0; j < MESH_ROWS; j++) {
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1) - 0.5;
      data[n++] = (u * sx + 0.5) * w;
      data[n++] = ((j / (MESH_ROWS - 1) - 0.5) * sy + 0.5) * h + fa.anim.offset(u) * w;
    }
  }
  fa.buf.update();
  return pose;
}

function createJigView(texture) {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5, 0.5);
  const scale = (NOSE * 2) / sprite.width;
  sprite.scale.set(scale);
  return sprite;
}

/** Halo das cores glow: um sprite com degradê radial, somado (blend add). Uma textura, nenhum filtro. */
function createGlowView() {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const sprite = new Sprite(Texture.from(cv));
  sprite.anchor.set(0.5);
  sprite.blendMode = 'add';
  sprite.visible = false;
  return sprite;
}
const GLOW_SIZE = 92; // px de diâmetro do halo (a isca tem 40)

function setSplashProgress(ratio) {
  const pct = Math.max(4, Math.min(100, Math.round(ratio * 100)));
  const fill = document.getElementById('load-fill');
  const line = document.getElementById('load-line');
  const fish = document.getElementById('load-fish');
  const text = document.getElementById('load-text');
  if (fill) fill.style.width = `${pct}%`;
  if (line) line.style.left = `${pct}%`;
  if (fish) fish.style.left = `calc(${pct}% + 28px)`;
  if (text) text.textContent = pct >= 100 ? 'Fisgado!' : `Carregando… ${pct}%`;
}

/** Tela de abertura: troca a barra do xaréu pelo botão Começar quando o jogo carregou; o toque também destrava o áudio. */
function showSplashReady() {
  setSplashProgress(1);
  const splash = document.getElementById('splash');
  const loader = document.getElementById('splash-loader');
  const btn = splash?.querySelector('button');
  if (!btn) return;
  setTimeout(() => {
    loader?.classList.add('hidden');
    btn.classList.remove('hidden');
    btn.disabled = false;
    btn.textContent = 'Começar ▸';
    btn.addEventListener('click', () => {
      splash.classList.add('out');
      setTimeout(() => splash.remove(), 400);
    }, { once: true });
  }, 220);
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

  let paused = true; // a Caixa abre antes do primeiro arremesso
  let ctl = null; // controles (ligados depois da cena); cancelInput() ao abrir qualquer tela
  const haptics = new Haptics();
  const ui = createUI({
    vibrate: haptics,
    onMuteToggle: (m) => { sound.setMuted(m); },
    onOpenBox: () => { paused = true; ctl?.cancelInput(); },
    onForceRetrieve: () => {
      jig.reset();
      rhythm.reset();
      messages.clear('action');
      ui.setBoxLocked(false);
    },
    onEndExpedition: () => endExpedition('Você encerrou a expedição.'),
    onStart: ({ scenario, jig: pick, leader }) => {
      fishManager.leader = Boolean(leader);
      spot = scenario;
      water.setScenario(scenario);
      jig.snagEnabled = scenario === 'costao'; // pedras prendem; areia não
      jig.light = lights[scenario] || DEFAULT_LIGHT; // luz do cenário: muda a atração da cor
      water.setLight(LIGHT_LOOK[jig.light]);
      showSkyArt(scenario, jig.light);
      lightLayers.forEach((n) => { n.tint = LIGHT_LOOK[jig.light].tint; });
      jigView.tint = softTint(LIGHT_LOOK[jig.light].tint);
      bladeView.tint = jigView.tint;
      applyJig(pick);
      paused = false;
      tip('idle');
    },
  });
  const applyJig = (pick) => {
    const tex = jigTextures[pick.id];
    jigView.texture = tex;
    jigView.scale.set((NOSE * 2) / tex.width);
    jig.setProfile(pick.id);
    rhythm.setProfile(pick.id);
  };
  const caughtSpecies = new Set();
  let catches = [];
  let spot = 'costao'; // ponto de pesca atual (o contrato pode pedir cenário/luz)
  // A12a: contrato sorteado por expedição, nunca igual ao anterior
  let contract = pickContract();
  // Pacote 8: luz de cada ponto sorteada por expedição; ?luz=noite força a luz (teste no celular)
  const forcedLight = LIGHTS.find((l) => l === new URLSearchParams(location.search).get('luz'));
  const rollExpeditionLights = () => (forcedLight ? { costao: forcedLight, praia: forcedLight } : rollLights(Math.random, contract.where));
  let lights = rollExpeditionLights();
  const contractView = () => ({ text: contractText(contract), ...contractProgress(contract, catches) });
  ui.setContract(contractView());
  ui.setLights(lights);
  // Pacote 9: progresso salvo no aparelho (localStorage); ?zerar apaga tudo (teste)
  if (new URLSearchParams(location.search).has('zerar')) saveProgress(loadProgress({ getItem: () => null }));
  let progress = loadProgress();
  const syncProgress = () => { saveProgress(progress); ui.setProgress(progressSummary(progress)); };
  ui.setProgress(progressSummary(progress));
  const newExpedition = () => {
    catches = [];
    caughtSpecies.clear();
    contract = pickContract(Math.random, contract.id);
    lights = rollExpeditionLights();
    progress = nextExpedition(progress);
    syncProgress();
    ui.setContract(contractView());
    ui.setLights(lights);
  };
  const rhythm = new Rhythm();
  const fx = { flash: 0 }; // brilho metálico do jerk certo

  let loadedAssets = 0;
  const totalAssets = 9 + LURES.length + 2 + PROP_NAMES.length + 6;
  const track = (p) => p.finally(() => setSplashProgress(++loadedAssets / totalAssets));

  const [
    skyTex, rocksTex, beachTex,
    xareuTex, robaloTex, sororocaTex, olhoTex, sardinhaTex,
  ] = await Promise.all([
    track(Assets.load('./assets/cenarios/costao-ceu.jpg')),
    track(Assets.load('./assets/cenarios/costao-pedras.png')),
    track(Assets.load('./assets/cenarios/praia-arrebentacao.png')),
    track(Assets.load('./assets/peixes/xareu.png')),
    track(Assets.load('./assets/peixes/robalo_flecha.png')),
    track(Assets.load('./assets/peixes/sororoca.png')),
    track(Assets.load('./assets/peixes/olho_de_boi.png')),
    track(Assets.load('./assets/peixes/sardinha.png')),
  ]);
  // todas as iscas (modelo × cor) de jigs.js; a textura segue a cor escolhida na Caixa
  const jigTextures = Object.fromEntries(await Promise.all(
    LURES.map(async (l) => [l.id, await track(Assets.load(`./assets/jigs/${l.id}.png`))]),
  ));
  const bladeSpinTex = await track(Assets.load('./assets/jigs/blade-spin.png'));
  const fishTextures = {
    xareu: xareuTex,
    robalo_flecha: robaloTex,
    sororoca: sororocaTex,
    olho_de_boi: olhoTex,
    sardinha: sardinhaTex,
  };

  // poses desenhadas (opcionais): assets/peixes/<especie>_<pose>.png, só as listadas em POSE_ART.
  // Carregam em paralelo e sem segurar o início: até chegar, a deformação procedural cobre.
  const poseTextures = {};
  for (const [sp, poses] of Object.entries(POSE_ART)) {
    poseTextures[sp] = {}; // o mesmo objeto fica preso a cada peixe e é preenchido quando a imagem chega
    for (const pose of poses.filter((q) => q !== CARD_POSE)) {
      Assets.load(`./assets/peixes/${sp}_${pose}.png`)
        .then((t) => { poseTextures[sp][pose] = t; })
        .catch(() => { /* sem a arte: usa a deformação */ });
    }
  }

  // cartela de captura: baixa as imagens antes (a primeira captura não abre com o espaço da foto vazio)
  for (const sp of Object.keys(SPECIES)) { const im = new Image(); im.src = catchImage(sp); }

  // fundo do mar: leito + props (se algum faltar, a cena segue sem ele)
  const opt = (url) => track(Assets.load(url).catch(() => null));
  const [bedRock, bedSand, ...propTex] = await Promise.all([
    opt('./assets/cenarios/leito-costao.png'),
    opt('./assets/cenarios/leito-praia.png'),
    ...PROP_NAMES.map((n) => opt(`./assets/cenarios/prop-${n}.png`)),
  ]);
  const props = Object.fromEntries(PROP_NAMES.map((n, i) => [n, propTex[i]]));
  // Pacote 9: céu/praia pintados por luz (SKY_ART em jigs.js). Baixa só quando o ponto abre; até chegar, vale o tint.
  const skyCache = {};
  const showSkyArt = (scenario, light) => {
    const url = skyArtUrl(scenario, light);
    if (!url) { water.setSkyArt(scenario, null); return; }
    skyCache[url] ??= opt(url);
    skyCache[url].then((t) => { if (spot === scenario && jig.light === light) water.setSkyArt(scenario, t, skyArtHorizon(scenario, light)); });
  };
  // vida marinha distante (opcional: manta, tartaruga, tubarão, golfinho, água-viva, cardume)
  const [mantaRaw, turtleRaw, sharkRaw, dolphinRaw, jellyfishRaw, schoolRaw] = await Promise.all([
    opt('./assets/vida-distante/manta.png'),
    opt('./assets/vida-distante/turtle.png'),
    opt('./assets/vida-distante/shark.png'),
    opt('./assets/vida-distante/dolphin.png'),
    opt('./assets/vida-distante/jellyfish.png'),
    opt('./assets/vida-distante/cardume.png'),
  ]);
  const bake = (t, o) => (t ? bakeDistantTexture(t, o) : null);
  const distant = {
    manta: bake(mantaRaw),
    turtle: bake(turtleRaw, { maxWidth: 160 }),
    shark: bake(sharkRaw, { maxWidth: 224 }),
    dolphin: bake(dolphinRaw, { maxWidth: 192 }),
    jellyfish: bake(jellyfishRaw, { maxWidth: 112 }),
    schoolFish: bake(schoolRaw, { maxWidth: 64, blurPx: 1.5 }),
  };
  const water = new WaterScene(
    { sky: skyTex, rocks: rocksTex, beach: beachTex, seabed: { costao: bedRock, praia: bedSand }, props, distant },
    { fxTier: fxTierFromQuery(location.search) }, // ?fx=baixo|medio força qualidade menor
  );
  // Pacote 3C: shader que não compila neste aparelho vira fallback (superfície estática / sem cáusticas)
  const shaderStatus = water.verifyShaders(app.renderer);
  if (!shaderStatus.surface || !shaderStatus.caustics) console.warn('[water] fallback de shader', shaderStatus);
  const jig = new JigPhysics({
    onEvent: (name, { x }) => {
      if (name === 'splash') {
        rhythm.restartClock();
        tip('fall');
        water.splash(x);
        sound.playSplash(0.6);
      } else if (name === 'cast') {
        tip('cast');
        sound.playCast();
      } else if (name === 'jerk') {
        sound.playJerk();
      } else if (name === 'snag') {
        loseLure(TEXT.snagLost(), MSG_ART.snagLost);
      }
    },
  });

  const waterBounds = {
    left: 80,
    right: WORLD.width - 60,
    top: WORLD.waterY,
    bottom: WORLD.height - 30,
  };

  let glowT = 0;
  let hookEase = 0; // s restantes do deslize do jig até o ponto de fisgada
  const messages = new MessageQueue(); // uma mensagem por vez, com prioridade (ver src/messages.js)
  const say = (type, text, opts) => messages.push(type, text, opts);
  // A11: micro-tutorial nos 2 primeiros arremessos (dispensável)
  const tutorial = new Tutorial();
  const tip = (event) => {
    const text = tutorial.on(event);
    if (text) say('tip', text);
    ui.setTipsSkippable(tutorial.active, () => { tutorial.finish(); messages.clear('tip'); });
  };

  // Perda real de isca: sai da bandeja; sem iscas a expedição encerra com os troféus.
  function loseLure(why, art = {}) {
    const left = ui.loseCurrent();
    jig.reset();
    rhythm.reset();
    messages.clear('action');
    if (left > 0) {
      applyJig(ui.currentJig());
      say('loss', why, art);
      say('loss', TEXT.lureCount(left), { sec: 1.8, ...MSG_ART.lureCount });
      return;
    }
    endExpedition(`${why} Sem iscas na caixa.`);
  }
  // Fim da expedição: troféus + contrato; "Nova expedição" sorteia outro contrato e reabre a Caixa.
  function endExpedition(reason) {
    paused = true;
    ctl.cancelInput();
    jig.reset();
    rhythm.reset();
    ui.showExpeditionEnd({ catches, contract: contractView(), reason }, () => {
      newExpedition();
      messages.reset();
      fishManager.reset();
      applyJig(ui.currentJig());
      ui.openBox();
    });
  }
  let catchTimer = 0;
  let catchSkip = null;
  function clearPendingCatch() {
    if (catchTimer) { clearTimeout(catchTimer); catchTimer = 0; }
    if (catchSkip) { window.removeEventListener('pointerdown', catchSkip, true); catchSkip = null; }
  }
  function showCatchCard(e, extra = {}) {
    clearPendingCatch();
    const { text: seal, done } = contractSeal(contract, catches);
    paused = true;
    ctl.cancelInput();
    ui.showCatch({
      species: e.species, image: catchImage(e.species), label: SPECIES_LABEL[e.species],
      weightKg: e.weightKg, seal, sealDone: done, ...extra,
    }, {
      onBox: () => ui.openBox(),
      onAgain: () => { paused = false; },
    });
  }

  const fishManager = new FishManager({
    rodTip: ROD_TIP,
    onEvent: (e) => {
      if (e.type === 'splash') {
        water.fishSplash(e.x, fxSize(e.species)); // reentrada do salto
        sound.playSplash(0.6);
      } else if (e.type === 'strike') {
        water.strikeFx(e.x, e.y);
        say('action', TEXT.strike(), { sec: e.window || 0.9, key: 'strike', ...MSG_ART.strike });
        sound.playStrike();
        haptics.play('strike');
      } else if (e.type === 'hooked') {
        water.hookFx(jig.x, jig.y); // destaque da fisgada no ponto do anzol
        hookEase = 0.25;
        haptics.play('hooked');
        tip('hooked');
        messages.clear('action'); // a janela do FISGUE! acabou
        say('action', TEXT.hooked(SPECIES_LABEL[e.species], e.weightKg, e.hookType), { sec: 2.0, ...MSG_ART.hooked });
        ui.setMode('fight');
        if (ui.showFightGuide(() => { paused = false; })) {
          paused = true;
          ctl?.cancelInput();
        }
      } else if (e.type === 'jump') {
        water.fishJump(e.x, fxSize(e.species));
        say('action', TEXT.jump(), { sec: 1.2, key: 'jump', ...MSG_ART.jump });
        haptics.play('jump');
        tip('jump');
      } else if (e.type === 'caught') {
        sound.playCaught();
        jig.reset(); // estado limpo: o próximo arremesso afunda normalmente
        rhythm.reset();
        const isNew = !caughtSpecies.has(e.species);
        caughtSpecies.add(e.species);
        messages.clear('action');
        say('catch', TEXT.caught(SPECIES_LABEL[e.species], e.weightKg), MSG_ART.caught);
        if (isNew) say('catch', TEXT.newSpecies(SPECIES_LABEL[e.species]), { sec: 1.6, ...MSG_ART.newSpecies });
        const caught = {
          species: e.species, label: SPECIES_LABEL[e.species], weightKg: e.weightKg,
          lure: jig.lureId, model: modelOf(jig.lureId).id, light: jig.light, scenario: spot,
        };
        const wasContractDone = contractProgress(contract, catches).done;
        catches.push(caught);
        const rec = recordCatch(progress, caught);
        progress = rec.progress;
        if (rec.newRecord) say('catch', TEXT.newRecord(SPECIES_LABEL[e.species], e.weightKg), { sec: 1.8, ...MSG_ART.newRecord });
        const view = contractView();
        if (view.done) progress = recordContract(progress, contract.id);
        if (!wasContractDone && view.done) {
          const restored = ui.restoreOneLure();
          say('catch', `🎯 Objetivo cumprido! +100 pts${restored ? ` · +1 ${restored.name}` : ''}`, { sec: 2.6, word: 'otimo', icon: 'trophy' });
        }
        syncProgress();
        ui.setContract(view);
        // Respiro visual para o jogador ver a palavra de pincel ("NA CAIXA!" / "ESPÉCIE NOVA!") antes do card
        const delayMs = isNew || rec.newRecord ? 3000 : 2500;
        const extra = { isNew, isRecord: rec.newRecord };
        const openNow = () => showCatchCard(e, extra);
        const armedAt = performance.now() + 450;
        catchSkip = () => { if (performance.now() >= armedAt) openNow(); };
        window.addEventListener('pointerdown', catchSkip, true);
        catchTimer = setTimeout(openNow, delayMs);
      } else if (e.type === 'escaped') {
        if (e.reason === 'bite_off') {
          loseLure(TEXT.biteOff(SPECIES_LABEL[e.species]), MSG_ART.biteOff);
        } else {
          messages.clear('action');
          say('loss', TEXT.escaped(e.reason), MSG_ART.escaped);
          jig.onBottom = false; // o jig segue de onde o peixe estava e volta a cair
        }
      }
    },
  });

  const world = new Container();
  const fishLayer = new Container();
  const targetLayer = new Container();
  const fishViews = new Map();
  const targetArrows = new Map();
  let targetT = 0;
  const line = new Graphics();
  const rod = new Graphics(); // A13b: caniço vergando (só visual)
  let bendNow = rodBend();
  const rodTipNow = { ...idleRodTip(0) };
  const jigView = createJigView(jigTextures[LURES[0].id]);
  const bladeView = new Sprite(bladeSpinTex);
  bladeView.anchor.set(0.06, 0.48); // girador esquerdo do blade-spin.png (220×105)
  const bladeScale = (NOSE * 0.85) / bladeSpinTex.width;
  bladeView.scale.set(bladeScale);
  bladeView.visible = false;
  let bladeSpin = 0;
  const bladeFlash = createGlowView();
  bladeFlash.visible = false;
  const glow = new Graphics();
  glow.blendMode = 'add';
  const lureGlow = createGlowView(); // Pacote 8: halo das cores glow (atrás da isca)
  world.addChild(water.back, fishLayer, targetLayer, rod, line, glow, lureGlow, bladeView, jigView, bladeFlash, water.front);
  const lightLayers = [fishLayer, rod, line]; // recebem o tint da luz; a isca recebe meio tint e o brilho nenhum

  app.stage.addChild(world);

  const camera = new Camera25D();
  for (const { node, factor } of water.parallaxLayers) camera.addLayer(node, factor);
  camera.resize(app.screen.width, app.screen.height);
  camera.snap(jig);

  ctl = bindControls({ ui, jig, fishManager, rhythm, fx });

  ui.openBox();
  showSplashReady();

  app.ticker.add((ticker) => {
    const dt = paused ? 0 : Math.min(ticker.deltaMS / 1000, 0.05);

    const fight = fishManager.getFightInfo();
    if (!fight) {
      jig.update(dt);
      if (jig.state === JigState.IDLE) { // caniço na vertical parado; ao carregar, inclina para trás e alonga a linha
        const idleTip = idleRodTip(ctl.power);
        jig.x = idleTip.x + 8 - 32 * ctl.power;
        jig.y = idleTip.y + 44 + 86 * ctl.power;
      }
    } else {
      // o jig segue a boca (ou o ponto de fisgada) do peixe; ao fisgar, desliza até lá
      const k = hookEase > 0 ? Math.min(1, dt * 25) : 1;
      jig.x += (fight.hookX - jig.x) * k;
      jig.y += (fight.hookY - jig.y) * k;
      hookEase = Math.max(0, hookEase - dt);
      sound.updateDrag(fight.tension, fight.running);
    }

    fishManager.update(dt, jig, waterBounds);
    water.update(dt);

    // A14: peixe fora da câmera (com folga de um corpo) não anima nem desenha
    targetT += dt;
    const contractDone = contractProgress(contract, catches).done;
    syncFishViews(fishManager.getRenderables(), fishViews, fishLayer, fishTextures, poseTextures, dt, camera.viewRect(160), {
      targetLayer, targetArrows, targetT,
      isTarget: contractDone ? null : (f) => f.state !== FishState.HOOKED && isContractTarget(contract, f, caughtSpecies),
    });

    jigView.position.set(jig.x, jig.y);
    jigView.rotation = jig.angle;
    // Pacote 9: a folha gira de lado na queda e no recolhimento (Slow Jig bem mais que o Short)
    const rolling = !fight && (jig.state === JigState.FALL || jig.state === JigState.RETRIEVE) && !jig.onBottom;
    jigView.scale.y = jigView.scale.x * (rolling ? Math.max(0.25, jig.roll ?? 1) : 1);
    // Blade Jig (Makippa): corpo estável; a lâmina na argola traseira gira com a velocidade e pisca
    const inWater = jig.y > WORLD.waterY + 4 && jig.state !== JigState.IDLE;
    const showBlade = jig.profileId === 'blade' && !fight && jig.state !== JigState.IDLE;
    bladeView.visible = showBlade;
    bladeFlash.visible = false;
    if (showBlade) {
      const cos = Math.cos(jig.angle);
      const sin = Math.sin(jig.angle);
      // argola em (447, 110.6) do blade-1.png (450×292) = local (+0.96, −0.15)·NOSE, seguindo o roll da isca
      const ly = -NOSE * 0.15 * (jigView.scale.y / jigView.scale.x);
      const tailX = jig.x + cos * NOSE * 0.96 - sin * ly;
      const tailY = jig.y + sin * NOSE * 0.96 + cos * ly;
      bladeView.position.set(tailX, tailY);
      const spinning = !jig.onBottom && (jig.state === JigState.FALL || jig.state === JigState.JERK || jig.state === JigState.RETRIEVE);
      if (spinning) {
        // giro ∝ velocidade: vivo no recolhimento, calmo na queda
        const k = jig.state === JigState.RETRIEVE ? 0.17 : 0.1;
        bladeSpin += dt * Math.min(36, 4 + jig.speed * k);
        const flip = Math.cos(bladeSpin);
        bladeView.rotation = jig.angle + 0.09 * Math.sin(bladeSpin * 0.5);
        bladeView.scale.set(bladeScale, bladeScale * Math.max(0.18, Math.abs(flip)) * (flip < 0 ? -1 : 1));
        // flash nítido só quando a lâmina fica de frente (|flip| > 0,8), proporcional à luz do cenário
        const glint = inWater ? Math.pow(Math.max(0, Math.abs(flip) - 0.8) / 0.2, 3) : 0;
        const lightK = 0.35 + 0.65 * Math.min(1.2, LIGHT_LOOK[jig.light]?.rays ?? 1);
        const flashAlpha = 0.85 * glint * lightK * Math.min(1, 0.4 + jig.speed / 220);
        if (flashAlpha > 0.02) {
          const half = NOSE * 0.42; // meio da lâmina
          bladeFlash.visible = true;
          bladeFlash.tint = jig.lureId === 'blade-4' ? 0xffe8a3 : 0xf5fbff; // Akakin dourado reflete quente
          bladeFlash.position.set(tailX + Math.cos(bladeView.rotation) * half, tailY + Math.sin(bladeView.rotation) * half);
          bladeFlash.scale.set((34 * (0.7 + 0.5 * glint)) / 128);
          bladeFlash.alpha = flashAlpha;
        }
      } else {
        bladeView.rotation = jig.angle;
        bladeView.scale.set(bladeScale);
      }
    }
    // Pacote 8: glow das cores glow, só dentro d'água; mais forte à noite e no fundo, pulsando devagar
    const gs = inWater ? glowStrength(jig.lureId, jig.light, (jig.y - waterBounds.top) / (waterBounds.bottom - waterBounds.top)) : 0;
    lureGlow.visible = gs > 0.01;
    if (lureGlow.visible) {
      glowT += dt;
      const pulse = 1 + 0.08 * Math.sin(glowT * 2.4);
      lureGlow.tint = glowColor(jig.lureId);
      lureGlow.position.set(jig.x, jig.y);
      lureGlow.scale.set((GLOW_SIZE * pulse) / 128);
      lureGlow.alpha = 0.85 * gs;
    }
    fx.flash = Math.max(0, fx.flash - dt * 3);
    // A14: o brilho só é redesenhado enquanto pisca
    if (fx.flash > 0) {
      glow.clear().circle(jig.x, jig.y, 18 + 40 * (1 - fx.flash)).fill({ color: 0xffffff, alpha: 0.7 * fx.flash });
      glow.visible = true;
    } else if (glow.visible) {
      glow.clear();
      glow.visible = false;
    }
    const tipGoal = !fight && jig.state === JigState.IDLE ? idleRodTip(ctl.power) : ROD_TIP;
    const tipK = Math.min(1, dt * 14 || 1);
    rodTipNow.x += (tipGoal.x - rodTipNow.x) * tipK;
    rodTipNow.y += (tipGoal.y - rodTipNow.y) * tipK;
    drawLine(line, jig, Boolean(fight), rodTipNow);
    const jerkLoad = jig.state === JigState.JERK ? Math.max(0, 1 - jig.stateTime / 0.4) : 0;
    const bendWant = rodBend({ power: ctl.power, tension: fight ? fight.tension : 0, jerk: jerkLoad });
    bendNow += (bendWant - bendNow) * Math.min(1, dt * 12 || 1); // mola curta: o blank não teleporta
    const rodToward = fight
      ? { x: fight.hookX, y: fight.hookY }
      : jig.state === JigState.IDLE ? { x: rodTipNow.x + 120, y: rodTipNow.y + 40 } : jig;
    drawRod(rod, rodCurve(bendNow, rodToward, ROD.base, rodTipNow));

    const camTarget = fight ?? jig;
    camera.resize(app.screen.width, app.screen.height);
    // base real do HUD (muda com o modo: força, ritmo, tensão); DOCK_RESERVE só como reserva se não der para medir
    const dockTop = ui.dockTop();
    const cut = dockTop > 40 ? dockTop - 4 : app.screen.height * (1 - DOCK_RESERVE);
    const inset = app.screen.height - cut;
    // suaviza a troca de modo (a base do HUD muda de altura) para a câmera não dar tranco
    // (exponencial de ~0,4 s, no ritmo do zoom; com dt*10 a base pulava em 0,1 s na entrada na água)
    camera.insetBottom = camera.insetBottom > 0 ? camera.insetBottom + (inset - camera.insetBottom) * (1 - Math.exp(-dt / 0.4)) : inset;
    camera.power = ctl.power;
    camera.update(dt, camTarget);
    camera.apply(world);

    if (fight) ui.setTension(fight);

    ctl.update(dt, fight);
    // dica da fase (fallback) e aviso de enrosco: entram na fila como mensagens de baixa prioridade
    const snagging = !fight && jig.snagEnabled && jig.snagMeter > 0.35;
    if (snagging) say('action', TEXT.snagWarn(), { sec: 0.6, key: 'snag', ...MSG_ART.snagWarn });
    const msg = messages.update(dt);
    if (msg) ui.setMessage(msg.text, msg.type, msg);
    else if (fight) ui.setMessage(`${SPECIES_LABEL[fight.species]} (${fight.weightKg} kg)`, 'hint');
    else ui.setMessage(HINTS[jig.state], 'hint');
  });

  // útil para ajustar parâmetros no console: abra com ?debug
  if (new URLSearchParams(location.search).has('debug')) {
    globalThis.lsj = { app, camera, jig, water, fishManager };
  }
}

function createTargetArrow() {
  const g = new Graphics();
  g.moveTo(0, 7).lineTo(-7, -3).lineTo(-2.5, -3).lineTo(-2.5, -10).lineTo(2.5, -10).lineTo(2.5, -3).lineTo(7, -3).closePath();
  g.fill({ color: 0xffd75e });
  g.stroke({ width: 1.8, color: 0x3b2200 });
  return g;
}

function syncFishViews(renderables, fishViews, fishLayer, fishTextures, poseTextures, dt, rect, targetCtx = null) {
  const alive = new Set();
  for (const f of renderables) {
    if (f.state === FishState.CAUGHT) continue;
    alive.add(f.id);
    let view = fishViews.get(f.id);
    if (!view) {
      view = createFishView(f.species, fishTextures, poseTextures);
      fishViews.set(f.id, view);
      fishLayer.addChild(view);
    }
    const onScreen = !rect || (f.x > rect.left && f.x < rect.right && f.y > rect.top && f.y < rect.bottom);
    view.visible = onScreen;
    if (targetCtx) {
      const showArrow = onScreen && Boolean(targetCtx.isTarget?.(f));
      let arrow = targetCtx.targetArrows.get(f.id);
      if (showArrow) {
        if (!arrow) {
          arrow = createTargetArrow();
          targetCtx.targetArrows.set(f.id, arrow);
          targetCtx.targetLayer.addChild(arrow);
        }
        const halfH = ((SPECIES[f.species]?.len || 64) * 0.25) * (f.scale / (SPECIES[f.species]?.scale || 1));
        arrow.visible = true;
        arrow.position.set(f.x, f.y - halfH - 18 + Math.sin(targetCtx.targetT * 5 + f.id) * 4);
      } else if (arrow) {
        arrow.visible = false;
      }
    }
    if (!onScreen) continue;
    view.position.set(f.x, f.y);
    // f.scale já inclui a escala da espécie; aqui fica só a variação individual
    const k = f.scale / SPECIES[f.species].scale;
    const face = f.face ?? (f.flipX ? -1 : 1);
    const pose = animateFishView(view, f, dt);
    const t = turnTransform(face, pose, k);
    view.scale.set(t.sx, t.sy);
    view.rotation = f.angle + t.rotOffset;
    const tint = depthTint(f.y); // A8: mais escuro e azulado no fundo
    if (view.lastTint !== tint) { view.children[0].tint = tint; view.lastTint = tint; }
  }
  for (const [id, view] of fishViews.entries()) {
    if (!alive.has(id)) {
      fishLayer.removeChild(view);
      view.destroy();
      fishViews.delete(id);
      const arrow = targetCtx?.targetArrows.get(id);
      if (arrow) {
        targetCtx.targetLayer.removeChild(arrow);
        arrow.destroy();
        targetCtx.targetArrows.delete(id);
      }
    }
  }
}

function quadPoint(base, ctrl, tip, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * base.x + 2 * mt * t * ctrl.x + t * t * tip.x,
    y: mt * mt * base.y + 2 * mt * t * ctrl.y + t * t * tip.y,
  };
}

function drawRod(g, { base, ctrl, tip }) {
  const gripEnd = quadPoint(base, ctrl, tip, 0.18);
  const seat = quadPoint(base, ctrl, tip, 0.14);
  const dx = ctrl.x - base.x;
  const dy = ctrl.y - base.y;
  const len = Math.hypot(dx, dy) || 1;
  // normal apontando para baixo do cabo (onde fica o molinete)
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0) { nx = -nx; ny = -ny; }

  g.clear()
    // blank principal + brilho metálico
    .moveTo(base.x, base.y).quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y)
    .stroke({ width: 3.4, color: 0x161d24, cap: 'round' })
    .moveTo(base.x, base.y).quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y)
    .stroke({ width: 1.1, color: 0x9fb8c9, alpha: 0.72, cap: 'round' })
    // cabo em EVA seguindo a curva inicial
    .moveTo(base.x, base.y).lineTo(gripEnd.x, gripEnd.y)
    .stroke({ width: 6.8, color: 0x1e252c, cap: 'round' })
    .moveTo(base.x, base.y).lineTo(gripEnd.x, gripEnd.y)
    .stroke({ width: 2.0, color: 0x3f4c59, cap: 'round' })
    // pé e carretel do molinete
    .moveTo(seat.x, seat.y).lineTo(seat.x + nx * 6.5, seat.y + ny * 6.5)
    .stroke({ width: 2.2, color: 0x8ea0ad, cap: 'round' })
    .circle(seat.x + nx * 8.5, seat.y + ny * 8.5, 4.4).fill({ color: 0x26313b })
    .circle(seat.x + nx * 8.5, seat.y + ny * 8.5, 2.5).stroke({ width: 1.2, color: 0xd0e2ed, alpha: 0.85 });

  // passadores ao longo da curva
  for (const t of [0.34, 0.54, 0.74, 0.90]) {
    const p = quadPoint(base, ctrl, tip, t);
    g.circle(p.x + nx * 2.2, p.y + ny * 2.2, 1.5).stroke({ width: 1.1, color: 0xb8cdd9, alpha: 0.85 });
  }
  // ponteira de alta visibilidade
  g.circle(tip.x, tip.y, 2.2).fill({ color: 0xff8a65, alpha: 0.95 })
    .circle(tip.x, tip.y, 1.1).fill({ color: 0xffffff, alpha: 0.95 });
}

function drawLine(line, jig, tautFight = false, tip = ROD_TIP) {
  const noseX = jig.x - Math.cos(jig.angle) * NOSE;
  const noseY = jig.y - Math.sin(jig.angle) * NOSE;
  // barriga na queda, linha esticada no jerk, recolhimento e briga
  const taut = tautFight || jig.state === JigState.JERK || jig.state === JigState.RETRIEVE;
  const sag = jig.state === JigState.IDLE || taut ? 0 : 60;
  line.clear()
    .moveTo(tip.x, tip.y)
    .quadraticCurveTo((tip.x + noseX) / 2, (tip.y + noseY) / 2 + sag, noseX, noseY)
    .stroke({ width: 1.6, color: 0xffffff, alpha: 0.7 });
}

const rhythmView = (r) => ({
  phase: r.phase, combo: r.combo, history: r.history, sweet: r.sweet, next: r.nextSweet, flash: false, pattern: r.patternInfo,
  inSweet: r.isInSweet(),
});

/**
 * Liga os botões do dock (e o Espaço no desktop) à física e aos peixes.
 * O toque na tela não é mais botão. Retorna update(dt, fight) para o ticker.
 */
function bindControls({ ui, jig, fishManager, rhythm, fx }) {
  let charging = false;
  let power = 0;

  const startCharge = () => {
    if (jig.state !== JigState.IDLE || fishManager.getFightInfo()) return;
    charging = true;
    power = 0;
  };
  const releaseCast = () => {
    if (!charging) return;
    charging = false;
    if (jig.state === JigState.IDLE) jig.cast(power);
    power = 0;
    ui.setPower(0, castMeters(0));
  };
  const reel = (held) => {
    if (fishManager.getFightInfo()) {
      fishManager.setReeling(held);
      return;
    }
    const before = jig.state;
    if (held) jig.startRetrieve();
    else jig.stopRetrieve();
    // stop-and-go (Blade Jig): só conta quando o recolhimento começou/parou de verdade
    if (!rhythm.stopGo || jig.state === before) return;
    if (!held) { rhythm.onRetrieveStop(); return; }
    const res = rhythm.onRetrieveStart();
    if (!res) return;
    ui.rhythmFeedback(res.hit ? 'ÓTIMO!' : (res.timing === 'cedo' ? 'CEDO' : 'TARDE'), res.hit);
    jig.appeal = rhythm.appeal;
    if (res.hit) fx.flash = 1;
    ui.setRhythm({ ...rhythmView(rhythm), flash: res.hit });
  };
  const jerk = () => {
    if (fishManager.getFightInfo()) return;
    if (fishManager.onHookAction()) return;
    if (jig.state !== JigState.FALL && jig.state !== JigState.JERK) return;
    const { hit, timing } = rhythm.press();
    ui.rhythmFeedback(hit ? 'ÓTIMO!' : (timing === 'cedo' ? 'CEDO' : 'TARDE'), hit);
    jig.jerk(hit);
    jig.appeal = rhythm.appeal;
    if (hit) fx.flash = 1;
    ui.setRhythm({ ...rhythmView(rhythm), flash: hit });
  };
  const give = (held) => {
    fishManager.setGiving(held);
    if (held) fishManager.setReeling(false);
  };
  const pump = () => {
    if (!fishManager.getFightInfo()) return;
    fishManager.setGiving(false);
    fishManager.pump();
  };

  Object.assign(ui.handlers, {
    onCastDown: startCharge, onCastUp: releaseCast,
    onReel: reel, onJerk: jerk, onGive: give, onPump: pump,
  });

  // ----- desktop: Espaço = arremessar / jerk (toque curto) / recolher (segurar) -----
  const space = new SpaceKey({
    isOpen: () => ui.isOpen,
    down: () => {
      if (fishManager.getFightInfo()) { reel(true); return false; }
      if (jig.state === JigState.IDLE) { startCharge(); return false; }
      jerk();
      return true; // segurar = recolher
    },
    hold: () => reel(true),
    up: () => {
      if (jig.state === JigState.IDLE || charging) releaseCast();
      else reel(false);
    },
  }, { holdMs: HOLD_MS });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    space.press({ repeat: e.repeat });
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') space.release();
  });
  // solta tudo o que estava preso (tecla, força, ceder, recolher)
  const cancelInput = () => {
    space.cancel();
    releaseCast();
    give(false);
    reel(false);
  };
  window.addEventListener('blur', () => { space.release(); cancelInput(); });

  return {
    cancelInput,
    get power() { return charging ? power : 0; },
    update(dt, fight) {
      if (charging) {
        power = Math.min(1, power + dt / CHARGE_TIME);
        ui.setPower(power, castMeters(power));
      }
      let mode;
      if (fight) mode = 'fight';
      else if (jig.state === JigState.IDLE) mode = 'idle';
      else if (jig.state === JigState.CAST) mode = 'cast';
      else mode = fishManager.strikeActive ? 'strike' : 'water';
      ui.setMode(mode);
      if (mode === 'idle' || mode === 'cast') {
        rhythm.reset();
        jig.appeal = 1;
      } else if (mode === 'water' || mode === 'strike') {
        rhythm.update(dt);
        ui.setRhythm(rhythmView(rhythm));
        ui.setDepth(jig.depth, jig.onBottom);
      }
      ui.setStrikeLabel(mode === 'strike');
      ui.setBoxLocked(mode !== 'idle');
    },
  };
}

start().catch((error) => {
  console.error(error);
  document.getElementById('game-container').textContent = 'Não foi possível iniciar o jogo (WebGL).';
  document.getElementById('splash')?.remove();
});
