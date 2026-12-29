// Piezas duras: cada función devuelve { p: posiciones, n: normales, i: índices } en su espacio local.
import { TAU, clamp, curve, v3 } from '../core/math.js';
import { Noise } from '../core/noise.js';

const shape = () => ({ p: [], n: [], i: [] });
const push = (s, p, n) => { s.p.push(p[0], p[1], p[2]); s.n.push(n[0], n[1], n[2]); return s.p.length / 3 - 1; };

export function ball([rx, ry, rz], seg = 20) {
  const s = shape(), rows = Math.max(5, Math.round(seg * 0.6));
  for (let j = 0; j <= rows; j++) {
    const v = (j / rows) * Math.PI, sv = Math.sin(v), cv = Math.cos(v);
    for (let i = 0; i <= seg; i++) {
      const u = (i / seg) * TAU, d = [sv * Math.sin(u), cv, sv * Math.cos(u)];
      push(s, [d[0] * rx, d[1] * ry, d[2] * rz], v3.norm([d[0] / rx, d[1] / ry, d[2] / rz]));
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    if (j > 0) s.i.push(a, b, a + 1);
    if (j < rows - 1) s.i.push(a + 1, b, b + 1);
  }
  return s;
}

// Caja con cantos redondeados
export function box([w, h, d], round = 0, k = 3) {
  const s = shape(), half = [w / 2, h / 2, d / 2];
  const r = clamp(round, 0, Math.min(...half));
  if (r < 1e-5) k = 0;
  const axes = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
  for (const [ax, ux, vx] of axes) for (const side of [1, -1]) {
    const base = s.p.length / 3, m = 2 * k + 2;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const su = i <= k ? -1 : 1, sv = j <= k ? -1 : 1;
      const au = k ? (su < 0 ? (i / k - 1) : (i - k - 1) / k) * (Math.PI / 4) : 0;
      const av = k ? (sv < 0 ? (j / k - 1) : (j - k - 1) / k) * (Math.PI / 4) : 0;
      const n = [0, 0, 0];
      n[ax] = side; n[ux] = Math.tan(au); n[vx] = Math.tan(av);
      const nn = v3.norm(n), p = [0, 0, 0];
      p[ax] = side * (half[ax] - r) + nn[ax] * r;
      p[ux] = su * (half[ux] - r) + nn[ux] * r;
      p[vx] = sv * (half[vx] - r) + nn[vx] * r;
      push(s, p, nn);
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
      const a = base + j * m + i, b = a + 1, c = a + m, e = c + 1;
      if (side > 0) s.i.push(a, b, c, b, e, c); else s.i.push(a, c, b, b, c, e);
    }
  }
  return s;
}

// Redondea un perfil: donde el giro es suave intercala puntos sobre una curva; las esquinas se respetan
function refine(p, steps) {
  const dir = p.slice(1).map((b, i) => { const x = b[0] - p[i][0], y = b[1] - p[i][1], l = Math.hypot(x, y); return [x / l, y / l, l]; });
  const tan = p.map((_, i) => {
    const a = dir[i - 1], b = dir[i]; if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.42) return null;
    const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l];
  });
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    out.push(p[i]);
    if (!tan[i] && !tan[i + 1]) continue;
    const d = dir[i], a = tan[i] || d, b = tan[i + 1] || d;
    for (let k = 1; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => (2 * t3 - 3 * t2 + 1) * p[i][j] + (t3 - 2 * t2 + t) * a[j] * d[2] + (3 * t2 - 2 * t3) * p[i + 1][j] + (t3 - t2) * b[j] * d[2]));
    }
  }
  out.push(p[p.length - 1]);
  return out.map(([x, y]) => [Math.max(0, x), y]);
}

