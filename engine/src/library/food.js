// Comida y bebida. Todo lleva enganches `cabeza` y `cara`: cualquier bocado puede tener sombrero o carita.
import { Sculpt } from '../sculpt/sculpt.js';
import { curve, TAU } from '../core/math.js';
import { mixHex } from '../core/color.js';
import { dark, pale } from './creatures.js';
import { flame } from './items.js';

const obj = (name, o) => new Sculpt(name, { res: 56, ...o });
const hooks = (s, top, face, size = 0.9) => s.anchor('cabeza', top, { size }).anchor('cara', face, { size });
// Perfil de torno suavizado
export const soft = (profile, n = 4) => curve(profile, (profile.length - 1) * n).map(([r, y]) => [Math.max(0, r), y]);
const stem = (s, x, y, z, h = 0.18, lean = 0.06, color = '#7a4c2c', r = 0.024) => s.tube([[x, y, z, r], [x + lean * 0.3, y + h * 0.6, z, r * 0.85], [x + lean, y + h, z, r * 1.2]], color);
// Polígono con las esquinas redondeadas
export function rounded(points, r, n = 5) {
  const out = [], N = points.length;
  for (let i = 0; i < N; i++) {
    const a = points[(i + N - 1) % N], b = points[i], c = points[(i + 1) % N];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * 0.48, lc * 0.48);
    const p = [b[0] + ((a[0] - b[0]) * k) / la, b[1] + ((a[1] - b[1]) * k) / la], q = [b[0] + ((c[0] - b[0]) * k) / lc, b[1] + ((c[1] - b[1]) * k) / lc];
    for (let j = 0; j <= n; j++) { const u = j / n, v = 1 - u; out.push([v * v * p[0] + 2 * u * v * b[0] + u * u * q[0], v * v * p[1] + 2 * u * v * b[1] + u * u * q[1]]); }
  }
  return out;
}
const GREEN = '#5aab4a', DOUGH = '#e2a352';
const SPRINKLES = ['#ff5d73', '#ffd23f', '#5ac8fa', '#7ed957', '#ffffff', '#b57bee'];

// ------------------------------------------------------------ fruta

