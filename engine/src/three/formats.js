// Otros formatos: OBJ + MTL, STL para imprimir y vóxeles (VOX de MagicaVoxel y malla de cubos).
import { reducePalette, hexToLab, nearestIndex, linToHex, hexToRgb, hexToLin } from '../core/color.js';
import { surface } from '../sculpt/materials.js';

// ------------------------------------------------------------ OBJ

export function writeOBJ(mesh, { name = mesh.name || 'igui', colors = 64 } = {}) {
  const { pos, nor, col, groups } = mesh, faces = [], count = new Map();
  for (const g of groups) for (let t = 0; t < g.idx.length; t += 3) {
    const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]], hex = linToHex([0, 1, 2].map((k) => (col[v[0] * 3 + k] + col[v[1] * 3 + k] + col[v[2] * 3 + k]) / 3)), k = `${hex}|${g.mat.metal}|${g.mat.alpha}|${g.mat.emit ? 1 : 0}`;
    count.set(hex, (count.get(hex) || 0) + 1); faces.push({ v, hex, kind: k.slice(8), g: g.mat });
  }
  const palette = count.size > colors ? reducePalette(count, colors) : [...count.keys()], labs = palette.map(hexToLab), map = new Map([...count.keys()].map((h) => [h, palette[nearestIndex(labs, hexToLab(h))]]));
  const mats = new Map(), by = new Map();
  for (const f of faces) {
    const hex = map.get(f.hex), key = `${hex.slice(1)}_${f.kind.replaceAll('|', '_').replaceAll('.', '')}`;
    if (!mats.has(key)) { mats.set(key, { hex, m: f.g }); by.set(key, []); }
    by.get(key).push(f.v);
  }
  const f = (x) => (Math.round(x * 1e5) / 1e5).toString(), file = name.normalize('NFD').replace(/[^\w-]+/g, '_') || 'modelo';
  const o = [`# Hecho con Igui`, `mtllib modelo.mtl`, `o ${file}`];
  for (let i = 0; i < pos.length; i += 3) o.push(`v ${f(pos[i])} ${f(pos[i + 1])} ${f(pos[i + 2])}`);
  for (let i = 0; i < nor.length; i += 3) o.push(`vn ${f(nor[i])} ${f(nor[i + 1])} ${f(nor[i + 2])}`);
  for (const [k, list] of by) { o.push(`usemtl ${k}`); for (const v of list) o.push('f ' + v.map((i) => `${i + 1}//${i + 1}`).join(' ')); }
  const m = ['# Hecho con Igui'];
  for (const [k, { hex, m: d }] of mats) {
    const c = hexToRgb(hex).map((v) => v.toFixed(4)).join(' ');
    m.push('', `newmtl ${k}`, `Kd ${c}`, `Ka 0 0 0`, `Ks ${d.metal ? c : '0.1 0.1 0.1'}`, `Ns ${Math.round((1 - d.rough) * 400) + 5}`, `d ${d.alpha}`, d.emit ? `Ke ${c}` : 'Ke 0 0 0', 'illum 2');
  }
  return { obj: Buffer.from(o.join('\n') + '\n'), mtl: Buffer.from(m.join('\n') + '\n'), materials: mats.size };
}

// ------------------------------------------------------------ STL (binario, en milímetros y con Z hacia arriba)

export function writeSTL(mesh, { height = 80 } = {}) {
  const { pos, groups } = mesh; let lo = Infinity, hi = -Infinity;
  for (let i = 1; i < pos.length; i += 3) { if (pos[i] < lo) lo = pos[i]; if (pos[i] > hi) hi = pos[i]; }
  const k = height / Math.max(1e-6, hi - lo), tri = groups.reduce((n, g) => n + g.idx.length / 3, 0), b = Buffer.alloc(84 + tri * 50);
  b.write('Igui - modelo para imprimir (mm)', 0, 'latin1'); b.writeUInt32LE(tri, 80);
  let o = 84;
  for (const g of groups) for (let t = 0; t < g.idx.length; t += 3) {
    const p = [0, 1, 2].map((j) => { const i = g.idx[t + j] * 3; return [pos[i] * k, -pos[i + 2] * k, (pos[i + 1] - lo) * k]; });
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const x of [n[0] / l, n[1] / l, n[2] / l, ...p[0], ...p[1], ...p[2]]) { b.writeFloatLE(x, o); o += 4; }
    o += 2;
  }
  return b;
}

// ------------------------------------------------------------ vóxeles

