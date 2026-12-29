// Figuras que pedía el vocabulario: despertador, planta carnívora, casa embrujada…
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex } from '../core/color.js';
import { murcielago } from './creatures.js';

const TAU = Math.PI * 2;
const dark = (c, k = 0.12) => shiftHex(c, { light: -k, hue: -6 }), pale = (c, k = 0.12) => shiftHex(c, { light: k, chroma: 0.8 });
const hooks = (s, top, face, size = 0.9) => s.anchor('cabeza', top, { size }).anchor('cara', face, { size });

export function despertador({ color = '#e2574c' } = {}) {
  const s = new Sculpt('despertador', { res: 60 });
  s.mat('caja', { color, rough: 0.35 }).mat('cromo', { base: 'plata' }).mat('esfera', { color: '#fbf6e6', rough: 0.6 });
  s.cyl([0, 0.52, 0], 0.42, 0.26, 'caja', { rot: [90, 0, 0], round: 0.06, seg: 40 }).cyl([0, 0.52, 0.125], 0.345, 0.03, 'esfera', { rot: [90, 0, 0], seg: 40 }).torus([0, 0.52, 0.13], 0.36, 0.035, 'cromo');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, big = i % 3 === 0; s.box([Math.sin(a) * 0.29, 0.52 + Math.cos(a) * 0.29, 0.146], [big ? 0.035 : 0.022, big ? 0.075 : 0.045, 0.012], '#4a3a4a', { rot: [0, 0, (-i / 12) * 360] }); }
  s.box([-0.055, 0.6, 0.155], [0.04, 0.2, 0.014], '#3a2e3c', { rot: [0, 0, 36] }).box([0.09, 0.575, 0.162], [0.03, 0.25, 0.014], '#3a2e3c', { rot: [0, 0, -58] }).cyl([0, 0.52, 0.165], 0.035, 0.03, 'caja', { rot: [90, 0, 0] });
  for (const d of [1, -1]) { // campanas y patas
    s.ball([d * 0.27, 0.93, 0], [0.17, 0.12, 0.15], 'cromo', { rot: [0, 0, -d * 28], group: null }).cyl([d * 0.2, 0.85, 0], 0.025, 0.12, 'caja', { rot: [0, 0, -d * 28] });
    s.limb([[d * 0.22, 0.2, 0, 0.05], [d * 0.34, 0.03, 0.02, 0.055]], 'caja', { group: null });
  }
  s.cyl([0, 0.98, 0], 0.018, 0.16, 'cromo').ball([0, 1.05, 0], [0.045, 0.045, 0.045], 'caja', { group: null }).torus([0, 1.1, 0], 0.14, 0.022, 'cromo', { rot: [0, 0, 0] });
  return hooks(s, [0, 1.14, 0], [0, 0.5, 0.15], 0.8);
}