// Sólido de revolución. Perfil de abajo arriba: [[radio, y], ...]. `flat` da caras planas.
export function lathe(profile, seg = 24, { flat = false, crease = 38, squash = 1, round = 0 } = {}) {
  const s = shape();
  let pts = profile.filter((p, i) => i === 0 || Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]) > 1e-6);
  if (round > 1 && !flat && pts.length > 2 && pts.length < 14) pts = refine(pts, round);
  const nrm = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy);
    nrm.push([dy / l, -dx / l]);
  }
  const cosC = Math.cos((crease * Math.PI) / 180);
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], n = nrm[k];
    const mixN = (o) => {
      if (flat || !o || o[0] * n[0] + o[1] * n[1] < cosC) return n;
      const m = [o[0] + n[0], o[1] + n[1]], l = Math.hypot(m[0], m[1]); return [m[0] / l, m[1] / l];
    };
    const na = mixN(nrm[k - 1]), nb = mixN(nrm[k + 1]);
    for (let i = 0; i < seg; i++) {
      const u0 = (i / seg) * TAU, u1 = ((i + 1) / seg) * TAU, um = (u0 + u1) / 2;
      const P = (q, u) => [q[0] * Math.sin(u), q[1], q[0] * Math.cos(u) * squash];
      const N = (q, u) => v3.norm([q[0] * Math.sin(flat ? um : u), q[1], (q[0] * Math.cos(flat ? um : u)) / squash]);
      const v = [push(s, P(a, u0), N(na, u0)), push(s, P(a, u1), N(na, u1)), push(s, P(b, u1), N(nb, u1)), push(s, P(b, u0), N(nb, u0))];
      if (a[0] > 1e-6) s.i.push(v[0], v[1], v[2]);
      if (b[0] > 1e-6) s.i.push(v[0], v[2], v[3]);
    }
  }
  return s;
}

export function cylinder(r1, r2, h, round = 0, seg = 24, flat = false) {
  const y0 = -h / 2, y1 = h / 2;
  const b = Math.min(round, h / 2, Math.max(r1, 1e-4), Math.max(r2, 1e-4));
  if (b < 1e-4) return lathe([[0, y0], [r1, y0], [r2, y1], [0, y1]], seg, { flat });
  const pr = [[0, y0]];
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pr.push([r1 - b + b * Math.sin(a), y0 + b - b * Math.cos(a)]); }
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pr.push([r2 - b + b * Math.cos(a), y1 - b + b * Math.sin(a)]); }
  pr.push([0, y1]);
  return lathe(pr, seg, { flat });
}

export function torus(R, r, seg = 28, tube = 12, arc = 360, squash = 1) {
  const s = shape(), A = (arc * Math.PI) / 180, closed = arc >= 360;
  for (let i = 0; i <= seg; i++) {
    const u = (i / seg) * A, cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= tube; j++) {
      const v = (j / tube) * TAU, cv = Math.cos(v), sv = Math.sin(v);
      push(s, [(R + r * cv) * cu, (R + r * cv) * su, r * sv * squash], v3.norm([cv * cu, cv * su, sv / squash]));
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i * (tube + 1) + j, b = a + tube + 1;
    s.i.push(a, b, a + 1, a + 1, b, b + 1);
  }
  if (!closed) for (const end of [0, seg]) {
    const u = (end / seg) * A, c = [R * Math.cos(u), R * Math.sin(u), 0];
    const n = end ? [-Math.sin(u), Math.cos(u), 0] : [Math.sin(u), -Math.cos(u), 0];
    const m = push(s, c, n), ring = [];
    for (let j = 0; j <= tube; j++) {
      const v = (j / tube) * TAU;
      ring.push(push(s, [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v) * squash], n));
    }
    for (let j = 0; j < tube; j++) end ? s.i.push(m, ring[j + 1], ring[j]) : s.i.push(m, ring[j], ring[j + 1]);
  }
  return s;
}

// Secciones de tubo: [x, y] en el plano perpendicular, en sentido antihorario
const SECTIONS = {
  round: (seg) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * TAU; return [Math.cos(a), Math.sin(a)]; }),
  diamond: () => [[1, 0], [0, 1], [-1, 0], [0, -1]],
  square: () => [[0.8, -0.8], [0.8, 0.8], [-0.8, 0.8], [-0.8, -0.8]],
  tri: () => [[1, -0.5], [0, 1], [-1, -0.5]],
};