export function manzana({ color = '#e0383e' } = {}) {
  const s = obj('manzana');
  s.lathe([0, 0, 0], soft([[0, 0.05], [0.13, 0.015], [0.3, 0.1], [0.42, 0.34], [0.43, 0.55], [0.34, 0.74], [0.18, 0.79], [0.07, 0.75], [0, 0.66]]), { color, color2: mixHex(color, '#ffd257', 0.55), pattern: 'gradient', axis: 'y', from: 0.6, to: 1.0, rough: 0.22, sss: 0.35 });
  stem(s, 0, 0.68, 0, 0.25, 0.07); s.leaf([0.03, 0.85, 0], 0.3, 0.17, GREEN, { rot: [10, 30, -58], bend: 30, thick: 0.02 });
  return hooks(s, [0, 0.77, 0], [0, 0.42, 0.42]);
}
export function naranja({ color = '#f59222' } = {}) {
  const s = obj('naranja');
  s.ball([0, 0.42, 0], [0.43, 0.41, 0.43], { color, color2: dark(color, 0.06), pattern: 'speckle', scale: 8, amount: 0.6, rough: 0.4, sss: 0.4 }, { seg: 36 }).cyl([0, 0.825, 0], 0.045, 0.03, '#4d8a3c', { seg: 6 });
  s.leaf([0.02, 0.83, 0], 0.32, 0.17, GREEN, { rot: [6, 40, -66], bend: 26, thick: 0.02 }).leaf([-0.01, 0.83, 0], 0.22, 0.13, '#4d9a42', { rot: [6, -30, 70], bend: 26, thick: 0.02 });
  return hooks(s, [0, 0.82, 0], [0, 0.42, 0.43]);
}
export function limon({ color = '#ffd93b' } = {}) {
  const s = obj('limón');
  s.mat('m', { color, color2: dark(color, 0.05), pattern: 'speckle', scale: 8, amount: 0.5, rough: 0.35, sss: 0.4 }).soft('c', 0.12);
  s.ball([0, 0.38, 0], [0.42, 0.34, 0.34], 'm', { rot: [0, 0, 18] }).ball([0.41, 0.515, 0], [0.1, 0.075, 0.075], 'm', { rot: [0, 0, 18] }).ball([-0.39, 0.25, 0], [0.09, 0.075, 0.075], 'm', { rot: [0, 0, 18] }).hard();
  s.leaf([-0.42, 0.26, 0], 0.32, 0.16, GREEN, { rot: [0, 20, 26], bend: 30, thick: 0.02 });
  return hooks(s, [0, 0.72, 0], [0, 0.38, 0.34], 0.8);
}
export function platano({ color = '#ffd53e' } = {}) {
  const s = obj('plátano');
  s.mat('p', { color, rough: 0.42, sss: 0.3 }).mat('punta', '#6b4a2c');
  const one = (z, dx, dy, k) => s.tube([[-0.4, 0.94, 0, 0.04], [-0.4 + dx * 0.4, 0.8, z * 0.5, 0.05], [-0.34 + dx, 0.52 + dy, z, 0.115 * k], [-0.12 + dx, 0.24 + dy, z, 0.145 * k], [0.2 + dx, 0.13 + dy, z, 0.125 * k], [0.43 + dx, 0.2 + dy, z, 0.055], [0.48 + dx, 0.225 + dy, z, 0.034]], 'p', { seg: 6, steps: 24 }).tube([[0.475 + dx, 0.222 + dy, z, 0.036], [0.52 + dx, 0.25 + dy, z, 0.03]], 'punta', { seg: 6 });
  one(-0.12, 0.05, 0.12, 0.95); one(0.08, 0, 0, 1);
  s.tube([[-0.4, 0.9, 0, 0.048], [-0.43, 1.02, 0, 0.045]], '#8a6a34', { seg: 6 });
  return hooks(s, [-0.42, 1.0, 0], [-0.02, 0.22, 0.2], 0.6);
}
const ringRadius = (profile, y) => { for (let i = 1; i < profile.length; i++) { const [a, b] = [profile[i - 1], profile[i]]; if (y >= a[1] && y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(1e-6, b[1] - a[1]); } return 0; };
export function fresa({ color = '#e8323f' } = {}) {
  const s = obj('fresa'), body = soft([[0, 0.0], [0.1, 0.03], [0.26, 0.26], [0.38, 0.52], [0.36, 0.68], [0.22, 0.77], [0, 0.79]]);
  s.lathe([0, 0, 0], body, { color, color2: pale(color, 0.08), pattern: 'gradient', axis: 'y', from: 0.7, to: 0.95, rough: 0.26, sss: 0.4 });
  for (let r = 0; r < 6; r++) { const y = 0.12 + r * 0.11, R = ringRadius(body, y), n = Math.max(4, Math.round(R * 26)); for (let i = 0; i < n; i++) { const a = ((i + (r % 2) / 2) / n) * TAU; s.ball([Math.sin(a) * R, y, Math.cos(a) * R], [0.017, 0.028, 0.017], '#ffe08a', { seg: 6 }); } }
  for (let i = 0; i < 7; i++) s.leaf([0, 0.775, 0], 0.32, 0.15, i % 2 ? GREEN : '#489a40', { rot: [94, (i / 7) * 360, 0], bend: -22, thick: 0.02 });
  stem(s, 0, 0.77, 0, 0.17, 0.05, '#6e9a3e');
  return hooks(s, [0, 0.8, 0], [0, 0.46, 0.35], 0.75);
}
export function cereza({ color = '#d3203a' } = {}) {
  const s = obj('cerezas'), m = { color, rough: 0.12, sss: 0.35 };
  s.ball([-0.23, 0.24, 0.04], [0.245, 0.235, 0.24], m).ball([0.24, 0.205, -0.03], [0.22, 0.21, 0.215], m);
  s.tube([[-0.21, 0.45, 0.04, 0.018], [-0.12, 0.72, 0, 0.018], [0.08, 0.98, 0, 0.026]], '#7a9a3e').tube([[0.23, 0.39, -0.03, 0.018], [0.2, 0.7, 0, 0.018], [0.08, 0.98, 0, 0.026]], '#7a9a3e');
  s.leaf([0.08, 0.97, 0], 0.44, 0.22, GREEN, { rot: [0, 24, -104], bend: 30, thick: 0.02 });
  return hooks(s, [0.08, 0.99, 0], [-0.23, 0.24, 0.27], 0.5);
}
export function uvas({ color = '#7a4fc0' } = {}) {
  const s = obj('uvas'), c = [color, pale(color, 0.05), dark(color, 0.05)].map((k) => ({ color: k, rough: 0.16, sss: 0.45 }));
  let k = 0;
  for (const [y, r, n] of [[0.74, 0.2, 6], [0.76, 0, 1], [0.6, 0.27, 8], [0.46, 0.21, 6], [0.33, 0.15, 5], [0.2, 0.09, 3], [0.09, 0, 1]]) for (let i = 0; i < n; i++, k++) { const a = ((i + k * 0.13) / n) * TAU; s.ball([Math.sin(a) * r, y + 0.02 * Math.sin(k * 5), Math.cos(a) * r], 0.112, c[k % 3], { seg: 14 }); }
  stem(s, 0, 0.8, 0, 0.24, 0.07); s.leaf([0.02, 0.9, 0.02], 0.36, 0.3, GREEN, { rot: [40, 60, -30], bend: 30, thick: 0.02, base: 0.6 }).leaf([0, 0.88, 0], 0.28, 0.24, '#4d9a42', { rot: [50, -70, 20], bend: 30, thick: 0.02, base: 0.6 });
  return hooks(s, [0.05, 0.95, 0], [0, 0.52, 0.34], 0.7);
}
const halfDisc = (r, up = false, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = (up ? 0 : Math.PI) + (i / n) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; });
export function sandia({ color = '#f04c56' } = {}) {
  const s = obj('sandía');
  s.extrude([0, 0.6, 0], halfDisc(0.6), 0.22, { color: '#3f9a4c', color2: '#2a7440', pattern: 'stripes', axis: 'x', scale: 6, amount: 0.45 }, { bevel: 0.02 }).extrude([0, 0.606, 0], halfDisc(0.545), 0.25, '#e6f2c4', { bevel: 0.012 }).extrude([0, 0.612, 0], halfDisc(0.5), 0.28, { color, rough: 0.4, sss: 0.45 }, { bevel: 0.015 });
  for (const [x, y] of [[-0.32, 0.48], [-0.12, 0.5], [0.1, 0.49], [0.31, 0.47], [-0.22, 0.33], [0, 0.3], [0.21, 0.32], [-0.08, 0.19], [0.1, 0.18]]) for (const z of [0.14, -0.14]) s.ball([x, y, z], [0.021, 0.035, 0.012], '#3a2730', { rot: [0, 0, x * 70], seg: 8 });
  return hooks(s, [0, 0.62, 0], [0, 0.36, 0.145], 0.7);
}
export function pina({ color = '#f2b33d' } = {}) {
  const s = obj('piña');
  s.lathe([0, 0, 0], soft([[0, 0.0], [0.18, 0.01], [0.31, 0.16], [0.345, 0.38], [0.3, 0.6], [0.18, 0.72], [0, 0.74]]), { color, color2: dark(color, 0.17), pattern: 'scales', scale: 3.6, amount: 1, rough: 0.6 });
  [[8, 70, 0.3], [7, 48, 0.36], [6, 28, 0.42], [4, 10, 0.44]].forEach(([n, tilt, len], r) => { for (let i = 0; i < n; i++) s.leaf([0, 0.7 + r * 0.025, 0], len, 0.12, r % 2 ? '#57a84c' : '#3f8a48', { rot: [tilt, ((i + r * 0.4) / n) * 360, 0], bend: 34 - r * 6, thick: 0.022 }); });
  return hooks(s, [0, 0.98, 0], [0, 0.36, 0.34], 0.72);
}
export function pera({ color = '#cbd84c' } = {}) {
  const s = obj('pera');
  s.lathe([0, 0, 0], soft([[0, 0.03], [0.16, 0.0], [0.34, 0.13], [0.385, 0.32], [0.29, 0.54], [0.2, 0.72], [0.12, 0.83], [0, 0.85]]), { color, color2: mixHex(color, '#f0a040', 0.6), pattern: 'gradient', axis: 'x', from: 0.1, to: 0.7, rough: 0.35, sss: 0.4 });
  stem(s, 0, 0.82, 0, 0.2, 0.07); s.leaf([0.03, 0.92, 0], 0.27, 0.15, GREEN, { rot: [0, 30, -70], bend: 30, thick: 0.02 });
  return hooks(s, [0, 0.86, 0], [0, 0.32, 0.38], 0.72);
}
export function melocoton({ color = '#ffab7a' } = {}) {
  const s = obj('melocotón', { res: 60 });
  s.mat('m', { color, color2: '#f2586a', pattern: 'gradient', axis: 'x', from: -0.1, to: 0.55, rough: 0.6, sss: 0.55 }).soft('c', 0.05).ball([-0.1, 0.4, 0], [0.34, 0.39, 0.39], 'm').ball([0.12, 0.4, 0], [0.32, 0.38, 0.38], 'm').hard();
  stem(s, 0.01, 0.73, 0, 0.16, 0.03); s.leaf([0.01, 0.83, 0], 0.36, 0.17, GREEN, { rot: [10, 24, -76], bend: 34, thick: 0.02 }).leaf([0.0, 0.83, 0], 0.28, 0.14, '#4d9a42', { rot: [10, -30, 72], bend: 34, thick: 0.02 });
  return hooks(s, [0, 0.78, 0], [0, 0.38, 0.39], 0.82);
}
export function aguacate({ color = '#54682f' } = {}) {
  const s = obj('aguacate', { res: 72 });
  s.mat('piel', { color, rough: 0.45 }).soft('c', 0.12).limb([[0, 0.37, 0, 0.36], [0, 0.76, 0, 0.2]], 'piel', { flat: 0.7 });
  s.cut('box', { at: [0, 0.5, 0.4], size: [1.4, 1.6, 0.68], round: 0.01, blend: 0.03 }, '#a4c653').paint('limb', { path: [[0, 0.37, 0.06, 0.3], [0, 0.75, 0.06, 0.15]] }, '#f0f2a4').hard();
  s.ball([0, 0.33, 0.07], [0.165, 0.165, 0.13], { color: '#92552f', rough: 0.22 });
  return hooks(s, [0, 0.95, 0.02], [0, 0.66, 0.07], 0.5);
}
export function coco({ color = '#7d5135' } = {}) {
  const s = obj('coco', { res: 64 });
  s.mat('c', { color, color2: dark(color, 0.08), pattern: 'fur', scale: 1.6, rough: 0.95 }).soft('c', 0.02).ball([0, 0.42, 0], 0.42, 'c').cut('box', { at: [0, 0.98, 0.12], size: [1.4, 0.8, 1.4], round: 0.01, rot: [22, 0, 0], blend: 0.012 }, '#fdfaf0').cut('ball', { at: [0, 0.56, 0.02], size: [0.3, 0.24, 0.3], blend: 0.02 }, '#e9f3f2').hard();
  s.cyl([0, 0.48, 0.03], 0.27, 0.02, { color: '#cdeef2', rough: 0.05, glass: 0.3 }, { rot: [22, 0, 0] }).tube([[0.05, 0.42, 0, 0.026], [0.2, 0.98, -0.06, 0.026], [0.34, 1.05, -0.06, 0.026]], { color: '#ff5d73', color2: '#ffffff', pattern: 'stripes', axis: 'y', scale: 8, amount: 0.5, wobble: 0 }, { smooth: false });
  return hooks(s, [0, 0.72, -0.1], [0, 0.3, 0.41], 0.8);
}

// ------------------------------------------------------------ verdura