export function plantaCarnivora({ color = '#d8344a', planta = '#4fae52', maceta = '#c9764a' } = {}) {
  const s = new Sculpt('planta carnívora', { res: 64, rig: 'planta' }); s.bone('cabeza', 'root', [0, 0.66, 0]);
  s.mat('boca', { color, color2: '#fff2dc', pattern: 'spots', scale: 5.5, amount: 0.45, rough: 0.5, sss: 0.3 }).mat('hojas', { color: planta, rough: 0.6, sss: 0.3 }).mat('garganta', { color: dark(color, 0.26), rough: 0.7 }).mat('labio', { color: '#fff2dc', rough: 0.5 });
  s.lathe([0, 0, 0], [[0, 0], [0.22, 0], [0.3, 0.26], [0, 0.26]], { color: maceta, rough: 0.7 }).cyl([0, 0.29, 0], 0.34, 0.09, { color: dark(maceta, 0.03), rough: 0.7 }, { round: 0.02 }).cyl([0, 0.33, 0], 0.29, 0.03, '#5a4034');
  s.limb([[0, 0.3, 0, 0.055], [0.07, 0.48, -0.05, 0.05], [0.03, 0.7, -0.04, 0.055], [0, 0.82, 0, 0.06]], 'hojas');
  for (const [a, l, b] of [[70, 0.5, 60], [-70, 0.5, 60], [150, 0.4, 70], [-150, 0.4, 70], [15, 0.34, 76]]) s.leaf([0, 0.34, 0], l, 0.2, 'hojas', { rot: [40, a, 0], bend: b, thick: 0.024 });
  s.set({ bone: 'cabeza' }); // dos mandíbulas abiertas, con dientes y labio
  s.ball([0, 1.13, -0.02], [0.34, 0.27, 0.33], 'boca', { rot: [-18, 0, 0], group: 'arriba' }).ball([0, 0.93, 0.01], [0.31, 0.16, 0.3], 'boca', { rot: [16, 0, 0], group: 'abajo' });
  s.ball([0, 1.0, 0.09], [0.26, 0.13, 0.25], 'garganta', { group: null }).ball([0, 0.93, 0.24], [0.1, 0.04, 0.16], { color: '#ff8fa8', rough: 0.35 }, { rot: [14, 0, 0], group: null });
  for (let i = 0; i < 9; i++) { const a = ((i - 4) / 4) * 1.35, x = Math.sin(a), z = Math.cos(a); s.cone([x * 0.29, 1.035, z * 0.3 + 0.01], 0.034, 0.12, '#fffdf4', { rot: [180, 0, 0] }); if (i % 2) s.cone([x * 0.265, 0.97, z * 0.275 + 0.02], 0.03, 0.1, '#fffdf4'); }
  for (const d of [1, -1]) s.leaf([d * 0.1, 1.33, -0.14], 0.22, 0.12, 'hojas', { rot: [-34, d * 40, 0], bend: 40, thick: 0.02 });
  return hooks(s, [0, 1.36, 0], [0, 1.2, 0.28], 0.8);
}

