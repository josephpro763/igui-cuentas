// Fondos en pixel art: cielo, astros, nubes, cordilleras, bosques lejanos, ciudades…
import { Gradient, linToHex, mixHex, shiftHex, ramp, hexToRgb } from '../core/color.js';
import { clamp, lerp } from '../core/math.js';

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const rgb = (hex) => hexToRgb(hex).map((v) => Math.round(v * 255));

// Pincel directo sobre los datos del lienzo
export class Brush {
  constructor(bmp) { this.b = bmp; this.d = bmp.data; this.W = bmp.width; this.H = bmp.height; }
  px(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const o = (y * this.W + x) * 4; this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = 255; }
  mix(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const o = (y * this.W + x) * 4; for (let k = 0; k < 3; k++) this.d[o + k] += (c[k] - this.d[o + k]) * a; this.d[o + 3] = 255; }
  add(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const o = (y * this.W + x) * 4; for (let k = 0; k < 3; k++) this.d[o + k] = 255 - ((255 - this.d[o + k]) * (255 - c[k] * a)) / 255; }
}

export function paintSky(p, w, rows) {
  const g = new Gradient(w.sky.map((c, i) => [i / (w.sky.length - 1), c])), N = 15, steps = Array.from({ length: N }, (_, i) => rgb(linToHex(g.at(i / (N - 1)))));
  for (let y = 0; y < rows; y++) for (let x = 0; x < p.W; x++) { const v = clamp(y / Math.max(1, rows - 1)) * (N - 1), i = Math.min(N - 1, Math.floor(v + (bay(x, y) - 0.5) * 0.92 + 0.5)); p.px(x, y, steps[Math.max(0, i)]); }
}

export function paintStars(p, w, rows, rng, amount = 1) {
  const n = Math.round(((p.W * rows) / 210) * amount), tones = ['#ffffff', '#cfdcff', '#8fa5e8', '#ffe9c4', '#6f80c8'].map(rgb), list = [];
  for (let i = 0; i < n; i++) { const x = rng.int(0, p.W - 1), y = Math.floor(rows * rng.next() ** 1.25), c = tones[rng.weighted([[0, 2], [1, 3], [2, 5], [3, 1], [4, 6]])], big = rng.chance(0.045); p.px(x, y, c); if (big) { for (const [i2, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.mix(x + i2, y + j, c, 0.45); } list.push([x, y, c, rng.next()]); }
  return list;
}
export function paintNebula(p, w, rows, noise, colors) {
  for (let y = 0; y < rows; y++) for (let x = 0; x < p.W; x++) {
    const a = noise.fbm2(x * 0.011, y * 0.019, 4), b = noise.fbm2(x * 0.017 + 40, y * 0.024 + 9, 4), band = Math.exp(-(((y - rows * 0.45 - (x - p.W / 2) * 0.22) / (rows * 0.3)) ** 2)), v = clamp((a + 0.32) * 1.5) * band, i = Math.floor(v * 5 + (bay(x, y) - 0.5) * 0.95); if (i > 0) p.mix(x, y, rgb(b > 0.02 ? colors[0] : colors[1]), Math.min(0.62, i * 0.14));
  }
}

export function paintSun(p, w, cx, cy, r, color, { rings = 3, moon = false } = {}) {
  const c = rgb(color), glow = rgb(mixHex(color, w.sky[Math.max(0, w.sky.length - 2)], 0.3)), R = r * (moon ? 3 : 4.6);
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r) { p.px(x, y, c); continue; }
    const t = 1 - (d - r) / (R - r); if (t > 0 && y < w.H) { const k = Math.floor(t * t * rings + bay(x, y) * 0.95) / rings; if (k > 0) p.mix(x, y, glow, k * (moon ? 0.34 : 0.5)); }
  }
  if (moon) { const shade = rgb(mixHex(color, '#8d95b8', 0.45)); for (const [a, b, q] of [[-0.35, -0.2, 0.24], [0.3, 0.28, 0.3], [0.1, -0.5, 0.14], [-0.2, 0.5, 0.17], [0.55, -0.15, 0.13]]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x - a * r, y - b * r) < q * r && Math.hypot(x, y) < r - 0.8) p.px(cx + x, cy + y, shade); }
}

