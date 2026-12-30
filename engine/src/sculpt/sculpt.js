// El escultor. `Sculpt` describe una figura con piezas (JSON puro, se puede guardar y enseñar)
// y `buildModel` la convierte en una malla con huesos, materiales, ojos y puntos de enganche.
import { quat, v3, m4, TAU } from '../core/math.js';
import { Field } from './field.js';
import * as shapes from './shapes.js';
import { material } from './materials.js';

export const SOFT = new Set(['ball', 'limb', 'box', 'cyl', 'torus', 'poly']);
export const FLAG_EYE = 1, FLAG_LINE = 2;

export class Sculpt {
  constructor(name, { rig = 'objeto', res = 60 } = {}) {
    this.name = name; this.rig = rig; this.res = res;
    this.materials = {}; this.bones = [{ name: 'root', parent: null, at: [0, 0, 0] }];
    this.parts = []; this.eyes = []; this.lines = []; this.anchors = {}; this.groups = {}; this.lights = [];
    this.ctx = {};
  }
  mat(name, def) { this.materials[name] = typeof def === 'string' ? { base: def, ...(def.startsWith('#') ? { base: undefined, color: def } : {}) } : { ...def }; return this; }
  bone(name, parent, at) { this.bones.push({ name, parent: parent || 'root', at }); return this; }
  // Hueso doble: `nombre.L` y `nombre.R`
  bones2(name, parent, at) {
    const p = (side) => (this.bones.some((b) => b.name === parent + side) ? parent + side : parent);
    this.bone(name + '.L', p('.L'), at); return this.bone(name + '.R', p('.R'), [-at[0], at[1], at[2]]);
  }
  // Valores por defecto para las piezas siguientes: { group, blend, bone, mirror }
  set(ctx) { this.ctx = { ...this.ctx, ...ctx }; return this; }
  soft(group, blend = 0.08, extra = {}) { this.ctx = { ...this.ctx, group, blend }; if (Object.keys(extra).length) this.groups[group] = extra; return this; }
  hard() { this.ctx = { ...this.ctx, group: undefined }; return this; }

  add(part) {
    const p = { ...this.ctx, ...part };
    const both = p.mirror; delete p.mirror;
    for (const k of Object.keys(p)) if (p[k] === undefined) delete p[k];
    if (p.group === null) delete p.group;
    if (both) this.parts.push(p, mirrorPart(p)); else this.parts.push(p);
    return this;
  }
  ball(at, size, mat, o) { return this.add({ shape: 'ball', at, size, mat, ...o }); }
  limb(path, mat, o) { return this.add({ shape: 'limb', path, mat, ...o }); }
  box(at, size, mat, o) { return this.add({ shape: 'box', at, size, mat, ...o }); }
  cyl(at, r, h, mat, o) { return this.add({ shape: 'cyl', at, r, h, mat, ...o }); }
  torus(at, r, tube, mat, o) { return this.add({ shape: 'torus', at, r, tube, mat, ...o }); }
  poly(at, outline, depth, mat, o) { return this.add({ shape: 'poly', at, outline, depth, mat, ...o }); }
  cone(at, r, h, mat, o) { return this.add({ shape: 'cone', at, r, h, mat, ...o, group: null }); }
  lathe(at, profile, mat, o) { return this.add({ shape: 'lathe', at, profile, mat, ...o, group: null }); }
  extrude(at, outline, depth, mat, o) { return this.add({ shape: 'extrude', at, outline, depth, mat, ...o, group: null }); }
  tube(path, mat, o) { return this.add({ shape: 'tube', path, mat, ...o, group: null }); }
  leaf(at, length, width, mat, o) { return this.add({ shape: 'leaf', at, length, width, mat, ...o, group: null }); }
  rock(at, size, mat, o) { return this.add({ shape: 'rock', at, size, mat, ...o, group: null }); }
  crystal(at, r, h, mat, o) { return this.add({ shape: 'crystal', at, r, h, mat, ...o, group: null }); }
  gem(at, r, h, mat, o) { return this.add({ shape: 'gem', at, r, h, mat, ...o, group: null }); }
  mesh(data, mat, o) { return this.add({ shape: 'mesh', at: [0, 0, 0], ...data, mat, ...o, group: null }); }
  cut(shape, args, mat) { return this.add({ shape, ...args, mat, op: 'cut' }); }
  paint(shape, args, mat) { return this.add({ shape, ...args, mat, op: 'paint' }); }
  // Otra figura completa como pieza
  use(spec, o) { return this.add({ shape: 'use', at: [0, 0, 0], ...o, spec: spec.toJSON ? spec.toJSON() : spec, group: null }); }

