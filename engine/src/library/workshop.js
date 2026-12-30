// Cosas de taller: caballete, sintetizador, impresora 3D, vitrina, pizarra, cuadro y gramófono.
// Son los muebles del estudio de Igui, pero sirven para cualquier creación.
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex } from '../core/color.js';
import { dinosaurio } from './creatures.js';
import { soft } from './food.js';

const dark = (c, k = 0.12) => shiftHex(c, { light: -k, hue: -6 }), pale = (c, k = 0.12) => shiftHex(c, { light: k, chroma: 0.8 });
const obj = (name, o) => new Sculpt(name, { res: 56, ...o }), hooks = (s, top, face, size = 0.9) => s.anchor('cabeza', top, { size }).anchor('cara', face, { size });
// Plano inclinado: pone detalles pegados a un lienzo que se apoya hacia atrás
const plane = (cy, cz, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); return (x, dy, dz = 0) => [x, cy + dy * c - dz * n, cz + dy * n + dz * c]; };

// Un paisaje en miniatura, a base de placas
function landscape(s, P, w, h, rot) {
  const o = { rot }; s.box(P(0, 0, 0), [w, h, 0.02], { color: '#5ab6ec', color2: '#d9f3fb', pattern: 'gradient', axis: 'y', from: P(0, h / 2)[1], to: P(0, -h * 0.2)[1], rough: 0.9 }, o);
  s.cyl(P(w * 0.24, h * 0.2, 0.012), h * 0.13, 0.012, { color: '#ffd84f', emit: 0.35 }, { rot: [90 + rot[0], 0, 0], seg: 18 });
  const hill = (pts, z, c) => s.extrude(P(0, -h / 2, z), pts.map(([x, y]) => [x * w, y * h]), 0.012, c, o);
  hill([[-0.5, 0], [0.5, 0], [0.5, 0.3], [0.3, 0.44], [0.1, 0.36], [-0.14, 0.62], [-0.34, 0.4], [-0.5, 0.48]], 0.014, '#7b8fd0'); hill([[-0.5, 0], [0.5, 0], [0.5, 0.36], [0.2, 0.28], [-0.1, 0.34], [-0.5, 0.2]], 0.022, '#63bb58'); hill([[-0.5, 0], [0.5, 0], [0.5, 0.1], [0.1, 0.2], [-0.5, 0.12]], 0.03, '#3f9450');
  s.box(P(-w * 0.27, -h * 0.12, 0.036), [w * 0.035, h * 0.16, 0.012], '#7a4c2c', o).ball(P(-w * 0.27, h * 0.02, 0.036), [w * 0.085, h * 0.12, 0.014], '#2f7d46');
}

export function caballete({ color = '#b5723f' } = {}) {
  const s = obj('caballete'), P = plane(1.0, 0.03, -9), rot = [-9, 0, 0]; s.mat('m', { base: 'madera', color });
  for (const d of [1, -1]) s.limb([[d * 0.43, 0.02, 0.2, 0.032], [d * 0.07, 1.62, -0.1, 0.028]], 'm', { group: null });
  s.limb([[0, 0.02, -0.5, 0.032], [0, 1.5, -0.13, 0.028]], 'm', { group: null }).box([0, 0.36, 0.135], [0.62, 0.055, 0.04], 'm', { round: 0.01 }).box([0, 1.5, -0.075], [0.2, 0.07, 0.07], 'm', { round: 0.015 });
  s.box([0, 0.6, 0.14], [0.86, 0.05, 0.17], 'm', { round: 0.012 }).box([0, 0.64, 0.22], [0.86, 0.05, 0.02], dark(color, 0.05), { round: 0.006 });
  s.box(P(0, 0, 0), [0.92, 0.7, 0.045], '#fbf4e4', { rot, round: 0.01 }); landscape(s, (x, y, z = 0) => P(x, y, z + 0.03), 0.8, 0.58, rot);
  for (const [x, c] of [[-0.3, '#e2455a'], [-0.19, '#ffd23f'], [0.24, '#3f8fd0']]) s.cyl([x, 0.65, 0.16], 0.024, 0.075, c, { rot: [8, 0, 90] }).cyl([x + 0.052, 0.65, 0.16], 0.014, 0.03, '#f3ecdc', { rot: [0, 0, 90] });
  return hooks(s, [0, 1.6, -0.09], [0, 0.98, 0.1], 0.9);
}