// Nube con volumen: bolas iluminadas desde arriba y base plana
export function paintCloud(p, cx, cy, wide, tones, rng, side = -1, limit = Infinity) {
  const n = Math.max(4, Math.round(4 + wide / 11)), balls = []; let top = 0;
  for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * 2 - 1, r = wide * 0.2 * (1 - u * u * 0.72) * rng.range(0.75, 1.3) + 1.5; balls.push([cx + u * wide * 0.44, cy - r * rng.range(0.25, 0.75), r, rng.range(0, r * 0.5)]); top = Math.max(top, r * 1.9); }
  const T = tones.length;
  for (let y = Math.floor(cy - top - 2); y <= cy; y++) { if (y >= limit) break; for (let x = Math.floor(cx - wide * 0.75); x <= cx + wide * 0.75; x++) {
    let best = -1, nx = 0, ny = 0; for (const [bx, by, r, z] of balls) { const dx = x + 0.5 - bx, dy = y + 0.5 - by, q = r * r - dx * dx - dy * dy; if (q > 0) { const h = Math.sqrt(q) + z; if (h > best) { best = h; nx = dx / r; ny = dy / r; } } }
    if (best < 0) continue; const low = clamp((y - (cy - top * 0.42)) / (top * 0.42)), v = 0.62 + side * nx * 0.26 - ny * 0.42 - low * 0.42, i = clamp(Math.floor(v * T + (bay(x, y) - 0.5) * 0.35), 0, T - 1); p.px(x, y, tones[i]);
  } }
}
export function cloudTones(w, far = 0) {
  const dark = w.hour.dark, warm = ['amanecer', 'atardecer'].includes(w.hourId), light = w.weather.bolt ? '#6b7494' : dark ? '#56689f' : warm ? '#ffe3c8' : w.weather.mix ? '#dfe6ee' : '#ffffff', shade = w.weather.bolt ? '#252a44' : dark ? '#1c2a5e' : warm ? mixHex(w.sky[1], w.sky[2], 0.55) : w.weather.mix ? '#8593aa' : '#9fbfe4';
  return [0, 0.3, 0.6, 0.85, 1].map((t) => rgb(mixHex(mixHex(shade, light, t), w.sky[w.sky.length - 2], far)));
}

// ---------------------------------------------------------------- relieves lejanos

