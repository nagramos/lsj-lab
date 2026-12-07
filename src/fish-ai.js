/**
 * fish-ai.js — IA de peixes e cardumes (LSJ Lab)
 * ES Module puro, sem dependências. Mundo 2.5D: x para a direita, y para BAIXO.
 *
 * Unidades: posição em px de mundo, velocidade em px/s, dt em SEGUNDOS.
 * No PixiJS v8:  app.ticker.add((t) => fish.update(t.deltaMS / 1000, jigState));
 *
 * Memória: todos os agentes, eventos e o objeto de retorno são pré-alocados.
 * O motor não cria objetos, arrays nem closures dentro do update().
 * Os payloads de evento são REUTILIZADOS: copie os campos se precisar guardá-los.
 */

export const FISH_STATE = Object.freeze({
  PATROL: 'PATROL',
  INVESTIGATE: 'INVESTIGATE',
  CHASE: 'CHASE',
  STRIKE: 'STRIKE',
  FLEE: 'FLEE',
});

/* Nomes aceitos em jigState.state. Ajuste aqui se physics-lsj.js usar outros. */
export const JIG_STATE = Object.freeze({
  IDLE: 'idle',         // fora d'água / na mão
  CAST: 'cast',         // no ar
  FALL: 'fall',         // afundando
  JERK: 'jerk',         // puxada
  RETRIEVE: 'retrieve', // recolhimento
  BOTTOM: 'bottom',     // parado no fundo
});

/* Referência das zonas: se o sistema usar outra linha d'água/fundo, são remapeadas. */
const REF_WATER = 360;
const REF_BOTTOM = 1080;

/* ------------------------------------------------------------------ espécies */

const SPECIES_DEFAULTS = {
  role: 'target',            // 'target' | 'accessory' | 'school'
  zone: [420, 900],          // [minY, maxY]
  attackType: 'chase',       // 'chase' | 'ambush' | 'fall'
  secondaryAttack: null,     // 'fall' => também intercepta na queda
  preferredCadence: 'medium',// 'fast' | 'medium' | 'slow' | 'topwater'
  flashSensitivity: 0.5,     // 0..1
  speed: 300,                // velocidade de arrancada
  weightKgRange: [0.5, 2],
  specialBehavior: 'curious_follow',
  groupSize: 1,              // >1 nada em grupo
  senseRadius: 340,          // alcance de percepção do jig
  mouthRadius: 26,           // distância do bote
  biteChance: 0.7,           // chance base de acertar o bote
  maxJigGrams: 60,           // acima disso o interesse cai
  lengthPx: 90,              // comprimento do sprite em scale = 1
  turnRate: 4,               // agilidade (1/s)
};

export const SPECIES_CONFIG = {};

/** Registra ou sobrescreve uma espécie. É o único passo para adicionar peixes. */
export function defineSpecies(id, config) {
  const merged = Object.assign({ id }, SPECIES_DEFAULTS, config);
  SPECIES_CONFIG[id] = merged;
  return merged;
}

/* Valores de jogo (não são medidas científicas): calibre à vontade. */

// Alvos — Fase 1
defineSpecies('xareu', {
  role: 'target', zone: [420, 820], attackType: 'chase', preferredCadence: 'fast',
  flashSensitivity: 0.7, speed: 440, weightKgRange: [0.8, 8],
  specialBehavior: 'jump_headshake', lengthPx: 120, biteChance: 0.75,
});
defineSpecies('robalo_flecha', {
  role: 'target', zone: [560, 980], attackType: 'ambush', preferredCadence: 'slow',
  flashSensitivity: 0.45, speed: 520, weightKgRange: [1, 12],
  specialBehavior: 'jump_headshake', lengthPx: 140, senseRadius: 300, biteChance: 0.65,
});
defineSpecies('sororoca', {
  role: 'target', zone: [380, 720], attackType: 'chase', secondaryAttack: 'fall',
  preferredCadence: 'fast', flashSensitivity: 0.9, speed: 560, weightKgRange: [0.5, 4],
  specialBehavior: 'line_cut', lengthPx: 115, turnRate: 6,
});
defineSpecies('olho_de_boi', {
  role: 'target', zone: [620, 1050], attackType: 'chase', secondaryAttack: 'fall',
  preferredCadence: 'medium', flashSensitivity: 0.6, speed: 460, weightKgRange: [2, 15],
  specialBehavior: 'bottom_run', groupSize: 3, lengthPx: 140, maxJigGrams: 80,
});