export function cuadro({ color = '#e0a93a' } = {}) {
  const s = obj('cuadro'); s.mat('o', { base: 'oro', color }); for (const d of [1, -1]) s.box([0, 0.46 + d * 0.38, 0], [1.16, 0.12, 0.09], 'o', { round: 0.03 }).box([d * 0.52, 0.46, 0], [0.12, 0.88, 0.09], 'o', { round: 0.03 });
  for (const x of [0.52, -0.52]) for (const y of [0.08, 0.84]) s.ball([x, y, 0.04], [0.08, 0.08, 0.05], 'o', { group: null }); s.box([0, 0.46, -0.02], [1.04, 0.76, 0.03], '#fbf4e4'); landscape(s, (x, y, z = 0) => [x, 0.46 + y, 0.005 + z], 0.94, 0.66, [0, 0, 0]);
  return hooks(s, [0, 0.9, 0], [0, 0.46, 0.05], 0.9);
}

export function pizarra({ color = '#3f7a5c', marco = '#a9713f' } = {}) {
  const s = obj('pizarra'), rot = [-7, 0, 0], P = plane(1.02, 0.02, -7), T = { color: '#f4f7ee', rough: 1 }; s.mat('m', { base: 'madera', color: marco });
  for (const d of [1, -1]) s.limb([[d * 0.56, 0.02, 0.18, 0.036], [d * 0.56, 1.5, -0.06, 0.034]], 'm', { group: null }).limb([[d * 0.56, 0.02, -0.34, 0.034], [d * 0.56, 1.36, -0.08, 0.03]], 'm', { group: null });
  s.box(P(0, 0, 0), [1.2, 0.84, 0.05], 'm', { rot, round: 0.02 }).box(P(0, 0, 0.022), [1.06, 0.7, 0.02], { color, color2: pale(color, 0.04), pattern: 'noise', scale: 3, rough: 1 }, { rot }).box(P(0, -0.45, 0.05), [1.1, 0.045, 0.11], 'm', { rot, round: 0.01 });
  const chalk = (pts, r = 0.014) => s.tube(pts.map(([x, y]) => [...P(x, y, 0.036), r]), T, { smooth: false }); // un gato y unas letras a tiza
  chalk([[-0.4, 0.12], [-0.38, 0.28], [-0.3, 0.2], [-0.2, 0.2], [-0.12, 0.28], [-0.1, 0.12], [-0.13, -0.02], [-0.25, -0.08], [-0.37, -0.02], [-0.4, 0.12]]); for (const x of [-0.31, -0.19]) s.ball(P(x, 0.09, 0.036), 0.02, T); chalk([[-0.29, 0.02], [-0.25, -0.01], [-0.21, 0.02]], 0.01);
  chalk([[0.02, -0.02], [0.11, 0.26], [0.2, -0.02]]); chalk([[0.05, 0.08], [0.17, 0.08]], 0.012); chalk([[0.28, -0.02], [0.28, 0.26], [0.4, 0.2], [0.28, 0.13], [0.42, 0.05], [0.28, -0.02]]); chalk([[-0.4, -0.2], [0.42, -0.2]], 0.01); chalk([[-0.4, -0.27], [0.2, -0.27]], 0.01);
  s.cyl(P(0.3, -0.405, 0.07), 0.018, 0.13, '#ffffff', { rot: [0, 0, 90] }).cyl(P(0.12, -0.405, 0.07), 0.018, 0.1, '#ff9ac0', { rot: [0, 12, 90] }).box(P(-0.3, -0.395, 0.07), [0.16, 0.05, 0.06], '#5a6aa8', { round: 0.01 });
  return hooks(s, [0, 1.46, -0.03], [0, 1.0, 0.07], 0.9);
}