function peaks(p, w, base, { count, min, max, tones, snow, rng, noise, rough = 0.3, flat = 0 }) {
  const list = Array.from({ length: count }, (_, i) => ({ x: ((i + rng.range(0.1, 0.9)) / count) * p.W * 1.1 - p.W * 0.05, h: rng.range(min, max), s: rng.range(0.85, 1.35), k: rng.range(0, 99) })).sort((a, b) => b.h - a.h);
  for (const m of list) for (let j = 0; j <= m.h; j++) {
    const y = Math.floor(base - m.h + j), t = j / m.h, j2 = flat ? Math.max(0, j) + m.h * flat : j, a = j2 * m.s * (1 + rough * noise.n2(m.k, j * 0.11)), b = j2 * m.s * (1 + rough * noise.n2(m.k + 30, j * 0.11)), ridge = m.x + m.h * 0.2 * noise.n2(m.k + 60, j * 0.07) + noise.n2(m.k + 70, j * 0.5) * 1.6;
    for (let x = Math.floor(m.x - a); x <= m.x + b; x++) {
      if (y < 0 || y >= p.H) continue; const facet = noise.n2(x * 0.07 + m.k, y * 0.09 - (x - m.x) * 0.05), lit = (x - ridge) * w.side > 0; let i = lit ? 3 : 1; if (facet > 0.28) i += 1; else if (facet < -0.32) i -= 1;
      const cap = snow && j < m.h * snow + noise.n2(x * 0.19 + m.k, 4) * m.h * 0.17 + (lit ? 2 : 0); if (t > 0.55 && bay(x, y) < (t - 0.55) * 1.1) i = Math.min(4, i + (lit ? 0 : 1)); p.px(x, y, cap ? tones.snow[lit ? (facet > 0.1 ? 2 : 1) : 0] : tones.rock[clamp(i, 0, 4)]);
    }
  }
}
function ridge(p, base, height, tones, noise, { freq = 0.012, seed = 0, top = null }) {
  for (let x = 0; x < p.W; x++) { const h = height * (0.55 + 0.75 * noise.fbm2(x * freq + seed, seed, 3) + 0.2 * noise.n2(x * freq * 5 + seed, 9)), y0 = Math.floor(base - h); for (let y = Math.max(0, y0); y < Math.min(p.H, base + 2); y++) p.px(x, y, tones[y - y0 < 2 ? 2 : clamp(1 - Math.floor((y - y0) / Math.max(3, height * 0.55) + bay(x, y) * 0.6), 0, 1)]); top?.(x, y0); }
}
const pine = (p, x, y, h, c) => { for (let j = 0; j < h; j++) { const t = j / h, half = Math.max(0, Math.floor(t * h * 0.32 + (j % 3 === 2 ? 0.8 : 0))); for (let i = -half; i <= half; i++) p.px(x + i, y - h + j, i < 0 ? c[1] : c[0]); } };
const round = (p, x, y, h, c) => { const r = h * 0.42; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) p.px(x + i, y - h + r + j, i + j < -r * 0.35 ? c[2] : i + j > r * 0.5 ? c[0] : c[1]); p.px(x, y - 1, c[0]); p.px(x, y - 2, c[0]); };

