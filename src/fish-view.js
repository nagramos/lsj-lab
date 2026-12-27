// Peixe na tela (PixiJS): malha deformável com a virada contínua de fish-turn.js e a vida de fish-anim.js.
// Usado pelo jogo (main.js) e pelo modo de teste (fish-lab.js).

import { SPECIES, HOOK_TYPES } from './fish-ai.js';
import { FishAnim, SPECIES_WAVE, FISH_DEFORM, bendSpine, bodyArt, fitPose, poseFor, poseFade, spinePoint, turnView } from './fish-anim.js';
import { bodyRound, turnProfile } from './fish-turn.js';

const { Container, MeshPlane, Sprite } = globalThis.PIXI;
const MESH_COLS = 24; // divisões ao longo do corpo (a virada dobra o corpo: precisa de mais que a ondulação)
const MESH_ROWS = 7; // altura: o volume do corpo arredonda a dobra da virada
// ?flat desliga a deformação e volta a usar só a imagem de nado.
const DEFORM = FISH_DEFORM && !new URLSearchParams(location.search).has('flat');

/**
 * Camadas do peixe, de trás para a frente: desenho anterior (só enquanto a boca abre ou fecha), desenho atual e
 * vista front/back (só no meio da virada). Se o MeshPlane falhar, cai para Sprite (só imagem).
 */
export function createFishView(species, fishTextures, poseTextures = {}) {
  const container = new Container();
  const tex = fishTextures[species] || fishTextures.xareu;
  const baseScale = (SPECIES[species]?.len || 64) / tex.width; // comprimento em px (fish-ai.js)
  container.fishAnim = null;

  if (DEFORM && MeshPlane) {
    const cols = species === 'sardinha' ? 12 : MESH_COLS;
    try {
      const make = () => {
        const mesh = new MeshPlane({ texture: tex, verticesX: cols, verticesY: MESH_ROWS });
        mesh.scale.set(baseScale);
        orderColumns(mesh, cols, true);
        container.addChild(mesh);
        return mesh;
      };
      const old = make();
      old.visible = false;
      const mesh = make();
      const cover = new Sprite(tex);
      cover.anchor.set(0.5);
      cover.visible = false;
      container.addChild(cover);
      container.fishAnim = {
        anim: new FishAnim(Math.random() * 6, SPECIES_WAVE[species] ?? 1),
        mesh, old, cover, cols, baseScale, swim: tex, poses: poseTextures[species] || {},
        shown: tex, pose: 'swim', fadeT: Infinity, profile: { x: [], k: [], bulge: [] }, headLast: true, dy: [], spine: { x: [], y: [], nx: [], ny: [] },
      };
      return container;
    } catch (err) {
      console.warn('MeshPlane indisponível; peixe usa só a imagem', err);
      container.removeChildren();
    }
  }
  const sprite = new Sprite(tex);
  sprite.anchor.set(0.5, 0.5);
  sprite.scale.set(baseScale);
  container.addChild(sprite);
  return container;
}

/** Ordem de desenho ao longo do corpo: a parte mais perto da câmera por último (cabeça ou cauda). */
function orderColumns(mesh, cols, headLast) {
  const buf = mesh.geometry.indexBuffer;
  const d = buf.data;
  let n = 0;
  for (let c = 0; c < cols - 1; c++) {
    for (let j = 0; j < MESH_ROWS - 1; j++) {
      const i = (headLast ? c : cols - 2 - c) + j * cols;
      d[n++] = i; d[n++] = i + 1; d[n++] = i + cols;
      d[n++] = i + 1; d[n++] = i + cols + 1; d[n++] = i + cols;
    }
  }
  buf.update();
}

