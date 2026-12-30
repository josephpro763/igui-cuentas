// Más mamíferos (razas de perro y de gato, campo, sabana, bosque) y dinosaurios.
import { Sculpt } from '../sculpt/sculpt.js';
import { TAU } from '../core/math.js';
import { beast, catLikeFace, pointyEars, dark, pale, wingPair, tigre, elefante } from './creatures.js';
import { upright, smile } from './animals.js';

const NOSE = '#2d1f28', CREMA = '#fbf1de', NEGRO = '#2e2a33', DIENTE = '#fffbe8';
const hair = (color, scale = 1.3, k = 0.08) => ({ color, color2: dark(color, k), pattern: 'fur', scale, rough: 0.95 });
const spotty = (color, color2, scale = 4, amount = 0.42) => ({ color, color2, pattern: 'spots', scale, amount, rough: 0.85 });
const head = (s) => s.set({ bone: 'cabeza', group: 'cuerpo' });
const nose = (s, [x, y, z], w = 0.06, color = NOSE) => s.ball([x, y, z], [w, w * 0.76, w * 0.7], color);

// ------------------------------------------------------------ perros

const COLAS = {
  arriba: (y, z, k) => [[0, y + 0.14 * k, z, 0.06 * k], [0.01, y + 0.34 * k, z - 0.14 * k, 0.06 * k], [0.03, y + 0.52 * k, z - 0.1 * k, 0.05 * k]],
  rosca: (y, z, k) => [[0, y + 0.16 * k, z + 0.02, 0.075 * k], [0.02, y + 0.38 * k, z - 0.12 * k, 0.095 * k], [0.06, y + 0.52 * k, z + 0.04 * k, 0.095 * k], [0.1, y + 0.42 * k, z + 0.18 * k, 0.06 * k]],
  pluma: (y, z, k) => [[0, y + 0.14 * k, z, 0.06 * k], [0, y + 0.2 * k, z - 0.24 * k, 0.11 * k], [0.02, y + 0.36 * k, z - 0.44 * k, 0.11 * k], [0.03, y + 0.54 * k, z - 0.52 * k, 0.03 * k]],
  baja: (y, z, k) => [[0, y + 0.1 * k, z, 0.06 * k], [0.01, y - 0.06 * k, z - 0.16 * k, 0.075 * k], [0.03, y - 0.26 * k, z - 0.24 * k, 0.06 * k], [0.04, y - 0.38 * k, z - 0.2 * k, 0.025 * k]],
  corta: (y, z, k) => [[0, y + 0.12 * k, z + 0.02, 0.05 * k], [0, y + 0.22 * k, z - 0.06 * k, 0.04 * k]],
};

/** Un perro de cualquier raza: cambian la talla, las orejas, el hocico, la cola y las manchas. */
function can(name, { color = '#d99a55', color2 = CREMA, fur = { color, rough: 0.88 }, patas = fur, guante = color2, cabeza = 0.35, cuerpo = [0.27, 0.27, 0.42], alto = 0.56, pata = 0.09, cuello = 0.17, hocico = {}, morro = 'panza', orejas = 'caida', oreja = dark(color, 0.14), dentro = '#e2a39c', cola = 'arriba', ojos = {}, ojo = 1, lengua = true, silla = null, lista = false, careta = false, nariz = NOSE } = {}) {
  const sn = { w: 0.48, h: 0.38, d: 0.5, y: -0.1, z: 0.78, mat: typeof morro === 'string' ? morro : 'morro', ...hocico }, k = cabeza / 0.35, talla = Math.min(1.15, cuerpo[1] / 0.27);
  const s = beast(name, { fur, belly: color2, legs: patas, paw: guante, head: cabeza, headAt: [0, alto + cuerpo[1] * 0.55 + cabeza * 0.78, cuerpo[2] * 0.95 + 0.1], body: cuerpo, bodyY: alto, legR: pata, legX: cuerpo[0] * 0.63, legZ: [cuerpo[2] * 0.64, -cuerpo[2] * 0.69], neckR: cuello, snout: sn, tail: { path: COLAS[cola](alto, -cuerpo[2] * 0.9, talla), tip: cola === 'pluma' || cola === 'rosca' ? 'panza' : null } });
  const { hy, hz } = s.info; s.mat('oreja', oreja); if (typeof morro !== 'string') s.mat('morro', morro);
  if (silla) s.paint('ball', { at: [0, alto + cuerpo[1] * 0.72, -cuerpo[2] * 0.12], size: [cuerpo[0] * 1.02, cuerpo[1] * 0.72, cuerpo[2] * 0.98], bone: 'torso', group: 'cuerpo' }, silla);
  head(s);
  if (careta) s.paint('ball', { at: [0.17 * k, hy - 0.05 * k, hz + 0.27 * k], size: [0.15 * k, 0.2 * k, 0.18 * k], mirror: true }, 'panza').paint('ball', { at: [0.13 * k, hy + 0.17 * k, hz + 0.29 * k], size: [0.055 * k, 0.045 * k, 0.09 * k], mirror: true }, 'panza');
  if (lista) s.paint('limb', { path: [[0, hy + 0.32 * k, hz + 0.1 * k, 0.05 * k], [0, hy + 0.14 * k, hz + 0.31 * k, 0.06 * k], [0, hy - 0.04 * k, hz + 0.36 * k, 0.1 * k]] }, 'panza');
  if (orejas === 'punta') pointyEars(s, { mat: 'oreja', inner: dentro, h: 0.33, w: 0.135, x: 0.56, tilt: 10 });
  else if (orejas === 'alta') pointyEars(s, { mat: 'oreja', inner: dentro, h: 0.44, w: 0.14, x: 0.52, tilt: 6 });
  else if (orejas === 'grande') pointyEars(s, { mat: 'oreja', inner: dentro, h: 0.42, w: 0.2, x: 0.72, tilt: 32 });
  else {
    s.bones2('oreja', 'cabeza', [0.28 * k, hy + 0.22 * k, hz - 0.02]);
    const path = { caida: [[0.27, 0.24, -0.03, 0.08], [0.39, 0.08, 0.01, 0.1], [0.42, -0.14, 0.05, 0.085]], larga: [[0.27, 0.2, -0.04, 0.07], [0.38, 0.02, 0.0, 0.1], [0.4, -0.24, 0.04, 0.115]], boton: [[0.22, 0.27, 0.0, 0.055], [0.33, 0.24, 0.07, 0.065], [0.35, 0.12, 0.14, 0.04]] }[orejas];
    if (path) s.limb(path.map(([x, y, z, r]) => [x * k, hy + y * k, hz + z * k, r * k]), 'oreja', { bone: 'oreja.L', mirror: true, group: 'orejas', blend: 0.03, flat: 0.55 });
  }
  s.hard().set({ bone: 'cabeza' });
  const front = sn.z + sn.d, ny = hy + sn.y + sn.h * cabeza * 0.72;
  nose(s, [0, ny, hz + cabeza * (front - 0.06)], 0.064 * k, nariz);
  s.eye([cabeza * 0.44, hy + cabeza * 0.18, hz + cabeza * 0.82], cabeza * 0.17 * ojo, { dir: [0.25, 0.05, 1], tall: 1.2, mirror: true, ...ojos });
  s.line([[0, ny - 0.05 * k, hz + cabeza * (front - 0.02)], [0.03 * k, ny - 0.12 * k, hz + cabeza * (front - 0.08)], [0.11 * k, ny - 0.12 * k, hz + cabeza * (front - 0.23)]], 0.011, '#4a2b35', { mirror: true });
  if (lengua) s.ball([0, ny - 0.16 * k, hz + cabeza * (front - 0.17)], [0.05 * k, 0.075 * k, 0.026 * k], '#ee7285', { rot: [18, 0, 0] });
  s.info = { ...s.info, k, ny, alto, cuerpo }; return s;
}
export const chihuahua = ({ color = '#e3b27c' } = {}) => can('chihuahua', { color, cabeza: 0.36, cuerpo: [0.19, 0.19, 0.28], alto: 0.4, pata: 0.06, cuello: 0.12, hocico: { w: 0.36, h: 0.28, d: 0.36 }, orejas: 'grande', ojo: 1.2 });
export function caniche({ color = '#f3ebe0' } = {}) {
  const s = can('caniche', { color, color2: pale(color, 0.02), guante: color, cabeza: 0.28, cuerpo: [0.22, 0.24, 0.34], alto: 0.6, pata: 0.055, cuello: 0.13, hocico: { w: 0.4, h: 0.32, d: 0.8, y: -0.06, mat: 'pelo' }, orejas: null, cola: 'corta', lengua: false }), { hy, hz } = s.info;
  s.mat('rizo', { color, color2: dark(color, 0.07), pattern: 'speckle', scale: 9, amount: 0.5, rough: 0.98 }).soft('rizos', 0.04, { noise: [0.03, 11, 4] });
  s.ball([0, hy + 0.21, hz - 0.05], [0.26, 0.21, 0.24], 'rizo', { bone: 'cabeza' }).ball([0.28, hy - 0.05, hz - 0.05], [0.12, 0.2, 0.12], 'rizo', { bone: 'oreja.L', mirror: true }).ball([0, 0.66, 0.16], [0.3, 0.3, 0.26], 'rizo', { bone: 'torso' }).ball([0, 0.9, -0.42], 0.13, 'rizo', { bone: 'cola1' });
  for (const [z, b] of [[0.218, 'D'], [-0.235, 'T']]) s.ball([0.142, 0.17, z], 0.105, 'rizo', { bone: `corva${b}.L`, mirror: true });
  return s.hard().ball([0.19, hy + 0.33, hz + 0.1], [0.075, 0.05, 0.03], '#ff7fa8', { bone: 'cabeza', rot: [0, 0, 30] }).ball([0.09, hy + 0.38, hz + 0.1], [0.075, 0.05, 0.03], '#ff7fa8', { bone: 'cabeza', rot: [0, 0, 10] }).ball([0.14, hy + 0.35, hz + 0.13], 0.03, '#e0487a', { bone: 'cabeza' });
}
export function bulldog({ color = '#e6d3bd' } = {}) {
  const s = can('bulldog', { color, color2: '#fdf6ec', cabeza: 0.4, cuerpo: [0.36, 0.28, 0.36], alto: 0.44, pata: 0.11, cuello: 0.28, hocico: { w: 0.84, h: 0.54, d: 0.32, y: -0.13, z: 0.74, blend: 0.05 }, orejas: 'boton', cola: 'corta', lengua: false }), { hy, hz, head: r } = s.info;
  for (const y of [0.1, 0.155]) s.line([[-0.1, hy + y, hz + r * 0.9], [0, hy + y + 0.02, hz + r * 0.94], [0.1, hy + y, hz + r * 0.9]], 0.01, dark(color, 0.16));
  s.cone([0.11, hy - 0.25, hz + r * 0.94], 0.028, 0.08, DIENTE, { mirror: true }).torus([0, 0.62, 0.26], 0.29, 0.04, '#d8403a', { rot: [58, 0, 0], bone: 'torso' });
  for (const a of [-50, -25, 0, 25, 50]) s.cone([Math.sin(a / 57.3) * 0.32, 0.56 + (1 - Math.cos(a / 57.3)) * 0.16, 0.29 + Math.cos(a / 57.3) * 0.15], 0.024, 0.06, 'plata', { rot: [80, a, 0], bone: 'torso' });
  return s;
}
export const pug = ({ color = '#e8cda6' } = {}) => can('pug', { color, color2: pale(color, 0.05), guante: color, cabeza: 0.38, cuerpo: [0.28, 0.26, 0.34], alto: 0.42, pata: 0.08, cuello: 0.22, hocico: { w: 0.66, h: 0.46, d: 0.27, y: -0.1 }, orejas: 'boton', oreja: '#3a3036', cola: 'rosca', ojo: 1.25, morro: { color: '#3a3036' } });
export const dalmata = ({ color = '#fbf8f2', color2 = NEGRO } = {}) => can('dálmata', { color, fur: spotty(color, color2, 5.2, 0.3), color2: color, oreja: color2, alto: 0.62, cuerpo: [0.25, 0.27, 0.42], pata: 0.08 });
export const husky = ({ color = '#66738a' } = {}) => can('husky', { color, fur: hair(color), color2: '#f8f7f3', patas: '#f3f2ee', orejas: 'punta', oreja: dark(color, 0.05), cola: 'rosca', cuello: 0.21, cuerpo: [0.28, 0.29, 0.44], alto: 0.6, hocico: { w: 0.42, h: 0.33, d: 0.58 }, careta: true, ojos: { style: 'big', iris: '#58b8f0' } });
export const golden = ({ color = '#e3a550' } = {}) => { const s = can('golden retriever', { color, fur: hair(color, 1.5), color2: pale(color, 0.12), guante: pale(color, 0.1), oreja: dark(color, 0.07), cola: 'pluma', cuello: 0.21, cuerpo: [0.29, 0.29, 0.46], alto: 0.6, hocico: { w: 0.5, h: 0.38, d: 0.58, mat: 'pelo' } }); return s; };
export const labrador = ({ color = '#ecd29c' } = {}) => can('labrador', { color, color2: pale(color, 0.06), guante: color, oreja: dark(color, 0.06), cola: 'baja', cuello: 0.21, cuerpo: [0.29, 0.29, 0.45], alto: 0.6, pata: 0.1, hocico: { w: 0.54, h: 0.4, d: 0.56, mat: 'pelo' } });
export const beagle = ({ color = '#bd743c' } = {}) => can('beagle', { color, color2: '#fdf8ee', patas: '#fdf8ee', silla: NEGRO, lista: true, orejas: 'larga', oreja: dark(color, 0.08), alto: 0.5, cuerpo: [0.25, 0.25, 0.42] });
export const borderCollie = ({ color = NEGRO } = {}) => { const s = can('border collie', { color, fur: hair(color, 1.4, 0.05), color2: '#fbfaf6', patas: '#fbfaf6', lista: true, orejas: 'punta', oreja: color, cola: 'pluma', cuello: 0.2, alto: 0.6, cuerpo: [0.27, 0.28, 0.45], hocico: { w: 0.42, h: 0.34, d: 0.62 } }); return s; };
export function sanBernardo({ color = '#b8652f' } = {}) {
  const s = can('san bernardo', { color, color2: '#fdf8f0', patas: '#fdf8f0', lista: true, oreja: dark(color, 0.12), cabeza: 0.4, cuerpo: [0.35, 0.34, 0.5], alto: 0.68, pata: 0.12, cuello: 0.26, hocico: { w: 0.6, h: 0.46, d: 0.5 }, cola: 'pluma' });
  return s.set({ bone: 'torso' }).torus([0, 0.88, 0.34], 0.3, 0.032, '#d8403a', { rot: [52, 0, 0] }).cyl([0, 0.69, 0.6], 0.1, 0.24, { color: '#a4623a', color2: '#7a4526', pattern: 'planks', axis: 'x', scale: 12 }, { rot: [0, 0, 90], round: 0.02 }).cyl([0.08, 0.69, 0.6], 0.106, 0.03, 'oro', { rot: [0, 0, 90], mirror: true }).box([0, 0.69, 0.7], [0.09, 0.03, 0.01], '#fdf8f0').box([0, 0.69, 0.7], [0.03, 0.09, 0.01], '#fdf8f0');
}
export const pastorAleman = ({ color = '#c98d4e' } = {}) => can('pastor alemán', { color, color2: pale(color, 0.1), patas: color, guante: color, silla: NEGRO, orejas: 'alta', oreja: '#4a3a38', cola: 'baja', cuello: 0.2, alto: 0.64, cuerpo: [0.26, 0.28, 0.47], hocico: { w: 0.42, h: 0.34, d: 0.66 }, morro: { color: '#41353a' } });
export const galgo = ({ color = '#9aa0b0' } = {}) => can('galgo', { color, color2: pale(color, 0.12), guante: pale(color, 0.1), cabeza: 0.23, cuerpo: [0.19, 0.26, 0.46], alto: 0.84, pata: 0.052, cuello: 0.1, hocico: { w: 0.46, h: 0.4, d: 1.1, y: -0.04, mat: 'pelo' }, orejas: 'boton', cola: 'baja', lengua: false });
export const salchicha = ({ color = '#8e4c2c' } = {}) => can('perro salchicha', { color, color2: '#d59a5e', cabeza: 0.29, cuerpo: [0.2, 0.2, 0.64], alto: 0.31, pata: 0.078, cuello: 0.14, hocico: { w: 0.44, h: 0.36, d: 0.9, y: -0.06, mat: 'pelo' }, orejas: 'larga', oreja: dark(color, 0.1) });
export const doberman = ({ color = NEGRO } = {}) => can('dóberman', { color, color2: '#b5703a', orejas: 'alta', oreja: color, alto: 0.74, cuerpo: [0.23, 0.29, 0.42], pata: 0.066, cabeza: 0.29, cuello: 0.13, hocico: { w: 0.46, h: 0.38, d: 0.84, y: -0.07 }, cola: 'corta', lengua: false });
export const rottweiler = ({ color = NEGRO } = {}) => can('rottweiler', { color, color2: '#b5703a', oreja: color, alto: 0.6, cuerpo: [0.33, 0.31, 0.44], pata: 0.11, cabeza: 0.37, cuello: 0.25, hocico: { w: 0.58, h: 0.44, d: 0.46 }, cola: 'corta' });
export const shiba = ({ color = '#e48f3f' } = {}) => can('shiba inu', { color, color2: '#fff8ec', orejas: 'punta', oreja: color, cola: 'rosca', careta: true, cuello: 0.19, cuerpo: [0.26, 0.26, 0.38], alto: 0.52 });
export function pomerania({ color = '#f0a457', name = 'pomerania', talla = 0 } = {}) {
  const s = can(name, { color, fur: hair(color, 1.5), color2: pale(color, 0.12), guante: pale(color, 0.1), cabeza: 0.31 + talla * 0.04, cuerpo: [0.25 + talla * 0.05, 0.25 + talla * 0.05, 0.3 + talla * 0.13], alto: 0.4 + talla * 0.2, pata: 0.062 + talla * 0.03, hocico: { w: 0.4, h: 0.32, d: 0.46 }, orejas: 'punta', oreja: color, cola: 'rosca' }), { hy, hz, alto, cuerpo } = s.info;
  s.mat('pelusa', hair(pale(color, 0.03), 1.6)).soft('pelusa', 0.06, { noise: [0.035, 8, 5] }).ball([0, alto + cuerpo[1] * 0.42, cuerpo[2] * 0.72], [cuerpo[0] * 1.32, cuerpo[1] * 1.3, 0.22], 'pelusa', { bone: 'torso' }).ball([0, alto + 0.02, -cuerpo[2] * 0.3], [cuerpo[0] * 1.2, cuerpo[1] * 1.12, cuerpo[2] * 0.9], 'pelusa', { bone: 'torso' }).ball([0.3, hy - 0.12, hz - 0.08], [0.12, 0.2, 0.14], 'pelusa', { bone: 'cabeza', mirror: true });
  return s.hard();
}
export const samoyedo = ({ color = '#fbf8f2' } = {}) => pomerania({ color, name: 'samoyedo', talla: 1 });
export function schnauzer({ color = '#8d929e' } = {}) {
  const s = can('schnauzer', { color, fur: hair(color), color2: '#eceaea', patas: '#dcdce0', orejas: 'boton', oreja: dark(color, 0.12), cola: 'corta', lengua: false, cuerpo: [0.25, 0.26, 0.38], alto: 0.54, hocico: { w: 0.46, h: 0.36, d: 0.56 } }), { hy, hz, head: r, ny } = s.info;
  return s.mat('barba', hair('#f4f2f0', 1.8, 0.1)).leaf([0.05, ny - 0.03, hz + r * 1.18], 0.26, 0.17, 'barba', { rot: [166, 0, -14], mirror: true, thick: 0.05 }).leaf([0.1, hy + 0.12, hz + r * 0.92], 0.17, 0.1, 'barba', { rot: [64, 0, -52], mirror: true, thick: 0.04 });
}

