// De escultura a pixel art. No es un render reducido: cada píxel elige un tono de la rampa de su
// material, se limpian los píxeles sueltos, se perfila por profundidad y los ojos se dibujan
// a mano según el tamaño del sprite.
import { Bitmap, rgba } from '../core/bitmap.js';
import { ramp, reducePalette, hexToLab, nearestIndex, mixHex, shiftHex } from '../core/color.js';
import { quat, v3, m4, clamp } from '../core/math.js';
import { poseModel, FLAG_EYE, FLAG_LINE } from '../sculpt/sculpt.js';
import { pattern } from '../sculpt/materials.js';
import { viewBasis, project, raster } from './raster.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

export function rampsFor(materials, tones) {
  return materials.map((m) => {
    const one = (hex, emit) => {
      if (emit > 0.5) { // lo que brilla no tiene sombra: del color saturado a un núcleo más claro
        const low = shiftHex(hex, { light: -0.1, hue: -10 }), high = shiftHex(hex, { light: 0.15, chroma: 0.72, hue: 8 });
        return Array.from({ length: tones }, (_, i) => { const k = i / (tones - 1); return k < 0.55 ? mixHex(low, hex, k / 0.55) : mixHex(hex, high, (k - 0.55) / 0.45); });
      }
      return ramp(hex, tones, { contrast: m.metal ? 1.32 : m.glass ? 1.2 : 1, ...(m.exact ? { mid: faithful(tones).mid } : {}) });
    };
    return m.bands ? m.bands.map((hex) => one(hex, m.emit)) : [one(m.color, m.emit), one(m.color2, m.emit + m.emit2)];
  });
}

// Materiales «fieles» (exact): en un cuerpo de caras planas, la de delante sale justo del color pedido, la de
// arriba un tono más clara y la del costado más oscura, sea cual sea el tamaño del sprite
const FAITHFUL = { 3: { dim: 0.06, mid: 0.5 }, 4: { dim: 0.225, mid: 1 / 3, all: true }, 5: { dim: 0.12, mid: 0.5 }, 6: { dim: 0.06, mid: 0.6 } };
const faithful = (T) => FAITHFUL[T] || { dim: 0, mid: Math.floor(0.62 * T) / Math.max(1, T - 1) };

// Encuadre común para todas las posturas de una animación
export function fitView(model, poses, { yaw = 0, pitch = 0, width, height, margin = 2, scale: fixed = 0, ground = null }) {
  const view = viewBasis(yaw, pitch);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const pose of poses) {
    const p = project(poseModel(model, pose).pos, view);
    for (let i = 0; i < p.length; i += 3) {
      if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i];
      if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1];
    }
  }
  const w = width - margin * 2, h = height - margin * 2;
  const scale = fixed || Math.min(w / Math.max(1e-6, x1 - x0), h / Math.max(1e-6, y1 - y0));
  // El eje de la figura cae entre dos píxeles: de frente sale simétrica
  const ox = Math.round(width / 2 - ((x0 + x1) / 2) * scale);
  const oy = ground === null ? Math.round(height / 2 + ((y0 + y1) / 2) * scale) : ground;
  return { view, scale, ox, oy };
}

