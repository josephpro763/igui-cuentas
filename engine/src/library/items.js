// Objetos, armas, instrumentos y accesorios.
// Los accesorios (`wear`) nacen en su punto de enganche y a escala de una cabeza de radio 0.36.
import { Sculpt } from '../sculpt/sculpt.js';
import { TAU } from '../core/math.js';
import { dark, pale } from './creatures.js';

export function star(n = 5, r = 0.5, k = 0.46, turn = 0) {
  return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + turn, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q]; });
}
export function heart(r = 0.5, n = 28) {
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU; return [(r / 17) * 16 * Math.sin(t) ** 3, (r / 17) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
}
const obj = (name, o) => new Sculpt(name, o);
const hides = (tapa, s) => { s.extra = { tapa }; return s; };

// ------------------------------------------------------------ armas y aventura
// Las armas de mano tienen el origen en la empuñadura y apuntan hacia +Y.

export function espada({ color = '#cfd8e3', color2 = '#e2ac3c', empunadura = '#6a3f8c' } = {}) {
  const s = obj('espada');
  s.mat('hoja', { color, rough: 0.2, metal: 1, blade: true }).mat('oro', { color: color2, rough: 0.25, metal: 1 }).mat('mango', empunadura);
  s.tube([[0, 0.17, 0, 0.09, 0.03], [0, 0.95, 0, 0.082, 0.026], [0, 1.2, 0, 0.002, 0.002]], 'hoja', { section: 'diamond', smooth: false });
  s.box([0, 0.14, 0], [0.4, 0.07, 0.09], 'oro', { round: 0.03 }).ball([0.2, 0.14, 0], 0.055, 'oro', { mirror: true }).gem([0, 0.14, 0.05], 0.045, 0.05, { color: '#e2455a', glass: 0.5, rough: 0.05 }, { rot: [90, 0, 0] });
  s.cyl([0, 0.0, 0], 0.036, 0.24, 'mango', { round: 0.01 });
  for (const y of [-0.07, -0.01, 0.05]) s.torus([0, y, 0], 0.036, 0.011, 'oro', { rot: [90, 0, 0] });
  return s.ball([0, -0.15, 0], 0.06, 'oro');
}
export function espadaLaser({ color = '#46d5ff' } = {}) {
  const s = obj('espada láser');
  s.mat('luz', { color, emit: 2.6 }).mat('metal', 'hierro');
  s.tube([[0, 0.14, 0, 0.045], [0, 1.15, 0, 0.045], [0, 1.2, 0, 0.012]], 'luz', { smooth: false });
  s.cyl([0, 0, 0], 0.05, 0.28, 'metal', { round: 0.015 }).cyl([0, 0.12, 0], 0.062, 0.05, '#2c2a35').cyl([0, -0.12, 0], 0.06, 0.04, '#2c2a35').box([0, 0.04, 0.05], [0.03, 0.06, 0.03], '#e2455a');
  return s.light([0, 0.7, 0.1], color, 0.8);
}
export function daga({ color = '#cfd8e3' } = {}) {
  const s = obj('daga');
  s.tube([[0, 0.1, 0, 0.075, 0.025], [0, 0.42, 0, 0.06, 0.02], [0, 0.6, 0, 0.002, 0.002]], { color, rough: 0.2, metal: 1, blade: true }, { section: 'diamond', smooth: false });
  return s.box([0, 0.08, 0], [0.26, 0.05, 0.07], 'oro', { round: 0.02 }).cyl([0, -0.04, 0], 0.036, 0.2, '#5a3528').ball([0, -0.15, 0], 0.045, 'oro');
}
export function hacha({ color = '#c3ccd8' } = {}) {
  const s = obj('hacha');
  s.tube([[0, -0.45, 0, 0.038], [0.01, 0.2, 0, 0.034], [0, 0.72, 0, 0.038]], 'madera');
  s.extrude([0, 0.52, 0], [[0.02, 0.1], [0.14, 0.13], [0.36, 0.28], [0.42, 0], [0.36, -0.28], [0.14, -0.13], [0.02, -0.1]], 0.07, { color, rough: 0.25, metal: 1, blade: true }, { bevel: 0.03 });
  return s.box([-0.02, 0.52, 0], [0.13, 0.2, 0.1], 'hierro', { round: 0.02 }).cyl([0, 0.73, 0], 0.045, 0.05, 'hierro');
}
export function martillo({ color = '#8d96a5' } = {}) {
  const s = obj('martillo');
  s.cyl([0, 0.05, 0], 0.04, 0.8, 'madera').box([0, 0.55, 0], [0.56, 0.3, 0.3], { color, rough: 0.3, metal: 1 }, { round: 0.045 });
  for (const x of [0.2, -0.2]) s.box([x, 0.55, 0], [0.06, 0.33, 0.33], 'oro', { round: 0.02 });
  return s.ball([0, -0.36, 0], 0.055, 'oro');
}
export function lanza({ color = '#cfd8e3' } = {}) {
  const s = obj('lanza');
  s.cyl([0, 0.1, 0], 0.028, 1.5, 'madera').tube([[0, 0.84, 0, 0.02, 0.02], [0, 0.94, 0, 0.085, 0.03], [0, 1.24, 0, 0.002, 0.002]], { color, rough: 0.2, metal: 1, blade: true }, { section: 'diamond', smooth: false });
  return s.leaf([0, 0.8, 0.02], 0.2, 0.09, '#d8463c', { rot: [150, 0, 0], thick: 0.02 }).torus([0, 0.83, 0], 0.036, 0.016, 'oro', { rot: [90, 0, 0] });
}
export function arco({ color = '#9a653c' } = {}) {
  const s = obj('arco');
  s.tube([[0.16, 0.74, 0, 0.014], [0.1, 0.66, 0, 0.022], [-0.1, 0.34, 0, 0.032], [-0.13, 0, 0, 0.036], [-0.1, -0.34, 0, 0.032], [0.1, -0.66, 0, 0.022], [0.16, -0.74, 0, 0.014]], { base: 'madera', color });
  return s.line([[0.14, 0.7, 0], [0.14, -0.7, 0]], 0.007, '#f4ecd8', { free: true, smooth: false }).cyl([-0.13, 0, 0], 0.045, 0.18, '#a3363a');
}
export function varita({ color = '#ffd84f' } = {}) {
  const s = obj('varita');
  s.tube([[0, -0.22, 0, 0.026], [0, 0.34, 0, 0.018]], '#5b3a7d').extrude([0, 0.5, 0], star(5, 0.17, 0.48), 0.07, { color, emit: 0.9, rough: 0.3 }, { bevel: 0.03 });
  return s.ball([0, -0.23, 0], 0.036, 'oro').light([0, 0.5, 0.12], color, 0.5);
}
export function baston({ color = '#58d6e8' } = {}) {
  const s = obj('bastón mágico');
  s.tube([[0.02, -0.62, 0, 0.026], [-0.01, 0, 0, 0.032], [0.02, 0.5, 0, 0.036]], 'madera');
  s.tube([[0.02, 0.48, 0, 0.034], [0.16, 0.6, 0, 0.03], [0.17, 0.78, 0, 0.024], [0.07, 0.88, 0, 0.01]], 'madera').tube([[0.02, 0.48, 0, 0.034], [-0.12, 0.6, 0, 0.03], [-0.13, 0.78, 0, 0.024], [-0.04, 0.88, 0, 0.01]], 'madera');
  return s.ball([0.02, 0.7, 0], 0.095, { color, emit: 1.5, rough: 0.1 }).torus([0.02, 0.46, 0], 0.045, 0.014, 'oro', { rot: [90, 0, 0] }).light([0.02, 0.7, 0.12], color, 0.8);
}
export function escudo({ color = '#3a6fc4', color2 = '#e9b13c' } = {}) {
  const s = obj('escudo'), o = [[-0.42, 0.46], [0, 0.54], [0.42, 0.46], [0.42, 0], [0.3, -0.32], [0, -0.58], [-0.3, -0.32], [-0.42, 0]];
  const inset = (k) => o.map(([x, y]) => [x * k, y * k + 0.005]);
  s.extrude([0, 0, 0], o, 0.09, { color: color2, metal: 1, rough: 0.28 }, { bevel: 0.03, bend: 0 }).extrude([0, 0, 0.03], inset(0.84), 0.09, { color, rough: 0.4 }, { bevel: 0.03 });
  s.box([0, 0, 0.075], [0.09, 0.86, 0.03], { color: '#f4ede0' }, { round: 0.01 }).box([0, 0.08, 0.075], [0.66, 0.09, 0.03], { color: '#f4ede0' }, { round: 0.01 });
  return s.ball([0, 0.08, 0.09], [0.12, 0.12, 0.06], { color: color2, metal: 1, rough: 0.22 });
}
export function pocion({ color = '#e2455f' } = {}) {
  const s = obj('poción', { res: 52 });
  s.mat('liquido', { color, color2: pale(color, 0.12), pattern: 'gradient', axis: 'y', from: 0.25, to: 0.6, emit: 0.55, rough: 0.1 }).mat('vidrio', { color: '#d8eef5', glass: 0.8, rough: 0.05 });
  s.lathe([0, 0, 0], [[0, 0.05], [0.24, 0.06], [0.36, 0.2], [0.365, 0.36], [0.3, 0.5], [0, 0.52]], 'liquido').lathe([0, 0, 0], [[0, 0], [0.26, 0], [0.31, 0.03], [0.26, 0.055], [0, 0.055]], 'vidrio');
  s.lathe([0, 0, 0], [[0.31, 0.49], [0.13, 0.62], [0.115, 0.8], [0.16, 0.82], [0.17, 0.86], [0.12, 0.88], [0, 0.88]], 'vidrio').cyl([0, 0.95, 0], 0.1, 0.17, '#b98450', { r2: 0.115, round: 0.02 });
  s.torus([0, 0.68, 0], 0.125, 0.024, 'oro', { rot: [90, 0, 0] });
  for (const [x, y, z, r] of [[-0.1, 0.36, 0.31, 0.045], [0.06, 0.28, 0.34, 0.03], [0.14, 0.42, 0.28, 0.035]]) s.ball([x, y, z], r, { color: '#ffffff', emit: 0.6 });
  return s.ball([-0.21, 0.4, 0.265], [0.035, 0.09, 0.02], { color: '#ffffff', emit: 0.8 }, { rot: [0, -36, 14] });
}
export function gema({ color = '#38c8d8' } = {}) {
  const s = obj('gema');
  return s.gem([0, 0.55, 0], 0.5, 0.9, { base: 'gema', color, sss: 0.3 }, { sides: 8 });
}
export function cristales({ color = '#a06be8' } = {}) {
  const s = obj('cristales');
  s.mat('c', { base: 'gema', color, emit: 0.3 }).mat('c2', { base: 'gema', color: pale(color, 0.1), emit: 0.35 });
  [[0, 0, 0, 0.2, 1.15, 0], [0.24, 0, 0.06, 0.14, 0.78, -22], [-0.24, 0, 0.04, 0.15, 0.86, 20], [0.1, 0, 0.24, 0.11, 0.5, -10, 24], [-0.13, 0, 0.23, 0.1, 0.46, 14, 26], [0.02, 0, -0.24, 0.13, 0.7, 4, -22], [0.38, 0, -0.04, 0.09, 0.42, -40], [-0.4, 0, -0.06, 0.09, 0.44, 38]].forEach(([x, y, z, r, h, rz, rx = 0], i) => s.crystal([x, y, z], r, h, i % 2 ? 'c2' : 'c', { rot: [rx, i * 25, rz], seed: i }));
  return s.rock([0, 0.0, 0], [0.5, 0.15, 0.42], 'piedra', { seed: 4 }).light([0, 0.6, 0.3], color, 0.7);
}
export function llave({ color = '#e9b13c' } = {}) {
  const s = obj('llave');
  s.mat('oro', { color, metal: 1, rough: 0.22 });
  s.torus([0, 0.86, 0], 0.17, 0.05, 'oro').ball([0, 0.86, 0], [0.07, 0.07, 0.04], { color: '#e2455a', glass: 0.5, rough: 0.05 }).cyl([0, 0.34, 0], 0.045, 0.72, 'oro').torus([0, 0.63, 0], 0.05, 0.026, 'oro', { rot: [90, 0, 0] });
  return s.box([0.11, 0.08, 0], [0.18, 0.08, 0.07], 'oro', { round: 0.015 }).box([0.09, 0.22, 0], [0.14, 0.07, 0.07], 'oro', { round: 0.015 });
}
export function cofre({ color = '#9c5f35', abierto = false, tesoro = '#f2b93d' } = {}) {
  const s = obj('cofre');
  s.mat('madera', { color, color2: dark(color, 0.09), pattern: 'planks', axis: 'y', scale: 6, rough: 0.8 }).mat('oro', 'oro');
  s.bone('tapa', 'root', [0, 0.42, -0.26]);
  s.box([0, 0.22, 0], [0.92, 0.42, 0.58], 'madera', { round: 0.03 });
  for (const x of [0.36, -0.36]) s.box([x, 0.22, 0], [0.09, 0.45, 0.62], 'oro', { round: 0.02 });
  s.box([0, 0.03, 0], [0.96, 0.07, 0.62], 'oro', { round: 0.02 });
  const rot = abierto ? [-62, 0, 0] : [0, 0, 0], q = abierto ? 0.88 : 0, lid = (y, z) => { const a = -62 * Math.PI / 180, ry = y - 0.43, rz = z + 0.28; return q ? [0.43 + ry * Math.cos(a) - rz * Math.sin(a), -0.28 + ry * Math.sin(a) + rz * Math.cos(a)] : [y, z]; };
  const half = (r, w, m, at) => { const o = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r * 0.82]; }); const [y, z] = lid(at[1], at[2]); s.extrude([at[0], y, z], o, w, m, { rot: q ? [0, 90, 62] : [0, 90, 0], bevel: 0.015, bone: 'tapa' }); };
  half(0.29, 0.92, 'madera', [0, 0.43, 0]);
  for (const x of [0.36, -0.36, 0]) half(0.315, x ? 0.09 : 0.12, 'oro', [x, 0.425, 0]);
  void rot;
  if (abierto) {
    s.mat('monedas', { color: tesoro, metal: 0, rough: 0.25, emit: 0.35 });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26); s.cyl([Math.cos(a) * r * 0.36, 0.44 + (1 - r) * 0.13, Math.sin(a) * r * 0.2], 0.075, 0.028, 'monedas', { rot: [18 * Math.sin(i * 3), 0, 22 * Math.cos(i * 5)], round: 0.008, seg: 12 }); }
    s.gem([0.18, 0.55, 0.08], 0.08, 0.13, { base: 'gema', color: '#e2455a' }).gem([-0.2, 0.55, 0.02], 0.075, 0.12, { base: 'gema', color: '#3aa6e8' }).light([0, 0.75, 0.1], tesoro, 0.8);
  }
  s.box([0, abierto ? 0.36 : 0.42, 0.315], [0.17, 0.2, 0.06], 'oro', { round: 0.025 });
  return s.ball([0, abierto ? 0.37 : 0.43, 0.35], [0.032, 0.032, 0.02], '#3a2a30').box([0, abierto ? 0.33 : 0.39, 0.35], [0.026, 0.07, 0.02], '#3a2a30', { round: 0.005 });
}
export function moneda({ color = '#f2b93d' } = {}) {
  const s = obj('moneda');
  s.mat('oro', { color, metal: 1, rough: 0.2 });
  s.cyl([0, 0.5, 0], 0.46, 0.11, 'oro', { rot: [90, 0, 0], round: 0.03, seg: 36 }).torus([0, 0.5, 0.055], 0.39, 0.035, 'oro').torus([0, 0.5, -0.055], 0.39, 0.035, 'oro');
  return s.extrude([0, 0.5, 0], star(5, 0.24, 0.48), 0.17, 'oro', { bevel: 0.03 });
}
export function corazon({ color = '#e8394f' } = {}) {
  const s = obj('corazón', { res: 56 });
  s.soft('c', 0.06).poly([0, 0.52, 0], heart(0.5), 0.34, { color, rough: 0.18, sss: 0.4 }, { round: 0.15 });
  return s.hard().ball([-0.24, 0.72, 0.155], [0.075, 0.045, 0.03], { color: '#ffffff', emit: 0.7 }, { rot: [0, 0, 36] });
}
export function estrella({ color = '#ffce3d', cara = true } = {}) {
  const s = obj('estrella', { res: 60 });
  s.soft('c', 0.05).poly([0, 0.55, 0], star(5, 0.5, 0.52), 0.32, { color, rough: 0.35, sss: 0.4, emit: 0.18 }, { round: 0.12 }).hard();
  if (cara) s.eye([0.095, 0.56, 0.165], 0.045, { tall: 1.6, mirror: true }).line([[0, 0.45, 0.17], [0.04, 0.45, 0.17], [0.065, 0.47, 0.165]], 0.01, '#a35a1f', { mirror: true }).ball([0.17, 0.48, 0.15], [0.035, 0.022, 0.015], '#ff9d6e', { mirror: true });
  return s.anchor('cabeza', [0, 1.0, 0], { size: 0.45 }).anchor('cara', [0, 0.56, 0.18], { size: 0.5 });
}
export function libro({ color = '#7a3fa0', color2 = '#e9b13c' } = {}) {
  const s = obj('libro');
  s.mat('tapa', { color, rough: 0.6 }).mat('hojas', { color: '#f6ead0', color2: '#d9c7a0', pattern: 'stripes', axis: 'z', scale: 26, amount: 0.35, wobble: 0 }).mat('oro', { color: color2, metal: 1, rough: 0.25 });
  s.box([0, 0.55, 0], [0.7, 0.92, 0.2], 'hojas', { round: 0.01 }).box([0.02, 0.55, 0.115], [0.78, 1.02, 0.045], 'tapa', { round: 0.015 }).box([0.02, 0.55, -0.115], [0.78, 1.02, 0.045], 'tapa', { round: 0.015 }).box([-0.37, 0.55, 0], [0.05, 1.02, 0.27], 'tapa', { round: 0.02 });
  s.extrude([0.03, 0.57, 0.14], star(4, 0.2, 0.42), 0.05, 'oro', { bevel: 0.015 }).gem([0.03, 0.57, 0.165], 0.055, 0.05, { base: 'gema', color: '#46d5ff', emit: 0.5 }, { rot: [90, 0, 0] });
  for (const [x, y] of [[0.35, 1.0], [0.35, 0.1], [-0.3, 1.0], [-0.3, 0.1]]) s.box([x, y, 0.13], [0.13, 0.13, 0.035], 'oro', { round: 0.02 });
  return s.box([0.18, 0.02, 0.05], [0.07, 0.16, 0.012], '#e2455a', { round: 0.004 });
}
export function pergamino({ color = '#f0dcae' } = {}) {
  const s = obj('pergamino');
  s.mat('papel', { color, color2: dark(color, 0.08), pattern: 'noise', scale: 5, rough: 0.9 });
  s.box([0, 0.55, 0], [0.62, 0.74, 0.03], 'papel', { round: 0.01 });
  for (const y of [0.95, 0.15]) s.cyl([0, y, 0.02], 0.075, 0.74, 'papel', { rot: [0, 0, 90] }).cyl([0, y, 0.02], 0.035, 0.94, 'madera', { rot: [0, 0, 90] }).ball([0.48, y, 0.02], 0.055, 'oro', { mirror: true });
  for (let i = 0; i < 4; i++) s.box([i === 3 ? -0.08 : 0, 0.76 - i * 0.11, 0.02], [i === 3 ? 0.28 : 0.44, 0.022, 0.012], '#8a6a4a', { round: 0.003 });
  return s.cyl([0.16, 0.36, 0.025], 0.07, 0.03, '#c93a3a', { rot: [90, 0, 0] });
}
export function antorcha({ color = '#ff7a1f' } = {}) {
  const s = obj('antorcha', { rig: 'planta' });
  s.tube([[0, -0.3, 0, 0.04], [0, 0.42, 0, 0.058]], 'madera').cyl([0, 0.42, 0], 0.09, 0.13, 'hierro', { r2: 0.11 });
  s.bone('copa', 'root', [0, 0.46, 0]);
  return flame(s, [0, 0.46, 0], 0.17, color, 'copa');
}
export function flame(s, [x, y, z], r, color = '#ff7a1f', bone = 'root') {
  s.mat('llama', { color, color2: '#ffc93d', pattern: 'gradient', axis: 'y', from: y + r * 1.2, to: y - r * 0.2, emit: 2, rough: 1 }).mat('nucleo', { color: '#fff0a8', emit: 2.6 });
  s.soft('fuego' + s.parts.length, r * 0.35).set({ bone }).ball([x, y + r * 0.7, z], [r, r * 0.9, r], 'llama').limb([[x, y + r, z, r * 0.8], [x + r * 0.2, y + r * 2.2, z, r * 0.4], [x - r * 0.05, y + r * 3.1, z, r * 0.05]], 'llama').limb([[x - r * 0.45, y + r * 0.9, z, r * 0.5], [x - r * 0.75, y + r * 1.9, z, r * 0.06]], 'llama').limb([[x + r * 0.5, y + r * 0.8, z, r * 0.45], [x + r * 0.85, y + r * 1.6, z, r * 0.05]], 'llama');
  s.hard().ball([x, y + r * 0.75, z + r * 0.62], [r * 0.5, r * 0.62, r * 0.42], 'nucleo');
  return s.light([x, y + r * 1.2, z + r], '#ff9a3d', 1.2, { bone });
}
export function hoguera({ color = '#ff7a1f' } = {}) {
  const s = obj('hoguera', { rig: 'planta' });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.tube([[Math.cos(a) * 0.44, 0.06, Math.sin(a) * 0.44, 0.07], [-Math.cos(a) * 0.1, 0.24, -Math.sin(a) * 0.1, 0.055]], 'madera'); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.rock([Math.cos(a) * 0.56, 0.05, Math.sin(a) * 0.56], [0.13, 0.1, 0.12], 'piedra', { seed: i + 1, detail: 1 }); }
  s.bone('copa', 'root', [0, 0.2, 0]);
  return flame(s, [0, 0.18, 0], 0.27, color, 'copa');
}
export function bomba({ color = '#34303f' } = {}) {
  const s = obj('bomba');
  s.ball([0, 0.42, 0], 0.4, { color, rough: 0.2 }).cyl([0.12, 0.8, 0], 0.12, 0.13, 'hierro', { rot: [0, 0, -18] }).tube([[0.15, 0.86, 0, 0.022], [0.24, 1.0, 0, 0.02], [0.4, 1.0, 0, 0.018]], '#d8b98a');
  return s.extrude([0.45, 1.0, 0], star(8, 0.13, 0.45), 0.05, { color: '#ffd34d', emit: 2.2 }).light([0.45, 1, 0.1], '#ffb13d', 0.5);
}
export function calavera({ color = '#efe6d2' } = {}) {
  const s = obj('calavera', { res: 64, rig: 'objeto' });
  s.mat('hueso', { color, rough: 0.6 }).mat('hueco', '#33263a');
  s.bone('cabeza', 'root', [0, 0.3, 0]).set({ bone: 'cabeza' });
  s.soft('c', 0.07).ball([0, 0.62, -0.03], [0.42, 0.39, 0.42], 'hueso').box([0, 0.27, 0.1], [0.44, 0.24, 0.38], 'hueso', { round: 0.08 });
  s.cut('ball', { at: [0.165, 0.55, 0.37], size: [0.125, 0.14, 0.17], mirror: true, blend: 0.03 }, 'hueco').cut('poly', { at: [0, 0.4, 0.38], outline: [[-0.06, -0.05], [0.06, -0.05], [0, 0.07]], depth: 0.24, round: 0.01, blend: 0.01 }, 'hueco');
  for (const x of [-0.12, -0.04, 0.04, 0.12]) s.cut('box', { at: [x, 0.2, 0.3], size: [0.018, 0.16, 0.12], round: 0.004, blend: 0.005 }, 'hueco');
  s.hard();
  return s.anchor('cabeza', [0, 0.98, -0.03], { bone: 'cabeza', size: 1.05 }).anchor('cara', [0, 0.56, 0.38], { bone: 'cabeza', size: 1.05 });
}
export function hueso({ color = '#efe6d2' } = {}) {
  const s = obj('hueso', { res: 60 });
  s.soft('c', 0.05).limb([[-0.36, 0.3, 0, 0.09], [0.36, 0.7, 0, 0.09]], color).ball([-0.44, 0.34, 0], 0.125, color).ball([-0.34, 0.18, 0], 0.125, color).ball([0.44, 0.66, 0], 0.125, color).ball([0.34, 0.82, 0], 0.125, color);
  return s;
}
export function linterna({ color = '#ffb84a' } = {}) {
  const s = obj('farolillo');
  s.mat('metal', 'hierro').mat('luz', { color, emit: 2.2 });
  s.cyl([0, 0.06, 0], 0.26, 0.09, 'metal').cyl([0, 0.38, 0], 0.17, 0.5, 'luz').cone([0, 0.66, 0], 0.28, 0.2, 'metal', { seg: 8, tip: 0.03 }).torus([0, 0.95, 0], 0.1, 0.022, 'metal');
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; s.cyl([Math.cos(a) * 0.21, 0.37, Math.sin(a) * 0.21], 0.02, 0.56, 'metal'); }
  return s.light([0, 0.4, 0.2], color, 1.1);
}
export function campana({ color = '#e9b13c' } = {}) {
  const s = obj('campana');
  s.mat('oro', { color, metal: 1, rough: 0.24 });
  return s.lathe([0, 0, 0], [[0, 0.12], [0.36, 0.12], [0.42, 0.14], [0.42, 0.2], [0.34, 0.3], [0.27, 0.56], [0.2, 0.74], [0, 0.8]], 'oro').ball([0, 0.1, 0], 0.09, 'oro').torus([0, 0.87, 0], 0.075, 0.028, 'oro');
}
export function trofeo({ color = '#f0b63a' } = {}) {
  const s = obj('trofeo');
  s.mat('oro', { color, metal: 1, rough: 0.2 });
  s.lathe([0, 0, 0], [[0, 0.3], [0.05, 0.3], [0.06, 0.42], [0.2, 0.52], [0.33, 0.74], [0.36, 1.04], [0.31, 1.04], [0.27, 0.78], [0, 0.6]], 'oro').lathe([0, 0, 0], [[0, 0.18], [0.2, 0.18], [0.16, 0.25], [0.05, 0.32], [0, 0.32]], 'oro').box([0, 0.09, 0], [0.46, 0.18, 0.46], '#5a3a2c', { round: 0.03 }).box([0, 0.09, 0.235], [0.24, 0.09, 0.02], 'oro', { round: 0.01 });
  return s.torus([0.36, 0.84, 0], 0.14, 0.03, 'oro', { arc: 360, mirror: true }).extrude([0, 0.82, 0.32], star(5, 0.13, 0.48), 0.06, 'oro', { bevel: 0.02 });
}
export function reloj({ color = '#8a5a3d' } = {}) {
  const s = obj('reloj de arena');
  s.mat('madera', { base: 'madera', color }).mat('arena', { color: '#f3cf7a', rough: 0.9 }).mat('vidrio', { color: '#cdebf3', glass: 0.8, rough: 0.05 });
  for (const y of [0.06, 1.04]) s.cyl([0, y, 0], 0.36, 0.11, 'madera', { round: 0.03 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; s.cyl([Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3], 0.028, 0.9, 'oro'); }
  return s.lathe([0, 0, 0], [[0, 0.12], [0.22, 0.12], [0.2, 0.2], [0.04, 0.4], [0, 0.42]], 'arena').lathe([0, 0, 0], [[0, 0.56], [0.03, 0.58], [0.15, 0.72], [0.17, 0.78], [0, 0.78]], 'arena').lathe([0, 0, 0], [[0.2, 0.78], [0.24, 0.86], [0.24, 0.98], [0, 0.98]], 'vidrio').cyl([0, 0.5, 0], 0.012, 0.2, 'arena');
}
export function mochila({ color = '#c4623f' } = {}) {
  const s = obj('mochila', { res: 56 });
  s.mat('tela', { color, rough: 0.9 }).mat('cuero', '#6a432f');
  s.soft('c', 0.06).box([0, 0.46, 0], [0.7, 0.82, 0.4], 'tela', { round: 0.16 }).box([0, 0.3, 0.24], [0.5, 0.36, 0.16], 'tela', { round: 0.07, blend: 0.02 }).hard();
  s.box([0, 0.72, 0.12], [0.64, 0.2, 0.3], 'cuero', { round: 0.07 }).box([0.15, 0.55, 0.235], [0.06, 0.26, 0.05], 'cuero', { round: 0.015, mirror: true }).box([0.15, 0.47, 0.33], [0.08, 0.07, 0.03], 'oro', { round: 0.01, mirror: true });
  return s.cyl([0, 0.98, 0], 0.11, 0.74, '#5f8f57', { rot: [0, 0, 90], round: 0.04 }).torus([0.22, 0.98, 0], 0.115, 0.022, 'cuero', { rot: [0, 90, 0], mirror: true });
}
export function brujula() {
  const s = obj('brújula');
  s.cyl([0, 0.5, 0], 0.44, 0.13, 'oro', { rot: [90, 0, 0], round: 0.03, seg: 32 }).cyl([0, 0.5, 0.05], 0.36, 0.06, '#f7efdc', { rot: [90, 0, 0], round: 0.01, seg: 32 });
  s.extrude([0, 0.5, 0.1], [[-0.065, 0], [0.065, 0], [0, 0.29]], 0.03, '#d8403a', { rot: [0, 0, -28], bevel: 0.01 }).extrude([0, 0.5, 0.1], [[-0.065, 0], [0, -0.29], [0.065, 0]], 0.03, '#5d6472', { rot: [0, 0, -28], bevel: 0.01 }).ball([0, 0.5, 0.115], 0.036, 'oro');
  for (let i = 0; i < 4; i++) s.box([Math.sin(i * Math.PI / 2) * 0.31, 0.5 + Math.cos(i * Math.PI / 2) * 0.31, 0.085], [0.04, 0.04, 0.015], '#4a3b45', { round: 0.005 });
  return s.torus([0, 1.02, 0], 0.08, 0.026, 'oro');
}
export function anillo({ color = '#f0b63a', gema: g = '#3ad0e8' } = {}) {
  const s = obj('anillo');
  return s.torus([0, 0.4, 0], 0.33, 0.06, { color, metal: 1, rough: 0.18 }).cyl([0, 0.77, 0], 0.1, 0.1, { color, metal: 1, rough: 0.18 }, { r2: 0.15 }).gem([0, 0.93, 0], 0.19, 0.26, { base: 'gema', color: g });
}

// ------------------------------------------------------------ cosas cotidianas

export function guitarra({ color = '#d8743a' } = {}) {
  const s = obj('guitarra', { res: 64 });
  s.soft('c', 0.09).ball([0, 0.3, 0], [0.34, 0.3, 0.1], { color, color2: dark(color, 0.12), pattern: 'wood', scale: 1.2, rough: 0.25 }).ball([0, 0.62, 0], [0.25, 0.22, 0.1], { color, color2: dark(color, 0.12), pattern: 'wood', scale: 1.2, rough: 0.25 }).box([0, 0.45, 0.17], [1, 1.2, 0.18], color, { op: 'cut', round: 0.01, blend: 0.01 }).hard();
  s.cyl([0, 0.52, 0.076], 0.1, 0.02, '#3a2730', { rot: [90, 0, 0] }).torus([0, 0.52, 0.082], 0.105, 0.014, '#f2dcb0').box([0, 0.24, 0.085], [0.2, 0.04, 0.03], '#4a2f2a');
  s.box([0, 1.04, 0.055], [0.085, 0.72, 0.05], '#5b3829', { round: 0.015 }).box([0, 1.48, 0.045], [0.14, 0.2, 0.05], '#5b3829', { round: 0.03 });
  for (const y of [1.42, 1.48, 1.54]) s.ball([0.09, y, 0.045], 0.022, 'plata', { mirror: true });
  for (const x of [-0.024, -0.008, 0.008, 0.024]) s.line([[x, 0.24, 0.105], [x, 1.42, 0.09]], 0.0035, '#f4ecd8', { smooth: false });
  return s;
}
export function tambor({ color = '#d8463c' } = {}) {
  const s = obj('tambor');
  s.cyl([0, 0.36, 0], 0.46, 0.56, { color, rough: 0.35 }, { round: 0.01, seg: 32 }).cyl([0, 0.655, 0], 0.45, 0.03, '#f7eedd', { seg: 32 });
  for (const y of [0.64, 0.08]) s.torus([0, y, 0], 0.47, 0.035, 'oro', { rot: [90, 0, 0], seg: 36 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 0.5) / 12) * TAU; s.tube([[Math.cos(a) * 0.475, 0.62, Math.sin(a) * 0.475, 0.012], [Math.cos(b) * 0.475, 0.1, Math.sin(b) * 0.475, 0.012]], '#f7eedd', { seg: 5 }); }
  return s.tube([[-0.3, 0.72, 0.25, 0.022], [0.35, 0.95, -0.1, 0.022]], '#e2b878').ball([-0.32, 0.715, 0.26], 0.045, '#e2b878').tube([[0.3, 0.72, 0.25, 0.022], [-0.35, 0.95, -0.1, 0.022]], '#e2b878').ball([0.32, 0.715, 0.26], 0.045, '#e2b878');
}
export function piano({ color = '#2f2a3a' } = {}) {
  const s = obj('piano');
  s.mat('m', { color, rough: 0.2 });
  s.box([0, 0.62, -0.16], [1.3, 0.9, 0.3], 'm', { round: 0.03 }).box([0, 0.55, 0.12], [1.3, 0.13, 0.42], 'm', { round: 0.03 }).box([0, 1.09, -0.15], [1.36, 0.06, 0.36], 'm', { round: 0.02 });
  for (const x of [0.58, -0.58]) s.box([x, 0.26, 0.24], [0.09, 0.52, 0.09], 'm', { round: 0.02 });
  s.box([0, 0.63, 0.17], [1.12, 0.04, 0.27], '#fbf6ea', { round: 0.008 });
  for (let i = 0; i < 13; i++) { if ([2, 6, 9].includes(i)) continue; s.box([-0.49 + i * 0.082, 0.665, 0.11], [0.04, 0.05, 0.15], '#241f2c', { round: 0.006 }); }
  for (let i = 1; i < 14; i++) s.box([-0.56 + i * 0.08, 0.655, 0.18], [0.006, 0.006, 0.26], '#b8b0a4', { round: 0 });
  return s.box([0, 0.86, 0.02], [0.46, 0.3, 0.02], '#fbf6ea', { rot: [-14, 0, 0], round: 0.005 });
}
export function radio({ color = '#e2683f' } = {}) {
  const s = obj('radio');
  s.box([0, 0.36, 0], [1.05, 0.62, 0.36], { color, rough: 0.4 }, { round: 0.1 }).cyl([-0.28, 0.34, 0.175], 0.2, 0.04, '#3b323f', { rot: [90, 0, 0] }).cyl([-0.28, 0.34, 0.2], 0.085, 0.03, '#8d8496', { rot: [90, 0, 0] }).box([0.22, 0.45, 0.18], [0.42, 0.16, 0.03], { color: '#ffe9b0', emit: 0.5 }, { round: 0.02 }).box([0.18, 0.45, 0.197], [0.014, 0.14, 0.014], '#d8403a');
  for (const x of [0.12, 0.32]) s.cyl([x, 0.21, 0.19], 0.06, 0.05, '#f3e6cb', { rot: [90, 0, 0] });
  return s.tube([[0.4, 0.66, -0.05, 0.012], [0.56, 1.12, -0.05, 0.01]], 'plata').ball([0.56, 1.13, -0.05], 0.028, 'plata').box([0, 0.72, 0], [0.62, 0.05, 0.1], '#5b3829', { round: 0.02 });
}
export function camara({ color = '#39404f' } = {}) {
  const s = obj('cámara');
  s.box([0, 0.4, 0], [0.96, 0.6, 0.32], { color, rough: 0.5 }, { round: 0.07 }).box([0, 0.73, 0], [0.34, 0.14, 0.26], { color, rough: 0.5 }, { round: 0.04 }).box([0, 0.62, 0], [0.98, 0.12, 0.33], 'plata', { round: 0.03 });
  s.cyl([0, 0.37, 0.22], 0.24, 0.2, '#232733', { rot: [90, 0, 0], round: 0.03 }).cyl([0, 0.37, 0.32], 0.2, 0.05, 'plata', { rot: [90, 0, 0] }).ball([0, 0.37, 0.31], [0.16, 0.16, 0.07], { color: '#5a7fe0', rough: 0.05, glass: 0.4 }).ball([-0.055, 0.43, 0.37], [0.035, 0.03, 0.015], { color: '#ffffff', emit: 1 });
  return s.cyl([0.34, 0.73, 0], 0.06, 0.06, '#e2455a').box([-0.33, 0.6, 0.165], [0.14, 0.08, 0.02], { color: '#fff6d8', emit: 0.5 }, { round: 0.01 });
}
export function telefono({ color = '#3a74d4' } = {}) {
  const s = obj('teléfono');
  s.box([0, 0.58, 0], [0.58, 1.1, 0.09], { color, rough: 0.3 }, { round: 0.045 }).box([0, 0.58, 0.042], [0.5, 0.98, 0.02], { color: '#1e2438', color2: '#5fd3f0', pattern: 'gradient', axis: 'y', from: 0.1, to: 1.1, emit2: 0.7, rough: 0.1 }, { round: 0.01 });
  ['#f2596b', '#f7b733', '#58c07a', '#f4f0e8', '#a06be8', '#3cc7de'].forEach((c, i) => s.box([-0.15 + (i % 3) * 0.15, 0.82 - Math.floor(i / 3) * 0.16, 0.056], [0.1, 0.1, 0.012], { color: c, emit: 0.5 }, { round: 0.02 }));
  return s;
}
export function paraguas({ color = '#e2455a', color2 = '#fbf3e4' } = {}) {
  const s = obj('paraguas');
  s.mat('a', { color, rough: 0.6 }).mat('b', { color: color2, rough: 0.6 });
  for (let i = 0; i < 8; i++) {
    const p = [], n = [], idx = [], a0 = (i / 8) * TAU, a1 = ((i + 1) / 8) * TAU;
    for (const side of [1, -1]) { const o = p.length / 3; for (let r = 0; r <= 6; r++) for (let q = 0; q <= 4; q++) { const t = r / 6, a = a0 + ((a1 - a0) * q) / 4, R = Math.sin(t * 1.35) * 0.62, sag = t * t * 0.07 * Math.sin((q / 4) * Math.PI); const y = 0.72 + Math.cos(t * 1.35) * 0.42 + sag - side * -0.006; p.push(Math.sin(a) * R, y, Math.cos(a) * R); n.push(Math.sin(a) * Math.sin(t * 1.35) * side, Math.cos(t * 1.35) * side, Math.cos(a) * Math.sin(t * 1.35) * side); } for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) { const k = o + r * 5 + q; side > 0 ? idx.push(k, k + 5, k + 6, k, k + 6, k + 1) : idx.push(k, k + 6, k + 5, k, k + 1, k + 6); } }
    s.mesh({ p, n, i: idx }, i % 2 ? 'b' : 'a');
  }
  return s.cyl([0, 0.62, 0], 0.02, 1.14, 'plata').tube([[0, 0.08, 0, 0.032], [0, -0.04, 0, 0.032], [0.08, -0.12, 0, 0.032], [0.16, -0.04, 0, 0.03]], '#8a5a3d').cone([0, 1.13, 0], 0.026, 0.12, 'plata');
}
export function globo({ color = '#e8394f' } = {}) {
  const s = obj('globo', { rig: 'flotante' });
  s.ball([0, 0.92, 0], [0.34, 0.41, 0.34], { color, rough: 0.12, sss: 0.7 }).cone([0, 0.44, 0], 0.055, 0.085, { color, rough: 0.2 }).ball([-0.14, 1.1, 0.27], [0.045, 0.085, 0.025], { color: '#fff', emit: 0.8 }, { rot: [0, -20, -20] });
  return s.line([[0, 0.45, 0], [0.04, 0.28, 0], [-0.04, 0.12, 0], [0.02, -0.06, 0]], 0.008, '#f4ecd8', { free: true });
}
export function regalo({ color = '#d8403a', color2 = '#f7c845' } = {}) {
  const s = obj('regalo');
  s.box([0, 0.32, 0], [0.74, 0.62, 0.74], { color, rough: 0.5 }, { round: 0.02 }).box([0, 0.68, 0], [0.82, 0.16, 0.82], { color: dark(color, 0.05), rough: 0.5 }, { round: 0.02 });
  s.mat('cinta', { color: color2, rough: 0.35 }).box([0, 0.38, 0], [0.13, 0.78, 0.84], 'cinta', { round: 0.01 }).box([0, 0.38, 0], [0.84, 0.78, 0.13], 'cinta', { round: 0.01 });
  return s.torus([0.15, 0.88, 0], 0.12, 0.042, 'cinta', { rot: [0, 0, -24], squash: 1.6, mirror: true }).ball([0, 0.8, 0], [0.075, 0.06, 0.075], 'cinta');
}
export function vela({ color = '#f7ecd8' } = {}) {
  const s = obj('vela', { rig: 'planta' });
  s.cyl([0, 0.04, 0], 0.3, 0.06, 'oro', { r2: 0.34 }).cyl([0, 0.38, 0], 0.15, 0.66, { color, sss: 0.8, rough: 0.5, emit: 0.1 }, { round: 0.03 }).ball([0.12, 0.62, 0.08], [0.045, 0.12, 0.04], color).cyl([0, 0.74, 0], 0.012, 0.08, '#3a2a30');
  s.bone('copa', 'root', [0, 0.76, 0]);
  return flame(s, [0, 0.74, 0], 0.075, '#ff8a2b', 'copa');
}
export function dado({ color = '#f7f1e4', punto = '#d8403a' } = {}) {
  const s = obj('dado');
  s.box([0, 0.42, 0], [0.8, 0.8, 0.8], { color, rough: 0.25 }, { round: 0.12 });
  const dots = { 1: [[0, 0]], 3: [[-0.2, 0.2], [0, 0], [0.2, -0.2]], 5: [[-0.2, 0.2], [0.2, 0.2], [0, 0], [-0.2, -0.2], [0.2, -0.2]] };
  for (const [x, y] of dots[5]) s.ball([x, 0.42 + y, 0.4], [0.07, 0.07, 0.02], punto);
  for (const [z, y] of dots[3]) s.ball([0.4, 0.42 + y, z], [0.02, 0.07, 0.07], punto).ball([-0.4, 0.42 + y, z], [0.02, 0.07, 0.07], punto);
  return s.ball([0, 0.82, 0], [0.09, 0.02, 0.09], punto);
}
export function balon({ color = '#f7f3ea', color2 = '#2d2936' } = {}) {
  const s = obj('balón', { res: 56 });
  s.soft('c', 0.01).ball([0, 0.45, 0], 0.45, { color, rough: 0.3 });
  const t = (1 + Math.sqrt(5)) / 2;
  for (const [x, y, z] of [[0, 1, t], [0, -1, t], [0, 1, -t], [0, -1, -t], [1, t, 0], [-1, t, 0], [1, -t, 0], [-1, -t, 0], [t, 0, 1], [-t, 0, 1], [t, 0, -1], [-t, 0, -1]]) { const l = Math.hypot(x, y, z) / 0.45; s.paint('ball', { at: [x / l, 0.45 + y / l, z / l], size: 0.155 }, color2); }
  return s.hard();
}
export function control({ color = '#e9e6ef' } = {}) {
  const s = obj('mando', { res: 60 });
  s.soft('c', 0.1).box([0, 0.42, 0], [0.86, 0.36, 0.2], { color, rough: 0.35 }, { round: 0.1 }).limb([[-0.36, 0.42, 0, 0.17], [-0.46, 0.12, 0.05, 0.12]], { color, rough: 0.35 }).limb([[0.36, 0.42, 0, 0.17], [0.46, 0.12, 0.05, 0.12]], { color, rough: 0.35 }).hard();
  s.box([-0.28, 0.46, 0.13], [0.2, 0.065, 0.06], '#3a3545', { round: 0.015 }).box([-0.28, 0.46, 0.13], [0.065, 0.2, 0.06], '#3a3545', { round: 0.015 });
  [['#58c07a', 0, -1], ['#e2455a', 1, 0], ['#3a8fe0', -1, 0], ['#f7b733', 0, 1]].forEach(([c, x, y]) => s.ball([0.29 + x * 0.085, 0.46 + y * 0.085, 0.14], [0.042, 0.042, 0.03], { color: c, rough: 0.2 }));
  for (const x of [-0.13, 0.13]) s.cyl([x, 0.32, 0.14], 0.075, 0.07, '#3a3545', { rot: [90, 0, 0], round: 0.02 });
  return s.ball([0, 0.46, 0.125], [0.04, 0.04, 0.02], { color: '#7ce0ff', emit: 1.2 });
}
export function bandera({ color = '#e2455a' } = {}) {
  const s = obj('bandera', { rig: 'planta' });
  s.cyl([0, 0.7, 0], 0.028, 1.4, 'madera').ball([0, 1.42, 0], 0.055, 'oro').bone('copa', 'root', [0, 1.1, 0]);
  const p = [], n = [], i = [];
  for (const side of [1, -1]) { const o = p.length / 3; for (let x = 0; x <= 10; x++) for (const y of [0, 1]) { const u = x / 10, z = Math.sin(u * 7) * 0.05 * u; p.push(0.02 + u * 0.8, 0.86 + y * 0.48 - u * 0.03, z + side * 0.008); const d = Math.cos(u * 7) * 0.3; n.push(-d * side, 0, side); } for (let x = 0; x < 10; x++) { const k = o + x * 2; side > 0 ? i.push(k, k + 2, k + 3, k, k + 3, k + 1) : i.push(k, k + 3, k + 2, k, k + 1, k + 3); } }
  return s.mesh({ p, n, i }, { color, rough: 0.8 }, { bone: 'copa' });
}
export function taza({ color = '#e8674a' } = {}) {
  const s = obj('taza');
  s.lathe([0, 0, 0], [[0, 0], [0.26, 0], [0.32, 0.05], [0.34, 0.58], [0.3, 0.6], [0.28, 0.54], [0, 0.52]], { color, rough: 0.25 }).cyl([0, 0.53, 0], 0.28, 0.02, '#5b3424', { round: 0 }).torus([0.36, 0.32, 0], 0.15, 0.045, { color, rough: 0.25 }, { arc: 360 });
  for (const [x, h] of [[-0.09, 0], [0.09, 0.07]]) s.tube([[x, 0.62, 0, 0.022], [x + 0.06, 0.74 + h, 0, 0.032], [x - 0.04, 0.88 + h, 0, 0.026], [x + 0.03, 1.02 + h, 0, 0.004]], { color: '#fbf8f0', emit: 0.35, glass: 0.4 });
  return s;
}
export function ordenador({ color = '#e6dcc6' } = {}) {
  const s = obj('ordenador retro');
  s.box([0, 0.72, 0], [0.92, 0.78, 0.6], { color, rough: 0.6 }, { round: 0.06 }).box([0, 0.77, 0.29], [0.74, 0.56, 0.05], dark(color, 0.12), { round: 0.04 }).box([0, 0.77, 0.31], [0.64, 0.46, 0.03], { color: '#17323a', color2: '#5ff0b0', pattern: 'stripes', axis: 'y', scale: 9, amount: 0.3, wobble: 0, emit2: 1.2, rough: 0.1 }, { round: 0.03 });
  return s.box([0, 0.17, 0.05], [1.05, 0.3, 0.72], { color, rough: 0.6 }, { round: 0.04 }).box([0.26, 0.2, 0.415], [0.34, 0.035, 0.02], '#4a4350', { round: 0.004 }).ball([-0.38, 0.2, 0.41], 0.025, { color: '#58e08a', emit: 1.5 });
}

