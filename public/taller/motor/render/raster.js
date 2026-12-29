// Rasterizador ortográfico por software: para cada muestra guarda qué triángulo se ve y dónde.
import { RAD, v3 } from '../core/math.js';

// yaw 0 = de frente; positivo gira la cámara hacia la derecha de la figura. pitch > 0 = desde arriba.
export function viewBasis(yaw = 0, pitch = 0) {
  const a = yaw * RAD, b = pitch * RAD;
  const dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; // hacia la cámara
  const right = [Math.cos(a), 0, -Math.sin(a)];
  return { dir, right, up: v3.cross(dir, right) };
}

export function project(pos, view) {
  const { right: r, up: u, dir: d } = view, n = pos.length / 3, out = new Float32Array(pos.length);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    out[i * 3] = x * r[0] + y * r[1] + z * r[2];
    out[i * 3 + 1] = x * u[0] + y * u[1] + z * u[2];
    out[i * 3 + 2] = x * d[0] + y * d[1] + z * d[2];
  }
  return out;
}

// `proj` son coordenadas de vista; (x, y) → píxel: ox + x·scale, oy − y·scale
export function raster(proj, idx, W, H, scale, ox, oy, { skip = null, cull = true } = {}) {
  const size = W * H;
  const depth = new Float32Array(size).fill(-1e9), tri = new Int32Array(size).fill(-1);
  const bu = new Float32Array(size), bv = new Float32Array(size);
  for (let t = 0; t < idx.length; t += 3) {
    if (skip && skip(t / 3)) continue;
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = ox + proj[a] * scale, ay = oy - proj[a + 1] * scale;
    const bx = ox + proj[b] * scale, by = oy - proj[b + 1] * scale;
    const cx = ox + proj[c] * scale, cy = oy - proj[c + 1] * scale;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    // En pantalla la Y va hacia abajo: las caras visibles salen con área negativa
    if (area === 0 || (cull && area > 0)) continue;
    const inv = 1 / area;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (x0 > x1 || y0 > y1) continue;
    const az = proj[a + 2], bz = proj[b + 2], cz = proj[c + 2];
    const du = (cy - ay) * inv, dv = -(by - ay) * inv;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - ay, px = x0 + 0.5 - ax;
      let u = (px * (cy - ay) - py * (cx - ax)) * inv, v = (py * (bx - ax) - px * (by - ay)) * inv;
      let o = y * W + x0;
      for (let x = x0; x <= x1; x++, o++, u += du, v += dv) {
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const z = az + (bz - az) * u + (cz - az) * v;
        if (z > depth[o]) { depth[o] = z; tri[o] = t / 3; bu[o] = u; bv[o] = v; }
      }
    }
  }
  return { depth, tri, u: bu, v: bv, W, H };
}