export function renderSprite(model, {
  pose = null, width = 64, height = width, yaw = 0, pitch = 0, fit = null, margin = 2, ss = 0,
  tones = 0, light = [-0.55, 0.75, 0.6], outline = 'color', dither = 0, rim = true, shadow = true, inner = true, ramps = null, data = false,
} = {}) {
  const f = fit || fitView(model, [pose], { yaw, pitch, width, height, margin });
  const { view, scale, ox, oy } = f, W = width, H = height;
  const S = ss || (Math.max(W, H) <= 48 ? 6 : Math.max(W, H) <= 128 ? 4 : 3);
  const T = tones || (scale * Math.max(...model.bounds.size) < 26 ? 4 : scale * Math.max(...model.bounds.size) < 54 ? 5 : 6);
  const R = ramps || rampsFor(model.materials, T);
  const posed = poseModel(model, pose), proj = project(posed.pos, view);
  const thin = model.lines.map((l) => l.r * scale < 0.8);
  const skipLines = thin.some(Boolean);
  const skip = (t) => model.triFlag[t] === FLAG_EYE || (skipLines && model.triFlag[t] === FLAG_LINE);
  const G = raster(proj, model.idx, W * S, H * S, scale * S, ox * S, oy * S, { skip });
  const L = v3.norm([
    view.right[0] * light[0] + view.up[0] * light[1] + view.dir[0] * light[2],
    view.right[1] * light[0] + view.up[1] * light[1] + view.dir[1] * light[2],
    view.right[2] * light[0] + view.up[2] * light[1] + view.dir[2] * light[2],
  ]);
  const shade = shadow ? shadowMap(model, posed, L, skip) : null;

  const N = W * H;
  const key = new Int32Array(N).fill(-1), part = new Int32Array(N).fill(-1), band = new Int8Array(N), depth = new Float32Array(N).fill(-1e9);
  const tone = new Float32Array(N), nrm = new Float32Array(N * 3);
  const { idx, triMat, triField, triPart, loc, fields, materials } = model, nor = posed.nor, pos = posed.pos;
  const keys = new Int32Array(S * S), cnt = new Int32Array(S * S), acc = new Float64Array(S * S * 9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let nk = 0, total = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const o = (y * S + j) * W * S + x * S + i, t = G.tri[o];
      if (t < 0) continue;
      total++;
      const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], u = G.u[o], v = G.v[o], w = 1 - u - v;
      const lx = loc[a * 3] * w + loc[b * 3] * u + loc[c * 3] * v;
      const ly = loc[a * 3 + 1] * w + loc[b * 3 + 1] * u + loc[c * 3 + 1] * v;
      const lz = loc[a * 3 + 2] * w + loc[b * 3 + 2] * u + loc[c * 3 + 2] * v;
      const nx = nor[a * 3] * w + nor[b * 3] * u + nor[c * 3] * v;
      const ny = nor[a * 3 + 1] * w + nor[b * 3 + 1] * u + nor[c * 3 + 1] * v;
      const nz = nor[a * 3 + 2] * w + nor[b * 3 + 2] * u + nor[c * 3 + 2] * v;
      const m = triField[t] >= 0 ? fields[triField[t]].material(lx, ly, lz) : triMat[t];
      const pt = pattern(materials[m], lx, ly, lz, nx, ny, nz);
      const mix = pt.m + (materials[m].pattern === 'gradient' ? BAYER[(y & 3) * 4 + (x & 3)] * 0.26 : 0);
      const id = ((m * 8 + (materials[m].bands ? pt.m : mix > 0.5 ? 1 : 0)) << 12) | (triPart[t] & 4095);
      let k = 0; while (k < nk && keys[k] !== id) k++;
      if (k === nk) { keys[nk++] = id; cnt[k] = 0; acc.fill(0, k * 9, k * 9 + 9); }
      cnt[k]++;
      const q = k * 9;
      acc[q] += nx; acc[q + 1] += ny; acc[q + 2] += nz; acc[q + 3] += G.depth[o]; acc[q + 4] += pt.s;
      if (shade) {
        const px = pos[a * 3] * w + pos[b * 3] * u + pos[c * 3] * v, py = pos[a * 3 + 1] * w + pos[b * 3 + 1] * u + pos[c * 3 + 1] * v, pz = pos[a * 3 + 2] * w + pos[b * 3 + 2] * u + pos[c * 3 + 2] * v;
        acc[q + 5] += shade(px, py, pz);
      } else acc[q + 5] += 1;
    }
    const o = y * W + x;
    if (total < S * S * 0.42) continue;
    let best = 0; for (let k = 1; k < nk; k++) if (cnt[k] > cnt[best]) best = k;
    // El material gana por suma de sus piezas, no por pieza suelta
    const c = cnt[best], q = best * 9;
    key[o] = keys[best] >> 12; part[o] = keys[best] & 4095; depth[o] = acc[q + 3] / c;
    const n = v3.norm([acc[q], acc[q + 1], acc[q + 2]]);
    nrm[o * 3] = n[0]; nrm[o * 3 + 1] = n[1]; nrm[o * 3 + 2] = n[2];
    tone[o] = lighting(materials[key[o] >> 3], n, L, view, acc[q + 5] / c) * (0.35 + 0.65 * (acc[q + 4] / c)) + (acc[q + 4] / c - 1) * 0.35;
  }

  crumbs(key, part, depth, W, H, scale * Math.max(...model.bounds.size) < 44 ? 1 : 3);

  // Pendiente de cada píxel en pantalla: así una cara inclinada no se confunde con un escalón
  const px = 1 / scale, rad = Math.max(1, Math.round(Math.max(W, H) / 22)), slope = new Float32Array(N * 2);
  for (let o = 0; o < N; o++) {
    if (key[o] < 0) continue;
    const n = [nrm[o * 3], nrm[o * 3 + 1], nrm[o * 3 + 2]], z = Math.max(0.12, v3.dot(n, view.dir));
    slope[o * 2] = -v3.dot(n, view.right) / z; slope[o * 2 + 1] = v3.dot(n, view.up) / z;
  }
  // Cuánto sobresale el vecino q respecto al plano de o, en píxeles
  const step = (o, q, i, j) => {
    const d = (depth[q] - depth[o]) * scale;
    return Math.min(d - (slope[o * 2] * i + slope[o * 2 + 1] * j), d - (slope[q * 2] * i + slope[q * 2 + 1] * j));
  };
  // Oclusión: lo que queda hundido respecto a su entorno se oscurece
  const hop = Math.max(1, Math.round(rad / 3)); // en figuras grandes basta con mirar a saltos
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; if (key[o] < 0) continue;
    let sum = 0, n = 0;
    for (let j = -rad; j <= rad; j += hop) for (let i = -rad; i <= rad; i += hop) {
      const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const q = yy * W + xx; if (key[q] < 0) continue;
      sum += clamp(step(o, q, i, j) / (rad * 1.6), 0, 1); n++;
    }
    tone[o] -= 0.26 * Math.min(1, (sum / n) * 1.7);
  }
  for (let o = 0; o < N; o++) {
    if (key[o] < 0) continue;
    const m = materials[key[o] >> 3];
    let v = tone[o] + (dither ? BAYER[((o / W) & 3) * 4 + ((o % W) & 3)] * dither * (1 / T) * 1.6 : 0);
    if (m.exact) { const { dim, all } = faithful(T); v -= dim * (all ? 1 : clamp((v - 0.35) / 0.2, 0, 1)); }
    if (m.emit + (key[o] & 7 ? m.emit2 : 0) > 0.5) v = 0.28 + 0.62 * Math.max(0, nrm[o * 3] * view.dir[0] + nrm[o * 3 + 1] * view.dir[1] + nrm[o * 3 + 2] * view.dir[2]) ** 1.5;
    band[o] = clamp(Math.floor(v * T), 0, T - 1);
  }
  clean(band, key, W, H);

  // Líneas interiores: el borde de lo que está detrás
  if (inner) {
    const next = band.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x; if (key[o] < 0) continue;
      let cutNear = 0;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const q = yy * W + xx; if (key[q] < 0) continue;
        const d = step(o, q, i, j);
        const other = part[q] !== part[o], same = key[q] >> 3 === key[o] >> 3;
        if (d > 3.2 || (other && d > (same ? 0.7 : 1.6))) cutNear = Math.max(cutNear, d > 5 && same ? 2 : 1);
      }
      if (cutNear) next[o] = Math.max(0, band[o] - 1 - cutNear);
    }
    band.set(next);
  }

  const bmp = new Bitmap(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; if (key[o] < 0) continue;
    const r = R[key[o] >> 3][key[o] & 7];
    let color = r[band[o]];
    // Luz de contorno fría en el lado de sombra
    if (rim && T >= 5 && band[o] <= 2) {
      const n = [nrm[o * 3], nrm[o * 3 + 1], nrm[o * 3 + 2]], nv = v3.dot(n, view.dir), side = v3.dot(n, view.right) - 0.25 * v3.dot(n, view.up);
      const open = x + 1 >= W || key[o + 1] < 0 || depth[o + 1] < depth[o] - 4 * px;
      if (open && nv < 0.62 && side > 0.55) color = mixHex(r[Math.min(T - 1, band[o] + 1)], '#8fb8ff', 0.28);
    }
    bmp.set(x, y, color);
  }

  // Trazos finos
  if (skipLines) model.lines.forEach((l, i) => {
    if (!thin[i] || l.r * scale < 0.13) return;
    const m = posed.mats ? posed.mats[l.bone] : null, col = materials[l.mat].color;
    const pts = l.path.map((p) => { const w = m ? m4.point(m, p) : p; return [ox + v3.dot(w, view.right) * scale, oy - v3.dot(w, view.up) * scale, v3.dot(w, view.dir)]; });
    for (let k = 0; k < pts.length - 1; k++) {
      const [a, b] = [pts[k], pts[k + 1]], steps = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 1.5));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, x = Math.floor(a[0] + (b[0] - a[0]) * t), y = Math.floor(a[1] + (b[1] - a[1]) * t), z = a[2] + (b[2] - a[2]) * t;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const d = depth[y * W + x];
        if (d < -1e8 ? l.free : z > d - 3 * px) bmp.set(x, y, col);
      }
    }
  });

  const eyes = [];
  for (const e of model.eyes) {
    const m = posed.mats ? posed.mats[e.bone] : null;
    const at = m ? m4.point(m, e.at) : e.at, dir = m ? v3.norm(m4.dir(m, e.dir)) : e.dir;
    const facing = v3.dot(dir, view.dir);
    if (facing < 0.08) continue;
    const x = ox + v3.dot(at, view.right) * scale, y = oy - v3.dot(at, view.up) * scale, z = v3.dot(at, view.dir);
    const xi = clamp(Math.floor(x), 0, W - 1), yi = clamp(Math.floor(y), 0, H - 1);
    if (depth[yi * W + xi] > z + e.r * 1.4 + 2 * px) continue; // tapado por otra pieza
    eyes.push({ e, x, y, w: 2 * e.r * scale * (0.45 + 0.55 * Math.min(1, facing * 1.15)), h: 2 * e.r * scale * (e.tall ?? 1.15), look: v3.dot(dir, view.right) });
  }
  for (const k of eyes) stampEye(bmp, k, ox);

  if (outline !== 'none') drawOutline(bmp, key, band, R, T, W, H, outline, eyes.length ? bmp : null);
  return data ? { bmp, key, depth, band, fit: f, view, tones: T } : bmp;
}

