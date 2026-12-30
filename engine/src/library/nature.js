// Plantas, paisaje y cielo.
import { Sculpt } from '../sculpt/sculpt.js';
import { TAU } from '../core/math.js';
import { mixHex } from '../core/color.js';
import { dark, pale } from './creatures.js';
import { star } from './items.js';
import { soft } from './food.js';

const obj = (name, o) => new Sculpt(name, { res: 64, rig: 'planta', ...o });
const hooks = (s, top, face, size = 0.9, bone) => s.anchor('cabeza', top, { size, ...(bone ? { bone } : {}) }).anchor('cara', face, { size, ...(bone ? { bone } : {}) });
const GREEN = '#4fa24a';
export const foliage = (color, scale = 9) => ({ color, color2: pale(color, 0.09), pattern: 'leaf', scale, amount: 0.5, rough: 0.95, sss: 0.4 });
export const bark = (color = '#8a5a3a') => ({ base: 'madera', color, color2: dark(color, 0.08), scale: 0.9 });

// Tronco con raíces
export function trunk(s, path, mat = 'tronco') {
  const [x, y, z, r] = path[0];
  s.soft('tronco', 0.07).limb(path, mat);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; s.limb([[x, y + r * 1.3, z, r * 0.7], [x + Math.sin(a) * r * 1.9, y + 0.01, z + Math.cos(a) * r * 1.9, r * 0.28]], mat); }
  return s.hard();
}
export const crown = (s, list, mat = 'hojas', amp = 0.028) => { s.soft('copa', 0.06, { noise: [amp, 8, 11] }).set({ bone: 'copa' }); for (const [x, y, z, r, k = 0.88] of list) s.ball([x, y, z], [r, r * k, r], mat); return s.hard(); };

// ------------------------------------------------------------ árboles

