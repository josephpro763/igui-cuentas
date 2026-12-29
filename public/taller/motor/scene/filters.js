// Acabados pictóricos sobre una ilustración: óleo, acuarela y cómic. Todo a base de píxeles.
import { Bitmap } from '../core/bitmap.js';
import { Noise } from '../core/noise.js';
import { clamp } from '../core/math.js';

// Pincelada: cada punto toma el color medio del cuadrante más uniforme que lo rodea (Kuwahara)
export function brushwork(bmp, r = 3) {
  const { width: W, height: H, data: d } = bmp, w = W + 1, S = [0, 1, 2, 3].map(() => new Float64Array(w * (H + 1))), out = new Bitmap(W, H);
  for (let y = 0; y < H; y++) { const row = [0, 0, 0, 0]; for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2]; row[0] += d[o]; row[1] += d[o + 1]; row[2] += d[o + 2]; row[3] += l * l; for (let k = 0; k < 4; k++) S[k][(y + 1) * w + x + 1] = S[k][y * w + x + 1] + row[k]; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let best = Infinity, R = 0, G = 0, B = 0;
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - r), x1 = Math.min(W, (q & 1 ? x + r : x) + 1), y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(H, (q & 2 ? y + r : y) + 1), n = (x1 - x0) * (y1 - y0), a = y1 * w + x1, b = y0 * w + x1, c = y1 * w + x0, e = y0 * w + x0;
      const s0 = (S[0][a] - S[0][b] - S[0][c] + S[0][e]) / n, s1 = (S[1][a] - S[1][b] - S[1][c] + S[1][e]) / n, s2 = (S[2][a] - S[2][b] - S[2][c] + S[2][e]) / n, l = 0.3 * s0 + 0.59 * s1 + 0.11 * s2, v = (S[3][a] - S[3][b] - S[3][c] + S[3][e]) / n - l * l;
      if (v < best) { best = v; R = s0; G = s1; B = s2; }
    }
    const o = (y * W + x) * 4; out.data[o] = R; out.data[o + 1] = G; out.data[o + 2] = B; out.data[o + 3] = d[o + 3];
  }
  return out;
}

const luma = (bmp) => { const { data: d } = bmp, l = new Float32Array(d.length / 4); for (let i = 0; i < l.length; i++) l[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255; return l; };
// Cuánto cambia el color en cada punto (0 = liso)
function edges(bmp) {
  const { width: W, height: H, data: d } = bmp, e = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const o = (y * W + x) * 4; let s = 0; for (let k = 0; k < 3; k++) { const gx = d[o + 4 + k] - d[o - 4 + k], gy = d[o + W * 4 + k] - d[o - W * 4 + k]; s = Math.max(s, gx * gx + gy * gy); } e[y * W + x] = Math.sqrt(s) / 255; }
  return e;
}

export function oil(bmp) {
  const out = brushwork(brushwork(bmp, Math.max(2, Math.round(bmp.width / 420))), Math.max(1, Math.round(bmp.width / 700))), { width: W, height: H, data: d } = out, l = luma(out), noise = new Noise(11);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const o = y * W + x, relief = (l[o] - l[o - W - 1]) * 0.9 + 0.028 * noise.n2(x * 0.42 + y * 0.12, y * 0.07); for (let k = 0; k < 3; k++) d[o * 4 + k] = clamp(((d[o * 4 + k] - 128) * 1.06 + 130) * (1 + relief * 0.55), 0, 255); }
  return out;
}

export function watercolor(bmp) {
  const out = brushwork(brushwork(bmp, Math.max(2, Math.round(bmp.width / 360))), Math.max(1, Math.round(bmp.width / 600))), { width: W, height: H, data: d } = out, e = edges(out), noise = new Noise(23), k0 = 900 / W;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, u = x * k0, v = y * k0, wash = 0.5 + 0.5 * noise.fbm2(u * 0.012, v * 0.012, 4), grain = noise.fbm2(u * 0.32, v * 0.32, 2), pool = clamp(e[o] * 1.9) * 0.34, thin = 0.13 + 0.24 * wash, m = Math.min(x / W, 1 - x / W, y / H, 1 - y / H) * 1.0 + 0.022 * noise.fbm2(u * 0.02, v * 0.02, 4), paper = clamp((0.03 - m) / 0.012);
    const tint = [250, 246, 236]; for (let k = 0; k < 3; k++) { let c = d[o * 4 + k]; c += (tint[k] - c) * thin; c *= 1 - pool; c *= 1 + grain * 0.07; d[o * 4 + k] = clamp(c + (tint[k] * (1 + grain * 0.03) - c) * paper, 0, 255); }
  }
  return out;
}

