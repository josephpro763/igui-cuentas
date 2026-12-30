// Render 3D suave por software: cámara en perspectiva, luz principal con sombras que se ablandan
// con la distancia, cielo, oclusión, metales, vidrio, resplandor y revelado de película.
import { Bitmap } from '../core/bitmap.js';
import { hexToLin } from '../core/color.js';
import { quat, v3, m4, clamp, RAD } from '../core/math.js';
import { boneMatrices } from '../sculpt/sculpt.js';
import { raster } from './raster.js';

const lin = (c) => (Array.isArray(c) ? c : hexToLin(c));
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };

// Junta figuras colocadas en el mundo en una sola malla
export function gather(instances) {
  let nv = 0, ni = 0; const mats = [];
  for (const i of instances) { nv += i.mesh.pos.length / 3; for (const g of i.mesh.groups) ni += g.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), tm = new Uint16Array(ni / 3);
  let v = 0, t = 0;
  for (const it of instances) {
    const { mesh } = it, n = mesh.pos.length / 3, q = it.rot ? quat.euler(...it.rot) : quat.euler(0, it.yaw || 0, 0), s = Array.isArray(it.scale) ? it.scale : [it.scale ?? 1, it.scale ?? 1, it.scale ?? 1], at = it.at || [0, 0, 0];
    const M = m4.trs(at, q, s), bones = it.pose ? boneMatrices(mesh, it.pose).map((b) => m4.mul(M, b)) : null, tint = it.tint ? lin(it.tint) : null;
    const k = 1 / (s[0] * s[0]), l = 1 / (s[1] * s[1]), h = 1 / (s[2] * s[2]);
    for (let i = 0; i < n; i++) {
      const x = mesh.pos[i * 3], y = mesh.pos[i * 3 + 1], z = mesh.pos[i * 3 + 2], a = mesh.nor[i * 3], b = mesh.nor[i * 3 + 1], c = mesh.nor[i * 3 + 2], o = (v + i) * 3;
      let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      const add = (m, w, u, d, e) => {
        px += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); py += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); pz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        nx += w * (m[0] * u + m[4] * d + m[8] * e); ny += w * (m[1] * u + m[5] * d + m[9] * e); nz += w * (m[2] * u + m[6] * d + m[10] * e);
      };
      if (bones) { for (let j = 0; j < 4; j++) if (mesh.weights[i * 4 + j]) add(bones[mesh.joints[i * 4 + j]], mesh.weights[i * 4 + j], a * k, b * l, c * h); } else add(M, 1, a * k, b * l, c * h);
      const d = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      pos[o] = px; pos[o + 1] = py; pos[o + 2] = pz; nor[o] = nx / d; nor[o + 1] = ny / d; nor[o + 2] = nz / d;
      for (let j = 0; j < 3; j++) col[o + j] = mesh.col[i * 3 + j] * (tint ? tint[j] : 1);
    }
    const flip = s[0] * s[1] * s[2] < 0;
    for (const g of mesh.groups) {
      mats.push({ metal: 0, rough: 0.7, alpha: 1, emit: null, ...g.mat, ...(it.mat || {}) });
      for (let i = 0; i < g.idx.length; i += 3) { idx[t] = v + g.idx[i]; idx[t + 1] = v + g.idx[i + (flip ? 2 : 1)]; idx[t + 2] = v + g.idx[i + (flip ? 1 : 2)]; tm[t / 3] = mats.length - 1; t += 3; }
    }
    v += n;
  }
  return { pos, nor, col, idx, tm, mats };
}

// Cámara que encuadra todos los puntos
export function frameCamera(pos, { yaw = 30, pitch = 18, fov = 24, width, height, margin = 0.9, focus = null, dist = 0 }) {
  const a = yaw * RAD, b = pitch * RAD, dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], right = [Math.cos(a), 0, -Math.sin(a)], up = v3.cross(dir, right);
  const f = height / 2 / Math.tan((fov / 2) * RAD);
  let target = focus, D = dist;
  if (!target || !D) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], step = Math.max(1, Math.floor(pos.length / 3 / 24000)) * 3;
    for (let i = 0; i < pos.length; i += step) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[i + k]); hi[k] = Math.max(hi[k], pos[i + k]); }
    target = v3.mul(v3.add(lo, hi), 0.5); D = v3.dist(lo, hi) * 3;
    for (let n = 0; n < 6; n++) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const eye = v3.add(target, v3.mul(dir, D));
      for (let i = 0; i < pos.length; i += step) {
        const x = pos[i] - eye[0], y = pos[i + 1] - eye[1], z = pos[i + 2] - eye[2], d = Math.max(1e-3, -(x * dir[0] + y * dir[1] + z * dir[2]));
        const sx = (x * right[0] + z * right[2]) / d, sy = (x * up[0] + y * up[1] + z * up[2]) / d;
        if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
      }
      target = v3.add(target, v3.add(v3.mul(right, ((x0 + x1) / 2) * D), v3.mul(up, ((y0 + y1) / 2) * D)));
      D *= Math.max((x1 - x0) / (width / f), (y1 - y0) / (height / f)) / margin;
    }
  }
  return { eye: v3.add(target, v3.mul(dir, D)), dir, right, up, f, D, target };
}