export function arbol({ color = GREEN, tronco = '#8a5a3a', fruta = null, name = 'árbol' } = {}) {
  const s = obj(name, { res: 74 });
  s.mat('tronco', bark(tronco)).mat('hojas', foliage(color)).bone('copa', 'root', [0, 0.5, 0]);
  trunk(s, [[0, 0, 0, 0.12], [0.02, 0.32, 0, 0.09], [0, 0.62, 0, 0.075]]); s.soft('tronco', 0.05).limb([[0.01, 0.42, 0, 0.055], [0.2, 0.66, 0.04, 0.035]], 'tronco').limb([[0.01, 0.46, 0, 0.05], [-0.19, 0.68, -0.02, 0.035]], 'tronco').hard();
  crown(s, [[0, 1.12, 0, 0.36], [0.31, 0.9, 0.04, 0.28], [-0.32, 0.92, 0.02, 0.29], [0.08, 0.84, 0.27, 0.25], [-0.12, 0.86, -0.27, 0.27], [0.18, 1.12, -0.18, 0.24], [-0.16, 1.18, 0.16, 0.22]]);
  if (fruta) for (const [x, y, z] of [[0.18, 1.0, 0.34], [-0.2, 0.92, 0.3], [0.44, 0.84, 0.2], [-0.42, 1.06, 0.18], [0.02, 1.24, 0.27], [0.03, 0.76, 0.46], [-0.5, 0.82, 0.05]]) s.ball([x, y, z], 0.062, { color: fruta, rough: 0.2 }, { bone: 'copa' });
  return hooks(s, [0, 1.44, 0], [0, 1.0, 0.4], 0.9, 'copa');
}
export const manzano = (o = {}) => arbol({ fruta: '#e0383e', name: 'manzano', ...o });
export const naranjo = (o = {}) => arbol({ fruta: '#ff9a2e', name: 'naranjo', ...o });
export function roble({ color = '#4c8f42' } = {}) {
  const s = obj('roble', { res: 80 });
  s.mat('tronco', bark('#7d5337')).mat('hojas', foliage(color, 8)).bone('copa', 'root', [0, 0.5, 0]);
  trunk(s, [[0, 0, 0, 0.17], [-0.02, 0.32, 0, 0.13], [0, 0.62, 0, 0.12]]);
  crown(s, [[0, 1.12, 0, 0.4], [0.42, 0.94, 0.02, 0.32], [-0.43, 0.94, 0, 0.33], [0.62, 0.8, 0.02, 0.21], [-0.63, 0.8, 0.04, 0.21], [0.16, 0.86, 0.32, 0.27], [-0.2, 0.88, 0.3, 0.26], [0, 0.88, -0.34, 0.3], [0.26, 1.2, -0.06, 0.26], [-0.27, 1.2, 0.04, 0.27]]);
  return hooks(s, [0, 1.48, 0], [0, 1.02, 0.42], 1, 'copa');
}
export const arbolOtono = (o = {}) => arbol({ color: '#e8822e', name: 'árbol de otoño', ...o });
export function cerezo({ color = '#f7a8c8' } = {}) {
  const s = roble({ color }); s.name = 'cerezo'; s.mat('tronco', bark('#6a4540'));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.2 + 0.5 * Math.sqrt(i / 16); s.ball([Math.sin(a) * r, 0.012, Math.cos(a) * r], [0.04, 0.01, 0.028], i % 3 ? color : pale(color, 0.07), { seg: 8 }); }
  return s;
}
export function pino({ color = '#2f7d57', nieve = false, name = 'pino' } = {}) {
  const s = obj(name);
  s.mat('tronco', bark('#7a5138')).mat('h', { color, color2: pale(color, 0.08), pattern: 'leaf', scale: 11, amount: 0.5, rough: 0.95, sss: 0.3 }).bone('copa', 'root', [0, 0.25, 0]).cyl([0, 0.14, 0], 0.085, 0.3, 'tronco', { r2: 0.07 });
  const L = [[0.2, 0.5, 0.42], [0.44, 0.43, 0.4], [0.68, 0.345, 0.38], [0.92, 0.25, 0.36], [1.14, 0.15, 0.34]];
  L.forEach(([y, r, h], k) => {
    const n = 11 - k, p = [], q = [], idx = []; // falda con picos: vértices alternos más bajos
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + k * 0.4, b = ((i + 1) / (n * 2)) * TAU + k * 0.4, R = (j) => (j % 2 ? r * 0.8 : r), Y = (j) => (j % 2 ? y + 0.05 : y - 0.03); const A = [Math.sin(a) * R(i), Y(i), Math.cos(a) * R(i)], B = [Math.sin(b) * R(i + 1), Y(i + 1), Math.cos(b) * R(i + 1)], T = [0, y + h, 0], C = [0, y + 0.08, 0]; for (const tri of [[A, B, T], [B, A, C]]) { const u = tri[1].map((v, m) => v - tri[0][m]), w = tri[2].map((v, m) => v - tri[0][m]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c) || 1; for (const v of tri) { idx.push(p.length / 3); p.push(...v); q.push(c[0] / l, c[1] / l, c[2] / l); } } }
    s.mesh({ p, n: q, i: idx }, 'h', { bone: 'copa' });
    if (nieve) for (let i = 0; i < n; i++) { const a = ((i * 2) / (n * 2)) * TAU + k * 0.4; s.ball([Math.sin(a) * r * 0.86, y + 0.045, Math.cos(a) * r * 0.86], [0.085 - k * 0.008, 0.04, 0.085 - k * 0.008], '#f7fbff', { bone: 'copa', seg: 10 }); }
  });
  if (nieve) s.cone([0, 1.32, 0], 0.075, 0.17, '#f7fbff', { bone: 'copa' });
  return hooks(s, [0, 1.46, 0], [0, 0.72, 0.3], 0.5, 'copa');
}
export const pinoNevado = (o = {}) => pino({ nieve: true, name: 'pino nevado', ...o });
export function arbolNavidad({ color = '#2f8a57' } = {}) {
  const s = pino({ color, name: 'árbol de Navidad' }), B = ['#ff5d5d', '#ffd23f', '#5ac8fa', '#ff8ad1', '#f7f3ea'];
  [[0.2, 0.47, 11], [0.44, 0.4, 9], [0.68, 0.32, 7], [0.92, 0.23, 5]].forEach(([y, r, n], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + k; s.ball([Math.sin(a) * r, y + 0.035, Math.cos(a) * r], 0.045, { color: B[(i + k) % 5], rough: 0.12, emit: 0.15 }, { bone: 'copa', seg: 12 }); } });
  for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 12 }, (_, i) => { const a = i * 0.55 + k * 2, r = 0.44 - k * 0.1 - i * 0.006; return [Math.sin(a) * r, 0.3 + k * 0.25 + i * 0.012, Math.cos(a) * r, 0.013]; }), { color: '#ffd23f', emit: 0.4, rough: 0.3 }, { bone: 'copa', seg: 6 });
  s.extrude([0, 1.55, 0], star(5, 0.13, 0.46), 0.06, { color: '#ffd84f', emit: 1.2 }, { bone: 'copa', bevel: 0.02 }).light([0, 1.55, 0.1], '#ffd84f', 0.5, { bone: 'copa' });
  for (const [x, z, c, d] of [[0.34, 0.3, '#e2455a', '#ffd23f'], [-0.32, 0.34, '#4a9be0', '#ffffff'], [0.05, 0.5, '#58b86a', '#e2455a']]) s.box([x, 0.09, z], [0.2, 0.18, 0.18], c, { round: 0.012, rot: [0, x * 60, 0] }).box([x, 0.095, z], [0.045, 0.195, 0.19], d, { round: 0.005, rot: [0, x * 60, 0] });
  return s;
}
export function palmera({ color = '#4db05a' } = {}) {
  const s = obj('palmera');
  s.mat('t', { color: '#b9834f', color2: '#8c5d36', pattern: 'stripes', axis: 'y', scale: 9, amount: 0.3, wobble: 0.12, rough: 0.85 }).bone('copa', 'root', [0.2, 1.05, 0]);
  s.tube([[-0.12, 0, 0, 0.11], [-0.06, 0.3, 0, 0.082], [0.06, 0.7, 0, 0.068], [0.2, 1.08, 0, 0.066]], 't', { steps: 18 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 360 + 14; s.leaf([0.2, 1.08, 0], 0.72 - (i % 2) * 0.1, 0.24, i % 2 ? color : dark(color, 0.05), { rot: [i % 2 ? 42 : 58, a, 0], bend: 96, fold: -0.45, thick: 0.02, seg: 12, belly: 0.35, bone: 'copa' }); }
  for (const [x, z] of [[0.12, 0.09], [0.28, 0.08], [0.2, -0.1]]) s.ball([x, 1.02, z], 0.072, { color: '#6d4530', rough: 0.7 }, { bone: 'copa' });
  return hooks(s, [0.2, 1.16, 0], [0.02, 0.6, 0.08], 0.5, 'copa');
}
export function sauce({ color = '#7fb84c' } = {}) {
  const s = obj('sauce llorón', { res: 74 });
  s.mat('tronco', bark('#7a5a40')).mat('hojas', foliage(color, 10)).bone('copa', 'root', [0, 0.6, 0]); trunk(s, [[0, 0, 0, 0.13], [0.03, 0.4, 0, 0.1], [0, 0.8, 0, 0.09]]);
  crown(s, [[0, 1.18, 0, 0.34], [0.26, 1.08, 0.04, 0.27], [-0.26, 1.08, 0, 0.28], [0, 1.06, 0.24, 0.25], [0, 1.06, -0.24, 0.26]]);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 0.42 + 0.1 * Math.sin(i * 5), b = 0.3 + 0.3 * Math.abs(Math.sin(i * 2.7)); s.tube([[Math.sin(a) * r * 0.86, 1.12, Math.cos(a) * r * 0.86, 0.05], [Math.sin(a) * r * 1.14, 0.9, Math.cos(a) * r * 1.14, 0.045], [Math.sin(a) * r * 1.18, b + 0.1, Math.cos(a) * r * 1.18, 0.03], [Math.sin(a) * r * 1.16, b, Math.cos(a) * r * 1.16, 0.006]], 'hojas', { bone: 'copa', seg: 6 }); }
  return hooks(s, [0, 1.5, 0], [0, 1.1, 0.46], 0.8, 'copa');
}
export function abedul({ color = '#a9cf4a' } = {}) {
  const s = arbol({ color, name: 'abedul' }); s.mat('tronco', { color: '#f1eee4', color2: '#3f3a42', pattern: 'stripes', axis: 'y', scale: 8, amount: 0.16, wobble: 1.4, rough: 0.8 }); return s;
}
export function arbolSeco({ color = '#6d5448' } = {}) {
  const s = obj('árbol seco', { res: 90 });
  s.mat('tronco', bark(color)).bone('copa', 'root', [0, 0.5, 0]); trunk(s, [[0, 0, 0, 0.13], [0.03, 0.34, 0, 0.1], [-0.02, 0.66, 0, 0.08]]);
  s.soft('tronco', 0.04).limb([[-0.02, 0.64, 0, 0.078], [0.1, 0.94, 0.02, 0.05], [0.05, 1.26, 0, 0.012]], 'tronco').limb([[0.02, 0.46, 0, 0.06], [0.28, 0.7, 0.03, 0.042], [0.36, 1.02, 0.02, 0.01]], 'tronco').limb([[0.26, 0.68, 0.03, 0.036], [0.5, 0.76, 0, 0.008]], 'tronco').limb([[0, 0.56, 0, 0.058], [-0.26, 0.82, 0, 0.04], [-0.32, 1.14, 0.03, 0.01]], 'tronco').limb([[-0.23, 0.79, 0, 0.034], [-0.48, 0.92, 0, 0.008]], 'tronco').limb([[0.09, 0.9, 0.02, 0.036], [0.28, 1.14, 0.03, 0.008]], 'tronco').hard();
  return hooks(s, [0.05, 1.26, 0], [0, 0.42, 0.1], 0.4, 'copa');
}
export function bonsai({ color = '#4e9a50', maceta = '#a34b3c' } = {}) {
  const s = obj('bonsái', { res: 74 });
  s.mat('tronco', bark('#7a4f38')).mat('hojas', foliage(color, 13)).bone('copa', 'root', [0, 0.4, 0]);
  s.box([0, 0.12, 0], [0.86, 0.2, 0.5], { color: maceta, rough: 0.25 }, { round: 0.05 }).box([0, 0.21, 0], [0.92, 0.06, 0.56], { color: dark(maceta, 0.04), rough: 0.25 }, { round: 0.02 }).box([0, 0.225, 0], [0.8, 0.05, 0.44], '#5a4034', { round: 0.02 }); for (const x of [0.32, -0.32]) s.box([x, 0.02, 0], [0.12, 0.05, 0.36], dark(maceta, 0.08), { round: 0.01 });
  s.soft('tronco', 0.05).limb([[-0.08, 0.22, 0, 0.1], [0.1, 0.44, 0.02, 0.075], [-0.04, 0.66, 0, 0.06], [0.02, 0.88, 0, 0.04]], 'tronco').limb([[0.08, 0.46, 0, 0.05], [0.36, 0.56, 0.03, 0.03]], 'tronco').limb([[-0.03, 0.64, 0, 0.045], [-0.32, 0.72, 0, 0.028]], 'tronco').hard();
  crown(s, [[0.02, 1.0, 0, 0.27, 0.6], [0.4, 0.66, 0.03, 0.22, 0.55], [-0.38, 0.8, 0, 0.23, 0.55], [0.2, 0.98, 0.02, 0.17, 0.6], [-0.2, 0.93, 0.04, 0.16, 0.6]], 'hojas', 0.02);
  return hooks(s, [0.02, 1.16, 0], [0, 0.12, 0.26], 0.5, 'copa');
}
export function arbusto({ color = '#4d9a48', baya = null } = {}) {
  const s = obj('arbusto', { res: 70 });
  s.mat('hojas', foliage(color, 10)).bone('copa', 'root', [0, 0.1, 0]); crown(s, [[0, 0.4, 0, 0.36], [0.33, 0.28, 0.03, 0.27], [-0.33, 0.29, 0.02, 0.28], [0.1, 0.24, 0.26, 0.24], [-0.16, 0.24, 0.24, 0.23], [0, 0.24, -0.26, 0.25]]);
  if (baya) for (const [x, y, z] of [[0.1, 0.52, 0.32], [-0.2, 0.44, 0.36], [0.4, 0.34, 0.24], [-0.46, 0.34, 0.18], [0.22, 0.24, 0.45], [-0.06, 0.26, 0.46], [-0.1, 0.66, 0.2]]) s.ball([x, y, z], 0.046, { color: baya, rough: 0.2 }, { bone: 'copa' });
  return hooks(s, [0, 0.7, 0], [0, 0.34, 0.46], 0.9, 'copa');
}