export function tomate({ color = '#e5432f' } = {}) {
  const s = obj('tomate');
  s.lathe([0, 0, 0], soft([[0, 0.02], [0.2, 0.0], [0.4, 0.16], [0.45, 0.36], [0.37, 0.58], [0.18, 0.67], [0, 0.63]]), { color, rough: 0.16, sss: 0.35 });
  for (let i = 0; i < 6; i++) s.leaf([0, 0.645, 0], 0.28, 0.09, GREEN, { rot: [76, i * 60 + 12, 0], bend: 26, thick: 0.025 });
  stem(s, 0, 0.64, 0, 0.13, 0.04, '#4d8a3c', 0.028);
  return hooks(s, [0, 0.67, 0], [0, 0.34, 0.45]);
}
export function zanahoria({ color = '#f5862b' } = {}) {
  const s = obj('zanahoria');
  s.lathe([0, 0, 0], soft([[0, 0], [0.05, 0.06], [0.14, 0.36], [0.21, 0.64], [0.19, 0.76], [0.07, 0.8], [0, 0.79]]), { color, color2: dark(color, 0.1), pattern: 'stripes', axis: 'y', scale: 7, amount: 0.16, wobble: 0.5, rough: 0.5, sss: 0.3 });
  for (const [z, x, l] of [[-34, 0, 0.42], [30, 0, 0.44], [-8, 10, 0.54], [12, -16, 0.46], [-20, -14, 0.4]]) s.leaf([0, 0.78, 0], l, 0.15, z < 0 ? GREEN : '#6abf50', { rot: [x, 0, z], bend: 12, thick: 0.02 });
  return hooks(s, [0, 0.8, 0], [0, 0.6, 0.2], 0.45);
}
export function maiz({ color = '#ffd23f' } = {}) {
  const s = obj('maíz');
  s.lathe([0, 0, 0], soft([[0, 0.1], [0.17, 0.12], [0.2, 0.4], [0.17, 0.78], [0.08, 0.99], [0, 1.02]]), { color, color2: dark(color, 0.08), pattern: 'checker', scale: 15, rough: 0.3, sss: 0.3 });
  for (const [y, len, w] of [[160, 0.62, 0.3], [-130, 0.66, 0.3], [40, 0.5, 0.3], [-46, 0.56, 0.3]]) s.leaf([Math.sin((y * Math.PI) / 180) * 0.06, 0.03, Math.cos((y * Math.PI) / 180) * 0.06], len, w, Math.abs(y) > 100 ? '#4d9a42' : '#74bf55', { rot: [16, y, 0], bend: 30, fold: -0.5, thick: 0.025, base: 0.7 });
  s.cyl([0, 0.04, 0], 0.075, 0.1, '#8fc46a');
  return hooks(s, [0, 1.0, 0], [0, 0.68, 0.18], 0.42);
}
export function brocoli({ color = '#3f9a4c' } = {}) {
  const s = obj('brócoli', { res: 64 });
  s.soft('t', 0.08).limb([[0, 0.04, 0, 0.13], [0, 0.36, 0, 0.12]], '#a8cf6e').limb([[0, 0.3, 0, 0.1], [0.24, 0.52, 0.02, 0.08]], '#a8cf6e', { mirror: true }).hard();
  s.mat('c', { color, color2: pale(color, 0.1), pattern: 'leaf', scale: 13, amount: 0.5, rough: 0.9 }).soft('copa', 0.03, { noise: [0.02, 12, 3] });
  for (const [x, y, z, r] of [[0, 0.74, 0.02, 0.27], [0.28, 0.62, 0.04, 0.2], [-0.28, 0.62, 0.04, 0.2], [0.13, 0.6, 0.2, 0.17], [-0.13, 0.6, 0.2, 0.17], [0, 0.6, -0.2, 0.2]]) s.ball([x, y, z], r, 'c');
  return hooks(s.hard(), [0, 0.98, 0.02], [0, 0.24, 0.13], 0.55);
}
export function calabaza({ color = '#f0832b', cara = false } = {}) {
  const s = obj('calabaza', { res: 78 });
  s.mat('c', { color, rough: 0.4, sss: 0.3 }).mat('luz', { color: '#ffc63d', color2: '#ff8a2b', pattern: 'gradient', axis: 'y', from: 0.5, to: 0.1, emit: 1.6 }).soft('c', 0.035);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.ball([Math.sin(a) * 0.22, 0.36, Math.cos(a) * 0.22], [0.25, 0.36, 0.25], 'c', { rot: [0, (a * 180) / Math.PI, 0] }); }
  if (cara) {
    s.cut('poly', { at: [0.17, 0.45, 0.4], outline: [[-0.085, -0.055], [0.085, -0.055], [0.01, 0.1]], depth: 0.34, round: 0.01, mirror: true, blend: 0.008 }, 'luz').cut('poly', { at: [0, 0.34, 0.42], outline: [[-0.035, -0.03], [0.035, -0.03], [0, 0.04]], depth: 0.3, round: 0.005, blend: 0.006 }, 'luz');
    s.cut('poly', { at: [0, 0.2, 0.4], outline: [[-0.25, 0.07], [-0.15, 0.025], [-0.1, 0.06], [-0.04, 0.02], [0.03, 0.055], [0.09, 0.02], [0.15, 0.03], [0.25, 0.07], [0.17, -0.045], [0.09, -0.075], [0.05, -0.035], [0, -0.085], [-0.09, -0.075], [-0.17, -0.045]], depth: 0.36, round: 0.004, blend: 0.006 }, 'luz').light([0, 0.4, 0.5], '#ff9a3d', 0.9);
  }
  s.hard().tube([[0, 0.66, 0, 0.075], [0.02, 0.78, 0, 0.05], [0.1, 0.87, 0.01, 0.045]], '#6d8a3c', { seg: 6 }).leaf([0.04, 0.72, 0.02], 0.3, 0.2, GREEN, { rot: [30, 60, -50], bend: 40, thick: 0.02 });
  return hooks(s, [0, 0.74, 0], [0, 0.4, 0.46]);
}
export function berenjena({ color = '#5c3a8c' } = {}) {
  const s = obj('berenjena', { res: 60 });
  s.soft('c', 0.12).limb([[-0.14, 0.32, 0, 0.29], [0.05, 0.62, 0, 0.17], [0.2, 0.84, 0, 0.1]], { color, rough: 0.12, sss: 0.15 }).hard();
  for (let i = 0; i < 5; i++) s.leaf([0.21, 0.88, 0], 0.24, 0.13, GREEN, { rot: [126, i * 72, 0], bend: -20, thick: 0.02 });
  s.tube([[0.2, 0.85, 0, 0.09], [0.25, 0.94, 0, 0.045], [0.33, 1.04, 0, 0.038]], GREEN);
  return hooks(s, [0.25, 0.98, 0], [-0.12, 0.34, 0.28], 0.6);
}
export function chile({ color = '#dd2f2a' } = {}) {
  const s = obj('chile');
  s.tube([[0.18, 0.86, 0, 0.11], [0.16, 0.7, 0, 0.14], [0.04, 0.42, 0, 0.115], [-0.16, 0.2, 0, 0.07], [-0.36, 0.1, 0, 0.008]], { color, rough: 0.12, sss: 0.25 }, { steps: 24 }).tube([[0.18, 0.84, 0, 0.12], [0.185, 0.93, 0, 0.07], [0.22, 1.08, 0, 0.034]], GREEN);
  return hooks(s, [0.2, 0.95, 0], [0.12, 0.62, 0.13], 0.42);
}

// ------------------------------------------------------------ platos