export function vitrina({ color = '#a9653c' } = {}) {
  const s = obj('vitrina'), low = dark(color, 0.07), T = { color: '#ffffff', emit: 0.5 }; s.mat('m', { base: 'madera', color }).mat('o', { base: 'oro', color: '#f2b93a' });
  s.box([0, 0.05, 0], [1.22, 0.1, 0.56], low, { round: 0.012 }).box([0, 0.26, 0], [1.14, 0.34, 0.5], 'm', { round: 0.015 }).box([0, 0.45, 0], [1.24, 0.06, 0.58], low, { round: 0.015 }); for (const d of [1, -1]) s.box([d * 0.28, 0.26, 0.252], [0.48, 0.24, 0.02], pale(color, 0.05), { round: 0.01 }).ball([d * 0.1, 0.26, 0.275], 0.024, 'o', { group: null });
  s.box([0, 1.02, -0.22], [1.1, 1.1, 0.03], { color: '#3f7f96', color2: '#8fd3da', pattern: 'gradient', axis: 'y', from: 0.5, to: 1.5, rough: 0.7 }); for (const x of [0.56, -0.56]) for (const z of [0.23, -0.22]) s.box([x, 1.02, z], [0.07, 1.1, 0.07], 'm', { round: 0.012 }); s.box([0, 1.0, -0.01], [1.06, 0.04, 0.42], '#d9f4f7', { round: 0.006 });
  s.box([0, 1.59, 0], [1.24, 0.08, 0.58], low, { round: 0.015 }).box([0, 1.66, 0], [0.96, 0.07, 0.44], 'm', { round: 0.02 }).ball([0, 1.75, 0], [0.09, 0.09, 0.07], 'o', { group: null });
  s.lathe([-0.27, 0.48, 0.04], soft([[0.1, 0], [0.1, 0.05], [0.03, 0.08], [0.03, 0.16], [0.09, 0.2], [0.13, 0.3], [0.14, 0.38]]), 'o', { seg: 20 }).torus([-0.41, 0.77, 0.04], 0.05, 0.016, 'o').torus([-0.13, 0.77, 0.04], 0.05, 0.016, 'o'); s.crystal([0.2, 0.48, 0.04], 0.1, 0.4, { color: '#c77bff', emit: 0.25 }).crystal([0.33, 0.48, 0.08], 0.065, 0.24, { color: '#e2a8ff', emit: 0.25 }); // arriba, una estrella, una poción y una gema
  const star = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.075 : 0.16; return [Math.cos(a) * r, Math.sin(a) * r]; }); s.extrude([-0.29, 1.21, 0.04], star, 0.08, { color: '#ffd23f', emit: 0.35 }, { bevel: 0.012 }); s.ball([0.05, 1.13, 0.04], [0.11, 0.11, 0.1], { color: '#ff6f91', emit: 0.2 }).cyl([0.05, 1.27, 0.04], 0.04, 0.1, '#ffd9e2').cyl([0.05, 1.33, 0.04], 0.05, 0.04, 'm'); s.gem([0.33, 1.03, 0.04], 0.11, 0.24, { color: '#4fd6a0', emit: 0.3 });
  for (const [x, y] of [[0.2, 1.3], [0.32, 1.24]]) s.tube([[x - 0.07, y - 0.12, 0.262, 0.009], [x + 0.07, y + 0.12, 0.262, 0.009]], T, { smooth: false }); return hooks(s.light([0, 1.35, 0.35], '#fff0c4', 0.7), [0, 1.8, 0], [0, 0.72, 0.28], 0.8);
}