// ------------------------------------------------------------ gatos y felinos

function felino(name, { fur, color, puntas = color, guante = puntas, morro = 'panza', panza = '#fff3df', orejas = {}, cola = 0.065, ojos = {}, cabeza = 0.36, cuerpo = [0.29, 0.28, 0.44], alto = 0.56, pata = 0.09, nariz = '#d9667a', bigotes = true, hocico = {} }) {
  const s = beast(name, { fur, belly: panza, legs: puntas, paw: guante, head: cabeza, headAt: [0, alto + 0.42, cuerpo[2] + 0.06], body: cuerpo, bodyY: alto, legR: pata, snout: { w: 0.44, h: 0.32, d: 0.3, mat: morro, ...hocico }, tail: cola && { path: [[0, alto + 0.1, -0.4, cola], [0.02, alto + 0.28, -0.62, cola], [0.08, alto + 0.54, -0.66, cola], [0.16, alto + 0.74, -0.56, cola * 1.05], [0.2, alto + 0.8, -0.44, cola]], mat: 'pata' } });
  pointyEars(s, orejas); return catLikeFace(s, { eye: { style: 'dot', ...ojos }, nose: nariz, whiskers: bigotes });
}
export function siames({ color = '#f3e6d0', color2 = '#5d4239' } = {}) {
  const s = felino('gato siamés', { color, fur: { color, rough: 0.85 }, puntas: color2, panza: '#fbf3e4', morro: color2, orejas: { mat: 'pata', inner: '#a9776c' }, ojos: { iris: '#3f9be0' }, nariz: '#2d1f28' }), { hy, hz, head: r } = s.info;
  return s.paint('ball', { at: [0, hy - 0.02, hz + r * 0.8], size: [0.17, 0.2, 0.16], bone: 'cabeza', group: 'cuerpo' }, 'pata');
}
export function esfinge({ color = '#ecbfae' } = {}) {
  const s = felino('gato esfinge', { color, fur: { color, rough: 0.55, sss: 0.4 }, panza: pale(color, 0.05), orejas: { h: 0.46, w: 0.2, x: 0.68, tilt: 24, inner: '#d98d86' }, cola: 0.035, ojos: { style: 'big', iris: '#e3b23a' }, bigotes: false, cuerpo: [0.25, 0.27, 0.42], pata: 0.07, cabeza: 0.34 }), { hy, hz, head: r } = s.info;
  for (const [y, w] of [[0.42, 0.1], [0.54, 0.12], [0.66, 0.1]]) s.line([[-w, hy + r * y, hz + r * (1.02 - y * 0.36)], [0, hy + r * (y + 0.05), hz + r * (1.05 - y * 0.36)], [w, hy + r * y, hz + r * (1.02 - y * 0.36)]], 0.009, dark(color, 0.12));
  return s;
}
export function persa({ color = '#f7f1e8' } = {}) {
  const s = felino('gato persa', { color, fur: hair(color, 1.6, 0.06), panza: color, orejas: { h: 0.24, w: 0.15, x: 0.62, tilt: 24 }, cola: 0.1, ojos: { style: 'big', iris: '#f08c2e' }, cabeza: 0.38, cuerpo: [0.33, 0.3, 0.42], alto: 0.46, pata: 0.09, hocico: { w: 0.4, h: 0.3, d: 0.18 } }), { hy, hz } = s.info;
  return s.mat('pelusa', hair(pale(color, 0.02), 1.7, 0.07)).soft('pelusa', 0.05, { noise: [0.03, 8, 6] }).ball([0, 0.62, 0.4], [0.32, 0.3, 0.15], 'pelusa', { bone: 'torso' }).ball([0.34, hy - 0.14, hz - 0.02], [0.13, 0.2, 0.16], 'pelusa', { bone: 'cabeza', mirror: true }).hard();
}
export function lince({ color = '#cfa06c' } = {}) {
  const s = felino('lince', { color, fur: spotty(color, '#6f4a35', 6.5, 0.34), panza: '#fdf4e6', guante: '#f3e1c8', orejas: { h: 0.38, w: 0.15, x: 0.6, tilt: 12 }, cola: 0, ojos: { style: 'big', iris: '#e2b23a' }, cuerpo: [0.29, 0.3, 0.46], alto: 0.64, pata: 0.11 }), { hy, hz, head: r } = s.info;
  s.bone('cola1', 'torso', [0, 0.78, -0.4]).limb([[0, 0.76, -0.38, 0.075], [0, 0.88, -0.5, 0.075]], 'pelo', { bone: 'cola1', group: 'rabo' }).ball([0, 0.92, -0.53], 0.078, NEGRO, { bone: 'cola1' }).set({ bone: 'cabeza' });
  s.tube([[r * 0.72, hy + r * 1.42, hz - 0.05, 0.03], [r * 0.78, hy + r * 1.78, hz - 0.08, 0.004]], NEGRO, { mirror: true });
  for (const [x, y, a] of [[0.36, -0.1, -146], [0.3, -0.2, -160]]) s.leaf([x, hy + y, hz + 0.04], 0.24, 0.14, 'panza', { rot: [0, 10, a], mirror: true, thick: 0.05 });
  return s;
}
export function dientesDeSable({ color = '#d09a5e', color2 = '#8a5a38' } = {}) {
  const s = tigre({ color, color2 }), { hy, hz, head: r } = s.info; s.name = 'tigre dientes de sable';
  return s.set({ bone: 'cabeza' }).hard().tube([[r * 0.24, hy - r * 0.36, hz + r * 1.0, 0.04], [r * 0.27, hy - r * 0.72, hz + r * 1.08, 0.032], [r * 0.25, hy - r * 1.18, hz + r * 0.98, 0.004]], DIENTE, { mirror: true });
}

// ------------------------------------------------------------ bosque y madriguera