  // Ojos: en 3D son esferas brillantes; en pixel art, un dibujo hecho a medida del tamaño
  eye(at, r, o = {}) {
    const { mirror, ...e } = { mirror: this.ctx.mirror, bone: this.ctx.bone, style: 'dot', dir: [0, 0, 1], ...o, at, r };
    if (mirror) this.eyes.push(e, { ...e, at: [-at[0], at[1], at[2]], dir: [-e.dir[0], e.dir[1], e.dir[2]], bone: swap(e.bone), side: 'R' });
    else this.eyes.push(e);
    return this;
  }
  // Trazo fino (boca, bigotes, cuerda): tubo en 3D, línea de un píxel en pixel art
  line(path, r, mat, o = {}) {
    const { mirror, ...l } = { mirror: this.ctx.mirror, bone: this.ctx.bone, ...o, path, r, mat };
    this.lines.push(l);
    if (mirror) this.lines.push({ ...l, path: path.map(([x, y, z]) => [-x, y, z]), bone: swap(l.bone) });
    return this;
  }
  anchor(name, at, o = {}) { this.anchors[name] = { at, bone: this.ctx.bone || 'root', size: 1, rot: [0, 0, 0], ...o }; return this; }
  light(at, color, power = 1, o = {}) { this.lights.push({ at, color, power, bone: this.ctx.bone, ...o }); return this; }

  toJSON() {
    const { name, rig, res, materials, bones, parts, eyes, lines, anchors, groups, lights, extra } = this;
    return { name, rig, res, materials, bones, parts, eyes, lines, anchors, groups, lights, ...(extra ? { extra } : {}) };
  }
}