// Tubo a lo largo de un camino [[x, y, z, r, r2?], ...]. r es el ancho y r2 el grosor.
export function tube(points, { seg = 12, steps = 0, section = 'round', up = [0, 0, 1], twist = 0, smooth = true, caps = true } = {}) {
  const s = shape();
  const full = points.map((p) => [p[0], p[1], p[2], p[3] ?? 0.05, p[4] ?? p[3] ?? 0.05]);
  const path = steps || full.length > 2 ? (smooth ? curve(full, steps || (full.length - 1) * 5) : full) : full;
  const sec = SECTIONS[section](seg), hard = section !== 'round', m = sec.length, rings = path.length;
  let side = null;
  const frames = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(rings - 1, i + 1)];
    const t = v3.norm(v3.sub(b, a));
    if (!side) {
      let u = Math.abs(v3.dot(t, v3.norm(up))) > 0.98 ? [1, 0, 0] : up;
      side = v3.norm(v3.cross(t, u));
      if (!Number.isFinite(side[0]) || v3.len(side) < 0.5) side = v3.norm(v3.cross(t, [0, 1, 0]));
    } else side = v3.norm(v3.sub(side, v3.mul(t, v3.dot(side, t))));
    return { t, side, bin: v3.cross(t, side) };
  });
  const at = (i, k) => {
    const p = path[i], f = frames[i], c = sec[((k % m) + m) % m];
    const a = (twist * Math.PI / 180) * (i / Math.max(1, rings - 1)), ca = Math.cos(a), sa = Math.sin(a);
    const x = (c[0] * ca - c[1] * sa) * Math.max(p[3], 1e-5), y = (c[0] * sa + c[1] * ca) * Math.max(p[4], 1e-5);
    return [p[0] + f.side[0] * x + f.bin[0] * y, p[1] + f.side[1] * x + f.bin[1] * y, p[2] + f.side[2] * x + f.bin[2] * y];
  };
  if (hard) {
    for (let i = 0; i < rings - 1; i++) for (let k = 0; k < m; k++) {
      const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k + 1), d = at(i + 1, k);
      const n = v3.norm(v3.cross(v3.sub(c, a), v3.sub(d, b)));
      const q = [push(s, a, n), push(s, b, n), push(s, c, n), push(s, d, n)];
      s.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  } else {
    for (let i = 0; i < rings; i++) for (let k = 0; k < m; k++) {
      const p = path[i], f = frames[i], c = sec[k];
      const prev = path[Math.max(0, i - 1)], next = path[Math.min(rings - 1, i + 1)];
      const dl = v3.dist(prev, next) || 1, slope = (prev[3] - next[3]) / dl;
      const n = v3.norm([0, 1, 2].map((q) => (f.side[q] * c[0]) / Math.max(p[3], 1e-5) * p[4] + f.bin[q] * c[1] + f.t[q] * slope));
      push(s, at(i, k), n);
    }
    for (let i = 0; i < rings - 1; i++) for (let k = 0; k < m; k++) {
      const a = i * m + k, b = i * m + ((k + 1) % m), c = b + m, d = a + m;
      s.i.push(a, b, c, a, c, d);
    }
  }
  if (caps) for (const e of [0, rings - 1]) {
    if (path[e][3] < 1e-4) continue;
    const f = frames[e], n = e ? f.t : v3.mul(f.t, -1);
    const c = push(s, path[e].slice(0, 3), n), ring = [];
    for (let k = 0; k < m; k++) ring.push(push(s, at(e, k), n));
    for (let k = 0; k < m; k++) { const b = ring[(k + 1) % m]; e ? s.i.push(c, ring[k], b) : s.i.push(c, b, ring[k]); }
  }
  return s;
}

// Triangulación por recorte de orejas; el polígono puede ser cóncavo.
export function triangulate(poly) {
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let idx = poly.map((_, i) => i), total = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; total += a[0] * b[1] - b[0] * a[1]; }
  if (total < 0) idx.reverse();
  const out = [];
  let guard = 0;
  while (idx.length > 3 && guard++ < 5000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = poly[ia], b = poly[ib], c = poly[ic];
      if (area(a, b, c) <= 1e-12) continue;
      if (idx.some((j) => j !== ia && j !== ib && j !== ic && area(a, b, poly[j]) >= 0 && area(b, c, poly[j]) >= 0 && area(c, a, poly[j]) >= 0)) continue;
      out.push(ia, ib, ic); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) { idx.splice(0, 1); }
  }
  if (idx.length === 3) out.push(...idx);
  return { tris: out, ccw: total >= 0 };
}