function lighting(m, n, L, view, lit) {
  const nl = v3.dot(n, L), nv = Math.max(0, v3.dot(n, view.dir));
  if (m.blade) return 0.5 + 0.42 * nl; // hoja plana: sin reflejos que la ennegrezcan
  if (m.metal) {
    // Metal: franjas de cielo y suelo reflejadas
    const r = v3.sub(v3.mul(n, 2 * v3.dot(n, view.dir)), view.dir), h = r[1];
    let v = 0.46 + 0.26 * Math.sin(h * 2.4 + 0.5) + 0.3 * nl;
    if (h > -0.68 && h < -0.42) v -= 0.24; // horizonte oscuro
    const s = Math.max(0, v3.dot(r, L)); v += 0.55 * Math.pow(s, 14);
    return v * (0.55 + 0.45 * lit);
  }
  const wrap = 0.3 + 0.7 * m.sss, d = clamp((nl + wrap) / (1 + wrap)) * (0.66 + 0.34 * lit);
  let v = 0.21 + 0.12 * (0.5 + 0.5 * n[1]) + 0.55 * d;
  if (m.rough < 0.55 || m.glass) {
    const h = v3.norm(v3.add(L, view.dir)), s = Math.max(0, v3.dot(n, h));
    v += (0.55 - 0.6 * m.rough + 0.3 * m.glass) * Math.pow(s, 10 + 40 * (1 - m.rough)) * lit;
  }
  if (m.glass) v += 0.22 * m.glass * Math.pow(1 - nv, 2);
  return v;
}