const swap = (b) => (typeof b === 'string' ? b.replace(/\.L$/, '.#').replace(/\.R$/, '.L').replace(/\.#$/, '.R') : b);
function mirrorPart(p) {
  const q = { ...p, bone: swap(p.bone) };
  if (p.bones) q.bones = p.bones.map(swap);
  if (p.at) q.at = [-p.at[0], p.at[1], p.at[2]];
  if (p.rot) q.rot = [p.rot[0], -p.rot[1], -p.rot[2]];
  if (p.path) q.path = p.path.map((v) => [-v[0], ...v.slice(1)]);
  if (p.outline) q.outline = p.outline.map(([x, y]) => [-x, y]).reverse();
  if (p.shape === 'mesh') { q.p = p.p.map((v, i) => (i % 3 ? v : -v)); q.n = p.n.map((v, i) => (i % 3 ? v : -v)); q.i = p.i.slice().reverse(); }
  if (p.shape === 'use') q.flip = !p.flip;
  if (q.twist) q.twist = -q.twist;
  return q;
}

// ---------------------------------------------------------------- malla

export function buildModel(spec, { detail = 1, library = null, depth = 0 } = {}) {
  if (spec.toJSON) spec = spec.toJSON();
  if (depth > 6) throw new Error('Figuras anidadas demasiadas veces');
  const matNames = Object.keys(spec.materials || {});
  const materials = matNames.map((n) => material(spec.materials[n]));
  const matIds = new Map(matNames.map((n, i) => [n, i]));
  const matIndex = (name) => {
    if (name === undefined || name === null) name = matNames[0] || 'base';
    const key = typeof name === 'object' ? JSON.stringify(name) : name;
    if (!matIds.has(key)) { matIds.set(key, materials.length); materials.push(material(name)); } // color, preset o material suelto
    return matIds.get(key);
  };
  const bones = (spec.bones?.length ? spec.bones : [{ name: 'root', parent: null, at: [0, 0, 0] }]).map((b) => ({ ...b }));
  if (bones[0].name !== 'root') bones.unshift({ name: 'root', parent: null, at: [0, 0, 0] });
  const boneIndex = (name) => { const i = name ? bones.findIndex((b) => b.name === name) : 0; return i < 0 ? 0 : i; };
  bones.forEach((b, i) => { b.pi = i === 0 ? -1 : Math.min(i - 1, boneIndex(b.parent || 'root')); });

  const M = { rest: [], loc: [], nor: [], jnt: [], wgt: [], idx: [], triPart: [], triMat: [], triField: [], triFlag: [] };
  const fields = [];
  let partId = 0;
  const emit = (s, { at = [0, 0, 0], q = null, scale = 1, mat, bone = 0, flag = 0, weights = null, field = -1, triMats = null, mixed = null }) => {
    const base = M.rest.length / 3, n = s.p.length / 3, sc = Array.isArray(scale) ? scale : [scale, scale, scale];
    for (let i = 0; i < n; i++) {
      const l = [s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]];
      let p = v3.scale(l, sc), nn = v3.norm([s.n[i * 3] / sc[0], s.n[i * 3 + 1] / sc[1], s.n[i * 3 + 2] / sc[2]]);
      if (q) { p = quat.rotate(q, p); nn = quat.rotate(q, nn); }
      p = v3.add(p, at);
      M.rest.push(p[0], p[1], p[2]); M.nor.push(nn[0], nn[1], nn[2]);
      if (field >= 0) M.loc.push(l[0], l[1], l[2]); else M.loc.push(p[0], p[1], p[2]);
      const w = weights && weights[i];
      if (w && w.length) for (let k = 0; k < 4; k++) { M.jnt.push(w[k] ? w[k][0] : 0); M.wgt.push(w[k] ? w[k][1] : 0); }
      else { M.jnt.push(bone, 0, 0, 0); M.wgt.push(1, 0, 0, 0); }
    }
    const flip = sc[0] * sc[1] * sc[2] < 0;
    for (let t = 0; t < s.i.length; t += 3) {
      M.idx.push(base + s.i[t], base + s.i[t + (flip ? 2 : 1)], base + s.i[t + (flip ? 1 : 2)]);
      M.triPart.push(partId); M.triMat.push(triMats ? triMats[t / 3] : mat); M.triField.push(mixed && mixed[t / 3] ? field : -1); M.triFlag.push(flag);
    }
    partId++;
  };

  // 1) Grupos blandos
  const groups = new Map();
  for (const p of spec.parts || []) if (p.group && SOFT.has(p.shape)) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group).push(p);
  }
  const compiled = [...groups].map(([name, parts]) => {
    const g = spec.groups?.[name] || {};
    const field = Field.compile(parts, { matIndex, boneIndex, noise: g.noise ? { amp: g.noise[0], freq: g.noise[1], seed: g.noise[2] } : null });
    const b = field.bounds();
    return { parts, g, field, size: Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) };
  });
  const whole = Math.max(0, ...compiled.map((c) => c.size));
  for (const { parts, g, field, size } of compiled) {
    // Un grupo pequeño no necesita tantas celdas como el cuerpo entero
    const cells = g.res || (spec.res || 60) * Math.max(0.5, Math.min(1, 1.08 * Math.sqrt(size / whole)));
    let s = field.mesh(Math.max(14, Math.round(cells * detail)), { skin: true });
    if (!s.i.length) continue;
    if (g.flat) s = facet(s);
    // Un triángulo «mixto» cruza la frontera entre dos materiales: ahí el color se mira punto a punto
    const triMats = new Array(s.i.length / 3), mixed = new Array(triMats.length);
    for (let t = 0; t < triMats.length; t++) {
      const [a, b, c] = [s.i[t * 3], s.i[t * 3 + 1], s.i[t * 3 + 2]];
      mixed[t] = s.mats[a] !== s.mats[b] || s.mats[b] !== s.mats[c];
      triMats[t] = !mixed[t] ? s.mats[a] : field.material((s.p[a * 3] + s.p[b * 3] + s.p[c * 3]) / 3, (s.p[a * 3 + 1] + s.p[b * 3 + 1] + s.p[c * 3 + 1]) / 3, (s.p[a * 3 + 2] + s.p[b * 3 + 2] + s.p[c * 3 + 2]) / 3);
    }
    fields.push(field);
    emit(s, { field: fields.length - 1, triMats, mixed, bone: boneIndex(parts[0].bone), weights: s.bones });
  }
  // 2) Piezas duras y figuras anidadas
  const seg = (r, min = 8, max = 40) => Math.round(Math.max(min, Math.min(max, (10 + 26 * Math.sqrt(Math.max(r, 0.01))) * Math.sqrt(detail))));
  const nested = [];
  for (const p of spec.parts || []) {
    if (p.group && SOFT.has(p.shape)) continue;
    if (p.op === 'cut' || p.op === 'paint') continue; // solo tienen sentido dentro de un grupo
    const q = p.rot ? quat.euler(...p.rot) : null;
    const o = { at: p.at || [0, 0, 0], q, scale: p.scale ?? 1, mat: p.shape === 'use' ? 0 : matIndex(p.mat), bone: boneIndex(p.bone) };
    let s;
    switch (p.shape) {
      case 'ball': { const r = typeof p.size === 'number' ? [p.size, p.size, p.size] : p.size; s = shapes.ball(r, p.seg || seg(Math.max(...r))); break; }
      case 'box': s = shapes.box(p.size, p.round ?? 0.03, detail < 0.6 ? 1 : 2); break;
      case 'cyl': s = shapes.cylinder(p.r, p.r2 ?? p.r, p.h, p.round ?? 0.02, p.seg || seg(Math.max(p.r, p.r2 ?? p.r)), p.flat); break;
      case 'cone': s = shapes.lathe([[0, 0], [p.r, 0], [p.r * 0.5, p.h * 0.5], [p.tip ?? 0.0, p.h], [0, p.h]], p.seg || seg(p.r), { flat: p.flat }); break;
      case 'torus': s = shapes.torus(p.r, p.tube, p.seg || seg(p.r, 16), Math.max(6, Math.round(seg(p.tube) * 0.7)), p.arc ?? 360, p.squash ?? 1); break;
      case 'lathe': s = shapes.lathe(p.profile, p.seg || seg(Math.max(...p.profile.map((k) => k[0]))), { flat: p.flat, crease: p.crease, squash: p.squash, round: detail > 0.72 ? 4 : detail > 0.5 ? 2 : 0 }); break;
      case 'poly': case 'extrude': s = shapes.extrude(p.outline, p.depth, { bevel: p.bevel ?? 0, bend: p.bend ?? 0, crease: p.crease }); break;
      case 'limb': case 'tube': s = shapes.tube(p.path, { section: p.section, seg: p.seg || seg(Math.max(...p.path.map((k) => k[3] ?? 0.05)), 6, 24), twist: p.twist, smooth: p.smooth ?? true, up: p.up, steps: p.steps }); break;
      case 'leaf': s = shapes.leaf(p.length, p.width, p); break;
      case 'rock': s = shapes.rock(typeof p.size === 'number' ? [p.size, p.size, p.size] : p.size, p.seed ?? 1, { detail: p.detail ?? 2, rough: p.rough }); break;
      case 'crystal': s = shapes.crystal(p.r, p.h, p.sides ?? 6, p.tip ?? 0.35, p.seed ?? 0); break;
      case 'gem': s = shapes.gem(p.r, p.h, p.sides ?? 8); break;
      case 'mesh': s = { p: p.p, n: p.n, i: p.i }; break;
      case 'use': {
        const child = p.spec || (library && library(p.of, p));
        if (!child) throw new Error(`No conozco la figura «${p.of}»`);
        const m = buildModel(child, { detail: detail * (p.detail ?? 0.85), library, depth: depth + 1 });
        nested.push({ model: p.pose ? frozen(m, p.pose) : m, o, flip: p.flip });
        continue;
      }
      default: throw new Error('Forma desconocida: ' + p.shape);
    }
    emit(s, o);
  }

  // 3) Ojos y trazos (solo se ven en 3D; el pixel art los dibuja a mano)
  const eyes = (spec.eyes || []).map((e) => ({ style: 'dot', dir: [0, 0, 1], ...e, bone: boneIndex(e.bone) }));
  for (const e of eyes) eyeGeometry(e, materials, emit);
  const lines = (spec.lines || []).map((l) => ({ ...l, mat: matIndex(l.mat), bone: boneIndex(l.bone) }));
  for (const l of lines) {
    const path = l.path.map((p) => [p[0], p[1], p[2], p[3] ?? l.r]);
    emit(shapes.tube(path, { seg: 7, smooth: l.smooth ?? true }), { mat: l.mat, bone: l.bone, flag: FLAG_LINE });
  }

  // 4) Incorporar las figuras anidadas, rígidas a su hueso
  const lights = (spec.lights || []).map((l) => ({ ...l, bone: boneIndex(l.bone) }));
  for (const { model: c, o, flip } of nested) {
    const base = M.rest.length / 3, mOff = materials.length, fOff = fields.length;
    for (const f of c.fields) f.matOffset = f.data.matOffset = f.matOffset + mOff;
    materials.push(...c.materials); fields.push(...c.fields);
    const sc = Array.isArray(o.scale) ? o.scale.slice() : [o.scale, o.scale, o.scale];
    if (flip) sc[0] = -sc[0];
    const place = (p) => { let r = v3.scale(p, sc); if (o.q) r = quat.rotate(o.q, r); return v3.add(r, o.at); };
    const turn = (n) => { let r = v3.norm([n[0] / sc[0], n[1] / sc[1], n[2] / sc[2]]); if (o.q) r = quat.rotate(o.q, r); return r; };
    for (let i = 0; i < c.rest.length; i += 3) {
      M.rest.push(...place([c.rest[i], c.rest[i + 1], c.rest[i + 2]]));
      M.nor.push(...turn([c.nor[i], c.nor[i + 1], c.nor[i + 2]]));
      M.loc.push(c.loc[i], c.loc[i + 1], c.loc[i + 2]);
      M.jnt.push(o.bone, 0, 0, 0); M.wgt.push(1, 0, 0, 0);
    }
    const inv = sc[0] * sc[1] * sc[2] < 0;
    for (let t = 0; t < c.idx.length / 3; t++) {
      M.idx.push(base + c.idx[t * 3], base + c.idx[t * 3 + (inv ? 2 : 1)], base + c.idx[t * 3 + (inv ? 1 : 2)]);
      M.triPart.push(partId + c.triPart[t]); M.triMat.push(mOff + c.triMat[t]);
      M.triField.push(c.triField[t] < 0 ? -1 : fOff + c.triField[t]); M.triFlag.push(c.triFlag[t]);
    }
    partId += c.parts;
    const k = Math.cbrt(Math.abs(sc[0] * sc[1] * sc[2]));
    for (const e of c.eyes) eyes.push({ ...e, at: place(e.at), dir: turn(e.dir), r: e.r * k, bone: o.bone });
    for (const l of c.lines) lines.push({ ...l, mat: mOff + l.mat, path: l.path.map((p) => [...place(p.slice(0, 3)), p[3] ? p[3] * k : undefined]), r: l.r * k, bone: o.bone });
    for (const l of c.lights) lights.push({ ...l, at: place(l.at), bone: o.bone });
  }

  const model = {
    name: spec.name, rig: spec.rig || 'objeto', materials, bones, fields, eyes, lines, lights, parts: partId,
    anchors: spec.anchors || {}, extra: spec.extra,
    rest: Float32Array.from(M.rest), loc: Float32Array.from(M.loc), nor: Float32Array.from(M.nor),
    joints: Uint8Array.from(M.jnt), weights: Float32Array.from(M.wgt), idx: Uint32Array.from(M.idx),
    triPart: Uint16Array.from(M.triPart), triMat: Uint16Array.from(M.triMat), triField: Int16Array.from(M.triField), triFlag: Uint8Array.from(M.triFlag),
  };
  model.bounds = boundsOf(model.rest);
  return model;
}

