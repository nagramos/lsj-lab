// Cenário: céu, costa distante, coluna d'água, god rays, partículas,
// superfície com shader (um único quad, sem render-to-texture) e respingo.

import { WORLD, WORLD_EXT } from './camera.js';
import { SEABED, PROPS, seabedY } from './seabed.js';
import { skyTint, LIGHT_LOOK } from './jigs.js';
import {
  FX, FxPool, FxGovernor, waterLook, glCompileCheck,
  jigEntryFx, strikeFx, hookFx, jumpFx, reentryFx,
} from './water-fx.js';
import { DistantLifeLayer } from './distant-life.js';

const { Container, Sprite, Texture, Graphics, Mesh, MeshGeometry, Shader, Rectangle } = globalThis.PIXI;

const { width: W, height: H, waterY: WATER } = WORLD;
const SURFACE_TOP = WATER - 24;
const SURFACE_BOTTOM = WATER + 100;
const COLUMN_TOP = WATER + 12;
const { left: XL, right: XR, top: YT, bottom: YB } = WORLD_EXT;
const CAUSTIC_TOP_H = 320; // faixa de cáusticas logo abaixo da superfície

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

// Pacote 3C: uLook = (especular, espuma, amplitude das ondas, tier de qualidade); uGlint = cor do brilho.
const FRAGMENT = `
precision highp float;
in vec2 vPos;
uniform float uTime;
uniform vec3 uTint; // luz do cenário (Pacote 8): o shader não herda o tint do container
uniform vec4 uLook;
uniform vec3 uGlint;
const float WATER = ${WATER.toFixed(1)};
const float COLUMN = ${COLUMN_TOP.toFixed(1)};
const float BOTTOM = ${SURFACE_BOTTOM.toFixed(1)};
float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise1(float x) { float i = floor(x); float f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float x = vPos.x;
  float amp = uLook.z;
  float a1 = x * 0.018 + uTime * 1.6;
  float a2 = x * 0.041 - uTime * 2.3;
  float a3 = x * 0.093 + uTime * 3.1;
  float a4 = x * 0.21 - uTime * 4.2; // marola curta: só textura na crista
  float wave = (sin(a1) * 5.0 + sin(a2) * 3.0 + sin(a3) * 1.2 + sin(a4) * 0.35) * amp;
  float slope = (cos(a1) * 0.09 + cos(a2) * 0.123 + cos(a3) * 0.1116 + cos(a4) * 0.0735) * amp; // d(wave)/dx
  float depth = vPos.y - (WATER + wave);

  float inside = smoothstep(-1.2, 1.2, depth);           // borda suave
  float body = 1.0 - smoothstep(COLUMN, BOTTOM, vPos.y); // funde com o gradiente
  vec3 color = vec3(0.098, 0.655, 0.706);                // = topo da coluna (#19a7b4)

  // reflexo: faixas horizontais cintilantes logo abaixo da superfície
  float band = sin(x * 0.055 + sin(depth * 0.21 - uTime * 2.0) * 2.4 + uTime)
             * sin(x * 0.013 - uTime * 0.7);
  float glint = smoothstep(0.45, 0.95, band) * exp(-max(depth, 0.0) / 22.0);
  color += vec3(0.50, 0.72, 0.75) * glint * 0.55;

  // especular: faíscas onde a face da onda vira para o sol (inclinação negativa) — some no tier 0
  float spec = 0.0;
  if (uLook.w > 0.5) {
    float facing = smoothstep(0.05, 0.28, -slope);
    float sparkle = pow(max(0.0, sin(x * 0.37 + uTime * 5.0 + slope * 14.0) * sin(x * 0.113 - uTime * 2.1)), 10.0);
    spec = (facing * 0.35 + sparkle) * exp(-max(depth, 0.0) / 6.0) * uLook.x;
  }

  // crista + espuma sutil nos picos (onda mais alta = wave mais negativo), quebrada por ruído
  float crest = 1.0 - smoothstep(0.0, 3.5, abs(depth - 1.5));
  float peak = smoothstep(3.0 * amp, 8.0 * amp, -wave);
  float foamN = noise1(x * 0.09 + uTime * 0.8) * noise1(x * 0.23 - uTime * 1.3);
  float foam = peak * smoothstep(0.12, 0.45, foamN) * (1.0 - smoothstep(0.0, 9.0, depth)) * uLook.y;
  color = mix(color, vec3(0.86, 0.97, 1.0), clamp(crest * 0.85 + foam, 0.0, 1.0));

  float alpha = inside * max(body, glint * 0.5);
  color *= uTint;
  color += uGlint * spec * inside; // o brilho tem a cor da luz (quente no golden, azulado à noite)
  gl_FragColor = vec4(color * alpha, alpha); // alpha pré-multiplicado
}`;