// Cardumes ambiente
defineSpecies('sardinha', {
  role: 'school', zone: [390, 640], preferredCadence: 'medium', flashSensitivity: 0.2,
  speed: 380, weightKgRange: [0.03, 0.12], specialBehavior: 'school_flee',
  groupSize: 24, lengthPx: 34, turnRate: 7,
});
defineSpecies('sardinha_boca_torta', {
  role: 'school', zone: [600, 880], preferredCadence: 'medium', flashSensitivity: 0.2,
  speed: 340, weightKgRange: [0.02, 0.06], specialBehavior: 'school_flee',
  groupSize: 18, lengthPx: 28, turnRate: 7,
});

// Acessórios pescáveis
defineSpecies('pampo', {
  role: 'accessory', zone: [720, 960], attackType: 'fall', preferredCadence: 'slow',
  flashSensitivity: 0.4, speed: 300, weightKgRange: [0.4, 2.5],
  specialBehavior: 'curious_follow', maxJigGrams: 30, lengthPx: 80, biteChance: 0.45,
});
defineSpecies('pampo_galhudo', {
  role: 'accessory', zone: [700, 940], attackType: 'fall', preferredCadence: 'slow',
  flashSensitivity: 0.55, speed: 320, weightKgRange: [0.2, 0.9],
  specialBehavior: 'curious_follow', maxJigGrams: 30, lengthPx: 70, biteChance: 0.4,
});

/*
 * Para os demais (9 alvos + 11 acessórios), basta chamar, por exemplo:
 *   defineSpecies('camurupim', { role: 'target', zone: [380, 700], attackType: 'chase',
 *     preferredCadence: 'slow', speed: 420, weightKgRange: [8, 60],
 *     specialBehavior: 'jump_headshake', lengthPx: 220, maxJigGrams: 80 });
 * e incluir o id na população do cenário (SCENARIOS ou opção `population`).
 */

/* ------------------------------------------------------------------ cenários */

export const SCENARIOS = {
  default: {
    population: {
      xareu: 2, robalo_flecha: 1, sororoca: 2, olho_de_boi: 3,
      sardinha: 24, sardinha_boca_torta: 18, pampo: 2, pampo_galhudo: 1,
    },
    // Tocas/sombras para emboscada (coordenadas de referência 1920x1080)
    shadows: [{ x: 420, y: 920 }, { x: 1180, y: 960 }, { x: 1650, y: 880 }],
  },
};

/* ------------------------------------------------- comportamentos na briga */

/*
 * Saída lida por physics-lsj.js enquanto isHooked:
 *   pullX, pullY : direção * intensidade (≈0..1). Força = pull * weightKg * K
 *   headShake    : -1..1 (oscilação da cabeça, tranco na linha)
 *   airborne     : true durante o salto (hora de baixar a vara)
 *   lineWear     : 0..1 acumulado (1 = linha no limite; quem rompe é a física)
 */