/** A lápiz: grises de grafito y rayitas donde no da la luz. `oscuro` (0–2 por píxel) dice dónde hay sombra; si falta, se deduce */
export function pencil(bmp, oscuro = null) {
  const out = bmp.clone(), { width: W, height: H, data: d } = out, noise = new Noise(77), k = 1000 / Math.max(W, H), e = oscuro ? null : edges(bmp), line = (a) => clamp(1.25 - Math.abs((((a / 6.2) % 1) + 1) % 1 - 0.5) * 4.4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, o = p * 4; if (!d[o + 3]) continue; const u = x * k, v = y * k, l = (0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2]) / 255, wob = 2.4 * noise.n2(u * 0.012, v * 0.012), dark = (oscuro ? oscuro[p] : 0) + clamp((oscuro ? 0.42 - l : 0.62 - l) * 1.6);
    let t = (1 - l) ** 1.7 * (oscuro ? 0.92 : 0.55); if (dark > 0.05) t += 0.2 * clamp(dark) * line(u + v + wob); if (dark > (oscuro ? 1.05 : 0.6)) t += 0.16 * line(u - v + wob); if (e) t += clamp((e[p] - 0.12) * 2.2) * 0.6;
    t = clamp(t * (0.8 + 0.28 * noise.n2(u * 0.7, v * 0.7)), 0, 0.94); d[o] = 252 - t * 200; d[o + 1] = 249 - t * 202; d[o + 2] = 243 - t * 190;
  }
  return out;
}

/** Dibujo limpio: colores planos y una línea oscura en los bordes */
export function ink(bmp) {
  const flat = brushwork(bmp, Math.max(1, Math.round(bmp.width / 560))), { width: W, height: H } = flat, l = luma(flat), e = edges(flat), out = flat.clone(), d = out.data, n = 7;
  for (let p = 0; p < W * H; p++) { const k = clamp((Math.min(n - 1, Math.floor(l[p] * n + 0.2)) + 0.62) / n / Math.max(0.06, l[p]), 0.72, 1.35), line = clamp((e[p] - 0.2) * 3.4) * 0.9, g = l[p] * 255; for (let c = 0; c < 3; c++) { const t = (g + (flat.data[p * 4 + c] - g) * 1.12) * k; d[p * 4 + c] = clamp(t + ((c === 2 ? 51 : c ? 29 : 43) - t) * line, 0, 255); } }
  return out;
}

export function comic(bmp) {
  const flat = brushwork(bmp, Math.max(1, Math.round(bmp.width / 640))), { width: W, height: H } = flat, l = luma(flat), e = edges(flat), out = flat.clone(), d = out.data, n = 6, cell = Math.max(3, Math.round(W / 210)), thick = Math.floor(W / 1100);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, q = Math.min(n - 1, Math.floor(l[o] * n + 0.15)), want = (q + 0.62) / n, k = clamp(want / Math.max(0.06, l[o]), 0.55, 1.7), u = ((x + y) / cell) % 1 - 0.5, v = ((x - y + 9000) / cell) % 1 - 0.5, dot = l[o] < 0.42 && l[o] > 0.1 && Math.hypot(u, v) < 0.42 * (1 - l[o] * 1.9) ? 0.74 : 1; let ink = 0;
    for (let j = -thick; j <= thick; j++) for (let i = -thick; i <= thick; i++) { const a = clamp(y + j, 0, H - 1) * W + clamp(x + i, 0, W - 1); if (e[a] > ink) ink = e[a]; } const line = clamp((ink - 0.26) * 4);
    const g = l[o] * 255; for (let c = 0; c < 3; c++) { let t = flat.data[o * 4 + c]; t = (g + (t - g) * 1.28) * k * dot; d[o * 4 + c] = clamp(t + ((c === 2 ? 34 : 20) - t) * line, 0, 255); }
  }
  return out;
}