// Rellena una rejilla con los colores de la superficie y macizado interior
export function voxelize(model, res = 40, { colors = 48, cell: grain = 0 } = {}) {
  const { rest: P, loc: L, nor: N, idx, triMat, triField, fields, materials, bounds } = model, size = Math.max(...bounds.size), cell = grain || size / (res - 0.02), out = [0, 0, 0];
  // Con un grano propio la rejilla cae en sus múltiplos (así un cuerpo hecho a cuadros sale clavado); si no, centrada
  const org = grain ? bounds.lo.map((v) => Math.floor(v / cell + 0.06) * cell) : null, dim = bounds.size.map((s, k) => (grain ? Math.max(1, Math.ceil((bounds.hi[k] - org[k]) / cell - 0.06)) : Math.max(1, Math.min(res, Math.ceil(s / cell - 1e-6))))), [X, Y, Z] = dim; if (!grain) return voxels(bounds.lo.map((v, k) => v - (dim[k] * cell - bounds.size[k]) / 2)); return voxels(org);
  function voxels(org) {
  const sum = new Map();
  for (let t = 0; t < idx.length / 3; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    const e = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
    const n = Math.max(1, Math.min(200, Math.ceil(Math.max(e(a, b), e(b, c), e(c, a)) / (cell * 0.45))));
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, double = Math.hypot(cx, cy, cz) || 1e-12, face = double / ((n + 1) * (n + 2)), un = [cx / double, cy / double, cz / double];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = (i + 0.33) / (n + 1), v = (j + 0.33) / (n + 1), w = 1 - u - v, g = (A, k) => A[a * 3 + k] * w + A[b * 3 + k] * u + A[c * 3 + k] * v;
      // Un pelín hacia dentro: una cara justo en la raya cuenta para el cubo que tiene detrás, no para el de fuera
      const at = [g(P, 0), g(P, 1), g(P, 2)], q = [0, 1, 2].map((k) => Math.max(0, Math.min(dim[k] - 1, Math.floor((at[k] - un[k] * cell * 0.05 - org[k]) / cell)))), key = q[2] * X * Y + q[1] * X + q[0], l = [g(L, 0), g(L, 1), g(L, 2)], m = triField[t] >= 0 ? fields[triField[t]].material(...l) : triMat[t];
      let s = sum.get(key); if (!s) sum.set(key, (s = new Map())); let f = s.get(m); if (!f) s.set(m, (f = { c: [0, 0, 0], n: 0, area: 0, nor: [0, 0, 0], at: [0, 0, 0] }));
      f.area += face; for (let k = 0; k < 3; k++) { f.nor[k] += un[k] * face; f.at[k] += at[k] * face; } if (f.n > 24) continue;
      surface(materials[m], l[0], l[1], l[2], g(N, 0), g(N, 1), g(N, 2), out); f.n++; f.c[0] += out[0]; f.c[1] += out[1]; f.c[2] += out[2];
    }
  }
  // Cada vóxel toma el color del material que más se ve en él: lo que va por encima (un ojo, un botón) gana a lo que tapa
  const winner = (mats) => {
    if (mats.length === 1) return mats[0]; const N = [0, 1, 2].map((k) => mats.reduce((a, f) => a + f.nor[k], 0)), len = Math.hypot(...N), all = mats.reduce((a, f) => a + f.area, 0); if (len < all * 0.15) return mats.reduce((a, f) => (f.area > a.area ? f : a));
    for (const f of mats) { f.seen = Math.max(0, (f.nor[0] * N[0] + f.nor[1] * N[1] + f.nor[2] * N[2]) / len); f.out = (f.at[0] * N[0] + f.at[1] * N[1] + f.at[2] * N[2]) / len / f.area; }
    const best = mats.reduce((a, f) => (f.seen > a.seen ? f : a)), over = mats.filter((f) => f !== best && f.seen >= best.seen * 0.5 && f.out > best.out + cell * 0.04); return over.length ? over.reduce((a, f) => (f.out > a.out ? f : a)) : best;
  };
  const count = new Map(), raw = new Map();
  for (const [k, s] of sum) { const f = winner([...s.values()]), hex = linToHex([f.c[0] / f.n, f.c[1] / f.n, f.c[2] / f.n]); raw.set(k, hex); count.set(hex, (count.get(hex) || 0) + 1); }
  const palette = count.size > colors ? reducePalette(count, colors) : [...count.keys()], labs = palette.map(hexToLab), cache = new Map([...count.keys()].map((h) => [h, nearestIndex(labs, hexToLab(h))]));
  const grid = new Uint8Array(X * Y * Z); for (const [k, h] of raw) grid[k] = cache.get(h) + 1;
  // Lo que no se alcanza desde fuera es interior: se rellena con el color del vecino
  const outside = new Uint8Array(X * Y * Z), stack = [];
  const seed = (x, y, z) => { const o = z * X * Y + y * X + x; if (!grid[o] && !outside[o]) { outside[o] = 1; stack.push(o); } };
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (!x || !y || !z || x === X - 1 || y === Y - 1 || z === Z - 1) seed(x, y, z);
  while (stack.length) { const o = stack.pop(), x = o % X, y = Math.floor(o / X) % Y, z = Math.floor(o / (X * Y)); if (x) seed(x - 1, y, z); if (x < X - 1) seed(x + 1, y, z); if (y) seed(x, y - 1, z); if (y < Y - 1) seed(x, y + 1, z); if (z) seed(x, y, z - 1); if (z < Z - 1) seed(x, y, z + 1); }
  let last = 1, filled = 0; for (let o = 0; o < grid.length; o++) { if (grid[o]) last = grid[o]; else if (!outside[o]) grid[o] = last; if (grid[o]) filled++; }
  return { X, Y, Z, cell, org, grid, palette, count: filled };
  }
}