function shapeMesh(fa, mesh, tex) {
  const { w, h } = fitPose(tex.width, tex.height, fa.swim.width);
  const { cols, profile: p, spine: s } = fa;
  const { sx, sy } = fa.anim.stretch(); // A7: estiramento no bote (em volta do centro)
  const buf = mesh.geometry.getBuffer('aPosition');
  const data = buf.data;
  let n = 0;
  for (let j = 0; j < MESH_ROWS; j++) {
    const v = j / (MESH_ROWS - 1) - 0.5;
    const round = bodyRound(v);
    for (let i = 0; i < cols; i++) {
      const down = v * sy * h * p.k[i];
      data[n++] = (s.x[i] + p.bulge[i] * round) * sx * w + down * s.nx[i];
      data[n++] = s.y[i] * w + down * s.ny[i];
    }
  }
  buf.update();
}

/** Aplica pose, virada e deformação de um frame ao peixe. */
export function animateFishView(view, f, dt) {
  const fa = view.fishAnim;
  const face = f.face ?? (f.flipX ? -1 : 1);
  if (!fa) { // só imagem: espelha
    const s = view.children[0];
    s.scale.x = Math.abs(s.scale.x) * (face < 0 ? -1 : 1);
    return 'swim';
  }
  const pose = poseFor(f);
  const art = bodyArt(pose, fa.poses);
  fa.anim.update(dt, pose, { hooked: f.hooked, speed: f.speed, state: f.state, raiding: f.raiding, vy: f.vy, running: f.running, dashing: f.dashing });

  const tex = art || fa.swim;
  if (fa.shown !== tex) { // a boca abre ou fecha: o antigo fica por baixo até o novo cobrir
    fa.old.texture = fa.shown;
    fa.mesh.texture = tex;
    fa.shown = tex;
    fa.fadePose = pose;
    fa.fadeT = 0;
  } else fa.fadeT += dt;
  const [aNew, aOld] = poseFade(fa.fadePose ?? pose, fa.fadeT);

  const p = turnProfile(face, fa.cols, f.turnBack, fa.profile);
  for (let i = 0; i < fa.cols; i++) fa.dy[i] = fa.anim.offset(i / (fa.cols - 1) - 0.5);
  bendSpine(fa.dy, p.x, fa.cols, fa.spine);
  const headLast = !f.turnBack;
  if (fa.headLast !== headLast) {
    orderColumns(fa.mesh, fa.cols, headLast);
    orderColumns(fa.old, fa.cols, headLast);
    fa.headLast = headLast;
  }

  const which = p.front > 0 ? turnView(f.turnBack, fa.poses) : null;
  const side = which ? Math.min(1, (1 - p.front) * 3) : 1; // a vista cobre antes de o lado sumir
  fa.mesh.alpha = aNew * side;
  fa.mesh.visible = fa.mesh.alpha > 0;
  fa.old.alpha = aOld * side;
  fa.old.visible = fa.old.alpha > 0;
  if (fa.mesh.visible) shapeMesh(fa, fa.mesh, tex);
  if (fa.old.visible) shapeMesh(fa, fa.old, fa.old.texture);

  fa.cover.visible = Boolean(which);
  if (which) {
    const t = fa.poses[which];
    if (fa.cover.texture !== t) fa.cover.texture = t;
    const { h } = fitPose(t.width, t.height, fa.swim.width, fa.swim.height, which);
    fa.cover.scale.set((h / t.height) * fa.baseScale);
    fa.cover.x = ((p.min + p.max) / 2) * fa.swim.width * fa.baseScale;
    fa.cover.alpha = Math.min(1, p.front * 2.5);
  }
  return pose;
}

/** Onde o anzol está preso no corpo como ele foi desenhado (dobra, estiramento e virada), no mundo; null sem malha. */
export function drawnHook(view, f, type = 'mouth') {
  const fa = view?.fishAnim;
  if (!fa || fa.spine.x.length === 0) return null;
  const h = HOOK_TYPES[type] || HOOK_TYPES.mouth;
  const p = spinePoint(fa.spine, fa.cols, h.x, h.y);
  const L = fa.swim.width * fa.baseScale * view.scale.x;
  const x = p.x * fa.anim.stretch().sx * L;
  const y = p.y * L;
  const c = Math.cos(view.rotation);
  const s = Math.sin(view.rotation);
  return { x: f.x + x * c - y * s, y: f.y + x * s + y * c };
}