// Polígono 2D con grosor en Z y bisel. `ridge` levanta el centro (hojas de espada, gemas).
export function extrude(outline, depth, { bevel = 0, bend = 0, crease = 30 } = {}) {
  const s = shape();
  let poly = outline.map((p) => [p[0], p[1]]);
  if (!triangulate(poly).ccw) poly.reverse();
  const n = poly.length, inset = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], b = poly[i], c = poly[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2];
    const m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...m) || 1;
    const k = bevel / Math.max(0.45, (m[0] / ml) * n1[0] + (m[1] / ml) * n1[1]);
    inset.push([b[0] + (m[0] / ml) * k, b[1] + (m[1] / ml) * k]);
  }
  const z = depth / 2, zb = Math.max(0, z - bevel * 0.8);
  const { tris } = triangulate(inset);
  for (const side of [1, -1]) {
    const base = s.p.length / 3;
    for (const p of inset) push(s, [p[0], p[1], side * z], [0, 0, side]);
    for (let i = 0; i < tris.length; i += 3) side > 0
      ? s.i.push(base + tris[i], base + tris[i + 1], base + tris[i + 2])
      : s.i.push(base + tris[i], base + tris[i + 2], base + tris[i + 1]);
  }
  const edgeN = poly.map((p, i) => { const q = poly[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  const cosC = Math.cos((crease * Math.PI) / 180);
  const corner = (i, e) => { // normal suave si la esquina es poco marcada
    const o = edgeN[(i + n - 1) % n], q = edgeN[i];
    if (o[0] * q[0] + o[1] * q[1] < cosC) return edgeN[e];
    const m = [o[0] + q[0], o[1] + q[1]], l = Math.hypot(...m); return [m[0] / l, m[1] / l];
  };
  const quadStrip = (A, zA, B, zB, nz) => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ni = corner(i, i), nj = corner(j, i);
      const f = Math.sqrt(1 - nz * nz);
      const q = [
        push(s, [A[i][0], A[i][1], zA], [ni[0] * f, ni[1] * f, nz]), push(s, [A[j][0], A[j][1], zA], [nj[0] * f, nj[1] * f, nz]),
        push(s, [B[j][0], B[j][1], zB], [nj[0] * f, nj[1] * f, nz]), push(s, [B[i][0], B[i][1], zB], [ni[0] * f, ni[1] * f, nz]),
      ];
      s.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  };
  if (bevel > 0) { quadStrip(poly, zb, inset, z, 0.66); quadStrip(inset, -z, poly, -zb, -0.66); }
  quadStrip(poly, -zb, poly, zb, 0);
  if (bend) bendShape(s, bend);
  return s;
}

// Hoja curvada: pétalos, briznas, plumas, aletas. Crece hacia +Y y se curva hacia +Z.
export function leaf(length, width, { bend = 25, fold = 0.15, tip = 1, base = 0.25, thick = 0.012, seg = 8, belly = 0.4 } = {}) {
  const s = shape(), rad = (bend * Math.PI) / 180;
  const cols = [-1, -0.5, 0, 0.5, 1];
  const surf = (t, u) => {
    const w = width / 2 * leafProfile(t, belly, base, tip);
    const a = rad * t, y = rad ? (Math.sin(a) / rad) * length : t * length, z = rad ? ((1 - Math.cos(a)) / rad) * length : 0;
    const lift = fold * w * u * u;
    return [u * w, y - Math.sin(a) * lift, z + Math.cos(a) * lift];
  };
  for (const side of [1, -1]) {
    const b0 = s.p.length / 3;
    for (let j = 0; j <= seg; j++) for (const u of cols) {
      const t = j / seg, e = 0.02;
      const p = surf(t, u), du = v3.sub(surf(t, u + e), surf(t, u - e)), dt = v3.sub(surf(Math.min(1, t + e), u), surf(Math.max(0, t - e), u));
      let nn = v3.cross(du, dt);
      if (v3.len(nn) < 1e-9) nn = [0, -Math.sin(rad * t), Math.cos(rad * t)];
      nn = v3.mul(v3.norm(nn), side);
      push(s, v3.add(p, v3.mul(nn, thick / 2)), nn);
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < 4; i++) {
      const a = b0 + j * 5 + i, b = a + 1, c = a + 5, d = c + 1;
      if (side > 0) s.i.push(a, b, d, a, d, c); else s.i.push(a, d, b, a, c, d);
    }
  }
  return s;
}
function leafProfile(t, belly, base, tip) {
  const up = t < belly ? base + (1 - base) * Math.sin((t / belly) * Math.PI / 2) : 1;
  const down = t > belly ? Math.pow(Math.max(0, Math.cos(((t - belly) / (1 - belly)) * Math.PI / 2)), tip) : 1;
  return Math.max(0.01, up * down);
}

// Roca: esfera facetada, deformada con ruido y con caras cortadas.
export function rock([rx, ry, rz], seed = 1, { detail = 2, rough = 0.28 } = {}) {
  const { verts, faces } = icosphere(detail), noise = new Noise(seed);
  const cuts = Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4 + seed, y = Math.sin(i * 1.7 + seed) * 0.8, r = Math.sqrt(1 - y * y);
    return { n: [Math.cos(a) * r, y, Math.sin(a) * r], d: 0.74 + 0.18 * Math.abs(Math.sin(i * 3.1 + seed)) };
  });
  const q = verts.map((v) => {
    let k = 1 + rough * noise.n3(v[0] * 1.6 + 5, v[1] * 1.6, v[2] * 1.6);
    let p = v3.mul(v, k);
    for (const c of cuts) { const d = v3.dot(p, c.n) - c.d; if (d > 0) p = v3.sub(p, v3.mul(c.n, d)); }
    return [p[0] * rx, p[1] * ry, p[2] * rz];
  });
  return flatShape(q, faces);
}
export function icosphere(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  const verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v3.norm);
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) {
    const mid = new Map(), next = [];
    const m = (a, b) => {
      const k = a < b ? a * 65536 + b : b * 65536 + a;
      if (!mid.has(k)) { mid.set(k, verts.length); verts.push(v3.norm(v3.add(verts[a], verts[b]))); }
      return mid.get(k);
    };
    for (const [a, b, c] of faces) { const x = m(a, b), y = m(b, c), z = m(c, a); next.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
    faces = next;
  }
  return { verts, faces };
}
export function flatShape(verts, faces) {
  const s = shape();
  for (const [a, b, c] of faces) {
    const A = verts[a], B = verts[b], C = verts[c], cr = v3.cross(v3.sub(B, A), v3.sub(C, A));
    if (v3.len(cr) < 1e-12) continue;
    const n = v3.norm(cr);
    s.i.push(push(s, A, n), push(s, B, n), push(s, C, n));
  }
  return s;
}