export function castor({ color = '#8a5836' } = {}) {
  const s = upright('castor', { fur: hair(color), face: '#dcae80', belly: '#c99768', body: [0.29, 0.32, 0.25], y: 0.42, head: 0.31, headY: 0.98, headZ: 0.06, arm: [[0.24, 0.6, 0.04], [0.36, 0.46, 0.16], [0.24, 0.45, 0.32]], foot: '#4a3533', hand: '#4a3533' }), { hy, hz, head: r } = s.info;
  head(s).ball([0.075, hy - 0.1, hz + r * 0.8], [0.12, 0.1, 0.1], 'cara', { mirror: true, blend: 0.04 }).hard().bones2('oreja', 'cabeza', [0.23, hy + 0.22, hz - 0.04]).ball([0.24, hy + 0.23, hz - 0.04], [0.07, 0.075, 0.04], 'pelo', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.02, hz + r * 1.14], 0.055); s.box([0.024, hy - 0.2, hz + r * 1.04], [0.045, 0.1, 0.03], DIENTE, { round: 0.01, mirror: true }).eye([0.13, hy + 0.06, hz + r * 0.86], 0.042, { dir: [0.35, 0, 1], tall: 1.25, mirror: true });
  s.bone('cola1', 'torso', [0, 0.14, -0.22]).ball([0, 0.1, -0.52], [0.2, 0.05, 0.33], { color: '#5a4340', color2: '#3f2f30', pattern: 'checker', scale: 11, rough: 0.8 }, { bone: 'cola1', rot: [-8, 0, 0] });
  return s.cyl([0, 0.45, 0.37], 0.065, 0.62, 'madera', { rot: [0, 0, 84], bone: 'torso', round: 0.01 }).cyl([0.31, 0.482, 0.37], 0.05, 0.015, '#efcf9c', { rot: [0, 0, 84], bone: 'torso' });
}
export function nutria({ color = '#8d664c' } = {}) {
  const s = upright('nutria', { fur: color, face: '#efd9ba', belly: '#e2c49e', body: [0.21, 0.35, 0.19], y: 0.46, head: 0.28, headY: 1.02, headZ: 0.06, armR: 0.055, arm: [[0.18, 0.66, 0.05], [0.28, 0.54, 0.17], [0.09, 0.56, 0.28]], foot: dark(color, 0.1), hand: dark(color, 0.08), legR: 0.08 }), { hy, hz, head: r } = s.info;
  head(s).ball([0.065, hy - 0.08, hz + r * 0.8], [0.105, 0.085, 0.09], 'cara', { mirror: true, blend: 0.04 }).paint('ball', { at: [0, hy - 0.17, hz + r * 0.6], size: [0.22, 0.15, 0.2] }, 'cara').hard().bones2('oreja', 'cabeza', [0.22, hy + 0.14, hz - 0.05]).ball([0.24, hy + 0.14, hz - 0.05], [0.05, 0.055, 0.035], 'pelo', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.01, hz + r * 1.14], 0.055); s.eye([0.12, hy + 0.06, hz + r * 0.86], 0.042, { dir: [0.35, 0, 1], tall: 1.25, mirror: true }); smile(s, hy - 0.1, hz + r * 1.12, 0.07);
  for (const a of [0.01, -0.03]) s.line([[0.11, hy - 0.08 + a, hz + r * 1.02], [0.29, hy - 0.08 + a * 2.4, hz + r * 0.86]], 0.006, '#fff7ea', { mirror: true, free: true });
  s.bone('cola1', 'torso', [0, 0.16, -0.16]).bone('cola2', 'cola1', [0, 0.08, -0.5]).limb([[0, 0.2, -0.12, 0.11], [0.04, 0.09, -0.42, 0.075], [0.12, 0.07, -0.76, 0.03]], 'pelo', { bones: ['cola1', 'cola2'], group: 'cola' });
  return s.ball([0, 0.58, 0.32], [0.095, 0.05, 0.085], '#ffb59e', { bone: 'torso' }).ball([0, 0.61, 0.33], [0.085, 0.045, 0.08], '#ff9c86', { bone: 'torso', rot: [-14, 0, 0] });
}
export function marmota({ color = '#a5764e' } = {}) {
  const s = upright('marmota', { fur: hair(color), face: '#e8cda6', belly: '#d9b288', body: [0.29, 0.34, 0.24], y: 0.44, head: 0.29, headY: 1.0, headZ: 0.05, armR: 0.06, arm: [[0.24, 0.64, 0.05], [0.33, 0.5, 0.16], [0.13, 0.52, 0.28]], foot: dark(color, 0.14), hand: dark(color, 0.14) }), { hy, hz, head: r } = s.info;
  head(s).ball([0.07, hy - 0.08, hz + r * 0.8], [0.12, 0.1, 0.1], 'cara', { mirror: true, blend: 0.04 }).hard().bones2('oreja', 'cabeza', [0.2, hy + 0.2, hz - 0.04]).ball([0.21, hy + 0.21, hz - 0.04], [0.06, 0.065, 0.035], 'pelo', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.0, hz + r * 1.16], 0.05); s.box([0, hy - 0.17, hz + r * 1.05], [0.07, 0.075, 0.03], DIENTE, { round: 0.008 }).eye([0.12, hy + 0.07, hz + r * 0.86], 0.04, { dir: [0.35, 0, 1], tall: 1.25, mirror: true });
  return s.bone('cola1', 'torso', [0, 0.18, -0.2]).limb([[0, 0.2, -0.18, 0.08], [0, 0.18, -0.42, 0.09], [0, 0.26, -0.54, 0.03]], 'pelo', { bone: 'cola1', group: 'cola' });
}
export function topo({ color = '#4d4757' } = {}) {
  const s = upright('topo', { fur: { color, rough: 0.98 }, face: '#f29cab', belly: pale(color, 0.08), body: [0.27, 0.3, 0.24], y: 0.44, head: 0.29, headY: 0.92, headZ: 0.1, armR: 0.065, arm: [[0.24, 0.6, 0.06], [0.4, 0.58, 0.12], [0.44, 0.74, 0.2]], hand: '#f29cab', foot: '#f29cab' }), { hy, hz, head: r } = s.info;
  head(s).limb([[0, hy - 0.03, hz + r * 0.7, 0.16], [0, hy - 0.06, hz + r * 1.3, 0.08]], 'pelo', { blend: 0.06 }).hard().set({ bone: 'cabeza' }).ball([0, hy - 0.05, hz + r * 1.54], [0.075, 0.065, 0.06], '#ff8aa0');
  s.eye([0.13, hy + 0.08, hz + r * 0.86], 0.045, { style: 'closed', color: '#1f1a26', mirror: true }); smile(s, hy - 0.16, hz + r * 1.2, 0.08, '#2a2230');
  for (const a of [-26, 0, 26]) s.cone([0.44 - Math.sin(a / 57.3) * 0.06, 0.78, 0.23], 0.022, 0.09, DIENTE, { rot: [10, 0, a], bone: 'codo.L', mirror: true });
  for (const a of [0.05, -0.02]) s.line([[0.08, hy - 0.07 + a, hz + r * 1.32], [0.27, hy - 0.06 + a * 2.6, hz + r * 1.14]], 0.006, '#fff7ea', { mirror: true, free: true });
  return s.mat('tierra', { color: '#8a5f42', color2: '#6d4831', pattern: 'speckle', scale: 7, amount: 0.5, rough: 1 }).soft('monton', 0.08, { noise: [0.04, 7, 3] }).set({ bone: 'root' }).ball([0, 0.06, 0.02], [0.6, 0.16, 0.5], 'tierra').ball([0.34, 0.08, 0.2], [0.24, 0.13, 0.2], 'tierra').ball([-0.36, 0.08, 0.1], [0.24, 0.14, 0.24], 'tierra').hard();
}
export function suricata({ color = '#d3a874' } = {}) {
  const s = upright('suricata', { fur: { color, color2: dark(color, 0.1), pattern: 'stripes', axis: 'y', scale: 8, amount: 0.16, wobble: 0.4, rough: 0.9 }, face: '#f7e8cf', belly: '#f3dfc0', body: [0.15, 0.34, 0.14], y: 0.56, head: 0.22, headY: 1.16, headZ: 0.06, armR: 0.04, arm: [[0.13, 0.8, 0.04], [0.19, 0.6, 0.1], [0.07, 0.56, 0.18]], legR: 0.06, foot: dark(color, 0.1), hand: dark(color, 0.16) }), { hy, hz, head: r } = s.info;
  head(s).limb([[0, hy - 0.03, hz + r * 0.6, 0.12], [0, hy - 0.05, hz + r * 1.25, 0.05]], 'cara', { blend: 0.05 }).paint('ball', { at: [0.085, hy + 0.03, hz + r * 0.82], size: [0.07, 0.075, 0.12], mirror: true }, '#4a3630').hard().bones2('oreja', 'cabeza', [0.18, hy + 0.06, hz - 0.06]).ball([0.2, hy + 0.06, hz - 0.06], [0.045, 0.06, 0.035], '#4a3630', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.02, hz + r * 1.48], 0.036); s.eye([0.085, hy + 0.04, hz + r * 0.92], 0.034, { dir: [0.35, 0, 1], tall: 1.15, mirror: true, color: '#100b0e' }); smile(s, hy - 0.09, hz + r * 1.32, 0.05);
  return s.bone('cola1', 'torso', [0, 0.26, -0.12]).bone('cola2', 'cola1', [0, 0.1, -0.36]).limb([[0, 0.3, -0.1, 0.05], [0, 0.1, -0.34, 0.04], [0, 0.05, -0.62, 0.02]], 'pelo', { bones: ['cola1', 'cola2'], group: 'cola' });
}
export function lemur({ color = '#a3a1ad' } = {}) {
  const s = upright('lémur', { fur: { color, rough: 0.95 }, face: '#f8f5ee', body: [0.21, 0.28, 0.18], y: 0.44, head: 0.29, headY: 0.96, headZ: 0.06, armR: 0.05, foot: NEGRO, hand: NEGRO }), { hy, hz, head: r } = s.info;
  s.mat('anillo', { color: '#f6f3ec', color2: NEGRO, pattern: 'stripes', axis: 'y', scale: 6.2, amount: 0.5, wobble: 0.03, rough: 0.95 });
  head(s).paint('ball', { at: [0, hy - 0.01, hz + r * 0.74], size: [0.25, 0.23, 0.18] }, 'cara').limb([[0, hy - 0.04, hz + r * 0.6, 0.13], [0, hy - 0.07, hz + r * 1.16, 0.06]], 'cara', { blend: 0.05 }).paint('ball', { at: [0.115, hy + 0.05, hz + r * 0.86], size: [0.085, 0.09, 0.12], mirror: true }, NEGRO).hard();
  pointyEars(s, { h: 0.2, w: 0.14, x: 0.72, inner: '#f6f3ec', tilt: 30 }); nose(s.set({ bone: 'cabeza' }), [0, hy - 0.045, hz + r * 1.38], 0.042); s.eye([0.115, hy + 0.05, hz + r * 0.94], 0.052, { style: 'big', iris: '#ffa52e', dir: [0.3, 0, 1], tall: 1, mirror: true });
  const t = [[0, 0.24, -0.14, 0.06], [0.04, 0.24, -0.46, 0.075], [0.12, 0.62, -0.62, 0.08], [0.16, 1.02, -0.5, 0.08], [0.1, 1.24, -0.3, 0.05]]; ['cola1', 'cola2', 'cola3', 'cola4'].forEach((n, i) => s.bone(n, i ? 'cola' + i : 'torso', t[i].slice(0, 3)));
  return s.limb(t, 'anillo', { bones: ['cola1', 'cola2', 'cola3', 'cola4'], group: 'cola', blend: 0.03 });
}
export function orangutan({ color = '#d1662c' } = {}) {
  const s = upright('orangután', { fur: hair(color, 1.5, 0.1), face: '#8d6b60', belly: color, body: [0.34, 0.36, 0.27], y: 0.52, head: 0.3, headY: 1.08, headZ: 0.1, armR: 0.1, arm: [[0.34, 0.78, 0.0], [0.6, 0.5, 0.08], [0.6, 0.14, 0.18]], legR: 0.1 }), { hy, hz, head: r } = s.info;
  head(s).ball([0.24, hy - 0.03, hz + 0.1], [0.14, 0.24, 0.07], 'cara', { mirror: true, blend: 0.04 }).ball([0, hy - 0.11, hz + r * 0.74], [0.18, 0.13, 0.13], 'cara', { blend: 0.05 }).paint('ball', { at: [0.09, hy + 0.06, hz + r * 0.86], size: [0.13, 0.11, 0.14], mirror: true }, 'cara').ball([0, hy + 0.27, hz - 0.04], [0.16, 0.14, 0.18], 'pelo', { blend: 0.08 }).hard();
  s.set({ bone: 'cabeza' }).ball([0.03, hy - 0.04, hz + r * 1.12], [0.018, 0.013, 0.012], '#2f2024', { mirror: true }).eye([0.1, hy + 0.05, hz + r * 0.98], 0.042, { dir: [0.2, 0, 1], tall: 1.2, mirror: true }); smile(s, hy - 0.16, hz + r * 1.14, 0.1, '#3f2a2a');
  for (const [x, y, z, l] of [[0.44, 0.62, 0.02, 0.3], [0.58, 0.44, 0.06, 0.28]]) s.leaf([x, y, z], l, 0.16, 'pelo', { rot: [178, 0, 8], bone: 'brazo.L', mirror: true, thick: 0.05 });
  return s.leaf([0, hy - 0.2, hz + r * 0.9], 0.24, 0.18, 'pelo', { rot: [172, 0, 0], thick: 0.05 });
}
export function mandril({ color = '#77703f' } = {}) {
  const s = upright('mandril', { fur: hair(color), face: '#4a8fe0', belly: pale(color, 0.14), body: [0.3, 0.34, 0.24], y: 0.5, head: 0.3, headY: 1.06, headZ: 0.08, armR: 0.085, foot: '#5a4c44', hand: '#5a4c44' }), { hy, hz, head: r } = s.info;
  head(s).ball([0, hy - 0.08, hz + r * 0.9], [0.17, 0.16, 0.22], 'cara', { blend: 0.05 }).hard().set({ bone: 'cabeza' });
  s.limb([[0, hy + 0.07, hz + r * 0.98, 0.045], [0, hy - 0.05, hz + r * 1.62, 0.055]], '#e2333a', { group: 'nariz' }).ball([0, hy - 0.07, hz + r * 1.68], [0.075, 0.05, 0.045], '#e2333a').eye([0.12, hy + 0.1, hz + r * 0.88], 0.042, { style: 'big', iris: '#e8a83a', dir: [0.25, 0, 1], tall: 1.1, mirror: true });
  for (const y of [0.0, -0.05, -0.1]) s.line([[0.075, hy + y + 0.02, hz + r * 1.42], [0.15, hy + y, hz + r * 1.12]], 0.013, '#2f66b8', { mirror: true });
  for (const [x, a] of [[0, 0], [0.1, -22], [0.19, -46]]) s.leaf([x, hy - 0.16, hz + r * 0.7], 0.28, 0.15, '#f3c348', { rot: [164, 0, a], mirror: x > 0, thick: 0.05 });
  for (const [x, a] of [[0.24, -118], [0.27, -86], [0.24, -54]]) s.leaf([x, hy + 0.02 + (a + 86) * 0.003, hz - 0.02], 0.24, 0.16, 'pelo', { rot: [0, 0, a], mirror: true, thick: 0.05 });
  s.leaf([0, hy + 0.2, hz - 0.02], 0.24, 0.2, 'pelo', { rot: [-10, 0, 0], thick: 0.05 }); return s.ball([0, 0.4, -0.25], [0.17, 0.13, 0.08], '#e06a9a', { bone: 'torso' });
}

