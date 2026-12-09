// Cenário: céu, costa distante, coluna d'água, god rays, partículas,
// superfície com shader (um único quad, sem render-to-texture) e respingo.

import { WORLD, WORLD_EXT } from './camera.js';
import { SEABED, PROPS, seabedY } from './seabed.js';
import { skyTint } from './jigs.js';

const { Container, Sprite, Texture, Graphics, Mesh, MeshGeometry, Shader, Rectangle } = globalThis.PIXI;

const { width: W, height: H, waterY: WATER } = WORLD;
const SURFACE_TOP = WATER - 24;
const SURFACE_BOTTOM = WATER + 100;
const COLUMN_TOP = WATER + 12;
const { left: XL, right: XR, top: YT, bottom: YB } = WORLD_EXT;

// Costão em camadas (arte em proporção original, sem esticar)
const SKY_HORIZON_FRAC = 1197 / 1536; // linha do horizonte na arte, em fração da altura (vale para as artes por luz)
const SKY_SHOWN = 1197 * 0.7;        // altura do céu na cena (px do mundo), qualquer que seja o tamanho da arte
const SKY_TOP_COLOR = 0x0d3cb9;
const ROCK_SCALE = 0.5;     // 712×840 -> 356×420, base reta apoiada na água

const VERTEX = `
in vec2 aPosition;
out vec2 vPos;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vPos = aPosition;
}`;

const FRAGMENT = `
precision highp float;
in vec2 vPos;
uniform float uTime;
uniform vec3 uTint; // luz do cenário (Pacote 8): o shader não herda o tint do container
const float WATER = ${WATER.toFixed(1)};
const float COLUMN = ${COLUMN_TOP.toFixed(1)};
const float BOTTOM = ${SURFACE_BOTTOM.toFixed(1)};
void main() {
  float x = vPos.x;
  float wave = sin(x * 0.018 + uTime * 1.6) * 5.0
             + sin(x * 0.041 - uTime * 2.3) * 3.0
             + sin(x * 0.093 + uTime * 3.1) * 1.2;
  float depth = vPos.y - (WATER + wave);

  float inside = smoothstep(-1.2, 1.2, depth);           // borda suave
  float body = 1.0 - smoothstep(COLUMN, BOTTOM, vPos.y); // funde com o gradiente
  vec3 color = vec3(0.098, 0.655, 0.706);                // = topo da coluna (#19a7b4)

  // reflexo: faixas horizontais cintilantes logo abaixo da superfície
  float band = sin(x * 0.055 + sin(depth * 0.21 - uTime * 2.0) * 2.4 + uTime)
             * sin(x * 0.013 - uTime * 0.7);
  float glint = smoothstep(0.45, 0.95, band) * exp(-max(depth, 0.0) / 22.0);
  color += vec3(0.50, 0.72, 0.75) * glint * 0.55;

  float crest = 1.0 - smoothstep(0.0, 3.5, abs(depth - 1.5));
  color = mix(color, vec3(0.86, 0.97, 1.0), crest * 0.85);

  float alpha = inside * max(body, glint * 0.5);
  color *= uTint;
  gl_FragColor = vec4(color * alpha, alpha); // alpha pré-multiplicado
}`;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return Texture.from(canvas);
}

