// Dibujo a tinta por software: colores lisos en dos tonos, sombra recortada y una línea que engorda en el lado
// oscuro, como la de un lápiz. Los dibujos de la ropa se calculan punto a punto, así que salen nítidos a cualquier tamaño.
import { Bitmap } from '../core/bitmap.js';
import { hexToLin } from '../core/color.js';
import { v3, clamp } from '../core/math.js';
import { poseModel, FLAG_EYE, FLAG_LINE } from '../sculpt/sculpt.js';
import { pattern } from '../sculpt/materials.js';
import { viewBasis, project, raster } from './raster.js';

const GAMMA = Uint8ClampedArray.from({ length: 4097 }, (_, i) => { const x = i / 4096; return 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055); }), toByte = (x) => GAMMA[x <= 0 ? 0 : x >= 1 ? 4096 : (x * 4096) | 0];
const COOL = [0.6, 0.53, 0.72], FAINT = { fur: 0.42, noise: 0.5, grass: 0.6, leaf: 0.7, lava: 1, marble: 0.8, wood: 0.8 }, SOFT = new Set(['gradient', 'rainbow', 'marble', 'lava']);

/** Mapa de sombras a lo largo de la luz: dice si a un punto le da */
function shadows(model, pos, L, skip, Z = 1024) {
  const right = v3.norm(v3.cross(Math.abs(L[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], L)), up = v3.cross(L, right), p = project(pos, { dir: L, right, up }); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; }
  const size = Math.max(x1 - x0, y1 - y0, 1e-6), s = (Z - 6) / size, ox = 3 - x0 * s, oy = Z - 3 + y0 * s, { depth } = raster(p, model.idx, Z, Z, s, ox, oy, { skip, cull: false });
  return (x, y, z, bias) => { const X = (ox + (x * right[0] + y * right[1] + z * right[2]) * s) | 0, Y = (oy - (x * up[0] + y * up[1] + z * up[2]) * s) | 0; return X < 0 || Y < 0 || X >= Z || Y >= Z || depth[Y * Z + X] < x * L[0] + y * L[1] + z * L[2] + bias * size; };
}

/** Lo que ocupa una figura en pantalla con todas sus posturas: así no tiembla al animarse */
export function boxOf(model, poses, { yaw = 24, pitch = 10 } = {}) {
  const view = viewBasis(yaw, pitch), b = [1e9, -1e9, 1e9, -1e9, 1e9];
  for (const pose of poses) { const { pos } = poseModel(model, pose), p = project(pos, view); for (let i = 0; i < p.length; i += 3) { if (p[i] < b[0]) b[0] = p[i]; if (p[i] > b[1]) b[1] = p[i]; if (p[i + 1] < b[2]) b[2] = p[i + 1]; if (p[i + 1] > b[3]) b[3] = p[i + 1]; if (pos[i + 1] < b[4]) b[4] = pos[i + 1]; } }
  return b;
}

/**
 * Dibuja un modelo de buildModel. `grosor`: el de la línea (1 = normal) · `trama`: puntos de imprenta en la sombra (0–1)
 * `tinta`: color de la línea · `suelo`: recoge la sombra en el suelo · `caja`: encuadre fijo de boxOf.
 * Devuelve { dibujo, sombra, oscuro, marco }: la sombra del suelo (0–1) y la de la figura (0–2), por píxel
 */