const bun = { color: DOUGH, color2: '#c07a35', pattern: 'gradient', axis: 'y', from: 0.5, to: 1.0, rough: 0.38, sss: 0.2 };
export function hamburguesa() {
  const s = obj('hamburguesa');
  s.lathe([0, 0, 0], [[0, 0], [0.42, 0], [0.5, 0.04], [0.51, 0.12], [0.47, 0.17], [0, 0.17]], { color: DOUGH, rough: 0.5 }).cyl([0, 0.24, 0], 0.53, 0.14, { color: '#74412a', color2: '#4f2a1d', pattern: 'noise', scale: 6, rough: 0.75 }, { round: 0.05 });
  s.mat('queso', { color: '#ffc52e', rough: 0.3, sss: 0.3 }).cyl([0, 0.325, 0], 0.5, 0.035, 'queso', { round: 0.01 }); for (let i = 0; i < 6; i++) s.extrude([Math.sin((i / 6) * TAU + 0.35) * 0.515, 0.335, Math.cos((i / 6) * TAU + 0.35) * 0.515], [[-0.17, 0], [0.17, 0], [0.02, -0.15]], 0.03, 'queso', { rot: [-4, (i / 6) * 360 + 20, 0], bevel: 0.008 });
  s.soft('l', 0.03); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; s.ball([Math.sin(a) * 0.49, 0.38 + (i % 2) * 0.028, Math.cos(a) * 0.49], [0.105, 0.035, 0.105], '#86cb4d'); } s.hard();
  s.cyl([0, 0.435, 0], 0.5, 0.06, { color: '#e5432f', rough: 0.25 }, { round: 0.02 }).lathe([0, 0, 0], soft([[0.0, 0.455], [0.47, 0.455], [0.55, 0.5], [0.52, 0.66], [0.38, 0.82], [0.18, 0.89], [0, 0.9]]), bun);
  for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.6) / 24) * 0.42; s.ball([Math.sin(a) * r, 0.905 - r * r * 1.02, Math.cos(a) * r], [0.03, 0.015, 0.02], '#fff1c9', { rot: [r * 80 * Math.cos(a), 0, -r * 80 * Math.sin(a)], seg: 8 }); }
  return hooks(s, [0, 0.9, 0], [0, 0.66, 0.5]);
}
export function pizza() {
  const s = obj('pizza');
  s.mat('queso', { color: '#ffce4a', color2: '#f7a93c', pattern: 'noise', scale: 4, amount: 0.35, rough: 0.35, sss: 0.3 });
  s.extrude([0, 0, -0.03], [[-0.47, 0.84], [0.47, 0.84], [0.045, 0.02], [-0.045, 0.02]], 0.08, DOUGH, { bevel: 0.02 }).extrude([0, 0.01, 0.03], [[-0.43, 0.83], [0.43, 0.83], [0.035, 0.05], [-0.035, 0.05]], 0.08, 'queso', { bevel: 0.02 });
  s.tube([[-0.5, 0.82, 0, 0.09], [-0.25, 0.9, 0, 0.105], [0.0, 0.92, 0, 0.1], [0.25, 0.9, 0, 0.108], [0.5, 0.82, 0, 0.09]], { color: '#d9924a', color2: '#b86c2e', pattern: 'noise', scale: 4, rough: 0.6 });
  s.tube([[-0.23, 0.42, 0.03, 0.04], [-0.24, 0.32, 0.03, 0.046]], 'queso').tube([[0.16, 0.3, 0.03, 0.035], [0.165, 0.2, 0.03, 0.042]], 'queso');
  for (const [x, y, r] of [[-0.17, 0.66, 0.1], [0.16, 0.6, 0.105], [-0.01, 0.33, 0.085]]) s.cyl([x, y, 0.075], r, 0.03, { color: '#c93a2e', rough: 0.35 }, { rot: [90, 0, 0], round: 0.01 }).ball([x - r * 0.3, y + r * 0.2, 0.092], [r * 0.16, r * 0.16, 0.008], '#e87a5c').ball([x + r * 0.35, y - r * 0.3, 0.092], [r * 0.14, r * 0.14, 0.008], '#e87a5c');
  for (const [x, y, z] of [[0.02, 0.76, 30], [0.12, 0.42, -50], [-0.13, 0.48, 70]]) s.leaf([x, y, 0.08], 0.12, 0.07, GREEN, { rot: [0, 0, z], bend: 16, thick: 0.015 });
  return hooks(s, [0, 0.98, 0], [0, 0.52, 0.1], 0.55);
}
export function perrito() {
  const s = obj('perrito caliente', { res: 64 });
  s.mat('pan', { color: DOUGH, rough: 0.45, sss: 0.2 }).soft('p', 0.05).limb([[-0.48, 0.19, 0.13, 0.17], [0.48, 0.19, 0.13, 0.17]], 'pan').limb([[-0.48, 0.19, -0.13, 0.17], [0.48, 0.19, -0.13, 0.17]], 'pan').hard();
  s.tube([[-0.62, 0.35, 0, 0.05], [-0.56, 0.33, 0, 0.115], [0, 0.32, 0, 0.12], [0.56, 0.33, 0, 0.115], [0.62, 0.35, 0, 0.05]], { color: '#bf4a30', rough: 0.2, sss: 0.3 });
  s.tube(Array.from({ length: 13 }, (_, i) => [-0.48 + i * 0.08, 0.445, i % 2 ? 0.055 : -0.055, 0.026]), { color: '#ffd23f', rough: 0.25 }, { steps: 48 });
  return hooks(s, [0, 0.46, 0], [0, 0.2, 0.3], 0.55);
}
export function patatas({ color = '#e23b34' } = {}) {
  const s = obj('patatas fritas');
  s.mat('f', { color: '#ffd45c', color2: '#f2b23c', pattern: 'gradient', axis: 'y', from: 0.5, to: 1.1, rough: 0.5 });
  [[-0.26, 0.02, 8, 0.98], [-0.16, 0.06, 3, 1.08], [-0.06, -0.02, -2, 1.02], [0.05, 0.06, 4, 1.12], [0.16, 0.0, -5, 1.0], [0.27, 0.04, -9, 0.95], [-0.21, -0.08, 5, 1.1], [0, -0.09, 0, 1.16], [0.12, -0.09, -4, 1.12], [0.22, -0.08, -8, 1.06], [-0.11, -0.08, 6, 1.14]].forEach(([x, z, r, top]) => s.box([x, top - 0.35, z], [0.082, 0.7, 0.082], 'f', { rot: [0, 0, r], round: 0.012 }));
  s.extrude([0, 0, 0], [[-0.27, 0], [0.27, 0], [0.37, 0.62], [0.2, 0.52], [0, 0.49], [-0.2, 0.52], [-0.37, 0.62]], 0.3, { color, rough: 0.35 }, { bevel: 0.02 }).extrude([0, 0.27, 0.15], [[-0.13, 0.07], [0.13, 0.07], [0.09, -0.06], [0, -0.1], [-0.09, -0.06]], 0.02, '#ffd23f', { bevel: 0.006 });
  return hooks(s, [0, 1.1, 0], [0, 0.27, 0.17], 0.6);
}
export function taco() {
  const s = obj('taco'), shell = { color: '#efb54f', color2: '#d8923a', pattern: 'speckle', scale: 7, amount: 0.6, rough: 0.6 };
  s.extrude([0, 0.02, 0.1], halfDisc(0.55, true), 0.045, shell, { bevel: 0.012, rot: [9, 0, 0] }).extrude([0, 0.02, -0.12], halfDisc(0.55, true), 0.045, shell, { bevel: 0.012, rot: [-9, 0, 0] }).tube([[-0.55, 0.045, 0, 0.13, 0.05], [0.55, 0.045, 0, 0.13, 0.05]], shell, { up: [0, 1, 0] });
  s.soft('l', 0.04); for (let i = 0; i < 15; i++) { const a = 0.18 + (i / 14) * (Math.PI - 0.36); s.ball([Math.cos(a) * 0.5, 0.05 + Math.sin(a) * 0.5 + (i % 2) * 0.035, Math.sin(i * 7) * 0.05], [0.08, 0.075, 0.09], i % 3 ? '#86cb4d' : '#5fae45'); } s.hard();
  for (let i = 0; i < 7; i++) { const a = 0.4 + (i / 6) * (Math.PI - 0.8); s.box([Math.cos(a) * 0.55, 0.07 + Math.sin(a) * 0.55, 0.05 * Math.cos(i * 3)], [0.085, 0.085, 0.085], i % 2 ? '#e5432f' : '#ffd45c', { rot: [20 * i, 30 * i, 15 * i], round: 0.02 }); }
  return hooks(s, [0, 0.66, 0], [0, 0.26, 0.17], 0.6);
}
export function sushi() {
  const s = obj('sushi', { res: 60 });
  s.mat('arroz', { color: '#fdfaf1', color2: '#e4ddcc', pattern: 'speckle', scale: 9, amount: 0.7, rough: 0.8, sss: 0.5 }).mat('salmon', { color: '#ff8a5c', color2: '#ffd0b0', pattern: 'stripes', axis: 'x', scale: 5, amount: 0.22, wobble: 0.5, rough: 0.25, sss: 0.4 });
  s.soft('a', 0.03).box([0.22, 0.16, 0.12], [0.62, 0.26, 0.34], 'arroz', { round: 0.11 }).soft('s', 0.04).box([0.22, 0.315, 0.12], [0.74, 0.1, 0.38], 'salmon', { round: 0.05 }).ball([-0.13, 0.27, 0.12], [0.06, 0.09, 0.17], 'salmon').ball([0.57, 0.27, 0.12], [0.06, 0.09, 0.17], 'salmon').hard();
  s.cyl([-0.36, 0.2, -0.14], 0.24, 0.38, { color: '#2c3a34', rough: 0.4 }, { round: 0.02 }).cyl([-0.36, 0.39, -0.14], 0.2, 0.02, 'arroz').cyl([-0.36, 0.4, -0.14], 0.1, 0.025, '#ff8a5c').box([-0.33, 0.405, -0.1], [0.07, 0.03, 0.07], '#86cb4d', { round: 0.01 });
  s.box([0.0, 0.0, 0.0], [1.34, 0.06, 0.8], { base: 'madera', color: '#8a5434' }, { round: 0.02 });
  return hooks(s, [0.22, 0.36, 0.12], [0.22, 0.17, 0.29], 0.5);
}
export function ramen({ color = '#d8403a' } = {}) {
  const s = obj('ramen');
  s.lathe([0, 0, 0], [[0, 0], [0.22, 0], [0.24, 0.05], [0.42, 0.2], [0.56, 0.46], [0.58, 0.5], [0.53, 0.5], [0.4, 0.3], [0, 0.26]], { color, rough: 0.2 }).torus([0, 0.49, 0], 0.555, 0.022, '#fbf3e0', { rot: [90, 0, 0], seg: 40 }).cyl([0, 0.44, 0], 0.51, 0.03, { color: '#e0923c', color2: '#f2b75c', pattern: 'noise', scale: 5, rough: 0.12 }, { seg: 36, round: 0 });
  s.mat('fideo', { color: '#ffe39a', rough: 0.4, sss: 0.3 }); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.1 + (i % 4) * 0.055; s.torus([Math.sin(a) * 0.09 - 0.06, 0.46 + (i % 3) * 0.012, Math.cos(a) * 0.09 + 0.05], r, 0.021, 'fideo', { rot: [84 + (i % 3) * 5, i * 40, 0] }); }
  s.ball([0.27, 0.48, 0.14], [0.14, 0.06, 0.105], '#fdfaf1', { rot: [0, 24, 0] }).ball([0.27, 0.515, 0.14], [0.07, 0.035, 0.06], { color: '#ff9f2e', rough: 0.2 }).cyl([-0.02, 0.485, 0.32], 0.105, 0.035, '#fdfaf1', { seg: 14 }).torus([-0.02, 0.503, 0.32], 0.045, 0.014, '#ff7f9e', { rot: [90, 0, 0] });
  s.box([-0.33, 0.62, -0.18], [0.26, 0.38, 0.02], '#26382f', { rot: [-12, 30, 6], round: 0.004 }); for (let i = 0; i < 7; i++) s.torus([-0.2 + Math.sin(i * 2.4) * 0.12, 0.48, 0.12 + Math.cos(i * 2.4) * 0.12], 0.024, 0.01, '#7ed957', { rot: [90, 0, 0], seg: 8 });
  s.tube([[0.1, 0.46, -0.08, 0.016], [0.62, 0.92, -0.3, 0.022]], '#c93a3a').tube([[0.18, 0.46, -0.06, 0.016], [0.72, 0.86, -0.24, 0.022]], '#c93a3a');
  return hooks(s, [0, 0.52, -0.1], [0, 0.27, 0.47], 0.7);
}
export function onigiri() {
  const s = obj('onigiri', { res: 60 });
  s.soft('c', 0.06).poly([0, 0.4, 0], rounded([[-0.56, -0.38], [0.56, -0.38], [0, 0.6]], 0.3), 0.34, { color: '#fdfaf1', color2: '#e6dfcf', pattern: 'speckle', scale: 9, amount: 0.7, rough: 0.8, sss: 0.5 }, { round: 0.13 }).hard();
  s.box([0, 0.2, 0], [0.34, 0.36, 0.365], { color: '#26382f', rough: 0.45 }, { round: 0.01 });
  return hooks(s, [0, 0.82, 0], [0, 0.45, 0.18], 0.75);
}
export function pan({ color = '#d8934a' } = {}) {
  const s = obj('pan', { res: 64 });
  s.mat('m', { color, color2: dark(color, 0.12), pattern: 'gradient', axis: 'y', from: 0.15, to: 0.6, rough: 0.6 }).soft('c', 0.09).box([0, 0.2, 0], [1.0, 0.36, 0.5], 'm', { round: 0.14 }).ball([0, 0.36, 0], [0.46, 0.2, 0.25], 'm');
  for (const x of [-0.26, 0, 0.26]) s.cut('box', { at: [x, 0.58, 0], size: [0.035, 0.12, 0.42], round: 0.015, rot: [0, 22, 0], blend: 0.03 }, '#f8dfa8');
  return hooks(s.hard(), [0, 0.56, 0], [0, 0.26, 0.27], 0.6);
}
export function baguette({ color = '#dd9a4e' } = {}) {
  const s = obj('barra de pan', { res: 90 });
  s.mat('m', { color, color2: dark(color, 0.1), pattern: 'noise', scale: 4, rough: 0.55 }).soft('c', 0.05).limb([[-0.42, 0.16, 0, 0.09], [-0.2, 0.42, 0, 0.15], [0.2, 0.86, 0, 0.15], [0.42, 1.12, 0, 0.09]], 'm');
  for (let i = 0; i < 5; i++) { const t = 0.16 + i * 0.17; s.cut('box', { at: [-0.42 + t * 0.84, 0.16 + t * 0.96, 0.15], size: [0.2, 0.035, 0.1], round: 0.014, rot: [0, 0, 8], blend: 0.03 }, '#f8dfa8'); }
  return hooks(s.hard(), [0.42, 1.18, 0], [0, 0.64, 0.15], 0.4);
}
export function croissant({ color = '#e2973c' } = {}) {
  const s = obj('cruasán', { res: 72 });
  s.mat('m', { color, color2: dark(color, 0.13), pattern: 'gradient', axis: 'y', from: 0.08, to: 0.44, rough: 0.35, sss: 0.15 }).soft('c', 0.018);
  for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, a = k * 1.75, r = 0.2 * (1 - 0.72 * k * k) + 0.02; s.ball([Math.sin(a) * 0.42, r * 0.95 + 0.02, Math.cos(a) * 0.36 - 0.12], [r * 0.72, r, r * 1.12], 'm', { rot: [0, (a * 180) / Math.PI + 0, 0] }); }
  return hooks(s.hard(), [0, 0.42, 0.24], [0, 0.22, 0.48], 0.5);
}
export function queso({ color = '#ffcb3d' } = {}) {
  const s = obj('queso', { res: 66 }), hole = dark(color, 0.1);
  s.soft('c', 0.02).poly([0, 0.28, 0], [[-0.56, -0.3], [0.5, -0.3], [0.5, 0.36]], 0.54, { color, rough: 0.4, sss: 0.4 }, { rot: [-90, 0, 0], round: 0.03 });
  for (const [x, y, z, r] of [[-0.18, 0.36, 0.32, 0.1], [0.14, 0.2, 0.34, 0.13], [0.34, 0.42, 0.32, 0.075], [-0.34, 0.16, 0.31, 0.06], [0.25, 0.58, 0.05, 0.1], [0.02, 0.57, 0.16, 0.06], [0.52, 0.3, 0.05, 0.1], [0.53, 0.16, -0.2, 0.07]]) s.cut('ball', { at: [x, y, z], size: r, blend: 0.012 }, hole);
  return hooks(s.hard(), [0.2, 0.55, 0], [0, 0.3, 0.31], 0.55);
}
export function huevo() {
  const s = obj('huevo frito', { res: 70 });
  s.soft('c', 0.12).ball([0, 0.05, 0], [0.42, 0.055, 0.38], { color: '#fffdf6', rough: 0.3, sss: 0.6 }); for (const [x, z, r] of [[0.34, 0.12, 0.2], [-0.3, 0.2, 0.22], [-0.26, -0.22, 0.2], [0.16, -0.3, 0.19], [0.08, 0.36, 0.17]]) s.ball([x, 0.045, z], [r, 0.045, r], { color: '#fffdf6', rough: 0.3, sss: 0.6 });
  s.hard().ball([0.02, 0.09, 0.01], [0.2, 0.15, 0.2], { color: '#ffb22e', rough: 0.1, sss: 0.4 });
  return hooks(s, [0.02, 0.23, 0], [0.02, 0.12, 0.2], 0.4);
}
export function pollo({ color = '#b9652f' } = {}) {
  const s = obj('muslo de pollo', { res: 60 });
  s.soft('c', 0.12).limb([[0.14, 0.66, 0, 0.3], [-0.08, 0.36, 0, 0.17], [-0.17, 0.25, 0, 0.09]], { color, color2: pale(color, 0.09), pattern: 'noise', scale: 3, rough: 0.3, sss: 0.25 }).soft('h', 0.04).limb([[-0.15, 0.27, 0, 0.055], [-0.31, 0.1, 0, 0.05]], '#f8eeda').ball([-0.37, 0.11, 0], 0.075, '#f8eeda').ball([-0.31, 0.04, 0], 0.075, '#f8eeda').hard();
  return hooks(s, [0.2, 0.96, 0], [0.12, 0.62, 0.3], 0.62);
}
export function paella() {
  const s = obj('paella');
  s.lathe([0, 0, 0], [[0, 0], [0.56, 0], [0.66, 0.15], [0.68, 0.17], [0.64, 0.17], [0.56, 0.07], [0, 0.07]], { color: '#3a3640', rough: 0.3, metal: 0.6 }).cyl([0, 0.105, 0], 0.6, 0.05, { color: '#f7bf3a', color2: '#d8932a', pattern: 'speckle', scale: 11, amount: 0.8, rough: 0.7 }, { seg: 40, round: 0.01 });
  s.torus([0.7, 0.17, 0], 0.09, 0.02, '#d8403a', { rot: [78, 0, 0], mirror: true });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; s.torus([Math.sin(a) * 0.4, 0.15, Math.cos(a) * 0.4], 0.075, 0.034, { color: '#ff8052', color2: '#ffc2a0', pattern: 'stripes', axis: 'x', scale: 12, amount: 0.3 }, { arc: 250, rot: [82, (a * 180) / Math.PI, 0] }); const b = a + 0.52; if (i % 2) s.extrude([Math.sin(b) * 0.42, 0.17, Math.cos(b) * 0.42], halfDisc(0.11, true, 8), 0.05, { color: '#ffe04a', rough: 0.3 }, { rot: [-20, (b * 180) / Math.PI, 0], bevel: 0.01 }); else s.ball([Math.sin(b) * 0.42, 0.15, Math.cos(b) * 0.42], [0.1, 0.05, 0.055], { color: '#2b2838', rough: 0.15 }, { rot: [0, (b * 180) / Math.PI, 0] }); }
  for (let i = 0; i < 14; i++) s.ball([Math.sin(i * 2.4) * Math.sqrt(i / 14) * 0.28, 0.14, Math.cos(i * 2.4) * Math.sqrt(i / 14) * 0.28], 0.028, i % 3 ? '#7ed957' : '#e23b34', { seg: 8 });
  return hooks(s, [0, 0.18, 0], [0, 0.09, 0.62], 0.6);
}
export function tortilla() {
  const s = obj('tortilla de patatas', { res: 66 });
  s.soft('c', 0.02).cyl([0, 0.17, 0], 0.55, 0.32, { color: '#f7c24a', color2: '#c97f2c', pattern: 'noise', scale: 4, amount: 0.45, rough: 0.55 }, { round: 0.11 }).cut('poly', { at: [0, 0.2, 0], outline: [[0, 0], [0.62, -0.62], [-0.16, -0.8]], depth: 0.9, round: 0.005, rot: [-90, 0, 0], blend: 0.012 }, { color: '#ffe08a', color2: '#fff3c4', pattern: 'spots', scale: 8, amount: 0.7 }).hard();
  s.cyl([0, 0.0, 0], 0.7, 0.04, { color: '#f4f1ea', rough: 0.2 }, { r2: 0.74, seg: 40 });
  return hooks(s, [0, 0.33, -0.1], [-0.34, 0.17, 0.44], 0.55);
}