export const BEHAVIORS = {
  jump_headshake(a, sys, dt) {
    a.headShake = Math.sin(a.fightTime * 22) * (a.airborne ? 1 : 0.35);
    a.pullX = a.runDir * 0.7;
    if (a.airTime > 0) {
      a.airTime -= dt;
      a.pullY = -0.2;
      a.airborne = a.airTime > 0;
    } else {
      a.pullY = -0.55; // busca a superfície
      a.nextMove -= dt;
      if (a.nextMove <= 0 && a.y < sys.waterLineY + 260 && a.stamina > 0.2) {
        a.airTime = 0.8;
        a.airborne = true;
        a.nextMove = 1.8 + sys.random() * 2;
      }
    }
  },
  line_cut(a, sys, dt) {
    a.nextMove -= dt;
    if (a.nextMove <= 0) {
      a.runDir = -a.runDir;
      a.nextMove = 0.35 + sys.random() * 0.6;
    }
    a.pullX = a.runDir;
    a.pullY = Math.sin(a.fightTime * 7) * 0.4;
    a.headShake = Math.sin(a.fightTime * 30) * 0.6;
    a.lineWear = Math.min(1, a.lineWear + dt * 0.07 * a.stamina); // dentes
  },
  bottom_run(a, sys, dt) {
    a.pullX = a.runDir * 0.45;
    a.pullY = 0.9;
    a.headShake = Math.sin(a.fightTime * 9) * 0.3;
    if (a.y > sys.bottomY - 100) a.lineWear = Math.min(1, a.lineWear + dt * 0.18); // pedra
  },
  school_flee(a) {
    a.pullX = a.runDir * 0.3;
    a.pullY = 0;
    a.headShake = 0;
  },
  curious_follow(a) {
    a.pullX = a.runDir * 0.5;
    a.pullY = 0.25;
    a.headShake = Math.sin(a.fightTime * 14) * 0.25;
  },
};

/* ------------------------------------------------------------------ utilidades */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Classifica a cadência atual pelo movimento do jig. */
function cadenceOf(jig, waterLineY) {
  const speed = Math.sqrt(jig.vx * jig.vx + jig.vy * jig.vy);
  if (jig.y < waterLineY + 45 && speed > 60) return 'topwater';
  if (speed > 260) return 'fast';
  if (speed > 110) return 'medium';
  return 'slow';
}

function cadenceMatch(preferred, current) {
  if (preferred === current) return 1;
  if (preferred === 'topwater' || current === 'topwater') return 0.15;
  return preferred === 'medium' || current === 'medium' ? 0.55 : 0.2;
}

function createAgent(id, cfg, school) {
  // Todos os campos declarados aqui: forma estável para o motor JS.
  return {
    // renderização
    id, speciesId: cfg.id, role: cfg.role,
    x: 0, y: 0, angle: 0, heading: 0, scale: 1, scaleX: 1, scaleY: 1,
    state: FISH_STATE.PATROL, isHooked: false, visible: true,
    // briga
    weightKg: 0, pullX: 0, pullY: 0, headShake: 0, airborne: false, lineWear: 0, stamina: 1,
    // internos
    cfg, school, vx: 0, vy: 0, tx: 0, ty: 0, offX: 0, offY: 0,
    minY: 0, maxY: 0, homeX: 0, homeY: 0,
    stateTime: 0, interest: 0, excitement: 0, cooldown: 0, respawnIn: 0,
    fightTime: 0, nextMove: 0, airTime: 0, runDir: 1, phase: 0,
  };
}

/* ------------------------------------------------------------------ sistema */

