// Color en OKLab/OKLCH: rampas con giro de tono, paletas y nombres en español e inglés.
import { clamp, lerp } from './math.js';

export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  let h = String(hex).replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (!Number.isFinite(n)) throw new Error('Color no válido: ' + hex);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const two = (x) => { const v = Math.round(clamp(x) * 255); return (Number.isFinite(v) ? v : 0).toString(16).padStart(2, '0'); }; // NaN -> 0: así rgbToHex nunca emite '#nannannan' que luego tumbe una creación
export const rgbToHex = (rgb) => '#' + two(rgb[0]) + two(rgb[1]) + two(rgb[2]);
export const hexToLin = (hex) => hexToRgb(hex).map(toLinear);
export const linToHex = (lin) => rgbToHex(lin.map((c) => toSrgb(clamp(c))));

export function linToLab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function labToLin(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Muy de vez en cuando (una entre millones, sin repetirse) una cuenta de estas ha salido NaN. Se rehace; todo color pasa por aquí
let tropiezos = 0; export const cuantosTropiezos = () => tropiezos;
const sano = (v) => v[0] === v[0] && v[1] === v[1] && v[2] === v[2];
const rehaz = (cuenta, reserva) => { for (let i = 0; i < 3; i++) { tropiezos++; const v = cuenta(); if (sano(v)) return v; } return reserva; };
export const hexToLab = (hex) => { const v = linToLab(...hexToLin(hex)); return sano(v) ? v : rehaz(() => linToLab(...hexToLin(hex)), [0.6, 0, 0]); };
export function hexToLch(hex) {
  const cuenta = () => { const [L, a, b] = hexToLab(hex); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180) / Math.PI]; }, v = cuenta();
  return sano(v) ? v : rehaz(cuenta, [0.6, 0, 0]);
}
// Baja el croma hasta que el color cabe en sRGB, en vez de recortar canales y cambiar el tono.
export function lchToLin(L, C, H) {
  const h = (H * Math.PI) / 180, ca = Math.cos(h), sa = Math.sin(h);
  L = clamp(L);
  let c = Math.max(0, C);
  for (let i = 0; i < 24; i++) {
    const rgb = labToLin(L, c * ca, c * sa);
    if (rgb.every((x) => x >= -0.0005 && x <= 1.0005)) return rgb.map((x) => clamp(x));
    c *= 0.9;
  }
  return labToLin(L, 0, 0).map((x) => clamp(x));
}
export const lchToHex = (L, C, H) => { const v = lchToLin(L, C, H), g = clamp(L) ** 3; return linToHex(sano(v) ? v : rehaz(() => lchToLin(L, C, H), [g, g, g])); };

const segura = (cuenta, hex) => { for (let i = 0; i < 3; i++) { const c = cuenta(); if (!c.includes('n')) return c; tropiezos++; } return hex; };
export function mixHex(a, b, t) {
  return segura(() => { const p = hexToLab(a), q = hexToLab(b); return linToHex(labToLin(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)).map((x) => clamp(x))); }, a);
}
export function shiftHex(hex, { light = 0, chroma = 1, hue = 0 } = {}) {
  return segura(() => { const [L, C, H] = hexToLch(hex); return lchToHex(L + light, C * chroma, H + hue); }, hex);
}

function hueToward(from, to, amount) {
  let d = ((to - from + 540) % 360) - 180;
  return from + clamp(d, -amount, amount);
}

// Rampa de n tonos, del más oscuro al más claro. Las sombras viran a violeta y las luces a
// amarillo cálido: es lo que hace que un sprite parezca pintado y no solo oscurecido.
export function ramp(hex, n = 6, { cool = 288, warm = 92, shift = 34, contrast = 1, mid = 0.56 } = {}) { // `mid`: sitio del color base dentro de la rampa
  const [L, C, H] = hexToLch(hex);
  const gray = C < 0.025;
  const out = [];
  const lo = Math.max(0.13, L * (0.4 - 0.06 * contrast) + 0.045 * (1 - L));
  const hi = Math.min(0.985, L + (1 - L) * 0.72 * contrast + 0.04);

  for (let i = 0; i < n; i++) {
    const t = n === 1 ? mid : i / (n - 1);
    if (t <= mid) {
      const k = 1 - t / mid; // 1 = sombra profunda
      const l = lerp(L, lo, Math.pow(k, 0.92));
      const c = gray ? lerp(C, 0.032, k) : C * (1 - 0.22 * k) + 0.012 * k;
      const h = gray ? cool : hueToward(H, cool, shift * k);
      out.push(lchToHex(l, c, h));
    } else {
      const k = (t - mid) / (1 - mid); // 1 = brillo
      const l = lerp(L, hi, Math.pow(k, 0.95));
      const c = gray ? lerp(C, 0.012, k) : C * (1 - 0.42 * k * k);
      const h = gray ? (L > 0.8 ? warm : C > 0.006 ? H : cool) : hueToward(H, warm, shift * 0.8 * k);
      out.push(lchToHex(l, c, h));
    }
  }
  return out;
}