// ------------------------------------------------------------ accesorios para llevar puestos

export const wear = {
  corona({ color = '#f0b63a' } = {}) {
    const s = obj('corona'), n = 5;
    s.mat('oro', { color, metal: 1, rough: 0.2 });
    s.lathe([0, 0, 0], [[0.23, -0.03], [0.255, -0.03], [0.265, 0.1], [0.24, 0.1], [0.23, -0.03]], 'oro');
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.sin(a) * 0.255, z = Math.cos(a) * 0.255; s.extrude([x, 0.08, z], [[-0.095, 0], [0.095, 0], [0, 0.17]], 0.03, 'oro', { rot: [0, (a * 180) / Math.PI, 0], bevel: 0.008 }).ball([x * 1.02, 0.26, z * 1.02], 0.034, 'oro').ball([x * 1.05, 0.045, z * 1.05], 0.034, { color: i % 2 ? '#3aa6e8' : '#e2455a', glass: 0.4, rough: 0.05 }); }
    return s;
  },
  mago({ color = '#4c3f9e' } = {}) {
    const s = obj('sombrero de mago', { res: 48 });
    s.mat('t', { color, rough: 0.85 }).lathe([0, 0, 0], [[0, -0.02], [0.5, -0.045], [0.52, -0.02], [0.3, 0.035], [0, 0.05]], 't');
    s.tube([[0, 0, 0, 0.29], [0, 0.22, -0.01, 0.2], [0.02, 0.44, -0.05, 0.12], [0.09, 0.62, -0.1, 0.055], [0.17, 0.68, -0.13, 0.01]], 't', { steps: 16 }).torus([0, 0.05, 0], 0.27, 0.035, '#e9b13c', { rot: [90, 0, 0] });
    for (const [a, y, r] of [[-0.5, 0.18, 0.055], [0.45, 0.27, 0.04], [0.05, 0.38, 0.034]]) { const R = 0.27 - y * 0.42; s.extrude([Math.sin(a) * R, y, Math.cos(a) * R], star(5, r, 0.48), 0.02, { color: '#ffd84f', emit: 0.5 }, { rot: [-22, (a * 180) / Math.PI, 0] }); }
    return s;
  },
  chistera({ color = '#2f2b3a', cinta = '#d8403a' } = {}) { return obj('chistera').lathe([0, 0, 0], [[0, -0.02], [0.4, -0.02], [0.41, 0.01], [0.27, 0.03], [0.25, 0.1], [0.27, 0.44], [0.26, 0.46], [0, 0.46]], { color, rough: 0.35 }).cyl([0, 0.09, 0], 0.276, 0.09, cinta, { round: 0.005 }); },
  vaquero({ color = '#9a653c' } = {}) {
    const s = obj('sombrero vaquero', { res: 48 });
    s.soft('c', 0.06).ball([0, 0.12, 0], [0.25, 0.2, 0.27], { color, rough: 0.9 }).cut('ball', { at: [0, 0.36, 0], size: [0.07, 0.12, 0.26], blend: 0.05 }, color).hard();
    const p = [], n = [], i = [];
    for (const side of [1, -1]) { const o = p.length / 3; for (let r = 0; r <= 3; r++) for (let q = 0; q <= 28; q++) { const a = (q / 28) * TAU, R = 0.18 + (r / 3) * 0.32, x = Math.sin(a) * R, z = Math.cos(a) * R * 1.08; p.push(x, 0.0 + (Math.abs(x) ** 2.6) * 0.5 + side * 0.012, z); n.push(-x * side, side, 0); } for (let r = 0; r < 3; r++) for (let q = 0; q < 28; q++) { const k = o + r * 29 + q; side > 0 ? i.push(k, k + 29, k + 30, k, k + 30, k + 1) : i.push(k, k + 30, k + 29, k, k + 1, k + 30); } }
    return s.mesh({ p, n, i }, { color, rough: 0.9 }).torus([0, 0.06, 0], 0.25, 0.022, '#5b3829', { rot: [90, 0, 0] });
  },
  pirata({ color = '#2d2a3a' } = {}) {
    const s = obj('sombrero pirata');
    s.mat('t', { color, rough: 0.85 }).ball([0, 0.08, -0.02], [0.27, 0.2, 0.26], 't').extrude([0, 0.0, 0.1], [[-0.5, 0.02], [-0.3, -0.03], [0.3, -0.03], [0.5, 0.02], [0.34, 0.3], [0, 0.4], [-0.34, 0.3]], 0.05, 't', { bevel: 0.02, rot: [-6, 0, 0] }).extrude([0, 0.0, -0.18], [[-0.5, 0.02], [-0.3, -0.03], [0.3, -0.03], [0.5, 0.02], [0.3, 0.24], [0, 0.3], [-0.3, 0.24]], 0.05, 't', { bevel: 0.02, rot: [8, 0, 0] });
    s.ball([0, 0.2, 0.13], [0.075, 0.07, 0.03], '#f4efe2').box([0, 0.13, 0.135], [0.075, 0.045, 0.03], '#f4efe2').ball([0.028, 0.2, 0.158], [0.02, 0.022, 0.01], '#2d2a3a', { mirror: true });
    return s.tube([[-0.13, 0.1, 0.135, 0.015], [0.13, 0.28, 0.12, 0.015]], '#f4efe2').tube([[0.13, 0.1, 0.135, 0.015], [-0.13, 0.28, 0.12, 0.015]], '#f4efe2');
  },
  navidad({ color = '#d8403a' } = {}) { return obj('gorro navideño').tube([[0, 0.0, 0, 0.29], [0.02, 0.2, -0.02, 0.23], [0.14, 0.36, -0.06, 0.13], [0.3, 0.32, -0.06, 0.05]], { color, rough: 0.95 }, { steps: 14 }).torus([0, 0.0, 0], 0.28, 0.07, '#fbf6ea', { rot: [90, 0, 0] }).ball([0.33, 0.29, -0.06], 0.085, '#fbf6ea'); },
  gorra({ color = '#d8403a', color2 = '#f7f1e4' } = {}) {
    const s = obj('gorra', { res: 44 });
    s.soft('c', 0.01).ball([0, 0, 0], [0.32, 0.27, 0.33], { color, rough: 0.8 }).cut('box', { at: [0, -0.3, 0], size: [1, 0.6, 1], round: 0.01 }, color).hard();
    return s.ball([0, 0.01, 0.35], [0.25, 0.028, 0.23], { color: dark(color, 0.05), rough: 0.7 }, { rot: [10, 0, 0] }).ball([0, 0.27, 0], 0.035, color2).ball([0, 0.13, 0.285], [0.09, 0.08, 0.04], color2, { rot: [-24, 0, 0] });
  },
  casco({ color = '#b8c1ce', color2 = '#d8403a' } = {}) {
    const s = obj('casco', { res: 52 });
    s.mat('m', { color, metal: 1, rough: 0.28 }).soft('c', 0.02).ball([0, -0.1, 0], [0.41, 0.42, 0.41], 'm').cut('box', { at: [0, -0.34, 0.3], size: [0.46, 0.4, 0.5], round: 0.08 }, 'm').cut('box', { at: [0, -0.62, 0], size: [1.2, 0.6, 1.2], round: 0.01 }, 'm').hard();
    s.torus([0, -0.32, -0.02], 0.4, 0.03, 'oro', { rot: [90, 0, 0] });
    for (let i = 0; i < 7; i++) { const a = -0.35 + i * 0.3; s.ball([0, -0.1 + Math.cos(a) * 0.46, -Math.sin(a) * 0.46], [0.045, 0.1, 0.1], { color: color2, rough: 0.9 }, { rot: [(-a * 180) / Math.PI, 0, 0] }); }
    return s;
  },
  vikingo({ color = '#9aa3b2' } = {}) {
    const s = obj('casco vikingo', { res: 48 });
    s.mat('m', { color, metal: 1, rough: 0.32 }).soft('c', 0.02).ball([0, -0.08, 0], [0.37, 0.36, 0.37], 'm').cut('box', { at: [0, -0.42, 0], size: [1.2, 0.66, 1.2], round: 0.01 }, 'm').hard();
    return s.torus([0, -0.08, 0], 0.37, 0.04, 'oro', { rot: [90, 0, 0] }).tube([[0.32, 0.02, 0, 0.085], [0.5, 0.08, 0, 0.07], [0.58, 0.3, 0, 0.012]], '#f2e6c8', { mirror: true }).box([0, 0.08, 0.02], [0.05, 0.05, 0.74], 'oro', { round: 0.02, rot: [0, 0, 0] });
  },
  astronauta({ color = '#eef0f4' } = {}) {
    const s = obj('casco espacial', { res: 56 });
    s.mat('b', { color, rough: 0.3 }).soft('c', 0.02).ball([0, -0.36, 0], [0.5, 0.48, 0.48], 'b').cut('ball', { at: [0, -0.35, 0.3], size: [0.4, 0.35, 0.4] }, '#ff9a3d').hard();
    return s.cyl([0.49, -0.38, 0], 0.11, 0.08, '#e8674a', { rot: [0, 0, 90], mirror: true }).torus([0, -0.76, 0], 0.32, 0.05, '#c3ccd8', { rot: [90, 0, 0] });
  },
  boina({ color = '#d9483f' } = {}) { const s = obj('boina', { res: 48 }); return s.mat('t', { color, rough: 0.95 }).ball([-0.05, 0.06, 0.0], [0.34, 0.105, 0.3], 't', { rot: [-6, 0, 11] }).torus([-0.01, 0.0, 0.01], 0.235, 0.036, { color: dark(color, 0.07), rough: 0.95 }, { rot: [84, 0, 0], squash: 1 }).ball([-0.07, 0.175, 0], [0.034, 0.05, 0.034], 't'); },
  chef() { const s = obj('gorro de chef', { res: 44 }); s.cyl([0, 0.07, 0], 0.26, 0.18, '#f7f3ea').soft('c', 0.05); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.ball([Math.sin(a) * 0.17, 0.27, Math.cos(a) * 0.17], 0.16, '#fbf8f1'); } return s.ball([0, 0.34, 0], 0.18, '#fbf8f1').hard(); },
  bruja({ color = '#33293f' } = {}) { const s = wear.mago({ color }); s.parts = s.parts.filter((p) => p.shape !== 'extrude'); return s.box([0, 0.055, 0.29], [0.13, 0.1, 0.03], 'oro', { round: 0.01 }).box([0, 0.055, 0.302], [0.065, 0.045, 0.03], color, { round: 0.005 }); },
  paja({ color = '#e8c46a' } = {}) { return obj('sombrero de paja').lathe([0, 0, 0], [[0, -0.02], [0.5, -0.03], [0.5, 0.0], [0.28, 0.03], [0.25, 0.18], [0.18, 0.23], [0, 0.24]], { color, color2: dark(color, 0.08), pattern: 'stripes', axis: 'y', scale: 22, amount: 0.4, wobble: 0.1 }).cyl([0, 0.075, 0], 0.288, 0.07, '#d8403a', { round: 0.005 }); },
  lazo({ color = '#ef5f9a' } = {}) { return obj('lazo').ball([0.14, 0.05, 0.12], [0.14, 0.1, 0.06], { color, rough: 0.5 }, { rot: [0, 0, 16], mirror: true }).ball([0, 0.04, 0.14], [0.055, 0.06, 0.055], dark(color, 0.05)); },
  flor({ color = '#ff7f9e' } = {}) { const s = obj('flor'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.ball([0.14 + Math.cos(a) * 0.08, 0.02 + Math.sin(a) * 0.08, 0.16], [0.055, 0.055, 0.03], color); } return s.ball([0.14, 0.02, 0.175], [0.045, 0.045, 0.035], '#f9d24c'); },
  coronaflores() { const s = obj('corona de flores'); s.torus([0, 0, 0], 0.27, 0.03, '#5aa35a', { rot: [90, 0, 0] }); ['#ff7f9e', '#f9d24c', '#fbf6ea', '#8f8df0', '#ff9a5c', '#7ccbf0', '#ff7f9e', '#fbf6ea'].forEach((c, i) => { const a = (i / 8) * TAU, x = Math.sin(a) * 0.29, z = Math.cos(a) * 0.29; for (let q = 0; q < 5; q++) { const b = (q / 5) * TAU; s.ball([x + Math.cos(b) * 0.045 * Math.cos(a), 0.03 + Math.sin(b) * 0.045, z - Math.cos(b) * 0.045 * Math.sin(a)], 0.034, c); } s.ball([x * 1.12, 0.03, z * 1.12], 0.026, '#f2b93d'); }); return s; },
  yelmo({ color = '#b8c1ce', color2 = '#d8403a' } = {}) {
    const s = obj('yelmo', { res: 56 });
    s.mat('m', { color, metal: 1, rough: 0.28 }).soft('c', 0.03).ball([0, -0.1, 0], [0.4, 0.4, 0.4], 'm').cyl([0, -0.32, 0], 0.37, 0.34, 'm', { round: 0.06 }).box([0, -0.24, 0.3], [0.09, 0.5, 0.24], 'm', { round: 0.04, blend: 0.05 });
    s.cut('box', { at: [0.17, -0.16, 0.4], size: [0.22, 0.075, 0.3], round: 0.02, mirror: true, blend: 0.01 }, '#1f1a28'); for (const [x, y] of [[0.12, -0.34], [0.2, -0.34], [0.16, -0.41]]) s.cut('ball', { at: [x, y, 0.38], size: 0.022, mirror: true, blend: 0.005 }, '#1f1a28');
    s.hard().torus([0, -0.47, 0], 0.36, 0.03, 'oro', { rot: [90, 0, 0] }).eye([0.155, -0.16, 0.335], 0.03, { style: 'glow', color: '#fff3cf', tall: 1, mirror: true });
    for (let i = 0; i < 7; i++) { const a = -0.35 + i * 0.3; s.ball([0, -0.1 + Math.cos(a) * 0.45, -Math.sin(a) * 0.45], [0.05, 0.11, 0.11], { color: color2, rough: 0.9 }, { rot: [(-a * 180) / Math.PI, 0, 0] }); }
    return s;
  },
  aureola({ color = '#ffe27a' } = {}) { return obj('aureola').torus([0, 0.24, 0], 0.22, 0.032, { color, emit: 2 }, { rot: [82, 0, 0] }).light([0, 0.24, 0], color, 0.4); },
  cuernos({ color = '#b52f3d' } = {}) { return obj('cuernos').tube([[0.17, -0.06, 0.05, 0.07], [0.28, 0.08, 0.06, 0.055], [0.27, 0.26, 0.08, 0.008]], { color, rough: 0.4 }, { mirror: true }); },
  orejasgato({ color = '#3a3445' } = {}) { return obj('orejas de gato').extrude([0.2, -0.06, 0.03], [[-0.11, 0], [0.11, 0], [0.04, 0.24]], 0.06, color, { bevel: 0.02, rot: [0, 0, -14], mirror: true }).extrude([0.2, -0.04, 0.055], [[-0.06, 0], [0.06, 0], [0.025, 0.15]], 0.04, '#f0a0ae', { bevel: 0.01, rot: [0, 0, -14], mirror: true }).torus([0, -0.32, 0], 0.4, 0.022, color, { arc: 180 }); },
  auriculares({ color = '#e2455a' } = {}) { return obj('auriculares').torus([0, -0.32, 0], 0.42, 0.035, '#3a3545', { arc: 180 }).cyl([0.42, -0.34, 0], 0.13, 0.11, { color, rough: 0.35 }, { rot: [0, 0, 90], round: 0.03, mirror: true }).cyl([0.35, -0.34, 0], 0.12, 0.06, '#3a3545', { rot: [0, 0, 90], round: 0.02, mirror: true }); },
  antenas({ color = '#58e08a' } = {}) { return obj('antenas').tube([[0.1, -0.04, 0.02, 0.018], [0.17, 0.26, 0.04, 0.014]], '#4a4458', { mirror: true }).ball([0.175, 0.3, 0.04], 0.055, { color, emit: 0.9 }, { mirror: true }); },
  // cara
  gafas({ color = '#3a3040' } = {}) { return obj('gafas').torus([0.155, 0, 0.045], 0.125, 0.02, color, { rot: [0, 14, 0], mirror: true }).box([0, 0.02, 0.075], [0.07, 0.025, 0.02], color, { round: 0.008 }).box([0.29, 0.03, -0.12], [0.02, 0.022, 0.28], color, { round: 0.006, mirror: true, rot: [0, -8, 0] }).ball([0.155, 0, 0.04], [0.115, 0.115, 0.01], { color: '#cdeef7', glass: 0.8, rough: 0.02 }, { rot: [0, 14, 0], mirror: true }); },
  gafassol({ color = '#22202c' } = {}) { return hides('LR', obj('gafas de sol')).box([0.155, 0, 0.05], [0.27, 0.17, 0.045], { color, rough: 0.05 }, { round: 0.05, rot: [0, 14, 0], mirror: true }).box([0, 0.05, 0.075], [0.1, 0.03, 0.03], color, { round: 0.01 }).box([0.3, 0.05, -0.1], [0.022, 0.026, 0.3], color, { round: 0.006, rot: [0, -8, 0], mirror: true }).box([0.115, 0.035, 0.078], [0.06, 0.022, 0.01], { color: '#ffffff', emit: 0.8 }, { round: 0.004, rot: [0, 14, 0], mirror: true }); },
  parche() { return hides('R', obj('parche')).ball([-0.155, 0, 0.03], [0.1, 0.095, 0.04], '#2d2a3a').tube([[-0.34, 0.09, -0.12, 0.012], [-0.16, 0.05, 0.06, 0.012], [0.05, 0.16, 0.05, 0.012], [0.3, 0.26, -0.12, 0.012]], '#2d2a3a'); },
  bigote({ color = '#5b3829' } = {}) { return obj('bigote').tube([[0.0, -0.13, 0.12, 0.035], [0.1, -0.16, 0.1, 0.04], [0.2, -0.1, 0.05, 0.006]], color, { mirror: true }); },
  barba({ color = '#e9e4da' } = {}) { const s = obj('barba', { res: 48 }); return s.soft('c', 0.07).ball([0, -0.24, -0.02], [0.27, 0.18, 0.14], { color, rough: 0.95 }).limb([[0, -0.3, 0.02, 0.16], [0, -0.58, 0.04, 0.035]], { color, rough: 0.95 }).limb([[0.02, -0.12, 0.1, 0.04], [0.15, -0.16, 0.07, 0.02]], { color, rough: 0.95 }, { mirror: true, blend: 0.02 }).hard(); },
  mascara({ color = '#3a6fc4' } = {}) { return obj('antifaz').extrude([0, 0, 0.055], [[-0.32, 0.05], [-0.3, 0.12], [-0.14, 0.11], [0, 0.07], [0.14, 0.11], [0.3, 0.12], [0.32, 0.05], [0.2, -0.1], [0.06, -0.06], [-0.06, -0.06], [-0.2, -0.1]], 0.02, color, { bevel: 0.006 }); },
  nariz({ color = '#e2354a' } = {}) { return obj('nariz de payaso').ball([0, -0.1, 0.13], 0.085, { color, rough: 0.15 }); },
  // cuello
  bufanda({ color = '#d8403a', color2 = '#f7e6c4' } = {}) { return obj('bufanda').torus([0, 0, 0], 0.2, 0.075, { color, color2, pattern: 'stripes', axis: 'x', scale: 6, amount: 0.3, wobble: 0, rough: 0.95 }, { rot: [90, 0, 0] }).box([0.11, -0.15, 0.24], [0.13, 0.32, 0.055], { color, color2, pattern: 'stripes', axis: 'y', scale: 7, amount: 0.35, wobble: 0, rough: 0.95 }, { round: 0.02, rot: [-14, 0, 8] }); },
  corbata({ color = '#d8403a' } = {}) { return obj('corbata').extrude([0, -0.02, 0.235], [[-0.045, 0.03], [0.045, 0.03], [0.03, -0.03], [0.08, -0.28], [0, -0.36], [-0.08, -0.28], [-0.03, -0.03]], 0.03, color, { bevel: 0.01, rot: [-8, 0, 0] }).torus([0, 0.02, 0], 0.19, 0.026, '#f7f3ea', { rot: [90, 0, 0] }); },
  pajarita({ color = '#d8403a' } = {}) { return obj('pajarita').extrude([0, 0, 0.24], [[-0.16, 0.08], [-0.02, 0.025], [0.02, 0.025], [0.16, 0.08], [0.16, -0.08], [0.02, -0.025], [-0.02, -0.025], [-0.16, -0.08]], 0.05, color, { bevel: 0.015 }).ball([0, 0, 0.25], [0.035, 0.04, 0.04], dark(color, 0.07)).torus([0, 0, 0], 0.2, 0.02, color, { rot: [90, 0, 0] }); },
  collar({ color = '#d8403a' } = {}) { return obj('collar').torus([0, 0, 0], 0.2, 0.036, { color, rough: 0.6 }, { rot: [90, 0, 0] }).ball([0, -0.075, 0.22], 0.05, 'oro'); },
  medalla({ color = '#f0b63a' } = {}) { return obj('medalla').tube([[0.15, 0.03, 0.12, 0.022], [0.02, -0.2, 0.25, 0.022]], '#3a6fc4', { mirror: true }).cyl([0, -0.26, 0.26], 0.085, 0.03, { color, metal: 1, rough: 0.2 }, { rot: [80, 0, 0] }); },
  // espalda
  capa({ color = '#c9333f', color2 } = {}) {
    const s = obj('capa'), p = [], n = [], i = [], R = 7, C = 10;
    for (const side of [1, -1]) { const o = p.length / 3; for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { const v = r / R, u = c / C - 0.5, w = 0.3 + v * 0.34, x = u * w * 1.5; p.push(x, 0.02 - v * 0.74, -0.02 - v * 0.2 - Math.cos(u * 3.1) * 0.07 - Math.sin(u * 17) * 0.022 * v + side * 0.01); n.push(-Math.cos(u * 17) * 0.4 * v * side * -1, 0.2 * side * -1, side); } for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = o + r * (C + 1) + c, a = k, b = k + 1, d = k + C + 1, e = d + 1; side > 0 ? i.push(a, d, e, a, e, b) : i.push(a, e, d, a, b, e); } }
    return s.mesh({ p, n, i }, { color, color2: color2 || dark(color, 0.1), rough: 0.85 }).tube([[-0.21, 0.02, -0.03, 0.035], [0, 0.03, -0.09, 0.04], [0.21, 0.02, -0.03, 0.035]], color);
  },
  alas({ color = '#fbf8f0' } = {}) { const s = obj('alas'); for (let i = 0; i < 6; i++) s.leaf([0.07, 0.02 + i * 0.035, -0.05 - i * 0.008], 0.34 + i * 0.07, 0.15, { color: i % 2 ? color : dark(color, 0.05), rough: 0.7, sss: 0.4 }, { rot: [-12, -18, -128 + i * 17], bend: 14, thick: 0.03, mirror: true }); return s; },
};
/** El tridente de los dioses del mar y de los diablillos */
export function tridente({ color = '#f2c14e' } = {}) {
  const s = new Sculpt('tridente', { rig: 'objeto', res: 72 }).mat('punta', { color, metal: 0.8, rough: 0.3 });
  s.tube([[0, -0.75, 0, 0.032], [0, 0.45, 0, 0.032]], 'punta').soft('horca', 0.02).tube([[-0.2, 0.62, 0, 0.034], [-0.17, 0.46, 0, 0.036], [0, 0.42, 0, 0.04], [0.17, 0.46, 0, 0.036], [0.2, 0.62, 0, 0.034]], 'punta').hard();
  for (const [x, y, h] of [[-0.2, 0.6, 0.24], [0, 0.44, 0.44], [0.2, 0.6, 0.24]]) s.cone([x, y, 0], 0.06, h, 'punta', { seg: 6 });
  return s;
}
/** Un garrote nudoso de ogro */
export function garrote({ color = '#8a5a34' } = {}) {
  const s = new Sculpt('garrote', { rig: 'objeto', res: 64 }).mat('madera', { color, rough: 0.85 }).soft('palo', 0.03).limb([[0, -0.4, 0, 0.05], [0, 0, 0, 0.07], [0, 0.42, 0, 0.14]], 'madera').hard();
  for (const [x, y, z] of [[0.13, 0.36, 0.04], [-0.12, 0.44, 0.05], [0.02, 0.28, 0.12], [0.02, 0.5, 0.11], [-0.09, 0.24, -0.06]]) s.cone([x, y, z], 0.035, 0.09, '#d8d2c4', { rot: [z * 500, 0, -x * 600], seg: 6 });
  return s;
}