export function writeVOX(vox) {
  const { X, Y, Z, grid, palette } = vox, cells = [];
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const c = grid[z * X * Y + y * X + x]; if (c) cells.push(x, Z - 1 - z, y, c); } // Z hacia arriba
  const chunk = (id, body, kids = Buffer.alloc(0)) => { const h = Buffer.alloc(12); h.write(id, 0, 'latin1'); h.writeUInt32LE(body.length, 4); h.writeUInt32LE(kids.length, 8); return Buffer.concat([h, body, kids]); };
  const size = Buffer.alloc(12); size.writeUInt32LE(X, 0); size.writeUInt32LE(Z, 4); size.writeUInt32LE(Y, 8);
  const xyzi = Buffer.alloc(4 + cells.length); xyzi.writeUInt32LE(cells.length / 4, 0); xyzi.set(cells, 4);
  const pal = Buffer.alloc(1024); for (let i = 0; i < 256; i++) { const c = palette[i] ? hexToRgb(palette[i]).map((v) => Math.round(v * 255)) : [0, 0, 0]; pal.set([...c, 255], i * 4); }
  const head = Buffer.alloc(8); head.write('VOX ', 0, 'latin1'); head.writeUInt32LE(150, 4);
  return Buffer.concat([head, chunk('MAIN', Buffer.alloc(0), Buffer.concat([chunk('SIZE', size), chunk('XYZI', xyzi), chunk('RGBA', pal)]))]);
}

// Malla de cubos: une las caras vecinas del mismo color en rectángulos
export function voxelMesh(vox, name = 'vóxeles') {
  const { X, Y, Z, cell, org, grid, palette } = vox, D = [X, Y, Z], pos = [], nor = [], col = [], idx = [], lin = palette.map(hexToLin);
  const at = (p) => (p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= X || p[1] >= Y || p[2] >= Z ? 0 : grid[p[2] * X * Y + p[1] * X + p[0]]);
  for (let d = 0; d < 3; d++) for (const s of [1, -1]) {
    const u = (d + 1) % 3, v = (d + 2) % 3, mask = new Uint8Array(D[u] * D[v]);
    for (let k = 0; k < D[d]; k++) {
      for (let j = 0; j < D[v]; j++) for (let i = 0; i < D[u]; i++) { const p = [0, 0, 0]; p[d] = k; p[u] = i; p[v] = j; const c = at(p); p[d] += s; mask[j * D[u] + i] = c && !at(p) ? c : 0; }
      for (let j = 0; j < D[v]; j++) for (let i = 0; i < D[u];) {
        const c = mask[j * D[u] + i]; if (!c) { i++; continue; }
        let w = 1, h = 1; while (i + w < D[u] && mask[j * D[u] + i + w] === c) w++;
        grow: while (j + h < D[v]) { for (let q = 0; q < w; q++) if (mask[(j + h) * D[u] + i + q] !== c) break grow; h++; }
        for (let b = 0; b < h; b++) for (let q = 0; q < w; q++) mask[(j + b) * D[u] + i + q] = 0;
        const base = pos.length / 3, n = [0, 0, 0]; n[d] = s;
        for (const [a, b] of [[0, 0], [w, 0], [w, h], [0, h]]) { const p = [0, 0, 0]; p[d] = k + (s > 0 ? 1 : 0); p[u] = i + a; p[v] = j + b; pos.push(org[0] + p[0] * cell, org[1] + p[1] * cell, org[2] + p[2] * cell); nor.push(...n); col.push(...lin[c - 1]); }
        if (s > 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        i += w;
      }
    }
  }
  const n = pos.length / 3, joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4); for (let i = 0; i < n; i++) weights[i * 4] = 1;
  return { name, rig: 'objeto', bones: [{ name: 'root', at: [0, 0, 0], pi: -1 }], pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), joints, weights, groups: [{ mat: { metal: 0, rough: 0.8, alpha: 1, emit: null }, idx }] };
}