// Interpola una lista de paradas [[t, '#hex'], ...] en OKLab y devuelve RGB lineal.
export class Gradient {
  constructor(stops) {
    this.t = stops.map((s) => s[0]);
    this.lab = stops.map((s) => hexToLab(s[1]));
  }
  at(t) {
    const T = this.t, n = T.length;
    if (t <= T[0]) return labToLin(...this.lab[0]);
    if (t >= T[n - 1]) return labToLin(...this.lab[n - 1]);
    let i = 1; while (T[i] < t) i++;
    const f = (t - T[i - 1]) / (T[i] - T[i - 1]), a = this.lab[i - 1], b = this.lab[i];
    return labToLin(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
  }
}

// Reduce una lista de colores (con peso) a k colores: k-medias en OKLab, sembrado con los más
// usados y separados. Devuelve hex.
export function reducePalette(weighted, k) {
  const items = [...weighted].map(([hex, w]) => ({ hex, w, lab: hexToLab(hex) }));
  if (items.length <= k) return items.map((i) => i.hex);
  items.sort((a, b) => b.w - a.w);
  const dist = (p, q) => (p[0] - q[0]) ** 2 * 1.4 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  const centers = [items[0].lab.slice()];
  while (centers.length < k) {
    let best = null, bd = -1;
    for (const it of items) {
      const d = Math.min(...centers.map((c) => dist(c, it.lab))) * Math.sqrt(it.w);
      if (d > bd) { bd = d; best = it; }
    }
    centers.push(best.lab.slice());
  }
  for (let r = 0; r < 12; r++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (const it of items) {
      let bi = 0, bd = Infinity;
      for (let i = 0; i < centers.length; i++) { const d = dist(centers[i], it.lab); if (d < bd) { bd = d; bi = i; } }
      const s = sum[bi]; s[0] += it.lab[0] * it.w; s[1] += it.lab[1] * it.w; s[2] += it.lab[2] * it.w; s[3] += it.w;
    }
    sum.forEach((s, i) => { if (s[3]) centers[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  return [...new Set(centers.map((c) => linToHex(labToLin(...c).map((x) => clamp(x)))))];
}

export function nearestIndex(labs, lab) {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < labs.length; i++) {
    const p = labs[i];
    const d = (p[0] - lab[0]) ** 2 * 1.4 + (p[1] - lab[1]) ** 2 + (p[2] - lab[2]) ** 2;
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}

// Colores con nombre. No son los de CSS: están elegidos para que combinen entre sí.
export const COLORS = {
  rojo: '#d63f34', carmesi: '#a8233f', granate: '#7d1f35', coral: '#ff7a59', salmon: '#f79a80',
  naranja: '#f0852d', ambar: '#f2a93b', mostaza: '#d9a02b', amarillo: '#f7cb45', dorado: '#e9b13c',
  lima: '#a8d543', verde: '#46a85a', oliva: '#83893a', bosque: '#2c6b46', esmeralda: '#1fa678',
  menta: '#86dfb8', jade: '#2fae8c', turquesa: '#2db7ac', cian: '#3cc7de', celeste: '#7cc6ef',
  azul: '#3a74d4', cobalto: '#2c54b5', marino: '#243f78', indigo: '#4a45b0', violeta: '#7e58d3',
  morado: '#8a49b8', lila: '#b79bef', lavanda: '#cabaf5', magenta: '#d13f9c', fucsia: '#e8479f',
  rosa: '#f28cb0', durazno: '#fbbf95', marron: '#8a5a3d', chocolate: '#5b3829', terracota: '#c4623f',
  beige: '#e2caa2', crema: '#f7e8c9', arena: '#e5c88b', blanco: '#f3f0ea', hueso: '#e9dfc8',
  gris: '#8d93a0', plomo: '#5d6472', plateado: '#c2cbd6', negro: '#2d2936', carbon: '#383640',
  cobre: '#c8784a', bronce: '#b17a3c', oro: '#eab43e', plata: '#c6ced9',
};

// Paletas cerradas que se pueden pedir por nombre.
export const PALETTES = {
  igui: ['#17131f', '#2b2136', '#45304d', '#6b3d57', '#9c4a55', '#d15f4e', '#f58a4f', '#fbbf5d', '#fdeaa8',
    '#143038', '#17515a', '#1f7d74', '#38ab82', '#7fd08a', '#cdeb9c', '#1f2f55', '#2f5391', '#4a8bc9',
    '#7cc7e8', '#c9f0f2', '#5a4a8c', '#8f6cc4', '#c89be0', '#f5c6dc', '#3a2a28', '#6b4636', '#a1714a',
    '#d3a873', '#f2dcb0', '#5a6170', '#949cab', '#fffaf0'],
  consola: ['#0f2a1d', '#2f5a35', '#7f9f3a', '#c7d66a'],
  pico: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d',
    '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'],
  neon: ['#0b0716', '#1c1038', '#3b1a66', '#7a1f8f', '#d92b9c', '#ff5fa2', '#ffb0d0', '#0f3b66', '#1479b8',
    '#27d3f5', '#b5fbff', '#f9f871', '#ffb347', '#ffffff'],
  otono: ['#211518', '#40211f', '#6e2f22', '#a2452a', '#d3692f', '#eb9a3f', '#f6cb6b', '#fbeebc', '#3c3a22',
    '#66642f', '#9a9544', '#2b3340', '#51606b', '#8d9ea0', '#d3dccb'],
  hielo: ['#101a33', '#1d3260', '#2f5a94', '#4d8fc4', '#7cc0e2', '#b4e3f2', '#e8f8fc', '#ffffff', '#3b3565',
    '#6d63a0', '#a69fd0'],
  sepia: ['#1f1712', '#3f2d20', '#6b4c33', '#99704a', '#c69c6d', '#e6c898', '#f8ecd0'],
  grises: ['#101014', '#2a2a32', '#4a4a55', '#70707d', '#9a9aa6', '#c6c6cf', '#eeeef2'],
};