// Una figura congelada en una postura (sentada, saludando…), para usarla como pieza
export function frozen(model, pose) {
  const { pos, nor, mats } = poseModel(model, pose);
  if (!mats) return model;
  const at = (b, p) => m4.point(mats[b], p);
  return {
    ...model, rest: pos, nor, bounds: boundsOf(pos),
    eyes: model.eyes.map((e) => ({ ...e, at: at(e.bone, e.at), dir: v3.norm(m4.dir(mats[e.bone], e.dir)) })),
    lines: model.lines.map((l) => ({ ...l, path: l.path.map((p) => [...at(l.bone, p.slice(0, 3)), p[3]]) })),
    lights: model.lights.map((l) => ({ ...l, at: at(l.bone, l.at) })),
  };
}

export function boundsOf(p) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  if (lo[0] === Infinity) return { lo: [0, 0, 0], hi: [0, 0, 0], size: [0, 0, 0], center: [0, 0, 0] };
  return { lo, hi, size: v3.sub(hi, lo), center: v3.mul(v3.add(lo, hi), 0.5) };
}

// Caras planas: cada triángulo con sus propios vértices
function facet(s) {
  const o = { p: [], n: [], i: [], mats: [], bones: [] };
  for (let t = 0; t < s.i.length; t += 3) {
    const v = [0, 1, 2].map((k) => s.i[t + k]), P = v.map((i) => [s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]]);
    const c = v3.cross(v3.sub(P[1], P[0]), v3.sub(P[2], P[0]));
    if (v3.len(c) < 1e-12) continue;
    const n = v3.norm(c);
    v.forEach((i, k) => { o.i.push(o.p.length / 3); o.p.push(...P[k]); o.n.push(...n); o.mats.push(s.mats[i]); o.bones.push(s.bones[i]); });
  }
  return o;
}
function eyeGeometry(e, materials, emit) {
  const add = (def) => { materials.push(material(def)); return materials.length - 1; };
  const q = quat.between([0, 0, 1], e.dir), r = e.r, f = (p) => v3.add(e.at, quat.rotate(q, p));
  const put = (at, size, mat, seg = 18) => emit(shapes.ball(size, seg), { at: f(at), q, mat, bone: e.bone, flag: FLAG_EYE });
  const dark = e.color || '#231a26', tall = e.tall ?? 1.15;
  if (e.style === 'glow') { put([0, 0, 0], [r, r * tall, r * 0.55], add({ color: e.color || '#ffe27a', emit: 2.2 })); return; }
  if (e.style === 'bar') { // ojo de bloque: una barrita maciza que también ríe, duerme y se enfada
    const mat = add({ color: e.iris || dark, rough: 0.4, sss: 0 }), side = e.side === 'R' ? -1 : 1, block = (size, at, turn = 0) => emit(shapes.box(size, r * 0.2, 2), { at: f(at), q: turn ? quat.mul(q, quat.euler(0, 0, turn)) : q, mat, bone: e.bone, flag: FLAG_EYE });
    if (e.mood === 'dormido') block([r * 3.6, r * 0.8, r * 0.9], [0, -r * 0.3, 0]);
    else if (e.mood === 'feliz') for (const d of [1, -1]) block([r * 2.5, r * 0.85, r * 0.9], [d * r * 0.8, 0, 0], -d * 42);
    else block([r * 2, r * 2 * tall, r * 0.9], [0, 0, 0], e.mood === 'enfadado' ? -side * 16 : e.mood === 'triste' ? side * 16 : 0);
    return;
  }
  if (e.style === 'closed') {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8); pts.push([Math.cos(a) * r, (Math.sin(a) * 0.55 + 0.25) * r * (e.happy ? -1 : 1), r * 0.12, r * 0.16]); }
    emit(shapes.tube(pts, { seg: 7 }), { at: e.at, q, mat: add({ color: dark, rough: 0.5 }), bone: e.bone, flag: FLAG_EYE }); return;
  }
  if (e.style === 'dot') {
    put([0, 0, 0], [r, r * tall, r * 0.6], add({ color: dark, rough: 0.12, sss: 0 }), 20);
    if (e.iris) put([0, -r * 0.3, r * 0.16], [r * 0.74, r * 0.62, r * 0.5], add({ color: e.iris, rough: 0.2, emit: 0.12 }));
    const w = add({ color: '#ffffff', emit: 1.1, rough: 0.4 });
    put([-r * 0.3, r * 0.42 * tall, r * 0.42], [r * 0.3, r * 0.32, r * 0.2], w, 10);
    put([r * 0.32, -r * 0.36 * tall, r * 0.46], [r * 0.14, r * 0.14, r * 0.12], w, 8);
    return;
  }
  // big y slit: globo claro, iris y pupila
  put([0, 0, 0], [r, r * tall, r * 0.62], add({ color: e.white || '#fbf7ef', rough: 0.2, sss: 0 }), 20);
  put([0, 0, r * 0.2], [r * 0.7, r * 0.78, r * 0.5], add({ color: e.iris || '#4a9d6b', rough: 0.15 }));
  const pw = e.style === 'slit' ? 0.2 : 0.42;
  put([0, 0, r * 0.32], [r * pw, r * (e.style === 'slit' ? 0.68 : 0.48), r * 0.43], add({ color: dark, rough: 0.1 }));
  put([-r * 0.26, r * 0.34, r * 0.62], [r * 0.2, r * 0.22, r * 0.14], add({ color: '#ffffff', emit: 1.1 }), 10);
}