export function sintetizador({ color = '#3d3658', color2 = '#ff6f7d' } = {}) {
  const s = obj('sintetizador'); s.mat('c', { color, rough: 0.45 }).mat('m', { base: 'madera', color: '#b5723f' }).mat('p', { color: '#aab3c4', metal: 0.6, rough: 0.35 });
  for (const z of [0.12, -0.12]) for (const d of [1, -1]) s.limb([[d * 0.4, 0.02, z, 0.028], [-d * 0.4, 0.68, z, 0.028]], 'p', { group: null }); for (const [x, y] of [[0.4, 0.03], [-0.4, 0.03], [0.4, 0.68], [-0.4, 0.68]]) s.cyl([x, y, 0], 0.03, 0.4, 'p', { rot: [90, 0, 0] });
  s.box([0, 0.77, 0.02], [1.36, 0.13, 0.46], 'c', { round: 0.02 }).box([0.7, 0.785, 0.02], [0.06, 0.17, 0.5], 'm', { round: 0.015, mirror: true }).box([0, 0.875, -0.12], [1.34, 0.1, 0.18], 'c', { rot: [18, 0, 0], round: 0.015 });
  for (let i = 0; i < 15; i++) s.box([-0.616 + i * 0.088, 0.845, 0.13], [0.08, 0.035, 0.24], '#fbf6ea', { round: 0.008 }); for (let i = 0; i < 14; i++) if (![2, 6, 9, 13].includes(i)) s.box([-0.572 + i * 0.088, 0.872, 0.08], [0.046, 0.04, 0.14], '#2a2438', { round: 0.006 });
  s.box([-0.36, 0.935, -0.09], [0.3, 0.012, 0.1], { color: '#7cf5dc', emit: 1.2 }, { rot: [18, 0, 0] }); for (let i = 0; i < 6; i++) s.cyl([-0.08 + i * 0.1, 0.94, -0.13], 0.03, 0.03, ['#ffd23f', color2, '#58d0ff', '#7be08a', color2, '#ffd23f'][i], { rot: [18, 0, 0] }); for (let i = 0; i < 6; i++) s.box([-0.08 + i * 0.1, 0.918, -0.055], [0.026, 0.02, 0.045], '#f3ecdc', { rot: [18, 0, 0], round: 0.005 });
  return hooks(s.light([-0.3, 1.0, 0.3], '#7cf5dc', 0.5), [0, 0.96, -0.12], [0, 0.77, 0.26], 0.8);
}