export function huron({ color = '#cfa982', color2 = '#5a4038', name = 'hurón', antifaz = true } = {}) {
  const s = beast(name, { fur: { color, rough: 0.95 }, belly: pale(color, 0.12), legs: color2, head: 0.25, headAt: [0, 0.64, 0.58], body: [0.18, 0.18, 0.5], bodyY: 0.34, legR: 0.062, legX: 0.12, legZ: [0.32, -0.34], neckR: 0.145, snout: { w: 0.42, h: 0.32, d: 0.44, y: -0.06, z: 0.84 }, tail: { path: [[0, 0.4, -0.46, 0.07], [0.04, 0.42, -0.72, 0.085], [0.1, 0.56, -0.92, 0.02]], mat: 'pata' } }), { hy, hz, head: r } = s.info;
  head(s); if (antifaz) s.paint('ball', { at: [0.11, hy + 0.05, hz + r * 0.84], size: [0.105, 0.075, 0.13], rot: [0, 0, -10], mirror: true }, 'pata');
  s.hard().bones2('oreja', 'cabeza', [0.17, hy + 0.17, hz - 0.05]).ball([0.18, hy + 0.18, hz - 0.05], [0.065, 0.065, 0.035], 'pelo', { bone: 'oreja.L', mirror: true }).ball([0.183, hy + 0.18, hz - 0.03], [0.04, 0.04, 0.025], '#f0b7a8', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.025, hz + r * 1.26], 0.036, '#d9808a'); s.eye([0.105, hy + 0.06, hz + r * 0.9], 0.038, { dir: [0.35, 0, 1], tall: 1.2, mirror: true, color: '#140d12' }); smile(s, hy - 0.08, hz + r * 1.2, 0.055); return s;
}
export function mofeta({ color = '#2b2833' } = {}) {
  const s = beast('mofeta', { fur: { color, rough: 0.95 }, belly: color, head: 0.3, headAt: [0, 0.78, 0.44], body: [0.25, 0.25, 0.38], bodyY: 0.42, legR: 0.07, legX: 0.15, legZ: [0.22, -0.24], snout: { w: 0.4, h: 0.32, d: 0.46, y: -0.08, z: 0.84, mat: 'pelo' }, tail: { path: [[0, 0.5, -0.32, 0.1], [0, 0.66, -0.56, 0.19], [0, 1.02, -0.66, 0.24], [0, 1.36, -0.5, 0.2], [0, 1.44, -0.26, 0.08]], mat: 'cola' } }), { hy, hz, head: r } = s.info;
  s.mat('cola', { color: '#f8f6f0', color2: color, pattern: 'fur', scale: 0.9, amount: 0.7, rough: 0.95 }).mat('blanco', '#f8f6f0'); s.set({ group: 'cuerpo' }).paint('limb', { path: [[0, hy + 0.34, hz + 0.16, 0.055], [0, hy + 0.32, hz - 0.12, 0.09], [0, 0.72, 0.1, 0.11], [0, 0.7, -0.34, 0.13]], bone: 'torso' }, 'blanco').hard();
  s.set({ bone: 'cabeza' }).paint('limb', { path: [[0, hy + 0.1, hz + r * 0.98, 0.03], [0, hy + 0.3, hz + 0.1, 0.05]], group: 'cuerpo' }, 'blanco').hard().bones2('oreja', 'cabeza', [0.2, hy + 0.2, hz - 0.03]).ball([0.21, hy + 0.21, hz - 0.03], [0.07, 0.075, 0.04], 'pelo', { bone: 'oreja.L', mirror: true }).ball([0.21, hy + 0.21, hz - 0.005], [0.042, 0.048, 0.03], '#f0a3b4', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.03, hz + r * 1.27], 0.045, '#f08ca0'); s.eye([0.13, hy + 0.05, hz + r * 0.86], 0.05, { style: 'big', iris: '#6a4a3a', dir: [0.35, 0, 1], tall: 1.15, mirror: true }); smile(s, hy - 0.1, hz + r * 1.2, 0.07, '#f8f6f0'); return s;
}
export function tejon({ color = '#8f929e' } = {}) {
  const s = beast('tejón', { fur: hair(color), belly: '#3a3640', legs: '#35313c', head: 0.3, headAt: [0, 0.74, 0.52], body: [0.33, 0.28, 0.46], bodyY: 0.42, legR: 0.095, legX: 0.19, legZ: [0.28, -0.3], neckR: 0.2, snout: { w: 0.42, h: 0.34, d: 0.62, y: -0.08, z: 0.86, mat: 'blanco' }, tail: { path: [[0, 0.52, -0.42, 0.07], [0, 0.5, -0.62, 0.05]] } }), { hy, hz, head: r } = s.info;
  s.mat('blanco', '#faf7f0'); head(s).paint('ball', { at: [0, hy, hz + 0.1], size: [0.36, 0.31, 0.3] }, 'blanco').paint('limb', { path: [[0.12, hy + 0.3, hz - 0.06, 0.06], [0.14, hy + 0.12, hz + r * 0.76, 0.066], [0.08, hy - 0.03, hz + r * 1.26, 0.03]], mirror: true }, NEGRO).hard();
  s.bones2('oreja', 'cabeza', [0.23, hy + 0.2, hz - 0.08]).ball([0.24, hy + 0.21, hz - 0.08], [0.065, 0.07, 0.04], '#35313c', { bone: 'oreja.L', mirror: true }).ball([0.25, hy + 0.24, hz - 0.06], [0.035, 0.03, 0.03], 'blanco', { bone: 'oreja.L', mirror: true });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.02, hz + r * 1.42], 0.05); s.eye([0.13, hy + 0.07, hz + r * 0.88], 0.036, { dir: [0.35, 0, 1], tall: 1.1, mirror: true, color: '#0d0a10' }); smile(s, hy - 0.12, hz + r * 1.36, 0.07); return s;
}
export function zarigueya({ color = '#a8a5b0' } = {}) {
  const s = beast('zarigüeya', { fur: hair(color), belly: '#e6e2e0', legs: dark(color, 0.16), paw: '#f0a9b2', head: 0.29, headAt: [0, 0.74, 0.46], body: [0.26, 0.25, 0.38], bodyY: 0.42, legR: 0.066, legX: 0.15, legZ: [0.23, -0.25], snout: { w: 0.42, h: 0.34, d: 0.72, y: -0.08, z: 0.86, mat: 'blanco' }, tail: { path: [[0, 0.44, -0.32, 0.055], [0.05, 0.36, -0.62, 0.045], [0.2, 0.52, -0.82, 0.036], [0.28, 0.76, -0.74, 0.028], [0.2, 0.84, -0.6, 0.018]], mat: 'garra' } }), { hy, hz, head: r } = s.info;
  s.mat('blanco', '#fbf8f4'); head(s).paint('ball', { at: [0, hy - 0.02, hz + 0.12], size: [0.28, 0.27, 0.26] }, 'blanco').hard().bones2('oreja', 'cabeza', [0.22, hy + 0.22, hz - 0.06]).ball([0.24, hy + 0.24, hz - 0.06], [0.1, 0.11, 0.035], '#35303c', { bone: 'oreja.L', mirror: true, rot: [0, 16, -20] });
  nose(s.set({ bone: 'cabeza' }), [0, hy - 0.03, hz + r * 1.52], 0.045, '#f28ea2'); s.eye([0.12, hy + 0.05, hz + r * 0.88], 0.046, { dir: [0.35, 0, 1], tall: 1.2, mirror: true }).line([[0.01, hy - 0.14, hz + r * 1.46], [0.09, hy - 0.13, hz + r * 1.2], [0.15, hy - 0.08, hz + r * 0.94]], 0.011, '#4a3a44', { mirror: true });
  for (const [x, z] of [[0.05, 1.36], [0.09, 1.2]]) s.cone([x, hy - 0.125, hz + r * z], 0.013, 0.035, '#ffffff', { rot: [180, 0, 0], mirror: true }); return s;
}
export function hiena({ color = '#cfae80' } = {}) {
  const s = beast('hiena', { fur: spotty(color, '#6b4a38', 6.4, 0.36), belly: pale(color, 0.1), legs: spotty(color, '#6b4a38', 8, 0.3), paw: '#4a3834', head: 0.31, headAt: [0, 1.06, 0.56], body: [0.27, 0.29, 0.46], bodyY: 0.64, legR: 0.082, neckR: 0.21, snout: { w: 0.5, h: 0.42, d: 0.54, y: -0.09, z: 0.8, mat: '#4a3834' }, tail: { path: [[0, 0.7, -0.42, 0.045], [0, 0.52, -0.56, 0.06], [0, 0.36, -0.58, 0.03]], tip: 'garra' } }), { hy, hz, head: r } = s.info;
  s.set({ group: 'cuerpo' }).ball([0, 0.82, 0.24], [0.23, 0.2, 0.24], 'pelo', { bone: 'torso', blend: 0.1 }).hard().bones2('oreja', 'cabeza', [0.22, hy + 0.25, hz - 0.05]).ball([0.23, hy + 0.27, hz - 0.05], [0.1, 0.11, 0.045], 'pelo', { bone: 'oreja.L', mirror: true }).ball([0.232, hy + 0.27, hz - 0.02], [0.062, 0.07, 0.03], '#4a3834', { bone: 'oreja.L', mirror: true });
  [[0, 0.29, 0.02], [0, 0.16, -0.24], [0, -0.0, -0.4], [0, -0.1, -0.56]].forEach(([x, y, z], i) => s.leaf([x, hy + y, hz + z], 0.19, 0.12, '#7a5642', { rot: [-34 - i * 8, 0, 0], bone: i < 2 ? 'cabeza' : 'torso', thick: 0.05 }));
  nose(s.set({ bone: 'cabeza' }), [0, hy + 0.02, hz + r * 1.28], 0.058, '#1f1518'); s.eye([0.14, hy + 0.08, hz + r * 0.84], 0.044, { style: 'big', iris: '#c98a3c', dir: [0.3, 0, 1], tall: 1.1, mirror: true }).line([[0, hy - 0.16, hz + r * 1.25], [0.12, hy - 0.13, hz + r * 1.12], [0.18, hy - 0.05, hz + r * 0.92]], 0.012, '#1f1518', { mirror: true });
  for (const x of [0.04, 0.1]) s.cone([x, hy - 0.14, hz + r * (1.25 - x)], 0.018, 0.045, DIENTE, { rot: [180, 0, 0], mirror: true }); return s;
}
export function ornitorrinco({ color = '#7d5842' } = {}) {
  const s = beast('ornitorrinco', { fur: hair(color), belly: '#d9b288', legs: color, paw: '#e8933c', head: 0.27, headAt: [0, 0.52, 0.5], body: [0.27, 0.21, 0.42], bodyY: 0.3, legR: 0.07, legX: 0.2, legZ: [0.26, -0.26], neckR: 0.2 }), { hy, hz, head: r } = s.info;
  s.hard().set({ bone: 'cabeza' }).ball([0, hy - 0.06, hz + r * 1.36], [0.19, 0.055, 0.25], { color: '#3f4656', rough: 0.35 }, { rot: [6, 0, 0] }).ball([0, hy - 0.105, hz + r * 1.28], [0.16, 0.04, 0.21], '#59627a', { rot: [10, 0, 0] }).ball([0.05, hy - 0.01, hz + r * 1.92], [0.016, 0.01, 0.014], '#1f222c', { mirror: true });
  s.eye([0.13, hy + 0.09, hz + r * 0.78], 0.042, { dir: [0.4, 0.05, 1], tall: 1.2, mirror: true }).ball([0.155, hy + 0.02, hz + r * 0.8], [0.03, 0.02, 0.02], '#f6e3c4', { mirror: true });
  s.bone('cola1', 'torso', [0, 0.28, -0.4]).ball([0, 0.2, -0.66], [0.18, 0.055, 0.32], { color: dark(color, 0.08), color2: dark(color, 0.2), pattern: 'checker', scale: 11 }, { bone: 'cola1', rot: [-14, 0, 0] });
  for (const [z, b] of [[0.26, 'D'], [-0.26, 'T']]) s.ball([0.24, 0.03, z + 0.1], [0.12, 0.025, 0.13], 'garra', { bone: `corva${b}.L`, mirror: true }); return s;
}
export function armadillo({ color = '#b59a86' } = {}) {
  const s = beast('armadillo', { fur: { color: '#d9b9a4', rough: 0.7 }, belly: '#ecd3c0', head: 0.2, headAt: [0, 0.5, 0.56], body: [0.27, 0.25, 0.4], bodyY: 0.38, legR: 0.066, legX: 0.16, legZ: [0.24, -0.24], neckR: 0.13, snout: { w: 0.5, h: 0.44, d: 0.96, y: -0.04, z: 0.9, mat: 'pelo' }, tail: { path: [[0, 0.32, -0.38, 0.07], [0.02, 0.18, -0.62, 0.05], [0.06, 0.1, -0.86, 0.014]], mat: 'concha' } }), { hy, hz, head: r } = s.info;
  s.mat('concha', { color, color2: dark(color, 0.14), pattern: 'scales', scale: 10, amount: 0.8, rough: 0.6 }).hard(); [[0.24, 0.32, 0.2], [0.13, 0.345, 0.075], [0.04, 0.355, 0.07], [-0.05, 0.355, 0.07], [-0.14, 0.35, 0.07], [-0.26, 0.33, 0.18]].forEach(([z, R, d]) => s.ball([0, 0.42, z], [R * 0.92, R, d], 'concha', { bone: 'torso' }));
  s.bones2('oreja', 'cabeza', [0.1, hy + 0.14, hz - 0.03]).leaf([0.1, hy + 0.13, hz - 0.03], 0.22, 0.12, 'pelo', { rot: [-10, 20, -16], bone: 'oreja.L', mirror: true, thick: 0.03 }).set({ bone: 'cabeza' }).ball([0, hy + 0.09, hz + 0.05], [0.13, 0.12, 0.17], 'concha', { rot: [20, 0, 0] });
  nose(s, [0, hy - 0.02, hz + r * 1.86], 0.032, '#8a5a56'); return s.eye([0.13, hy + 0.0, hz + r * 0.72], 0.036, { dir: [0.7, 0, 0.8], tall: 1.2, mirror: true });
}
export function tapir({ color = '#3b3844' } = {}) {
  const s = beast('tapir', { fur: color, belly: '#eceaf0', legs: color, head: 0.26, headAt: [0, 0.86, 0.6], body: [0.35, 0.34, 0.52], bodyY: 0.56, legR: 0.09, legX: 0.19, legZ: [0.32, -0.32], neckR: 0.22, snout: { w: 0.66, h: 0.6, d: 0.7, y: -0.04, z: 0.86, mat: 'pelo', blend: 0.08 }, tail: { path: [[0, 0.62, -0.5, 0.04], [0, 0.56, -0.58, 0.03]] } }), { hy, hz, head: r } = s.info;
  s.set({ group: 'cuerpo' }).paint('ball', { at: [0, 0.68, -0.16], size: [0.44, 0.44, 0.36], bone: 'torso' }, '#eceaf0').limb([[0, hy - 0.02, hz + r * 1.2, 0.12], [0, hy - 0.1, hz + r * 1.86, 0.08], [0, hy - 0.26, hz + r * 2.0, 0.055]], 'pelo', { bone: 'cabeza', blend: 0.06 }).hard();
  s.bones2('oreja', 'cabeza', [0.17, hy + 0.2, hz - 0.08]).ball([0.18, hy + 0.22, hz - 0.08], [0.07, 0.09, 0.04], 'pelo', { bone: 'oreja.L', mirror: true }).ball([0.19, hy + 0.28, hz - 0.07], [0.04, 0.03, 0.035], '#eceaf0', { bone: 'oreja.L', mirror: true }).set({ bone: 'cabeza' });
  return s.eye([0.19, hy + 0.05, hz + r * 0.66], 0.038, { style: 'big', iris: '#7a5a3a', dir: [0.6, 0, 1], tall: 1.1, mirror: true }).ball([0.028, hy - 0.29, hz + r * 2.04], [0.014, 0.014, 0.012], '#17151d', { mirror: true });
}
export function jabali({ color = '#6d5142' } = {}) {
  const s = beast('jabalí', { fur: hair(color, 1.5), belly: pale(color, 0.06), legs: dark(color, 0.1), paw: '#2f262a', head: 0.31, headAt: [0, 0.78, 0.56], body: [0.34, 0.35, 0.5], bodyY: 0.56, legR: 0.08, legX: 0.18, neckR: 0.27, snout: { w: 0.52, h: 0.46, d: 0.74, y: -0.1, z: 0.8, mat: 'pelo', blend: 0.07 }, tail: { path: [[0, 0.64, -0.48, 0.03], [0.03, 0.5, -0.6, 0.025]] } }), { hy, hz, head: r } = s.info;
  s.hard().set({ bone: 'cabeza' }).cyl([0, hy - 0.09, hz + r * 1.5], 0.115, 0.07, '#d98f8f', { rot: [90, 0, 0], round: 0.025 }).ball([0.04, hy - 0.09, hz + r * 1.64], [0.02, 0.028, 0.014], '#6a3a40', { mirror: true }).tube([[0.12, hy - 0.2, hz + r * 1.16, 0.035], [0.21, hy - 0.16, hz + r * 1.28, 0.03], [0.22, hy + 0.02, hz + r * 1.26, 0.004]], DIENTE, { mirror: true });
  pointyEars(s, { h: 0.24, w: 0.12, x: 0.56, inner: '#a5736a', tilt: 26 }); s.set({ bone: 'cabeza' }).eye([0.15, hy + 0.08, hz + r * 0.8], 0.038, { style: 'slit', iris: '#e0a03a', dir: [0.4, 0, 1], tall: 1, mirror: true });
  [[0.32, 0.0], [0.28, -0.18], [0.2, -0.36], [0.14, -0.54], [0.08, -0.72]].forEach(([y, z], i) => s.leaf([0, hy + y - 0.05, hz + z], 0.24 - i * 0.02, 0.15, dark(color, 0.12), { rot: [-44, 0, 0], bone: i < 2 ? 'cabeza' : 'torso', thick: 0.05 })); return s;
}