export function renderToon(model, { pose = null, caja = null, width = 1024, height = width, yaw = 24, pitch = 10, ss = 2, margin = 0.84, baja = 0.012, grosor = 1, light = [-0.5, 0.7, 0.95], tinta = '#2b1d33', trama = 0, suelo = true, contraste = 1 } = {}) {
  const W = width * ss, H = height * ss, N = W * H, { idx, triMat, triField, triPart, triFlag, loc, fields, materials } = model, { pos, nor } = poseModel(model, pose), view = viewBasis(yaw, pitch), { right: R, up: U, dir: D } = view, proj = project(pos, view);
  let [x0, x1, y0, y1, base] = caja || boxOf(model, [pose], { yaw, pitch });
  const scale = Math.min((W * margin) / Math.max(1e-6, x1 - x0), (H * margin) / Math.max(1e-6, y1 - y0)), ox = W / 2 - ((x0 + x1) / 2) * scale, oy = H / 2 + ((y0 + y1) / 2) * scale + H * baja, size = Math.max(x1 - x0, y1 - y0) * scale, k = Math.min(W, H) / 1024;
  const clear = materials.map((m) => m.glass > 0.25), some = clear.some(Boolean), G = raster(proj, idx, W, H, scale, ox, oy, some ? { skip: (t) => clear[triMat[t]] } : {}), GT = some ? raster(proj, idx, W, H, scale, ox, oy, { skip: (t) => !clear[triMat[t]] }) : null;
  const L = v3.norm([0, 1, 2].map((i) => R[i] * light[0] + U[i] * light[1] + D[i] * light[2])), HV = v3.norm(v3.add(L, D)), lit = shadows(model, pos, L, some ? (t) => clear[triMat[t]] : null), mats = materials.map((m) => ({ m, lin: m.lin, lin2: m.lin2, faint: FAINT[m.pattern] ?? 1, soft: SOFT.has(m.pattern), gloss: m.metal > 0.5 ? 0 : m.rough < 0.5 ? 1 : 0 }));

  // ---- color de cada punto: el suyo, el de sombra o un brillo recortado
  const rgb = new Float32Array(N * 3), nrm = new Float32Array(N * 3), key = new Int32Array(N).fill(-1), dark = new Uint8Array(N), c = [0, 0, 0];
  const shade = (B, o) => {
    const t = B.tri[o], a = idx[t * 3], b = idx[t * 3 + 1], d = idx[t * 3 + 2], u = B.u[o], v = B.v[o], w = 1 - u - v, lx = loc[a * 3] * w + loc[b * 3] * u + loc[d * 3] * v, ly = loc[a * 3 + 1] * w + loc[b * 3 + 1] * u + loc[d * 3 + 1] * v, lz = loc[a * 3 + 2] * w + loc[b * 3 + 2] * u + loc[d * 3 + 2] * v;
    let nx = nor[a * 3] * w + nor[b * 3] * u + nor[d * 3] * v, ny = nor[a * 3 + 1] * w + nor[b * 3 + 1] * u + nor[d * 3 + 1] * v, nz = nor[a * 3 + 2] * w + nor[b * 3 + 2] * u + nor[d * 3 + 2] * v; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const m = triField[t] >= 0 ? fields[triField[t]].material(lx, ly, lz) : triMat[t], Q = mats[m], M = Q.m, pt = pattern(M, lx, ly, lz, nx, ny, nz); let p = M.linBands ? 0 : pt.m; if (!Q.soft && !M.linBands) p = clamp((p - 0.5) * 3 + 0.5); p *= Q.faint; const A = M.linBands ? M.linBands[pt.m] : Q.lin, s = 0.5 + 0.5 * pt.s;
    for (let i = 0; i < 3; i++) c[i] = (A[i] + (Q.lin2[i] - A[i]) * p) * s;
    const px = pos[a * 3] * w + pos[b * 3] * u + pos[d * 3] * v, py = pos[a * 3 + 1] * w + pos[b * 3 + 1] * u + pos[d * 3 + 1] * v, pz = pos[a * 3 + 2] * w + pos[b * 3 + 2] * u + pos[d * 3 + 2] * v, nl = nx * L[0] + ny * L[1] + nz * L[2], eye = triFlag[t] === FLAG_EYE; let sombra = 0;
    if (M.emit + M.emit2 * p > 0.35) { const g = 1.06 + 0.2 * Math.max(0, nx * D[0] + ny * D[1] + nz * D[2]); for (let i = 0; i < 3; i++) c[i] = Math.min(1, c[i] * g + 0.03); } else if (M.metal > 0.5) { // el metal se pinta a franjas: suelo, horizonte, cielo y destello
      const nd = 2 * (nx * D[0] + ny * D[1] + nz * D[2]), r = ny * nd - D[1], sp = nx * HV[0] + ny * HV[1] + nz * HV[2], g = r < -0.35 ? 0.5 : r < -0.1 ? 0.3 : r < 0.42 ? 0.78 : 1.12; for (let i = 0; i < 3; i++) c[i] = Math.min(1, c[i] * g + (sp > 0.965 ? 0.55 : 0.02)); if (g < 0.6) sombra = 1;
    } else {
      const luz = nl > 0.06 && lit(px + nx * 0.012, py + ny * 0.012, pz + nz * 0.012, 0.006); if (!luz && !eye) { sombra = nl < -0.55 ? 2 : 1; const q = sombra === 2 ? 0.8 : 1; for (let i = 0; i < 3; i++) c[i] *= (1 + (COOL[i] - 1) * contraste) * q; } else if (Q.gloss && !eye) { const sp = nx * HV[0] + ny * HV[1] + nz * HV[2]; if (sp > 0.972) for (let i = 0; i < 3; i++) c[i] += (1 - c[i]) * 0.55; }
    }
    return { m, nx, ny, nz, sombra, eye, line: triFlag[t] === FLAG_LINE };
  };
  for (let o = 0; o < N; o++) { if (G.tri[o] < 0) continue; const s = shade(G, o); rgb[o * 3] = c[0]; rgb[o * 3 + 1] = c[1]; rgb[o * 3 + 2] = c[2]; nrm[o * 3] = s.nx; nrm[o * 3 + 1] = s.ny; nrm[o * 3 + 2] = s.nz; key[o] = (s.m << 2) | (s.eye ? 1 : 0) | (s.line ? 2 : 0); dark[o] = s.sombra; }

  // ---- la línea: silueta, escalones entre piezas y cambios de color, cada una con su grosor
  const ink = new Float32Array(N), slope = (o, i, j) => { const z = Math.max(0.1, nrm[o * 3] * D[0] + nrm[o * 3 + 1] * D[1] + nrm[o * 3 + 2] * D[2]); return ((nrm[o * 3] * U[0] + nrm[o * 3 + 1] * U[1] + nrm[o * 3 + 2] * U[2]) * j - (nrm[o * 3] * R[0] + nrm[o * 3 + 1] * R[1] + nrm[o * 3 + 2] * R[2]) * i) / z; }, near = 0.0075 * size;
  const stamp = (X, Y, r, f = 1) => { const n = Math.ceil(r + 0.5); for (let j = -n; j <= n; j++) { const y = Y + j; if (y < 0 || y >= H) continue; for (let i = -n; i <= n; i++) { const x = X + i; if (x < 0 || x >= W) continue; const q = clamp(r + 0.5 - Math.sqrt(i * i + j * j)) * f, o = y * W + x; if (q > ink[o]) ink[o] = q; } } };
  const edge = (o, q, x, y, i, j) => {
    const a = G.tri[o], b = G.tri[q]; if (a < 0 && b < 0) return; if (a < 0 || b < 0) { const s = a < 0 ? -1 : 1, luz = clamp((i * -0.62 + j * -0.78) * s, -1, 1); stamp(x, y, (3.05 - 0.85 * luz) * k * grosor); return; } // más fina donde da la luz
    const ka = key[o], kb = key[q]; if ((ka | kb) & 2) return; const d = (G.depth[q] - G.depth[o]) * scale, p = Math.min(Math.abs(d - slope(o, i, j)), Math.abs(d - slope(q, i, j))), other = triPart[a] !== triPart[b], same = ka >> 2 === kb >> 2, ojos = (ka & 1) + (kb & 1);
    if (ojos === 2) return; if (p > near * (other ? 1 : 1.7)) { stamp(x, y, (p > near * 6 ? 2.35 : 1.75) * k * grosor); return; } if (!same) { const u = o * 3, v = q * 3, dif = Math.abs(Math.sqrt(rgb[u]) - Math.sqrt(rgb[v])) + Math.abs(Math.sqrt(rgb[u + 1]) - Math.sqrt(rgb[v + 1])) + Math.abs(Math.sqrt(rgb[u + 2]) - Math.sqrt(rgb[v + 2])); if (dif > 0.16) stamp(x, y, (ojos ? 1.1 : 1.0) * k * grosor, 0.8); return; }
    if (nrm[o * 3] * nrm[q * 3] + nrm[o * 3 + 1] * nrm[q * 3 + 1] + nrm[o * 3 + 2] * nrm[q * 3 + 2] < 0.55) stamp(x, y, 0.95 * k * grosor, 0.75);
  };
  if (grosor > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (x + 1 < W) edge(o, o + 1, x, y, 1, 0); if (y + 1 < H) edge(o, o + W, x, y, 0, 1); }

  // ---- lo transparente, por encima
  const alpha = new Float32Array(N); for (let o = 0; o < N; o++) alpha[o] = G.tri[o] >= 0 ? 1 : 0;
  if (GT) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; if (GT.tri[o] < 0 || GT.depth[o] <= G.depth[o]) { if (GT.tri[o] < 0 && ((x && GT.tri[o - 1] >= 0 && GT.depth[o - 1] > G.depth[o - 1]) || (y && GT.tri[o - W] >= 0 && GT.depth[o - W] > G.depth[o - W]))) stamp(x, y, 1.7 * k * grosor, 0.85); continue; }
    if (x + 1 < W && GT.tri[o + 1] < 0) stamp(x, y, 1.7 * k * grosor, 0.85); if (y + 1 < H && GT.tri[o + W] < 0) stamp(x, y, 1.7 * k * grosor, 0.85); const s = shade(GT, o), sp = s.nx * HV[0] + s.ny * HV[1] + s.nz * HV[2], nv = Math.max(0, s.nx * D[0] + s.ny * D[1] + s.nz * D[2]), q = sp > 0.955 ? 0.85 : 0.34 + 0.34 * (1 - nv) ** 2, h = sp > 0.955 ? 1 : 0, A = alpha[o];
    for (let i = 0; i < 3; i++) { const u = h || c[i]; rgb[o * 3 + i] = A ? rgb[o * 3 + i] * (1 - q) + u * q : u; } alpha[o] = A + (1 - A) * q;
  }

  // ---- la sombra del suelo, y todo junto a su tamaño
  const out = new Bitmap(width, height), sombra = new Float32Array(width * height), oscuro = new Float32Array(width * height), T = hexToLin(tinta), cell = 7.5 * k, S2 = ss * ss, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let r = 0, g = 0, b = 0, a = 0, su = 0, os = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
      const X = x * ss + i, Y = y * ss + j, o = Y * W + X, al = alpha[o], n = ink[o]; os += dark[o]; let q0 = rgb[o * 3], q1 = rgb[o * 3 + 1], q2 = rgb[o * 3 + 2];
      if (trama && dark[o]) { const u = (X + Y) / cell, v = (X - Y) / cell, e = Math.hypot(u - Math.round(u), v - Math.round(v)); if (e < (dark[o] === 2 ? 0.44 : 0.33)) { const f = 1 - 0.42 * trama; q0 *= f; q1 *= f; q2 *= f; } }
      if (n > 0) { q0 = q0 * 0.12 * n * al + T[0] * n * (1 - 0.12 * al) + q0 * (1 - n) * al; q1 = q1 * 0.12 * n * al + T[1] * n * (1 - 0.12 * al) + q1 * (1 - n) * al; q2 = q2 * 0.12 * n * al + T[2] * n * (1 - 0.12 * al) + q2 * (1 - n) * al; const t = al + (1 - al) * n; r += q0; g += q1; b += q2; a += t; } else { r += q0 * al; g += q1 * al; b += q2 * al; a += al; }
      if (suelo && al < 1 && D[1] > 0.02) { const px = (X + 0.5 - ox) / scale, py = (oy - Y - 0.5) / scale, t = (base - px * R[1] - py * U[1]) / D[1], wx = px * R[0] + py * U[0] + D[0] * t, wz = px * R[2] + py * U[2] + D[2] * t; if (!lit(wx, base, wz, 0.004)) su++; }
    }
    const p = (y * width + x) * 4; if (a > 0) { out.data[p] = toByte(r / a); out.data[p + 1] = toByte(g / a); out.data[p + 2] = toByte(b / a); out.data[p + 3] = Math.round((255 * a) / S2); } sombra[y * width + x] = su / S2; oscuro[y * width + x] = os / S2;
  }
  return { dibujo: out, sombra, oscuro, marco: { cx: (cx * scale + ox) / ss, cy: (oy - cy * scale) / ss, w: ((x1 - x0) * scale) / ss, h: ((y1 - y0) * scale) / ss, pie: (oy - y0 * scale) / ss } };
}