// tone(hex, k): aplica la luz de la hora y el aire que hay por medio
export function paintFar(p, w, kind, tone, rng, noise) {
  const base = w.horizon + 1, H = w.H, W = p.W, leaf = w.def.leaf || (w.weatherId === 'nieve' ? '#7fa3a8' : '#3f7f58'), dark = w.hour.dark, list = (hex, k, n = 3) => ramp(hex, n, { contrast: 0.8 }).map((c) => rgb(tone(c, k)));
  switch (kind) {
    case 'cordillera': peaks(p, w, base, { count: Math.round(W / 62), min: H * 0.16, max: H * 0.33, rng, noise, snow: 0.42, tones: { rock: ramp('#7486b4', 5, { contrast: 0.8 }).map((c) => rgb(tone(c, 0.4))), snow: ['#a9bbdf', '#e4edfb', '#ffffff'].map((c) => rgb(tone(c, 0.2))) } }); break;
    case 'montes': peaks(p, w, base, { count: Math.round(W / 50), min: H * 0.08, max: H * 0.17, rng, noise, rough: 0.2, tones: { rock: ramp(mixHex('#6f8fb0', leaf, 0.35), 5, { contrast: 0.6 }).map((c) => rgb(tone(c, 0.5))) } }); break;
    case 'picos': peaks(p, w, base, { count: Math.round(W / 34), min: H * 0.1, max: H * 0.24, rng, noise, rough: 0.5, tones: { rock: ramp('#54405c', 5).map((c) => rgb(tone(c, 0.25))) } }); break;
    case 'crateres': peaks(p, w, base, { count: Math.round(W / 60), min: H * 0.03, max: H * 0.09, rng, noise, rough: 0.2, flat: 0.8, tones: { rock: ramp('#9d9db0', 5).map((c) => rgb(tone(c, 0.05))) } }); break;
    case 'mesas': for (let i = 0; i < Math.round(W / 70); i++) { const x0 = rng.range(-20, W), ww = rng.range(26, 74), h = rng.range(H * 0.07, H * 0.2), c = ramp('#c76f4c', 5).map((q) => rgb(tone(q, 0.42))); for (let x = -9; x < ww + 9; x++) { const edge = Math.min(x + 9, ww + 8 - x), y0 = Math.floor(base - Math.min(h, edge * h * 0.13 + (edge > 7 ? h : 0)) + noise.n2(x * 0.2 + i * 9, 1) * 1.5); for (let y = y0; y <= base; y++) { const strat = Math.floor((y + i * 3) / 4) % 3, lit = (x - ww / 2) * w.side > -ww * 0.12; p.px(x0 + x, y, c[clamp((lit ? 3 : 1) + (strat === 0 ? -1 : 0) + (y - y0 < 2 ? 1 : 0), 0, 4)]); } } } break;
    case 'dunas': ridge(p, base, H * 0.09, list('#e2ab62', 0.42), noise, { freq: 0.009, seed: 11 }); ridge(p, base, H * 0.05, list('#edbd74', 0.3), noise, { freq: 0.014, seed: 23 }); break;
    case 'colinas': ridge(p, base, H * 0.1, list(mixHex(leaf, '#7fc060', 0.5), 0.45), noise, { freq: 0.01, seed: 5 }); ridge(p, base, H * 0.06, list(mixHex(leaf, '#7fc060', 0.6), 0.28), noise, { freq: 0.013, seed: 17, top: (x, y) => { if (rng.chance(0.09)) round(p, x, y + 2, rng.int(4, 8), list(leaf, 0.3)); } }); break;
    case 'pinar': case 'bosque': case 'palmeral': for (const [k, h, d] of [[0.5, 0.115, 3], [0.3, 0.085, 4]]) { const c = list(leaf, k); for (let x = -3; x < W + 4; x += rng.range(d * 0.55, d * 1.25)) { const s = H * h * rng.range(0.6, 1.25); if (kind === 'pinar') pine(p, Math.floor(x), base, Math.floor(s), c); else if (kind === 'palmeral' && rng.chance(0.3)) { const y = base - Math.floor(s * 1.2); for (let j = 0; j < s * 1.2; j++) p.px(x, base - j, c[0]); for (let i = -4; i <= 4; i++) { p.px(x + i, y + Math.floor(i * i * 0.2), c[1]); p.px(x + i, y + 1 + Math.floor(i * i * 0.2), c[0]); } } else round(p, Math.floor(x), base, Math.floor(s), c); } for (let x = 0; x < W; x++) for (let y = Math.floor(base - H * h * 0.32); y <= base; y++) p.px(x, y, c[0]); } break;
    case 'corales': for (let i = 0; i < W / 9; i++) { const x = rng.range(0, W), h = rng.range(H * 0.05, H * 0.26), c = list(rng.pick(['#2f6fa8', '#3a5fa0', '#2a7f9f']), rng.range(0.35, 0.65)), sway = rng.range(0.05, 0.14); for (let j = 0; j < h; j++) { const half = rng.chance(0.5) ? 1 : 0, xx = x + Math.sin(j * sway + i) * 3; for (let q = 0; q <= half + (1 - j / h) * 1.5; q++) p.px(xx + q, base - j, c[q ? 1 : 0]); if (j % 5 === 2 && j < h - 4) for (let q = 1; q < 4; q++) { p.px(xx + q * (i % 2 ? 1 : -1), base - j - q, c[1]); } } } break;
    case 'estalactitas': { const c = ramp('#4a4272', 5).map((q) => rgb(tone(q, 0.15))); for (const [layer, len] of [[0, 0.42], [1, 0.3]]) for (let x = 0; x < W;) { const ww = rng.int(7, 20), h = H * len * rng.range(0.25, 1) * (Math.abs(x / W - 0.5) + 0.42); for (let i = 0; i < ww; i++) { const u = Math.abs((i + 0.5) / ww - 0.5) * 2, y1 = h * (1 - u ** 0.7) + 5 + noise.n2(x + i, layer) * 3; for (let y = 0; y < y1; y++) p.px(x + i, y, c[clamp((layer ? 1 : 0) + ((i / ww - 0.5) * w.side > 0.05 ? 1 : 0) + (y1 - y < 3 ? 1 : 0), 0, 4)]); } x += Math.max(3, Math.floor(ww * 0.7)); } for (let x = 0; x < W; x++) { const h = H * 0.1 * (0.6 + noise.fbm2(x * 0.03, 8, 3)); for (let y = base - h; y <= base; y++) p.px(x, y, c[y - (base - h) < 2 ? 2 : 1]); } break; }
    case 'volcan': { const x0 = W * (w.side > 0 ? 0.3 : 0.7), h = H * 0.34, c = ramp('#5b3f52', 5).map((q) => rgb(tone(q, 0.28))), hot = ['#ffde6a', '#ff8a2f', '#e2402a'].map(rgb); for (let j = 0; j <= h; j++) { const half = 8 + j * 1.05 + j * j * 0.004, y = base - h + j; for (let x = -half; x <= half; x++) { const n = noise.n2(x * 0.09, j * 0.08), lit = x * w.side > n * 14, flow = Math.abs(x - noise.n2(3, j * 0.06) * 9 - Math.sin(j * 0.1) * 3) < 1.3 + (j < 4 ? 6 : 0) || (j > h * 0.3 && Math.abs(x - 14 - noise.n2(8, j * 0.07) * 12 - j * 0.3) < 0.9); p.px(x0 + x, y, flow ? hot[j < 5 ? 0 : n > 0 ? 1 : 2] : c[clamp((lit ? 3 : 1) + (n > 0.35 ? 1 : 0), 0, 4)]); } } for (let i = 0; i < 5; i++) paintCloud(p, x0 + i * 9 * w.side, base - h - 4 - i * 8, 22 + i * 11, ['#2a1a2c', '#46293a', '#6e3a42', '#a8503f', '#e07a45'].map((q) => rgb(tone(q, 0.1))), rng, -w.side); break; }
    case 'fuji': { const x0 = W * (w.side > 0 ? 0.34 : 0.66), h = H * 0.3, c = ramp('#7089bd', 5, { contrast: 0.7 }).map((q) => rgb(tone(q, 0.42))), s = ['#b9c9ea', '#eef4ff', '#ffffff'].map((q) => rgb(tone(q, 0.15))); for (let j = 0; j <= h; j++) { const half = 7 + j * 1.25 + (j * j) / h * 0.95; for (let x = -half; x <= half; x++) { const n = noise.n2(x * 0.16, 3), lit = x * w.side > n * 6; p.px(x0 + x, base - h + j, j < h * 0.36 + n * 9 ? s[lit ? 2 : 0] : c[clamp((lit ? 3 : 1) + (noise.n2(x * 0.06, j * 0.05) > 0.3 ? 1 : 0), 0, 4)]); } } break; }
    case 'rascacielos': case 'neones': for (const [k, max, step] of [[0.58, 0.3, 11], [0.36, 0.24, 14]]) for (let x = -4; x < W + 4;) { const ww = rng.int(step * 0.6, step * 1.5), h = H * max * rng.range(0.35, 1.1), neon = kind === 'neones', c = list(neon ? '#3a2370' : rng.pick(['#7a8bb0', '#8a92b4', '#6f7fa8']), neon ? k * 0.4 : k), on = dark || neon, lamp = (neon ? ['#ff5fae', '#4ad8ff', '#ffd84a', '#b06aff'] : ['#ffd98a', '#ffe9b8', '#8fc8ff']).map(rgb); for (let i = 0; i < ww; i++) for (let y = Math.floor(base - h); y <= base; y++) { const win = i % 3 === 1 && (y - Math.floor(base - h)) % 4 === 2 && i < ww - 1; p.px(x + i, y, win ? (on ? (rng.chance(neon ? 0.55 : 0.42) ? lamp[rng.int(0, lamp.length - 1)] : c[0]) : c[2]) : i * w.side > (w.side > 0 ? ww * 0.6 : -ww * 0.4) ? c[2] : c[1]); } if (rng.chance(0.35)) for (let y = 1; y < H * 0.05; y++) p.px(x + ww / 2, base - h - y, c[1]); if (on && rng.chance(0.3)) p.px(x + ww / 2, base - h - H * 0.05, rgb('#ff5a5a')); x += ww + (rng.chance(0.2) ? 2 : 0); } break;
    case 'nubes': for (let i = 0; i < 9; i++) paintCloud(p, rng.range(0, W), base + rng.range(-4, 6), rng.range(50, 110), cloudTones(w, 0.25), rng, w.side); break;
    case 'helados': peaks(p, w, base, { count: Math.round(W / 52), min: H * 0.1, max: H * 0.24, rng, noise, rough: 0.12, snow: 0.45, tones: { rock: ramp('#d99ad8', 5, { contrast: 0.6 }).map((c) => rgb(tone(c, 0.35))), snow: ['#ffc9de', '#fff0f4', '#ffffff'].map((c) => rgb(tone(c, 0.15))) } }); break;
    default: break;
  }
}