export function createFishSystem(options = {}) {
  const {
    worldWidth = 1920,
    waterLineY = REF_WATER,
    bottomY = REF_BOTTOM,
    scenarioId = 'default',
    population,
    shadowSpots,
    autoHook = true,      // false: aguarda setHook(id) durante strikeWindow
    strikeWindow = 0.6,
    respawnDelay = 8,
    onStrike = null,
    onSchoolScatter = null,
    random = Math.random,
  } = options;

  const scenario = SCENARIOS[scenarioId] || SCENARIOS.default;
  const depthScale = (bottomY - waterLineY) / (REF_BOTTOM - REF_WATER);
  const mapY = (y) => waterLineY + (y - REF_WATER) * depthScale;
  const mapX = (x) => (x * worldWidth) / 1920;
  const shadows = shadowSpots || scenario.shadows.map((s) => ({ x: mapX(s.x), y: mapY(s.y) }));

  const agents = [];
  const schools = [];
  const sys = { waterLineY, bottomY, worldWidth, random };

  /* eventos: pool fixo, sem alocação */
  const eventPool = [];
  for (let i = 0; i < 16; i++) {
    eventPool.push({ type: '', fishId: -1, speciesId: '', x: 0, y: 0, weightKg: 0,
      specialBehavior: '', count: 0 });
  }
  const frame = { entities: agents, events: eventPool, eventCount: 0 };
  let hooked = null; // peixe em STRIKE ou fisgado (um por vez)

  function emit(type, a, x, y, count) {
    if (frame.eventCount >= eventPool.length) return null;
    const e = eventPool[frame.eventCount++];
    e.type = type;
    e.fishId = a ? a.id : -1;
    e.speciesId = a ? a.speciesId : '';
    e.x = x; e.y = y;
    e.weightKg = a ? a.weightKg : 0;
    e.specialBehavior = a ? a.cfg.specialBehavior : '';
    e.count = count;
    return e;
  }

  const rand = (lo, hi) => lo + random() * (hi - lo);

  function setState(a, state) {
    a.state = state;
    a.stateTime = 0;
  }

  function newPatrolTarget(a) {
    if (a.cfg.attackType === 'ambush' && a.role !== 'school' && shadows.length) {
      const s = shadows[(random() * shadows.length) | 0];
      a.homeX = s.x;
      a.homeY = clamp(s.y, a.minY, a.maxY);
      a.tx = a.homeX; a.ty = a.homeY;
    } else {
      a.tx = rand(60, worldWidth - 60);
      a.ty = rand(a.minY, a.maxY);
    }
  }

  function spawn(a, fromEdge) {
    const cfg = a.cfg;
    const [wMin, wMax] = cfg.weightKgRange;
    const r = random();
    a.weightKg = wMin + (wMax - wMin) * r * r; // troféus são raros
    a.scale = clamp(Math.cbrt(a.weightKg / ((wMin + wMax) * 0.5)), 0.65, 1.45);
    a.x = fromEdge ? (random() < 0.5 ? -80 : worldWidth + 80) : rand(60, worldWidth - 60);
    a.y = rand(a.minY, a.maxY);
    a.vx = 0; a.vy = 0;
    a.isHooked = false; a.visible = true; a.airborne = false;
    a.pullX = 0; a.pullY = 0; a.headShake = 0; a.lineWear = 0; a.stamina = 1;
    a.interest = 0; a.excitement = 0; a.cooldown = rand(0.5, 2); a.respawnIn = 0;
    a.phase = random() * Math.PI * 2;
    setState(a, FISH_STATE.PATROL);
    newPatrolTarget(a);
    if (cfg.attackType === 'ambush' && a.role !== 'school' && !fromEdge) { a.x = a.tx; a.y = a.ty; }
  }

  /* população */
  const pop = population || scenario.population;
  for (const speciesId in pop) {
    const cfg = SPECIES_CONFIG[speciesId];
    if (!cfg) throw new Error(`fish-ai: espécie não definida "${speciesId}"`);
    const minY = mapY(cfg.zone[0]);
    const maxY = mapY(cfg.zone[1]);
    let school = null;
    for (let i = 0; i < pop[speciesId]; i++) {
      if (cfg.groupSize > 1 && i % cfg.groupSize === 0) {
        school = { x: rand(200, worldWidth - 200), y: rand(minY, maxY), tx: 0, ty: 0,
          minY, maxY, timer: 0, scatterCooldown: 0, speed: cfg.speed * 0.18, size: 0 };
        school.tx = school.x; school.ty = school.y;
        schools.push(school);
      }
      const a = createAgent(agents.length, cfg, school);
      a.minY = minY; a.maxY = maxY;
      if (school) {
        school.size++;
        const spread = cfg.lengthPx * Math.sqrt(cfg.groupSize) * 0.8;
        a.offX = rand(-spread, spread);
        a.offY = rand(-spread * 0.45, spread * 0.45);
      }
      spawn(a, false);
      if (school) { a.x = school.x + a.offX; a.y = clamp(school.y + a.offY, minY, maxY); }
      agents.push(a);
    }
  }

  /* ------------------------------------------------ movimento */

  function steer(a, tx, ty, speed, dt) {
    const dx = tx - a.x;
    const dy = ty - a.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const s = speed * Math.min(1, d / 50); // desacelera na chegada
    const k = 1 - Math.exp(-a.cfg.turnRate * dt);
    a.vx += ((dx / d) * s - a.vx) * k;
    a.vy += ((dy / d) * s - a.vy) * k;
  }

  function flee(a, fromX, fromY) {
    let dx = a.x - fromX;
    let dy = a.y - fromY;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= d; dy /= d;
    const burst = a.cfg.speed * rand(0.9, 1.25);
    a.vx = dx * burst + rand(-60, 60);
    a.vy = dy * burst * 0.6 + rand(-40, 40);
    a.interest = 0; a.excitement = 0;
    a.cooldown = rand(3, 6);
    setState(a, FISH_STATE.FLEE);
  }

  function scatter(school, fromX, fromY) {
    if (school.scatterCooldown > 0) return;
    school.scatterCooldown = 2.5;
    let first = null;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.school !== school || a.isHooked || !a.visible) continue;
      if (!first) first = a;
      flee(a, fromX, fromY);
    }
    if (!first) return;
    const e = emit('schoolScatter', first, school.x, school.y, school.size);
    if (e && onSchoolScatter) onSchoolScatter(e);
  }

  function updateSchools(dt, jig, jigInWater) {
    for (let s = 0; s < schools.length; s++) {
      const sc = schools[s];
      sc.scatterCooldown = Math.max(0, sc.scatterCooldown - dt);
      sc.timer -= dt;
      const dx = sc.tx - sc.x;
      const dy = sc.ty - sc.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (sc.timer <= 0 || d < 20) {
        sc.tx = rand(150, worldWidth - 150);
        sc.ty = rand(sc.minY, sc.maxY);
        sc.timer = rand(5, 11);
      } else {
        sc.x += (dx / d) * sc.speed * dt;
        sc.y += (dy / d) * sc.speed * dt;
      }
    }
    // sustos: só cardumes ambiente
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.role !== 'school' || !a.visible || a.isHooked || a.school === null) continue;
      if (a.school.scatterCooldown > 0) continue;
      if (jigInWater && jig.state === JIG_STATE.JERK) {
        const dx = a.x - jig.x;
        const dy = a.y - jig.y;
        if (dx * dx + dy * dy < 110 * 110 && jig.vx * jig.vx + jig.vy * jig.vy > 220 * 220) {
          scatter(a.school, jig.x, jig.y);
          continue;
        }
      }
      for (let j = 0; j < agents.length; j++) {
        const p = agents[j];
        if (p.role !== 'target' || !p.visible) continue;
        if (p.state !== FISH_STATE.CHASE && !p.isHooked) continue;
        const dx = a.x - p.x;
        const dy = a.y - p.y;
        if (dx * dx + dy * dy < 140 * 140) { scatter(a.school, p.x, p.y); break; }
      }
    }
  }

  /* ------------------------------------------------ fisgada */

  function hook(a) {
    a.isHooked = true;
    a.fightTime = 0;
    a.nextMove = rand(0.3, 1);
    a.airTime = 0;
    a.stamina = 1;
    a.lineWear = 0;
    a.runDir = a.vx >= 0 ? -1 : 1; // abocanha e vira
  }

  function strike(a, jig) {
    hooked = a;
    setState(a, FISH_STATE.STRIKE);
    const e = emit('strike', a, jig.x, jig.y, 1);
    // onStrike pode devolver false para recusar a fisgada
    const accepted = e && onStrike ? onStrike(e) !== false : true;
    if (!accepted) releaseFish(a.id);
    else if (autoHook && hooked === a) hook(a);
    // colegas desistem do jig
    for (let i = 0; i < agents.length; i++) {
      const o = agents[i];
      if (o !== a && (o.state === FISH_STATE.CHASE || o.state === FISH_STATE.INVESTIGATE)) {
        o.interest = 0; o.cooldown = 3;
        setState(o, FISH_STATE.PATROL);
        newPatrolTarget(o);
      }
    }
  }

  /** Confirma a ferrada (apenas com autoHook: false). */
  function setHook(id) {
    const a = agents[id];
    if (!a || a !== hooked || a.isHooked) return false;
    hook(a);
    return true;
  }

  /** Peixe escapou (linha rompida, anzol solto ou ferrada perdida). */
  function releaseFish(id) {
    const a = agents[id];
    if (!a || !a.visible) return false;
    if (hooked === a) hooked = null;
    a.isHooked = false; a.airborne = false;
    a.pullX = 0; a.pullY = 0; a.headShake = 0;
    flee(a, a.x - a.runDir * 40, a.y - 30);
    return true;
  }

  /** Peixe embarcado: some e reaparece depois pela borda. */
  function landFish(id) {
    const a = agents[id];
    if (!a || !a.visible) return false;
    if (hooked === a) hooked = null;
    a.isHooked = false; a.visible = false; a.airborne = false;
    a.respawnIn = respawnDelay;
    setState(a, FISH_STATE.PATROL);
    return true;
  }

  /* ------------------------------------------------ decisão */

  function think(a, dt, jig, jigInWater, current) {
    const cfg = a.cfg;
    let dx = 0, dy = 0, dist = Infinity;
    if (jigInWater) {
      dx = jig.x - a.x; dy = jig.y - a.y;
      dist = Math.sqrt(dx * dx + dy * dy);
    }
    const flash = jigInWater ? clamp(jig.flashIntensity || 0, 0, 1) : 0;
    const quality = jigInWater ? clamp(jig.cadenceScore || 0, 0, 1) : 0;
    const match = jigInWater ? cadenceMatch(cfg.preferredCadence, current) : 0;
    const falling = jigInWater && jig.state === JIG_STATE.FALL;
    const likesFall = cfg.attackType === 'fall' || cfg.secondaryAttack === 'fall';
    const weightFit = jigInWater && jig.weightGrams > cfg.maxJigGrams ? 0.25 : 1;
    const radius = cfg.senseRadius * (1 + cfg.flashSensitivity * flash * 0.6);
    const reachable = jigInWater && !hooked
      && jig.y > a.minY - 110 && jig.y < a.maxY + 110;

    switch (a.state) {
      case FISH_STATE.PATROL: {
        if (reachable && a.cooldown <= 0 && dist < radius) {
          const sweet = quality > 0.8 ? 0.8 : 0;
          const lure = 0.15 + cfg.flashSensitivity * flash + match * quality
            + sweet + (falling && likesFall ? 0.8 : 0);
          a.interest += dt * lure * weightFit * (1.2 - dist / radius);
        } else {
          a.interest = Math.max(0, a.interest - dt * 0.4);
        }
        if (a.interest >= 0.6) {
          a.excitement = 0;
          setState(a, FISH_STATE.INVESTIGATE);
          break;
        }
        if (a.school) {
          const wob = Math.sin(a.phase) * 10;
          steer(a, a.school.x + a.offX + wob,
            clamp(a.school.y + a.offY + wob * 0.4, a.minY, a.maxY), cfg.speed * 0.35, dt);
        } else if (cfg.attackType === 'ambush') {
          // parado na toca; troca de toca de vez em quando
          if (a.stateTime > 14) { newPatrolTarget(a); a.stateTime = 0; }
          steer(a, a.tx, a.ty + Math.sin(a.phase * 0.4) * 4, cfg.speed * 0.15, dt);
        } else {
          const px = a.tx - a.x, py = a.ty - a.y;
          if (px * px + py * py < 900 || a.stateTime > 9) { newPatrolTarget(a); a.stateTime = 0; }
          steer(a, a.tx, a.ty, cfg.speed * 0.25, dt);
        }
        break;
      }

      case FISH_STATE.INVESTIGATE: {
        if (!reachable || dist > radius * 1.5 || a.stateTime > 5) {
          a.interest = 0; a.cooldown = rand(2, 4);
          setState(a, FISH_STATE.PATROL);
          newPatrolTarget(a);
          break;
        }
        const drive = 0.1 + match * (0.4 + quality) + cfg.flashSensitivity * flash * 0.4
          + (falling && likesFall ? 0.9 : 0);
        a.excitement += dt * drive * weightFit;
        if (a.excitement >= 0.8) { setState(a, FISH_STATE.CHASE); break; }
        // emboscada observa da toca; os demais rondam a uma distância
        if (cfg.attackType === 'ambush') {
          steer(a, a.homeX + (dx > 0 ? 18 : -18), a.homeY, cfg.speed * 0.1, dt);
          a.vx += (dx > 0 ? 1 : -1) * 30 * dt; // vira para o jig
        } else {
          const side = dx > 0 ? -1 : 1;
          steer(a, jig.x + side * 110, jig.y + Math.sin(a.phase) * 25, cfg.speed * 0.4, dt);
        }
        break;
      }

      case FISH_STATE.CHASE: {
        const limit = cfg.attackType === 'ambush' ? 1.2 : 3.5;
        if (!reachable || a.stateTime > limit) {
          if (jigInWater) flee(a, jig.x, jig.y);
          else { a.cooldown = 3; setState(a, FISH_STATE.PATROL); newPatrolTarget(a); }
          break;
        }
        const lead = clamp(dist / cfg.speed, 0, 0.35); // intercepta à frente
        const tx = jig.x + jig.vx * lead;
        const ty = clamp(jig.y + jig.vy * lead, waterLineY + 8, bottomY - 8);
        // especialista em queda acompanha de perto até o jig cair
        if (cfg.attackType === 'fall' && !falling) {
          steer(a, tx + (dx > 0 ? -60 : 60), ty, cfg.speed * 0.6, dt);
          break;
        }
        steer(a, tx, ty, cfg.speed * (falling && likesFall ? 1.1 : 1), dt);
        if (dist < cfg.mouthRadius * a.scale) {
          if (random() < clamp(cfg.biteChance + quality * 0.2, 0, 0.97)) strike(a, jig);
          else flee(a, jig.x, jig.y); // errou o bote
        }
        break;
      }

      case FISH_STATE.STRIKE: {
        if (!a.isHooked && a.stateTime > strikeWindow) releaseFish(a.id); // cuspiu
        break;
      }

      case FISH_STATE.FLEE: {
        const drag = Math.exp(-1.3 * dt);
        a.vx *= drag; a.vy *= drag;
        if (a.stateTime > 1.6) { setState(a, FISH_STATE.PATROL); newPatrolTarget(a); }
        break;
      }
    }
  }

  function fight(a, dt, jig) {
    a.fightTime += dt;
    a.stamina = Math.max(0.1, a.stamina - dt / (6 + a.weightKg * 1.5));
    if (a.x < 80) a.runDir = 1;
    else if (a.x > worldWidth - 80) a.runDir = -1;
    const behavior = BEHAVIORS[a.cfg.specialBehavior];
    if (behavior) behavior(a, sys, dt);
    a.pullX *= a.stamina;
    a.pullY *= a.stamina;
    // A física é dona da posição: o jig está na boca do peixe.
    const px = a.x, py = a.y;
    if (jig) {
      const dir = a.runDir;
      a.x = jig.x + dir * a.cfg.lengthPx * a.scale * 0.45;
      a.y = a.airborne
        ? waterLineY - Math.sin(clamp(a.airTime / 0.8, 0, 1) * Math.PI) * 130
        : jig.y;
      a.vx = dir * 100;
      a.vy = dt > 0 && px !== a.x ? clamp((a.y - py) / dt, -300, 300) : 0;
    }
  }

  function orient(a, dt) {
    if (Math.abs(a.vx) > 8) a.scaleX = a.vx > 0 ? a.scale : -a.scale;
    else if (a.scaleX < 0) a.scaleX = -a.scale;
    else a.scaleX = a.scale;
    a.scaleY = a.scale;
    const facing = a.scaleX < 0 ? -1 : 1;
    a.heading = Math.atan2(a.vy, Math.abs(a.vx) < 1 ? facing : a.vx);
    // sprite desenhado olhando para a DIREITA; inclinação limitada a ±40°
    const tilt = clamp(Math.atan2(a.vy, Math.max(Math.abs(a.vx), 40)), -0.7, 0.7);
    a.angle += (tilt * facing + a.headShake * 0.18 - a.angle) * (1 - Math.exp(-10 * dt));
  }

  /* ------------------------------------------------ API */

  function update(dt, jigState) {
    frame.eventCount = 0;
    if (!(dt > 0)) return frame;
    if (dt > 0.05) dt = 0.05; // aba em segundo plano
    const jig = jigState || null;
    const jigInWater = jig !== null && jig.y >= waterLineY
      && jig.state !== JIG_STATE.IDLE && jig.state !== JIG_STATE.CAST;
    const current = jigInWater ? cadenceOf(jig, waterLineY) : 'slow';

    updateSchools(dt, jig, jigInWater);

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (!a.visible) {
        a.respawnIn -= dt;
        if (a.respawnIn <= 0) spawn(a, true);
        continue;
      }
      a.stateTime += dt;
      a.cooldown = Math.max(0, a.cooldown - dt);
      a.phase += dt * 3;

      if (a.isHooked) {
        fight(a, dt, jig);
      } else {
        // cardume ambiente não caça: só patrulha e foge
        if (a.role !== 'school' || a.state === FISH_STATE.FLEE) {
          think(a, dt, jig, jigInWater, current);
        } else {
          const wob = Math.sin(a.phase) * 12;
          steer(a, a.school.x + a.offX + wob, a.school.y + a.offY, a.cfg.speed * 0.4, dt);
        }
        if (a.isHooked) { orient(a, dt); continue; }
        if (a.state === FISH_STATE.STRIKE && jig) {
          a.x = jig.x - (a.scaleX < 0 ? -1 : 1) * a.cfg.lengthPx * a.scale * 0.45;
          a.y = jig.y;
        } else {
          a.x += a.vx * dt;
          a.y += a.vy * dt;
        }
        // limites: superfície, fundo e bordas (permite entrar por fora)
        if (a.y < waterLineY + 12) { a.y = waterLineY + 12; if (a.vy < 0) a.vy = 0; }
        if (a.y > bottomY - 12) { a.y = bottomY - 12; if (a.vy > 0) a.vy = 0; }
        if (a.x < -100) { a.x = -100; a.vx = Math.abs(a.vx); }
        if (a.x > worldWidth + 100) { a.x = worldWidth + 100; a.vx = -Math.abs(a.vx); }
      }
      orient(a, dt);
    }
    return frame;
  }

  function reset() {
    hooked = null;
    frame.eventCount = 0;
    for (let i = 0; i < schools.length; i++) schools[i].scatterCooldown = 0;
    for (let i = 0; i < agents.length; i++) spawn(agents[i], false);
  }

  return {
    update,
    setHook,
    releaseFish,
    landFish,
    reset,
    entities: agents,
    getHookedFish: () => hooked,
  };
}