export function casaEmbrujada({ color = '#6d6484', tejado = '#3f3560', luz = '#ffc64a' } = {}) {
  const s = new Sculpt('casa embrujada', { res: 58 }), glow = { color: luz, emit: 1.3 };
  s.mat('pared', { color, color2: dark(color, 0.09), pattern: 'planks', axis: 'y', scale: 11, rough: 0.95 }).mat('teja', { color: tejado, color2: dark(tejado, 0.07), pattern: 'tiles', scale: 9, rough: 0.8 }).mat('marco', '#3a2f45').mat('c', { color: '#5a7a4a', color2: '#48663f', pattern: 'grass', scale: 5, rough: 0.95 });
  const prism = (at, w, d, h, tilt = 0) => s.extrude(at, [[-w / 2, 0], [w / 2, 0], [0.04, h], [-0.04, h]], d, 'teja', { rot: [0, 0, tilt] });
  const win = (x, y, z, w, h, rot = 0, tilt = 0) => { s.box([x, y, z], [w + 0.05, h + 0.05, 0.03], 'marco', { rot: [0, rot, tilt] }); const a = (rot * Math.PI) / 180, k = 0.014; s.box([x + Math.sin(a) * k, y, z + Math.cos(a) * k], [w, h, 0.024], glow, { rot: [0, rot, tilt] }).box([x + Math.sin(a) * k * 2, y, z + Math.cos(a) * k * 2], [0.018, h, 0.02], 'marco', { rot: [0, rot, tilt] }).box([x + Math.sin(a) * k * 2, y, z + Math.cos(a) * k * 2], [w, 0.018, 0.02], 'marco', { rot: [0, rot, tilt] }); };
  s.cyl([0, 0.02, 0], 1, 0.07, 'c', { seg: 40, round: 0.02 }).box([-0.05, 0.42, 0], [0.92, 0.74, 0.7], 'pared', { rot: [0, 0, 1.6] });
  prism([-0.06, 0.78, 0], 1.16, 0.84, 0.46, -2.5); // cuerpo torcido y tejado a dos aguas
  s.box([0.36, 0.72, 0.06], [0.38, 1.34, 0.4], 'pared', { rot: [0, 0, -3] }).cone([0.4, 1.36, 0.06], 0.36, 0.76, 'teja', { rot: [0, 45, -5], seg: 4 }).cyl([0.45, 2.06, 0.06], 0.012, 0.18, 'marco', { rot: [0, 0, -5] }).ball([0.462, 2.16, 0.06], [0.03, 0.03, 0.03], 'oro', { group: null });
  s.box([-0.38, 1.1, -0.1], [0.14, 0.5, 0.14], { color: '#8a5a5a', color2: '#6e4550', pattern: 'bricks', scale: 14 }, { rot: [0, 0, 7] });
  s.box([-0.16, 0.24, 0.37], [0.24, 0.4, 0.04], 'marco').box([-0.16, 0.23, 0.385], [0.18, 0.35, 0.03], '#7a3f4a').ball([-0.1, 0.23, 0.405], [0.016, 0.016, 0.016], 'oro', { group: null });
  win(-0.4, 0.5, 0.36, 0.13, 0.17, 0, 4); win(0.09, 0.55, 0.36, 0.12, 0.16, 0, -5); win(0.36, 0.5, 0.28, 0.14, 0.2, 0, -3); win(0.38, 1.12, 0.27, 0.16, 0.22, 0, -3); win(-0.12, 0.96, 0.415, 0.13, 0.13, 0, 0); win(0.566, 0.78, 0.06, 0.14, 0.2, 90, 0); win(-0.525, 0.46, 0.0, 0.15, 0.19, -90, 0);
  s.box([-0.16, 0.05, 0.5], [0.32, 0.06, 0.2], 'piedra', { round: 0.01 }); for (let i = 0; i < 3; i++) s.cyl([-0.16 + 0.05 * (i % 2 ? 1 : -1), 0.055, 0.66 + i * 0.1], 0.06, 0.02, '#8d8798', { seg: 9 });
  const twig = (at, k, a) => s.limb([[at[0], 0.03, at[2], 0.05 * k], [at[0] + 0.03 * a, 0.34 * k, at[2], 0.035 * k], [at[0] + 0.1 * a, 0.62 * k, at[2], 0.02 * k]], '#4a3b45', { group: null }).limb([[at[0] + 0.03 * a, 0.36 * k, at[2], 0.025 * k], [at[0] - 0.14 * a, 0.6 * k, at[2] + 0.03, 0.012 * k]], '#4a3b45', { group: null }).limb([[at[0] + 0.06 * a, 0.48 * k, at[2], 0.02 * k], [at[0] + 0.24 * a, 0.62 * k, at[2] - 0.03, 0.01 * k]], '#4a3b45', { group: null });
  twig([-0.76, 0, 0.18], 1.1, -1); for (const [x, z, k] of [[0.62, 0.5, 1], [0.78, 0.26, 0.8]]) s.box([x, 0.12 * k, z], [0.15 * k, 0.2 * k, 0.05], 'piedra', { round: 0.02, rot: [0, -12, 6] }).cyl([x - 0.012, 0.215 * k, z], 0.075 * k, 0.05, 'piedra', { rot: [90, 0, 6] });
  s.use(murcielago({}), { at: [-0.62, 1.5, 0.2], scale: 0.22, rot: [0, 20, -8] }).use(murcielago({}), { at: [-0.2, 1.86, -0.1], scale: 0.16, rot: [0, 10, 12] });
  return hooks(s.light([0.1, 0.6, 0.8], luz, 0.7), [0.4, 2, 0.06], [-0.05, 0.5, 0.37], 1);
}

export function huevo({ color = '#f6ead2', color2 } = {}) {
  const s = new Sculpt('huevo', { res: 60 });
  s.mat('cascara', { color, color2: color2 || dark(color, 0.1), pattern: 'speckle', scale: 7, amount: 0.3, rough: 0.55, sss: 0.3 });
  s.lathe([0, 0, 0], Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI, y = 0.5 - 0.5 * Math.cos(a); return [Math.sin(a) * (0.42 - 0.1 * (y - 0.4)) * (y > 0.5 ? 1 - 0.16 * (y - 0.5) : 1), y * 1.08]; }), 'cascara', { seg: 40 });
  return hooks(s, [0, 1.07, 0], [0, 0.46, 0.41], 0.8);
}