// Mapa de sombras desde la luz; devuelve cuánta luz recibe un punto (0..1)
function shadowMap(model, posed, L, skip) {
  const up = Math.abs(L[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], right = v3.norm(v3.cross(up, L));
  const view = { dir: L, right, up: v3.cross(L, right) }, p = project(posed.pos, view);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  const Z = 160, size = Math.max(x1 - x0, y1 - y0, 1e-6), s = (Z - 4) / size, ox = 2 - x0 * s, oy = Z - 2 + y0 * s;
  const { depth } = raster(p, model.idx, Z, Z, s, ox, oy, { skip });
  const bias = size * 0.028;
  return (x, y, z) => {
    const u = ox + (x * view.right[0] + y * view.right[1] + z * view.right[2]) * s;
    const v = oy - (x * view.up[0] + y * view.up[1] + z * view.up[2]) * s;
    const d = x * L[0] + y * L[1] + z * L[2] + bias;
    let lit = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const X = Math.floor(u - 0.5 + i), Y = Math.floor(v - 0.5 + j);
      if (X < 0 || Y < 0 || X >= Z || Y >= Z || depth[Y * Z + X] < d) lit += 0.25;
    }
    return lit;
  };
}

// Migas: puntitos separados de la figura que son la punta asomada de una pieza mayor. Las gotas de
// lluvia o las chispas, que son piezas enteras, se quedan.
function crumbs(key, part, depth, W, H, max) {
  const seen = new Uint8Array(W * H), total = new Map(), small = []; let groups = 0;
  for (let o = 0; o < key.length; o++) if (key[o] >= 0) total.set(part[o], (total.get(part[o]) || 0) + 1);
  for (let s = 0; s < key.length; s++) {
    if (key[s] < 0 || seen[s]) continue;
    const list = [s]; seen[s] = 1; groups++;
    for (let n = 0; n < list.length; n++) {
      const o = list[n], x = o % W, y = (o / W) | 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const X = x + i, Y = y + j, q = Y * W + X;
        if (X < 0 || Y < 0 || X >= W || Y >= H || key[q] < 0 || seen[q]) continue;
        seen[q] = 1; list.push(q);
      }
    }
    if (list.length <= max) small.push(list);
  }
  if (groups < 2) return;
  for (const list of small) if (list.every((o) => total.get(part[o]) > list.length)) for (const o of list) { key[o] = part[o] = -1; depth[o] = -1e9; }
}