export function impresora3d({ color = '#ff8f5a', color2 = '#7bd06a', figura = true, cabezal = 0.06 } = {}) {
  const h = cabezal;
  const s = obj('impresora 3D'); s.mat('c', { color: '#4a4666', rough: 0.45 }).mat('p', { color: '#c3cad8', metal: 0.6, rough: 0.3 }).mat('a', { color, rough: 0.4 });
  s.box([0, 0.1, 0], [1.0, 0.18, 0.8], 'c', { round: 0.03 }).box([0, 0.03, 0], [0.9, 0.06, 0.7], dark('#4a4666', 0.08)).box([0.26, 0.11, 0.405], [0.28, 0.1, 0.02], { color: '#7cf5dc', emit: 1.1 }, { round: 0.008 }).cyl([-0.3, 0.11, 0.41], 0.045, 0.04, 'a', { rot: [90, 0, 0] });
  // Más detalle: cuatro patas, tres botones que brillan y una rejilla lateral
  s.box([0.42, -0.01, 0.3], [0.11, 0.05, 0.11], dark('#4a4666', 0.12), { round: 0.02, mirror: true }).box([0.42, -0.01, -0.3], [0.11, 0.05, 0.11], dark('#4a4666', 0.12), { round: 0.02, mirror: true });
  const btn = [{ color: '#7cf5dc', emit: 0.8 }, { color: '#f7b73c', emit: 0.7 }, { color: '#e8674a', emit: 0.7 }]; for (let i = 0; i < 3; i++) s.cyl([-0.06 - i * 0.085, 0.11, 0.408], 0.023, 0.018, btn[i], { rot: [90, 0, 0] });
  s.box([-0.455, 0.12, 0], [0.025, 0.11, 0.4], { color: '#38344a', color2: '#55506e', pattern: 'stripes', axis: 'z', scale: 16, amount: 0.6, rough: 0.5 }, { round: 0.008 });
  s.box([0.43, 0.72, -0.14], [0.09, 1.08, 0.11], 'a', { round: 0.02, mirror: true }).box([0, 1.28, -0.14], [1.0, 0.11, 0.13], 'a', { round: 0.03 }).cyl([0, 0.86, -0.12], 0.022, 0.84, 'p', { rot: [0, 0, 90] }).cyl([0, 0.92, -0.12], 0.022, 0.84, 'p', { rot: [0, 0, 90] });
  s.box([h, 0.9, -0.03], [0.2, 0.2, 0.18], 'c', { round: 0.025 }).cyl([h, 0.91, 0.065], 0.055, 0.02, '#8a86a8', { rot: [90, 0, 0] }).cone([h, 0.8, -0.03], 0.05, 0.1, 'oro', { rot: [180, 0, 0] }).ball([h, 0.7, -0.03], 0.022, { color: '#fff0a0', emit: 1.8 });
  s.box([0, 0.235, 0.02], [0.72, 0.03, 0.62], { color: '#5d6f9c', color2: '#7d90bd', pattern: 'checker', scale: 9, amount: 0.5, rough: 0.3 }, { round: 0.008 }); if (figura) s.use(dinosaurio({ color: color2 }), { at: [0.02, 0.25, 0.04], scale: 0.27, rot: [0, 18, 0], slot: 'impreso' });
  s.torus([-0.3, 1.5, -0.14], 0.12, 0.05, color2).cyl([-0.3, 1.5, -0.14], 0.05, 0.13, '#f3ecdc', { rot: [90, 0, 0] }).tube([[-0.18, 1.52, -0.12, 0.01], [h - 0.04, 1.42, -0.04, 0.01], [h, 1.1, -0.02, 0.01]], color2);
  return hooks(s.light([0.1, 0.7, 0.5], '#ffe9a0', 0.6), [0, 1.36, -0.14], [0, 0.1, 0.42], 0.9);
}

export function gramofono({ color = '#e0a93a', madera = '#a4623a' } = {}) {
  const s = obj('gramófono'); s.mat('m', { base: 'madera', color: madera }).mat('o', { base: 'oro', color }).box([0, 0.03, 0], [0.86, 0.06, 0.74], dark(madera, 0.05), { round: 0.015 }).box([0, 0.2, 0], [0.76, 0.28, 0.64], 'm', { round: 0.02 }).box([0, 0.355, 0], [0.84, 0.05, 0.72], dark(madera, 0.05), { round: 0.015 });
  s.cyl([0, 0.395, 0.04], 0.29, 0.03, { color: '#2a2536', rough: 0.25 }, { seg: 40 }).torus([0, 0.408, 0.04], 0.24, 0.007, '#5a5474', { rot: [90, 0, 0] }).torus([0, 0.408, 0.04], 0.17, 0.007, '#5a5474', { rot: [90, 0, 0] }).cyl([0, 0.413, 0.04], 0.09, 0.012, '#e2455a', { seg: 24 }).ball([0, 0.425, 0.04], 0.016, 'o'); s.tube([[0.42, 0.2, 0.1, 0.016], [0.52, 0.2, 0.1, 0.016], [0.52, 0.1, 0.1, 0.016]], 'plata', { smooth: false }).ball([0.52, 0.09, 0.1], 0.032, dark(madera, 0.08));
  s.tube([[0.12, 0.44, 0.06, 0.02], [0.2, 0.52, -0.1, 0.024], [0.06, 0.62, -0.26, 0.034], [0, 0.78, -0.24, 0.045]], 'o'); s.lathe([0, 0.76, -0.22], soft([[0.045, 0], [0.07, 0.16], [0.14, 0.32], [0.3, 0.46], [0.46, 0.52]]).concat([[0.44, 0.535], [0.28, 0.48], [0.1, 0.32], [0.03, 0.1]]), 'o', { seg: 28, rot: [52, 0, 0] }); return hooks(s, [0, 1.4, 0], [0, 0.2, 0.33], 0.7);
}
