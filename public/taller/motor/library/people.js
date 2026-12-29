// Personajes de proporciones chibi: una base con peinados y ropa, y oficios armados sobre ella.
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex } from '../core/color.js';
import { TAU } from '../core/math.js';
import { dark, pale, wingPair } from './creatures.js';
import * as items from './items.js';

// En femenino: el mismo oficio, con melena, pestañas y sin barba ni bigote
let ELLA = 0; const MELENAS = ['largo', 'coletas', 'mono', 'bob', 'largo', 'rizado'];
export function enFemenino(make, n = 1) { const prev = ELLA; ELLA = 1 + (n % MELENAS.length); try { return make(); } finally { ELLA = prev; } }

export const SKINS = { clara: '#f7cda8', media: '#e0a274', morena: '#b3734a', oscura: '#7c4a34' };

// Cabeza en (0, 1.13, 0.02) con radio 0.33; manos a la altura 0.5
export function persona({
  name = 'persona', piel = SKINS.clara, pelo = '#6b4030', peinado = 'corto', ropa = '#3f7fcf', ropa2 = null, pantalon = '#3d4663', bota = '#5a3a2c', manga = 'larga', cinturon = null, guante = null,
  ojos = '#3a2a35', iris = null, falda = null, cara = true, gordo = 0, res = 84, ceja = null, estilo = 'dot', boca = 'sonrisa',
} = {}) {
  const s = new Sculpt(name, { rig: 'bipedo', res }); if (ELLA) { if (!['largo', 'coletas', 'mono', 'bob', 'rizado'].includes(peinado)) peinado = MELENAS[ELLA - 1]; if (gordo > 0.8) gordo = 0.8; if (ceja && /^#(e|f|d)/i.test(ceja) === false) ceja = null; }
  s.mat('piel', { color: piel, rough: 0.6, sss: 0.4 }).mat('pelo', { color: pelo, rough: 0.7 }).mat('ropa', { color: ropa, rough: 0.85 }).mat('ropa2', { color: ropa2 || dark(ropa, 0.09), rough: 0.85 }).mat('pantalon', { color: pantalon, rough: 0.9 }).mat('bota', { color: bota, rough: 0.6 }).mat('guante', { color: guante || piel, rough: 0.7 });
  s.bone('torso', 'root', [0, 0.46, 0]).bone('cabeza', 'torso', [0, 0.84, 0]);
  s.bones2('brazo', 'torso', [0.19, 0.74, 0]).bones2('codo', 'brazo', [0.29, 0.6, 0.02]).bones2('pierna', 'root', [0.1, 0.42, 0]).bones2('rodilla', 'pierna', [0.11, 0.23, 0.01]);
  const g = gordo * 0.09;
  s.soft('cuerpo', 0.06);
  s.limb([[0, 0.52, 0, 0.165 + g], [0, 0.7, 0, 0.15 + g * 0.6]], 'ropa', { bone: 'torso', flat: 0.86 }).ball([0, 0.43, 0], [0.172 + g, 0.115, 0.15 + g], 'pantalon', { bone: 'root', blend: 0.03 }).limb([[0, 0.74, 0, 0.08], [0, 0.9, 0, 0.08]], 'piel', { bone: 'cabeza', blend: 0.03 });
  s.limb([[0.1, 0.42, 0, 0.1], [0.11, 0.23, 0.01, 0.083], [0.112, 0.1, 0, 0.08]], 'pantalon', { bones: ['pierna.L', 'rodilla.L'], mirror: true, blend: 0.035 });
  s.ball([0.115, 0.065, 0.045], [0.088, 0.068, 0.135], 'bota', { bone: 'rodilla.L', mirror: true, blend: 0.025 }).limb([[0.112, 0.17, 0.0, 0.088], [0.113, 0.08, 0.0, 0.088]], 'bota', { bone: 'rodilla.L', mirror: true, blend: 0.02 });
  s.limb([[0.18, 0.74, 0, 0.078], [0.285, 0.6, 0.02, 0.066]], 'ropa', { bone: 'brazo.L', mirror: true, blend: 0.04 }).limb([[0.285, 0.6, 0.02, 0.064], [0.33, 0.49, 0.1, 0.058]], manga === 'larga' ? 'ropa' : 'piel', { bone: 'codo.L', mirror: true, blend: 0.03 });
  s.ball([0.345, 0.46, 0.13], 0.068, 'guante', { bone: 'codo.L', mirror: true, blend: 0.02 });
  s.hard().soft('cara', 0.05).ball([0, 1.13, 0.02], [0.335, 0.315, 0.31], 'piel', { bone: 'cabeza' }).ball([0, 1.0, 0.09], [0.24, 0.16, 0.22], 'piel', { bone: 'cabeza', blend: 0.1 }).ball([0.33, 1.08, 0.0], [0.05, 0.075, 0.05], 'piel', { bone: 'cabeza', mirror: true, blend: 0.02 }).hard();
  if (cinturon) s.set({ bone: 'torso' }).torus([0, 0.5, 0], 0.165 + g, 0.032, cinturon, { rot: [90, 0, 0], squash: 1.2 }).box([0, 0.5, 0.165 + g], [0.09, 0.075, 0.03], 'oro', { round: 0.012 });
  if (falda) s.lathe([0, 0, 0], [[0.13, 0.62], [0.2, 0.46], [0.34, 0.14], [0.31, 0.13], [0.16, 0.44]].reverse(), falda, { bone: 'torso' });
  s.set({ bone: 'cabeza' });
  if (cara) {
    s.eye([0.125, 1.1, 0.318], 0.056, { style: estilo, color: ojos, iris, dir: [0.26, 0, 1], tall: 1.5, mirror: true });
    if (boca === 'sonrisa') s.line([[0, 0.965, 0.333], [0.045, 0.967, 0.328], [0.078, 0.987, 0.315]], 0.01, '#8c3f42', { mirror: true });
    if (boca === 'recta') s.line([[0.06, 0.97, 0.325], [-0.06, 0.97, 0.325]], 0.01, '#7a3a3e');
    if (boca === 'colmillos') s.line([[0, 0.97, 0.333], [0.085, 0.975, 0.315]], 0.01, '#6b2430', { mirror: true }).cone([0.05, 0.968, 0.325], 0.014, 0.05, '#ffffff', { rot: [180, 0, 0], mirror: true, seg: 6 });
    s.ball([0.205, 1.0, 0.262], [0.045, 0.025, 0.02], shiftHex(piel, { light: -0.05, hue: -22, chroma: 1.5 }), { mirror: true });
    if (ELLA && estilo === 'dot') for (const [x, y, d] of [[0.176, 1.168, 0.03], [0.186, 1.142, 0.034]]) s.line([[x, y, 0.312], [x + d, y + 0.024, 0.296]], 0.009, ojos, { mirror: true });
    if (ceja !== false) s.line([[0.07, 1.215, 0.316], [0.18, 1.225, 0.285]], 0.013, ceja || dark(pelo, 0.02), { mirror: true });
  }
  hair(s, peinado);
  s.anchor('cabeza', [0, 1.4, 0], { bone: 'cabeza', size: 0.93, rot: [-4, 0, 0] }).anchor('cara', [0, 1.1, 0.29], { bone: 'cabeza', size: 0.86 }).anchor('cuello', [0, 0.8, 0], { bone: 'torso', size: 0.86 }).anchor('lomo', [0, 0.76, -0.12], { bone: 'torso', size: 1 }).anchor('mano', [-0.345, 0.46, 0.15], { bone: 'codo.R', size: 0.86, rot: [18, 0, 12] }).anchor('mano2', [0.345, 0.47, 0.2], { bone: 'codo.L', size: 0.72 });
  return s;
}

function hair(s, style) {
  if (!style || style === 'calvo') return s;
  const m = 'pelo', c = [0, 1.15, 0];
  s.soft('pelo', 0.045).set({ bone: 'cabeza' });
  const cap = (grow = 1) => s.ball([0, 1.17, -0.02], [0.36 * grow, 0.33 * grow, 0.345 * grow], m).cut('ball', { at: [0, 1.0, 0.33], size: [0.31, 0.255, 0.33], blend: 0.03 }, m).cut('box', { at: [0, 0.72, 0.1], size: [1, 0.44, 1], round: 0.02 }, m);
  if (style === 'corto') { cap(); for (const [x, y] of [[-0.17, 1.3], [-0.03, 1.31], [0.12, 1.3]]) s.limb([[x, y + 0.05, 0.2, 0.09], [x + 0.06, y - 0.07, 0.3, 0.03]], m); }
  if (style === 'largo') { cap(1.02); s.limb([[0, 1.1, -0.2, 0.24], [0, 0.72, -0.2, 0.2], [0, 0.52, -0.18, 0.09]], m).limb([[0.27, 1.16, 0.06, 0.1], [0.3, 0.88, 0.08, 0.08], [0.27, 0.68, 0.1, 0.03]], m, { mirror: true }); for (const x of [-0.14, 0.02]) s.limb([[x, 1.38, 0.18, 0.09], [x + (x < 0 ? -0.06 : 0.12), 1.23, 0.29, 0.035]], m); }
  if (style === 'coletas') { cap(1.01); s.limb([[0.32, 1.22, -0.06, 0.09], [0.46, 1.1, -0.06, 0.12], [0.5, 0.86, -0.02, 0.09], [0.46, 0.7, 0.02, 0.02]], m, { mirror: true }).limb([[-0.02, 1.38, 0.2, 0.1], [0.1, 1.24, 0.29, 0.03]], m, { mirror: true }); }
  if (style === 'mono') { cap(1.01); s.ball([0, 1.5, -0.12], [0.15, 0.14, 0.15], m).limb([[-0.02, 1.38, 0.2, 0.09], [0.14, 1.25, 0.27, 0.03]], m, { mirror: true }); }
  if (style === 'picos') { cap(); [[0, 1.42, 0.05, 0, 1.72, 0.06], [0.17, 1.38, 0, 0.36, 1.62, -0.02], [-0.17, 1.38, 0, -0.36, 1.62, -0.02], [0.27, 1.24, -0.04, 0.5, 1.36, -0.08], [-0.27, 1.24, -0.04, -0.5, 1.36, -0.08], [0, 1.34, -0.2, 0.04, 1.54, -0.42], [0.14, 1.2, -0.26, 0.28, 1.26, -0.5], [-0.14, 1.2, -0.26, -0.28, 1.26, -0.5], [-0.1, 1.36, 0.2, -0.2, 1.2, 0.34], [0.05, 1.37, 0.2, 0.1, 1.21, 0.35]].forEach(([a, b, d, e, f, g]) => s.limb([[a, b, d, 0.12], [e, f, g, 0.008]], m)); }
  if (style === 'rizado') { s.ball(c, [0.34, 0.33, 0.33], m); for (let i = 0; i < 34; i++) { const y = 1 - (2 * (i + 0.5)) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4, z = Math.cos(a) * r; if (z > 0.25 && y < 0.42) continue; if (y < -0.55) continue; s.ball([Math.sin(a) * r * 0.36, 1.18 + y * 0.35, z * 0.35], 0.105, m, { blend: 0.02 }); } s.cut('ball', { at: [0, 1.02, 0.33], size: [0.29, 0.24, 0.3], blend: 0.03 }, m); }
  if (style === 'punk') { s.ball([0, 1.16, -0.03], [0.342, 0.32, 0.325], m).cut('ball', { at: [0, 1.02, 0.31], size: [0.32, 0.29, 0.34], blend: 0.02 }, m).cut('box', { at: [0, 0.7, 0], size: [1, 0.6, 1], round: 0.02 }, m); for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.4; s.limb([[0, 1.15 + Math.cos(a) * 0.31, -Math.sin(a) * 0.31, 0.075], [0, 1.15 + Math.cos(a) * 0.62, -Math.sin(a) * 0.6, 0.02]], m); } }
  if (style === 'bob') { cap(1.05); s.limb([[0.28, 1.14, 0.02, 0.11], [0.3, 0.94, 0.05, 0.1]], m, { mirror: true }).limb([[0, 1.08, -0.18, 0.24], [0, 0.96, -0.16, 0.2]], m).box([0, 1.31, 0.25], [0.42, 0.13, 0.14], m, { round: 0.05, rot: [-12, 0, 0] }); }
  return s.hard();
}

// Un parche o unas gafas de sol ocultan los ojos
export function cover(s, item) { const hide = (item.extra || {}).tapa; if (hide) s.eyes = s.eyes.filter((e) => !hide.includes(e.at[0] < 0 ? 'R' : 'L')); return s; }
// Pone una figura en un punto de enganche
export function attach(s, item, where = 'mano', o = {}) {
  if (ELLA && where === 'cara' && /^(bigote|barba)/.test(item.name || '')) return s;
  const a = s.anchors[where] || s.anchors.cabeza || { at: [0, 1, 0], bone: 'root', size: 1, rot: [0, 0, 0] };
  cover(s, item);
  const z = a.size ?? 1, k = Array.isArray(o.scale) ? o.scale.map((v) => v * z) : (o.scale ?? 1) * z, r = a.rot || [0, 0, 0], q = o.rot || [0, 0, 0], d = o.move || [0, 0, 0];
  return s.use(item, { at: [a.at[0] + d[0], a.at[1] + d[1], a.at[2] + d[2]], rot: [r[0] + q[0], r[1] + q[1], r[2] + q[2]], scale: k, bone: a.bone, slot: where });
}
const W = items.wear;
const hold = (s, item, scale = 0.72, o = {}) => attach(s, item, 'mano', { scale, ...o });

// Túnica hasta los pies
function robe(s, color, trim = '#e9b13c') {
  s.mat('tunica', { color, rough: 0.9 });
  s.lathe([0, 0, 0], [[0, 0.0], [0.29, 0.0], [0.31, 0.04], [0.24, 0.34], [0.175, 0.62], [0.17, 0.74], [0, 0.8]], 'tunica', { bone: 'torso', squash: 0.92 }).torus([0, 0.04, 0], 0.3, 0.024, trim, { rot: [90, 0, 0], bone: 'torso', squash: 1 }).torus([0, 0.52, 0], 0.2, 0.026, trim, { rot: [90, 0, 0], bone: 'torso' });
  s.tube([[0.3, 0.59, 0.03, 0.06], [0.335, 0.5, 0.1, 0.095]], 'tunica', { bone: 'codo.L', mirror: true, smooth: false });
  return s;
}

export function caballero({ color = '#3f6fc9', metal = '#b9c3d0', color2 } = {}) {
  const s = persona({ name: 'caballero', ropa: color, pantalon: '#4a5163', bota: '#8b95a5', guante: '#8b95a5', peinado: 'calvo', cinturon: '#5a3a2c', cara: false });
  s.mat('acero', { color: metal, metal: 1, rough: 0.28 }).set({ bone: 'torso' });
  s.lathe([0, 0, 0], [[0.15, 0.5], [0.2, 0.54], [0.215, 0.68], [0.15, 0.8], [0.1, 0.81]], 'acero', { squash: 0.92 }).ball([0.21, 0.76, 0], [0.12, 0.09, 0.115], 'acero', { bone: 'brazo.L', mirror: true });
  s.cyl([0.112, 0.17, 0.01], 0.098, 0.16, 'acero', { bone: 'rodilla.L', mirror: true, r2: 0.105 }).extrude([0, 0.36, 0.13], [[-0.1, 0.1], [0.1, 0.1], [0.12, -0.13], [0, -0.17], [-0.12, -0.13]], 0.03, 'ropa', { bone: 'torso' });
  attach(s, W.yelmo({ color: metal, color2: color2 || '#d8403a' }), 'cabeza', { move: [0, -0.15, 0.0] });
  hold(s, items.espada()); return attach(s, items.escudo({ color }), 'mano2', { scale: 0.62, rot: [0, 18, 0], move: [0.03, 0.03, 0.06] });
}
export function guerrero({ color = '#b5413c' } = {}) {
  const s = persona({ name: 'guerrero', ropa: color, pantalon: '#6a4a38', pelo: '#4a2f2a', peinado: 'picos', cinturon: '#5a3a2c', guante: '#6a432f', manga: 'corta', boca: 'recta' });
  s.set({ bone: 'brazo.L' }).ball([0.21, 0.77, 0], [0.12, 0.08, 0.11], { color: '#a9b2bf', metal: 1, rough: 0.35 }, { mirror: true });
  attach(s, W.capa({ color: '#7a2a35' }), 'lomo'); return hold(s, items.espada({ empunadura: '#7a2a35' }), 0.82);
}
export function mago({ color = '#5a45ae', luz = '#58d6e8' } = {}) {
  const s = robe(persona({ name: 'mago', ropa: color, peinado: 'calvo', ceja: '#efe9df', piel: SKINS.clara }), color);
  attach(s, W.barba(), 'cara', { move: [0, 0.03, 0.0], scale: 1.05 }); attach(s, W.mago({ color }), 'cabeza', { move: [0, -0.09, 0] });
  return hold(s, items.baston({ color: luz }), 0.86, { rot: [-12, 0, -8] });
}
export function bruja({ color = '#3c2f4d', pelo = '#e8743c' } = {}) {
  const s = robe(persona({ name: 'bruja', ropa: color, pelo, peinado: 'largo', iris: '#7fd35c' }), color, '#8f5fc4');
  attach(s, W.bruja({ color }), 'cabeza', { move: [0, -0.06, -0.01], scale: 1.06 }); return hold(s, items.varita({ color: '#9cf06a' }), 0.8);
}
export function arquero({ color = '#4c8a4a' } = {}) {
  const s = persona({ name: 'arquero', ropa: color, pantalon: '#6a5138', pelo: '#e0b050', peinado: 'corto', cinturon: '#5a3a2c' });
  elfEars(s); attach(s, W.capa({ color: dark(color, 0.08) }), 'lomo');
  s.set({ bone: 'torso' }).tube([[-0.1, 0.5, -0.17, 0.06], [0.1, 0.84, -0.19, 0.065]], '#7a4c2c'); for (const d of [-0.03, 0.02, 0.05]) s.leaf([0.1 + d, 0.84, -0.19], 0.18, 0.06, '#e2455a', { rot: [0, 0, -16] });
  return hold(s, items.arco(), 0.72, { rot: [0, -90, 0] });
}
function elfEars(s, mat = 'piel') { return s.set({ bone: 'cabeza' }).leaf([0.31, 1.07, 0.0], 0.26, 0.12, mat, { rot: [-10, 0, -72], thick: 0.035, mirror: true, bend: 12 }); }
export function elfo(o = {}) { const s = arquero(o); s.name = 'elfo'; return s; }
export function ninja({ color = '#2f3350', banda = '#d8403a' } = {}) {
  const s = persona({ name: 'ninja', ropa: color, pantalon: color, bota: '#22243a', guante: '#22243a', peinado: 'calvo', cinturon: banda, boca: 'no', ceja: false });
  s.mat('tela', { color, rough: 0.95 }).soft('capucha', 0.03).set({ bone: 'cabeza' }).ball([0, 1.13, 0.01], [0.365, 0.345, 0.34], 'tela').cut('box', { at: [0, 1.115, 0.36], size: [0.5, 0.17, 0.34], round: 0.06 }, 'tela').hard();
  s.torus([0, 1.24, 0.01], 0.345, 0.034, banda, { rot: [84, 0, 0] }).leaf([-0.05, 1.23, -0.32], 0.36, 0.09, banda, { rot: [-120, 24, 0], bend: 30 }).leaf([0.05, 1.23, -0.32], 0.3, 0.09, banda, { rot: [-140, -18, 0], bend: 30 });
  return hold(s, items.daga(), 0.95);
}
export function samurai({ color = '#a8323c' } = {}) {
  const s = persona({ name: 'samurái', ropa: color, pantalon: '#2f3350', pelo: '#26222e', peinado: 'mono', cinturon: '#2f3350', boca: 'recta' });
  s.set({ bone: 'torso' }); for (const y of [0.78, 0.7, 0.62]) s.box([0.235 + (0.78 - y) * 0.2, y, 0], [0.17, 0.07, 0.24], { color: dark(color, 0.05), rough: 0.4 }, { rot: [0, 0, -18], bone: 'brazo.L', mirror: true, round: 0.02 });
  s.lathe([0, 0, 0], [[0.14, 0.52], [0.21, 0.42], [0.27, 0.26], [0.24, 0.26], [0.16, 0.44]].reverse(), { color, color2: '#e9b13c', pattern: 'stripes', axis: 'y', scale: 14, amount: 0.25, wobble: 0 });
  return hold(s, items.espada({ color: '#e3e8ee', color2: '#4a3a2c', empunadura: '#26222e' }), 0.86);
}
export function pirata({ color = '#a83a3a' } = {}) {
  const s = persona({ name: 'pirata', ropa: '#f0e7d6', ropa2: color, pantalon: '#3d3a52', pelo: '#3c2a2a', peinado: 'largo', cinturon: '#5a3a2c', piel: SKINS.media });
  s.set({ bone: 'torso' }).lathe([0, 0, 0], [[0.16, 0.8], [0.195, 0.7], [0.2, 0.5], [0.27, 0.3], [0.24, 0.3], [0.17, 0.5]].reverse(), { color, rough: 0.85 }).box([0, 0.6, 0.19], [0.12, 0.42, 0.04], '#f0e7d6', { round: 0.02 });
  attach(s, W.pirata(), 'cabeza', { move: [0, -0.09, 0], scale: 1.05 }); attach(s, W.parche(), 'cara'); return hold(s, items.espada({ empunadura: '#5a3a2c' }), 0.7);
}
export function vikingo({ color = '#7a5a3c' } = {}) {
  const s = persona({ name: 'vikingo', ropa: color, pantalon: '#4d4a5c', peinado: 'largo', pelo: '#d98a3a', cinturon: '#3f2c26', gordo: 0.5, guante: '#5a3a2c' });
  s.set({ bone: 'torso' }).soft('pieles', 0.04); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.ball([Math.sin(a) * 0.19, 0.78, Math.cos(a) * 0.16], [0.085, 0.07, 0.085], '#d9cbb4'); } s.hard();
  attach(s, W.barba({ color: '#d98a3a' }), 'cara', { move: [0, 0.03, 0] }); attach(s, W.vikingo(), 'cabeza', { move: [0, -0.12, 0] }); return hold(s, items.hacha(), 0.72);
}
export function vaquero({ color = '#c0603a' } = {}) {
  const s = persona({ name: 'vaquero', ropa: color, pantalon: '#40567f', bota: '#6a432f', cinturon: '#5a3a2c', piel: SKINS.media });
  s.set({ bone: 'torso' }).lathe([0, 0, 0], [[0.13, 0.8], [0.175, 0.72], [0.185, 0.52], [0.165, 0.52], [0.15, 0.7]].reverse(), '#7a4c2c').torus([0, 0.81, 0], 0.13, 0.05, '#d8403a', { rot: [90, 0, 0] });
  return attach(s, W.vaquero(), 'cabeza', { move: [0, -0.1, 0], scale: 1.1 });
}
export function astronauta({ color = '#eef0f4', color2 = '#e8674a' } = {}) {
  const s = persona({ name: 'astronauta', ropa: color, pantalon: color, bota: '#8b95a5', guante: color2, gordo: 0.7 });
  s.set({ bone: 'torso' }).box([0, 0.62, 0.21], [0.22, 0.16, 0.06], '#8b95a5', { round: 0.02 }).ball([-0.055, 0.64, 0.245], 0.024, { color: '#e2455a', emit: 1 }).ball([0.01, 0.64, 0.245], 0.024, { color: '#58e08a', emit: 1 }).box([0.06, 0.6, 0.243], [0.05, 0.06, 0.02], { color: '#7ce0ff', emit: 0.8 }).box([0, 0.66, -0.24], [0.38, 0.44, 0.18], '#c3ccd8', { round: 0.06 });
  s.torus([0.235, 0.67, 0.01], 0.074, 0.018, color2, { rot: [0, 90, -52], bone: 'brazo.L', mirror: true });
  return attach(s, W.astronauta({ color }), 'cabeza', { move: [0, 0.08, 0] });
}
export function robot({ color = '#58a6c8', color2 = '#f7c845' } = {}) {
  const s = new Sculpt('robot', { rig: 'bipedo' });
  s.mat('chapa', { color, rough: 0.32 }).mat('acero', { color: '#9aa4b2', metal: 1, rough: 0.35 }).mat('luz', { color: '#7cf0ff', emit: 1.8 }).mat('acento', { color: color2, rough: 0.35 });
  s.bone('torso', 'root', [0, 0.46, 0]).bone('cabeza', 'torso', [0, 0.86, 0]).bones2('brazo', 'torso', [0.27, 0.74, 0]).bones2('codo', 'brazo', [0.36, 0.56, 0.02]).bones2('pierna', 'root', [0.12, 0.38, 0]).bones2('rodilla', 'pierna', [0.12, 0.22, 0]);
  s.box([0, 0.62, 0], [0.48, 0.46, 0.36], 'chapa', { round: 0.08, bone: 'torso' }).box([0, 0.64, 0.17], [0.3, 0.22, 0.05], '#2b3348', { round: 0.03, bone: 'torso' }).tube([[-0.11, 0.62, 0.2, 0.011], [-0.05, 0.62, 0.2, 0.011], [-0.02, 0.7, 0.2, 0.011], [0.02, 0.58, 0.2, 0.011], [0.05, 0.64, 0.2, 0.011], [0.11, 0.64, 0.2, 0.011]], { color: '#6cf59a', emit: 1.8 }, { bone: 'torso', smooth: false, seg: 5 });
  s.cyl([0, 0.88, 0], 0.08, 0.1, 'acero', { bone: 'torso' }).box([0, 1.15, 0], [0.66, 0.48, 0.5], 'chapa', { round: 0.12, bone: 'cabeza' }).box([0, 1.13, 0.235], [0.52, 0.3, 0.05], '#232a3d', { round: 0.08, bone: 'cabeza' }).cyl([0.35, 1.14, 0], 0.09, 0.07, 'acento', { rot: [0, 0, 90], bone: 'cabeza', mirror: true });
  s.cyl([0, 1.44, 0], 0.018, 0.13, 'acero', { bone: 'cabeza' }).ball([0, 1.53, 0], 0.055, { color: '#ff6a5c', emit: 1.6 }, { bone: 'cabeza' });
  s.set({ bone: 'cabeza' }).eye([0.12, 1.16, 0.265], 0.06, { style: 'glow', color: '#7cf0ff', tall: 1.25, mirror: true }).line([[0.07, 1.035, 0.268], [-0.07, 1.035, 0.268]], 0.014, { color: '#7cf0ff', emit: 1.8 });
  s.ball([0.29, 0.74, 0], 0.085, 'acento', { bone: 'brazo.L', mirror: true }).tube([[0.3, 0.72, 0, 0.045], [0.36, 0.56, 0.02, 0.045]], 'acero', { bone: 'brazo.L', mirror: true, smooth: false }).tube([[0.36, 0.56, 0.02, 0.07], [0.38, 0.44, 0.1, 0.085]], 'chapa', { bone: 'codo.L', mirror: true, smooth: false }).ball([0.385, 0.41, 0.125], 0.08, 'acento', { bone: 'codo.L', mirror: true });
  s.cyl([0.12, 0.3, 0], 0.05, 0.24, 'acero', { bone: 'pierna.L', mirror: true }).box([0.12, 0.085, 0.04], [0.19, 0.17, 0.3], 'chapa', { round: 0.05, bone: 'rodilla.L', mirror: true });
  return s.anchor('cabeza', [0, 1.4, 0], { bone: 'cabeza', size: 0.95 }).anchor('cara', [0, 1.16, 0.25], { bone: 'cabeza', size: 0.95 }).anchor('cuello', [0, 0.88, 0], { bone: 'torso', size: 0.9 }).anchor('mano', [-0.385, 0.42, 0.15], { bone: 'codo.R', size: 0.86 }).anchor('mano2', [0.385, 0.42, 0.2], { bone: 'codo.L', size: 0.7 }).anchor('lomo', [0, 0.78, -0.2], { bone: 'torso', size: 1.1 });
}
export function esqueleto({ color = '#efe6d2' } = {}) {
  const s = new Sculpt('esqueleto', { rig: 'bipedo', res: 80 });
  s.mat('hueso', { color, rough: 0.6 }).mat('hueco', '#33263a');
  s.bone('torso', 'root', [0, 0.46, 0]).bone('cabeza', 'torso', [0, 0.84, 0]).bones2('brazo', 'torso', [0.19, 0.74, 0]).bones2('codo', 'brazo', [0.29, 0.6, 0.02]).bones2('pierna', 'root', [0.1, 0.42, 0]).bones2('rodilla', 'pierna', [0.11, 0.23, 0.01]);
  s.soft('craneo', 0.06).set({ bone: 'cabeza' }).ball([0, 1.16, 0], [0.33, 0.31, 0.32], 'hueso').box([0, 0.91, 0.09], [0.34, 0.19, 0.28], 'hueso', { round: 0.06 }).cut('ball', { at: [0.13, 1.1, 0.29], size: [0.1, 0.12, 0.14], mirror: true, blend: 0.025 }, 'hueco').cut('poly', { at: [0, 0.99, 0.3], outline: [[-0.045, -0.04], [0.045, -0.04], [0, 0.05]], depth: 0.2, round: 0.01, blend: 0.01 }, 'hueco');
  for (const x of [-0.09, -0.03, 0.03, 0.09]) s.cut('box', { at: [x, 0.86, 0.23], size: [0.014, 0.12, 0.1], round: 0.003, blend: 0.004 }, 'hueco');
  s.hard().set({ bone: 'torso' }).cyl([0, 0.6, 0], 0.035, 0.42, 'hueso'); for (const [y, r] of [[0.75, 0.15], [0.68, 0.16], [0.61, 0.14]]) s.torus([0, y, 0], r, 0.026, 'hueso', { rot: [90, 0, 0], squash: 1 });
  s.box([0, 0.43, 0], [0.24, 0.09, 0.14], 'hueso', { round: 0.04 }).tube([[0.02, 0.79, 0.02, 0.028], [0.2, 0.76, 0, 0.034]], 'hueso', { mirror: true });
  s.tube([[0.2, 0.75, 0, 0.04], [0.245, 0.67, 0.01, 0.024], [0.29, 0.6, 0.02, 0.038]], 'hueso', { bone: 'brazo.L', mirror: true }).tube([[0.29, 0.6, 0.02, 0.034], [0.32, 0.54, 0.06, 0.022], [0.34, 0.48, 0.11, 0.032]], 'hueso', { bone: 'codo.L', mirror: true }).ball([0.35, 0.45, 0.13], 0.055, 'hueso', { bone: 'codo.L', mirror: true });
  s.tube([[0.1, 0.41, 0, 0.045], [0.105, 0.32, 0, 0.027], [0.11, 0.23, 0.01, 0.042]], 'hueso', { bone: 'pierna.L', mirror: true }).tube([[0.11, 0.23, 0.01, 0.038], [0.112, 0.13, 0, 0.025], [0.112, 0.05, 0, 0.035]], 'hueso', { bone: 'rodilla.L', mirror: true }).ball([0.115, 0.035, 0.05], [0.055, 0.035, 0.1], 'hueso', { bone: 'rodilla.L', mirror: true });
  s.set({ bone: 'cabeza' }).eye([0.13, 1.1, 0.24], 0.034, { style: 'glow', color: '#ff7a5c', tall: 1, mirror: true });
  s.anchor('cabeza', [0, 1.43, 0], { bone: 'cabeza', size: 0.93 }).anchor('cara', [0, 1.1, 0.29], { bone: 'cabeza', size: 0.86 }).anchor('cuello', [0, 0.8, 0], { bone: 'torso', size: 0.7 }).anchor('mano', [-0.35, 0.45, 0.15], { bone: 'codo.R', size: 0.86, rot: [18, 0, 12] }).anchor('mano2', [0.35, 0.46, 0.2], { bone: 'codo.L', size: 0.72 }).anchor('lomo', [0, 0.76, -0.12], { bone: 'torso' });
  return hold(s, items.espada({ color: '#a9a294', color2: '#7d7468', empunadura: '#4a3b35' }), 0.76);
}
export function zombi({ color = '#7fae6a' } = {}) {
  const s = persona({ name: 'zombi', piel: color, pelo: '#3d4436', peinado: 'corto', ropa: '#5f6f86', pantalon: '#4d4456', bota: '#3a3036', manga: 'corta', estilo: 'big', iris: '#d8403a', boca: 'recta' });
  s.eyes.forEach((e) => { e.white = '#f4efc4'; });
  return s.set({ bone: 'cabeza' }).line([[0.1, 1.3, 0.24], [0.22, 1.18, 0.26]], 0.014, '#8c3f42').box([-0.03, 0.952, 0.333], [0.035, 0.03, 0.02], '#f4efe2', { round: 0.004 });
}
export function vampiro({ color = '#2f2838' } = {}) {
  const s = persona({ name: 'vampiro', piel: '#e8dfe6', pelo: '#221d2b', peinado: 'corto', ropa: '#f3eee6', pantalon: color, bota: '#221d2b', iris: '#e2354a', boca: 'colmillos' });
  s.set({ bone: 'torso' }).lathe([0, 0, 0], [[0.15, 0.78], [0.18, 0.7], [0.185, 0.48], [0.165, 0.48], [0.15, 0.7]].reverse(), '#a8233f');
  const c = W.capa({ color, color2: '#a8233f' }); attach(s, c, 'lomo', { scale: 1.08 });
  s.extrude([0.12, 0.82, -0.08], [[0, 0], [0.18, 0.04], [0.16, 0.3], [0.02, 0.14]], 0.03, '#a8233f', { rot: [0, 26, 0], mirror: true });
  return attach(s, W.pajarita({ color: '#a8233f' }), 'cuello', { move: [0, 0, -0.03], scale: 0.9 });
}
export function goblin({ color = '#7cb04a' } = {}) {
  const s = persona({ name: 'duende', piel: color, peinado: 'calvo', ropa: '#7a5138', pantalon: '#5d4636', bota: '#4a3428', manga: 'corta', estilo: 'slit', iris: '#f7d23f', cinturon: '#3f2c26', boca: 'colmillos', ceja: dark(color, 0.12) });
  s.set({ bone: 'cabeza' }).leaf([0.3, 1.1, 0], 0.42, 0.2, 'piel', { rot: [-8, 0, -84], thick: 0.04, mirror: true, bend: 14 }).ball([0, 1.04, 0.36], [0.05, 0.06, 0.09], 'piel');
  return hold(s, items.daga(), 0.86);
}
export function orco({ color = '#5f8f52' } = {}) {
  const s = persona({ name: 'orco', piel: color, peinado: 'mono', pelo: '#2d2733', ropa: '#6a4a38', pantalon: '#4a3c44', bota: '#3f2c26', gordo: 1.1, manga: 'corta', iris: '#d8403a', cinturon: '#3f2c26', boca: 'recta' });
  s.set({ bone: 'cabeza' }).cone([0.09, 0.955, 0.31], 0.03, 0.11, '#f7f0dc', { mirror: true }).leaf([0.31, 1.08, 0], 0.22, 0.13, 'piel', { rot: [0, 0, -70], thick: 0.04, mirror: true });
  s.ball([0.22, 0.78, 0], [0.13, 0.1, 0.13], { color: '#8b95a5', metal: 1, rough: 0.4 }, { bone: 'brazo.L', mirror: true }).cone([0.26, 0.85, 0], 0.035, 0.1, '#efe6d2', { rot: [0, 0, -30], bone: 'brazo.L', mirror: true });
  return hold(s, items.hacha({ color: '#8f97a3' }), 0.84);
}
export function rey({ color = '#a8324a' } = {}) {
  const s = robe(persona({ name: 'rey', ropa: color, pelo: '#d9d2c6', peinado: 'corto', gordo: 0.6 }), color, '#f0b63a');
  attach(s, W.capa({ color: '#6b2140' }), 'lomo', { scale: 1.08 }); s.set({ bone: 'torso' }).soft('armino', 0.03); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.ball([Math.sin(a) * 0.17, 0.79, Math.cos(a) * 0.14], [0.075, 0.055, 0.075], '#fbf7ee'); } s.hard();
  attach(s, W.barba({ color: '#d9d2c6' }), 'cara', { move: [0, 0.03, 0], scale: 0.9 }); attach(s, W.corona(), 'cabeza', { move: [0, 0.0, 0] }); return hold(s, items.varita({ color: '#f0b63a' }), 0.82);
}
export function princesa({ color = '#ee7fb0', pelo = '#e8b650' } = {}) {
  const s = persona({ name: 'princesa', ropa: color, pelo, peinado: 'largo', falda: null, manga: 'corta', iris: '#4a8fd8', bota: '#fbf3e8' });
  s.mat('vestido', { color, rough: 0.7 }).set({ bone: 'torso' }).lathe([0, 0, 0], [[0, 0.05], [0.36, 0.05], [0.39, 0.09], [0.3, 0.3], [0.17, 0.5], [0.155, 0.62], [0, 0.64]], 'vestido').torus([0, 0.08, 0], 0.375, 0.026, '#fbf3e8', { rot: [90, 0, 0] }).torus([0, 0.52, 0], 0.17, 0.026, '#f0b63a', { rot: [90, 0, 0] }).ball([0.2, 0.74, 0], [0.1, 0.085, 0.1], 'vestido', { bone: 'brazo.L', mirror: true });
  s.gem([0, 0.77, 0.15], 0.032, 0.04, { base: 'gema', color: '#3ad0e8' }, { rot: [90, 0, 0] });
  return attach(s, W.corona(), 'cabeza', { move: [0, 0.03, 0], scale: 0.72 });
}
export function hada({ color = '#8fd86a', alas = '#c6f0ff' } = {}) {
  const s = persona({ name: 'hada', ropa: color, pelo: '#f08a5c', peinado: 'mono', pantalon: SKINS.clara, bota: color, manga: 'corta', iris: '#58c07a' });
  s.rig = 'flotante'; s.set({ bone: 'torso' }); for (let i = 0; i < 9; i++) s.leaf([Math.sin((i / 9) * TAU) * 0.12, 0.54, Math.cos((i / 9) * TAU) * 0.11], 0.28, 0.15, color, { rot: [148, (i / 9) * 360, 0], bend: -14, thick: 0.02 });
  s.bones2('ala', 'torso', [0.05, 0.7, -0.12]).mat('alita', { color: alas, glass: 0.6, rough: 0.08, emit: 0.3 });
  s.leaf([0.04, 0.7, -0.13], 0.62, 0.34, 'alita', { rot: [-16, -16, -46], bone: 'ala.L', mirror: true }).leaf([0.04, 0.66, -0.13], 0.44, 0.26, 'alita', { rot: [-16, -16, -108], bone: 'ala.L', mirror: true });
  return hold(s, items.varita(), 0.76);
}
export function angel() {
  const s = robe(persona({ name: 'ángel', ropa: '#fbf8f0', pelo: '#f0c860', peinado: 'rizado', iris: '#4a8fd8' }), '#fbf8f0');
  s.rig = 'flotante'; attach(s, W.alas(), 'lomo'); return attach(s, W.aureola(), 'cabeza', { move: [0, 0.12, 0] });
}
export function demonio({ color = '#d23c44' } = {}) {
  const s = persona({ name: 'demonio', piel: color, pelo: '#2a2030', peinado: 'picos', ropa: '#332a3c', pantalon: '#332a3c', bota: '#241d2b', manga: 'corta', estilo: 'dot', iris: '#ffd23f', boca: 'colmillos', cinturon: '#e9b13c' });
  attach(s, W.cuernos({ color: '#f2e2bd' }), 'cabeza', { move: [0, -0.05, 0.03], scale: 1.05 }); wingPair(s, { at: [0.06, 0.74, -0.13], span: 0.62, arm: '#7a2030', skin: '#a02c3a' });
  s.bone('cola1', 'torso', [0, 0.44, -0.12]).tube([[0, 0.44, -0.12, 0.035], [0.12, 0.3, -0.32, 0.03], [0.32, 0.36, -0.4, 0.024], [0.38, 0.52, -0.38, 0.018]], 'piel', { bone: 'cola1' }).extrude([0.385, 0.5, -0.38], [[-0.07, 0], [0.07, 0], [0, 0.13]], 0.04, 'piel', { bone: 'cola1', bevel: 0.01 });
  return s;
}
export function heroe({ color = '#2f62c4', color2 = '#d8403a' } = {}) {
  const s = persona({ name: 'superhéroe', ropa: color, pantalon: color, bota: color2, guante: color2, pelo: '#2a2030', peinado: 'corto', cinturon: '#f7c845' });
  s.set({ bone: 'torso' }).extrude([0, 0.68, 0.135], items.star(5, 0.085, 0.48), 0.04, '#f7c845', { bevel: 0.01 }); attach(s, W.capa({ color: color2 }), 'lomo', { scale: 1.08 }); return attach(s, W.mascara({ color: color2 }), 'cara', { scale: 0.96, move: [0, 0.01, -0.015] });
}
export function chef() { const s = persona({ name: 'chef', ropa: '#fbf8f1', pantalon: '#5d6472', bota: '#2f2b3a', pelo: '#4a2f2a' }); s.set({ bone: 'torso' }).ball([0.045, 0.68, 0.14], 0.016, '#2f2b3a', { mirror: true }).ball([0.045, 0.6, 0.145], 0.016, '#2f2b3a', { mirror: true }); attach(s, W.bufanda({ color: '#d8403a', color2: '#d8403a' }), 'cuello', { scale: 0.62 }); return attach(s, W.chef(), 'cabeza', { move: [0, -0.05, -0.02], scale: 1.05 }); }
export function santa() { const s = persona({ name: 'Papá Noel', ropa: '#d23c3c', pantalon: '#d23c3c', bota: '#2f2b3a', guante: '#2f2b3a', peinado: 'calvo', gordo: 1.5, cinturon: '#2f2b3a', ceja: '#fbf6ea' }); s.set({ bone: 'torso' }).torus([0, 0.8, 0], 0.13, 0.05, '#fbf6ea', { rot: [90, 0, 0] }); attach(s, W.barba({ color: '#fbf6ea' }), 'cara', { move: [0, 0.03, 0], scale: 1.05 }); attach(s, W.navidad(), 'cabeza', { move: [0, -0.1, 0], scale: 1.12 }); return hold(s, items.regalo({ color: '#4ca866' }), 0.42, { rot: [-18, 0, -12], move: [0, -0.08, 0.1] }); }
export function granjero({ color = '#4b74b8' } = {}) { const s = persona({ name: 'granjero', ropa: '#d8624a', pantalon: color, bota: '#6a432f', piel: SKINS.media }); s.set({ bone: 'torso' }).box([0, 0.6, 0.125], [0.22, 0.22, 0.06], color, { round: 0.02 }).tube([[0.09, 0.7, 0.14, 0.02], [0.12, 0.8, 0.05, 0.02], [0.1, 0.74, -0.12, 0.02]], color, { mirror: true }).ball([0.09, 0.69, 0.165], 0.018, 'oro', { mirror: true }); return attach(s, W.paja(), 'cabeza', { move: [0, -0.09, 0], scale: 1.12 }); }
export function payaso() { const s = persona({ name: 'payaso', piel: '#fbf1ea', pelo: '#f2703c', peinado: 'rizado', ropa: '#f7c845', pantalon: '#5b78e0', bota: '#d8403a', guante: '#ffffff', gordo: 0.4 }); attach(s, W.nariz(), 'cara'); attach(s, W.pajarita({ color: '#d8403a' }), 'cuello', { scale: 1.1 }); s.set({ bone: 'torso' }); for (const y of [0.66, 0.54]) s.ball([0, y, 0.19], 0.036, '#d8403a'); return attach(s, W.chistera({ color: '#7e58d3', cinta: '#f7c845' }), 'cabeza', { scale: 0.55, move: [0.08, 0.05, 0], rot: [0, 0, -14] }); }
export function futbolista({ color = '#3a8fd8' } = {}) { const s = persona({ name: 'futbolista', ropa: color, pantalon: '#f7f3ea', bota: '#2f2b3a', manga: 'corta', peinado: 'corto', piel: SKINS.morena, pelo: '#2a2030' }); s.set({ bone: 'torso' }).box([0, 0.64, 0.145], [0.1, 0.12, 0.02], '#f7f3ea', { round: 0.02 }); return s.use(items.balon(), { at: [0.34, 0, 0.32], scale: 0.42, slot: 'mano' }); }
export function musico({ color = '#7e58d3' } = {}) { const s = persona({ name: 'músico', ropa: color, pantalon: '#2f2b3a', peinado: 'punk', pelo: '#e8479f', bota: '#2f2b3a' }); return s.use(items.guitarra({ color: '#e2455a' }), { at: [-0.13, 0.42, 0.25], rot: [0, 6, -62], scale: 0.56, bone: 'torso' }); }
export function alien({ color = '#86cf5a' } = {}) {
  const s = new Sculpt('alienígena', { rig: 'bipedo', res: 80 });
  s.mat('piel', { color, rough: 0.35, sss: 0.5 }).bone('torso', 'root', [0, 0.4, 0]).bone('cabeza', 'torso', [0, 0.74, 0]).bones2('brazo', 'torso', [0.13, 0.66, 0]).bones2('pierna', 'root', [0.08, 0.32, 0]);
  s.soft('c', 0.07).limb([[0, 0.4, 0, 0.14], [0, 0.64, 0, 0.11]], 'piel', { bone: 'torso' }).ball([0, 1.12, 0.02], [0.42, 0.34, 0.35], 'piel', { bone: 'cabeza' }).ball([0, 0.9, 0.06], [0.2, 0.18, 0.2], 'piel', { bone: 'cabeza', blend: 0.14 }).limb([[0.12, 0.65, 0, 0.055], [0.26, 0.5, 0.04, 0.045], [0.32, 0.4, 0.12, 0.05]], 'piel', { bone: 'brazo.L', mirror: true, blend: 0.04 }).limb([[0.08, 0.34, 0, 0.075], [0.1, 0.08, 0, 0.055]], 'piel', { bone: 'pierna.L', mirror: true, blend: 0.04 }).ball([0.11, 0.05, 0.05], [0.075, 0.05, 0.12], 'piel', { bone: 'pierna.L', mirror: true, blend: 0.03 }).hard();
  s.set({ bone: 'cabeza' }).eye([0.165, 1.07, 0.3], 0.105, { style: 'dot', color: '#1d1830', dir: [0.42, -0.05, 1], tall: 1.35, mirror: true }).line([[0, 0.855, 0.25], [0.05, 0.858, 0.24]], 0.01, dark(color, 0.22), { mirror: true });
  s.anchor('cabeza', [0, 1.43, 0], { bone: 'cabeza', size: 1.05 }).anchor('cara', [0, 1.08, 0.34], { bone: 'cabeza', size: 1.05 }).anchor('cuello', [0, 0.72, 0], { bone: 'torso', size: 0.6 }).anchor('mano', [-0.32, 0.4, 0.14], { bone: 'brazo.R', size: 0.8 }).anchor('lomo', [0, 0.62, -0.12], { bone: 'torso', size: 0.8 });
  return attach(s, W.antenas({ color: '#ffe27a' }), 'cabeza', { scale: 0.95, move: [0, -0.03, 0] });
}
export function munecoNieve({ color = '#f6f8fc' } = {}) {
  const s = new Sculpt('muñeco de nieve', { rig: 'gota', res: 70 });
  s.mat('nieve', { color, rough: 0.9, sss: 0.9 }).soft('c', 0.04).ball([0, 0.36, 0], [0.42, 0.38, 0.42], 'nieve').ball([0, 0.86, 0], 0.29, 'nieve').ball([0, 1.24, 0], 0.235, 'nieve').hard();
  s.cone([0, 1.23, 0.21], 0.05, 0.24, '#f0852d', { rot: [90, 0, 0] }).eye([0.09, 1.3, 0.2], 0.036, { tall: 1.1, mirror: true, dir: [0.3, 0.1, 1] }); for (let i = -2; i <= 2; i++) s.ball([i * 0.045, 1.13 + Math.abs(i) * 0.013, 0.215 - Math.abs(i) * 0.012], 0.016, '#2f2b3a');
  for (const y of [0.98, 0.86, 0.74]) s.ball([0, y, 0.285], 0.03, '#2f2b3a'); s.tube([[0.25, 0.92, 0, 0.022], [0.46, 1.04, 0.03, 0.018], [0.6, 1.16, 0.03, 0.01]], '#6a432f', { mirror: true }).tube([[0.48, 1.06, 0.03, 0.013], [0.6, 1.04, 0.05, 0.008]], '#6a432f', { mirror: true });
  s.anchor('cabeza', [0, 1.45, 0], { size: 0.68 }).anchor('cara', [0, 1.28, 0.22], { size: 0.62 }).anchor('cuello', [0, 1.06, 0], { size: 1.02 }).anchor('mano', [0.6, 1.14, 0.04], { size: 0.8 });
  attach(s, W.chistera(), 'cabeza', { move: [0, -0.02, 0] }); return attach(s, W.bufanda(), 'cuello');
}
export { pale, hold, robe, elfEars };