// ------------------------------------------------------------ prado, sabana y nieve

export function alce({ color = '#7a5640' } = {}) {
  const s = beast('alce', { fur: hair(color), belly: pale(color, 0.07), legs: '#cbb49a', paw: '#3a2c2c', head: 0.22, headAt: [0, 1.32, 0.72], body: [0.31, 0.34, 0.52], bodyY: 0.92, legR: 0.075, legX: 0.18, legZ: [0.34, -0.36], neckR: 0.19, snout: { w: 0.8, h: 0.72, d: 1.2, y: -0.08, z: 1.06, mat: 'morro', blend: 0.1 }, tail: { path: [[0, 1.04, -0.5, 0.06], [0, 0.96, -0.6, 0.04]] }, res: 82 }), { hy, hz, head: r } = s.info;
  s.mat('morro', pale(color, 0.06)).mat('asta', { color: '#e3c79a', rough: 0.7 }); s.set({ group: 'cuerpo' }).ball([0, 1.2, 0.28], [0.22, 0.2, 0.22], 'pelo', { bone: 'torso', blend: 0.1 }).hard().leaf([0, hy - 0.16, hz + 0.1], 0.26, 0.12, 'pelo', { rot: [172, 0, 0], bone: 'cabeza', thick: 0.05 });
  s.bones2('oreja', 'cabeza', [0.17, hy + 0.12, hz - 0.05]).leaf([0.16, hy + 0.12, hz - 0.05], 0.2, 0.1, 'pelo', { rot: [0, 10, -76], bone: 'oreja.L', mirror: true, thick: 0.03 }).set({ bone: 'cabeza' });
  s.tube([[0.09, hy + 0.17, hz - 0.03, 0.045], [0.26, hy + 0.27, hz - 0.03, 0.045]], 'asta', { mirror: true }).extrude([0.24, hy + 0.2, hz - 0.03], [[0, 0], [0.2, -0.02], [0.44, 0.12], [0.56, 0.3], [0.48, 0.28], [0.48, 0.46], [0.38, 0.34], [0.34, 0.52], [0.26, 0.36], [0.18, 0.5], [0.14, 0.3], [0.02, 0.2]], 0.06, 'asta', { bevel: 0.02, rot: [0, -18, 0], mirror: true });
  s.eye([0.16, hy + 0.05, hz + r * 0.72], 0.042, { dir: [0.7, 0, 0.8], tall: 1.25, mirror: true }).ball([0.075, hy - 0.05, hz + r * 2.2], [0.026, 0.032, 0.02], '#3a2628', { mirror: true }); smile(s, hy - 0.16, hz + r * 2.16, 0.12); return s;
}
export function gacela({ color = '#dba062', name = 'gacela' } = {}) {
  const s = beast(name, { fur: color, belly: '#fdf6ea', legs: color, paw: '#3a2c2c', head: 0.2, headAt: [0, 1.36, 0.58], body: [0.21, 0.24, 0.42], bodyY: 0.86, legR: 0.05, legX: 0.13, legZ: [0.28, -0.3], neckR: 0.1, snout: { w: 0.56, h: 0.5, d: 1.0, y: -0.05, z: 0.92, blend: 0.07 }, tail: { path: [[0, 0.96, -0.4, 0.035], [0, 0.82, -0.48, 0.02]], mat: 'raya' }, res: 82 }), { hy, hz, head: r } = s.info;
  s.mat('raya', '#5a3a2c').set({ group: 'cuerpo' }).paint('limb', { path: [[0.21, 0.8, 0.28, 0.045], [0.235, 0.78, 0, 0.045], [0.2, 0.82, -0.3, 0.045]], bone: 'torso', mirror: true }, 'raya').paint('limb', { path: [[0.1, hy + 0.02, hz + r * 0.8, 0.025], [0.07, hy - 0.05, hz + r * 1.6, 0.025]], bone: 'cabeza', mirror: true }, 'raya').hard();
  s.set({ bone: 'cabeza' }).tube([[0.06, hy + 0.15, hz - 0.02, 0.034], [0.1, hy + 0.34, hz - 0.12, 0.028], [0.13, hy + 0.54, hz - 0.12, 0.02], [0.11, hy + 0.7, hz - 0.02, 0.006]], { color: '#4a3a38', color2: '#7a6458', pattern: 'stripes', axis: 'y', scale: 16, amount: 0.4, wobble: 0 }, { mirror: true });
  s.bones2('oreja', 'cabeza', [0.15, hy + 0.1, hz - 0.05]).leaf([0.14, hy + 0.1, hz - 0.05], 0.24, 0.1, 'pelo', { rot: [0, 10, -64], bone: 'oreja.L', mirror: true, thick: 0.025 }).set({ bone: 'cabeza' }); nose(s, [0, hy - 0.02, hz + r * 1.88], 0.036); return s.eye([0.145, hy + 0.04, hz + r * 0.66], 0.045, { dir: [0.7, 0, 0.8], tall: 1.25, mirror: true });
}
/** Reses salvajes: yak, ñu, bisonte y búfalo. */
function res(name, { color, cuerno = '#e6d9bd', astas, barba = 0, joroba = 0, faldon = false, melena = null, claro = pale(color, 0.12) }) {
  const s = beast(name, { fur: hair(color, 1.4), belly: pale(color, 0.05), legs: dark(color, 0.06), paw: '#2f262a', head: 0.28, headAt: [0, 1.0, 0.64], body: [0.36, 0.36, 0.54], bodyY: 0.7, legR: 0.09, legX: 0.19, legZ: [0.34, -0.36], neckR: 0.25, snout: { w: 0.78, h: 0.62, d: 0.74, y: -0.12, z: 0.8, mat: 'hocico', blend: 0.07 }, tail: { path: [[0, 0.86, -0.52, 0.035], [0.02, 0.6, -0.62, 0.028], [0.03, 0.42, -0.62, 0.06]] }, res: 80 }), { hy, hz, head: r } = s.info;
  s.mat('hocico', claro).mat('cuerno', { color: cuerno, rough: 0.45 }).set({ group: 'cuerpo' }); if (joroba) s.ball([0, 0.98, 0.26], [0.3, 0.3 * joroba, 0.32], 'pelo', { bone: 'torso', blend: 0.12 }); s.hard();
  if (melena) { s.mat('melena', hair(melena, 1.6)).soft('melena', 0.07, { noise: [0.03, 7, 4] }).ball([0, 0.94, 0.38], [0.36, 0.38, 0.26], 'melena', { bone: 'torso' }).ball([0, hy + 0.16, hz + 0.02], [0.25, 0.19, 0.22], 'melena', { bone: 'cabeza' }).hard(); }
  if (faldon) { s.mat('flecos', hair(dark(color, 0.03), 1.8, 0.12)); for (let i = 0; i < 7; i++) s.leaf([0.31, 0.66, 0.42 - i * 0.14], 0.44, 0.2, 'flecos', { rot: [180, 20, 6], bone: 'torso', mirror: true, thick: 0.05 }); }
  if (barba) for (const x of [0, 0.06]) s.leaf([x, hy - 0.24, hz + r * 0.8], barba, 0.14, melena ? 'melena' : dark(color, 0.12), { rot: [172, 0, x ? -10 : 0], bone: 'cabeza', mirror: x > 0, thick: 0.05 });
  s.set({ bone: 'cabeza' }).tube(astas.map(([x, y, z, q]) => [x, hy + y, hz + z, q]), 'cuerno', { mirror: true }).bones2('oreja', 'cabeza', [0.22, hy + 0.08, hz - 0.06]).leaf([0.22, hy + 0.06, hz - 0.05], 0.2, 0.11, 'pelo', { rot: [0, 14, -106], bone: 'oreja.L', mirror: true, thick: 0.035 }).set({ bone: 'cabeza' });
  s.eye([0.18, hy + 0.04, hz + r * 0.76], 0.042, { dir: [0.5, 0, 1], tall: 1.2, mirror: true }).ball([0.085, hy - 0.1, hz + r * 1.48], [0.03, 0.036, 0.022], '#2f2226', { mirror: true }); smile(s, hy - 0.22, hz + r * 1.46, 0.12); return s;
}
export const yak = ({ color = '#5d4336' } = {}) => res('yak', { color, faldon: true, joroba: 0.8, melena: dark(color, 0.02), astas: [[0.18, 0.18, -0.02, 0.05], [0.42, 0.2, 0.0, 0.044], [0.56, 0.42, 0.02, 0.03], [0.5, 0.6, 0.04, 0.006]] });
export const nu = ({ color = '#6f7280' } = {}) => res('ñu', { color, joroba: 0.7, melena: '#35313c', barba: 0.34, claro: '#35313c', cuerno: '#4a4450', astas: [[0.12, 0.24, 0.02, 0.05], [0.34, 0.18, 0.04, 0.045], [0.44, 0.34, 0.06, 0.03], [0.34, 0.48, 0.06, 0.006]] });
export const bisonte = ({ color = '#8a5c3d' } = {}) => res('bisonte', { color, joroba: 1.25, melena: '#4a3028', barba: 0.32, claro: '#4a3028', cuerno: '#d9ccb0', astas: [[0.2, 0.2, 0.0, 0.045], [0.34, 0.24, 0.0, 0.038], [0.36, 0.4, 0.02, 0.006]] });
export const bufalo = ({ color = '#4c4a55' } = {}) => res('búfalo', { color, joroba: 0.5, cuerno: '#cfc3ad', astas: [[0.02, 0.27, 0.08, 0.07], [0.24, 0.24, 0.06, 0.07], [0.46, 0.08, 0.02, 0.05], [0.58, 0.24, 0.02, 0.03], [0.5, 0.4, 0.02, 0.005]] });
/** Llama y alpaca: cuello alto y lana. */
export function llama({ color = '#f2e3c9', name = 'llama', alpaca: baja = false } = {}) {
  const hy0 = baja ? 1.42 : 1.56, s = beast(name, { fur: hair(color, 1.5, 0.06), belly: color, legs: pale(color, 0.02), paw: '#5a4238', head: 0.2, headAt: [0, hy0, 0.52], body: [0.3, 0.3, 0.46], bodyY: 0.76, legR: 0.075, legX: 0.16, legZ: [0.28, -0.3], neckR: 0.13, snout: { w: 0.62, h: 0.56, d: 0.94, y: -0.04, z: 0.92, mat: 'cara', blend: 0.05 }, tail: { path: [[0, 0.92, -0.42, 0.08], [0, 0.84, -0.54, 0.05]] }, res: 82 }), { hy, hz, head: r } = s.info;
  s.mat('cara', pale(color, 0.05)).mat('lana', { color, color2: dark(color, 0.05), pattern: 'speckle', scale: 8, amount: 0.4, rough: 1 }).hard().soft('lana', 0.07, { noise: [0.03, 8, 3] }).ball([0, 0.82, -0.02], [0.35, 0.32, 0.46], 'lana', { bone: 'torso' }).limb([[0, 0.94, 0.38, baja ? 0.21 : 0.18], [0, hy - 0.2, hz - 0.03, baja ? 0.19 : 0.145]], 'lana', { bone: 'cabeza' }); if (baja) s.ball([0, hy + 0.16, hz - 0.01], [0.21, 0.17, 0.19], 'lana', { bone: 'cabeza' }); s.hard();
  s.bones2('oreja', 'cabeza', [0.1, hy + 0.17, hz - 0.05]).leaf([0.1, hy + (baja ? 0.24 : 0.14), hz - 0.05], baja ? 0.2 : 0.27, 0.1, 'pelo', { rot: [-8, 10, -12], bone: 'oreja.L', mirror: true, thick: 0.03, bend: -20 }).set({ bone: 'cabeza' }).eye([0.135, hy + 0.05, hz + r * 0.8], 0.046, { dir: [0.5, 0, 1], tall: 1.3, mirror: true }); nose(s, [0, hy + 0.0, hz + r * 1.8], 0.034, '#8a5a50'); smile(s, hy - 0.07, hz + r * 1.78, 0.06);
  if (!baja) { s.ball([0, 1.1, -0.02], [0.3, 0.05, 0.22], '#d8403a', { bone: 'torso' }).box([0.35, 0.92, -0.02], [0.04, 0.32, 0.4], { color: '#e2455a', color2: '#ffd23f', pattern: 'stripes', axis: 'y', scale: 11, amount: 0.4, wobble: 0 }, { bone: 'torso', mirror: true, round: 0.015 }); for (let i = 0; i < 4; i++) s.ball([0.36, 0.74, 0.13 - i * 0.1], 0.035, ['#3fb8a0', '#ffd23f', '#4a86e0', '#ff7f50'][i], { bone: 'torso', mirror: true }); }
  return s;
}
export const alpaca = ({ color = '#e9c79c' } = {}) => llama({ color, name: 'alpaca', alpaca: true });
export function poni({ color = '#e8b27a', crin = '#fff3df' } = {}) {
  const s = beast('poni', { fur: { color, rough: 0.8 }, belly: pale(color, 0.08), paw: '#5a4038', head: 0.26, headAt: [0, 1.12, 0.52], body: [0.3, 0.3, 0.45], bodyY: 0.6, legR: 0.09, legX: 0.17, legZ: [0.27, -0.29], neckR: 0.18, snout: { w: 0.66, h: 0.58, d: 0.86, y: -0.09, z: 0.9, mat: 'morro', blend: 0.07 }, tail: { path: [[0, 0.76, -0.42, 0.09], [0.02, 0.66, -0.62, 0.15], [0.04, 0.38, -0.68, 0.13], [0.04, 0.2, -0.62, 0.03]], mat: 'crin' } }), { hy, hz, head: r } = s.info;
  s.mat('morro', pale(color, 0.12)).mat('crin', hair(crin, 1.6, 0.09)).hard().soft('crin', 0.05, { noise: [0.02, 7, 3] }).limb([[0, hy + 0.27, hz + 0.08, 0.1], [0, hy + 0.2, hz - 0.18, 0.11], [0, hy - 0.08, hz - 0.3, 0.12], [0, hy - 0.32, hz - 0.36, 0.09]], 'crin', { bone: 'cabeza' }).limb([[0.02, hy + 0.27, hz + 0.1, 0.09], [0.07, hy + 0.16, hz + 0.24, 0.05]], 'crin', { bone: 'cabeza' }).limb([[0.08, hy + 0.1, hz - 0.2, 0.09], [0.19, hy - 0.14, hz - 0.22, 0.08], [0.2, hy - 0.34, hz - 0.2, 0.03]], 'crin', { bone: 'cabeza' }).hard();
  pointyEars(s, { h: 0.22, w: 0.1, x: 0.5, tilt: 10 }); s.set({ bone: 'cabeza' }).eye([0.165, hy + 0.05, hz + r * 0.72], 0.055, { dir: [0.5, 0, 1], tall: 1.3, mirror: true }).ball([0.075, hy - 0.05, hz + r * 1.7], [0.02, 0.026, 0.014], '#8a5a50', { mirror: true }); smile(s, hy - 0.16, hz + r * 1.64, 0.09); return s;
}
export function osoHormiguero({ color = '#77706c' } = {}) {
  const s = beast('oso hormiguero', { fur: hair(color, 1.5), belly: dark(color, 0.08), legs: '#d9d4cc', paw: '#35303a', head: 0.17, headAt: [0, 0.76, 0.6], body: [0.24, 0.26, 0.48], bodyY: 0.56, legR: 0.085, legX: 0.16, legZ: [0.3, -0.3], neckR: 0.16, res: 80 }), { hy, hz, head: r } = s.info;
  s.mat('cola', hair(dark(color, 0.05), 2, 0.14)); ['cola1', 'cola2', 'cola3'].forEach((n, i) => s.bone(n, i ? 'cola' + i : 'torso', [[0, 0.62, -0.44], [0, 0.66, -0.78], [0, 0.46, -1.06]][i])); s.set({ group: 'cuerpo' }).limb([[0, hy, hz + 0.06, 0.13], [0, hy - 0.12, hz + 0.36, 0.075], [0, hy - 0.34, hz + 0.62, 0.042]], 'pelo', { bone: 'cabeza', blend: 0.05 }).paint('limb', { path: [[0.12, 0.44, 0.52, 0.09], [0.24, 0.68, 0.28, 0.075], [0.22, 0.82, 0.0, 0.03]], bone: 'torso', mirror: true }, NEGRO).hard();
  s.soft('plumero', 0.08, { noise: [0.045, 7, 2] }).limb([[0, 0.62, -0.42, 0.1], [0, 0.7, -0.72, 0.22], [0, 0.56, -1.02, 0.24], [0, 0.26, -1.22, 0.1]], 'cola', { bones: ['cola1', 'cola2', 'cola3'], flat: 0.7 }).hard().bones2('oreja', 'cabeza', [0.13, hy + 0.12, hz - 0.03]).ball([0.13, hy + 0.13, hz - 0.04], [0.045, 0.05, 0.03], 'pelo', { bone: 'oreja.L', mirror: true });
  s.set({ bone: 'cabeza' }).eye([0.115, hy + 0.02, hz + r * 0.86], 0.03, { dir: [0.7, 0, 0.8], tall: 1.2, mirror: true }).ball([0, hy - 0.36, hz + 0.66], [0.036, 0.034, 0.03], NOSE); return s.tube([[0, hy - 0.39, hz + 0.65, 0.012], [0, hy - 0.5, hz + 0.76, 0.01], [0.03, hy - 0.52, hz + 0.88, 0.006]], '#e2607a');
}
export function wombat({ color = '#8f7763' } = {}) {
  const s = beast('wombat', { fur: hair(color), belly: pale(color, 0.08), head: 0.32, headAt: [0, 0.72, 0.44], body: [0.35, 0.32, 0.42], bodyY: 0.44, legR: 0.09, legX: 0.19, legZ: [0.24, -0.26], neckR: 0.24, snout: { w: 0.62, h: 0.48, d: 0.44, y: -0.08, z: 0.8 } }), { hy, hz, head: r } = s.info;
  s.hard().bones2('oreja', 'cabeza', [0.2, hy + 0.26, hz - 0.04]); pointyEars(s, { h: 0.2, w: 0.11, x: 0.6, inner: '#d9a39a', tilt: 18 }); s.set({ bone: 'cabeza' }).ball([0, hy + 0.0, hz + r * 1.18], [0.09, 0.065, 0.05], '#4a3634').eye([0.17, hy + 0.08, hz + r * 0.82], 0.042, { dir: [0.4, 0, 1], tall: 1.2, mirror: true }); smile(s, hy - 0.12, hz + r * 1.2, 0.08); return s;
}
export function mamut({ color = '#8d5b3d' } = {}) {
  const s = elefante({ color }), { hy, hz } = s.info; s.name = 'mamut'; s.materials.pelo = hair(color, 1.6, 0.1); s.materials.pata = hair(color, 1.6, 0.1); s.parts = s.parts.filter((p) => p.mat !== '#fbf2df');
  s.mat('lana', hair(dark(color, 0.05), 1.8, 0.12)).hard().soft('lana', 0.07, { noise: [0.045, 6, 4] }).ball([0, hy + 0.36, hz - 0.08], [0.24, 0.26, 0.24], 'lana', { bone: 'cabeza' }).ball([0, 1.1, -0.04], [0.36, 0.22, 0.42], 'lana', { bone: 'torso' }).hard();
  for (let i = 0; i < 6; i++) s.leaf([0.38, 0.72, 0.38 - i * 0.16], 0.42, 0.24, 'lana', { rot: [180, 0, 7], bone: 'torso', mirror: true, thick: 0.06 });
  return s.set({ bone: 'cabeza' }).tube([[0.16, hy - 0.18, hz + 0.28, 0.065], [0.32, hy - 0.52, hz + 0.56, 0.06], [0.36, hy - 0.5, hz + 0.94, 0.045], [0.2, hy - 0.16, hz + 1.12, 0.008]], '#fbf2df', { mirror: true });
}