// Quita píxeles sueltos: un tono que no comparte ningún vecino se une a la mayoría
function clean(band, key, W, H) {
  for (let pass = 0; pass < 2; pass++) {
    const src = band.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x; if (key[o] < 0) continue;
      let same = 0, n = 0, sum = 0, eq = 0, prev = -9;
      for (const q of [x > 0 ? o - 1 : -1, x < W - 1 ? o + 1 : -1, y > 0 ? o - W : -1, y < H - 1 ? o + W : -1]) {
        if (q < 0 || key[q] !== key[o]) continue;
        n++; sum += src[q]; if (src[q] === src[o]) same++; if (src[q] === prev) eq++; prev = src[q];
      }
      if (n >= 3 && same === 0) band[o] = Math.round(sum / n);
      else if (n === 4 && same === 1 && eq >= 2 && pass === 0) band[o] = Math.round(sum / n);
    }
  }
}

function drawOutline(bmp, key, band, R, T, W, H, mode) {
  const src = bmp.clone();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (src.alpha(x, y)) continue;
    let pick = null, lit = false;
    for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      if (!src.alpha(x + i, y + j)) continue;
      const q = (y + j) * W + x + i;
      if (key[q] < 0) { pick = pick || '#231a2b'; continue; }
      const r = R[key[q] >> 3][key[q] & 7];
      pick = mode === 'black' ? '#1a141f' : mode === 'light' ? '#fff6e4' : shiftHex(r[0], { light: -0.055, chroma: 0.9 });
      // Contorno selectivo: más suave donde da la luz
      if (mode === 'color' && T >= 5 && (j === 1 || i === 1) && band[q] >= T - 2) { pick = shiftHex(r[1], { light: -0.05 }); lit = true; }
      break;
    }
    if (pick) bmp.set(x, y, pick);
    void lit;
  }
}