function verticalGradient(stops) {
  return canvasTexture(4, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function band(texture, y, height, x = 0, width = W) {
  const sprite = new Sprite(texture);
  sprite.position.set(x, y);
  sprite.setSize(width, height);
  return sprite;
}

/** Cor média das primeiras linhas da arte (para a faixa sólida acima dela). null se não der para ler. */
function topRowColor(tex) {
  try {
    const img = tex.source.resource;
    const c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, img.width || tex.width, 6, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return (r << 16) | (g << 8) | b;
  } catch {
    return null;
  }
}

const rand = (min, max) => min + Math.random() * (max - min);

export class WaterScene {
  /** textures: { sky, rocks, beach, seabed: { costao, praia }, props: { nome: Texture } } (carregados em main.js). */
  constructor(textures = {}) {
    this.textures = textures;
    this.time = 0;
    this.back = new Container();  // desenhado atrás do jig
    this.front = new Container(); // desenhado na frente do jig
    this.parallaxLayers = [];     // [{ node, factor }] para a câmera
    this.rays = [];
    this.rayGain = 1; // luz do cenário: sol forte, nublado fraco, noite sem raios
    this.particles = [];
    this.drops = [];
    this.bubbles = []; // Pacote 10: bolhas da arrancada e do bote dos peixes

    this.#buildSky();
    this.#buildColumn();
    this.#buildSeabed();
    this.#buildRays();
    this.#buildParticles(this.back, 90, { size: [1.5, 3], alpha: [0.1, 0.3], factor: 0.85 });
    this.#buildSurface();
    this.#buildParticles(this.front, 40, { size: [3, 5.5], alpha: [0.15, 0.4], factor: 1 });
    this.splashes = new Graphics();
    this.front.addChild(this.splashes);
  }

  #parallax(parent, factor) {
    const node = new Container();
    parent.addChild(node);
    if (factor < 1) this.parallaxLayers.push({ node, factor });
    return node;
  }

  #buildSky() {
    // --- Costão: céu (parallax lento) + pedras (andam com o mundo) ---
    this.shore = new Container();
    const { sky, rocks, beach } = this.textures;
    this.skyNode = new Container(); // cor sólida + céu; recebe o tint do céu (skyTint), não o da cena
    this.shore.addChild(this.skyNode);
    this.skySolid = new Sprite(Texture.WHITE);
    this.skySolid.tint = SKY_TOP_COLOR;
    this.skyNode.addChild(this.skySolid);
    this.skyLayer = this.#parallax(this.skyNode, 0.55);
    if (sky) this.#fillSky(sky, SKY_TOP_COLOR);
    if (rocks) {
      const rock = new Sprite(rocks);
      rock.scale.set(ROCK_SCALE);
      rock.anchor.set(0, 1);
      rock.position.set(0, WATER + 14); // a água cobre a base reta
      this.shore.addChild(rock);
      this.rocks = rock;
    }
    this.back.addChild(this.shore);

    // --- Praia: arte inteira (ainda sem camadas), esticada só acima da água ---
    this.beach = new Container();
    if (beach) {
      this.beachFlat = new Sprite(Texture.WHITE);
      this.beachFlat.tint = 0x2f6fb4;
      this.beachFlat.position.set(XL - 600, YT - 600);
      this.beachFlat.setSize(XR - XL + 1200, 462 - (YT - 600));
      const bg = new Sprite(beach);
      bg.width = W;
      bg.height = 460;
      bg.alpha = 0.9;
      const fade = canvasTexture(1, 460, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.74, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      const mask = new Sprite(fade);
      mask.setSize(W, 460);
      bg.mask = mask;
      this.beachBg = bg;
      this.beach.addChild(this.beachFlat, bg, mask);
    }
    this.back.addChild(this.beach);
    this.skyArt = { costao: null, praia: null }; // arte por luz em uso (null = a original)
    this.setScenario('costao');
  }

  /** Monta o céu do costão com uma arte qualquer: horizonte na mesma fração, mesma altura na cena, espelhado sem emenda. */
  #fillSky(tex, topColor, frac = SKY_HORIZON_FRAC) {
    const horizon = Math.round(tex.height * frac);
    const scale = SKY_SHOWN / horizon;
    const top = WATER - SKY_SHOWN;
    this.skySolid.position.set(XL - 600, YT - 600);
    this.skySolid.setSize(XR - XL + 1200, top - (YT - 600) + 2);
    this.skySolid.tint = topColor;
    for (const c of this.skyLayer.removeChildren()) c.destroy();
    const cropped = new Texture({ source: tex.source, frame: new Rectangle(0, 0, tex.width, horizon) });
    const tileW = tex.width * scale;
    for (let i = -1; i <= 3; i++) {
      const tile = new Sprite(cropped);
      tile.scale.set(i % 2 === 0 ? scale : -scale, scale);
      tile.position.set(i % 2 === 0 ? i * tileW : (i + 1) * tileW, top);
      this.skyLayer.addChild(tile);
    }
  }

  /**
   * Pacote 9: troca a arte do céu (costão) ou da praia pela da luz; tex = null volta à original.
   * A cor acima da arte vem da primeira linha dela (sem emenda no topo).
   */
  setSkyArt(scenario, tex, horizon = SKY_HORIZON_FRAC) {
    if (this.skyArt[scenario] === tex) return;
    this.skyArt[scenario] = tex;
    const use = tex || (scenario === 'costao' ? this.textures.sky : this.textures.beach);
    if (!use) return;
    const fallback = scenario === 'costao' ? SKY_TOP_COLOR : 0x2f6fb4;
    const color = tex ? topRowColor(use) ?? fallback : fallback;
    if (scenario === 'costao') this.#fillSky(use, color, tex ? horizon : SKY_HORIZON_FRAC);
    else if (this.beachBg) {
      this.beachBg.texture = use;
      this.beachBg.width = W;
      this.beachBg.height = 460;
      this.beachFlat.tint = color;
    }
    if (this.light) this.setLight(this.light);
  }

  /**
   * Luz do cenário (Pacote 8): tint multiplicado nas camadas (custo zero por frame), raios e superfície.
   * look = { tint, rays } (LIGHT_LOOK em jigs.js). Pacote 9: céu/praia com arte da luz recebem só o ajuste fino.
   */
  setLight(look) {
    this.light = look;
    this.back.tint = 0xffffff;
    for (const n of this.back.children) if (n !== this.shore && n !== this.beach) n.tint = look.tint;
    if (this.rocks) this.rocks.tint = look.tint;
    this.skyNode.tint = skyTint(look.tint, Boolean(this.skyArt.costao));
    this.beach.tint = skyTint(look.tint, Boolean(this.skyArt.praia));
    this.front.tint = look.tint;
    this.rayGain = look.rays;
    for (const r of this.rays) r.sprite.visible = look.rays > 0;
    const c = look.tint;
    this.waterShader.resources.water.uniforms.uTint = new Float32Array([((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
  }

  setScenario(key) {
    this.scenario = key;
    this.shore.visible = key === 'costao';
    this.beach.visible = key === 'praia';
    if (this.seabeds) for (const [k, node] of Object.entries(this.seabeds)) node.visible = k === key;
  }

  #buildSeabed() {
    // leito pintado (emendável) + props; textures.seabed = { costao, praia }, textures.props = { nome: Texture }
    const { seabed = {}, props = {} } = this.textures;
    this.seabeds = {};
    this.kelps = [];
    for (const key of ['costao', 'praia']) {
      const node = new Container();
      const tex = seabed[key];
      if (tex) {
        const w = SEABED.tileW * SEABED.scale;
        for (let x = Math.floor((XL - 600) / w) * w; x < XR + 600; x += w) {
          const tile = new Sprite(tex);
          tile.scale.set(SEABED.scale);
          tile.position.set(x, SEABED.top[key]);
          tile.tint = SEABED.tint;
          node.addChild(tile);
        }
      }
      for (const p of PROPS[key]) {
        const t = props[p.name];
        if (!t) continue;
        const sp = new Sprite(t);
        sp.anchor.set(0.5, 1);
        sp.scale.set(p.h ? p.h / t.height : p.w / t.width);
        sp.position.set(p.x, seabedY(key, p.x) + p.sink);
        sp.tint = SEABED.propTint;
        node.addChild(sp);
        if (p.sway) this.kelps.push({ sprite: sp, phase: p.x * 0.013, amp: p.h > 200 ? 0.07 : 0.05 });
      }
      this.seabeds[key] = node;
      this.back.addChild(node);
    }
    this.setScenario(this.scenario ?? 'costao');
  }

  #buildColumn() {
    // Mesmo degradê do mockup (#19a7b4 -> #041a2e); estende além do mundo.
    const water = verticalGradient([
      [0, '#19a7b4'], [0.1, '#0b8497'], [0.32, '#0a5f7d'], [0.62, '#073b5a'], [1, '#041a2e'],
    ]);
    this.back.addChild(band(water, WATER, YB - WATER, XL - 600, XR - XL + 1200));

    const bottom = new Graphics().moveTo(XL - 600, YB).lineTo(XL - 600, 1050);
    for (let x = XL - 600; x <= XR + 600; x += 160) bottom.lineTo(x, 1048 + Math.sin(x * 0.011) * 12);
    this.back.addChild(bottom.lineTo(XR + 600, YB).closePath().fill(0x14202b));
  }

  #buildRays() {
    const beam = canvasTexture(128, 256, (ctx, w, h) => {
      const across = ctx.createLinearGradient(0, 0, w, 0);
      across.addColorStop(0, 'rgba(190,240,255,0)');
      across.addColorStop(0.5, 'rgba(190,240,255,1)');
      across.addColorStop(1, 'rgba(190,240,255,0)');
      ctx.fillStyle = across;
      ctx.fillRect(0, 0, w, h);
      const down = ctx.createLinearGradient(0, 0, 0, h);
      down.addColorStop(0, 'rgba(0,0,0,1)');
      down.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = down;
      ctx.fillRect(0, 0, w, h);
    });

    const layer = this.#parallax(this.back, 0.7);
    for (let i = 0; i < 7; i++) {
      const ray = new Sprite(beam);
      ray.anchor.set(0.5, 0);
      ray.position.set(220 + i * 250 + rand(-60, 60), WATER + 8);
      ray.setSize(rand(70, 180), rand(420, 660));
      ray.blendMode = 'add';
      layer.addChild(ray);
      this.rays.push({
        sprite: ray, x: ray.x, phase: rand(0, Math.PI * 2),
        speed: rand(0.35, 0.8), alpha: rand(0.08, 0.18),
      });
    }
  }

  #buildParticles(parent, count, { size, alpha, factor }) {
    const dot = canvasTexture(16, 16, (ctx) => {
      const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 16);
    });
    const layer = this.#parallax(parent, factor);
    for (let i = 0; i < count; i++) {
      const p = new Sprite(dot);
      p.anchor.set(0.5);
      p.position.set(rand(XL, XR), rand(WATER + 30, H - 20));
      p.setSize(rand(...size) * 2);
      p.alpha = rand(...alpha);
      p.tint = 0xcdeeff;
      layer.addChild(p);
      this.particles.push({ sprite: p, vx: rand(4, 18) * factor, phase: rand(0, 6.28) });
    }
  }

  #buildSurface() {
    const geometry = new MeshGeometry({
      positions: new Float32Array([XL - 600, SURFACE_TOP, XR + 600, SURFACE_TOP, XR + 600, SURFACE_BOTTOM, XL - 600, SURFACE_BOTTOM]),
      uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    });
    this.waterShader = Shader.from({
      gl: { vertex: VERTEX, fragment: FRAGMENT },
      resources: { water: { uTime: { value: 0, type: 'f32' }, uTint: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' } } },
    });
    this.back.addChild(new Mesh({ geometry, shader: this.waterShader }));
  }

  /** Respingo na entrada do jig. */
  splash(x) {
    for (let i = 0; i < 14; i++) {
      this.drops.push({ x, y: WATER, vx: rand(-120, 120), vy: rand(-330, -110), r: rand(2, 4.5) });
    }
  }

  /** Pacote 10: bolhas soltas pela cauda (arrancada) ou rastro do bote. dir = para onde a cauda empurra a água. */
  bubble(x, y, n = 8, dirX = 0, dirY = 0) {
    if (this.bubbles.length > 160) return;
    for (let i = 0; i < n; i++) {
      this.bubbles.push({ x: x + rand(-6, 6), y: y + rand(-6, 6), vx: dirX * rand(40, 140) + rand(-25, 25), vy: dirY * rand(40, 140) + rand(-30, 10),
        r: rand(1.8, 4.2), life: rand(0.5, 1.1), t: 0 });
    }
  }

  update(dt) {
    this.time += dt;
    this.waterShader.resources.water.uniforms.uTime = this.time;

    for (const ray of this.rays) {
      const wave = Math.sin(this.time * ray.speed + ray.phase);
      ray.sprite.alpha = Math.min(1, ray.alpha * this.rayGain) * (0.65 + 0.35 * wave);
      ray.sprite.x = ray.x + wave * 18;
      ray.sprite.skew.x = -0.18 + wave * 0.03;
    }

    for (const k of this.kelps) k.sprite.skew.x = Math.sin(this.time * 0.8 + k.phase) * k.amp; // algas balançam

    for (const p of this.particles) {
      const s = p.sprite;
      s.x += p.vx * dt;
      s.y += Math.sin(this.time * 0.9 + p.phase) * 7 * dt;
      if (s.x > XR) s.x -= XR - XL;
    }

    this.splashes.clear();
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.vy > 0 && d.y > WATER) this.drops.splice(i, 1);
      else this.splashes.circle(d.x, d.y, d.r).fill({ color: 0xe8fbff, alpha: 0.9 });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t += dt;
      const k = Math.exp(-3 * dt);
      b.vx *= k;
      b.vy = b.vy * k - 60 * dt; // sobem
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.t >= b.life || b.y < WATER + 2) { this.bubbles.splice(i, 1); continue; }
      const a = 0.75 * (1 - b.t / b.life);
      this.splashes.circle(b.x, b.y, b.r * (1 + 0.4 * b.t)).stroke({ width: 1.2, color: 0xe8fbff, alpha: a });
    }
  }
}