// ------------------------------------------------------------ dulces

export function helado({ color = '#ff9fc2', color2 = '#8fdcc4' } = {}) {
  const s = obj('helado', { res: 64 });
  s.lathe([0, 0, 0], [[0, 0], [0.03, 0], [0.23, 0.52], [0.27, 0.56], [0.27, 0.62], [0, 0.62]], { color: '#e8ab58', color2: '#c27d35', pattern: 'checker', scale: 13, rough: 0.7 });
  const scoop = (c, y, r) => { s.soft('b' + y, 0.05, { noise: [0.012, 9, 5] }).ball([0, y, 0], [r, r * 0.92, r], c); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.ball([Math.sin(a) * r * 0.86, y - r * (0.62 + 0.12 * Math.sin(i * 4)), Math.cos(a) * r * 0.86], r * 0.27, c); } s.hard(); };
  scoop({ color, rough: 0.55, sss: 0.5 }, 0.8, 0.29); scoop({ color: color2, rough: 0.55, sss: 0.5 }, 1.16, 0.235);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, v = 0.25 + (i % 5) * 0.2, y = 1.16 + Math.cos(v) * 0.22, r = Math.sin(v) * 0.24; s.tube([[Math.sin(a) * r, y, Math.cos(a) * r, 0.014], [Math.sin(a + 0.2) * r + 0.03, y + 0.012, Math.cos(a + 0.2) * r, 0.014]], SPRINKLES[i % 6], { seg: 5 }); }
  s.ball([0, 1.42, 0], 0.085, { color: '#e2213a', rough: 0.1 }).tube([[0, 1.48, 0, 0.01], [0.06, 1.6, 0, 0.01]], '#7a4c2c').tube([[0.17, 1.2, -0.08, 0.045], [0.34, 1.6, -0.14, 0.045]], { color: '#e8ab58', color2: '#9c5a2c', pattern: 'stripes', axis: 'y', scale: 10, amount: 0.4, wobble: 0 }, { smooth: false });
  return hooks(s, [0, 1.38, 0], [0, 0.8, 0.29], 0.6);
}
export function paleta({ color = '#ff6f91', color2 = '#ffd166' } = {}) {
  const s = obj('polo', { res: 60 });
  s.box([0, 0.15, 0], [0.11, 0.36, 0.05], '#e8c48a', { round: 0.02 }).soft('c', 0.03).box([0, 0.67, 0], [0.48, 0.78, 0.2], { color, color2, pattern: 'gradient', axis: 'y', from: 0.5, to: 0.85, rough: 0.18, sss: 0.5 }, { round: 0.098 });
  s.cut('box', { at: [0.1, 0.64, 0.12], size: [0.06, 0.46, 0.06], round: 0.029, mirror: true, blend: 0.02 }, { color: dark(color, 0.04), color2: dark(color2, 0.04), pattern: 'gradient', axis: 'y', from: 0.5, to: 0.85, rough: 0.2 }); for (const [x, y] of [[0.24, 1.06], [0.13, 1.09], [0.27, 0.94]]) s.cut('ball', { at: [x, y, 0], size: [0.095, 0.095, 0.3], blend: 0.012 }, pale(color2, 0.08));
  return hooks(s.hard(), [-0.05, 1.05, 0], [0, 0.6, 0.1], 0.55);
}
export function donut({ color = '#f783b1' } = {}) {
  const s = obj('rosquilla', { res: 74 });
  s.torus([0, 0.18, 0], 0.33, 0.175, { color: DOUGH, rough: 0.6, sss: 0.2 }, { rot: [90, 0, 0], seg: 40, squash: 0.95 });
  s.mat('g', { color, rough: 0.14, sss: 0.4 }).soft('g', 0.045).torus([0, 0.2, 0], 0.33, 0.178, 'g', { rot: [90, 0, 0] }).cut('box', { at: [0, 0.03, 0], size: [2, 0.36, 2], round: 0.01, blend: 0.03 }, 'g'); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2 * Math.sin(i * 5); s.ball([Math.sin(a) * 0.46, 0.215 - 0.03 * (1 + Math.sin(i * 3)), Math.cos(a) * 0.46], [0.062, 0.075, 0.062], 'g'); } s.hard();
  for (let i = 0; i < 30; i++) { const a = i * 2.399, v = 0.5 + ((i * 7) % 10) * 0.21, r = 0.33 + Math.cos(v) * 0.18, y = 0.2 + Math.sin(v) * 0.183, d = i * 1.7; s.tube([[Math.sin(a) * r - Math.cos(d) * 0.026, y, Math.cos(a) * r - Math.sin(d) * 0.026, 0.0145], [Math.sin(a) * r + Math.cos(d) * 0.026, y, Math.cos(a) * r + Math.sin(d) * 0.026, 0.0145]], SPRINKLES[i % 6], { seg: 6 }); }
  return hooks(s, [0, 0.36, -0.2], [0, 0.2, 0.5], 0.5);
}
export function magdalena({ color = '#ff9fc2', color2 = '#f2b84b' } = {}) {
  const s = obj('magdalena');
  s.lathe([0, 0, 0], [[0, 0], [0.28, 0], [0.4, 0.42], [0.36, 0.42], [0, 0.4]], { color: color2, rough: 0.7 }, { flat: true, seg: 22 }).lathe([0, 0, 0], soft([[0, 0.38], [0.4, 0.4], [0.44, 0.47], [0.36, 0.55], [0, 0.56]]), { color: '#c98247', rough: 0.7 });
  s.mat('crema', { color, rough: 0.35, sss: 0.5 }); [[0.35, 0.56, 0.11], [0.26, 0.7, 0.1], [0.16, 0.83, 0.085]].forEach(([r, y, t]) => s.torus([0, y, 0], r - 0.05, t, 'crema', { rot: [86, 0, 0], seg: 30 }).cyl([0, y, 0], r - 0.05, t * 1.6, 'crema')); s.cone([0, 0.86, 0], 0.13, 0.2, 'crema', { tip: 0.02 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = (i % 3), r = [0.4, 0.31, 0.2][k], y = [0.6, 0.74, 0.87][k]; s.tube([[Math.sin(a) * r, y, Math.cos(a) * r, 0.014], [Math.sin(a + 0.14) * r, y + 0.02, Math.cos(a + 0.14) * r, 0.014]], SPRINKLES[i % 6], { seg: 5 }); }
  s.ball([0, 1.06, 0], 0.085, { color: '#e2213a', rough: 0.1 });
  return hooks(s, [0, 1.1, 0], [0, 0.23, 0.35], 0.55);
}
export function tarta({ color = '#ff9fc2', velas = 5 } = {}) {
  const s = obj('tarta', { rig: 'planta' });
  s.cyl([0, 0.02, 0], 0.68, 0.05, { color: '#eef1f5', rough: 0.2 }, { seg: 40 }).cyl([0, 0.16, 0], 0.54, 0.24, '#fbe7c0', { seg: 40, round: 0.02 }).cyl([0, 0.2, 0], 0.545, 0.05, '#e2455a', { seg: 40, round: 0.005 }).cyl([0, 0.42, 0], 0.54, 0.26, '#fbe7c0', { seg: 40, round: 0.02 });
  s.mat('g', { color, rough: 0.25, sss: 0.4 }).cyl([0, 0.555, 0], 0.56, 0.08, 'g', { seg: 40, round: 0.035 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, h = 0.1 + 0.08 * Math.abs(Math.sin(i * 2.3)); s.tube([[Math.sin(a) * 0.54, 0.55, Math.cos(a) * 0.54, 0.05], [Math.sin(a) * 0.548, 0.55 - h, Math.cos(a) * 0.548, 0.052]], 'g', { smooth: false, seg: 10 }).ball([Math.sin(a) * 0.548, 0.55 - h, Math.cos(a) * 0.548], 0.052, 'g', { seg: 10 }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; s.lathe([Math.sin(a) * 0.43, 0.58, Math.cos(a) * 0.43], [[0, 0], [0.08, 0], [0.075, 0.05], [0.04, 0.08], [0, 0.13]], '#fffaf0', { seg: 12 }); if (i % 2) s.ball([Math.sin(a) * 0.43, 0.73, Math.cos(a) * 0.43], 0.05, { color: '#e2213a', rough: 0.12 }); }
  s.bone('copa', 'root', [0, 0.6, 0]);
  for (let i = 0; i < velas; i++) { const a = (i / velas) * TAU + 0.3, r = velas > 1 ? 0.22 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r; s.cyl([x, 0.72, z], 0.026, 0.28, { color: SPRINKLES[(i + 1) % 6], color2: '#ffffff', pattern: 'stripes', axis: 'y', scale: 16, amount: 0.4, wobble: 0 }); flame(s, [x, 0.87, z], 0.036, '#ff8a2b', 'copa'); }
  return hooks(s, [0, 0.62, 0], [0, 0.34, 0.55], 0.8);
}
export function galleta({ color = '#d99a50' } = {}) {
  const s = obj('galleta', { res: 70 });
  s.mat('m', { color, color2: dark(color, 0.07), pattern: 'noise', scale: 5, rough: 0.75 }).soft('c', 0.03, { noise: [0.012, 7, 2] }).cyl([0, 0.46, 0], 0.45, 0.17, 'm', { rot: [90, 0, 0], round: 0.07 }); for (const [x, y] of [[0.36, 0.82], [0.24, 0.93], [0.46, 0.7]]) s.cut('ball', { at: [x, y, 0], size: [0.115, 0.115, 0.4], blend: 0.012 }, pale(color, 0.08)); s.hard();
  for (const [x, y, r] of [[-0.2, 0.62, 0.062], [0.06, 0.7, 0.05], [-0.06, 0.45, 0.058], [0.2, 0.44, 0.06], [-0.28, 0.36, 0.05], [0.04, 0.22, 0.056], [-0.1, 0.8, 0.042], [0.28, 0.24, 0.044], [-0.16, 0.18, 0.04]]) s.ball([x, y, 0.078], [r, r * 0.9, 0.04], { color: '#50301f', rough: 0.25 }, { seg: 12 }).ball([-x * 0.9, y * 0.95 + 0.03, -0.078], [r, r * 0.9, 0.04], { color: '#50301f', rough: 0.25 }, { seg: 10 });
  return hooks(s, [-0.05, 0.9, 0], [0, 0.46, 0.09], 0.8);
}
export function caramelo({ color = '#e2455a', color2 = '#fff6e8' } = {}) {
  const s = obj('caramelo');
  s.mat('m', { color, color2, pattern: 'stripes', axis: 'x', scale: 5, amount: 0.38, wobble: 0.25, rough: 0.15 }).ball([0, 0.36, 0], [0.31, 0.27, 0.25], 'm', { rot: [0, 0, 16] });
  s.extrude([0.27, 0.435, 0], [[0, 0.03], [0.24, 0.2], [0.2, 0.06], [0.27, 0.01], [0.2, -0.05], [0.24, -0.19], [0, -0.03]], 0.05, 'm', { rot: [0, 0, 16], bevel: 0.012 }).extrude([-0.27, 0.285, 0], [[0, 0.03], [-0.24, 0.2], [-0.2, 0.06], [-0.27, 0.01], [-0.2, -0.05], [-0.24, -0.19], [0, -0.03]], 0.05, 'm', { rot: [0, 0, 16], bevel: 0.012 });
  return hooks(s, [0, 0.62, 0], [0, 0.36, 0.25], 0.6);
}
export function piruleta({ color = '#ff5d8f', color2 = '#fff6e8' } = {}) {
  const s = obj('piruleta');
  s.cyl([0, 0.3, 0], 0.024, 0.66, '#fbf6ec').cyl([0, 0.85, 0], 0.35, 0.13, { color, rough: 0.12, sss: 0.4 }, { rot: [90, 0, 0], round: 0.05, seg: 36 });
  for (const z of [0.066, -0.066]) s.tube(Array.from({ length: 34 }, (_, i) => { const a = i * 0.42, r = 0.02 + i * 0.0086; return [Math.cos(a) * r, 0.85 + Math.sin(a) * r, z, 0.026]; }), { color: color2, rough: 0.15 }, { steps: 90, seg: 6 });
  s.ball([0.1, 0.48, 0.03], [0.1, 0.06, 0.04], '#7ccbf0', { rot: [0, 0, 20], mirror: true }).ball([0, 0.47, 0.04], 0.036, '#4aa8d8');
  return hooks(s, [0, 1.19, 0], [0, 0.85, 0.09], 0.7);
}
export function chocolate({ color = '#6b3d28' } = {}) {
  const s = obj('chocolate');
  s.mat('m', { color, rough: 0.3 }).box([0, 0.62, 0], [0.62, 0.96, 0.09], 'm', { round: 0.02 });
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { if (y === 4 && x === 2) continue; s.box([(x - 1) * 0.197, 0.25 + y * 0.186, 0.055], [0.165, 0.155, 0.06], 'm', { round: 0.028 }); }
  s.box([0, 0.26, 0.02], [0.7, 0.52, 0.17], { color: '#d8403a', rough: 0.4 }, { round: 0.02 }).box([0, 0.545, 0.015], [0.68, 0.09, 0.15], 'plata', { round: 0.01 }).box([0, 0.27, 0.108], [0.5, 0.17, 0.012], '#ffd23f', { round: 0.01 });
  return hooks(s, [0, 1.1, 0], [0, 0.27, 0.115], 0.6);
}
export function flan({ color = '#ffd777' } = {}) {
  const s = obj('flan');
  s.lathe([0, 0, 0], soft([[0, 0.06], [0.42, 0.06], [0.44, 0.12], [0.36, 0.38], [0.3, 0.52], [0.22, 0.56], [0, 0.565]]), { color, rough: 0.16, sss: 0.6 }).lathe([0, 0, 0], soft([[0.325, 0.45], [0.345, 0.46], [0.312, 0.54], [0.22, 0.585], [0, 0.59]]), { color: '#a4501f', rough: 0.1 });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, h = 0.09 + 0.08 * Math.abs(Math.sin(i * 2)); s.tube([[Math.sin(a) * 0.32, 0.48, Math.cos(a) * 0.32, 0.045], [Math.sin(a) * (0.35 + h * 0.2), 0.47 - h, Math.cos(a) * (0.35 + h * 0.2), 0.04]], { color: '#a4501f', rough: 0.1 }).ball([Math.sin(a) * (0.35 + h * 0.2), 0.47 - h, Math.cos(a) * (0.35 + h * 0.2)], 0.041, { color: '#a4501f', rough: 0.1 }); }
  s.cyl([0, 0.03, 0], 0.58, 0.05, { color: '#eef1f5', rough: 0.15 }, { r2: 0.62, seg: 40 }).lathe([0, 0.58, 0], [[0, 0], [0.11, 0], [0.1, 0.06], [0.05, 0.1], [0, 0.17]], '#fffaf0').ball([0, 0.79, 0], 0.07, { color: '#e2213a', rough: 0.1 });
  return hooks(s, [0, 0.62, 0], [0, 0.27, 0.41], 0.75);
}

// ------------------------------------------------------------ bebidas

export function cafe({ color = '#f7f1e6' } = {}) {
  const s = obj('café');
  s.lathe([0, 0, 0], [[0, 0], [0.27, 0], [0.38, 0.92], [0, 0.92]], { color, rough: 0.6 }).lathe([0, 0, 0], [[0.3, 0.28], [0.325, 0.28], [0.37, 0.66], [0.345, 0.66]], { color: '#b37a4a', rough: 0.85 }).lathe([0, 0, 0], [[0.36, 0.9], [0.41, 0.9], [0.41, 0.96], [0.36, 0.98], [0.34, 1.06], [0, 1.06]], { color: '#4a3a3a', rough: 0.35 });
  s.extrude([0, 0.47, 0.345], [[-0.07, 0.06], [0.07, 0.06], [0.05, -0.05], [-0.05, -0.05]], 0.02, '#f7f1e6', { rot: [-7, 0, 0], bevel: 0.005 }).torus([0.075, 0.48, 0.342], 0.028, 0.011, '#f7f1e6');
  return hooks(s, [0, 1.06, 0], [0, 0.78, 0.365], 0.7);
}
export function refresco({ color = '#e2333a' } = {}) {
  const s = obj('refresco');
  s.lathe([0, 0, 0], [[0, 0.03], [0.24, 0.0], [0.27, 0.02], [0.32, 0.1], [0.32, 0.92], [0.27, 1.02], [0.27, 1.05], [0.25, 1.05], [0.24, 1.02], [0, 1.02]], 'plata').cyl([0, 0.51, 0], 0.326, 0.78, { color, rough: 0.22, metal: 0.2 }, { round: 0.01, seg: 36 }).torus([0, 0.51, 0], 0.32, 0.012, '#ffffff', { rot: [68, 0, 0], squash: 6, seg: 40 });
  s.ball([0, 1.04, 0.07], [0.06, 0.012, 0.1], 'plata').cyl([0, 1.035, -0.05], 0.022, 0.02, '#8d96a5');
  return hooks(s, [0, 1.05, 0], [0, 0.56, 0.33], 0.72);
}
export function zumo({ color = '#ff9f2e' } = {}) {
  const s = obj('zumo');
  s.lathe([0, 0, 0], [[0, 0.04], [0.24, 0.04], [0.31, 0.78], [0, 0.78]], { color, color2: pale(color, 0.08), pattern: 'gradient', axis: 'y', from: 0.3, to: 0.9, rough: 0.1, sss: 0.5 }).lathe([0, 0, 0], [[0, 0], [0.26, 0], [0.265, 0.05], [0, 0.05]], { color: '#d8eef5', glass: 0.7, rough: 0.05 }).lathe([0, 0, 0], [[0.31, 0.78], [0.33, 0.78], [0.345, 0.95], [0.325, 0.95]], { color: '#d8eef5', glass: 0.7, rough: 0.05 });
  s.tube([[0.02, 0.6, 0, 0.026], [0.1, 1.12, 0, 0.026], [0.28, 1.22, 0, 0.026]], { color: '#e2455a', color2: '#ffffff', pattern: 'stripes', axis: 'y', scale: 9, amount: 0.5, wobble: 0 }, { smooth: false });
  s.cyl([-0.3, 0.96, 0.06], 0.17, 0.05, { color: '#ffb03d', rough: 0.4 }, { rot: [90, 0, 0] }).cyl([-0.3, 0.96, 0.06], 0.14, 0.056, '#ffe0a0', { rot: [90, 0, 0] }); for (let i = 0; i < 6; i++) s.box([-0.3 + Math.sin((i / 6) * TAU) * 0.075, 0.96 + Math.cos((i / 6) * TAU) * 0.075, 0.062], [0.05, 0.1, 0.058], '#ff9f2e', { rot: [0, 0, -i * 60], round: 0.02 });
  return hooks(s, [0, 0.95, 0], [0, 0.42, 0.28], 0.65);
}
export function leche({ color = '#4aa3e0' } = {}) {
  const s = obj('leche');
  s.box([0, 0.42, 0], [0.54, 0.84, 0.54], { color: '#fdfcf8', color2: color, pattern: 'gradient', axis: 'y', from: 0.36, to: 0.3, rough: 0.5 }, { round: 0.015 }).extrude([0, 0.83, 0], [[-0.27, 0], [0.27, 0], [0.02, 0.24], [-0.02, 0.24]], 0.54, { color, rough: 0.5 }, { rot: [0, 90, 0], bevel: 0.008 }).box([0, 1.1, 0], [0.54, 0.12, 0.035], { color: '#fdfcf8', rough: 0.5 }, { round: 0.008 });
  s.soft('m', 0.02); for (const [x, y, r] of [[-0.12, 0.6, 0.08], [-0.05, 0.63, 0.06], [0.14, 0.68, 0.06], [0.12, 0.5, 0.05]]) s.ball([x, y, 0.272], [r, r * 0.8, 0.014], '#3a3445'); s.hard();
  return hooks(s, [0, 1.14, 0], [0, 0.42, 0.275], 0.62);
}
export function boba({ color = '#d9a066' } = {}) {
  const s = obj('té de burbujas');
  s.lathe([0, 0, 0], [[0, 0.0], [0.24, 0.0], [0.34, 0.8], [0, 0.8]], { color, color2: '#f6e3c2', pattern: 'gradient', axis: 'y', from: 0.25, to: 0.85, rough: 0.12, sss: 0.4 }).lathe([0, 0, 0], soft([[0.33, 0.8], [0.37, 0.8], [0.37, 0.84], [0.3, 0.98], [0.1, 1.06], [0, 1.06]]), { color: '#e6f4f8', glass: 0.65, rough: 0.05 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.06 + ((i * 7) % 13) * 0.018, r = 0.236 + y * 0.125; s.ball([Math.sin(a) * r, y, Math.cos(a) * r], 0.05, { color: '#3c2530', rough: 0.12 }, { seg: 10 }); }
  s.cyl([0.06, 1.02, 0], 0.045, 0.62, { color: '#ff7fa8', rough: 0.3 }, { rot: [0, 0, -7] });
  return hooks(s, [0, 1.06, 0], [0, 0.5, 0.3], 0.65);
}
export function cerveza({ color = '#f5a623' } = {}) {
  const s = obj('cerveza', { res: 60 });
  s.cyl([0, 0.4, 0], 0.33, 0.7, { color, color2: pale(color, 0.12), pattern: 'gradient', axis: 'y', from: 0.2, to: 0.8, rough: 0.08, sss: 0.4, glass: 0.2 }, { round: 0.03, seg: 12, flat: true }).cyl([0, 0.04, 0], 0.36, 0.08, { color: '#dfeef2', glass: 0.6, rough: 0.05 }, { round: 0.02 }).torus([0.42, 0.42, 0], 0.19, 0.045, { color: '#dfeef2', glass: 0.5, rough: 0.05 });
  s.soft('e', 0.05).ball([0, 0.8, 0], [0.35, 0.09, 0.35], '#fffdf4'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.ball([Math.sin(a) * 0.27, 0.83 + 0.025 * Math.sin(i * 4), Math.cos(a) * 0.27], 0.115, '#fffdf4'); } s.ball([0.02, 0.88, 0], 0.17, '#fffdf4').limb([[-0.22, 0.76, 0.27, 0.05], [-0.22, 0.62, 0.275, 0.045]], '#fffdf4').hard();
  return hooks(s, [0, 0.98, 0], [0, 0.4, 0.33], 0.7);
}
export function botella({ color = '#4aa3d8', color2 = '#f7f1e4' } = {}) {
  const s = obj('botella');
  s.lathe([0, 0, 0], soft([[0, 0.0], [0.21, 0.0], [0.23, 0.04], [0.23, 0.36], [0.23, 0.62], [0.15, 0.82], [0.085, 0.94], [0.08, 1.12]], 5).concat([[0, 1.12]]), { color, glass: 0.4, rough: 0.08, sss: 0.4 }).cyl([0, 0.38, 0], 0.236, 0.3, color2, { round: 0.005, seg: 30 }).cyl([0, 1.16, 0], 0.092, 0.11, dark(color, 0.12), { round: 0.02 });
  s.ball([-0.1, 0.38, 0.215], [0.04, 0.06, 0.01], color).ball([0.05, 0.38, 0.23], [0.09, 0.022, 0.01], dark(color2, 0.2));
  return hooks(s, [0, 1.2, 0], [0, 0.66, 0.23], 0.5);
}
export function tetera({ color = '#5ab0a4' } = {}) {
  const s = obj('tetera');
  s.mat('m', { color, rough: 0.16 }).lathe([0, 0, 0], soft([[0, 0.02], [0.24, 0.0], [0.42, 0.16], [0.45, 0.34], [0.36, 0.54], [0.2, 0.62], [0, 0.62]]), 'm').lathe([0, 0, 0], soft([[0.22, 0.6], [0.24, 0.62], [0.18, 0.69], [0, 0.72]]), { color: pale(color, 0.08), rough: 0.16 }).ball([0, 0.76, 0], 0.06, 'oro');
  s.tube([[-0.38, 0.24, 0, 0.1], [-0.55, 0.34, 0, 0.07], [-0.62, 0.52, 0, 0.05], [-0.72, 0.6, 0, 0.045]], 'm').tube([[0.38, 0.5, 0, 0.04], [0.62, 0.52, 0, 0.04], [0.66, 0.3, 0, 0.04], [0.42, 0.17, 0, 0.04]], 'm');
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.ball([Math.cos(a) * 0.075, 0.34 + Math.sin(a) * 0.075, 0.435], [0.05, 0.05, 0.02], '#fff6e8'); } s.ball([0, 0.34, 0.45], 0.034, '#ffd23f');
  return hooks(s, [0, 0.78, 0], [0, 0.34, 0.45], 0.7);
}
