// Cenário: céu, costa distante, coluna d'água, god rays, partículas,
// superfície com shader (um único quad, sem render-to-texture) e respingo.

import { WORLD } from './camera.js';

const { Container, Sprite, Texture, Graphics, Mesh, MeshGeometry, Shader } = globalThis.PIXI;

const { width: W, height: H, waterY: WATER } = WORLD;
const SURFACE_TOP = WATER - 24;
const SURFACE_BOTTOM = WATER + 100;
const COLUMN_TOP = WATER + 12;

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
  vec3 color = vec3(0.063, 0.455, 0.565);                // = topo da coluna

  // reflexo: faixas horizontais cintilantes logo abaixo da superfície
  float band = sin(x * 0.055 + sin(depth * 0.21 - uTime * 2.0) * 2.4 + uTime)
             * sin(x * 0.013 - uTime * 0.7);
  float glint = smoothstep(0.45, 0.95, band) * exp(-max(depth, 0.0) / 22.0);
  color += vec3(0.50, 0.72, 0.75) * glint * 0.55;

  float crest = 1.0 - smoothstep(0.0, 3.5, abs(depth - 1.5));
  color = mix(color, vec3(0.86, 0.97, 1.0), crest * 0.85);

  float alpha = inside * max(body, glint * 0.5);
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

function band(texture, y, height) {
  const sprite = new Sprite(texture);
  sprite.position.set(0, y);
  sprite.setSize(W, height);
  return sprite;
}

const rand = (min, max) => min + Math.random() * (max - min);

export class WaterScene {
  constructor() {
    this.time = 0;
    this.back = new Container();  // desenhado atrás do jig
    this.front = new Container(); // desenhado na frente do jig
    this.parallaxLayers = [];     // [{ node, factor }] para a câmera
    this.rays = [];
    this.particles = [];
    this.drops = [];

    this.#buildSky();
    this.#buildColumn();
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
    const sky = verticalGradient([[0, '#2f6fb4'], [0.65, '#86c5e8'], [1, '#ffd9a8']]);
    this.back.addChild(band(sky, 0, WATER + 20));

    const sun = this.#parallax(this.back, 0.2);
    sun.addChild(new Graphics()
      .circle(1380, 190, 90).fill({ color: 0xfff1c2, alpha: 0.18 })
      .circle(1380, 190, 46).fill(0xfff4cf));

    const coast = this.#parallax(this.back, 0.45);
    coast.addChild(new Graphics()
      .poly([620, 380, 780, 318, 900, 340, 1040, 292, 1210, 352, 1330, 380]).fill(0x5d8fa8)
      .poly([1420, 380, 1560, 326, 1700, 300, 1830, 334, 1920, 320, 1920, 380]).fill(0x45758f));
  }

  #buildColumn() {
    const water = verticalGradient([
      [0, '#107490'], [0.3, '#0a4a6b'], [0.7, '#052340'], [1, '#020c1c'],
    ]);
    this.back.addChild(band(water, COLUMN_TOP, H - COLUMN_TOP));

    const bottom = new Graphics().moveTo(0, H).lineTo(0, 1050);
    for (let x = 0; x <= W; x += 160) bottom.lineTo(x, 1048 + Math.sin(x * 0.011) * 12);
    this.back.addChild(bottom.lineTo(W, H).closePath().fill(0x14202b));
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
      p.position.set(rand(0, W), rand(WATER + 30, H - 20));
      p.setSize(rand(...size) * 2);
      p.alpha = rand(...alpha);
      p.tint = 0xcdeeff;
      layer.addChild(p);
      this.particles.push({ sprite: p, vx: rand(4, 18) * factor, phase: rand(0, 6.28) });
    }
  }

  #buildSurface() {
    const geometry = new MeshGeometry({
      positions: new Float32Array([0, SURFACE_TOP, W, SURFACE_TOP, W, SURFACE_BOTTOM, 0, SURFACE_BOTTOM]),
      uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    });
    this.waterShader = Shader.from({
      gl: { vertex: VERTEX, fragment: FRAGMENT },
      resources: { water: { uTime: { value: 0, type: 'f32' } } },
    });
    this.back.addChild(new Mesh({ geometry, shader: this.waterShader }));
  }

  /** Respingo na entrada do jig. */
  splash(x) {
    for (let i = 0; i < 14; i++) {
      this.drops.push({ x, y: WATER, vx: rand(-120, 120), vy: rand(-330, -110), r: rand(2, 4.5) });
    }
  }

  update(dt) {
    this.time += dt;
    this.waterShader.resources.water.uniforms.uTime = this.time;

    for (const ray of this.rays) {
      const wave = Math.sin(this.time * ray.speed + ray.phase);
      ray.sprite.alpha = ray.alpha * (0.65 + 0.35 * wave);
      ray.sprite.x = ray.x + wave * 18;
      ray.sprite.skew.x = -0.18 + wave * 0.03;
    }

    for (const p of this.particles) {
      const s = p.sprite;
      s.x += p.vx * dt;
      s.y += Math.sin(this.time * 0.9 + p.phase) * 7 * dt;
      if (s.x > W) s.x -= W;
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
  }
}