// ---------------------------------------------------------------- interiores

export function paintRoom(p, w, tone, rng) {
  const r = w.room, y1 = w.wallRow, W = p.W, H = w.H, c = ramp(r.color, 6, { contrast: 0.75 }).map((h) => rgb(tone(h, 0))), scale = Math.max(1, H / 180), dim = (x, y) => clamp(1.02 - Math.hypot((x / W - 0.5) * 0.55, y / y1 - 0.62) * 0.75, 0.2, 1);
  for (let y = 0; y < y1; y++) for (let x = 0; x < W; x++) {
    let i = 3.4 * dim(x, y) + 0.6 + (bay(x, y) - 0.5) * 0.7;
    if (r.wall === 'papel') { const u = Math.floor(x / (7 * scale)); if (u % 2) i -= 0.55; if (y > y1 * 0.72) { i -= 0.6; if (Math.abs(y - y1 * 0.72) < 1.5 * scale) i += 2.2; if (Math.floor((x / (12 * scale)) % 1 * 12) === 0) i -= 0.8; } } else if (r.wall === 'tablas') { const u = x / (11 * scale); if (u % 1 < 0.09) i -= 1.6; else i += ((Math.floor(u) * 37) % 5) * 0.12 - 0.2; if (Math.abs(y - y1 * 0.3) < 2 * scale) i -= 1; } else if (r.wall === 'piedra') { const row = Math.floor(y / (10 * scale)), u = x / (19 * scale) + (row % 2) * 0.5; if ((y / (10 * scale)) % 1 < 0.12 || u % 1 < 0.07) i -= 1.5; else i += (((Math.floor(u) * 53 + row * 31) % 7) - 3) * 0.16 + ((y / (10 * scale)) % 1 < 0.25 ? 0.5 : 0); } else if (r.wall === 'azulejo') { if (y > y1 * 0.45) { if ((x / (9 * scale)) % 1 < 0.13 || (y / (9 * scale)) % 1 < 0.13) i -= 0.9; else i += 0.9; } if (Math.abs(y - y1 * 0.45) < 1.6 * scale) i = 1.4; } else if (r.wall === 'metal') { if ((x / (34 * scale)) % 1 < 0.04 || (y / (26 * scale)) % 1 < 0.05) i -= 1.7; else if ((x / (34 * scale)) % 1 < 0.08) i += 1.1; if (((x / (34 * scale)) % 1) * 34 < 5 && ((x / (34 * scale)) % 1) * 34 > 3 && ((y / (26 * scale)) % 1) * 26 < 5 && ((y / (26 * scale)) % 1) * 26 > 3) i += 1.5; } else if (r.wall === 'telon') { i += Math.sin(x / (4.6 * scale) + Math.sin(x * 0.05) * 2) * 1.5; if (y < 9 * scale + Math.abs(Math.sin(x / (16 * scale))) * 8 * scale) i = 3 + Math.sin(x / (3 * scale)) + (y < 3 ? -1 : 0); }
    p.px(x, y, c[clamp(Math.floor(i), 0, 5)]);
  }
  const skirt = ramp(mixHex(r.color, '#3a2a30', 0.55), 4).map((h) => rgb(tone(h, 0))), sk = Math.round(5 * scale); if (r.wall !== 'telon') for (let x = 0; x < W; x++) for (let j = 0; j < sk; j++) p.px(x, y1 - 1 - j, skirt[j === sk - 1 ? 3 : j === 0 ? 0 : 1]);
  if (r.window !== undefined) paintWindow(p, w, tone, r, y1, scale, rng);
  const frame = (x, y, a, b, hex) => { const m = ramp(hex, 4).map((h) => rgb(tone(h, 0))); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) p.px(x + i, y + j, i < 2 || j < 2 || i >= a - 2 || j >= b - 2 ? m[i < 1 || j < 1 ? 3 : i >= a - 1 || j >= b - 1 ? 0 : 2] : null || [0, 0, 0]); };
  const spots = [-0.62, 0.62, -0.34, 0.36].map((u) => W / 2 + u * W * 0.5);
  for (let i = 0; i < (r.pictures || 0); i++) { const a = Math.round((rng.int(18, 26)) * scale), b = Math.round(rng.int(16, 22) * scale), x = Math.round(spots[i % 4] - a / 2), y = Math.round(y1 * rng.range(0.16, 0.26)); frame(x, y, a, b, '#b98a4a'); const sky = rng.pick([['#8fd0f0', '#66a85a', '#ffe08a'], ['#f0a088', '#6a4a80', '#fff0b8'], ['#2a3a78', '#46608a', '#f3f1dc'], ['#ffc4dc', '#c86a9a', '#ffffff']]).map((h) => rgb(r.neon ? h : tone(h, 0))); for (let v = 2; v < b - 2; v++) for (let u = 2; u < a - 2; u++) { const hill = b * 0.62 + Math.sin(u * 0.35 + i) * 2; p.px(x + u, y + v, v > hill ? sky[1] : Math.hypot(u - a * 0.68, v - b * 0.32) < 2.4 * scale ? sky[2] : sky[0]); } }
  if (r.shelf) w.shelfRow = Math.round(y1 * 0.4);
  if (r.board) { const a = Math.round(W * 0.42), b = Math.round(y1 * 0.46), x = Math.round(W / 2 - a / 2), y = Math.round(y1 * 0.14), g = ramp('#2f6a55', 5).map((h) => rgb(tone(h, 0))), chalk = rgb(tone('#e8f4e8', 0)); frame(x, y, a, b, '#a8713f'); for (let v = 2; v < b - 2; v++) for (let u = 2; u < a - 2; u++) p.px(x + u, y + v, g[clamp(Math.floor(2 + (bay(u, v) - 0.5) + Math.sin(u * 0.05 + v * 0.1) * 0.7), 0, 4)]); for (let i = 0; i < 4; i++) for (let u = 0; u < a * rng.range(0.3, 0.7); u++) if (rng.chance(0.82)) p.px(x + 8 + u, y + 8 + i * 9 * scale + Math.round(Math.sin(u * 0.9) * 1.2), chalk); }
  if (r.banners) for (const u of [-0.74, -0.38, 0.38, 0.74]) { const x = Math.round(W / 2 + u * W * 0.5), a = Math.round(8 * scale), b = Math.round(y1 * 0.6), m = ramp(r.banners, 5).map((h) => rgb(tone(h, 0))), gold = rgb(tone('#f2c14a', 0)); for (let v = 0; v < b; v++) for (let q = -a; q <= a; q++) { if (v > b - a && Math.abs(q) > b - v) continue; p.px(x + q, 8 + v, Math.abs(q) > a - 2 ? gold : m[clamp(Math.floor(2 + Math.sin(q * 0.5) * 0.9), 0, 4)]); } for (let v = -3; v <= 3; v++) for (let q = -3; q <= 3; q++) if (Math.abs(v) + Math.abs(q) <= 3) p.px(x + q, 8 + b * 0.45 + v, gold); }
  if (r.neon) for (const [u, hex] of [[0, '#ff4f9a'], [0, '#4ad8ff']]) { const c1 = rgb(hex), y = Math.round(y1 * (hex === '#ff4f9a' ? 0.12 : 0.17)); for (let x = Math.round(W * 0.05); x < W * 0.95; x++) { p.px(x, y, c1); for (let j = 1; j < 9; j++) { if (bay(x, y + j) < 0.6 - j * 0.07) p.add(x, y + j, c1, 0.4); if (bay(x, y - j) < 0.6 - j * 0.07) p.add(x, y - j, c1, 0.4); } } void u; }
}
function paintWindow(p, w, tone, r, y1, scale, rng) {
  const a = Math.round((r.wide ? 150 : 46) * scale), b = Math.round((r.wide ? 58 : 46) * scale), x0 = Math.round(w.W / 2 + r.window * w.W - a / 2), y0 = Math.round(y1 * 0.14), g = new Gradient((r.space ? ['#05060f', '#141238', '#2c1c5c'] : w.sky).map((c, i, l) => [i / (l.length - 1), c])), wood = ramp(r.space ? '#9aa6be' : '#f0e2c8', 4).map((h) => rgb(tone(h, 0)));
  for (let v = 0; v < b; v++) for (let u = 0; u < a; u++) p.px(x0 + u, y0 + v, rgb(linToHex(g.at(clamp(Math.floor((v / b) * 9 + bay(u, v) * 0.9) / 9)))));
  if (r.space || w.hour.dark) for (let i = 0; i < a * b * 0.012; i++) p.px(x0 + rng.int(1, a - 2), y0 + rng.int(1, b - 2), rgb(rng.pick(['#ffffff', '#9fb4f0', '#ffe9c4'])));
  if (r.space) { const R = 20 * scale; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (u * u + v * v < R * R) { const X = x0 + a * 0.72 + u, Y = y0 + b * 0.62 + v; if (X > x0 && X < x0 + a && Y > y0 && Y < y0 + b) p.px(X, Y, rgb(ramp('#e08a5a', 5)[clamp(Math.floor(2.4 - (u + v) / R * 1.4 + Math.sin(v * 0.5) * 0.8 + bay(u, v) * 0.6), 0, 4)])); } } else { if (!w.hour.dark) for (let i = 0; i < 2; i++) paintCloudIn(p, x0 + rng.range(8, a - 8), y0 + b * rng.range(0.3, 0.6), 20 * scale, w, rng, [x0, y0, x0 + a, y0 + b]); else { const m = rgb('#f3f1dc'); for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) if (Math.hypot(u, v) < 5 && Math.hypot(u - 2.6, v - 1) > 4.2) p.px(x0 + a * 0.7 + u, y0 + b * 0.28 + v, m); } const hill = rgb(tone(w.weatherId === 'nieve' ? '#dfe9f6' : '#5fa060', 0.35)); for (let u = 0; u < a; u++) for (let v = Math.floor(b * 0.8 - Math.sin(u * 0.12) * 3); v < b; v++) p.px(x0 + u, y0 + v, hill); }
  const bar = Math.max(2, Math.round(3 * scale)); for (let v = -bar; v < b + bar; v++) for (let u = -bar; u < a + bar; u++) { const edge = u < 0 || v < 0 || u >= a || v >= b, cross = !r.wide && (Math.abs(u - a / 2) < bar / 2.4 || Math.abs(v - b / 2) < bar / 2.4), col = r.wide && u % Math.round(a / 3) < 2; if (edge || cross || col) p.px(x0 + u, y0 + v, wood[u === -bar || v === -bar ? 3 : u === a + bar - 1 || v === b + bar - 1 ? 0 : 2]); }
  for (let u = -bar - 3; u < a + bar + 3; u++) for (let v = 0; v < 3; v++) p.px(x0 + u, y0 + b + bar + v, wood[v ? 1 : 3]);
  w.windowAt = { x: x0 + a / 2, y: y0 + b / 2, a, b };
}
function paintCloudIn(p, x, y, wide, w, rng, [x0, y0, x1, y1]) { const q = { W: p.W, H: p.H, px: (i, j, c) => { if (i >= x0 && i < x1 && j >= y0 && j < y1) p.px(i, j, c); } }; paintCloud(q, x, y, wide, cloudTones(w), rng, w.side); }
export { shiftHex, lerp };
