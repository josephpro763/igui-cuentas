// Fábrica de modelos 3D: una escultura entra y salen GLB animado, OBJ, STL, VOX y vistas previas.
import { buildModel } from '../sculpt/sculpt.js';
import { poseAt, resolveAnimation, animationsOf, ANIM_INFO } from '../sculpt/animate.js';
import { bake, triangleCount } from './bake.js';
import { writeGLB } from './glb.js';
import { writeOBJ, writeSTL, voxelize, writeVOX, voxelMesh } from './formats.js';
import { renderSmooth, gather, frameCamera } from '../render/smooth.js';
import { encodePNG } from '../core/png.js';
import { encodeGIF } from '../core/gif.js';
import { linToLab } from '../core/color.js';

export const MODEL_STYLES = { suave: 'superficie lisa y modelada', lowpoly: 'pocas caras planas, estilo papel', voxel: 'cubos, estilo bloques' };
const DETAIL = { boceto: 0.42, baja: 0.5, media: 0.8, alta: 1.05, maxima: 1.4 };

export function makeModel(spec, { style = 'suave', quality = 'media', voxels = 0, animations = null, height = 80 } = {}) {
  if (style === 'voxel') {
    const model = buildModel(spec, { detail: 0.75 }), grain = !voxels && spec.grano && Math.max(...model.bounds.size) / spec.grano < 100 ? spec.grano : 0, vox = voxelize(model, Math.max(8, Math.min(126, voxels || 40)), { cell: grain });
    return { name: spec.name, style, rig: 'objeto', mesh: voxelMesh(vox, spec.name), vox, height, animations: ['idle', 'spin'] };
  }
  const detail = style === 'lowpoly' ? 0.3 : DETAIL[quality] || DETAIL.media, model = buildModel(spec, { detail });
  return { name: spec.name, style, rig: model.rig, mesh: bake(model, { style, budget: { boceto: 16000, baja: 24000, media: 60000, alta: 110000, maxima: 200000 }[quality] || 60000 }), model, spec, height, animations: animations || animationsOf(model.rig) };
}

const BACK = [['#c9d6ff', '#ffe3d3'], ['#ffd9e8', '#fff1cf'], ['#c8f0ea', '#fff0d8'], ['#e3d3ff', '#ffdfe6'], ['#cfe6ff', '#f3f0ff']];
// Telones más hondos para lo blanco, lo pálido y lo transparente, que sobre un papel claro se pierde
const DEEP = [['#5468b4', '#c3b2e4'], ['#3f7c94', '#b3dccf'], ['#7c5ca8', '#e6b3c6'], ['#46609c', '#e0b9b0'], ['#57569e', '#b9c6ee']], paleness = new WeakMap();
function pale(mesh) {
  let r = paleness.get(mesh); if (r !== undefined) return r; const { pos: p, col: c } = mesh; let clear = 0, all = 0;
  for (const g of mesh.groups) {
    const glass = (g.mat?.alpha ?? 1) < 1;
    for (let k = 0; k < g.idx.length; k += 3) {
      const i = g.idx[k] * 3, j = g.idx[k + 1] * 3, l = g.idx[k + 2] * 3, ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2], vx = p[l] - p[i], vy = p[l + 1] - p[i + 1], vz = p[l + 2] - p[i + 2], area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); all += area;
      if (glass) clear += area; else { const lab = linToLab(c[i], c[i + 1], c[i + 2]); if (lab[0] > 0.8 && Math.hypot(lab[1], lab[2]) < 0.07) clear += area; }
    }
  }
  paleness.set(mesh, (r = clear > all * 0.45)); return r;
}
export const backdrop = (name = '', mesh = null) => { const list = mesh && pale(mesh) ? DEEP : BACK; return list[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length]; };

export function renderModel(made, { size = 640, width = size, height = size, yaw = 30, pitch = 16, anim = null, t = 0, background, transparent = false, ss = 2, cam = null, margin = 0.8 } = {}) {
  const pose = anim ? poseAt(made.rig, resolveAnimation(made.rig, anim), t) : null, world = gather([{ mesh: made.mesh, pose }]); let y = Infinity;
  for (let i = 1; i < world.pos.length; i += 3) y = Math.min(y, world.pos[i]);
  return renderSmooth([], { world, cam, width, height, ss, camera: { yaw, pitch, margin }, light: { yaw: yaw - 42, pitch: 50 }, ground: { y: anim && ['fly', 'jump'].includes(anim) ? made.floor ?? y : y }, background: background || backdrop(made.name, made.mesh), transparent });
}
// Vuelta completa en GIF
export function turntable(made, { size = 256, frames = 18, pitch = 14, anim = null } = {}) {
  const base = gather([{ mesh: made.mesh, pose: null }]); let y = Infinity, r = 0, top = -Infinity;
  for (let i = 0; i < base.pos.length; i += 3) { y = Math.min(y, base.pos[i + 1]); top = Math.max(top, base.pos[i + 1]); r = Math.max(r, Math.hypot(base.pos[i], base.pos[i + 2])); }
  const box = Float32Array.from([r, y, 0, -r, y, 0, 0, y, r, 0, y, -r, r * 0.7, top, 0, -r * 0.7, top, 0, 0, top, r * 0.7, 0, top, -r * 0.7]), list = [];
  for (let i = 0; i < frames; i++) {
    const yaw = 28 + (i / frames) * 360, world = anim ? gather([{ mesh: made.mesh, pose: poseAt(made.rig, resolveAnimation(made.rig, anim), (i / frames) * Math.max(1, Math.round((frames * 90) / (ANIM_INFO[anim]?.frames * ANIM_INFO[anim]?.ms || 900)))) }]) : base;
    list.push(renderSmooth([], { world, cam: frameCamera(box, { yaw, pitch, fov: 24, width: size, height: size, margin: 0.84 }), width: size, height: size, ss: size > 200 ? 1 : 2, light: { yaw: yaw - 42, pitch: 50 }, ground: { y }, background: backdrop(made.name, made.mesh), shadowSize: 512 }));
  }
  return list;
}

export function modelFiles(made, { formats = ['glb', 'obj', 'stl'], preview = 640, spin = 0 } = {}) {
  const files = [], add = (id, file, mime, data, extra = {}) => files.push({ id, file, mime, data, ...extra });
  if (preview) add('vista', 'vista.png', 'image/png', encodePNG(renderModel(made, { size: preview })), { main: true });
  if (formats.includes('glb')) add('glb', 'modelo.glb', 'model/gltf-binary', writeGLB(made.mesh, { name: made.name, animations: made.animations }));
  if (formats.includes('obj')) { const { obj, mtl } = writeOBJ(made.mesh); add('obj', 'modelo.obj', 'text/plain', obj); add('mtl', 'modelo.mtl', 'text/plain', mtl); }
  if (formats.includes('stl')) add('stl', 'modelo.stl', 'model/stl', writeSTL(made.mesh, { height: made.height }));
  if (formats.includes('vox') || made.vox) add('vox', 'modelo.vox', 'application/octet-stream', writeVOX(made.vox || voxelize(made.model, 48)));
  if (spin) add('giro', 'giro.gif', 'image/gif', encodeGIF(turntable(made, { frames: spin }), { delay: 80 }));
  return files;
}
export { triangleCount };