// ------------------------------------------------------------ dinosaurios

const skin = (color, k = 0.12, scale = 5) => ({ color, color2: dark(color, k), pattern: 'speckle', scale, amount: 0.4, rough: 0.6 });
const claws = (s, x, z, r, bone) => { for (const d of [-0.5, 0, 0.5]) s.ball([x + d * r, r * 0.34, z + r * 1.62], [r * 0.24, r * 0.26, r * 0.22], '#f3e8cc', { bone, mirror: true }); };
export function triceratops({ color = '#5b9c93', color2 = '#f3dca6' } = {}) {
  const s = beast('triceratops', { fur: skin(color), belly: color2, legs: color, head: 0.3, headAt: [0, 0.86, 0.72], body: [0.42, 0.4, 0.6], bodyY: 0.62, legR: 0.13, legX: 0.24, legZ: [0.34, -0.36], neckR: 0.27, snout: { w: 0.66, h: 0.66, d: 0.84, y: -0.1, z: 0.86, mat: 'pelo', blend: 0.08 }, tail: { path: [[0, 0.62, -0.52, 0.2], [0.04, 0.42, -0.9, 0.12], [0.1, 0.34, -1.22, 0.03]] }, res: 84 }), { hy, hz, head: r } = s.info;
  s.mat('gola', { color: '#e8804a', color2: '#f6c25b', pattern: 'spots', scale: 5, amount: 0.4, rough: 0.6 }).hard().set({ bone: 'cabeza' }); const rim = Array.from({ length: 25 }, (_, i) => { const a = -0.32 + (i / 24) * (Math.PI + 0.64), q = 0.56 + (i % 2 ? 0.045 : 0); return [Math.cos(a) * q, Math.sin(a) * q]; });
  s.extrude([0, hy + 0.04, hz - 0.1], rim, 0.08, 'gola', { bevel: 0.025, rot: [-24, 0, 0] }).tube([[0.13, hy + 0.2, hz + 0.16, 0.065], [0.19, hy + 0.42, hz + 0.42, 0.045], [0.2, hy + 0.56, hz + 0.74, 0.006]], '#f6edd6', { mirror: true }).tube([[0, hy + 0.06, hz + r * 1.36, 0.055], [0, hy + 0.24, hz + r * 1.56, 0.006]], '#f6edd6').ball([0, hy - 0.12, hz + r * 1.64], [0.11, 0.12, 0.09], '#d9b36c');
  claws(s, 0.25, 0.34, 0.13, 'corvaD.L'); claws(s, 0.25, -0.36, 0.13, 'corvaT.L'); s.set({ bone: 'cabeza' }).eye([0.2, hy + 0.08, hz + r * 0.84], 0.05, { style: 'big', iris: '#f3b63a', dir: [0.6, 0, 1], tall: 1.1, mirror: true }); smile(s, hy - 0.24, hz + r * 1.5, 0.15, dark(color, 0.24)); return s;
}
export function estegosaurio({ color = '#7fae54', color2 = '#f0dfa4' } = {}) {
  const s = beast('estegosaurio', { fur: skin(color), belly: color2, legs: color, head: 0.18, headAt: [0, 0.66, 0.92], body: [0.36, 0.42, 0.58], bodyY: 0.66, legR: 0.115, legX: 0.21, legZ: [0.32, -0.32], neckR: 0.15, snout: { w: 0.72, h: 0.62, d: 0.9, y: -0.03, z: 0.86, mat: 'pelo', blend: 0.05 }, tail: { path: [[0, 0.66, -0.5, 0.2], [0.02, 0.5, -0.88, 0.12], [0.06, 0.52, -1.24, 0.045]] }, res: 86 }), { hy, hz, head: r } = s.info;
  s.hard(); [[0.86, 0.62, 0.13], [1.04, 0.42, 0.2], [1.13, 0.18, 0.27], [1.14, -0.08, 0.29], [1.06, -0.34, 0.25], [0.88, -0.58, 0.18], [0.7, -0.8, 0.12]].forEach(([y, z, q], i) => s.extrude([i % 2 ? 0.07 : -0.07, y - 0.05, z], [[-q * 0.42, 0], [q * 0.42, 0], [q * 0.72, q * 0.7], [0, q * 1.7], [-q * 0.72, q * 0.7]], 0.045, { color: '#ef8a48', color2: '#d9563c', pattern: 'gradient', axis: 'y', from: 0.8, to: 1.6 }, { bevel: 0.015, rot: [0, -90, i % 2 ? 0 : 0], bone: z < -0.7 ? 'cola1' : 'torso' }));
  for (const z of [-1.08, -1.24]) s.cone([0.06, 0.52, z], 0.04, 0.27, '#f6edd6', { rot: [-24, 0, -58], bone: 'cola2' }).cone([0.06, 0.52, z], 0.04, 0.27, '#f6edd6', { rot: [-24, 0, 58], bone: 'cola2' }); claws(s, 0.22, 0.32, 0.115, 'corvaD.L'); claws(s, 0.22, -0.32, 0.115, 'corvaT.L');
  s.set({ bone: 'cabeza' }).eye([0.12, hy + 0.06, hz + r * 0.7], 0.042, { dir: [0.6, 0, 1], tall: 1.2, mirror: true }).ball([0.045, hy + 0.02, hz + r * 1.72], [0.014, 0.016, 0.01], dark(color, 0.26), { mirror: true }); smile(s, hy - 0.07, hz + r * 1.7, 0.08, dark(color, 0.26)); return s;
}
/** Cuellilargos: con el cuello en alto (braquiosaurio) o echado hacia delante (diplodocus). */
export function braquiosaurio({ color = '#6f9fd0', color2 = '#eef0d4', name = 'braquiosaurio', bajo = false } = {}) {
  const H = bajo ? [0, 1.44, 1.3] : [0, 1.98, 0.86], s = beast(name, { fur: spotty(color, dark(color, 0.12), 3.4, 0.3), belly: color2, legs: color, head: 0.19, headAt: H, body: [0.38, 0.38, 0.56], bodyY: 0.76, legR: 0.125, legX: 0.23, legZ: [0.32, -0.34], neckR: 0.05, snout: { w: 0.8, h: 0.62, d: 0.8, y: -0.05, z: 0.86, mat: 'pelo', blend: 0.05 }, tail: { path: [[0, 0.76, -0.5, 0.22], [0.02, 0.5, -0.94, 0.14], [0.1, 0.34, -1.34, 0.08], [0.24, 0.4, -1.66, 0.02]] }, res: 88 }), { hy, hz, head: r } = s.info;
  s.bone('cuello', 'torso', [0, 1.0, 0.44]); s.set({ group: 'cuerpo' }).limb(bajo ? [[0, 0.88, 0.34, 0.26], [0, 1.2, 0.68, 0.16], [0, 1.38, 1.0, 0.115], [0, 1.42, 1.22, 0.105]] : [[0, 0.88, 0.34, 0.26], [0, 1.26, 0.58, 0.17], [0, 1.66, 0.68, 0.125], [0, 1.92, 0.78, 0.11]], 'pelo', { bone: 'cabeza', blend: 0.08 }).hard(); claws(s, 0.24, 0.32, 0.125, 'corvaD.L'); claws(s, 0.24, -0.34, 0.125, 'corvaT.L');
  s.set({ bone: 'cabeza' }).eye([0.13, hy + 0.06, hz + r * 0.72], 0.044, { dir: [0.6, 0, 1], tall: 1.25, mirror: true }).ball([0.05, hy + 0.02, hz + r * 1.62], [0.015, 0.018, 0.012], dark(color, 0.26), { mirror: true }); smile(s, hy - 0.08, hz + r * 1.6, 0.09, dark(color, 0.26)); return s;
}
export const diplodocus = ({ color = '#b7a24f', color2 = '#f3ebc4' } = {}) => braquiosaurio({ color, color2, name: 'diplodocus', bajo: true });
export function anquilosaurio({ color = '#b0804e', color2 = '#efd9a8' } = {}) {
  const s = beast('anquilosaurio', { fur: skin(color), belly: color2, legs: color, head: 0.23, headAt: [0, 0.54, 0.76], body: [0.48, 0.3, 0.58], bodyY: 0.46, legR: 0.11, legX: 0.28, legZ: [0.32, -0.32], neckR: 0.2, snout: { w: 0.78, h: 0.62, d: 0.66, y: -0.05, z: 0.8, mat: 'pelo' }, tail: { path: [[0, 0.46, -0.52, 0.16], [0, 0.34, -0.88, 0.1], [0, 0.36, -1.18, 0.07]] }, res: 82 }), { hy, hz, head: r } = s.info;
  s.hard().set({ bone: 'torso' }); for (let k = 0; k < 4; k++) for (let i = -2; i <= 2; i++) { const z = 0.34 - k * 0.24, a = i * 0.5; s.cone([Math.sin(a) * 0.44, 0.46 + Math.cos(a) * (0.27 - Math.abs(z) * 0.1), z], 0.07, i === 0 ? 0.1 : 0.13, '#f0dcae', { rot: [0, 0, -a * 57.3], tip: 0.012, seg: 6 }); }
  for (const z of [0.36, 0.08, -0.2]) s.cone([0.44, 0.44, z], 0.06, 0.2, '#f0dcae', { rot: [0, 0, -96], mirror: true, seg: 6 }); s.ball([0, 0.38, -1.28], [0.2, 0.13, 0.17], '#8a6240', { bone: 'cola2' }).ball([0.12, 0.4, -1.3], [0.12, 0.1, 0.12], '#8a6240', { bone: 'cola2', mirror: true });
  s.set({ bone: 'cabeza' }).cone([0.17, hy + 0.12, hz - 0.08], 0.05, 0.15, '#f0dcae', { rot: [-40, 0, -50], mirror: true }).eye([0.155, hy + 0.07, hz + r * 0.7], 0.042, { style: 'big', iris: '#e2a53a', dir: [0.6, 0, 1], tall: 1.1, mirror: true }).ball([0.05, hy + 0.0, hz + r * 1.42], [0.016, 0.018, 0.012], '#5a3a24', { mirror: true }); smile(s, hy - 0.1, hz + r * 1.38, 0.12, '#5a3a24'); return s;
}
/** Corredores de dos patas, con el cuerpo tumbado y la cola larga. */
function teropodo(name, { color, color2, hocico = 0.34, vela = 0, plumas = false, res: q = 88, alto = 0.86 }) {
  const s = new Sculpt(name, { rig: 'bipedo', res: q }); s.mat('piel', { color, color2: dark(color, 0.16), pattern: 'stripes', axis: 'z', scale: 3.6, amount: 0.3, wobble: 0.6, rough: 0.55 }).mat('panza', color2).mat('pluma', { color: '#e2653f', color2: '#f3b63f', pattern: 'gradient', axis: 'y', from: alto, to: alto + 0.6 }).mat('garra', '#f6edd6');
  s.bone('torso', 'root', [0, alto, 0]).bone('cabeza', 'torso', [0, alto + 0.24, 0.42]).bones2('pierna', 'root', [0.16, alto - 0.04, -0.06]).bones2('rodilla', 'pierna', [0.18, alto * 0.5, 0.06]).bones2('brazo', 'torso', [0.17, alto + 0.02, 0.3]); ['cola1', 'cola2', 'cola3'].forEach((n, i) => s.bone(n, i ? 'cola' + i : 'torso', [[0, alto + 0.02, -0.32], [0, alto + 0.04, -0.7], [0, alto + 0.12, -1.06]][i]));
  s.soft('cuerpo', 0.1).ball([0, alto, 0.02], [0.23, 0.25, 0.4], 'piel', { bone: 'torso' }).limb([[0, alto + 0.08, 0.32, 0.17], [0, alto + 0.32, 0.5, 0.125], [0, alto + 0.5, 0.54, 0.13]], 'piel', { bone: 'cabeza' }).ball([0, alto + 0.56, 0.6], [0.17, 0.16, 0.2], 'piel', { bone: 'cabeza', blend: 0.06 }).limb([[0, alto + 0.52, 0.72, 0.12], [0, alto + 0.47, 0.72 + hocico, 0.075]], 'piel', { bone: 'cabeza', blend: 0.05 });
  s.limb([[0, alto, -0.24, 0.17], [0, alto + 0.03, -0.66, 0.09], [0, alto + 0.12, -1.06, 0.05], [0, alto + 0.24, -1.42, 0.016]], 'piel', { bones: ['cola1', 'cola2', 'cola3'] }).limb([[0.15, alto - 0.04, -0.06, 0.15], [0.19, alto * 0.52, 0.08, 0.085], [0.19, 0.2, -0.08, 0.05], [0.19, 0.06, 0.0, 0.05]], 'piel', { bones: ['pierna.L', 'rodilla.L', 'rodilla.L'], mirror: true, blend: 0.05 }).ball([0.19, 0.045, 0.08], [0.075, 0.04, 0.15], 'piel', { bone: 'rodilla.L', mirror: true, blend: 0.03 });
  s.limb([[0.17, alto + 0.0, 0.3, 0.055], [0.25, alto - 0.14, 0.38, 0.04], [0.23, alto - 0.14, 0.54, 0.035]], 'piel', { bone: 'brazo.L', mirror: true, blend: 0.03 }).paint('limb', { path: [[0, alto - 0.18, -0.24, 0.1], [0, alto - 0.2, 0.2, 0.13], [0, alto + 0.1, 0.52, 0.1], [0, alto + 0.42, 0.66, 0.08], [0, alto + 0.38, 0.72 + hocico, 0.05]], bone: 'torso' }, 'panza').hard();
  for (const x of [-0.05, 0, 0.05]) s.cone([0.19 + x, 0.035, 0.2], 0.018, 0.07, 'garra', { rot: [98, 0, 0], bone: 'rodilla.L', mirror: true }); for (const x of [-0.025, 0.025]) s.cone([0.23 + x, alto - 0.15, 0.56], 0.012, 0.07, 'garra', { rot: [130, 0, 0], bone: 'brazo.L', mirror: true });
  if (plumas) { for (const [i, a] of [-22, 0, 22].entries()) s.leaf([0, alto + 0.68, 0.52], 0.2 + (i === 1 ? 0.06 : 0), 0.09, 'pluma', { rot: [-46, 0, a], bone: 'cabeza', thick: 0.03 }); for (let i = 0; i < 4; i++) s.leaf([0.22 + i * 0.01, alto - 0.05 - i * 0.03, 0.32 + i * 0.05], 0.26, 0.1, 'pluma', { rot: [-150 + i * 8, 0, -18], bone: 'brazo.L', mirror: true, thick: 0.025 }); for (const a of [-24, -8, 8, 24]) s.leaf([0, alto + 0.2, -1.34], 0.32, 0.12, 'pluma', { rot: [-76, a, 0], bone: 'cola3', thick: 0.025 }); }
  if (vela) { const n = 14, out = [[-0.62, -0.06], [0.44, -0.06]]; for (let i = 0; i <= n; i++) { const t = i / n; out.push([0.44 - t * 1.06, 0.05 + Math.sin(t * Math.PI) ** 0.8 * vela + (i % 2 ? 0.02 : 0)]); } s.extrude([0, alto + 0.2, -0.06], out, 0.045, { color: '#e2653f', color2: '#f6c25b', pattern: 'stripes', axis: 'z', scale: 9, amount: 0.32, wobble: 0.06 }, { bevel: 0.014, rot: [0, -90, 0], bone: 'torso' }); }
  const hy = alto + 0.56, hz = 0.6; s.set({ bone: 'cabeza' }).eye([0.13, hy + 0.05, hz + 0.1], 0.046, { style: 'slit', iris: '#ffd23f', dir: [0.7, 0.05, 0.8], tall: 1.05, mirror: true }).ball([0.035, hy - 0.04, hz + 0.18 + hocico], [0.014, 0.014, 0.012], dark(color, 0.28), { mirror: true }).line([[0.02, hy - 0.13, hz + 0.18 + hocico], [0.09, hy - 0.11, hz + 0.14 + hocico * 0.5], [0.12, hy - 0.06, hz + 0.12]], 0.012, dark(color, 0.28), { mirror: true });
  for (let i = 0; i < 4; i++) s.cone([0.05 + i * 0.014, hy - 0.115, hz + 0.15 + hocico * (0.94 - i * 0.24)], 0.013, 0.04, DIENTE, { rot: [180, 0, 0], mirror: true, seg: 5 });
  return s.anchor('cabeza', [0, hy + 0.15, hz], { bone: 'cabeza', size: 0.55 }).anchor('cara', [0, hy + 0.05, hz + 0.2], { bone: 'cabeza', size: 0.55 }).anchor('cuello', [0, alto + 0.3, 0.48], { bone: 'cabeza', size: 0.75, rot: [20, 0, 0] }).anchor('lomo', [0, alto + 0.24, -0.04], { bone: 'torso' }).anchor('mano', [0.23, alto - 0.14, 0.58], { bone: 'brazo.L', size: 0.6 });
}
export const velociraptor = ({ color = '#c98548', color2 = '#f6e3bd' } = {}) => teropodo('velociraptor', { color, color2, plumas: true });
export const espinosaurio = ({ color = '#6f8f7a', color2 = '#eadfb6' } = {}) => teropodo('espinosaurio', { color, color2, hocico: 0.52, vela: 0.62 });
export function pterodactilo({ color = '#8d7bb8', color2 = '#f2b56a' } = {}) {
  const s = new Sculpt('pterodáctilo', { rig: 'ave', res: 84 }); s.mat('piel', skin(color)).mat('ala', { color: color2, color2: dark(color2, 0.1), pattern: 'gradient', axis: 'x', from: 0, to: 1, rough: 0.6, sss: 0.4 }).mat('pico', '#e8cf9c');
  s.bone('torso', 'root', [0, 0.72, 0]).bone('cabeza', 'torso', [0, 0.92, 0.2]).bones2('ala', 'torso', [0.14, 0.82, 0.08]).bones2('ala2', 'ala', [0.62, 0.98, 0]).bones2('pierna', 'root', [0.08, 0.54, -0.12]).bone('cola1', 'torso', [0, 0.62, -0.24]);
  s.soft('c', 0.08).ball([0, 0.72, -0.02], [0.18, 0.19, 0.3], 'piel', { bone: 'torso' }).limb([[0, 0.8, 0.18, 0.11], [0, 1.02, 0.32, 0.085]], 'piel', { bone: 'cabeza' }).ball([0, 1.1, 0.4], [0.14, 0.13, 0.18], 'piel', { bone: 'cabeza', blend: 0.05 }).limb([[0.08, 0.62, -0.16, 0.055], [0.11, 0.36, -0.22, 0.035], [0.11, 0.06, -0.16, 0.03]], 'piel', { bone: 'pierna.L', mirror: true, blend: 0.03 }).hard();
  s.tube([[0, 1.08, 0.54, 0.075], [0, 1.02, 0.98, 0.012]], 'pico', { bone: 'cabeza' }).tube([[0, 1.16, 0.3, 0.075], [0, 1.4, 0.02, 0.04], [0, 1.5, -0.2, 0.008]], '#e2653f', { bone: 'cabeza' }).eye([0.115, 1.14, 0.47], 0.042, { style: 'big', iris: '#ffd23f', bone: 'cabeza', dir: [0.7, 0, 0.8], tall: 1.1, mirror: true });
  s.tube([[0.12, 0.84, 0.1, 0.05], [0.6, 1.06, 0.12, 0.038], [1.24, 0.98, -0.12, 0.01]], 'piel', { bone: 'ala.L', mirror: true }).extrude([0.08, 0.72, 0.02], [[0, 0.12], [0.52, 0.33], [1.16, 0.24], [0.94, 0.06], [0.7, 0.02], [0.52, -0.12], [0.3, -0.1], [0.06, -0.2]], 0.03, 'ala', { bevel: 0.01, rot: [-26, 0, 0], bone: 'ala.L', mirror: true }); for (const x of [-0.03, 0, 0.03]) s.cone([0.58 + x, 1.08, 0.16], 0.012, 0.07, '#f6edd6', { rot: [40, 0, 0], bone: 'ala.L', mirror: true });
  return s.anchor('cabeza', [0, 1.22, 0.42], { bone: 'cabeza', size: 0.42 }).anchor('cara', [0, 1.14, 0.56], { bone: 'cabeza', size: 0.42 }).anchor('cuello', [0, 0.94, 0.27], { bone: 'cabeza', size: 0.5 }).anchor('lomo', [0, 0.9, -0.06], { bone: 'torso' });
}
export function plesiosaurio({ color = '#4f93a8', color2 = '#e6efd8' } = {}) {
  const s = new Sculpt('plesiosaurio', { rig: 'pez', res: 84 }); s.mat('piel', skin(color)).mat('panza', color2).bone('torso', 'root', [0, 0.46, 0]).bone('cola1', 'torso', [0, 0.44, -0.4]).bone('cola2', 'cola1', [0, 0.4, -0.72]).bones2('aleta', 'torso', [0.3, 0.38, 0.24]);
  s.soft('c', 0.1).ball([0, 0.46, 0], [0.34, 0.28, 0.5], 'piel', { bone: 'torso' }).limb([[0, 0.44, -0.36, 0.2], [0, 0.38, -0.72, 0.09], [0, 0.4, -1.0, 0.02]], 'piel', { bones: ['cola1', 'cola2'] }).limb([[0, 0.54, 0.34, 0.2], [0, 0.86, 0.62, 0.115], [0, 1.24, 0.66, 0.095], [0, 1.44, 0.72, 0.1]], 'piel', { bone: 'torso' }).ball([0, 1.48, 0.82], [0.13, 0.12, 0.19], 'piel', { bone: 'torso', blend: 0.05 }).paint('ball', { at: [0, 0.24, 0.02], size: [0.3, 0.18, 0.5], bone: 'torso' }, 'panza').hard();
  for (const [z, l] of [[0.24, 0.5], [-0.26, 0.38]]) s.leaf([0.28, 0.38, z], l, 0.22, 'piel', { rot: [-20, 20, -112], bone: 'aleta.L', mirror: true, thick: 0.05, bend: 14 });
  return s.set({ bone: 'torso' }).eye([0.105, 1.53, 0.89], 0.038, { dir: [0.7, 0, 0.8], tall: 1.2, mirror: true }).line([[0, 1.42, 1.0], [0.08, 1.43, 0.94], [0.12, 1.46, 0.82]], 0.011, dark(color, 0.26), { mirror: true }).anchor('cabeza', [0, 1.6, 0.8], { bone: 'torso', size: 0.4 }).anchor('cara', [0, 1.52, 0.98], { bone: 'torso', size: 0.4 }).anchor('cuello', [0, 1.1, 0.65], { bone: 'torso', size: 0.55 });
}