// Cáusticas (Pacote 3C): padrão iterado barato (3 passos), em duas faixas finas — sob a superfície e
// sobre o leito — para não pintar a tela inteira no celular. Saída aditiva (alpha 0, rgb pré-multiplicado).
const CAUSTIC_VERTEX = VERTEX;
const CAUSTIC_FRAGMENT = `
precision mediump float;
in vec2 vPos;
uniform float uTime;
uniform vec4 uCaustic; // rgb = cor, a = força (por luz)
uniform float uBed;    // y do leito no cenário atual
const float WATER = ${WATER.toFixed(1)};
float caustic(vec2 p, float t) {
  vec2 i = p;
  float c = 1.0;
  for (int n = 0; n < 3; n++) {
    float tt = t * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.006), p.y / (cos(i.y + tt) / 0.006)));
  }
  c /= 3.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 7.0);
}
void main() {
  float d = vPos.y - WATER;
  float near = (1.0 - smoothstep(0.0, ${CAUSTIC_TOP_H.toFixed(1)}, d)) * smoothstep(0.0, 18.0, d);
  float bed = smoothstep(uBed - 150.0, uBed - 20.0, vPos.y) * (1.0 - smoothstep(uBed + 40.0, uBed + 120.0, vPos.y));
  float k = near * 0.55 + bed * 0.75;
  vec2 p = vec2(vPos.x * 0.011, vPos.y * 0.016 + vPos.x * 0.002);
  float c = caustic(mod(p, 6.2831853) - 250.0, uTime * 0.45);
  vec3 col = uCaustic.rgb * clamp(c, 0.0, 1.0) * k * uCaustic.a * 1.1;
  gl_FragColor = vec4(col, 0.0);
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
  /**
   * textures: { sky, rocks, beach, seabed: { costao, praia }, props: { nome: Texture } } (carregados em main.js).
   * opts.fxTier: qualidade inicial dos efeitos (2 = tudo, 1 = sem cáusticas, 0 = mínimo; ver fxTierFromQuery).
   */
  constructor(textures = {}, { fxTier = 2 } = {}) {
    this.textures = textures;
    this.time = 0;
    this.back = new Container();  // desenhado atrás do jig
    this.front = new Container(); // desenhado na frente do jig
    this.parallaxLayers = [];     // [{ node, factor }] para a câmera
    this.rays = [];
    this.rayGain = 1; // luz do cenário: sol forte, nublado fraco, noite sem raios
    this.particles = [];
    this.fx = new FxPool(160);            // Pacote 3C: bolhas, gotas, anéis, espuma e brilho
    this.governor = new FxGovernor({ start: fxTier });
    this.waterKey = 'golden';
    this.shaderOk = { surface: true, caustics: true }; // vira false se o shader falhar (fallback)

    this.#buildSky();
    this.#buildColumn();
    const far = this.#parallax(this.back, 0.50);
    const mid = this.#parallax(this.back, 0.65);
    this.distantLife = new DistantLifeLayer({ farNode: far, midNode: mid, textures: textures.distant ?? {} });
    this.#buildSeabed();
    this.#buildCaustics();
    this.#buildRays();
    this.#buildParticles(this.back, 90, { size: [1.5, 3], alpha: [0.1, 0.3], factor: 0.85 });
    this.#buildSurface();
    this.#buildParticles(this.front, 40, { size: [3, 5.5], alpha: [0.15, 0.4], factor: 1 });
    this.#buildFx();
    this.#applyTier();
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
    // Pacote 3C: superfície, cáusticas e raios seguem WATER_LOOK da luz (a noite fica com um luar azulado fraco)
    this.waterKey = Object.keys(LIGHT_LOOK).find((k) => LIGHT_LOOK[k] === look) ?? 'golden';
    const wl = waterLook(this.waterKey);
    this.rayGain = Math.max(look.rays, wl.rayFloor);
    for (const r of this.rays) {
      r.sprite.visible = this.rayGain > 0;
      r.sprite.tint = wl.rayColor;
    }
    const c = look.tint;
    if (this.waterShader) {
      const u = this.waterShader.resources.water.uniforms;
      u.uTint = new Float32Array([((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
      u.uLook = new Float32Array([wl.spec, wl.foam, wl.wave, this.governor.tier > 0 ? 1 : 0]);
      u.uGlint = new Float32Array(wl.glint);
    }
    if (this.causticShader) {
      this.causticShader.resources.caustic.uniforms.uCaustic = new Float32Array([...wl.causticColor, wl.caustic]);
      this.caustics.visible = this.#causticsOn();
    }
  }

  #causticsOn() {
    return Boolean(this.caustics) && this.shaderOk.caustics && this.governor.tier >= 2 && waterLook(this.waterKey).caustic > 0.05;
  }

  /** Aplica o tier de qualidade atual (governor) aos efeitos. */
  #applyTier() {
    const tier = this.governor.tier;
    this.fx.max = tier === 0 ? 80 : 160;
    if (this.caustics) this.caustics.visible = this.#causticsOn();
    if (this.waterShader) {
      const u = this.waterShader.resources.water.uniforms;
      const look = u.uLook;
      u.uLook = new Float32Array([look[0], look[1], look[2], tier > 0 ? 1 : 0]);
    }
  }

  /**
   * Fallback seguro (Pacote 3C): confere se os shaders compilam neste aparelho, com o GLSL final que o
   * Pixi gera. Se a superfície falhar, troca por uma faixa estática; se as cáusticas falharem, some com elas.
   * Chamar uma vez depois do app.init (main.js). Retorna { surface, caustics }.
   */
  verifyShaders(renderer) {
    const gl = renderer?.gl;
    const check = (shader) => {
      if (!shader) return false;
      const prog = shader.glProgram;
      return glCompileCheck(gl, prog?.vertex, prog?.fragment).ok;
    };
    this.shaderOk.surface = check(this.waterShader);
    this.shaderOk.caustics = check(this.causticShader);
    if (!this.shaderOk.surface) this.#surfaceFallback();
    if (this.caustics) this.caustics.visible = this.#causticsOn();
    return { ...this.shaderOk };
  }

  #surfaceFallback() {
    if (this.surfaceMesh) this.surfaceMesh.visible = false;
    if (this.surfaceFlat) return;
    const flat = new Graphics()
      .rect(XL - 600, WATER - 2, XR - XL + 1200, 6).fill({ color: 0x19a7b4 })
      .rect(XL - 600, WATER - 2, XR - XL + 1200, 2).fill({ color: 0xdbf7ff, alpha: 0.8 });
    this.surfaceFlat = flat;
    const at = this.surfaceMesh ? this.back.getChildIndex(this.surfaceMesh) + 1 : this.back.children.length;
    this.back.addChildAt(flat, at);
  }

  setScenario(key) {
    this.scenario = key;
    this.shore.visible = key === 'costao';
    this.beach.visible = key === 'praia';
    if (this.seabeds) for (const [k, node] of Object.entries(this.seabeds)) node.visible = k === key;
    if (this.causticShader) this.causticShader.resources.caustic.uniforms.uBed = SEABED.top[key] + 110;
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
    try {
      this.waterShader = Shader.from({
        gl: { vertex: VERTEX, fragment: FRAGMENT },
        resources: {
          water: {
            uTime: { value: 0, type: 'f32' },
            uTint: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
            uLook: { value: new Float32Array([0.85, 0.5, 1, 1]), type: 'vec4<f32>' },
            uGlint: { value: new Float32Array([1, 0.9, 0.7]), type: 'vec3<f32>' },
          },
        },
      });
      this.surfaceMesh = new Mesh({ geometry, shader: this.waterShader });
      this.back.addChild(this.surfaceMesh);
    } catch (err) {
      console.warn('[water] shader da superfície indisponível, usando faixa estática', err);
      this.waterShader = null;
      this.shaderOk.surface = false;
      this.#surfaceFallback();
    }
  }

  /** Duas faixas (sob a superfície e sobre o leito) com o shader de cáusticas; falha = sem cáusticas. */
  #buildCaustics() {
    const x0 = XL - 600;
    const x1 = XR + 600;
    const t0 = WATER;
    const t1 = WATER + CAUSTIC_TOP_H;
    const b0 = Math.min(SEABED.top.costao, SEABED.top.praia) - 60;
    const b1 = YB;
    try {
      const geometry = new MeshGeometry({
        positions: new Float32Array([x0, t0, x1, t0, x1, t1, x0, t1, x0, b0, x1, b0, x1, b1, x0, b1]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]),
      });
      this.causticShader = Shader.from({
        gl: { vertex: CAUSTIC_VERTEX, fragment: CAUSTIC_FRAGMENT },
        resources: {
          caustic: {
            uTime: { value: 0, type: 'f32' },
            uCaustic: { value: new Float32Array([1, 0.85, 0.6, 0.8]), type: 'vec4<f32>' },
            uBed: { value: SEABED.top.costao + 110, type: 'f32' },
          },
        },
      });
      this.caustics = new Mesh({ geometry, shader: this.causticShader });
      this.caustics.blendMode = 'add';
      this.back.addChild(this.caustics);
      this.setScenario(this.scenario ?? 'costao'); // uBed do cenário atual
    } catch (err) {
      console.warn('[water] cáusticas desligadas', err);
      this.causticShader = null;
      this.caustics = null;
      this.shaderOk.caustics = false;
    }
  }

  /** Sprites reaproveitados para o FxPool (um por partícula, mesmo índice): sem Graphics redesenhado por frame. */
  #buildFx() {
    const tex = {
      [FX.DROP]: canvasTexture(16, 16, (ctx) => {
        const g = ctx.createRadialGradient(6, 6, 0, 8, 8, 8);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.7, 'rgba(232,251,255,0.95)');
        g.addColorStop(1, 'rgba(232,251,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 16, 16);
      }),
      [FX.BUBBLE]: canvasTexture(16, 16, (ctx) => {
        ctx.strokeStyle = 'rgba(220,248,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(8, 8, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(5.5, 5.5, 1.6, 0, Math.PI * 2); ctx.fill();
      }),
      [FX.RING]: canvasTexture(64, 64, (ctx) => {
        ctx.strokeStyle = 'rgba(235,252,255,1)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(32, 32, 29, 0, Math.PI * 2); ctx.stroke();
      }),
      [FX.FOAM]: canvasTexture(16, 16, (ctx) => {
        const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        g.addColorStop(0, 'rgba(245,253,255,0.95)');
        g.addColorStop(1, 'rgba(245,253,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 16, 16);
      }),
      [FX.SPARK]: canvasTexture(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.25, 'rgba(255,250,220,0.75)');
        g.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }),
    };
    this.fxTex = tex;
    this.fxLayer = new Container();
    this.fxSprites = this.fx.items.map(() => {
      const s = new Sprite(tex[FX.DROP]);
      s.anchor.set(0.5);
      s.visible = false;
      this.fxLayer.addChild(s);
      return s;
    });
    this.front.addChild(this.fxLayer);
  }

  #drawFx() {
    const { items } = this.fx;
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      const s = this.fxSprites[i];
      if (!p.alive) { s.visible = false; continue; }
      s.visible = true;
      if (s.texture !== this.fxTex[p.kind]) s.texture = this.fxTex[p.kind];
      s.position.set(p.x, p.y);
      s.alpha = p.alpha;
      const d = (p.r * 2) / s.texture.width;
      // anel/espuma na superfície ficam achatados (perspectiva); o anel da fisgada, submerso, é redondo
      const flat = p.kind === FX.FOAM || (p.kind === FX.RING && p.y <= WATER + 4);
      s.scale.set(d, flat ? d * 0.28 : d);
      const blend = p.kind === FX.SPARK ? 'add' : 'normal';
      if (s.blendMode !== blend) s.blendMode = blend;
    }
  }

  /** Respingo na entrada do jig: gotas, anel, espuma e rastro de bolhas. */
  splash(x) {
    jigEntryFx(this.fx, x, WATER);
  }

  /** Ataque do peixe na isca (janela do FISGUE!). */
  strikeFx(x, y) {
    if (y > WATER + 6) strikeFx(this.fx, x, y);
  }

  /** Fisgada: clarão + anel + bolhas no ponto do anzol. */
  hookFx(x, y) {
    hookFx(this.fx, x, Math.max(y, WATER + 8));
  }

  /** Peixe saindo da água no salto. size ~ 1 (peixe médio). */
  fishJump(x, size = 1) {
    jumpFx(this.fx, x, WATER, size);
  }

  /** Peixe caindo de volta (reentrada do salto). */
  fishSplash(x, size = 1) {
    reentryFx(this.fx, x, WATER, size);
  }

  update(dt) {
    this.time += dt;
    if (this.waterShader) this.waterShader.resources.water.uniforms.uTime = this.time;
    if (this.caustics?.visible) this.causticShader.resources.caustic.uniforms.uTime = this.time;
    if (this.governor.update(dt)) {
      console.info(`[water] FPS baixo: efeitos no tier ${this.governor.tier}`);
      this.#applyTier();
    }
    this.distantLife.update(dt);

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

    this.fx.step(dt, WATER, this.time);
    this.#drawFx();
  }
}