// ------------------------------------------------------------ flores y plantas pequeñas

export function stalk(s, h, { lean = 0.05, r = 0.034, hojas = 2, color = '#58a648', w = 0.17 } = {}) {
  s.bone('tallo', 'root', [0, 0.02, 0]).bone('cabeza', 'tallo', [lean, h, 0]);
  s.tube([[0, 0, 0, r * 1.15], [lean * -0.6, h * 0.45, 0, r], [lean, h, 0, r * 0.9]], color, { bone: 'tallo' });
  for (let i = 0; i < hojas; i++) s.leaf([lean * -0.4, h * (0.2 + i * 0.2), 0], 0.4, w, i % 2 ? color : dark(color, 0.05), { rot: [18, 14, i % 2 ? 58 : -58], bend: 34, thick: 0.02, bone: 'tallo' });
  return s;
}
export const petals = (s, [x, y, z], n, len, w, mat, { tilt = 70, turn = 0, bend = 24, thick = 0.022, pitch = 0 } = {}) => {
  for (let i = 0; i < n; i++) s.leaf([x, y, z], len, w, mat, { rot: [pitch, 0, (i / n) * 360 + turn], bend: bend - (tilt - 70), thick, bone: 'cabeza', base: 0.35, belly: 0.55, tip: 0.6 });
  return s;
};
export function flor({ color = '#ff6f91', centro = '#ffd23f' } = {}) {
  const s = stalk(obj('flor'), 0.78);
  petals(s, [0.05, 0.86, 0.02], 8, 0.3, 0.2, { color, rough: 0.6, sss: 0.5 }, { pitch: -6 }); petals(s, [0.05, 0.86, 0.045], 8, 0.2, 0.14, { color: pale(color, 0.07), rough: 0.6, sss: 0.5 }, { turn: 22, pitch: -6 });
  s.ball([0.05, 0.86, 0.07], [0.1, 0.1, 0.06], { color: centro, color2: dark(centro, 0.1), pattern: 'speckle', scale: 14, amount: 0.8, rough: 0.8 }, { bone: 'cabeza' });
  return hooks(s, [0.05, 1.14, 0], [0.05, 0.86, 0.13], 0.5, 'cabeza');
}
export function margarita({ color = '#fffdf6' } = {}) { const s = stalk(obj('margarita'), 0.78); petals(s, [0.05, 0.86, 0.02], 13, 0.29, 0.11, { color, rough: 0.6, sss: 0.5 }, { pitch: -6, bend: 14 }); s.ball([0.05, 0.86, 0.04], [0.11, 0.11, 0.06], { color: '#ffc93a', color2: '#e89a22', pattern: 'speckle', scale: 14, amount: 0.8 }, { bone: 'cabeza' }); return hooks(s, [0.05, 1.12, 0], [0.05, 0.86, 0.11], 0.5, 'cabeza'); }
export function girasol({ color = '#ffc62e' } = {}) {
  const s = stalk(obj('girasol'), 0.92, { r: 0.045, hojas: 3, w: 0.26 });
  petals(s, [0.05, 1.02, 0.0], 15, 0.4, 0.15, { color: dark(color, 0.05), rough: 0.6, sss: 0.5 }, { turn: 12, pitch: -6 }); petals(s, [0.05, 1.02, 0.03], 15, 0.37, 0.15, { color, rough: 0.6, sss: 0.5 }, { pitch: -6 });
  s.cyl([0.05, 1.02, 0.05], 0.2, 0.08, { color: '#6a3f22', color2: '#3f2618', pattern: 'checker', scale: 17, rough: 0.9 }, { rot: [84, 0, 0], round: 0.035, bone: 'cabeza' }).torus([0.05, 1.02, 0.085], 0.14, 0.03, { color: '#8a5528', color2: '#5a3520', pattern: 'checker', scale: 17 }, { bone: 'cabeza', rot: [-6, 0, 0] });
  return hooks(s, [0.05, 1.38, 0], [0.05, 1.02, 0.12], 0.6, 'cabeza');
}
export function rosa({ color = '#e0304a' } = {}) {
  const s = stalk(obj('rosa'), 0.82, { lean: 0.02 }), m = { color, rough: 0.5, sss: 0.5 }, m2 = { color: dark(color, 0.05), rough: 0.5, sss: 0.4 };
  s.set({ bone: 'cabeza' }).ball([0.02, 0.96, 0], [0.13, 0.16, 0.13], m2);
  [[3, 0.13, 0.33, 0.3, 6, 0], [5, 0.12, 0.33, 0.33, 18, 40], [6, 0.1, 0.31, 0.36, 26, 10]].forEach(([n, d, len, w, tilt, off], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + off; s.leaf([0.02 + Math.sin(a) * 0.035 * (k + 1), 0.82, Math.cos(a) * 0.035 * (k + 1)], len, w, (i + k) % 2 ? m : m2, { rot: [tilt, (a * 180) / Math.PI, 0], bend: k === 2 ? 14 : -20, fold: 0.5, belly: 0.62, tip: 0.35, thick: 0.024 }); } });
  for (let i = 0; i < 5; i++) s.leaf([0.02, 0.82, 0], 0.2, 0.07, '#4d9a42', { rot: [112, i * 72, 0], bend: -20 });
  return hooks(s, [0.02, 1.16, 0], [0.02, 0.98, 0.16], 0.5, 'cabeza');
}
export function tulipan({ color = '#ff5a5f' } = {}) {
  const s = stalk(obj('tulipán'), 0.82, { lean: 0.03, w: 0.15 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 360; s.leaf([0.03 + Math.sin((a * Math.PI) / 180) * 0.045, 0.8, Math.cos((a * Math.PI) / 180) * 0.045], 0.42, 0.27, { color: i % 2 ? color : dark(color, 0.05), color2: mixHex(color, '#ffd257', 0.55), pattern: 'gradient', axis: 'y', from: 1.02, to: 1.24, rough: 0.45, sss: 0.5 }, { rot: [20, a, 0], bend: -34, fold: 0.55, belly: 0.45, base: 0.55, thick: 0.024, bone: 'cabeza' }); }
  s.ball([0.03, 0.86, 0], [0.11, 0.09, 0.11], dark(color, 0.05), { bone: 'cabeza' });
  return hooks(s, [0.03, 1.2, 0], [0.03, 0.98, 0.17], 0.48, 'cabeza');
}
export function lavanda({ color = '#9a7be0' } = {}) {
  const s = obj('lavanda'); s.bone('tallo', 'root', [0, 0, 0]).bone('cabeza', 'tallo', [0, 0.6, 0]);
  for (const [dx, h, z] of [[0, 1.05, 0], [0.16, 0.92, 0.05], [-0.16, 0.95, 0.04], [0.3, 0.78, -0.02], [-0.3, 0.8, -0.03]]) { s.tube([[dx * 0.2, 0, z, 0.018], [dx * 0.8, h * 0.6, z, 0.016], [dx, h, z, 0.012]], '#6aa353', { bone: 'tallo' }); for (let i = 0; i < 11; i++) { const y = h - 0.42 + i * 0.044, x = dx * (0.75 + 0.25 * (i / 10)), a = i * 2.2, r = 0.05 * (1 - i / 16); s.ball([x + Math.sin(a) * r, y, z + Math.cos(a) * r], [0.042 - i * 0.0016, 0.034, 0.042 - i * 0.0016], i % 2 ? color : pale(color, 0.07), { bone: 'cabeza', seg: 8 }); } }
  for (let i = 0; i < 6; i++) s.leaf([0, 0.02, 0], 0.38, 0.06, '#6aa353', { rot: [42, i * 60, 0], bend: 20, bone: 'tallo' });
  return hooks(s, [0, 1.12, 0], [0, 0.82, 0.08], 0.4, 'cabeza');
}
export function maceta({ color = '#d06a45', planta = '#4fa65a' } = {}) {
  const s = obj('planta en maceta'); s.bone('copa', 'root', [0, 0.42, 0]);
  s.lathe([0, 0, 0], [[0, 0], [0.24, 0], [0.32, 0.34], [0, 0.34]], { color, rough: 0.7 }).cyl([0, 0.38, 0], 0.36, 0.11, { color: dark(color, 0.03), rough: 0.7 }, { round: 0.02 }).cyl([0, 0.43, 0], 0.31, 0.03, '#5a4034');
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 360 * 1.6, k = i % 3; s.leaf([0, 0.42, 0], [0.62, 0.74, 0.5][k], [0.24, 0.2, 0.22][k], i % 2 ? planta : pale(planta, 0.06), { rot: [[36, 14, 54][k], a, 0], bend: 40, thick: 0.02, bone: 'copa' }); }
  return hooks(s, [0, 1.1, 0], [0, 0.2, 0.3], 0.6);
}
export function trebol({ color = '#46a84f', hojas = 4 } = {}) {
  const s = obj('trébol', { res: 70 }); s.bone('cabeza', 'root', [0, 0.4, 0]);
  s.tube([[0.12, 0, 0, 0.03], [0.05, 0.3, 0, 0.026], [0, 0.6, 0, 0.026]], dark(color, 0.05)).set({ bone: 'cabeza' });
  s.mat('h', { color, rough: 0.5, sss: 0.4 }).soft('h', 0.02);
  for (let i = 0; i < hojas; i++) { const a = (i / hojas) * TAU + (hojas === 4 ? 0.785 : 0), c = Math.cos(a), q = Math.sin(a), X = q * 0.25, Y = 0.68 + c * 0.25; for (const d of [-1, 1]) s.ball([X + c * 0.095 * d + q * 0.05, Y - q * 0.095 * d + c * 0.05, 0], [0.145, 0.145, 0.045], 'h'); s.ball([X * 0.55, 0.68 + (Y - 0.68) * 0.55, 0], [0.13, 0.13, 0.04], 'h'); s.paint('box', { at: [X * 0.9, 0.68 + (Y - 0.68) * 0.9, 0], size: [0.024, 0.3, 0.3], round: 0.01, rot: [0, 0, (-a * 180) / Math.PI] }, pale(color, 0.12)); }
  return hooks(s.hard(), [0, 1.06, 0], [0, 0.68, 0.05], 0.7, 'cabeza');
}
export function helecho({ color = '#4c9a4e' } = {}) {
  const s = obj('helecho'), m = (c) => ({ color: c, color2: dark(c, 0.09), pattern: 'stripes', axis: 'y', scale: 13, amount: 0.34, wobble: 0.1, rough: 0.8, sss: 0.4 }); s.bone('copa', 'root', [0, 0.02, 0]);
  [[9, 40, 1.0, 104, 0], [7, 22, 0.98, 84, 26], [4, 6, 0.86, 50, 50]].forEach(([n, tilt, len, bend, off], k) => { for (let i = 0; i < n; i++) s.leaf([0, 0.02, 0], len, 0.22 - k * 0.02, m(pale(color, k * 0.035)), { rot: [tilt, (i / n) * 360 + off, 0], bend, fold: -0.35, belly: 0.4, base: 0.3, thick: 0.02, seg: 12, bone: 'copa' }); });
  return hooks(s, [0, 0.86, 0], [0, 0.4, 0.3], 0.5, 'copa');
}
export function hierba({ color = '#6cbf4b' } = {}) { const s = obj('hierba'); s.bone('copa', 'root', [0, 0, 0]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.3; s.leaf([Math.sin(a) * r, 0, Math.cos(a) * r], 0.7 - r * 0.9 + 0.12 * Math.sin(i * 5), 0.075, [color, dark(color, 0.06), pale(color, 0.05)][i % 3], { rot: [10 + r * 80, (a * 180) / Math.PI, 0], bend: 34, thick: 0.014, seg: 5, bone: 'copa' }); } return hooks(s, [0, 0.72, 0], [0, 0.3, 0.3], 0.5, 'copa'); }
export function hoja({ color = '#58ab4c' } = {}) { const s = obj('hoja', { rig: 'objeto' }); s.leaf([-0.3, 0.12, 0], 1.02, 0.62, { color, rough: 0.5, sss: 0.4 }, { rot: [0, 0, -36], bend: 26, thick: 0.03, seg: 14, base: 0.3, belly: 0.42 }).tube([[-0.42, 0, -0.01, 0.026], [-0.3, 0.12, 0.012, 0.022], [0.0, 0.52, 0.055, 0.016], [0.26, 0.86, 0.2, 0.006]], pale(color, 0.12)); for (const t of [0.25, 0.42, 0.59, 0.75]) for (const d of [-1, 1]) { const x = -0.3 + t * 0.6, y = 0.12 + t * 0.82, z = 0.03 + t * t * 0.2; s.tube([[x, y, z, 0.011], [x + 0.12 * d + 0.06, y + 0.07 - 0.1 * d + 0.05, z + 0.02, 0.005]], pale(color, 0.1), { seg: 5 }); } return hooks(s, [0.28, 0.98, 0.1], [0, 0.5, 0.09], 0.5); }
export function seta({ color = '#d9483c', color2 = '#fff2dc' } = {}) {
  const s = obj('setas', { res: 60 }), one = (x, z, k, id, c) => { s.soft('t' + id, 0.04).limb([[x, 0.02, z, 0.1 * k], [x, 0.3 * k, z, 0.075 * k], [x, 0.55 * k, z, 0.07 * k]], '#f8eedb').hard(); s.lathe([x, 0.4 * k, z], soft([[0, 0.12], [0.3, 0.02], [0.4, 0.03], [0.41, 0.09], [0.32, 0.3], [0.16, 0.42], [0, 0.45]]).map(([r, y]) => [r * k, y * k]), { color: c, rough: 0.3, sss: 0.4 }); for (const [a, v, r] of [[0.1, 0.5, 0.062], [1.2, 0.9, 0.055], [-1.0, 0.8, 0.06], [2.6, 0.7, 0.06], [0.5, 1.15, 0.045], [-0.35, 1.05, 0.05], [-2.2, 0.9, 0.055], [3.9, 0.4, 0.05]]) s.ball([x + Math.sin(a) * Math.sin(v) * 0.4 * k, (0.43 + Math.cos(v) * 0.41) * k, z + Math.cos(a) * Math.sin(v) * 0.4 * k], [r * k, r * 0.75 * k, r * k], color2, { seg: 10 }); };
  one(-0.12, 0, 1, 0, color); one(0.34, 0.12, 0.62, 1, color); one(0.08, 0.34, 0.4, 2, color); for (let i = 0; i < 9; i++) s.leaf([Math.sin(i * 2.4) * 0.36, 0, Math.cos(i * 2.4) * 0.3], 0.18, 0.05, '#6cbf4b', { rot: [14, i * 140, 0], bend: 26 });
  return hooks(s, [-0.12, 0.86, 0], [-0.12, 0.26, 0.09], 0.5);
}
export function nenufar({ color = '#ff9ec4' } = {}) { const s = obj('nenúfar', { rig: 'objeto' }); s.cyl([0, 0.03, 0], 0.62, 0.05, { color: '#4fa65a', color2: '#3d8a4c', pattern: 'noise', scale: 4, rough: 0.35 }, { round: 0.02, seg: 32 }); [[9, 58, 0.42, 0], [7, 36, 0.38, 20], [5, 16, 0.32, 10]].forEach(([n, t, l, o], k) => { for (let i = 0; i < n; i++) s.leaf([0, 0.07, 0], l, 0.17, { color: k % 2 ? color : pale(color, 0.06), sss: 0.9, emit: 0.12 }, { rot: [t, (i / n) * 360 + o, 0], bend: -20, fold: 0.4, belly: 0.55, thick: 0.02 }); }); s.ball([0, 0.17, 0], [0.09, 0.08, 0.09], '#ffd23f'); return hooks(s, [0, 0.42, 0], [0, 0.18, 0.2], 0.4); }
export function coral({ color = '#ff7a6b' } = {}) { const s = obj('coral', { res: 80 }); s.bone('copa', 'root', [0, 0, 0]).soft('c', 0.04).set({ bone: 'copa' }); const m = { color, color2: pale(color, 0.09), pattern: 'speckle', scale: 8, amount: 0.7, rough: 0.7, sss: 0.5 }; const go = (x, y, z, dx, dz, r, n) => { const X = x + dx, Y = y + 0.27 * (0.7 + n * 0.12), Z = z + dz; s.limb([[x, y, z, r], [X, Y, Z, r * 0.78]], m); if (n > 0) { go(X, Y, Z, dx * 0.6 + 0.13, dz * 0.7 + 0.05, r * 0.76, n - 1); go(X, Y, Z, dx * 0.6 - 0.13, dz * 0.7 - 0.05, r * 0.76, n - 1); } else s.ball([X, Y, Z], r * 0.95, m); }; go(0, 0.02, 0, 0.0, 0, 0.13, 3); go(0.1, 0.02, 0.06, 0.2, 0.1, 0.09, 1); go(-0.1, 0.02, 0.04, -0.2, 0.08, 0.09, 1); s.hard().rock([0, 0.02, 0], [0.4, 0.12, 0.3], 'piedra', { seed: 3 }); return hooks(s, [0, 1, 0], [0, 0.3, 0.13], 0.4); }
export function concha({ color = '#ffb59e' } = {}) { const s = obj('concha', { rig: 'objeto', res: 74 }); s.mat('m', { color, color2: pale(color, 0.09), pattern: 'stripes', axis: 'y', scale: 5, amount: 0.35, wobble: 0.2, rough: 0.25, sss: 0.3 }).soft('c', 0.018); for (let i = 0; i < 9; i++) { const a = -1.12 + (i / 8) * 2.24; s.limb([[0, 0.14, 0, 0.05], [Math.sin(a) * 0.56, 0.2 + Math.cos(a) * 0.62, 0.04, 0.09]], 'm', { flat: 0.8 }); } s.box([0, 0.1, 0], [0.4, 0.12, 0.09], 'm', { round: 0.04 }).hard(); return hooks(s, [0, 0.88, 0], [0, 0.46, 0.11], 0.7); }
export function estrellaMar({ color = '#ff8a5c' } = {}) { const s = obj('estrella de mar', { rig: 'objeto', res: 66 }); s.soft('c', 0.09); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.limb([[0, 0.52, 0, 0.17], [Math.sin(a) * 0.48, 0.52 + Math.cos(a) * 0.48, 0, 0.07]], { color, color2: pale(color, 0.12), pattern: 'speckle', scale: 9, amount: 0.8, rough: 0.7, sss: 0.4 }, { flat: 0.75 }); } s.hard(); return hooks(s, [0, 1.05, 0], [0, 0.52, 0.13], 0.75); }

