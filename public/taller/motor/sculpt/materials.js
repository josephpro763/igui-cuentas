// Materiales y dibujos de superficie (manchas, rayas, madera, ladrillo…), calculados a partir
// de la posición, sin texturas: sirven igual para un sprite de 32 px que para una imagen grande.
import { hexToLin, shiftHex, COLORS } from '../core/color.js';
import { Noise } from '../core/noise.js';

const noise = new Noise(4242);

const PRESETS = {
  mate: { rough: 0.85 },
  piel: { rough: 0.6, sss: 0.35 },
  tela: { rough: 0.95 },
  plastico: { rough: 0.3 },
  vinilo: { rough: 0.42, sss: 0.15 },
  metal: { rough: 0.28, metal: 1 },
  oro: { color: '#f0b63a', rough: 0.22, metal: 1 },
  plata: { color: '#cdd5df', rough: 0.22, metal: 1 },
  bronce: { color: '#c08445', rough: 0.35, metal: 1 },
  cobre: { color: '#d17f52', rough: 0.3, metal: 1 },
  hierro: { color: '#7d8492', rough: 0.45, metal: 1 },
  madera: { color: '#9a653c', color2: '#7a4c2c', pattern: 'wood', scale: 1, rough: 0.8 },
  piedra: { color: '#8b8f99', color2: '#747883', pattern: 'noise', scale: 5, rough: 0.92 },
  cristal: { color: '#8fe0f0', rough: 0.06, glass: 0.75 },
  hielo: { color: '#a9e4f7', color2: '#d9f6ff', pattern: 'noise', scale: 3, rough: 0.12, glass: 0.45, sss: 0.4 },
  gema: { rough: 0.05, glass: 0.55, emit: 0.08 },
  neon: { emit: 2.4, rough: 0.5 },
  fuego: { color: '#ff7a1f', color2: '#ffd34d', pattern: 'gradient', emit: 2.2, rough: 1 },
  lava: { color: '#2f2228', color2: '#ff6a21', pattern: 'lava', scale: 3.4, emit2: 2.6, rough: 0.9 },
  galaxia: { color: '#2a1f5c', color2: '#e9d8ff', pattern: 'stars', scale: 9, rough: 0.35, emit2: 1.6 },
};
PRESETS.arcoiris = { color: '#ff6b6b', color2: '#b06bf0', pattern: 'rainbow', rough: 0.5, from: 0, to: 1.2 };
const BANDS = ['#ff6b6b', '#ff9f45', '#ffdd55', '#6bcb77', '#4dc4e8', '#6a86fb', '#b974f0'], LIN_BANDS = BANDS.map(hexToLin); // siete franjas
export const MATERIAL_NAMES = Object.keys(PRESETS);

export function resolveColor(c, fallback = '#a0a0a8') {
  if (!c) return fallback;
  if (Array.isArray(c)) return c;
  const key = String(c).toLowerCase();
  if (key.startsWith('#')) return key;
  return COLORS[key] || fallback;
}

// De la forma corta ('#hex', 'oro', {color, pattern…}) a la completa
export function material(def) {
  let d = def;
  if (typeof def === 'string') d = PRESETS[def] ? { base: def } : { color: def };
  if (d.base && !PRESETS[d.base]) d = { ...d, color: d.color || d.base }; // el nombre era un color
  const base = PRESETS[d.base] || {};
  const m = { rough: 0.7, metal: 0, emit: 0, emit2: 0, glass: 0, sss: 0.12, scale: 4, amount: 0.5, pattern: null, axis: 'y', ...base, ...d };
  m.color = resolveColor(m.color);
  m.color2 = resolveColor(m.color2, shiftHex(m.color, { light: -0.12, hue: -8 }));
  m.lin = hexToLin(m.color); m.lin2 = hexToLin(m.color2); if (m.pattern === 'rainbow') { m.bands = BANDS; m.linBands = LIN_BANDS; }
  return m;
}

const AXIS = { x: 0, y: 1, z: 2 };
const P = [0, 0, 0];
// Resultado compartido para no crear objetos en los bucles de render:
// m = mezcla hacia color2 (0..1), s = multiplicador de luz
export const OUT = { m: 0, s: 1 };

const frac = (x) => x - Math.floor(x);
const edge = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };

export function pattern(mat, x, y, z, nx = 0, ny = 1, nz = 0) {
  OUT.m = 0; OUT.s = 1;
  if (!mat.pattern) return OUT;
  const k = mat.scale, a = mat.amount;
  switch (mat.pattern) {
    case 'spots': {
      const w = noise.worley3(x * k, y * k, z * k);
      OUT.m = 1 - edge(a * 0.75 - 0.05, a * 0.75 + 0.05, w[0] * (0.75 + 0.5 * w[2]));
      break;
    }
    case 'speckle': {
      const w = noise.worley3(x * k * 2, y * k * 2, z * k * 2);
      OUT.m = w[2] < a ? 1 - edge(0.2, 0.3, w[0]) : 0;
      break;
    }
    case 'dots': case 'starlets': { // lunares y estrellitas de tela: en cuadrícula al tresbolillo, pegados a la cara que mira cada trozo
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), u = (ay > ax && ay > az ? x : ax > az ? z : x) * k, v = (ay > ax && ay > az ? z : y) * k * 1.1, row = Math.round(v), dv = v - row, sh = row & 1 ? 0.5 : 0, du = u + sh - Math.round(u + sh), d = Math.hypot(du, dv);
      if (mat.pattern === 'dots') OUT.m = 1 - edge(a * 0.5 - 0.04, a * 0.5 + 0.04, d); else { const t = Math.atan2(du, dv), five = Math.PI * 0.4, w = Math.abs(t - Math.round(t / five) * five) / (five / 2), r = a * 0.62 * (1 - 0.56 * w); OUT.m = 1 - edge(r - 0.03, r + 0.03, d); }
      break;
    }
    case 'stripes': {
      P[0] = x; P[1] = y; P[2] = z;
      const c = P[AXIS[mat.axis]], wob = noise.n3(x * k * 0.8, y * k * 0.8, z * k * 0.8) * (mat.wobble ?? 0.35);
      const s = Math.abs(frac(c * k + wob) * 2 - 1);
      OUT.m = edge(1 - a - 0.06, 1 - a + 0.06, s);
      break;
    }
    case 'gradient': {
      P[0] = x; P[1] = y; P[2] = z;
      const lo = mat.from ?? 0, hi = mat.to ?? 1;
      OUT.m = lo <= hi ? edge(lo, hi, P[AXIS[mat.axis]]) : 1 - edge(hi, lo, P[AXIS[mat.axis]]);
      break;
    }
    case 'rainbow': { // aquí m es el número de franja
      const c = (y + 0.22 * z + 0.02 * noise.n3(x * 5, y * 5, z * 5) - (mat.from ?? 0)) / Math.max(1e-6, (mat.to ?? 1) - (mat.from ?? 0));
      OUT.m = Math.max(0, Math.min(6, Math.floor((1 - c) * 7))); break;
    }
    case 'noise': OUT.m = edge(0.5 - a, 1.1 - a, 0.5 + 0.7 * noise.fbm3(x * k, y * k, z * k, 3)); break;
    case 'fur': {
      const f = noise.fbm3(x * k * 5, y * k * 1.6, z * k * 5, 3);
      OUT.s = 1 + 0.16 * f; OUT.m = edge(0.15, 0.6, f) * a * 0.6;
      break;
    }
    case 'wood': {
      const w = noise.n3(x * k * 2, y * k * 0.7, z * k * 2);
      const r = frac((x * 1.3 + z) * k * 3.5 + w * 1.6);
      OUT.m = edge(0.35, 0.95, r); OUT.s = 1 + 0.07 * noise.n3(x * k * 14, y * k * 1.5, z * k * 14);
      break;
    }
    case 'planks': {
      P[0] = x; P[1] = y; P[2] = z;
      const c = P[AXIS[mat.axis]] * k, i = Math.floor(c), f = frac(c), g = Math.min(f, 1 - f);
      OUT.s = (g < 0.05 ? 0.5 : 1) * (0.9 + 0.2 * frac(Math.sin(i * 91.7) * 437.5));
      OUT.m = edge(0.2, 0.9, 0.5 + noise.n3(x * 9, y * 9 + i * 7, z * 9)) * 0.5;
      break;
    }
    case 'bricks': case 'tiles': case 'cobble': {
      // Se proyecta sobre el plano dominante de la normal
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      let u, v; if (ay > ax && ay > az) { u = x; v = z; } else if (ax > az) { u = z; v = y; } else { u = x; v = y; }
      if (mat.pattern === 'cobble') {
        const w = noise.worley2(u * k, v * k);
        OUT.s = edge(0.04, 0.16, w[1] - w[0]) * 0.45 + 0.6; OUT.m = w[2];
      } else {
        const vv = v * k * (mat.pattern === 'tiles' ? 1.3 : 2), r = Math.floor(vv), uu = u * k + (r & 1) * 0.5;
        const f = frac(uu), g = frac(vv), id = frac(Math.sin(Math.floor(uu) * 12.9 + r * 78.2) * 43758.5);
        if (mat.pattern === 'bricks') OUT.s = f < 0.06 || g < 0.12 ? 0.62 : 0.92 + 0.14 * id;
        else OUT.s = (0.72 + 0.36 * (1 - g)) * (Math.abs(f - 0.5) > 0.46 ? 0.75 : 1) * (0.95 + 0.1 * id);
        OUT.m = id * a;
      }
      break;
    }
    case 'scales': {
      P[0] = x; P[1] = y; P[2] = z;
      const vv = y * k * 1.7, r = Math.floor(vv), u = Math.atan2(x, z) * k * 0.55 + (r & 1) * 0.5;
      const f = frac(u) - 0.5, g = frac(vv), d = Math.hypot(f, (g - 0.9) * 0.62);
      OUT.s = 0.82 + 0.3 * edge(0.6, 0.2, d); OUT.m = edge(0.46, 0.6, d) * a;
      break;
    }
    case 'checker': OUT.m = (Math.floor(x * k) + Math.floor(y * k) + Math.floor(z * k)) & 1; break;
    case 'marble': OUT.m = Math.pow(1 - Math.abs(Math.sin((x + z * 0.6) * k + 4 * noise.fbm3(x * k * 0.6, y * k * 0.6, z * k * 0.6, 4))), 3); break;
    case 'leaf': { // follaje: grumos con sombra entre hojas
      const w = noise.worley3(x * k, y * k, z * k);
      OUT.s = 0.72 + 0.42 * edge(0.75, 0.15, w[0]); OUT.m = w[2] > 1 - a ? edge(0.6, 0.3, w[0]) : 0;
      break;
    }
    case 'grass': {
      const f = noise.fbm3(x * k, y * k, z * k, 3);
      OUT.m = edge(-0.15, 0.35, f) * a * 1.6; OUT.s = 0.94 + 0.12 * noise.n3(x * k * 6, y * k * 6, z * k * 6);
      break;
    }
    case 'lava': {
      const w = noise.worley3(x * k, y * k, z * k);
      OUT.m = 1 - edge(0.04, 0.18, w[1] - w[0]);
      break;
    }
    case 'stars': {
      const w = noise.worley3(x * k, y * k, z * k);
      OUT.m = w[2] > 0.45 ? 1 - edge(0.05, 0.14, w[0]) : 0;
      OUT.s = 1 + 0.9 * Math.max(0, noise.fbm3(x * 2.5, y * 2.5, z * 2.5, 3));
      break;
    }
    case 'windows': {
      const ax = Math.abs(nx), az = Math.abs(nz);
      if (Math.abs(ny) > 0.6) break;
      const u = (ax > az ? z : x) * k, v = y * k, f = frac(u), g = frac(v);
      const on = frac(Math.sin(Math.floor(u) * 45.1 + Math.floor(v) * 94.3 + (ax > az ? 17 : 0)) * 9301.7) < a;
      if (f > 0.25 && f < 0.75 && g > 0.22 && g < 0.74) { if (on) OUT.m = 1; else OUT.s = 0.55; }
      break;
    }
    default: throw new Error('Dibujo de material desconocido: ' + mat.pattern);
  }
  return OUT;
}
export const PATTERNS = ['spots', 'speckle', 'dots', 'starlets', 'stripes', 'gradient', 'noise', 'fur', 'wood', 'planks', 'bricks', 'tiles',
  'cobble', 'scales', 'checker', 'marble', 'rainbow', 'leaf', 'grass', 'lava', 'stars', 'windows'];

// Color lineal final de un punto (sin luz). Escribe en `out` y devuelve la emisión.
export function surface(mat, x, y, z, nx, ny, nz, out) {
  const o = pattern(mat, x, y, z, nx, ny, nz), m = mat.linBands ? 0 : o.m, s = o.s, a = mat.linBands ? mat.linBands[o.m] : mat.lin, b = mat.lin2;
  out[0] = (a[0] + (b[0] - a[0]) * m) * s;
  out[1] = (a[1] + (b[1] - a[1]) * m) * s;
  out[2] = (a[2] + (b[2] - a[2]) * m) * s;
  return mat.emit + mat.emit2 * m;
}