/** Bola de pelo con patitas: sirve de pulga, garrapata o «bicho» simpático. */
export function bichito({ color = '#7a4a3a', name = 'pulga', patas = 3, r = 0.34 } = {}) {
  const s = new Sculpt(name, { rig: 'cuadrupedo', res: 70 }); s.mat('piel', { color, rough: 0.3 }).bone('torso', 'root', [0, 0.46, 0]).bone('cabeza', 'torso', [0, 0.52, 0.2]).bones2('pataD', 'torso', [0.2, 0.34, 0.1]).bones2('pataT', 'torso', [0.2, 0.34, -0.12]);
  s.ball([0, 0.48, -0.04], [r * 0.92, r, r * 1.18], 'piel', { bone: 'torso' }); for (let i = 1; i < 4; i++) s.torus([0, 0.48, -0.04 - i * r * 0.26], r * (0.98 - i * 0.12), 0.014, dark(color, 0.14), { bone: 'torso' });
  for (let i = 0; i < patas; i++) { const z = 0.2 - i * 0.2, back = i === patas - 1 ? 0.14 : 0; s.tube([[0.2, 0.36, z, 0.035], [0.42 + back * 0.4, 0.38 + back, z * 1.5, 0.028], [0.46, 0.03, z * 1.9 - back, 0.016]], 'piel', { bone: i % 2 ? 'pataT.L' : 'pataD.L', mirror: true, smooth: false }); }
  s.set({ bone: 'cabeza' }).eye([0.12, 0.58, 0.31], 0.085, { style: 'big', iris: '#2b2430', dir: [0.35, 0.05, 1], tall: 1.05, mirror: true }).tube([[0.07, 0.76, 0.22, 0.014], [0.14, 0.94, 0.32, 0.012]], 'piel', { mirror: true }).ball([0.145, 0.95, 0.325], 0.03, '#ffd23f', { mirror: true }); smile(s, 0.42, 0.35, 0.09, dark(color, 0.26));
  return s.anchor('cabeza', [0, 0.82, 0], { bone: 'cabeza', size: 0.75 }).anchor('cara', [0, 0.56, 0.36], { bone: 'cabeza', size: 0.75 });
}
void TAU; void wingPair;