// ---------------------------------------------------------------- postura

// pose: { hueso: { r: [x, y, z] grados, t: [x, y, z], s: [x, y, z] } }
export function boneMatrices(model, pose = {}) {
  const world = [];
  return model.bones.map((b, i) => {
    const p = b.pi < 0 ? null : model.bones[b.pi], a = pose[b.name] || {};
    const t = v3.add(p ? v3.sub(b.at, p.at) : b.at, a.t || [0, 0, 0]);
    const local = m4.trs(t, a.r ? quat.euler(...a.r) : undefined, a.s);
    world[i] = p ? m4.mul(world[b.pi], local) : local;
    return m4.mul(world[i], m4.trs(v3.mul(b.at, -1)));
  });
}

export function poseModel(model, pose = null) {
  if (!pose || !Object.keys(pose).length) return { pos: model.rest, nor: model.nor, mats: null };
  const mats = boneMatrices(model, pose), n = model.rest.length / 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), R = model.rest, N = model.nor, J = model.joints, W = model.weights;
  for (let i = 0; i < n; i++) {
    const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2], u = N[i * 3], v = N[i * 3 + 1], w = N[i * 3 + 2];
    let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const wt = W[i * 4 + k]; if (!wt) continue;
      const m = mats[J[i * 4 + k]];
      px += wt * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      py += wt * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      pz += wt * (m[2] * x + m[6] * y + m[10] * z + m[14]);
      nx += wt * (m[0] * u + m[4] * v + m[8] * w);
      ny += wt * (m[1] * u + m[5] * v + m[9] * w);
      nz += wt * (m[2] * u + m[6] * v + m[10] * w);
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz;
    nor[i * 3] = nx / l; nor[i * 3 + 1] = ny / l; nor[i * 3 + 2] = nz / l;
  }
  return { pos, nor, mats };
}
export { TAU };