// Cristal: prisma con punta, de caras planas
export function crystal(r, h, sides = 6, tip = 0.35, seed = 0) {
  const top = h * (1 - tip), k = 0.86 + 0.1 * Math.sin(seed * 5.3);
  return lathe([[0, 0], [r * 0.72, 0], [r, h * 0.16], [r * k, top], [0, h]], sides, { flat: true });
}

// Gema tallada (corona, mesa y pabellón)
export function gem(r, h, sides = 8) {
  return lathe([[0, -h * 0.62], [r, h * 0.05], [r * 0.98, h * 0.09], [r * 0.6, h * 0.38], [0, h * 0.38]], sides, { flat: true });
}

// Curva una pieza alrededor del eje X según su altura
export function bendShape(s, deg) {
  let y1 = 0; for (let i = 1; i < s.p.length; i += 3) y1 = Math.max(y1, Math.abs(s.p[i]));
  if (y1 < 1e-6) return s;
  const k = (deg * Math.PI) / 180 / y1;
  for (let i = 0; i < s.p.length; i += 3) {
    const a = s.p[i + 1] * k, z = s.p[i + 2], R = 1 / k;
    s.p[i + 1] = Math.sin(a) * (R - z); s.p[i + 2] = R - Math.cos(a) * (R - z);
    const ny = s.n[i + 1], nz = s.n[i + 2], c = Math.cos(a), q = Math.sin(a);
    s.n[i + 1] = ny * c - nz * q; s.n[i + 2] = ny * q + nz * c;
  }
  return s;
}
