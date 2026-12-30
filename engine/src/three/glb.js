// Escritor de GLB (glTF 2.0 binario) con esqueleto, pesos, colores por vértice y animaciones.
import { quat, v3 } from '../core/math.js';
import { poseAt, animationsOf, resolveAnimation, ANIM_INFO } from '../sculpt/animate.js';

const FLOAT = 5126, U8 = 5121, U16 = 5123, U32 = 5125;

export function writeGLB(mesh, { animations = null, name = mesh.name || 'igui' } = {}) {
  const views = [], accessors = [], chunks = [];
  let size = 0;
  const view = (typed, target, stride) => {
    const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (buf.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: size, byteLength: buf.length, ...(target ? { target } : {}), ...(stride ? { byteStride: stride } : {}) });
    chunks.push(buf, Buffer.alloc(pad)); size += buf.length + pad;
    return views.length - 1;
  };
  const accessor = (typed, type, componentType, count, extra = {}, target) => { accessors.push({ bufferView: view(typed, target), componentType, count, type, ...extra }); return accessors.length - 1; };
  const range = (a, k) => { const min = Array(k).fill(Infinity), max = Array(k).fill(-Infinity); for (let i = 0; i < a.length; i++) { const j = i % k; if (a[i] < min[j]) min[j] = a[i]; if (a[i] > max[j]) max[j] = a[i]; } return { min, max }; };

  const n = mesh.pos.length / 3, skinned = mesh.bones.length > 1;
  const color = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) color[i * 4 + k] = Math.round(Math.min(1, Math.max(0, mesh.col[i * 3 + k])) * 65535); color[i * 4 + 3] = 65535; }
  const attributes = { POSITION: accessor(mesh.pos, 'VEC3', FLOAT, n, range(mesh.pos, 3), 34962), NORMAL: accessor(mesh.nor, 'VEC3', FLOAT, n, {}, 34962), COLOR_0: accessor(color, 'VEC4', U16, n, { normalized: true }, 34962) };
  if (skinned) {
    attributes.JOINTS_0 = accessor(mesh.joints, 'VEC4', U8, n, {}, 34962);
    // Los pesos deben sumar exactamente 1 tras pasar a 32 bits
    const w = new Float32Array(mesh.weights); for (let i = 0; i < n; i++) { const s = w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3] || 1; for (let k = 0; k < 4; k++) w[i * 4 + k] /= s; }
    attributes.WEIGHTS_0 = accessor(w, 'VEC4', FLOAT, n, {}, 34962);
  }
  const materials = [], primitives = mesh.groups.map((g, i) => {
    const m = { name: `acabado_${i + 1}`, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, g.mat.alpha], metallicFactor: g.mat.metal, roughnessFactor: g.mat.rough }, doubleSided: g.mat.alpha < 1 };
    if (g.mat.alpha < 1) m.alphaMode = 'BLEND';
    if (g.mat.emit) { m.emissiveFactor = g.mat.emit.map((v) => v * v); if (g.mat.power > 1) m.extensions = { KHR_materials_emissive_strength: { emissiveStrength: g.mat.power } }; }
    materials.push(m);
    const idx = n > 65535 ? Uint32Array.from(g.idx) : Uint16Array.from(g.idx);
    return { attributes, indices: accessor(idx, 'SCALAR', n > 65535 ? U32 : U16, idx.length, {}, 34963), material: i };
  });

  const nodes = [], skins = [], scene = [];
  mesh.bones.forEach((b, i) => { const p = b.pi >= 0 ? mesh.bones[b.pi] : null; nodes.push({ name: b.name, translation: p ? v3.sub(b.at, p.at) : [...b.at] }); if (p) (nodes[b.pi].children ||= []).push(i); });
  scene.push(0);
  if (skinned) {
    const inverse = new Float32Array(mesh.bones.length * 16);
    mesh.bones.forEach((b, i) => inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
    skins.push({ name: 'esqueleto', inverseBindMatrices: accessor(inverse, 'MAT4', FLOAT, mesh.bones.length), joints: mesh.bones.map((_, i) => i), skeleton: 0 });
    nodes.push({ name, mesh: 0, skin: 0 }); scene.push(nodes.length - 1);
  } else { nodes[0].name = name; nodes[0].mesh = 0; }

  const clips = [], names = animations || animationsOf(mesh.rig);
  const done = new Set();
  for (const wanted of names) {
    const anim = resolveAnimation(mesh.rig, wanted); if (done.has(anim)) continue; done.add(anim);
    const info = ANIM_INFO[anim] || { frames: 8, ms: 100 }, F = Math.max(12, info.frames * 2), dur = (info.frames * info.ms) / 1000;
    const poses = Array.from({ length: F + 1 }, (_, i) => (i === F && anim !== 'spin' && !/vehiculo/.test(mesh.rig) ? poseAt(mesh.rig, anim, 0) : poseAt(mesh.rig, anim, Math.min(0.999999, i / F))));
    const time = Float32Array.from({ length: F + 1 }, (_, i) => (i / F) * dur);
    let input = -1; const samplers = [], channels = [];
    mesh.bones.forEach((b, i) => {
      const tr = poses.map((p) => p[b.name] || {});
      const add = (path, k, value) => {
        if (input < 0) input = accessor(time, 'SCALAR', FLOAT, F + 1, { min: [0], max: [time[F]] });
        samplers.push({ input, output: accessor(value, k === 4 ? 'VEC4' : 'VEC3', FLOAT, F + 1), interpolation: 'LINEAR' });
        channels.push({ sampler: samplers.length - 1, target: { node: i, path } });
      };
      if (tr.some((p) => p.r && p.r.some((v) => Math.abs(v) > 1e-4))) {
        const v = new Float32Array((F + 1) * 4); let last = null;
        tr.forEach((p, j) => { let q = quat.euler(...(p.r || [0, 0, 0])); if (last && q[0] * last[0] + q[1] * last[1] + q[2] * last[2] + q[3] * last[3] < 0) q = q.map((x) => -x); last = q; v.set(q, j * 4); });
        add('rotation', 4, v);
      }
      if (tr.some((p) => p.t && p.t.some((v) => Math.abs(v) > 1e-5))) { const v = new Float32Array((F + 1) * 3), base = nodes[i].translation; tr.forEach((p, j) => v.set(v3.add(base, p.t || [0, 0, 0]), j * 3)); add('translation', 3, v); }
      if (tr.some((p) => p.s && p.s.some((v) => Math.abs(v - 1) > 1e-5))) { const v = new Float32Array((F + 1) * 3); tr.forEach((p, j) => v.set(p.s || [1, 1, 1], j * 3)); add('scale', 3, v); }
    });
    if (channels.length) clips.push({ name: anim, samplers, channels });
  }

  const gltf = {
    asset: { version: '2.0', generator: 'Igui' }, scene: 0, scenes: [{ name, nodes: scene }], nodes,
    meshes: [{ name, primitives }], materials, accessors, bufferViews: views, buffers: [{ byteLength: size }],
    ...(skins.length ? { skins } : {}), ...(clips.length ? { animations: clips } : {}),
    ...(materials.some((m) => m.extensions) ? { extensionsUsed: ['KHR_materials_emissive_strength'] } : {}),
  };
  let json = Buffer.from(JSON.stringify(gltf)); if (json.length % 4) json = Buffer.concat([json, Buffer.alloc(4 - (json.length % 4), 0x20)]);
  const bin = Buffer.concat(chunks), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  h1.writeUInt32LE(json.length, 0); h1.write('JSON', 4); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
  return Buffer.concat([head, h1, json, h2, bin]);
}

// Lector mínimo: comprueba la estructura y devuelve el JSON y el binario
export function readGLB(buf) {
  if (buf.toString('latin1', 0, 4) !== 'glTF' || buf.readUInt32LE(4) !== 2) throw new Error('No es un GLB 2.0');
  if (buf.readUInt32LE(8) !== buf.length) throw new Error('La longitud del GLB no coincide');
  const n = buf.readUInt32LE(12), json = JSON.parse(buf.toString('utf8', 20, 20 + n)), bin = buf.subarray(20 + n + 8);
  if (bin.length !== json.buffers[0].byteLength) throw new Error('El bloque binario del GLB no coincide');
  return { json, bin };
}