// ------------------------------------------------------------ piedra, madera y paisaje

export function roca({ color = '#8b8f99', musgo = true, seed = 5 } = {}) { const s = obj('roca', { rig: 'objeto' }); const m = { color, color2: dark(color, 0.08), pattern: 'noise', scale: 5, rough: 0.92 }; s.rock([0, 0.34, 0], [0.56, 0.42, 0.44], m, { seed }).rock([0.42, 0.14, 0.24], [0.22, 0.17, 0.2], m, { seed: seed + 3 }).rock([-0.44, 0.1, 0.22], [0.16, 0.12, 0.15], m, { seed: seed + 5 }); if (musgo) s.soft('mg', 0.05, { noise: [0.02, 10, 3] }).ball([-0.06, 0.7, -0.02], [0.32, 0.07, 0.26], foliage('#6aa84c', 12)).ball([-0.3, 0.6, 0.12], [0.13, 0.07, 0.12], foliage('#6aa84c', 12)).hard(); return hooks(s, [-0.04, 0.76, 0], [0.02, 0.4, 0.42], 0.9); }
export function tronco({ color = '#8a5a3a' } = {}) { const s = obj('tronco', { rig: 'objeto' }); s.cyl([0, 0.22, 0], 0.22, 1.1, { color, color2: dark(color, 0.1), pattern: 'stripes', axis: 'z', scale: 9, amount: 0.3, wobble: 0.8, rough: 0.95 }, { rot: [0, 0, 90], round: 0.01, seg: 26 }); for (const x of [0.553, -0.553]) s.cyl([x, 0.22, 0], 0.19, 0.012, '#e6bd84', { rot: [0, 0, 90], seg: 24, round: 0 }).torus([x * 1.012, 0.22, 0], 0.12, 0.012, '#c08f55', { rot: [0, 90, 0] }).torus([x * 1.012, 0.22, 0], 0.055, 0.012, '#c08f55', { rot: [0, 90, 0] }); s.cyl([0.16, 0.42, 0.08], 0.06, 0.16, { color, rough: 0.95 }, { rot: [20, 0, -16] }).soft('mg', 0.04, { noise: [0.02, 10, 3] }).ball([-0.2, 0.43, 0], [0.24, 0.05, 0.13], foliage('#6aa84c', 12)).hard(); return hooks(s, [0, 0.46, 0], [0, 0.22, 0.23], 0.5); }
export function tocon({ color = '#8a5a3a' } = {}) { const s = obj('tocón', { res: 60 }); s.mat('tronco', { color, color2: dark(color, 0.1), pattern: 'stripes', axis: 'x', scale: 9, amount: 0.3, wobble: 0.8, rough: 0.95 }).soft('t', 0.08).cyl([0, 0.24, 0], 0.4, 0.48, 'tronco', { r2: 0.34 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; s.limb([[Math.sin(a) * 0.3, 0.16, Math.cos(a) * 0.3, 0.12], [Math.sin(a) * 0.6, 0.02, Math.cos(a) * 0.6, 0.045]], 'tronco'); } s.hard().cyl([0, 0.485, 0], 0.32, 0.02, '#e6bd84', { seg: 30, round: 0.004 }); for (const r of [0.24, 0.16, 0.08]) s.torus([0, 0.497, 0], r, 0.011, '#c08f55', { rot: [90, 0, 0] }); s.use(seta({}), { at: [0.42, 0.02, 0.24], scale: 0.3 }); return hooks(s, [0, 0.5, 0], [0, 0.26, 0.38], 0.75); }
export function montana({ color = '#7a8296', nieve = '#f7fbff' } = {}) {
  const s = obj('montaña', { rig: 'objeto', res: 46 });
  s.mat('m', { color, color2: nieve, pattern: 'gradient', axis: 'y', from: 0.72, to: 0.82, rough: 0.95 }).mat('p', foliage('#5a9a50', 9));
  s.soft('m', 0.05, { noise: [0.09, 3.4, 5], flat: true }).cyl([0, 0.6, 0], 0.62, 1.2, 'm', { r2: 0.02, round: 0.01 }).cyl([0.46, 0.38, 0.06], 0.44, 0.76, 'm', { r2: 0.02, round: 0.01 }).cyl([-0.46, 0.45, 0.04], 0.46, 0.9, 'm', { r2: 0.02, round: 0.01 }).hard();
  s.soft('p', 0.06, { noise: [0.02, 9, 2] }).ball([0, 0.02, 0.1], [0.98, 0.1, 0.7], 'p').hard(); for (const [x, z, k] of [[-0.66, 0.4, 0.2], [-0.5, 0.52, 0.17], [0.62, 0.42, 0.2], [0.44, 0.56, 0.16], [0.12, 0.62, 0.18], [-0.2, 0.62, 0.15]]) s.use(pino({}), { at: [x, 0.05, z], scale: k });
  return hooks(s, [0, 1.16, 0], [0, 0.5, 0.42], 0.6);
}
export function volcan({ color = '#6a5560' } = {}) {
  const s = obj('volcán', { rig: 'objeto', res: 52 });
  s.mat('m', { color, color2: dark(color, 0.09), pattern: 'noise', scale: 4, rough: 0.95 }).mat('l', { color: '#ff5a1a', color2: '#ffb02e', pattern: 'noise', scale: 7, amount: 0.3, emit: 2 });
  s.soft('m', 0.04, { noise: [0.05, 4, 5], flat: true }).cyl([0, 0.46, 0], 0.84, 0.94, 'm', { r2: 0.22, round: 0.02 }).cut('cyl', { at: [0, 0.96, 0], r: 0.13, r2: 0.2, h: 0.3, round: 0.01, blend: 0.03 }, '#3a2a30').hard().cyl([0, 0.87, 0], 0.16, 0.06, 'l');
  for (const [a, b, l] of [[0.1, 0.35, 0.62], [-0.9, -0.7, 0.4], [1.3, 1.1, 0.46]]) s.tube([[Math.sin(a) * 0.17, 0.92, Math.cos(a) * 0.17, 0.06, 0.05], [Math.sin(a) * 0.3, 0.78, Math.cos(a) * 0.3, 0.065, 0.05], [Math.sin(b) * (0.3 + l * 0.42), 0.78 - l * 0.55, Math.cos(b) * (0.3 + l * 0.42), 0.07, 0.05], [Math.sin(b) * (0.3 + l * 0.7), 0.78 - l * 0.95, Math.cos(b) * (0.3 + l * 0.7), 0.05, 0.04]], 'l');
  for (const [x, y, z, r] of [[0.02, 1.12, 0, 0.13], [0.12, 1.28, 0, 0.16], [0.0, 1.42, 0.02, 0.18], [0.18, 1.52, 0, 0.15]]) s.ball([x, y, z], r, { color: '#8d8590', rough: 1, sss: 0.4 }); for (const [x, y] of [[-0.16, 1.16], [0.26, 1.1], [-0.08, 1.3], [-0.26, 1.02]]) s.ball([x, y, 0.08], 0.034, 'l');
  return hooks(s.light([0, 1.05, 0.2], '#ff8a3d', 1.4), [0.1, 1.6, 0], [0, 0.42, 0.56], 0.7);
}
export function isla({ color = '#6cbf4b' } = {}) {
  const s = obj('isla flotante', { rig: 'flotante', res: 60 });
  s.mat('g', { color, color2: pale(color, 0.08), pattern: 'grass', scale: 4, rough: 0.95 }).mat('r', { color: '#9a7456', color2: '#6f5140', pattern: 'noise', scale: 4, rough: 0.95 });
  s.soft('r', 0.06, { noise: [0.07, 4, 9], flat: true }).cyl([0, 0.42, 0], 0.16, 0.5, 'r', { r2: 0.66, round: 0.02 }).cyl([0.05, 0.16, 0.02], 0.02, 0.34, 'r', { r2: 0.3, round: 0.01 }).hard();
  s.soft('g', 0.05, { noise: [0.02, 7, 4] }).cyl([0, 0.7, 0], 0.76, 0.17, 'g', { round: 0.08 }).ball([-0.2, 0.78, -0.12], [0.4, 0.13, 0.34], 'g').hard();
  s.use(arbol({}), { at: [-0.26, 0.84, -0.12], scale: 0.62 }).use(casita(), { at: [0.28, 0.77, 0.04], scale: 0.42, rot: [0, -22, 0] });
  s.cyl([-0.02, 0.785, 0.4], 0.17, 0.02, { color: '#58c4ea', rough: 0.05, emit: 0.1 }).tube([[-0.02, 0.785, 0.5, 0.07, 0.02], [-0.02, 0.78, 0.76, 0.07, 0.025], [-0.02, 0.6, 0.83, 0.07, 0.025], [-0.02, 0.3, 0.83, 0.06, 0.02], [-0.02, 0.06, 0.83, 0.03, 0.01]], { color: '#8fdcf5', color2: '#e8fbff', pattern: 'stripes', axis: 'x', scale: 16, amount: 0.4, wobble: 0.4, rough: 0.1, emit: 0.2 }, { up: [1, 0, 0] });
  for (const [x, z, k] of [[0.5, 0.36, 5], [-0.56, 0.24, 8], [0.12, -0.5, 3]]) s.rock([x, 0.8, z], [0.08, 0.06, 0.07], 'piedra', { seed: k, detail: 1 }); for (const [x, y, z, k] of [[0.72, 0.36, 0.1, 2], [-0.7, 0.3, 0.05, 6]]) s.rock([x, y, z], [0.09, 0.08, 0.08], 'r', { seed: k, detail: 1 });
  return hooks(s, [-0.26, 1.7, -0.1], [0, 0.42, 0.5], 0.7);
}
// Casa mínima para adornar paisajes
export function casita({ color = '#fbf0da', tejado = '#d8573f' } = {}) { const s = obj('casita', { rig: 'objeto' }); s.box([0, 0.26, 0], [0.7, 0.54, 0.56], { color, rough: 0.8 }, { round: 0.01 }).extrude([0, 0.52, 0], [[-0.46, 0], [0.46, 0], [0, 0.4]], 0.68, { color: tejado, color2: dark(tejado, 0.07), pattern: 'tiles', scale: 9, rough: 0.7 }, { bevel: 0.01 }).box([0.0, 0.17, 0.285], [0.17, 0.34, 0.03], '#7a4c2c', { round: 0.01 }).box([0.22, 0.32, 0.285], [0.13, 0.13, 0.03], { color: '#ffe08a', emit: 0.7 }, { round: 0.01 }).box([-0.22, 0.32, 0.285], [0.13, 0.13, 0.03], { color: '#ffe08a', emit: 0.7 }, { round: 0.01 }).box([0.2, 0.86, -0.06], [0.11, 0.26, 0.11], '#a86a55', { round: 0.01 }); return hooks(s, [0, 0.92, 0], [0, 0.34, 0.3], 0.8); }
export function islaTropical() { const s = obj('isla tropical', { rig: 'objeto', res: 60 }); s.cyl([0, 0.02, 0], 1.0, 0.06, { color: '#3fc3d8', color2: '#8beaf0', pattern: 'marble', scale: 3, rough: 0.05, sss: 0.4 }, { seg: 40, round: 0.02 }).soft('a', 0.06, { noise: [0.015, 5, 3] }).ball([0, 0.04, 0], [0.7, 0.16, 0.58], { color: '#f6dea0', color2: '#e8c47c', pattern: 'noise', scale: 6, rough: 0.95 }).hard(); s.use(palmera({}), { at: [-0.12, 0.16, -0.05], scale: 0.86 }).use(palmera({ color: '#5fbf5a' }), { at: [0.2, 0.14, -0.16], scale: 0.62, rot: [0, 120, 0] }); s.use(estrellaMar({}), { at: [0.34, 0.12, 0.3], scale: 0.17, rot: [-70, 0, 0] }).rock([-0.44, 0.14, 0.2], [0.13, 0.09, 0.1], 'piedra', { seed: 2, detail: 1 }); return hooks(s, [0.05, 1.2, 0], [0, 0.1, 0.6], 0.6); }
export function iceberg({ color = '#d8f1fb' } = {}) { const s = obj('iceberg', { rig: 'flotante', res: 44 }); s.soft('i', 0.03, { noise: [0.09, 3, 8], flat: true }).cyl([-0.08, 0.5, 0], 0.5, 1.0, { base: 'hielo', color, color2: '#ffffff' }, { r2: 0.12, round: 0.01 }).cyl([0.36, 0.3, 0.1], 0.32, 0.6, { base: 'hielo', color, color2: '#ffffff' }, { r2: 0.08, round: 0.01 }).hard().cyl([0, 0.02, 0], 0.9, 0.06, { color: '#3a8fd0', color2: '#7cc6ee', pattern: 'marble', scale: 3, rough: 0.05 }, { seg: 36, round: 0.02 }); return hooks(s, [-0.08, 1.04, 0], [0, 0.4, 0.42], 0.7); }

// ------------------------------------------------------------ cielo y tiempo

export function nube({ color = '#e6eefa', lluvia = false, rayo: trueno = false, name = 'nube' } = {}) {
  const s = obj(name, { rig: 'flotante', res: 66 }), y = lluvia || trueno ? 0.62 : 0.34;
  s.mat('n', { color, rough: 1, sss: 0.45 }).soft('n', 0.022); for (const [x, dy, z, r] of [[0.07, 0.17, -0.02, 0.29], [0.36, 0.02, 0.0, 0.225], [-0.31, 0.06, 0.0, 0.245], [0.19, -0.02, 0.17, 0.19], [-0.13, -0.03, 0.18, 0.2], [0.6, -0.07, 0, 0.15], [-0.57, -0.06, 0, 0.165], [-0.14, 0.27, -0.03, 0.18], [0.3, 0.24, -0.04, 0.16]]) s.ball([x, y + dy, z], [r, r * 0.95, r * 0.9], 'n'); s.cut('box', { at: [0, y - 0.45, 0], size: [2, 0.5, 2], round: 0.02, blend: 0.08 }, 'n').hard();
  if (lluvia) for (const [x, dy] of [[-0.4, 0.26], [-0.2, 0.1], [0.02, 0.24], [0.23, 0.08], [0.42, 0.24]]) s.lathe([x, dy, 0.05], soft([[0, 0], [0.045, 0.03], [0.04, 0.08], [0, 0.17]]), { color: '#5ab4f0', rough: 0.05, emit: 0.2 }, { seg: 12 });
  if (trueno) s.extrude([0, 0.2, 0.08], [[0.06, 0.26], [-0.14, 0.0], [-0.01, 0.0], [-0.08, -0.22], [0.15, 0.08], [0.02, 0.08], [0.16, 0.26]], 0.07, { color: '#ffd83f', emit: 1.6 }, { bevel: 0.015 }).light([0, 0.2, 0.2], '#ffd83f', 0.8);
  return hooks(s, [0, y + 0.42, 0], [0, y + 0.02, 0.35], 1);
}
export const nubeLluvia = (o = {}) => nube({ color: '#b9c6d8', lluvia: true, name: 'nube de lluvia', ...o });
export const tormenta = (o = {}) => nube({ color: '#7d889e', lluvia: false, rayo: true, name: 'nube de tormenta', ...o });
export function sol({ color = '#ffc93a', cara = true } = {}) {
  const s = obj('sol', { rig: 'flotante' });
  s.ball([0, 0.6, 0], 0.36, { color, emit: 0.55, rough: 0.4, sss: 0.4 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 2 ? 0.14 : 0.21; s.cone([Math.sin(a) * 0.41, 0.6 + Math.cos(a) * 0.41, 0], 0.085, l, { color: mixHex(color, '#ff8a2b', 0.45), emit: 0.7 }, { rot: [0, 0, (-a * 180) / Math.PI], seg: 10 }); }
  if (cara) s.eye([0.12, 0.64, 0.34], 0.05, { tall: 1.5, dir: [0.3, 0, 1], mirror: true }).line([[0, 0.5, 0.35], [0.05, 0.505, 0.345], [0.09, 0.53, 0.335]], 0.011, '#a3531f', { mirror: true }).ball([0.21, 0.54, 0.28], [0.045, 0.028, 0.02], '#ff9d5c', { mirror: true });
  return hooks(s.light([0, 0.6, 0.5], color, 1.2), [0, 0.96, 0], [0, 0.6, 0.36], 1);
}
// Contorno de media luna: arco exterior y arco interior desplazado
function crescent(R = 0.5, r = 0.42, dx = 0.24, dy = 0.07) {
  const d = Math.hypot(dx, dy), t = Math.atan2(dy, dx), a = Math.acos((d * d + R * R - r * r) / (2 * d * R)), b = Math.acos((d * d + r * r - R * R) / (2 * d * r)), p = [], n = 26;
  for (let i = 0; i <= n; i++) { const q = t + a + ((TAU - 2 * a) * i) / n; p.push([Math.cos(q) * R, Math.sin(q) * R]); }
  for (let i = 1; i < n; i++) { const q = t - (Math.PI - b) - ((TAU - 2 * (Math.PI - b)) * i) / n; p.push([dx + Math.cos(q) * r, dy + Math.sin(q) * r]); }
  return p;
}
export function luna({ color = '#f7e9b0', llena = false } = {}) {
  const s = obj('luna', { rig: 'flotante', res: 74 }); s.mat('l', { color, color2: dark(color, 0.07), pattern: 'noise', scale: 2.5, amount: 0.4, rough: 0.8, emit: 0.25 }).soft('l', 0.02);
  if (llena) s.ball([0, 0.6, 0], 0.5, 'l'); else s.poly([0, 0.6, 0], crescent(), 0.3, 'l', { round: 0.09 });
  for (const [x, y, r] of llena ? [[-0.2, 0.76, 0.11], [0.16, 0.5, 0.13], [-0.16, 0.38, 0.07], [0.24, 0.82, 0.07], [0.02, 0.92, 0.05]] : [[-0.36, 0.68, 0.055], [-0.31, 0.44, 0.07], [-0.06, 0.2, 0.05], [-0.24, 0.88, 0.04]]) { const z = llena ? Math.sqrt(Math.max(0, 0.25 - x * x - (y - 0.6) ** 2)) * 1.06 + r * 0.45 : 0.15 + r * 0.55; s.cut('ball', { at: llena ? [x * 1.06, 0.6 + (y - 0.6) * 1.06, z] : [x, y, z], size: r, blend: 0.02 }, dark(color, 0.1)); }
  return hooks(s.hard().light([0, 0.6, 0.5], '#cfe0ff', 0.6), [llena ? 0 : -0.2, 1.08, 0], [llena ? 0 : -0.26, 0.56, llena ? 0.5 : 0.4], llena ? 1 : 0.5);
}
export const lunaLlena = (o = {}) => { const s = luna({ llena: true, ...o }); s.name = 'luna llena'; return s; };
export function planeta({ color = '#e8a45c', anillo = '#f2d9a8' } = {}) { const s = obj('planeta', { rig: 'flotante' }); s.ball([0, 0.6, 0], 0.42, { color, color2: dark(color, 0.11), pattern: 'stripes', axis: 'y', scale: 6, amount: 0.42, wobble: 0.5, rough: 0.6 }, { seg: 40, rot: [0, 0, -18] }); if (anillo) s.torus([0, 0.6, 0], 0.68, 0.1, { color: anillo, color2: dark(anillo, 0.12), pattern: 'noise', scale: 3, rough: 0.7 }, { rot: [110, 0, -18], squash: 0.12, seg: 56 }); return hooks(s, [0.12, 1.02, 0], [0, 0.62, 0.42], 0.9); }
export function tierra() { const s = obj('Tierra', { rig: 'flotante' }); s.ball([0, 0.55, 0], 0.5, { color: '#2f7fd0', color2: '#58b358', pattern: 'noise', scale: 1.9, amount: 0.38, rough: 0.35 }, { seg: 44 }); s.soft('n', 0.03, { noise: [0.02, 6, 4] }); for (const [a, b, l] of [[0.3, 0.55, 0.3], [-0.8, 0.15, 0.34], [1.5, -0.3, 0.3], [2.8, 0.4, 0.4], [-2.2, -0.35, 0.36], [0.2, -0.62, 0.3]]) for (let k = -1; k <= 1; k++) { const u = a + k * l * 0.7, v = b + 0.05 * k; s.ball([Math.sin(u) * Math.cos(v) * 0.52, 0.55 + Math.sin(v) * 0.52, Math.cos(u) * Math.cos(v) * 0.52], [0.13, 0.045, 0.08], { color: '#ffffff', rough: 1, sss: 0.6 }, { rot: [0, (u * 180) / Math.PI, 0] }); } return hooks(s.hard(), [0, 1.05, 0], [0, 0.55, 0.52], 1.1); }
export function cometa({ color = '#ffd84f' } = {}) { const s = obj('estrella fugaz', { rig: 'flotante' }); s.extrude([0.3, 0.72, 0], star(5, 0.26, 0.5), 0.15, { color, emit: 0.7, rough: 0.3 }, { bevel: 0.05, rot: [0, 0, 14] }); [['#ffa94d', 0.1, 0.02], ['#ff7ab0', -0.02, -0.02], ['#7cc8ff', -0.13, 0.03]].forEach(([c, d, z]) => s.tube([[0.18 + d * 0.5, 0.66 - d, z, 0.085, 0.05], [-0.16 + d * 0.5, 0.48 - d, z, 0.065, 0.04], [-0.52, 0.2 - d * 0.7, z, 0.006, 0.006]], { color: c, emit: 0.6, rough: 0.4 })); return hooks(s, [0.3, 1.0, 0], [0.3, 0.71, 0.08], 0.5); }
export function copo({ color = '#9ddcff' } = {}) { const s = obj('copo de nieve', { rig: 'flotante' }); s.mat('h', { base: 'hielo', color, color2: pale(color, 0.08) }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, p = (r, d = 0) => [Math.sin(a) * r + Math.cos(a) * d, 0.55 + Math.cos(a) * r - Math.sin(a) * d, 0]; s.tube([[...p(0), 0.04], [...p(0.48), 0.034]], 'h', { seg: 6 }); for (const [r, d] of [[0.2, 0.12], [0.34, 0.1]]) for (const k of [1, -1]) s.tube([[...p(r), 0.028], [...p(r + 0.1, d * k), 0.022]], 'h', { seg: 6 }); s.ball(p(0.5), 0.042, 'h'); } s.cyl([0, 0.55, 0], 0.11, 0.07, 'h', { rot: [90, 0, 0], seg: 6 }); return hooks(s, [0, 1.06, 0], [0, 0.55, 0.05], 0.6); }
export function gota({ color = '#4fb0ee' } = {}) { const s = obj('gota', { rig: 'gota' }); s.lathe([0, 0, 0], soft([[0, 0.02], [0.24, 0.06], [0.39, 0.28], [0.36, 0.52], [0.2, 0.78], [0.07, 0.98], [0, 1.12]]), { color, rough: 0.06, glass: 0.25, sss: 0.6 }, { seg: 32 }).ball([-0.17, 0.46, 0.31], [0.05, 0.1, 0.025], { color: '#ffffff', emit: 0.8 }, { rot: [0, -28, 16] }); return hooks(s, [0, 1.02, 0], [0, 0.32, 0.38], 0.8); }
export function rayo({ color = '#ffd83f' } = {}) { const s = obj('rayo', { rig: 'objeto' }); s.extrude([0, 0.6, 0], [[0.1, 0.56], [-0.3, -0.04], [-0.02, -0.04], [-0.16, -0.58], [0.32, 0.14], [0.05, 0.14], [0.32, 0.56]], 0.18, { color, emit: 0.8, rough: 0.3 }, { bevel: 0.045 }); return hooks(s.light([0, 0.6, 0.3], color, 0.8), [0.2, 1.16, 0], [0, 0.62, 0.1], 0.5); }
export function arcoiris() { const s = obj('arcoíris', { rig: 'flotante', res: 60 }); ['#ff5d5d', '#ff9f45', '#ffe04a', '#6fd66b', '#4fb0ee', '#9a78ea'].forEach((c, i) => s.torus([0, 0.24, 0], 0.72 - i * 0.075, 0.04, { color: c, rough: 0.5, emit: 0.15 }, { arc: 180, seg: 40, squash: 1.6 })); s.soft('n', 0.05); for (const d of [1, -1]) for (const [x, y, z, r] of [[0.54, 0.2, 0.04, 0.19], [0.74, 0.17, 0, 0.17], [0.36, 0.15, 0.03, 0.14], [0.6, 0.12, 0.16, 0.14]]) s.ball([x * d, y, z], r, { color: '#ffffff', rough: 1, sss: 0.7 }); return hooks(s.hard(), [0, 1.02, 0], [0.56, 0.2, 0.2], 0.6); }
export function ola({ color = '#2f8fd8' } = {}) { const s = obj('ola', { rig: 'objeto', res: 74 }); s.mat('a', { color, color2: pale(color, 0.13), pattern: 'stripes', axis: 'y', scale: 7, amount: 0.3, wobble: 0.6, rough: 0.12, sss: 0.4 }).soft('o', 0.05).poly([0, 0.4, 0], [[-0.78, -0.38], [0.78, -0.38], [0.72, -0.2], [0.5, -0.12], [0.32, 0.02], [0.24, 0.2], [0.32, 0.38], [0.5, 0.4], [0.58, 0.3], [0.54, 0.2], [0.68, 0.32], [0.62, 0.52], [0.4, 0.62], [0.08, 0.56], [-0.2, 0.3], [-0.46, -0.02]], 0.6, 'a', { round: 0.05 }).hard(); s.soft('e', 0.03); for (const [x, y, r] of [[0.66, 0.72, 0.085], [0.6, 0.86, 0.09], [0.46, 0.97, 0.09], [0.3, 1.0, 0.08], [0.6, 0.62, 0.06], [0.14, 0.96, 0.07]]) for (const z of [-0.2, 0, 0.2]) s.ball([x, y + 0.02 * Math.sin(z * 20 + x * 9), z], r, '#f7fdff'); for (let i = 0; i < 7; i++) s.ball([0.3 + i * 0.08, 0.2 + 0.02 * (i % 2), 0.24], 0.055, '#f7fdff'); s.hard(); return hooks(s, [0.4, 1.06, 0], [-0.1, 0.4, 0.3], 0.6); }