// Detalle de malla suficiente para un sprite de ese tamaño
export const detailFor = (px) => clamp(0.34 + px / 190, 0.42, 1);

// ---------------------------------------------------------------- ojos

// Ojos de bloque: barritas macizas que también saben reír (∧ ∧), dormir (— —), enfadarse y ponerse tristes
function stampBar(bmp, e, left, top, wi, hi, right) {
  const c = e.iris || e.color || '#231a26', k = Math.max(1, Math.round(wi * 0.4)), W = wi + 2 * k, put = (i, j) => bmp.set(left + i, top + j, c);
  if (e.mood === 'dormido') { const h = Math.max(1, Math.round(hi * 0.2)), y = Math.round(hi * 0.55); for (let j = 0; j < h; j++) for (let i = -k; i < wi + k; i++) put(i, y + j); return; }
  if (e.mood === 'feliz') { const h = Math.max(1, Math.round(hi * 0.24)), y = Math.round(hi * 0.2); for (let i = 0; i < W; i++) for (let j = 0; j < h; j++) put(i - k, y + Math.floor(Math.abs(i - (W - 1) / 2)) + j); return; }
  const angry = e.mood === 'enfadado', slope = angry || e.mood === 'triste' ? hi * 0.36 : 0;
  for (let i = 0; i < wi; i++) for (let j = Math.round((slope * (angry === right ? wi - 1 - i : i)) / Math.max(1, wi - 1)); j < hi; j++) put(i, j);
}

