// Formas blandas: un campo de distancias donde las piezas se funden como plastilina,
// y la extracción de su superficie en triángulos (surface nets).
import { quat, v3 } from '../core/math.js';
import { Noise } from '../core/noise.js';

const STRIDE = 24;
// 0 tipo · 1-3 posición · 4-12 rotación inversa · 13-17 medidas · 18 fusión · 19 operación · 20 material · 21 hueso · 22 radio envolvente
const TYPE = { ball: 0, limb: 1, box: 2, cyl: 3, torus: 4, poly: 5 };
export const ADD = 0, CUT = 1, PAINT = 2;

export class Field {
  // `data` se puede pasar a un worker tal cual
  constructor(data) {
    this.P = data.P; this.count = data.P.length / STRIDE;
    this.polys = data.polys || [];
    this.amp = data.amp || 0; this.freq = data.freq || 4;
    this.noise = this.amp ? new Noise(data.seed || 7) : null;
    this.data = data;
    this.all = Int16Array.from({ length: this.count }, (_, i) => i);
    this.scratch = new Float64Array(this.count);
    this.matOffset = data.matOffset || 0; // al anidar figuras, sus materiales se desplazan
  }

  static compile(parts, { matIndex, boneIndex, noise = null }) {
    const rows = [], polys = [];
    for (const part of parts) {
      const op = part.op === 'cut' ? CUT : part.op === 'paint' ? PAINT : ADD;
      const base = { k: part.blend ?? 0.08, op, mat: matIndex(part.mat), bone: boneIndex(part.bone) };
      if (part.shape === 'limb') {
        const pts = part.path;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], h = v3.dist(a, b), r1 = a[3], r2 = b[3];
          const bone = part.bones ? boneIndex(part.bones[Math.min(i, part.bones.length - 1)]) : base.bone;
          if (h <= Math.abs(r1 - r2) + 1e-5) {
            const big = r1 >= r2 ? a : b;
            rows.push(row(TYPE.ball, big, null, [big[3], big[3], big[3]], { ...base, bone }, big[3]));
          } else {
            rows.push(row(TYPE.limb, a, quat.between([0, 1, 0], v3.sub(b, a)), [r1, r2, h, part.flat || 1], { ...base, bone }, h + Math.max(r1, r2)));
          }
        }
      } else {
        const q = part.rot ? quat.euler(...part.rot) : null;
        if (part.shape === 'ball') {
          const r = typeof part.size === 'number' ? [part.size, part.size, part.size] : part.size;
          rows.push(row(TYPE.ball, part.at, q, r, base, Math.max(...r)));
        } else if (part.shape === 'box') {
          const [w, h, d] = part.size, round = Math.min(part.round ?? 0.05, w / 2, h / 2, d / 2);
          rows.push(row(TYPE.box, part.at, q, [w / 2 - round, h / 2 - round, d / 2 - round, round], base, Math.hypot(w, h, d) / 2));
        } else if (part.shape === 'cyl') {
          const round = Math.min(part.round ?? 0.03, part.h / 2, Math.max(part.r, part.r2 ?? part.r));
          rows.push(row(TYPE.cyl, part.at, q, [part.r, part.r2 ?? part.r, part.h / 2, round], base, Math.hypot(Math.max(part.r, part.r2 ?? part.r), part.h / 2)));
        } else if (part.shape === 'torus') {
          rows.push(row(TYPE.torus, part.at, q, [part.r, part.tube], base, part.r + part.tube));
        } else if (part.shape === 'poly') {
          const R = Math.max(...part.outline.map((p) => Math.hypot(...p))), round = part.round ?? 0.05;
          rows.push(row(TYPE.poly, part.at, q, [polys.length, part.depth / 2, round], base, Math.hypot(R, part.depth / 2)));
          polys.push(Float64Array.from(part.outline.flat()));
        } else throw new Error(`La forma «${part.shape}» no se puede fundir; quítale el grupo`);
      }
    }
    return new Field({ P: Float64Array.from(rows.flat()), polys, amp: noise?.amp, freq: noise?.freq, seed: noise?.seed });
  }

  one(i, x, y, z) {
    const P = this.P, o = i * STRIDE;
    const dx = x - P[o + 1], dy = y - P[o + 2], dz = z - P[o + 3];
    const lx = P[o + 4] * dx + P[o + 5] * dy + P[o + 6] * dz;
    const ly = P[o + 7] * dx + P[o + 8] * dy + P[o + 9] * dz;
    const lz = P[o + 10] * dx + P[o + 11] * dy + P[o + 12] * dz;
    const a = P[o + 13], b = P[o + 14], c = P[o + 15], d = P[o + 16];
    switch (P[o]) {
      case 0: {
        const ux = lx / a, uy = ly / b, uz = lz / c;
        const k0 = Math.sqrt(ux * ux + uy * uy + uz * uz);
        if (k0 < 1e-6) return -Math.min(a, b, c);
        const vx = ux / a, vy = uy / b, vz = uz / c;
        return (k0 * (k0 - 1)) / Math.sqrt(vx * vx + vy * vy + vz * vz);
      }
      case 1: { // cono redondeado de radio a (abajo) a b (arriba) y alto c
        const w = lz / d, qx = Math.sqrt(lx * lx + w * w);
        const s = (a - b) / c, t = Math.sqrt(1 - s * s), k = -s * qx + t * ly;
        const m = d < 1 ? d : 1;
        if (k < 0) return (Math.sqrt(qx * qx + ly * ly) - a) * m;
        if (k > t * c) return (Math.sqrt(qx * qx + (ly - c) * (ly - c)) - b) * m;
        return (qx * t + ly * s - a) * m;
      }
      case 2: {
        const qx = Math.abs(lx) - a, qy = Math.abs(ly) - b, qz = Math.abs(lz) - c;
        const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0;
        return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - d;
      }
      case 3: { // cilindro o cono truncado, con canto redondeado d
        const h = c - d, t = (ly + c) / (2 * c), r = a + (b - a) * (t < 0 ? 0 : t > 1 ? 1 : t) - d;
        const qx = Math.sqrt(lx * lx + lz * lz) - r, qy = Math.abs(ly) - h;
        const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0;
        return (Math.sqrt(mx * mx + my * my) + Math.min(Math.max(qx, qy), 0) - d) * (a === b ? 1 : 0.85);
      }
      case 4: {
        const q = Math.sqrt(lx * lx + ly * ly) - a;
        return Math.sqrt(q * q + lz * lz) - b;
      }
      default: {
        const poly = this.polys[a], n = poly.length / 2;
        let best = Infinity, sign = 1;
        for (let k = 0, j = n - 1; k < n; j = k++) {
          const px = poly[k * 2], py = poly[k * 2 + 1], qx = poly[j * 2], qy = poly[j * 2 + 1];
          const ex = qx - px, ey = qy - py, wx = lx - px, wy = ly - py;
          let t = (wx * ex + wy * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t;
          const bx = wx - ex * t, by = wy - ey * t, dd = bx * bx + by * by;
          if (dd < best) best = dd;
          if ((py > ly) !== (qy > ly) && lx < ((qx - px) * (ly - py)) / (qy - py) + px) sign = -sign;
        }
        const e = sign * Math.sqrt(best) + c, f = Math.abs(lz) - b + c;
        const mx = e > 0 ? e : 0, my = f > 0 ? f : 0;
        return Math.sqrt(mx * mx + my * my) + Math.min(Math.max(e, f), 0) - c;
      }
    }
  }

  // Distancia a la superficie fundida. `list` limita las piezas que se miran.
  at(x, y, z, list = this.all) {
    const P = this.P;
    let d = 1e9;
    for (let j = 0; j < list.length; j++) {
      const i = list[j], o = i * STRIDE, op = P[o + 19];
      if (op === PAINT) continue;
      const k = P[o + 18], dx = x - P[o + 1], dy = y - P[o + 2], dz = z - P[o + 3], R = P[o + 22];
      const far = d + k + R;
      if (op === ADD) {
        if (far > 0 && dx * dx + dy * dy + dz * dz > far * far) continue; // no puede influir
        const e = this.one(i, x, y, z), g = k - Math.abs(d - e);
        d = (e < d ? e : d) - (g > 0 ? (g * g) / (4 * k) : 0);
      } else {
        const e = -this.one(i, x, y, z), g = k - Math.abs(d - e);
        d = (e > d ? e : d) + (g > 0 ? (g * g) / (4 * k) : 0);
      }
    }
    if (this.noise && Math.abs(d) < this.amp * 3) d += this.amp * this.noise.n3(x * this.freq, y * this.freq, z * this.freq);
    return d;
  }

  // Piezas que pueden influir dentro de una esfera de radio r
  near(x, y, z, r) {
    const P = this.P, e = this.scratch, reach = 2.6 * r;
    let min = 1e9, cut = false;
    for (let i = 0; i < this.count; i++) { e[i] = this.one(i, x, y, z); if (P[i * STRIDE + 19] === ADD && e[i] < min) min = e[i]; }
    const d = Math.abs(this.at(x, y, z)), out = [];
    for (let i = 0; i < this.count; i++) {
      const op = P[i * STRIDE + 19], k = P[i * STRIDE + 18];
      if (op === PAINT) { if (e[i] <= 1.4 * r) out.push(i); }
      else if (op === CUT) { if (e[i] <= k + d + reach) { out.push(i); cut = true; } }
      else if (e[i] <= min + 2 * k + reach || (cut && e[i] <= k + d + reach)) out.push(i);
    }
    return Int16Array.from(out);
  }

  gradient(x, y, z, e = 0.002, list = this.all) {
    const g = [
      this.at(x + e, y, z, list) - this.at(x - e, y, z, list),
      this.at(x, y + e, z, list) - this.at(x, y - e, z, list),
      this.at(x, y, z + e, list) - this.at(x, y, z - e, list),
    ];
    const l = Math.hypot(g[0], g[1], g[2]) || 1;
    return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
  }

  // Material de un punto de la superficie: la pintura manda y, si no, la pieza más cercana
  material(x, y, z, list = this.all) {
    const P = this.P;
    let best = 1e9, mat = 0;
    for (let j = 0; j < list.length; j++) {
      const i = list[j], o = i * STRIDE, op = P[o + 19];
      if (op === PAINT) { if (this.one(i, x, y, z) < 0) { mat = P[o + 20]; best = -1e9; } continue; }
      if (best === -1e9) continue;
      const d = this.one(i, x, y, z);
      // El interior de un corte es del material del corte
      if (op === CUT) { if (Math.abs(d) < 0.006 + 0.3 * P[o + 18]) { best = -1e8; mat = P[o + 20]; } } else if (d < best) { best = d; mat = P[o + 20]; }
    }
    return mat + this.matOffset;
  }

  // Huesos que tiran de un punto: hasta 4, con pesos que suman 1
  bones(x, y, z, list = this.all) {
    const P = this.P, w = new Map(), ds = [];
    let best = 1e9;
    for (let j = 0; j < list.length; j++) {
      const i = list[j], o = i * STRIDE;
      if (P[o + 19] !== ADD) continue;
      const d = this.one(i, x, y, z);
      ds.push(d, P[o + 21], P[o + 18]);
      if (d < best) best = d;
    }
    for (let j = 0; j < ds.length; j += 3) {
      const v = Math.exp(-(ds[j] - best) / (ds[j + 2] * 0.45 + 0.004));
      if (v > 0.02) w.set(ds[j + 1], Math.max(w.get(ds[j + 1]) || 0, v));
    }
    if (w.size === 1) return [[w.keys().next().value, 1]];
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, t) => s + t[1], 0);
    return top.map(([b, v]) => [b, v / sum]);
  }
  bounds() {
    const P = this.P, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0, o = 0; i < this.count; i++, o += STRIDE) {
      if (P[o + 19] !== ADD) continue;
      // El radio de una extremidad está en su base: la esfera se centra ahí y ya cubre el largo
      const c = [P[o + 1], P[o + 2], P[o + 3]];
      let e;
      if (P[o] === TYPE.limb) {
        const up = [P[o + 7], P[o + 8], P[o + 9]], h = P[o + 15], r1 = P[o + 13], r2 = P[o + 14];
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], c[k] - r1, c[k] + up[k] * h - r2);
          hi[k] = Math.max(hi[k], c[k] + r1, c[k] + up[k] * h + r2);
        }
        continue;
      }
      if (P[o] === TYPE.ball) {
        e = [0, 1, 2].map((k) => Math.hypot(P[o + 4 + k] * P[o + 13], P[o + 7 + k] * P[o + 14], P[o + 10 + k] * P[o + 15]));
      } else e = [P[o + 22], P[o + 22], P[o + 22]];
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k] - e[k]); hi[k] = Math.max(hi[k], c[k] + e[k]); }
    }
    const m = this.amp + 0.01;
    return { lo: lo.map((v) => v - m), hi: hi.map((v) => v + m) };
  }

  // Superficie en triángulos. `res` = celdas en el lado más largo.
  // Con `skin` da también el material y los huesos de cada vértice.
  mesh(res = 56, { skin = false } = {}) {
    const { lo, hi } = this.bounds();
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), cell = size / res;
    const org = lo.map((v) => v - cell * 1.5);
    const N = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell) + 4);
    const [nx, ny, nz] = N, sx = nx + 1, sy = ny + 1;
    const grid = new Float32Array(sx * sy * (nz + 1));
    // Por bloques: lejos de la superficie basta una muestra; cerca, solo las piezas que influyen
    const B = 5, reach = cell * (B / 2 + 1) * Math.sqrt(3) + this.amp;
    const bx = Math.ceil(sx / B), by = Math.ceil(sy / B), lists = new Array(bx * by * Math.ceil((nz + 1) / B)).fill(null);
    for (let c = 0; c <= nz; c += B) for (let b = 0; b <= ny; b += B) for (let a = 0; a <= nx; a += B) {
      const half = (B / 2) * cell, cx = org[0] + a * cell + half, cy = org[1] + b * cell + half, cz = org[2] + c * cell + half;
      const d = this.at(cx, cy, cz), skip = Math.abs(d) > reach * 1.6;
      const list = skip ? null : this.near(cx, cy, cz, reach);
      lists[((c / B) * by + b / B) * bx + a / B] = list;
      for (let z = c; z < Math.min(c + B, nz + 1); z++) for (let y = b; y < Math.min(b + B, ny + 1); y++) {
        let o = z * sx * sy + y * sx + a;
        for (let x = a; x < Math.min(a + B, nx + 1); x++, o++)
          grid[o] = skip ? d : this.at(org[0] + x * cell, org[1] + y * cell, org[2] + z * cell, list);
      }
    }
    const id = new Int32Array(nx * ny * nz).fill(-1);
    const pos = [], nor = [], idx = [], mats = [], bones = [];
    const corner = [0, 1, sx, sx + 1, sx * sy, sx * sy + 1, sx * sy + sx, sx * sy + sx + 1];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const o = z * sx * sy + y * sx + x;
      let mask = 0;
      for (let k = 0; k < 8; k++) if (grid[o + corner[k]] < 0) mask |= 1 << k;
      if (mask === 0 || mask === 255) continue;
      let px = 0, py = 0, pz = 0, n = 0;
      for (const [a, b] of edges) {
        const da = grid[o + corner[a]], db = grid[o + corner[b]];
        if (da < 0 === db < 0) continue;
        const t = da / (da - db);
        px += (a & 1) + ((b & 1) - (a & 1)) * t;
        py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
        pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
        n++;
      }
      const list = lists[(Math.floor(z / B) * by + Math.floor(y / B)) * bx + Math.floor(x / B)] || this.all;
      const p = [org[0] + (x + px / n) * cell, org[1] + (y + py / n) * cell, org[2] + (z + pz / n) * cell];
      const g = this.gradient(p[0], p[1], p[2], cell * 0.25, list);
      // Un paso de Newton pega el vértice a la superficie exacta
      const d = this.at(p[0], p[1], p[2], list) / Math.max(0.5, g[3]), m = Math.max(-cell * 0.5, Math.min(cell * 0.5, d));
      id[z * nx * ny + y * nx + x] = pos.length / 3;
      const vx = p[0] - g[0] * m, vy = p[1] - g[1] * m, vz = p[2] - g[2] * m;
      pos.push(vx, vy, vz);
      nor.push(g[0], g[1], g[2]);
      if (skin) { mats.push(this.material(vx, vy, vz, list)); bones.push(this.bones(vx, vy, vz, list)); }
    }
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      const D = (i, j) => (pos[i * 3] - pos[j * 3]) ** 2 + (pos[i * 3 + 1] - pos[j * 3 + 1]) ** 2 + (pos[i * 3 + 2] - pos[j * 3 + 2]) ** 2;
      if (flip) [b, d] = [d, b];
      if (D(a, c) <= D(b, d)) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
    };
    const I = (x, y, z) => id[z * nx * ny + y * nx + x];
    for (let z = 1; z < nz; z++) for (let y = 1; y < ny; y++) for (let x = 1; x < nx; x++) {
      const o = z * sx * sy + y * sx + x, s = grid[o] < 0;
      if (s !== grid[o + 1] < 0) quad(I(x, y - 1, z - 1), I(x, y, z - 1), I(x, y, z), I(x, y - 1, z), !s);
      if (s !== grid[o + sx] < 0) quad(I(x - 1, y, z - 1), I(x - 1, y, z), I(x, y, z), I(x, y, z - 1), !s);
      if (s !== grid[o + sx * sy] < 0) quad(I(x - 1, y - 1, z), I(x, y - 1, z), I(x, y, z), I(x - 1, y, z), !s);
    }
    return { p: pos, n: nor, i: idx, cell, mats, bones };
  }
}

function row(type, at, q, size, { k, op, mat, bone }, R) {
  const r = new Array(STRIDE).fill(0);
  r[0] = type; r[1] = at[0]; r[2] = at[1]; r[3] = at[2];
  // Filas de la rotación inversa = ejes locales vistos desde el mundo
  const X = q ? quat.rotate(q, [1, 0, 0]) : [1, 0, 0], Y = q ? quat.rotate(q, [0, 1, 0]) : [0, 1, 0], Z = q ? quat.rotate(q, [0, 0, 1]) : [0, 0, 1];
  r.splice(4, 9, ...X, ...Y, ...Z);
  for (let i = 0; i < size.length; i++) r[13 + i] = size[i];
  r[18] = Math.max(k, 1e-4); r[19] = op; r[20] = mat; r[21] = bone; r[22] = R;
  return r;
}
