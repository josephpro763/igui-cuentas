// De escultura a malla exportable: hornea los materiales procedurales en colores por vértice y
// afina la malla solo donde el color cambia, para que los dibujos salgan nítidos.
import { surface } from '../sculpt/materials.js';
import { v3 } from '../core/math.js';

const K = 1 << 26; // base para las claves de arista (a·K + b cabe exacto en un número)
const EDGE = (a, b) => (a < b ? a * K + b : b * K + a);

/**
 * Devuelve { pos, nor, col (lineal), joints, weights, groups: [{ mat, idx }] } con las caras
 * agrupadas por acabado (metal, rugosidad, brillo, vidrio).
 */
export function bake(model, { budget = 70000, style = 'suave' } = {}) {
  const { materials, fields } = model, flat = style === 'lowpoly';
  const P = Array.from(model.rest), L = Array.from(model.loc), N = Array.from(model.nor), J = Array.from(model.joints), W = Array.from(model.weights);
  let tri = Array.from(model.idx), tMat = Array.from(model.triMat), tField = Array.from(model.triField);
  const out = [0, 0, 0], colors = new Map(), mats = new Map();

  const matAt = (v, m, f) => {
    if (f < 0) return m;
    const k = v * 4096 + f; let r = mats.get(k);
    if (r === undefined) mats.set(k, (r = fields[f].material(L[v * 3], L[v * 3 + 1], L[v * 3 + 2])));
    return r;
  };
  const colorAt = (v, m) => {
    const k = v * 8192 + m; let c = colors.get(k);
    if (!c) { const e = surface(materials[m], L[v * 3], L[v * 3 + 1], L[v * 3 + 2], N[v * 3], N[v * 3 + 1], N[v * 3 + 2], out); colors.set(k, (c = [out[0], out[1], out[2], e])); }
    return c;
  };
  const mids = (a, b) => {
    const id = P.length / 3;
    for (const [A, unit] of [[P, 0], [L, 0], [N, 1]]) {
      let x = (A[a * 3] + A[b * 3]) / 2, y = (A[a * 3 + 1] + A[b * 3 + 1]) / 2, z = (A[a * 3 + 2] + A[b * 3 + 2]) / 2;
      if (unit) { const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; }
      A.push(x, y, z);
    }
    if (J[a * 4] === J[b * 4] && W[a * 4] === 1 && W[b * 4] === 1) { J.push(J[a * 4], 0, 0, 0); W.push(1, 0, 0, 0); } else {
      const w = new Map();
      for (const v of [a, b]) for (let k = 0; k < 4; k++) if (W[v * 4 + k]) w.set(J[v * 4 + k], (w.get(J[v * 4 + k]) || 0) + W[v * 4 + k] / 2);
      const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((s, t) => s + t[1], 0) || 1;
      for (let k = 0; k < 4; k++) { J.push(top[k] ? top[k][0] : 0); W.push(top[k] ? top[k][1] / sum : 0); }
    }
    return id;
  };

  if (!flat) {
    const size = Math.max(...model.bounds.size), fine = size * 0.006;
    const step = materials.map((m) => (!m.pattern || m.pattern === 'none' ? 0 : Math.max(size * 0.018, Math.min(size * 0.12, m.pattern === 'gradient' ? size * 0.1 : 0.42 / Math.max(0.5, m.scale || 1)))));
    for (let pass = 0; pass < 7 && tri.length / 3 < budget; pass++) {
      const cut = new Map(), nT = tri.length / 3;
      for (let t = 0; t < nT; t++) {
        const m = tMat[t], f = tField[t];
        for (let e = 0; e < 3; e++) {
          const a = tri[t * 3 + e], b = tri[t * 3 + ((e + 1) % 3)], key = EDGE(a, b);
          if (cut.has(key)) continue;
          const len = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
          if (len < fine) continue;
          const ma = matAt(a, m, f), mb = matAt(b, m, f);
          let want = step[ma] && len > step[ma] * 1.5;
          if (!want && pass < 5) {
            const p = colorAt(a, ma), q = colorAt(b, mb);
            const d = Math.max(Math.abs(Math.sqrt(p[0]) - Math.sqrt(q[0])), Math.abs(Math.sqrt(p[1]) - Math.sqrt(q[1])), Math.abs(Math.sqrt(p[2]) - Math.sqrt(q[2])));
            want = d > 0.09 && len > size * 0.011 && materials[ma].pattern !== 'gradient';
          }
          if (want) cut.set(key, -1);
        }
        if (nT + cut.size * 2 > budget * 1.35) break;
      }
      if (!cut.size) break;
      const T = [], M = [], F = [];
      const mid = (a, b) => { const k = EDGE(a, b); let v = cut.get(k); if (v === undefined) return -1; if (v < 0) cut.set(k, (v = mids(a, b))); return v; };
      for (let t = 0; t < nT; t++) {
        const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        const put = (...v) => { for (let i = 0; i < v.length; i += 3) { T.push(v[i], v[i + 1], v[i + 2]); M.push(tMat[t]); F.push(tField[t]); } };
        const n = (ab >= 0) + (bc >= 0) + (ca >= 0);
        if (n === 0) put(a, b, c);
        else if (n === 3) put(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        else if (n === 1) { if (ab >= 0) put(a, ab, c, ab, b, c); else if (bc >= 0) put(b, bc, a, bc, c, a); else put(c, ca, b, ca, a, b); } else if (ab < 0) put(c, ca, bc, ca, a, b, ca, b, bc);
        else if (bc < 0) put(a, ab, ca, ab, b, c, ab, c, ca);
        else put(b, bc, ab, bc, c, a, bc, a, ab);
      }
      tri = T; tMat = M; tField = F;
    }
  }

  // Salida: vértices propios por color y acabado
  const pos = [], nor = [], col = [], joints = [], weights = [], groups = new Map(), seen = new Map();
  const emit = (v, c, n) => {
    pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(n ? n[0] : N[v * 3], n ? n[1] : N[v * 3 + 1], n ? n[2] : N[v * 3 + 2]); col.push(c[0], c[1], c[2]);
    for (let k = 0; k < 4; k++) { joints.push(J[v * 4 + k]); weights.push(W[v * 4 + k]); }
    return pos.length / 3 - 1;
  };
  for (let t = 0; t < tri.length / 3; t++) {
    const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], m = v.map((i) => matAt(i, tMat[t], tField[t]));
    const main = m[0] === m[1] || m[0] === m[2] ? m[0] : m[1] === m[2] ? m[1] : m[0], cs = v.map((i, k) => colorAt(i, m[k]));
    const p = v.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), fn = v3.cross(v3.sub(p[1], p[0]), v3.sub(p[2], p[0]));
    if (v3.len(fn) < 1e-12) continue; // triángulo degenerado
    // Un degradado brilla entero o no brilla: así el borde no se corta en dientes de sierra
    const mat = materials[main], even = mat.pattern === 'gradient', glow = even ? mat.emit + mat.emit2 * 0.5 : (cs[0][3] + cs[1][3] + cs[2][3]) / 3;
    const near = even && Math.max(...[0, 1, 2].map((k) => Math.abs(Math.sqrt(mat.lin[k]) - Math.sqrt(mat.lin2[k])))) < 0.4;
    const avg = near ? [0, 1, 2].map((k) => (mat.lin[k] + mat.lin2[k]) / 2) : [0, 1, 2].map((k) => (cs[0][k] + cs[1][k] + cs[2][k]) / 3);
    const def = { metal: mat.metal > 0.5 ? 1 : 0, rough: Math.max(0.1, Math.round(mat.rough * 5) / 5), alpha: mat.glass > 0.25 ? Math.round((1 - 0.5 * mat.glass) * 20) / 20 : 1, emit: null };
    if (glow > 0.25) { const q = 15; def.emit = avg.map((x) => Math.round(Math.sqrt(Math.min(1, x)) * q) / q); def.power = Math.round(Math.min(3, glow) * 2) / 2; }
    const key = `${def.metal},${def.rough},${def.alpha},${def.emit ? def.emit.join('/') + '*' + def.power : ''}`;
    if (!groups.has(key)) groups.set(key, { mat: def, idx: [] });
    const g = groups.get(key);
    if (flat) { const n = v3.norm(fn), c = [0, 1, 2].map((k) => (cs[0][k] + cs[1][k] + cs[2][k]) / 3); for (const i of v) g.idx.push(emit(i, c, n)); } else v.forEach((i, k) => {
      const id = i * 8192 + m[k]; let q = seen.get(id);
      if (q === undefined) seen.set(id, (q = emit(i, cs[k])));
      g.idx.push(q);
    });
  }
  return { name: model.name, rig: model.rig, bones: model.bones, pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), joints: Uint8Array.from(joints), weights: Float32Array.from(weights), groups: [...groups.values()].filter((g) => g.idx.length) };
}
export const triangleCount = (mesh) => mesh.groups.reduce((n, g) => n + g.idx.length / 3, 0);