function stampEye(bmp, { e, x, y, w, h, look }, ox) {
  const wi = Math.max(1, Math.round(w)), hi = Math.max(1, Math.round(Math.max(h, w * 0.9)));
  const off = x - ox, a = Math.round(Math.abs(off) - wi / 2);
  const left = Math.abs(off) < 0.75 ? Math.round(x - wi / 2) : off > 0 ? ox + a : ox - a - wi;
  const top = Math.round(y - hi / 2);
  const dark = e.color || '#231a26';
  const px = (i, j, c) => { if (i >= 0 && j >= 0 && i < wi && j < hi) bmp.set(left + i, top + j, c); };
  const oval = (i, j) => {
    if (wi < 3 || hi < 3) return true;
    const u = (i + 0.5 - wi / 2) / (wi / 2), v = (j + 0.5 - hi / 2) / (hi / 2);
    return u * u + v * v <= (wi <= 4 ? 1.12 : 1.04);
  };
  const each = (fn) => { for (let j = 0; j < hi; j++) for (let i = 0; i < wi; i++) if (oval(i, j)) fn(i, j); };

  if (e.style === 'bar') { stampBar(bmp, e, left, top, wi, hi, off >= 0); return; }
  if (e.style === 'closed') {
    const row = top + Math.round(hi * 0.5);
    for (let i = 0; i < wi; i++) { const end = wi > 2 && (i === 0 || i === wi - 1); bmp.set(left + i, row + (end ? (e.happy ? 1 : -1) : 0), dark); }
    return;
  }
  if (e.style === 'glow') {
    const c = e.color || '#ffe27a';
    each((i, j) => px(i, j, wi >= 3 && Math.abs(i + 0.5 - wi / 2) < wi / 4 && Math.abs(j + 0.5 - hi / 2) < hi / 4 ? '#fffdf0' : c));
    return;
  }
  if (e.style === 'dot') {
    each((i, j) => px(i, j, dark));
    if (e.iris && hi >= 4) each((i, j) => { if (j >= hi * 0.62 && (i > 0 || wi < 3) && (i < wi - 1 || wi < 3) && j < hi - (hi > 5 ? 1 : 0)) px(i, j, e.iris); });
    if (wi >= 2 && hi >= 2) {
      const s = Math.max(1, Math.round(wi / 3.4)), i0 = wi >= 5 ? 1 : wi >= 3 ? (oval(0, 0) ? 0 : 1) : 0, j0 = hi >= 6 ? 1 : oval(i0, 0) ? 0 : 1;
      for (let j = 0; j < Math.max(s, Math.round(hi / 4)); j++) for (let i = 0; i < s; i++) px(i0 + i, j0 + j, '#ffffff');
      if (wi >= 5) px(wi - 2 - (wi > 6 ? 1 : 0), hi - 3, '#cfd8ee');
    }
    return;
  }
  // big / slit
  const white = e.white || '#fbf7ef', iris = e.iris || '#4a9d6b', shift = clamp(look, -1, 1) * 0.12 * wi;
  if (wi <= 2) {
    each((i, j) => px(i, j, white));
    const c = wi === 1 ? 0 : look > 0.05 ? 1 : look < -0.05 ? 0 : x < ox ? 1 : 0;
    for (let j = hi > 2 ? 1 : 0; j < hi; j++) px(c, j, dark);
    if (hi >= 3 && wi > 1) px(c, hi - 1, iris);
    return;
  }
  each((i, j) => px(i, j, j === 0 && hi >= 5 ? shiftHex(white, { light: -0.14 }) : white));
  const cx = wi / 2 + shift, cy = hi / 2 + 0.2, ri = wi * 0.36, rj = hi * 0.4;
  each((i, j) => { const u = (i + 0.5 - cx) / ri, v = (j + 0.5 - cy) / rj; if (u * u + v * v <= 1) px(i, j, v < -0.2 ? shiftHex(iris, { light: -0.1 }) : iris); });
  const pi = e.style === 'slit' ? Math.max(0.5, wi * 0.1) : wi * 0.2, pj = hi * (e.style === 'slit' ? 0.36 : 0.23);
  each((i, j) => { const u = (i + 0.5 - cx) / pi, v = (j + 0.5 - cy) / pj; if (u * u + v * v <= 1.05) px(i, j, dark); });
  px(Math.max(wi > 4 ? 1 : 0, Math.floor(cx - ri * 0.8)), Math.max(hi > 4 ? 1 : 0, Math.floor(cy - rj * 0.8)), '#ffffff');
}

// ---------------------------------------------------------------- paleta

// Limita un conjunto de fotogramas a `max` colores (o a una paleta cerrada), con el mismo mapa en todos
export function limitColors(frames, max = 32, fixed = null) {
  const count = new Map();
  for (const f of frames) for (const [c, n] of f.colors()) count.set(c, (count.get(c) || 0) + n);
  if (!fixed && count.size <= max) return frames;
  const palette = fixed || reducePalette(count, max), labs = palette.map(hexToLab), map = new Map();
  for (const c of count.keys()) map.set(c, rgba(palette[nearestIndex(labs, hexToLab(c))]));
  for (const f of frames) for (let i = 0; i < f.data.length; i += 4) {
    if (!f.data[i + 3]) continue;
    const h = '#' + [0, 1, 2].map((k) => f.data[i + k].toString(16).padStart(2, '0')).join('');
    const c = map.get(h); f.data[i] = c[0]; f.data[i + 1] = c[1]; f.data[i + 2] = c[2];
  }
  return frames;
}
export { quat };