const POISSON = [[-0.33, -0.89], [0.91, -0.36], [-0.89, 0.29], [0.35, 0.88], [-0.04, -0.33], [0.42, -0.79], [0.29, 0.28], [-0.48, 0.77], [-0.81, -0.38], [0.86, 0.35], [-0.35, 0.18], [0.45, -0.18]];

/**
 * scene: { instances, ground: { color, y } | null }
 * light: { yaw, pitch, color, power }, sky: { top, horizon, bottom, power }
 */
export function renderSmooth(instances, o = {}) {
  const W = Math.round(o.width || 640), H = Math.round(o.height || o.width || 640), S = o.ss || 2, w = W * S, h = H * S;
  const world = o.world || gather(instances), { pos, nor, col, idx, tm, mats } = world, nV = pos.length / 3;
  const cam = o.cam || frameCamera(pos, { yaw: 30, pitch: 18, fov: 24, ...o.camera, width: W, height: H });
  const { eye, dir, right, up } = cam, f = cam.f * S, cx = w / 2, cy = h * (cam.shift ?? 0.5), lamps = o.lamps || [];

  // Proyección en perspectiva: la profundidad guardada es 1/d, que sí es lineal en pantalla
  const proj = new Float32Array(nV * 3);
  for (let i = 0; i < nV; i++) {
    const x = pos[i * 3] - eye[0], y = pos[i * 3 + 1] - eye[1], z = pos[i * 3 + 2] - eye[2], d = -(x * dir[0] + y * dir[1] + z * dir[2]), q = d > 1e-3 ? 1 / d : 0;
    proj[i * 3] = (x * right[0] + z * right[2]) * q; proj[i * 3 + 1] = (x * up[0] + y * up[1] + z * up[2]) * q; proj[i * 3 + 2] = q;
  }
  const clear = mats.map((m) => m.alpha < 0.999), behind = (t) => !proj[idx[t * 3] * 3 + 2] || !proj[idx[t * 3 + 1] * 3 + 2] || !proj[idx[t * 3 + 2] * 3 + 2], some = clear.some(Boolean);
  const G = raster(proj, idx, w, h, f, cx, cy, { skip: (t) => clear[tm[t]] || behind(t) }), GT = some ? raster(proj, idx, w, h, f, cx, cy, { skip: (t) => !clear[tm[t]] || behind(t) }) : null;

  // Luz principal y su mapa de sombras
  const li = { yaw: (cam.yawHint ?? 0) - 38, pitch: 48, color: '#fff1da', power: 2.7, soft: 0.018, ...(o.light || {}) }, la = li.yaw * RAD, lb = li.pitch * RAD, L = [Math.sin(la) * Math.cos(lb), Math.sin(lb), Math.cos(la) * Math.cos(lb)];
  const lc = lin(li.color).map((x) => x * li.power), sky = { top: '#a9c4ff', horizon: '#f3ecff', bottom: '#c79a86', power: 0.8, ...(o.sky || {}) }, sT = lin(sky.top), sH = lin(sky.horizon), sB = lin(sky.bottom), sp = sky.power;
  const Z = o.shadowSize || 1024, SR = v3.norm(v3.cross([0, 1, 0], L)), SU = v3.cross(L, SR), sproj = new Float32Array(nV * 3);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const reach = o.shadowReach ? 1 / o.shadowReach : 0; // en paisajes, el mapa solo cubre lo cercano
  for (let i = 0; i < nV; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = x * SR[0] + y * SR[1] + z * SR[2], b = x * SU[0] + y * SU[1] + z * SU[2];
    sproj[i * 3] = a; sproj[i * 3 + 1] = b; sproj[i * 3 + 2] = x * L[0] + y * L[1] + z * L[2]; if (reach && (proj[i * 3 + 2] < reach || Math.abs(proj[i * 3] * cam.f) > W * 0.75)) continue;
    if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b;
  }
  const extent = Math.max(x1 - x0, y1 - y0, 1e-4), ss = (Z - 8) / extent, sx = 4 - x0 * ss, sy = Z - 4 + y0 * ss, SM = raster(sproj, idx, Z, Z, ss, sx, sy, { skip: (t) => mats[tm[t]].alpha < 0.75 || mats[tm[t]].noShadow, cull: false }).depth;
  const bias = extent * 0.0035, soft = li.soft * extent;
  const lit = (x, y, z, nl, seed) => {
    const u = sx + (x * SR[0] + y * SR[1] + z * SR[2]) * ss, v = sy - (x * SU[0] + y * SU[1] + z * SU[2]) * ss, d = x * L[0] + y * L[1] + z * L[2] + bias * (1 + 2 * (1 - nl));
    const c = Math.cos(seed), s = Math.sin(seed); let gap = 0, n = 0;
    for (let i = 0; i < 6; i++) { const p = POISSON[i], X = (u + (p[0] * c - p[1] * s) * soft * ss * 1.5) | 0, Y = (v + (p[0] * s + p[1] * c) * soft * ss * 1.5) | 0; if (X < 0 || Y < 0 || X >= Z || Y >= Z) continue; const q = SM[Y * Z + X]; if (q > d) { gap += q - d; n++; } }
    if (!n) return 1;
    const r = Math.max(0.8, Math.min(soft * ss * 2.2, (gap / n) * 0.16 * ss)); let sum = 0;
    for (let i = 0; i < 12; i++) { const p = POISSON[i], X = (u + (p[0] * c - p[1] * s) * r) | 0, Y = (v + (p[0] * s + p[1] * c) * r) | 0; if (X < 0 || Y < 0 || X >= Z || Y >= Z || SM[Y * Z + X] < d) sum++; }
    return sum / 12;
  };

  // Suelo: plano infinito que solo recoge sombra (o tiene color propio)
  const gy = o.ground?.y ?? null, bgTop = lin(o.background?.[0] || '#cfd8f5'), bgLow = lin(o.background?.[1] || '#f2ddd2'), gc = o.ground?.color ? lin(o.ground.color) : null;
  const ray = (x, y) => { const a = (x + 0.5 - cx) / f, b = (cy - y - 0.5) / f; return [right[0] * a + up[0] * b - dir[0], up[1] * b - dir[1], right[2] * a + up[2] * b - dir[2]]; };

  // Oclusión ambiental a resolución final
  const ao = new Float32Array(W * H).fill(1), rad = (o.ao ?? 0.075) * (o.aoWorld || cam.D * 0.42);
  const DZ = new Float32Array(W * H), NX = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * S + (S >> 1), Y = y * S + (S >> 1), q = Y * w + X, t = G.tri[q], p = (y * W + x) * 3;
    if (t >= 0) {
      const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], u = G.u[q], v = G.v[q], z = 1 - u - v;
      DZ[y * W + x] = 1 / G.depth[q]; let l = 0; for (let k = 0; k < 3; k++) { NX[p + k] = nor[a * 3 + k] * z + nor[b * 3 + k] * u + nor[c * 3 + k] * v; l += NX[p + k] ** 2; } l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) NX[p + k] /= l;
    } else if (gy !== null) { const r = ray(X, Y); if (r[1] < -1e-4) { DZ[y * W + x] = (gy - eye[1]) / r[1]; NX[p + 1] = 1; } }
  }
  const DIRS = 11, fw = cam.f, giros = new Float64Array(16 * DIRS * 4), rx0 = right[0], rz0 = right[2], [ux, uy, uz] = up, [dx, dy, dz] = dir, [ojoX, ojoY, ojoZ] = eye, hueco = rad * 0.03, lejos = 1 / (rad * 1.5);
  for (let g = 0; g < 16; g++) for (let i = 0; i < DIRS; i++) { const cz = 1 - (2 * (i + 0.5)) / DIRS, sr = Math.sqrt(1 - cz * cz), an = i * 2.39996 + g * 0.3927, p = (g * DIRS + i) * 4; giros[p] = Math.cos(an) * sr; giros[p + 1] = cz; giros[p + 2] = Math.sin(an) * sr; giros[p + 3] = rad * (0.2 + 0.8 * ((i * 5) % DIRS) / DIRS); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o0 = y * W + x, d = DZ[o0]; if (!d) continue;
    const r = ray(x * S + (S >> 1), y * S + (S >> 1)), px = eye[0] + r[0] * d, py = eye[1] + r[1] * d, pz = eye[2] + r[2] * d, nx = NX[o0 * 3], ny = NX[o0 * 3 + 1], nz = NX[o0 * 3 + 2], g0 = ((x * 7 + y * 13) % 16) * DIRS * 4; let occ = 0;
    for (let i = 0; i < DIRS; i++) {
      const g1 = g0 + i * 4, k = giros[g1 + 3]; let vx = giros[g1], vy = giros[g1 + 1], vz = giros[g1 + 2];
      if (vx * nx + vy * ny + vz * nz < 0) { vx = -vx; vy = -vy; vz = -vz; }
      const qx = px + (vx + nx * 0.25) * k - ojoX, qy = py + (vy + ny * 0.25) * k - ojoY, qz = pz + (vz + nz * 0.25) * k - ojoZ, dd = -(qx * dx + qy * dy + qz * dz);
      const X = Math.round(W / 2 + ((qx * rx0 + qz * rz0) / dd) * fw - 0.5), Y = Math.round(cy / S - ((qx * ux + qy * uy + qz * uz) / dd) * fw - 0.5); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const g = DZ[Y * W + X]; if (g && g < dd - hueco) { const o1 = 1.6 - (dd - g) * lejos; occ += o1 > 1 ? 1 : o1 > 0 ? o1 : 0; }
    }
    ao[o0] = 1 - Math.min(1, (occ / DIRS) * 1.55) * 0.8;
  }
  blurAO(ao, DZ, W, H, rad);

  // Sombreado
  const hdr = new Float32Array(w * h * 3), mask = new Float32Array(w * h), c3 = [0, 0, 0], view = [0, 0, 0], albedo = [0, 0, 0];
  const env = (x, y, z, rough) => {
    const t = clamp(y * 0.5 + 0.5), a = t < 0.5 ? smooth(t * 2) : 1, b = t < 0.5 ? 0 : smooth((t - 0.5) * 2);
    const k = x * L[0] + y * L[1] + z * L[2], box = (1 - rough) * 2.6 * smooth(clamp((k - 0.8) / 0.12)), side = (1 - rough) * 0.9 * smooth(clamp((-x * right[0] - z * right[2] - 0.72) / 0.12)) * (y > -0.2 ? 1 : 0);
    for (let i = 0; i < 3; i++) c3[i] = (sB[i] * (1 - a) + sH[i] * a) * (1 - b) + sT[i] * b + box + side;
  };
  const shade = (B, q, X, Y, back) => {
    const t = B.tri[q], a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], m = mats[tm[t]];
    let u = B.u[q] * proj[b * 3 + 2], v = B.v[q] * proj[c * 3 + 2], z = (1 - B.u[q] - B.v[q]) * proj[a * 3 + 2]; const s = u + v + z; u /= s; v /= s; z /= s;
    const px = pos[a * 3] * z + pos[b * 3] * u + pos[c * 3] * v, py = pos[a * 3 + 1] * z + pos[b * 3 + 1] * u + pos[c * 3 + 1] * v, pz = pos[a * 3 + 2] * z + pos[b * 3 + 2] * u + pos[c * 3 + 2] * v;
    let nx = nor[a * 3] * z + nor[b * 3] * u + nor[c * 3] * v, ny = nor[a * 3 + 1] * z + nor[b * 3 + 1] * u + nor[c * 3 + 1] * v, nz = nor[a * 3 + 2] * z + nor[b * 3 + 2] * u + nor[c * 3 + 2] * v; let l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    if (m.ripple) { m.ripple(px, py, pz, c3); nx += c3[0]; ny += c3[1]; nz += c3[2]; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
    let vx = eye[0] - px, vy = eye[1] - py, vz = eye[2] - pz; l = Math.sqrt(vx * vx + vy * vy + vz * vz); vx /= l; vy /= l; vz /= l;
    const nv = Math.max(0.02, nx * vx + ny * vy + nz * vz), nl = nx * L[0] + ny * L[1] + nz * L[2], sh = nl > -0.25 ? lit(px + nx * bias, py + ny * bias, pz + nz * bias, clamp(nl), ((X * 12.9898 + Y * 78.233) % 6.283)) : 0;
    const A = B === GT ? 1 : ao[((Y / S) | 0) * W + ((X / S) | 0)], al = albedo, rough = m.rough, lamp = m.paint ? m.paint(px, py, pz, al) || 0 : 0;
    if (!m.paint) for (let k = 0; k < 3; k++) al[k] = col[a * 3 + k] * z + col[b * 3 + k] * u + col[c * 3 + k] * v;
    if (m.metal && al[0] > al[2]) { al[1] *= 0.84; al[2] = al[2] * 0.8 + al[0] * 0.05; } // el oro tira a miel, no a limón
    const dif = Math.max(0, (nl + 0.22) / 1.22) * sh * (0.55 + 0.45 * A), hemi = clamp(ny * 0.5 + 0.5), hx = L[0] + vx, hy = L[1] + vy, hz = L[2] + vz, hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1, nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), pw = Math.min(900, 2 / (rough ** 3.2 + 0.002)), spec = nh ** pw * (pw + 8) * 0.026 * sh * (nl > 0 ? 1 : 0);
    const F = (m.metal ? 0.9 : 0.04) + (m.metal ? 0.1 : 0.55 * (1 - rough)) * (1 - nv) ** 4, rx = 2 * nv * nx - vx, ry = 2 * nv * ny - vy, rz = 2 * nv * nz - vz; env(rx, ry, rz, rough);
    const rim = (1 - nv) ** 3 * clamp(0.5 - 0.7 * (nx * right[0] + nz * right[2]) * -1) * 0.35 * A; const i3 = q * 3; let gl = 0, e0 = 0, e1 = 0, e2 = 0;
    for (const p of lamps) { const lx = p.at[0] - px, ly = p.at[1] - py, lz = p.at[2] - pz, d2 = lx * lx + ly * ly + lz * lz, far = d2 / (p.radius * p.radius); if (far > 6) continue; const n = clamp(((nx * lx + ny * ly + nz * lz) / Math.sqrt(d2 + 1e-6) + 0.25) / 1.25) * (0.5 + 0.5 * A) * (1 / (1 + 5 * far) - 0.032); if (n > 0) { e0 += p.rgb[0] * n; e1 += p.rgb[1] * n; e2 += p.rgb[2] * n; } }
    for (let k = 0; k < 3; k++) {
      const amb = ((sB[k] * (1 - hemi) + (sH[k] * 0.45 + sT[k] * 0.55) * hemi) * sp) * A;
      let r = m.metal ? al[k] * (c3[k] * (0.35 + 0.65 * A) * 0.85 + lc[k] * spec * 0.6) : al[k] * (lc[k] * dif * 0.3183 * 1.25 + amb) + lc[k] * spec * F * 0.9 + c3[k] * F * A * 0.6 + sT[k] * rim * (0.3 + al[k]);
      if (lamps.length) r += al[k] * (k === 0 ? e0 : k === 1 ? e1 : e2);
      if (lamp) r = r * 0.3 + al[k] * lamp * 1.55;
      if (m.emit) { r = r * 0.3 + al[k] * (m.power || 1) * 1.55; gl = 1; }
      if (back) { const alpha = clamp(m.alpha * 0.72 + (1 - nv) ** 2 * 0.5); r = r * alpha + back[i3 + k] * (1 - alpha) * (0.55 + 0.45 * Math.sqrt(al[k])); }
      hdr[i3 + k] = r;
    }
    mask[q] = 1; view[0] = gl;
  };
  const fog = o.fog, fc = fog ? lin(fog.color) : null;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const q = Y * w + X, i3 = q * 3; let D = 0;
    if (G.tri[q] >= 0) { shade(G, q, X, Y, null); D = 1 / G.depth[q]; } else {
      const r = ray(X, Y), v = clamp(Y / h); let k = 1, A = 1; const bg = o.skyAt ? o.skyAt(X / w, v, r) : null;
      for (let j = 0; j < 3; j++) hdr[i3 + j] = bg ? bg[j] : bgTop[j] * (1 - v) + bgLow[j] * v;
      if (gy !== null && r[1] < -1e-4) {
        const d = (gy - eye[1]) / r[1], gx = eye[0] + r[0] * d, gz = eye[2] + r[2] * d; k = lit(gx, gy, gz, L[1], ((X * 12.9898 + Y * 78.233) % 6.283)); A = ao[((Y / S) | 0) * W + ((X / S) | 0)];
        const s = (1 - k) * 0.5 + (1 - A) * 0.55; mask[q] = o.transparent ? Math.min(0.6, s * 0.75) : 1;
        if (o.transparent) { hdr[i3] = 0.03; hdr[i3 + 1] = 0.02; hdr[i3 + 2] = 0.06; } else for (let j = 0; j < 3; j++) { const base = gc ? gc[j] * (0.5 + 0.5 * k) : hdr[i3 + j]; hdr[i3 + j] = base * (1 - s * (j === 2 ? 0.72 : j === 1 ? 0.86 : 0.8)); }
        D = d;
      }
    }
    if (GT && GT.tri[q] >= 0 && GT.depth[q] > G.depth[q]) shade(GT, q, X, Y, hdr);
    if (fog && D) { const k = (1 - Math.exp(-Math.max(0, D - (fog.near ?? cam.D)) * fog.density)) * (G.tri[q] >= 0 ? mats[tm[G.tri[q]]].fog ?? 1 : 1); for (let j = 0; j < 3; j++) hdr[i3 + j] += (fc[j] - hdr[i3 + j]) * k; }
  }

  // Resplandor de lo que emite luz
  const glow = new Float32Array(W * H * 3), bloom = o.bloom ?? 0.55; let any = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) s += Math.max(0, hdr[((y * S + j) * w + x * S + i) * 3 + k] - 1.15); s /= S * S; if (s > 0) { glow[(y * W + x) * 3 + k] = Math.min(4, s); any = true; } }
  if (any && bloom) for (const r of [W * 0.012, W * 0.045]) blur3(glow, W, H, Math.max(1, Math.round(r)));

  const out = new Bitmap(W, H), ex = o.exposure ?? 1, sat = o.saturation ?? 1.1, vig = o.vignette || 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = y * W + x, dark = vig ? 1 - vig * smooth(clamp((Math.hypot((x / W - 0.5) * 1.5, (y / H - 0.5) * 1.3) - 0.42) / 0.7)) : 1; let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const s = (y * S + j) * w + x * S + i, e = o.transparent ? mask[s] : 1; a += e;
      let R = (hdr[s * 3] + glow[q * 3] * bloom) * ex, V = (hdr[s * 3 + 1] + glow[q * 3 + 1] * bloom) * ex, B = (hdr[s * 3 + 2] + glow[q * 3 + 2] * bloom) * ex; if (vig) { R *= dark; V *= dark; B *= dark; }
      const l = 0.21 * R + 0.72 * V + 0.07 * B; R = Math.max(0, l + (R - l) * sat); V = Math.max(0, l + (V - l) * sat); B = Math.max(0, l + (B - l) * sat);
      r += REVELA[R < 8 ? (Math.sqrt(R) * RAIZ) | 0 : 4095] * e; g += REVELA[V < 8 ? (Math.sqrt(V) * RAIZ) | 0 : 4095] * e; b += REVELA[B < 8 ? (Math.sqrt(B) * RAIZ) | 0 : 4095] * e;
    }
    const n = S * S, d = (((x * 7 + y * 13) % 17) / 17 - 0.5) * 1.1, k = q * 4;
    if (a > 0) { out.data[k] = (r / a) * 255 + d; out.data[k + 1] = (g / a) * 255 + d; out.data[k + 2] = (b / a) * 255 + d; out.data[k + 3] = (a / n) * 255; }
  }
  return out;
}
const film = (x) => { const v = x * 0.92, y = clamp((v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)); return y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055; };
// Por raíz, para que las sombras tengan tantos escalones como las luces
const RAIZ = 4095 / Math.sqrt(8), REVELA = Float64Array.from({ length: 4096 }, (_, i) => film(((i + 0.5) / RAIZ) ** 2));

function blurAO(a, z, W, H, rad) {
  const t = new Float32Array(a.length);
  for (const [sx, sy, src, dst] of [[1, 0, a, t], [0, 1, t, a]]) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; let s = 0, n = 0; if (!z[o]) { dst[o] = 1; continue; }
    for (let k = -3; k <= 3; k++) { const X = x + sx * k, Y = y + sy * k; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (Math.abs(z[q] - z[o]) < rad * 0.5) { s += src[q]; n++; } }
    dst[o] = s / n;
  }
}
function blur3(a, W, H, r) {
  const t = new Float32Array(a.length);
  for (let pass = 0; pass < 2; pass++) for (const [src, dst, n, m, sx, sy] of [[a, t, H, W, 3, W * 3], [t, a, W, H, W * 3, 3]]) for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) {
    let s = 0; const at = (i) => src[j * sy + clamp(i, 0, m - 1) * sx + k];
    for (let i = -r; i <= r; i++) s += at(i);
    for (let i = 0; i < m; i++) { dst[j * sy + i * sx + k] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); }
  }
}
