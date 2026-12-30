// Criaturas. Cada función recibe opciones ({ color, color2, … }) y devuelve una figura.
// Medidas: suelo en y = 0, mirando hacia +Z, altura aproximada entre 1 y 2.
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex, mixHex } from '../core/color.js';

const dark = (c, k = 0.16) => shiftHex(c, { light: -k, hue: -6 });
const pale = (c, k = 0.14) => shiftHex(c, { light: k, chroma: 0.75 });

// ------------------------------------------------------------ cuadrúpedos

// Base común: cuerpo, patas con rodilla, cabeza grande y cola por tramos.
function beast(name, o) {
  const {
    fur, belly, legs = fur, paw = legs, head = 0.36, headAt = [0, 0.98, 0.5], body = [0.29, 0.28, 0.44], bodyY = 0.56, legR = 0.095, legX = 0.17,
    legZ = [0.27, -0.29], snout = null, tail = null, neckR = 0.17, blend = 0.12, res = 72,
  } = o;
  const s = new Sculpt(name, { rig: 'cuadrupedo', res });
  s.mat('pelo', fur).mat('panza', belly).mat('pata', legs).mat('garra', paw);
  const [hx, hy, hz] = headAt;
  s.bone('torso', 'root', [0, bodyY, 0]).bone('cabeza', 'torso', [0, bodyY + 0.16, body[2] * 0.72]);
  s.bones2('pataD', 'torso', [legX, bodyY - 0.04, legZ[0]]).bones2('corvaD', 'pataD', [legX, bodyY * 0.45, legZ[0]]);
  s.bones2('pataT', 'torso', [legX, bodyY - 0.04, legZ[1]]).bones2('corvaT', 'pataT', [legX, bodyY * 0.45, legZ[1]]);
  s.soft('cuerpo', blend);
  s.ball([0, bodyY, 0], body, 'pelo', { bone: 'torso' });
  s.ball([0, bodyY + 0.02, body[2] * 0.45], [body[0] * 0.94, body[1] * 1.02, body[2] * 0.55], 'pelo', { bone: 'torso' });
  s.limb([[0, bodyY + 0.1, body[2] * 0.6, neckR * 1.05], [hx, hy - head * 0.35, hz - head * 0.3, neckR]], 'pelo', { bones: ['cabeza'] });
  for (const [z, b, k] of [[legZ[0], 'D', 1], [legZ[1], 'T', 1.18]]) {
    s.limb([[legX, bodyY - 0.06, z, legR * 1.25 * k], [legX + 0.01, bodyY * 0.45, z, legR], [legX + 0.01, legR * 0.95, z + 0.015, legR * 0.95]], 'pata', { bones: [`pata${b}.L`, `corva${b}.L`], mirror: true, blend: 0.07 });
    s.ball([legX + 0.012, legR * 0.72, z + legR * 0.5], [legR * 1.1, legR * 0.75, legR * 1.35], 'garra', { bone: `corva${b}.L`, mirror: true, blend: 0.04 });
  }
  s.ball([hx, hy, hz], [head * 1.08, head * 0.94, head * 0.95], 'pelo', { bone: 'cabeza', blend: 0.06 });
  if (snout) s.ball([hx, hy + (snout.y ?? -head * 0.32), hz + head * (snout.z ?? 0.78)], [head * snout.w, head * snout.h, head * snout.d], snout.mat || 'panza', { bone: 'cabeza', blend: snout.blend ?? 0.05 });
  s.paint('ball', { at: [0, bodyY - body[1] * 0.75, 0.02], size: [body[0] * 0.72, body[1] * 0.7, body[2] * 0.95], bone: 'torso' }, 'panza');
  s.paint('ball', { at: [0, bodyY - 0.02, body[2] * 1.1], size: [body[0] * 0.62, body[1] * 0.85, 0.2], bone: 'torso' }, 'panza');
  if (tail) {
    const names = ['cola1', 'cola2', 'cola3', 'cola4'].slice(0, tail.path.length - 1);
    names.forEach((n, i) => s.bone(n, i ? names[i - 1] : 'torso', tail.path[i].slice(0, 3)));
    s.limb(tail.path, tail.mat || 'pelo', { bones: names, blend: 0.06 });
    if (tail.tip) s.limb([tail.path.at(-2), tail.path.at(-1)].map((p, i) => [p[0], p[1], p[2], p[3] * (i ? 1.04 : 0.6)]), tail.tip, { bone: names.at(-1), blend: 0.02 });
  }
  s.anchor('cabeza', [hx, hy + head * 0.86, hz - head * 0.05], { bone: 'cabeza', size: head / 0.36, rot: [-6, 0, 0] });
  s.anchor('cara', [hx, hy + head * 0.12, hz + head * 0.86], { bone: 'cabeza', size: head / 0.36 });
  s.anchor('cuello', [hx * 0.6, bodyY + 0.2, body[2] * 0.72], { bone: 'cabeza', size: neckR / 0.17, rot: [38, 0, 0] });
  s.anchor('lomo', [0, bodyY + body[1] * 0.95, -0.02], { bone: 'torso', size: body[0] / 0.29 });
  s.anchor('mano', [0.34, 0.36, body[2] + 0.12], { bone: 'cabeza', size: 0.85, rot: [0, 0, -34] });
  s.info = { hx, hy, hz, head, bodyY, body };
  return s;
}

function catLikeFace(s, { eye = {}, nose = '#d9667a', whiskers = true, noseY = -0.2, gap = 0.46 } = {}) {
  const { hx, hy, hz, head } = s.info;
  s.set({ bone: 'cabeza', mirror: false });
  s.eye([hx + head * gap, hy + head * 0.04, hz + head * 0.8], head * 0.21, { dir: [0.28, 0.04, 1], tall: 1.25, mirror: true, ...eye });
  s.hard().ball([hx, hy + head * noseY, hz + head * 1.02], [head * 0.1, head * 0.07, head * 0.07], nose);
  const y = hy + head * (noseY - 0.08), z = hz + head * 1.04;
  s.line([[hx, y, z], [hx + head * 0.07, y - head * 0.09, z - 0.01], [hx + head * 0.19, y - head * 0.06, z - 0.035]], 0.011, '#4a2b35', { mirror: true });
  if (whiskers) for (const a of [0.02, -0.1]) s.line([[hx + head * 0.42, y + head * a, z - 0.07], [hx + head * 1.15, y + head * (a * 2.4 + 0.02), z - 0.17]], 0.006, '#fff7ea', { mirror: true, free: true });
  return s;
}

function pointyEars(s, { mat = 'pelo', inner = '#e79aa2', h = 0.34, w = 0.17, x = 0.56, tilt = 16, back = 0 } = {}) {
  const { hx, hy, hz, head } = s.info, at = [hx + head * x, hy + head * 0.52, hz - head * 0.08 - back];
  s.bones2('oreja', 'cabeza', at);
  const out = [[-w, 0], [w, 0], [w * 0.55, h * 0.62], [0, h], [-w * 0.75, h * 0.55]];
  s.extrude(at, out.map(([a, b]) => [a * head / 0.36, b * head / 0.36]), 0.09 * head / 0.36, mat, { bevel: 0.03, bone: 'oreja.L', rot: [-8, 14, -tilt], mirror: true });
  s.extrude([at[0] + 0.004, at[1] + 0.02, at[2] + 0.036 * head / 0.36], out.map(([a, b]) => [a * 0.62 * head / 0.36, b * 0.72 * head / 0.36]), 0.05 * head / 0.36, inner, { bevel: 0.015, bone: 'oreja.L', rot: [-8, 14, -tilt], mirror: true });
  return s;
}

export function gato({ color = '#f0983e', color2, ojos = '#57b36a' } = {}) {
  const fur = { color, color2: color2 || dark(color, 0.13), pattern: 'stripes', axis: 'z', scale: 3.4, amount: 0.3, wobble: 0.5, rough: 0.85 };
  const s = beast('gato', {
    fur, belly: '#fff3df', legs: color, paw: '#fff3df', snout: { w: 0.44, h: 0.32, d: 0.3 },
    tail: { path: [[0, 0.66, -0.4, 0.07], [0.02, 0.84, -0.62, 0.07], [0.08, 1.1, -0.66, 0.07], [0.16, 1.3, -0.56, 0.075], [0.2, 1.36, -0.44, 0.07]], mat: 'pelo', tip: 'garra' },
  });
  pointyEars(s);
  return catLikeFace(s, { eye: { style: 'dot', iris: ojos } });
}

export function tigre({ color = '#ef8a2c', color2 = '#2f2430' } = {}) {
  const s = beast('tigre', {
    fur: { color, color2, pattern: 'stripes', axis: 'z', scale: 3.8, amount: 0.3, wobble: 0.7, rough: 0.85 }, belly: '#fff4e2', legs: { color, color2, pattern: 'stripes', axis: 'y', scale: 7, amount: 0.25, wobble: 0.5 }, paw: '#fff4e2',
    head: 0.38, body: [0.32, 0.31, 0.5], legR: 0.115, snout: { w: 0.5, h: 0.36, d: 0.32 },
    tail: { path: [[0, 0.66, -0.46, 0.065], [0.04, 0.62, -0.74, 0.065], [0.08, 0.78, -0.96, 0.065], [0.1, 1.02, -0.98, 0.07]], mat: 'pata' },
  });
  const { hx, hy, hz, head } = s.info;
  s.bones2('oreja', 'cabeza', [head * 0.62, hy + head * 0.66, hz - 0.04]);
  s.ball([head * 0.62, hy + head * 0.72, hz - 0.04], [0.12, 0.13, 0.06], 'pelo', { bone: 'oreja.L', mirror: true, group: null });
  s.ball([head * 0.62, hy + head * 0.72, hz], [0.07, 0.08, 0.04], '#f3b9b0', { bone: 'oreja.L', mirror: true, group: null });
  s.set({ bone: 'cabeza' });
  for (const y of [0.5, 0.68]) s.limb([[-0.09, hy + head * y, hz + head * (0.86 - y * 0.3), 0.022], [0.09, hy + head * y, hz + head * (0.86 - y * 0.3), 0.022]], color2, { op: 'paint', group: 'cuerpo' });
  void hx;
  return catLikeFace(s, { eye: { style: 'big', iris: '#e6b82f' } });
}

export function leon({ color = '#e5a64a', melena = '#a8552b' } = {}) {
  const s = beast('león', {
    fur: { color, rough: 0.85 }, belly: '#fbe7c2', head: 0.35, body: [0.31, 0.31, 0.5], legR: 0.115, snout: { w: 0.5, h: 0.36, d: 0.34 },
    tail: { path: [[0, 0.66, -0.46, 0.05], [0.04, 0.6, -0.74, 0.045], [0.08, 0.76, -0.94, 0.045], [0.1, 0.96, -0.96, 0.045]] },
  });
  const { hy, hz, head } = s.info;
  s.ball([0.1, 1.02, -0.96], [0.09, 0.12, 0.09], melena, { bone: 'cola3', group: null });
  s.mat('melena', { color: melena, color2: dark(melena, 0.1), pattern: 'fur', scale: 1.4, rough: 0.95 });
  s.soft('melena', 0.09, { noise: [0.018, 9, 3] }).set({ bone: 'cabeza' });
  s.ball([0, hy, hz - 0.16], [0.46, 0.46, 0.22], 'melena');
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; s.ball([Math.sin(a) * 0.42, hy + Math.cos(a) * 0.42, hz - 0.1], [0.13, 0.13, 0.13], 'melena'); }
  s.ball([0, 0.72, 0.36], [0.27, 0.3, 0.22], 'melena', { bone: 'torso' });
  s.hard().set({ bone: 'cabeza' });
  s.ball([head * 0.72, hy + head * 0.82, hz + 0.0], [0.1, 0.1, 0.06], 'pelo', { mirror: true });
  return catLikeFace(s, { eye: { style: 'dot', iris: '#c98a2d' }, nose: '#6d3b34' });
}

export function zorro({ color = '#ea6b2a' } = {}) {
  const s = beast('zorro', {
    fur: { color, rough: 0.85 }, belly: '#fff2e0', legs: '#4a2c33', paw: '#3a2229', head: 0.33, headAt: [0, 0.92, 0.48], body: [0.24, 0.24, 0.43], legR: 0.075, legX: 0.14,
    snout: { w: 0.36, h: 0.27, d: 0.66, y: -0.09, z: 0.86 },
    tail: { path: [[0, 0.62, -0.38, 0.08], [0.06, 0.66, -0.62, 0.17], [0.13, 0.82, -0.84, 0.2], [0.16, 1.06, -0.94, 0.12], [0.15, 1.22, -0.92, 0.03]], tip: 'panza' },
  });
  const { hy, hz, head } = s.info;
  s.set({ bone: 'cabeza' }).paint('ball', { at: [head * 0.62, hy - head * 0.36, hz + head * 0.5], size: [head * 0.56, head * 0.42, head * 0.6], mirror: true, group: 'cuerpo' }, 'panza');
  pointyEars(s, { h: 0.42, w: 0.17, x: 0.55, inner: '#4a2c33', tilt: 12 });
  s.set({ bone: 'cabeza' }).ball([0, hy - 0.05, hz + head * 1.5], [0.05, 0.042, 0.042], '#2d1f28', { group: null });
  s.eye([head * 0.44, hy + head * 0.1, hz + head * 0.8], head * 0.18, { dir: [0.3, 0.05, 1], tall: 1.25, mirror: true, iris: '#d98a2b' });
  s.line([[0, hy - 0.11, hz + head * 1.42], [0.05, hy - 0.135, hz + head * 1.22], [0.09, hy - 0.125, hz + head * 1.05]], 0.01, '#4a2b35', { mirror: true });
  return s;
}

export function perro({ color = '#d99a55', color2 = '#8a5432' } = {}) {
  const s = beast('perro', {
    fur: { color, rough: 0.85 }, belly: '#fdf0dc', paw: '#fdf0dc', head: 0.35, body: [0.27, 0.27, 0.42], snout: { w: 0.48, h: 0.38, d: 0.5, y: -0.1 },
    tail: { path: [[0, 0.7, -0.38, 0.06], [0.01, 0.9, -0.52, 0.06], [0.03, 1.08, -0.48, 0.05]] },
  });
  const { hy, hz, head } = s.info;
  s.mat('oreja', color2).bones2('oreja', 'cabeza', [0.3, hy + 0.22, hz - 0.02]);
  s.limb([[0.27, hy + 0.24, hz - 0.03, 0.08], [0.39, hy + 0.08, hz + 0.01, 0.1], [0.42, hy - 0.14, hz + 0.05, 0.085]], 'oreja', { bone: 'oreja.L', mirror: true, group: 'orejas', blend: 0.03, flat: 0.55 });
  s.set({ bone: 'cabeza' }).paint('ball', { at: [head * 0.5, hy + head * 0.12, hz + head * 0.75], size: [0.13, 0.15, 0.14], group: 'cuerpo' }, 'oreja');
  s.hard().ball([0, hy + 0.0, hz + head * 1.22], [0.066, 0.05, 0.045], '#2d1f28');
  s.eye([head * 0.44, hy + head * 0.18, hz + head * 0.82], head * 0.17, { dir: [0.25, 0.05, 1], tall: 1.2, mirror: true });
  s.line([[0, hy - 0.05, hz + head * 1.25], [0.03, hy - 0.12, hz + head * 1.2], [0.11, hy - 0.12, hz + head * 1.05]], 0.011, '#4a2b35', { mirror: true });
  s.ball([0, hy - 0.16, hz + head * 1.12], [0.05, 0.075, 0.026], '#ee7285', { rot: [18, 0, 0] });
  return s;
}

export function lobo({ color = '#7b8798' } = {}) {
  const s = beast('lobo', {
    fur: { color, color2: dark(color, 0.12), pattern: 'fur', scale: 1.2, rough: 0.9 }, belly: '#e8e6e1', legs: '#c9ccd2', head: 0.33, headAt: [0, 1.0, 0.54], body: [0.28, 0.3, 0.5], bodyY: 0.64, legR: 0.09,
    snout: { w: 0.4, h: 0.3, d: 0.66, y: -0.09, z: 0.84 }, neckR: 0.21,
    tail: { path: [[0, 0.7, -0.46, 0.08], [0.02, 0.62, -0.7, 0.13], [0.04, 0.44, -0.88, 0.12], [0.05, 0.3, -0.96, 0.03]], tip: 'panza' },
  });
  const { hy, hz, head } = s.info;
  s.soft('cuerpo', 0.05).set({ bone: 'cabeza' });
  for (const [x, y, z] of [[0.3, -0.12, 0.06], [0.26, -0.24, 0.1]]) s.limb([[x * 0.8, hy + y + 0.05, hz + z, 0.09], [x + 0.08, hy + y - 0.05, hz + z - 0.1, 0.02]], 'pelo', { mirror: true });
  s.paint('ball', { at: [head * 0.6, hy - head * 0.42, hz + head * 0.5], size: [head * 0.56, head * 0.4, head * 0.6], mirror: true }, 'panza');
  pointyEars(s, { h: 0.38, w: 0.14, x: 0.5, inner: '#59616e', tilt: 8 });
  s.set({ bone: 'cabeza' }).hard().ball([0, hy - 0.04, hz + head * 1.5], [0.055, 0.045, 0.045], '#231c28');
  s.eye([head * 0.44, hy + head * 0.12, hz + head * 0.8], head * 0.16, { style: 'slit', iris: '#f2c53d', dir: [0.3, 0.05, 1], tall: 1, mirror: true });
  s.line([[head * 0.22, hy + head * 0.3, hz + head * 0.92], [head * 0.62, hy + head * 0.42, hz + head * 0.72]], 0.02, '#3c4350', { mirror: true });
  s.line([[0, hy - 0.11, hz + head * 1.42], [0.06, hy - 0.14, hz + head * 1.2], [0.1, hy - 0.12, hz + head * 1.02]], 0.01, '#2d2430', { mirror: true });
  return s;
}

export function oso({ color = '#8d5b3c', name = 'oso', cara = null } = {}) {
  const s = beast(name, {
    fur: { color, color2: dark(color, 0.08), pattern: 'fur', scale: 1, rough: 0.92 }, belly: cara || pale(color, 0.16), legs: color, paw: dark(color, 0.08), head: 0.4, headAt: [0, 1.02, 0.5], body: [0.4, 0.4, 0.52], bodyY: 0.62, legR: 0.15, legX: 0.22,
    snout: { w: 0.44, h: 0.36, d: 0.36 }, neckR: 0.24,
  });
  const { hy, hz, head } = s.info;
  s.bones2('oreja', 'cabeza', [0.29, hy + 0.3, hz - 0.03]);
  s.ball([0.3, hy + 0.32, hz - 0.03], [0.125, 0.125, 0.07], 'pelo', { bone: 'oreja.L', mirror: true, group: null });
  s.ball([0.3, hy + 0.32, hz + 0.02], [0.07, 0.07, 0.04], 'panza', { bone: 'oreja.L', mirror: true, group: null });
  s.set({ bone: 'cabeza' }).hard().ball([0, hy - 0.05, hz + head * 1.1], [0.07, 0.052, 0.05], '#2d1f28');
  s.eye([head * 0.42, hy + head * 0.12, hz + head * 0.86], head * 0.15, { dir: [0.25, 0.05, 1], tall: 1.15, mirror: true });
  s.line([[0, hy - 0.1, hz + head * 1.12], [0.03, hy - 0.16, hz + head * 1.08], [0.1, hy - 0.16, hz + head * 0.98]], 0.011, '#4a2b35', { mirror: true });
  return s;
}

export function panda() {
  const s = oso({ color: '#f4f1ea', name: 'panda', cara: '#f4f1ea' });
  s.mat('negro', { color: '#2e2a38', rough: 0.9 }).mat('pata', { color: '#2e2a38', rough: 0.9 }).mat('garra', { color: '#2e2a38', rough: 0.9 });
  const { hy, hz, head } = s.info;
  for (const p of s.parts) if (String(p.bone).startsWith('oreja')) p.mat = 'negro';
  s.set({ bone: 'cabeza', group: 'cuerpo' });
  s.paint('ball', { at: [head * 0.46, hy + head * 0.06, hz + head * 0.82], size: [0.11, 0.14, 0.16], rot: [0, 0, 26], mirror: true }, 'negro');
  s.paint('ball', { at: [0, 0.74, 0.28], size: [0.6, 0.5, 0.17], bone: 'torso' }, 'negro');
  s.eyes.forEach((e) => { e.color = '#17131f'; });
  return s;
}

export function conejo({ color = '#f0e4d3', oreja = '#f0a9ae' } = {}) {
  const s = beast('conejo', { fur: { color, rough: 0.9 }, belly: '#fffaf0', head: 0.34, headAt: [0, 0.84, 0.34], body: [0.29, 0.29, 0.36], bodyY: 0.42, legR: 0.085, legZ: [0.2, -0.16], snout: { w: 0.42, h: 0.3, d: 0.26, y: -0.12 } });
  const { hy, hz, head } = s.info;
  s.ball([0, 0.46, -0.38], [0.13, 0.13, 0.12], 'panza', { bone: 'torso', group: null });
  s.bones2('oreja', 'cabeza', [0.13, hy + 0.27, hz - 0.05]);
  s.limb([[0.12, hy + 0.22, hz - 0.06, 0.07], [0.15, hy + 0.48, hz - 0.09, 0.09], [0.19, hy + 0.74, hz - 0.12, 0.055]], 'pelo', { bone: 'oreja.L', mirror: true, group: 'orejas', blend: 0.02, flat: 0.6 });
  s.limb([[0.122, hy + 0.27, hz - 0.012, 0.035], [0.155, hy + 0.48, hz - 0.028, 0.05], [0.188, hy + 0.68, hz - 0.075, 0.03]], oreja, { bone: 'oreja.L', mirror: true, group: 'orejas', blend: 0.01, flat: 0.6 });
  s.set({ bone: 'cabeza' }).hard().ball([0, hy - 0.03, hz + head * 1.02], [0.038, 0.03, 0.03], '#e27a8b');
  s.eye([head * 0.52, hy + head * 0.12, hz + head * 0.78], head * 0.19, { dir: [0.34, 0.04, 1], tall: 1.3, mirror: true });
  s.line([[0, hy - 0.055, hz + head * 1.02], [0.03, hy - 0.1, hz + head * 1.0], [0.08, hy - 0.09, hz + head * 0.94]], 0.009, '#6b3f48', { mirror: true });
  s.ball([head * 0.72, hy - 0.05, hz + head * 0.72], [0.055, 0.035, 0.03], '#f7b9b9', { mirror: true });
  return s;
}

export function caballo({ color = '#a5663c', crin = '#4a2b2a', name = 'caballo' } = {}) {
  const s = beast(name, {
    fur: { color, rough: 0.75 }, belly: pale(color, 0.12), paw: '#3b2a30', head: 0.22, headAt: [0, 1.46, 0.64], body: [0.28, 0.3, 0.54], bodyY: 0.84, legR: 0.075, legX: 0.16, legZ: [0.36, -0.38], neckR: 0.16,
    snout: { w: 0.68, h: 0.62, d: 1.25, y: -0.1, z: 1.05, mat: 'pelo', blend: 0.12 },
  });
  const { hy, hz } = s.info;
  s.mat('crin', { color: crin, color2: pale(crin, 0.08), pattern: 'fur', scale: 1.6, rough: 0.9 }).mat('hocico', pale(color, 0.2));
  s.paint('ball', { at: [0, hy - 0.13, hz + 0.47], size: [0.2, 0.17, 0.15], bone: 'cabeza', group: 'cuerpo' }, 'hocico');
  s.soft('crin', 0.05).set({ bone: 'cabeza' });
  for (let i = 0; i < 7; i++) { const t = i / 6; s.ball([0.015, 1.66 - t * 0.62, hz - 0.1 - t * 0.34 - Math.sin(t * 3) * 0.02], [0.06, 0.14, 0.1], 'crin'); }
  s.limb([[0, hy + 0.25, hz - 0.04, 0.075], [0.02, hy + 0.2, hz + 0.14, 0.06], [0.03, hy + 0.1, hz + 0.22, 0.02]], 'crin');
  s.bone('cola1', 'torso', [0, 0.98, -0.54]).bone('cola2', 'cola1', [0, 0.78, -0.72]);
  s.soft('cola', 0.05).limb([[0, 0.98, -0.52, 0.06], [0, 0.86, -0.72, 0.1], [0, 0.5, -0.78, 0.1], [0, 0.26, -0.72, 0.03]], 'crin', { bones: ['cola1', 'cola2', 'cola2'] });
  s.hard().bones2('oreja', 'cabeza', [0.11, hy + 0.17, hz - 0.02]);
  s.leaf([0.1, hy + 0.15, hz - 0.03], 0.2, 0.12, 'pelo', { bone: 'oreja.L', rot: [-6, 10, -10], mirror: true, thick: 0.03, bend: 10 });
  s.set({ bone: 'cabeza' });
  s.eye([0.17, hy + 0.03, hz + 0.12], 0.05, { dir: [0.85, 0.05, 0.6], tall: 1.25, mirror: true });
  s.ball([0.075, hy - 0.07, hz + 0.49], [0.018, 0.026, 0.02], '#3b2a30', { mirror: true });
  s.line([[0.02, hy - 0.2, hz + 0.47], [0.1, hy - 0.2, hz + 0.36]], 0.009, '#3b2a30', { mirror: true });
  s.anchor('cabeza', [0, hy + 0.2, hz], { bone: 'cabeza', size: 0.62 });
  s.anchor('lomo', [0, 1.16, -0.02], { bone: 'torso', size: 1 });
  return s;
}

export function unicornio({ color = '#f6eef4', crin = '#e98bc0', cuerno = '#f3c04a' } = {}) {
  const s = caballo({ color, crin, name: 'unicornio' });
  const { hy, hz } = s.info;
  s.materials.crin = { color: crin, color2: '#8f8df0', pattern: 'gradient', axis: 'y', from: 0.7, to: 1.5, rough: 0.85 };
  s.materials.garra = { color: '#c79bd8' };
  s.tube([[0, hy + 0.17, hz + 0.08, 0.05], [0, hy + 0.55, hz + 0.25, 0.004]], { color: cuerno, rough: 0.3, emit: 0.2 }, { bone: 'cabeza', section: 'square', twist: 540, steps: 18 });
  return s;
}

export function ciervo({ color = '#b8743f' } = {}) {
  const s = beast('ciervo', {
    fur: { color, color2: '#f8e6c8', pattern: 'spots', scale: 6, amount: 0.34, rough: 0.85 }, belly: '#f9ebd2', legs: color, paw: '#3b2a30', head: 0.25, headAt: [0, 1.36, 0.52], body: [0.25, 0.27, 0.46], bodyY: 0.82, legR: 0.065, legX: 0.14, legZ: [0.3, -0.32], neckR: 0.13,
    snout: { w: 0.5, h: 0.42, d: 0.6, y: -0.07 },
  });
  const { hy, hz, head } = s.info;
  s.mat('asta', { color: '#ead2a4', rough: 0.7 }).set({ bone: 'cabeza' });
  s.tube([[0.09, hy + 0.2, hz - 0.04, 0.03], [0.2, hy + 0.42, hz - 0.1, 0.027], [0.24, hy + 0.66, hz - 0.02, 0.012]], 'asta', { mirror: true });
  s.tube([[0.18, hy + 0.38, hz - 0.09, 0.022], [0.34, hy + 0.5, hz - 0.02, 0.01]], 'asta', { mirror: true });
  s.tube([[0.13, hy + 0.28, hz - 0.06, 0.02], [0.12, hy + 0.4, hz + 0.1, 0.009]], 'asta', { mirror: true });
  s.bones2('oreja', 'cabeza', [0.19, hy + 0.12, hz - 0.05]);
  s.leaf([0.18, hy + 0.1, hz - 0.05], 0.24, 0.13, 'pata', { bone: 'oreja.L', rot: [0, 20, -72], mirror: true, thick: 0.03 });
  s.ball([0, 0.9, -0.46], [0.08, 0.11, 0.07], 'panza', { bone: 'torso' });
  s.set({ bone: 'cabeza' }).ball([0, hy - 0.05, hz + head * 1.32], [0.05, 0.04, 0.04], '#2d1f28');
  s.eye([head * 0.62, hy + 0.03, hz + head * 0.66], 0.055, { dir: [0.5, 0.05, 1], tall: 1.3, mirror: true });
  return s;
}

export function oveja({ color = '#f7f0e4' } = {}) {
  const s = beast('oveja', { fur: '#4a3c46', belly: '#4a3c46', legs: '#4a3c46', head: 0.24, headAt: [0, 0.86, 0.5], body: [0.28, 0.28, 0.36], bodyY: 0.6, legR: 0.07, snout: { w: 0.62, h: 0.6, d: 0.6, y: -0.06, mat: 'pelo' } });
  const { hy, hz, head } = s.info;
  s.mat('lana', { color, rough: 1, sss: 0.4 });
  s.soft('lana', 0.03).set({ bone: 'torso' }).ball([0, 0.68, -0.04], [0.34, 0.3, 0.42], 'lana');
  for (let i = 0; i < 40; i++) { const y = 1 - (2 * (i + 0.5)) / 40, r = Math.sqrt(1 - y * y), a = i * 2.4; s.ball([Math.cos(a) * r * 0.33, 0.68 + y * 0.29, Math.sin(a) * r * 0.42 - 0.04], 0.115, 'lana'); }
  s.set({ bone: 'cabeza' }); for (const [x, y, z] of [[0, 0.2, 0], [0.11, 0.16, 0.02], [-0.11, 0.16, 0.02], [0, 0.16, 0.12]]) s.ball([x, hy + y, hz + z], 0.095, 'lana');
  s.hard().leaf([0.19, hy + 0.06, hz - 0.02], 0.2, 0.11, 'pelo', { rot: [0, 20, -104], mirror: true, thick: 0.03 });
  s.eye([head * 0.5, hy + 0.02, hz + head * 0.84], 0.05, { style: 'big', iris: '#6b5138', dir: [0.35, 0.05, 1], mirror: true });
  s.anchor('cabeza', [0, hy + 0.27, hz], { bone: 'cabeza', size: 0.7 });
  return s;
}

export function vaca({ color = '#f6f1ea', color2 = '#3a303c' } = {}) {
  const s = beast('vaca', {
    fur: { color, color2, pattern: 'spots', scale: 2.1, amount: 0.62, rough: 0.8 }, belly: color, legs: color, paw: '#4b3f49', head: 0.28, headAt: [0, 1.04, 0.62], body: [0.36, 0.36, 0.56], bodyY: 0.7, legR: 0.095, legX: 0.2, legZ: [0.34, -0.36],
    snout: { w: 0.78, h: 0.5, d: 0.5, y: -0.13, mat: 'hocico' }, tail: { path: [[0, 0.9, -0.54, 0.03], [0.04, 0.68, -0.64, 0.025], [0.06, 0.42, -0.64, 0.025]], tip: null },
  });
  s.mat('hocico', '#f2aeb0');
  const { hy, hz, head } = s.info;
  s.ball([0.06, 0.38, -0.64], [0.05, 0.08, 0.05], '#3a303c', { bone: 'cola2', group: null }).ball([0, 0.38, -0.2], [0.13, 0.09, 0.13], 'hocico', { bone: 'torso', group: null });
  s.set({ bone: 'cabeza' }).hard();
  s.tube([[0.15, hy + 0.2, hz - 0.02, 0.04], [0.26, hy + 0.27, hz, 0.032], [0.29, hy + 0.38, hz + 0.02, 0.006]], '#eadcc0', { mirror: true });
  s.leaf([0.22, hy + 0.12, hz - 0.03], 0.22, 0.13, 'pelo', { rot: [0, 20, -96], mirror: true, thick: 0.03 });
  s.ball([0.08, hy - 0.11, hz + head * 1.3], [0.022, 0.03, 0.02], '#a35a66', { mirror: true });
  s.eye([head * 0.52, hy + 0.06, hz + head * 0.84], 0.05, { dir: [0.32, 0.05, 1], tall: 1.3, mirror: true });
  return s;
}

export function cerdo({ color = '#f4a6ae' } = {}) {
  const s = beast('cerdo', { fur: { color, rough: 0.6, sss: 0.4 }, belly: pale(color, 0.07), paw: '#a85d6b', head: 0.31, headAt: [0, 0.76, 0.5], body: [0.36, 0.34, 0.48], bodyY: 0.52, legR: 0.09, legX: 0.19 });
  const { hy, hz, head } = s.info;
  s.hard().set({ bone: 'cabeza' }).cyl([0, hy - 0.05, hz + head * 0.98], 0.125, 0.12, dark(color, 0.06), { rot: [90, 0, 0], round: 0.03 });
  s.ball([0.045, hy - 0.05, hz + head * 1.18], [0.02, 0.032, 0.015], '#9c4f60', { mirror: true });
  s.bones2('oreja', 'cabeza', [0.2, hy + 0.22, hz]);
  s.leaf([0.17, hy + 0.2, hz - 0.02], 0.22, 0.2, 'pelo', { bone: 'oreja.L', rot: [34, 16, -26], bend: 60, mirror: true, thick: 0.03 });
  s.tube([[0, 0.62, -0.46, 0.028], [0.07, 0.68, -0.54, 0.026], [0.0, 0.76, -0.56, 0.024], [-0.05, 0.69, -0.58, 0.02], [0.02, 0.64, -0.62, 0.014]], 'pelo', { bone: 'torso' });
  s.set({ bone: 'cabeza' }).eye([head * 0.5, hy + 0.07, hz + head * 0.82], 0.05, { dir: [0.35, 0.05, 1], tall: 1.25, mirror: true });
  return s;
}

export function raton({ color = '#a5a0ad' } = {}) {
  const s = beast('ratón', { fur: { color, rough: 0.9 }, belly: '#f3ebe4', paw: '#f0a9ae', head: 0.33, headAt: [0, 0.66, 0.36], body: [0.27, 0.26, 0.35], bodyY: 0.36, legR: 0.065, legZ: [0.18, -0.16], snout: { w: 0.4, h: 0.32, d: 0.5, y: -0.09 }, tail: { path: [[0, 0.32, -0.32, 0.03], [0.1, 0.26, -0.56, 0.026], [0.24, 0.42, -0.7, 0.022], [0.3, 0.62, -0.62, 0.014]], mat: 'garra' } });
  const { hy, hz, head } = s.info;
  s.bones2('oreja', 'cabeza', [0.25, hy + 0.25, hz - 0.06]);
  s.ball([0.28, hy + 0.32, hz - 0.08], [0.18, 0.18, 0.045], 'pelo', { bone: 'oreja.L', mirror: true, group: null, rot: [0, 18, 0] }).ball([0.285, hy + 0.32, hz - 0.05], [0.12, 0.12, 0.035], '#f0a9ae', { bone: 'oreja.L', mirror: true, group: null, rot: [0, 18, 0] });
  s.info.head = head;
  return catLikeFace(s, { nose: '#e2707f', noseY: -0.05 });
}

export function elefante({ color = '#8f9db0' } = {}) {
  const s = beast('elefante', { fur: { color, color2: dark(color, 0.05), pattern: 'noise', scale: 5, rough: 0.85 }, belly: pale(color, 0.06), paw: pale(color, 0.2), head: 0.36, headAt: [0, 1.08, 0.56], body: [0.42, 0.42, 0.54], bodyY: 0.72, legR: 0.14, legX: 0.24, legZ: [0.28, -0.3], neckR: 0.26, tail: { path: [[0, 0.86, -0.52, 0.03], [0.02, 0.62, -0.6, 0.022], [0.03, 0.46, -0.6, 0.03]] } });
  const { hy, hz, head } = s.info;
  s.bone('cola4', 'cabeza', [0, hy - 0.05, hz + 0.32]).bone('cola5', 'cola4', [0, hy - 0.42, hz + 0.5]);
  s.soft('cuerpo', 0.08).limb([[0, hy - 0.03, hz + 0.24, 0.15], [0, hy - 0.28, hz + 0.44, 0.105], [0, hy - 0.56, hz + 0.5, 0.08], [0, hy - 0.66, hz + 0.66, 0.065]], 'pelo', { bones: ['cola4', 'cola5', 'cola5'] });
  s.hard().bones2('oreja', 'cabeza', [0.3, hy + 0.08, hz - 0.1]);
  s.ball([0.5, hy + 0.0, hz - 0.12], [0.29, 0.34, 0.05], 'pelo', { bone: 'oreja.L', rot: [0, 28, 6], mirror: true }).ball([0.5, hy + 0.0, hz - 0.085], [0.22, 0.26, 0.04], '#e8aeb4', { bone: 'oreja.L', rot: [0, 28, 6], mirror: true });
  s.set({ bone: 'cabeza' }).tube([[0.13, hy - 0.16, hz + 0.28, 0.045], [0.18, hy - 0.3, hz + 0.48, 0.04], [0.19, hy - 0.26, hz + 0.68, 0.008]], '#fbf2df', { mirror: true });
  s.eye([head * 0.52, hy + 0.08, hz + head * 0.84], 0.05, { dir: [0.4, 0.05, 1], tall: 1.3, mirror: true });
  return s;
}

export function rana({ color = '#5cb84e' } = {}) {
  const s = new Sculpt('rana', { rig: 'cuadrupedo', res: 64 });
  s.mat('piel', { color, color2: dark(color, 0.1), pattern: 'spots', scale: 4, amount: 0.36, rough: 0.35, sss: 0.3 }).mat('panza', '#eff2bd');
  s.bone('torso', 'root', [0, 0.35, 0]).bone('cabeza', 'torso', [0, 0.5, 0.1]).bones2('pataD', 'torso', [0.24, 0.3, 0.2]).bones2('pataT', 'torso', [0.3, 0.3, -0.16]);
  s.soft('cuerpo', 0.1).ball([0, 0.36, -0.04], [0.36, 0.3, 0.38], 'piel', { bone: 'torso' }).ball([0, 0.56, 0.16], [0.4, 0.26, 0.33], 'piel', { bone: 'cabeza' });
  s.ball([0.22, 0.79, 0.16], 0.13, 'piel', { bone: 'cabeza', mirror: true, blend: 0.05 });
  s.limb([[0.32, 0.28, -0.14, 0.15], [0.52, 0.24, 0.06, 0.11], [0.42, 0.06, -0.06, 0.06], [0.54, 0.045, 0.16, 0.055]], 'piel', { bone: 'pataT.L', mirror: true, blend: 0.05 });
  s.limb([[0.24, 0.28, 0.2, 0.08], [0.32, 0.14, 0.32, 0.055], [0.33, 0.045, 0.4, 0.05]], 'piel', { bone: 'pataD.L', mirror: true, blend: 0.05 });
  s.paint('ball', { at: [0, 0.24, 0.26], size: [0.29, 0.28, 0.26], bone: 'torso' }, 'panza').paint('ball', { at: [0, 0.4, 0.42], size: [0.3, 0.1, 0.2], bone: 'cabeza' }, 'panza');
  s.hard().set({ bone: 'cabeza' }).eye([0.225, 0.82, 0.26], 0.095, { style: 'slit', iris: '#f6cf3f', dir: [0.25, 0.1, 1], tall: 1, mirror: true });
  s.line([[0, 0.5, 0.5], [0.14, 0.5, 0.465], [0.27, 0.55, 0.37]], 0.013, '#27502c', { mirror: true });
  s.ball([0.27, 0.53, 0.42], [0.05, 0.03, 0.03], '#f0919a', { mirror: true });
  s.anchor('cabeza', [0, 0.8, 0.12], { bone: 'cabeza', size: 0.95 }).anchor('cara', [0, 0.72, 0.42], { bone: 'cabeza', size: 1 }).anchor('cuello', [0, 0.4, 0.22], { bone: 'torso', size: 1.5, rot: [20, 0, 0] }).anchor('lomo', [0, 0.62, -0.16], { bone: 'torso' }).anchor('mano', [0.42, 0.3, 0.42], { bone: 'torso', size: 0.7 });
  return s;
}

export function tortuga({ color = '#7fbf5a', caparazon = '#8c5a37' } = {}) {
  const s = beast('tortuga', { fur: { color, rough: 0.6 }, belly: '#f1e3b0', legs: color, head: 0.24, headAt: [0, 0.66, 0.6], body: [0.36, 0.2, 0.42], bodyY: 0.36, legR: 0.1, legX: 0.28, legZ: [0.24, -0.26], neckR: 0.12, tail: { path: [[0, 0.3, -0.4, 0.05], [0, 0.24, -0.54, 0.015]] } });
  const { hy, hz, head } = s.info;
  s.mat('concha', { color: caparazon, color2: pale(caparazon, 0.12), pattern: 'cobble', scale: 3.6, rough: 0.5 }).mat('borde', '#e8cf8c');
  s.lathe([0, 0.4, 0], [[0, -0.04], [0.5, -0.04], [0.54, 0.02], [0.49, 0.09], [0.0, 0.09]], 'borde', { bone: 'torso', squash: 1.06 });
  s.soft('concha', 0.02).set({ bone: 'torso' }).ball([0, 0.42, 0], [0.47, 0.42, 0.5], 'concha').box([0, 0.12, 0], [1.4, 0.62, 1.4], 'concha', { op: 'cut', round: 0.01 });
  s.hard().set({ bone: 'cabeza' }).eye([head * 0.52, hy + 0.05, hz + head * 0.76], 0.055, { dir: [0.4, 0.05, 1], tall: 1.3, mirror: true });
  s.line([[0, hy - 0.06, hz + head * 0.97], [0.08, hy - 0.065, hz + head * 0.9], [0.13, hy - 0.03, hz + head * 0.78]], 0.011, '#3f5b2d', { mirror: true });
  s.anchor('lomo', [0, 0.86, 0], { bone: 'torso', size: 1.2 });
  return s;
}

// ------------------------------------------------------------ reptiles y fantasía

export function dragon({ color = '#cf3f36', color2 = '#f6c667', cuerno = '#f2e2bd', ojos = '#ffd23f' } = {}) {
  const s = beast('dragón', {
    fur: { color, color2: dark(color, 0.08), pattern: 'scales', scale: 7, amount: 0.8, rough: 0.5 }, belly: { color: color2, color2: dark(color2, 0.1), pattern: 'stripes', axis: 'y', scale: 9, amount: 0.22, wobble: 0.04, rough: 0.6 }, legs: { color, rough: 0.55 }, paw: dark(color, 0.07),
    head: 0.33, headAt: [0, 1.3, 0.52], body: [0.33, 0.34, 0.5], bodyY: 0.68, legR: 0.115, legX: 0.21, neckR: 0.16,
    snout: { w: 0.62, h: 0.44, d: 0.72, y: -0.07, z: 0.8, mat: 'pelo', blend: 0.08 },
    tail: { path: [[0, 0.66, -0.42, 0.19], [0.08, 0.48, -0.78, 0.13], [0.26, 0.42, -1.04, 0.09], [0.46, 0.56, -1.14, 0.055], [0.54, 0.78, -1.08, 0.025]] }, res: 84,
  });
  const { hy, hz, head } = s.info;
  s.mat('cuerno', { color: cuerno, color2: dark(cuerno, 0.14), pattern: 'stripes', scale: 9, amount: 0.25, wobble: 0, rough: 0.5 }).mat('membrana', { color: mixHex(color, color2, 0.45), color2: color, pattern: 'gradient', axis: 'y', from: 0.6, to: 1.6, rough: 0.7, sss: 0.6 }).mat('pua', { color: color2, rough: 0.5 });
  s.set({ bone: 'cabeza' }).paint('ball', { at: [0, hy - 0.22, hz + 0.28], size: [0.17, 0.12, 0.3], group: 'cuerpo' }, 'panza');
  s.hard();
  s.tube([[0.14, hy + 0.2, hz - 0.08, 0.062], [0.24, hy + 0.4, hz - 0.24, 0.045], [0.25, hy + 0.62, hz - 0.28, 0.008]], 'cuerno', { mirror: true });
  s.cone([0.26, hy + 0.05, hz - 0.16], 0.05, 0.2, 'cuerno', { rot: [-40, 0, -70], mirror: true });
  s.cone([0, hy + 0.08, hz + head * 1.32], 0.035, 0.11, 'cuerno', { rot: [-14, 0, 0] });
  s.ball([0.075, hy + 0.0, hz + head * 1.46], [0.026, 0.02, 0.02], '#5b1c22', { mirror: true });
  s.eye([head * 0.52, hy + 0.09, hz + head * 0.76], 0.078, { style: 'slit', iris: ojos, dir: [0.45, 0.1, 1], tall: 1.15, mirror: true });
  s.line([[0.05, hy + 0.15, hz + 0.33], [0.23, hy + 0.23, hz + 0.24]], 0.024, dark(color, 0.12), { mirror: true });
  s.line([[0, hy - 0.115, hz + head * 1.5], [0.12, hy - 0.11, hz + head * 1.32], [0.2, hy - 0.05, hz + head * 0.9]], 0.012, '#5b1c22', { mirror: true });
  for (const x of [0.07, 0.13]) s.cone([x, hy - 0.1, hz + head * (1.62 - x * 2.4)], 0.018, 0.06, '#fff8e8', { rot: [180, 0, 0], mirror: true });
  // Púas del lomo, de la nuca a la cola
  const spine = [[0, hy + 0.27, hz - 0.17, 'cabeza', -36], [0, 1.16, 0.18, 'cabeza', -34], [0, 1.03, 0.04, 'torso', -14], [0, 1.02, -0.16, 'torso', -8], [0, 0.96, -0.36, 'torso', -20], [0.02, 0.8, -0.56, 'cola1', -34], [0.08, 0.6, -0.78, 'cola2', -30]];
  spine.forEach(([x, y, z, bone, rx], i) => s.extrude([x, y, z], [[-0.09, 0], [0.09, 0], [-0.04, 0.2 - Math.abs(i - 2) * 0.012]], 0.05, 'pua', { bevel: 0.015, rot: [0, 90, 0], bone, ...(rx ? { rot: [0, -90, 0] } : {}) }));
  s.extrude([0.54, 0.76, -1.08], [[-0.1, 0], [0, -0.05], [0.1, 0], [0.05, 0.12], [0, 0.24], [-0.05, 0.12]], 0.05, 'pua', { bevel: 0.02, bone: 'cola4', rot: [0, 40, 0] });
  wingPair(s, { at: [0.2, 0.98, -0.06], span: 1.15, bone: 'torso', arm: 'pata', skin: 'membrana', claw: 'cuerno' });
  for (const [b, z] of [['corvaD', 0.27], ['corvaT', -0.29]]) for (const x of [-0.06, 0, 0.06]) s.cone([0.222 + x, 0.045, z + 0.2], 0.024, 0.075, 'cuerno', { rot: [96, 0, 0], bone: b + '.L', mirror: true });
  s.anchor('cabeza', [0, hy + 0.28, hz - 0.02], { bone: 'cabeza', size: 0.8 });
  return s;
}

// Alas de murciélago con dedos y membrana
export function wingPair(s, { at, span = 1, bone = 'torso', arm, skin, claw, tilt = 0 }) {
  const [x, y, z] = at, k = span;
  s.bones2('ala', bone, at).bones2('ala2', 'ala', [x + 0.42 * k, y + 0.46 * k, z - 0.12 * k]);
  const P = (u, v, w = 0) => [x + u * k, y + v * k, z + (w + tilt * v) * k];
  const elbow = P(0.42, 0.46, -0.12), tip = P(1.12, 0.62, -0.3);
  s.tube([[...at, 0.062 * k], [...elbow, 0.045 * k]], arm, { bone: 'ala.L', mirror: true });
  s.tube([[...elbow, 0.045 * k], [...P(0.78, 0.66, -0.2), 0.032 * k], [...tip, 0.012 * k]], arm, { bone: 'ala2.L', mirror: true });
  const fingers = [P(0.98, 0.12, -0.3), P(0.7, -0.08, -0.26), P(0.4, -0.12, -0.18)];
  for (const f of fingers) s.tube([[...elbow, 0.026 * k], [...f, 0.009 * k]], arm, { bone: 'ala2.L', mirror: true, seg: 6 });
  const web = (pts, b) => { // abanico curvado entre dedos
    const p = [], n = [], i = [], c = [0, 1, 2].map((q) => pts.reduce((a, v) => a + v[q], 0) / pts.length); c[2] += 0.05 * k;
    for (const side of [1, -1]) {
      const o = p.length / 3; p.push(c[0], c[1], c[2] + 0.004 * side); n.push(0.1, 0.1, side);
      for (const v of pts) { p.push(v[0], v[1], v[2] + 0.004 * side); n.push(0.1, 0.1, side); }
      for (let q = 0; q < pts.length; q++) { const a = o + 1 + q, d = o + 1 + ((q + 1) % pts.length); i.push(...(side > 0 ? [o, d, a] : [o, a, d])); }
    }
    s.mesh({ p, n, i }, skin, { bone: b, mirror: true });
  };
  const mid = (a, b, pull) => { const m = [0, 1, 2].map((q) => (a[q] + b[q]) / 2); return [0, 1, 2].map((q) => m[q] + (elbow[q] - m[q]) * pull); };
  web([elbow, tip, mid(tip, fingers[0], 0.16), fingers[0]], 'ala2.L');
  web([elbow, fingers[0], mid(fingers[0], fingers[1], 0.2), fingers[1]], 'ala2.L');
  web([elbow, fingers[1], mid(fingers[1], fingers[2], 0.2), fingers[2]], 'ala2.L');
  web([elbow, fingers[2], mid(fingers[2], [x, y - 0.3 * k, z - 0.05], 0.18), [x, y - 0.3 * k, z - 0.05 * k], at], 'ala.L');
  if (claw) s.cone(P(0.42, 0.5, -0.1), 0.03 * k, 0.1 * k, claw, { rot: [30, 0, 0], bone: 'ala2.L', mirror: true });
  return s;
}

export function dinosaurio({ color = '#5fae5b', color2 = '#f3dc9b' } = {}) {
  const s = new Sculpt('dinosaurio', { rig: 'bipedo', res: 84 });
  s.mat('piel', { color, color2: dark(color, 0.12), pattern: 'stripes', axis: 'z', scale: 3, amount: 0.24, wobble: 0.6, rough: 0.6 }).mat('panza', { color: color2, rough: 0.7 }).mat('pata', color);
  s.bone('torso', 'root', [0, 0.62, 0]).bone('cabeza', 'torso', [0, 1.0, 0.22]).bone('mandibula', 'cabeza', [0, 1.08, 0.3]).bones2('pierna', 'root', [0.2, 0.56, 0]).bones2('rodilla', 'pierna', [0.21, 0.32, 0.05]).bones2('brazo', 'torso', [0.22, 0.86, 0.26]);
  ['cola1', 'cola2', 'cola3'].forEach((n, i) => s.bone(n, i ? 'cola' + i : 'torso', [[0, 0.58, -0.3], [0, 0.42, -0.62], [0, 0.36, -0.92]][i]));
  s.soft('cuerpo', 0.12).ball([0, 0.68, 0], [0.33, 0.4, 0.38], 'piel', { bone: 'torso' }).limb([[0, 0.86, 0.1, 0.24], [0, 1.14, 0.26, 0.2]], 'piel', { bone: 'cabeza' });
  s.ball([0, 1.28, 0.3], [0.31, 0.27, 0.32], 'piel', { bone: 'cabeza', blend: 0.08 }).ball([0, 1.2, 0.58], [0.25, 0.17, 0.27], 'piel', { bone: 'cabeza', blend: 0.08 });
  s.limb([[0, 0.6, -0.22, 0.27], [0, 0.42, -0.6, 0.17], [0, 0.34, -0.92, 0.1], [0, 0.42, -1.2, 0.03]], 'piel', { bones: ['cola1', 'cola2', 'cola3'] });
  s.limb([[0.2, 0.52, 0, 0.19], [0.22, 0.3, 0.07, 0.12], [0.22, 0.1, 0, 0.09]], 'pata', { bones: ['pierna.L', 'rodilla.L'], mirror: true, blend: 0.07 }).ball([0.22, 0.07, 0.08], [0.12, 0.075, 0.18], 'pata', { bone: 'rodilla.L', mirror: true, blend: 0.05 });
  s.limb([[0.24, 0.86, 0.26, 0.07], [0.31, 0.74, 0.38, 0.055], [0.27, 0.72, 0.5, 0.045]], 'pata', { bone: 'brazo.L', mirror: true, blend: 0.05 });
  s.paint('ball', { at: [0, 0.66, 0.34], size: [0.22, 0.42, 0.2], bone: 'torso' }, 'panza').paint('ball', { at: [0, 1.04, 0.52], size: [0.24, 0.11, 0.36], bone: 'cabeza' }, 'panza');
  s.hard().set({ bone: 'cabeza' });
  [[1.55, 0.2, 'cabeza'], [1.42, 0.02, 'cabeza'], [1.17, -0.1, 'torso'], [1.02, -0.26, 'torso'], [0.84, -0.42, 'torso'], [0.62, -0.62, 'cola2'], [0.47, -0.84, 'cola2']].forEach(([y, z, bone], i) => s.extrude([0, y - 0.05, z], [[-0.09, 0], [0.09, 0], [0, 0.17 - Math.abs(i - 3) * 0.012]], 0.05, '#ef8443', { rot: [-42, 90, 0], bevel: 0.015, bone }));
  s.eye([0.21, 1.36, 0.5], 0.07, { style: 'dot', dir: [0.5, 0.1, 1], tall: 1.25, mirror: true, iris: '#f5c542' });
  s.ball([0.08, 1.28, 0.83], [0.02, 0.018, 0.015], '#315e33', { mirror: true });
  s.line([[0, 1.13, 0.845], [0.14, 1.14, 0.77], [0.235, 1.19, 0.58]], 0.012, '#2c4d2f', { mirror: true });
  for (const x of [0.05, 0.13]) s.cone([x, 1.14, 0.84 - x * 0.35], 0.02, 0.055, '#fff8e8', { rot: [180, 0, 0], mirror: true });
  for (const x of [-0.06, 0, 0.06]) s.cone([0.22 + x, 0.045, 0.23], 0.024, 0.07, '#fff3d6', { rot: [98, 0, 0], bone: 'rodilla.L', mirror: true });
  s.anchor('cabeza', [0, 1.53, 0.3], { bone: 'cabeza', size: 0.85 }).anchor('cara', [0, 1.36, 0.6], { bone: 'cabeza', size: 0.85 }).anchor('cuello', [0, 0.98, 0.2], { bone: 'cabeza', size: 1.25, rot: [24, 0, 0] }).anchor('lomo', [0, 1.0, -0.2], { bone: 'torso' }).anchor('mano', [0.3, 0.72, 0.54], { bone: 'brazo.L', size: 0.75 });
  return s;
}

/** Miniclaude, la mascota del taller: el bichito naranja de Claude. Un cuerpo de bloque de 12 × 8, dos ojos
 *  verticales, dos bracitos y cuatro patitas en fila (cada unidad del dibujo original mide 0,1). */
export function miniclaude({ color = '#d97757', ojos = '#2a171b' } = {}) {
  const s = new Sculpt('miniclaude', { rig: 'bichito', res: 72 }), body = { bone: 'torso' };
  s.mat('piel', { color, rough: 0.92, sss: 0, exact: true });
  s.bone('torso', 'root', [0, 0.2, 0]).bone('ojos', 'torso', [0, 0.7, 0.36]).bones2('brazo', 'torso', [0.6, 0.5, 0.04]).bones2('pata1', 'root', [0.45, 0.24, 0.17]).bones2('pata2', 'root', [0.25, 0.24, -0.15]);
  s.box([0, 0.6, 0], [1.2, 0.8, 0.72], 'piel', { round: 0.055, ...body });
  s.box([0.575, 0.5, 0.04], [0.45, 0.2, 0.24], 'piel', { round: 0.035, bone: 'brazo.L', mirror: true });
  s.box([0.45, 0.13, 0.17], [0.125, 0.26, 0.15], 'piel', { round: 0.025, bone: 'pata1.L', mirror: true }).box([0.25, 0.13, -0.15], [0.125, 0.26, 0.15], 'piel', { round: 0.025, bone: 'pata2.L', mirror: true });
  s.eye([0.35, 0.7, 0.36], 0.054, { style: 'bar', color: ojos, tall: 1.95, bone: 'ojos', mirror: true });
  s.anchor('cabeza', [0, 1.05, 0], { ...body, size: 1.02, llana: 1 }).anchor('cara', [0, 0.7, 0.365], { ...body, size: 2.26 }).anchor('cuello', [0, 0.52, 0.135], { ...body, size: 1 }).anchor('lomo', [0, 0.93, -0.36], { ...body, size: 1.14 });
  s.anchor('mano', [-0.79, 0.5, 0.06], { bone: 'brazo.R', size: 0.64, rot: [0, 0, 14] }).anchor('mano2', [0.79, 0.5, 0.1], { bone: 'brazo.L', size: 0.56, rot: [0, 0, -8] });
  s.prendas = BLOCKY; s.grano = 0.05; return s;
}
// Ropa cortada a la medida de un cuerpo cuadrado: un número o tres estiran la prenda normal; una función hace otra
const band = (s, y, h, t, mat, round = 0.03) => s.box([0, y, 0.36 + t / 2 - 0.01], [1.2 + t * 2, h, t], mat, { round }).box([0, y, -0.35 - t / 2], [1.2 + t * 2, h, t], mat, { round }).box([0.6 + t / 2 - 0.01, y, 0], [t, h, 0.76], mat, { round, mirror: true });
const BLOCKY = {
  bufanda({ color = '#d8403a', color2 = '#f7e6c4' } = {}) { const m = (axis) => ({ color, color2, pattern: 'stripes', axis, scale: 6, amount: 0.35, wobble: 0, rough: 0.95 }), s = new Sculpt('bufanda'); band(s, 0.5, 0.15, 0.06, m('x'), 0.028); return s.box([0.3, 0.33, 0.415], [0.18, 0.32, 0.06], m('y'), { round: 0.02, rot: [-3, 0, 5] }); },
  collar({ color = '#d8403a' } = {}) { const s = new Sculpt('collar'); band(s, 0.5, 0.08, 0.045, { color, rough: 0.6 }, 0.02); return s.ball([0, 0.43, 0.42], 0.075, 'oro'); },
  auriculares({ color = '#e2455a' } = {}) { return new Sculpt('auriculares').box([0, 1.045, 0], [1.38, 0.07, 0.13], '#3a3545', { round: 0.03 }).box([0.655, 0.9, 0], [0.07, 0.32, 0.12], '#3a3545', { round: 0.03, mirror: true }).cyl([0.69, 0.7, 0], 0.2, 0.15, { color, rough: 0.35 }, { rot: [0, 0, 90], round: 0.04, mirror: true }).cyl([0.775, 0.7, 0], 0.11, 0.03, '#fff4dc', { rot: [0, 0, 90], round: 0.01, mirror: true }); },
  cascoAstronauta({ color = '#eef0f4' } = {}) { const s = new Sculpt('casco espacial', { res: 56 }); return s.mat('b', { color, rough: 0.3 }).soft('c', 0.02).box([0, 0.79, 0], [1.42, 0.72, 0.94], 'b', { round: 0.13 }).cut('box', { at: [0, 0.75, 0.42], size: [1.12, 0.48, 0.5], round: 0.1 }, '#8fd3f2').hard().cyl([0.72, 0.76, 0], 0.12, 0.06, '#e8674a', { rot: [0, 0, 90], mirror: true }); },
  casco({ color2 = '#d8403a', ...o } = {}) { const s = helmet('casco', o).box([0, 0.71, 0.41], [0.1, 0.26, 0.05], 'm', { round: 0.02 }).box([0.63, 0.7, 0.02], [0.06, 0.3, 0.5], 'm', { round: 0.025, mirror: true }); return crest(s, color2); },
  cascoVikingo(o = {}) { return helmet('casco vikingo', { color: '#9aa3b2', ...o }).box([0, 0.99, 0], [0.12, 0.27, 0.87], 'oro', { round: 0.03 }).tube([[0.62, 0.99, 0, 0.1], [0.84, 1.04, 0, 0.085], [0.95, 1.3, 0, 0.014]], '#f2e6c8', { mirror: true }); },
  yelmo({ color = '#b8c1ce', color2 = '#d8403a' } = {}) { const s = new Sculpt('yelmo', { res: 60 }); return crest(s.mat('m', { color, metal: 1, rough: 0.28 }).soft('c', 0.02).box([0, 0.68, 0], [1.34, 0.84, 0.88], 'm', { round: 0.09 }).cut('box', { at: [0, 0.7, 0.44], size: [1.06, 0.27, 0.3], round: 0.03 }, '#1f1a28').hard().box([0, 0.27, 0], [1.36, 0.06, 0.9], 'oro', { round: 0.02 }).box([0, 0.42, 0.44], [0.1, 0.24, 0.05], 'oro', { round: 0.02 }), color2); },
  gafas({ color = '#3a3040' } = {}) { return new Sculpt('gafas').torus([0.35, 0.7, 0.392], 0.19, 0.03, color, { mirror: true }).ball([0.35, 0.7, 0.372], [0.18, 0.18, 0.012], { color: '#cdeef7', glass: 0.8, rough: 0.02 }, { mirror: true }).box([0, 0.72, 0.392], [0.34, 0.05, 0.04], color, { round: 0.015 }).box([0.57, 0.72, 0.385], [0.1, 0.05, 0.05], color, { round: 0.015, mirror: true }).box([0.615, 0.72, 0.14], [0.035, 0.05, 0.54], color, { round: 0.012, mirror: true }); },
  sombreroPirata({ color = '#2d2a3a' } = {}) {
    const s = new Sculpt('sombrero pirata'), hueso = '#f4efe2', ala = (h) => [[-0.62, 0.07], [-0.42, 0], [0.42, 0], [0.62, 0.07], [0.42, h * 0.76], [0, h], [-0.42, h * 0.76]]; s.mat('t', { color, rough: 0.85 });
    s.box([0, 1.09, 0], [0.8, 0.2, 0.34], 't', { round: 0.06 }).extrude([0, 1.0, 0.17], ala(0.46), 0.06, 't', { bevel: 0.02, rot: [-7, 0, 0] }).extrude([0, 1.0, -0.17], ala(0.36), 0.06, 't', { bevel: 0.02, rot: [7, 0, 0] });
    s.tube([[-0.17, 1.12, 0.192, 0.02], [0.17, 1.31, 0.168, 0.02]], hueso).tube([[0.17, 1.12, 0.192, 0.02], [-0.17, 1.31, 0.168, 0.02]], hueso).ball([0, 1.235, 0.19], [0.1, 0.09, 0.035], hueso).box([0, 1.145, 0.198], [0.1, 0.06, 0.05], hueso, { round: 0.015 });
    return s.ball([0.038, 1.235, 0.22], [0.026, 0.03, 0.012], color, { mirror: true });
  },
  // Las de «trátalo con calma»: patilla recta, cristales a escalones y el brillo en diagonal
  gafasSol({ color = '#22202c' } = {}) { const m = { color, rough: 0.1 }, s = new Sculpt('gafas de sol'); s.extra = { tapa: 'LR' }; s.box([0, 0.8, 0.39], [1.27, 0.075, 0.07], m, { round: 0.01 }).box([0.33, 0.715, 0.39], [0.44, 0.12, 0.065], m, { round: 0.008, mirror: true }).box([0.33, 0.63, 0.39], [0.31, 0.08, 0.065], m, { round: 0.008, mirror: true }).box([0.62, 0.8, 0.12], [0.045, 0.075, 0.6], m, { round: 0.01, mirror: true }); for (const x of [-0.33, 0.33]) for (const [i, j] of [[0, 0], [1, 1], [2, 0], [3, 1]]) s.box([x - 0.16 + i * 0.055, 0.745 - j * 0.055, 0.425], [0.055, 0.055, 0.008], { color: '#ffffff', emit: 0.8 }, { round: 0.002 }); return s; },
  parche() { const s = new Sculpt('parche'); s.extra = { tapa: 'R' }; return band(s, 0.86, 0.055, 0.03, '#2d2a3a', 0.01).box([-0.35, 0.7, 0.385], [0.29, 0.3, 0.05], '#2d2a3a', { round: 0.05 }); },
  antifaz({ color = '#3a6fc4' } = {}) { const s = new Sculpt('antifaz'); return s.box([0, 0.7, 0.366], [1.14, 0.3, 0.03], color, { round: 0.012 }).box([0.605, 0.7, 0], [0.03, 0.12, 0.74], color, { round: 0.01, mirror: true }).box([0, 0.7, -0.375], [1.2, 0.12, 0.03], color, { round: 0.01 }).box([0.12, 0.6, -0.42], [0.1, 0.26, 0.03], color, { round: 0.01, rot: [0, 0, 24], mirror: true }); },
  medalla({ color = '#f0b63a' } = {}) { return new Sculpt('medalla').box([0.085, 0.45, 0.375], [0.075, 0.24, 0.03], '#3a6fc4', { round: 0.01, rot: [0, 0, 38], mirror: true }).cyl([0, 0.31, 0.39], 0.1, 0.04, { color, metal: 1, rough: 0.2 }, { rot: [90, 0, 0], round: 0.01 }).ball([0, 0.31, 0.412], [0.05, 0.05, 0.014], '#fff0b8'); },
  capa({ color = '#c9333f', color2 } = {}) {
    const s = new Sculpt('capa'), p = [], n = [], i = [], R = 7, C = 14; for (const side of [1, -1]) { const o = p.length / 3; for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { const v = r / R, u = c / C - 0.5, x = u * (1.24 + v * 0.62); p.push(x, 0.98 - v * 0.88, -0.385 - v * 0.24 - Math.sin(u * 24) * 0.035 * v + side * 0.012); n.push(-Math.cos(u * 24) * 0.5 * v * side, 0.25 * side, side); } for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = o + r * (C + 1) + c, b = a + 1, d = a + C + 1, e = d + 1; side > 0 ? i.push(a, d, e, a, e, b) : i.push(a, e, d, a, b, e); } }
    const m = { color, color2: color2 || shiftHex(color, { light: -0.08 }), rough: 0.85 }; return band(s.mesh({ p, n, i }, m), 0.49, 0.08, 0.045, m, 0.02).box([0, 0.49, 0.42], [0.13, 0.13, 0.05], 'oro', { round: 0.025, rot: [0, 0, 45] });
  },
  orejasGato: [1.9, 1.25, 1], cuernos: [1.9, 1.2, 1], antenas: [1.9, 1.15, 1], barba: 0.5, gorra: 1.12, gorroNavidad: 1.1, pajarita: 1.7, corbata: 1.15, lazo: 1.35,
};
const helmet = (name, { color = '#b8c1ce' } = {}) => new Sculpt(name).mat('m', { color, metal: 1, rough: 0.28 }).box([0, 0.99, 0], [1.3, 0.24, 0.84], 'm', { round: 0.07 }).box([0, 0.87, 0], [1.34, 0.07, 0.88], 'oro', { round: 0.02 });
const crest = (s, color) => { for (let i = 0; i < 5; i++) s.box([0, 1.15 + 0.05 * Math.sin((i / 4) * Math.PI), 0.32 - i * 0.16], [0.11, 0.17, 0.14], { color, rough: 0.9 }, { round: 0.035 }); return s; };

export function iguana({ color = '#3fb489', color2 = '#f3edc0', cresta = '#ff7f5c', name = 'iguana' } = {}) {
  const s = new Sculpt(name, { rig: 'bipedo', res: 92 });
  s.mat('piel', { color, color2: shiftHex(color, { light: -0.09, hue: 14 }), pattern: 'speckle', scale: 5, amount: 0.4, rough: 0.5, sss: 0.3 }).mat('panza', { color: color2, rough: 0.7 }).mat('cresta', { color: cresta, rough: 0.55 }).mat('anillo', { color, color2: shiftHex(color, { light: -0.17, hue: 22 }), pattern: 'stripes', axis: 'z', scale: 4.4, amount: 0.42, wobble: 0.05, rough: 0.5 });
  s.bone('torso', 'root', [0, 0.42, 0]).bone('cabeza', 'torso', [0, 0.8, 0.04]).bones2('pierna', 'root', [0.13, 0.34, 0]).bones2('rodilla', 'pierna', [0.15, 0.2, 0.04]).bones2('brazo', 'torso', [0.2, 0.68, 0.05]).bones2('codo', 'brazo', [0.34, 0.54, 0.12]);
  const tail = [[0, 0.32, -0.16, 0.16], [0.12, 0.17, -0.44, 0.12], [0.36, 0.14, -0.6, 0.09], [0.6, 0.26, -0.56, 0.065], [0.7, 0.48, -0.46, 0.045], [0.62, 0.6, -0.4, 0.025]];
  ['cola1', 'cola2', 'cola3', 'cola4', 'cola5'].forEach((n, i) => s.bone(n, i ? 'cola' + i : 'torso', tail[i].slice(0, 3)));
  s.soft('cuerpo', 0.09);
  s.limb([[0, 0.38, -0.02, 0.235], [0, 0.66, 0.01, 0.185]], 'piel', { bone: 'torso' }).limb([[0, 0.7, 0.02, 0.16], [0, 0.9, 0.05, 0.16]], 'piel', { bone: 'cabeza' });
  s.ball([0, 1.1, 0.07], [0.4, 0.33, 0.36], 'piel', { bone: 'cabeza', blend: 0.07 }).ball([0, 1.0, 0.32], [0.3, 0.19, 0.24], 'piel', { bone: 'cabeza', blend: 0.08 });
  s.ball([0.25, 1.24, 0.18], 0.13, 'piel', { bone: 'cabeza', mirror: true, blend: 0.07 });
  s.ball([0, 0.82, 0.26], [0.12, 0.13, 0.09], 'panza', { bone: 'cabeza', blend: 0.05 }); // papada
  s.limb(tail, 'anillo', { bones: ['cola1', 'cola2', 'cola3', 'cola4', 'cola5'], blend: 0.07 });
  s.limb([[0.13, 0.32, 0.0, 0.125], [0.17, 0.2, 0.06, 0.09], [0.165, 0.08, 0.02, 0.07]], 'piel', { bones: ['pierna.L', 'rodilla.L'], mirror: true, blend: 0.05 }).ball([0.175, 0.05, 0.1], [0.095, 0.052, 0.14], 'piel', { bone: 'rodilla.L', mirror: true, blend: 0.04 });
  s.limb([[0.18, 0.68, 0.04, 0.075], [0.33, 0.54, 0.12, 0.06], [0.36, 0.5, 0.3, 0.05]], 'piel', { bones: ['brazo.L', 'codo.L'], mirror: true, blend: 0.05 }).ball([0.36, 0.5, 0.33], [0.068, 0.062, 0.068], 'piel', { bone: 'codo.L', mirror: true, blend: 0.03 });
  s.paint('ball', { at: [0, 0.46, 0.2], size: [0.18, 0.3, 0.16], bone: 'torso' }, 'panza').paint('ball', { at: [0, 0.87, 0.42], size: [0.28, 0.1, 0.28], bone: 'cabeza' }, 'panza');
  s.hard();
  const crest = [[0, 1.4, -0.06, 'cabeza', -10], [0, 1.31, -0.2, 'cabeza', -34], [0, 1.14, -0.28, 'cabeza', -62], [0, 0.93, -0.19, 'cabeza', -72], [0, 0.76, -0.19, 'torso', -80], [0, 0.58, -0.23, 'torso', -84], [0, 0.4, -0.27, 'cola1', -66], [0.12, 0.26, -0.5, 'cola2', -40], [0.35, 0.21, -0.65, 'cola3', -20]];
  crest.forEach(([x, y, z, bone, rx], i) => s.leaf([x, y - 0.03, z], [0.17, 0.2, 0.21, 0.18, 0.16, 0.15, 0.13, 0.1, 0.08][i], [0.13, 0.15, 0.15, 0.13, 0.12, 0.11, 0.1, 0.08, 0.06][i], 'cresta', { rot: [rx, i > 6 ? 60 : 0, 0], bend: -26, thick: 0.05, bone }));
  s.set({ bone: 'cabeza' });
  s.eye([0.265, 1.24, 0.285], 0.092, { style: 'dot', iris: '#f7b733', dir: [0.36, 0.06, 1], tall: 1.28, mirror: true });
  s.ball([0.07, 1.07, 0.545], [0.018, 0.014, 0.012], '#1f5c4a', { mirror: true });
  s.line([[0, 0.955, 0.555], [0.13, 0.965, 0.51], [0.24, 1.02, 0.4]], 0.012, '#1f5c4a', { mirror: true });
  s.ball([0.27, 1.05, 0.37], [0.05, 0.03, 0.03], '#f49a86', { mirror: true });
  s.anchor('cabeza', [0, 1.42, 0.05], { bone: 'cabeza', size: 0.95 }).anchor('cara', [0, 1.22, 0.42], { bone: 'cabeza', size: 1.05 }).anchor('cuello', [0, 0.78, 0.04], { bone: 'cabeza', size: 1.05 }).anchor('lomo', [0, 0.7, -0.16], { bone: 'torso', rot: [-80, 0, 0], size: 0.8 }).anchor('mano', [-0.36, 0.5, 0.36], { bone: 'codo.R', size: 0.8 });
  return s;
}

export function serpiente({ color = '#6cbf4b', color2 = '#f6d356' } = {}) {
  const s = new Sculpt('serpiente', { rig: 'serpiente', res: 90 });
  s.mat('piel', { color, color2: dark(color, 0.16), pattern: 'spots', scale: 5.5, amount: 0.5, rough: 0.35 }).mat('panza', color2);
  const coil = [];
  for (let i = 0; i <= 16; i++) { const a = i * 0.62, r = 0.46 - i * 0.014; coil.push([Math.cos(a) * r, 0.12 + i * 0.022, Math.sin(a) * r * 0.9, 0.055 + Math.min(1, i / 6) * 0.065]); }
  s.bone('cuello', 'root', [0, 0.44, 0]).bone('cabeza', 'cuello', [0, 1.05, 0.12]);
  s.soft('cuerpo', 0.02).limb(coil, 'piel').limb([coil.at(-1), [0.02, 0.62, -0.1, 0.13], [0, 0.86, -0.02, 0.12], [0, 1.04, 0.08, 0.115]], 'piel', { bones: ['root', 'cuello', 'cuello'], blend: 0.08 });
  s.ball([0, 1.12, 0.2], [0.21, 0.16, 0.25], 'piel', { bone: 'cabeza', blend: 0.07 }).paint('limb', { path: [[0, 0.6, 0.05, 0.1], [0, 0.86, 0.12, 0.09], [0, 1.0, 0.24, 0.1], [0, 1.03, 0.42, 0.08]], bone: 'cuello' }, 'panza');
  s.hard().set({ bone: 'cabeza' }).eye([0.135, 1.2, 0.32], 0.062, { style: 'slit', iris: '#f2a52b', dir: [0.5, 0.2, 1], tall: 1.1, mirror: true });
  s.line([[0, 1.07, 0.455], [0.1, 1.08, 0.4], [0.17, 1.12, 0.29]], 0.01, '#2b4a24', { mirror: true });
  s.tube([[0, 1.06, 0.44, 0.012], [0, 1.03, 0.58, 0.01]], '#e2455a').tube([[0, 1.03, 0.57, 0.009], [0.035, 1.035, 0.65, 0.004]], '#e2455a', { mirror: true });
  s.anchor('cabeza', [0, 1.26, 0.16], { bone: 'cabeza', size: 0.6 }).anchor('cuello', [0, 0.96, 0.06], { bone: 'cabeza', size: 0.75 }).anchor('cara', [0, 1.2, 0.4], { bone: 'cabeza', size: 0.6 });
  return s;
}

// ------------------------------------------------------------ aves

function birdBase(name, { body, belly, wing = body, beak = '#f2a63a', leg = beak, size = [0.33, 0.36, 0.33], y = 0.52, head = null, res = 64, legs = true, tail = true, beakShape = 'corto' }) {
  const s = new Sculpt(name, { rig: 'ave', res });
  s.mat('pluma', typeof body === 'string' ? { color: body, rough: 0.85 } : body).mat('panza', belly).mat('ala', typeof wing === 'string' ? { color: wing, rough: 0.85 } : wing).mat('pico', { color: beak, rough: 0.45 }).mat('pata', leg);
  const H = head || { at: [0, y + size[1] * 0.92, 0.08], r: 0.28 };
  s.bone('torso', 'root', [0, y, 0]).bone('cabeza', 'torso', [0, H.at[1] - H.r * 0.7, H.at[2] * 0.6]).bones2('ala', 'torso', [size[0] * 0.86, y + size[1] * 0.4, 0]).bones2('ala2', 'ala', [size[0] * 1.2, y, -0.05]).bones2('pierna', 'root', [0.12, y - size[1] * 0.7, 0]).bone('cola1', 'torso', [0, y - 0.05, -size[2] * 0.85]);
  s.soft('cuerpo', 0.12).ball([0, y, 0], size, 'pluma', { bone: 'torso' }).ball(H.at, H.r, 'pluma', { bone: 'cabeza', blend: 0.1 });
  s.paint('ball', { at: [0, y - size[1] * 0.18, size[2] * 0.72], size: [size[0] * 0.72, size[1] * 0.82, size[2] * 0.6], bone: 'torso' }, 'panza');
  s.hard();
  s.ball([size[0] * 0.98, y + 0.0, -0.02], [0.07, size[1] * 0.72, size[2] * 0.72], 'ala', { bone: 'ala.L', rot: [18, 0, 9], mirror: true });
  if (tail) for (const a of [-16, 0, 16]) s.leaf([0, y - 0.02, -size[2] * 0.8], 0.3, 0.13, 'ala', { rot: [-104, a, 0], bend: -10, thick: 0.03, bone: 'cola1' });
  if (legs) {
    s.tube([[0.12, y - size[1] * 0.75, 0, 0.026], [0.12, 0.04, 0.01, 0.022]], 'pata', { bone: 'pierna.L', mirror: true, seg: 6 });
    for (const a of [-28, 0, 28]) s.tube([[0.12, 0.028, 0.0, 0.022], [0.12 + Math.sin(a * 0.0175) * 0.13, 0.02, Math.cos(a * 0.0175) * 0.13, 0.014]], 'pata', { bone: 'pierna.L', mirror: true, seg: 6 });
  }
  const [hx, hy, hz] = H.at, r = H.r;
  s.set({ bone: 'cabeza' });
  if (beakShape === 'corto') s.cone([hx, hy - r * 0.16, hz + r * 0.86], r * 0.27, r * 0.62, 'pico', { rot: [96, 0, 0], seg: 10 });
  if (beakShape === 'pato') s.ball([hx, hy - r * 0.26, hz + r * 1.12], [r * 0.38, r * 0.13, r * 0.44], 'pico', { rot: [6, 0, 0] });
  if (beakShape === 'gancho') s.tube([[hx, hy - r * 0.04, hz + r * 0.82, r * 0.26], [hx, hy - r * 0.08, hz + r * 1.22, r * 0.18], [hx, hy - r * 0.42, hz + r * 1.38, r * 0.02]], 'pico');
  s.anchor('cabeza', [hx, hy + r * 0.9, hz - 0.02], { bone: 'cabeza', size: r / 0.36, rot: [-4, 0, 0] }).anchor('cara', [hx, hy + r * 0.2, hz + r * 0.9], { bone: 'cabeza', size: r / 0.36 }).anchor('cuello', [0, hy - r * 0.8, hz * 0.7], { bone: 'cabeza', size: r / 0.2 }).anchor('lomo', [0, y + size[1] * 0.6, -size[2] * 0.7], { bone: 'torso' }).anchor('mano', [size[0] * 1.15, y - 0.12, 0.2], { bone: 'ala.L', size: 0.7 });
  s.info = { hx, hy, hz, r, y, size };
  return s;
}

export function pajaro({ color = '#4d9be0', color2 = '#fdebc8' } = {}) {
  const s = birdBase('pájaro', { body: color, belly: color2, wing: dark(color, 0.1), size: [0.34, 0.33, 0.36], y: 0.5, head: { at: [0, 0.82, 0.16], r: 0.27 } });
  const { hy, hz, r } = s.info;
  s.eye([0.15, hy + 0.05, hz + r * 0.8], 0.055, { dir: [0.45, 0.05, 1], tall: 1.2, mirror: true });
  for (const a of [-18, 0, 18]) s.leaf([0, hy + r * 0.86, hz - 0.03], 0.14, 0.07, 'pluma', { rot: [-24, 0, a], thick: 0.03 });
  s.ball([0.19, hy - 0.06, hz + r * 0.72], [0.045, 0.028, 0.025], '#f29c9c', { mirror: true });
  return s;
}
export function pato({ color = '#f8d13f' } = {}) {
  const s = birdBase('pato', { body: color, belly: pale(color, 0.08), wing: dark(color, 0.07), beak: '#f28a2e', size: [0.34, 0.3, 0.42], y: 0.44, head: { at: [0, 0.92, 0.2], r: 0.27 }, beakShape: 'pato' });
  const { hy, hz, r } = s.info;
  return s.eye([0.15, hy + 0.05, hz + r * 0.8], 0.052, { dir: [0.45, 0.05, 1], tall: 1.25, mirror: true });
}
export function pinguino({ color = '#2f3a56' } = {}) {
  const s = birdBase('pingüino', { body: color, belly: '#fbf7ee', wing: color, size: [0.36, 0.46, 0.33], y: 0.5, head: { at: [0, 1.02, 0.05], r: 0.32 }, tail: false });
  const { hy, hz, r } = s.info;
  s.set({ group: 'cuerpo' }).paint('ball', { at: [0.13, hy - 0.05, hz + r * 0.8], size: [0.17, 0.2, 0.2], mirror: true, bone: 'cabeza' }, 'panza').hard();
  s.eye([0.135, hy + 0.05, hz + r * 0.88], 0.055, { dir: [0.35, 0.05, 1], tall: 1.3, mirror: true });
  s.ball([0.2, hy - 0.08, hz + r * 0.78], [0.05, 0.03, 0.025], '#f5a3a3', { mirror: true });
  s.ball([0.13, 0.045, 0.1], [0.12, 0.05, 0.16], 'pata', { bone: 'pierna.L', mirror: true });
  return s;
}
export function buho({ color = '#9a6b45', color2 = '#f3e0ba' } = {}) {
  const s = birdBase('búho', { body: { color, color2: dark(color, 0.12), pattern: 'speckle', scale: 6, amount: 0.5 }, belly: { color: color2, color2: dark(color2, 0.14), pattern: 'scales', scale: 9, amount: 0.9 }, wing: dark(color, 0.08), size: [0.36, 0.42, 0.32], y: 0.5, head: { at: [0, 0.98, 0.04], r: 0.35 } });
  const { hy, hz, r } = s.info;
  s.mat('disco', color2).ball([0.145, hy + 0.02, hz + r * 0.76], [0.16, 0.17, 0.07], 'disco', { rot: [0, 18, 0], mirror: true });
  s.eye([0.145, hy + 0.03, hz + r * 0.93], 0.1, { style: 'big', iris: '#f3a92c', white: '#ffe9a8', dir: [0.22, 0.03, 1], tall: 1, mirror: true });
  s.extrude([0.22, hy + r * 0.66, hz], [[-0.09, 0], [0.08, 0], [0.07, 0.2]], 0.07, 'pluma', { rot: [-8, 0, -14], bevel: 0.02, mirror: true });
  return s;
}
export function gallo({ color = '#f5efe2' } = {}) {
  const s = birdBase('gallina', { body: color, belly: color, wing: dark(color, 0.08), beak: '#f2a63a', size: [0.36, 0.34, 0.42], y: 0.5, head: { at: [0, 0.98, 0.2], r: 0.22 } });
  const { hy, hz, r } = s.info;
  s.mat('cresta', { color: '#dc4438', rough: 0.6 });
  for (const [z, h] of [[0.1, 0.08], [0.0, 0.11], [-0.1, 0.085]]) s.ball([0, hy + r * 0.98 + h * 0.3, hz + z], [0.045, h, 0.06], 'cresta');
  s.ball([0, hy - r * 0.72, hz + r * 0.86], [0.045, 0.08, 0.04], 'cresta');
  return s.eye([0.13, hy + 0.04, hz + r * 0.74], 0.042, { dir: [0.6, 0.05, 1], tall: 1.2, mirror: true });
}
export function loro({ color = '#e0413b' } = {}) {
  const s = birdBase('loro', { body: color, belly: pale(color, 0.05), wing: { color: '#3a7bd8', color2: '#f7c53b', pattern: 'gradient', axis: 'y', from: 0.4, to: 0.75 }, beak: '#3a3340', size: [0.29, 0.38, 0.28], y: 0.56, head: { at: [0, 1.04, 0.08], r: 0.29 }, beakShape: 'gancho' });
  const { hy, hz, r } = s.info;
  s.ball([0.15, hy + 0.02, hz + r * 0.72], [0.11, 0.12, 0.08], '#fdf6ea', { mirror: true });
  for (const [a, c] of [[-12, '#f7c53b'], [0, color], [12, '#3a7bd8']]) s.leaf([0, 0.42, -0.2], 0.6, 0.12, c, { rot: [-150, a, 0], bend: 8, thick: 0.03, bone: 'cola1' });
  return s.eye([0.165, hy + 0.04, hz + r * 0.9], 0.05, { dir: [0.5, 0.05, 1], tall: 1.1, mirror: true });
}
export function fenix({ color = '#ff7a2b' } = {}) {
  const s = birdBase('fénix', { body: { color, color2: '#ffc83d', pattern: 'gradient', axis: 'y', from: 0.4, to: 1.05, emit: 0.35 }, belly: { color: '#ffd45e', emit: 0.4 }, wing: { color: '#e6402e', emit: 0.2 }, size: [0.29, 0.36, 0.3], y: 0.66, head: { at: [0, 1.16, 0.14], r: 0.24 }, beakShape: 'gancho' });
  const { hy, hz, r } = s.info;
  s.mat('llama', { base: 'fuego', color: '#ff5a24', color2: '#ffd34d', axis: 'y', from: 0.2, to: 1.4, emit: 1.6 });
  for (const [a, l] of [[-34, 0.62], [-16, 0.82], [0, 0.95], [16, 0.82], [34, 0.62]]) s.leaf([0, 0.56, -0.22], l, 0.17, 'llama', { rot: [-128, a, 0], bend: 46, thick: 0.03, bone: 'cola1', tip: 0.7 });
  for (const [i, a] of [-24, 0, 24].entries()) s.leaf([0, hy + r * 0.8, hz - 0.04], 0.26 + (i === 1 ? 0.08 : 0), 0.09, 'llama', { rot: [-30, 0, a], bend: -30, thick: 0.03 });
  for (let i = 0; i < 6; i++) s.leaf([0.3 + i * 0.06, 0.82 + i * 0.05, -0.04 - i * 0.02], 0.58 - i * 0.03, 0.17, i % 2 ? 'llama' : 'ala', { rot: [-14, 8, -118 + i * 17], bend: 16, thick: 0.03, bone: i < 3 ? 'ala.L' : 'ala2.L', mirror: true });
  return s.eye([0.135, hy + 0.04, hz + r * 0.78], 0.045, { dir: [0.5, 0.05, 1], tall: 1.2, mirror: true });
}

// ------------------------------------------------------------ mar

export function pez({ color = '#f5822a', color2 = '#fff3e0' } = {}) {
  const s = new Sculpt('pez', { rig: 'pez', res: 64 });
  s.mat('escama', { color, color2, pattern: 'stripes', axis: 'z', scale: 2.3, amount: 0.24, wobble: 0.05, rough: 0.35 }).mat('aleta', { color: dark(color, 0.04), rough: 0.5, sss: 0.5 });
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cola1', 'torso', [0, 0.6, -0.3]).bone('cola2', 'cola1', [0, 0.6, -0.52]).bones2('aleta', 'torso', [0.24, 0.5, 0.12]);
  s.soft('cuerpo', 0.12).ball([0, 0.6, 0.06], [0.27, 0.34, 0.44], 'escama', { bone: 'torso' }).limb([[0, 0.6, -0.2, 0.2], [0, 0.6, -0.52, 0.07]], 'escama', { bone: 'cola1' });
  s.hard();
  for (const [r, l] of [[-52, 0.44], [-90, 0.26], [-128, 0.44]]) s.leaf([0, 0.6, -0.48], l, 0.2, 'aleta', { rot: [r, 0, 0], twist: 0, bone: 'cola2', thick: 0.03, bend: 0, fold: 0 });
  s.extrude([0, 0.86, 0], [[-0.24, 0], [0.2, 0], [0.02, 0.2], [-0.2, 0.22]], 0.04, 'aleta', { rot: [0, -90, 0], bevel: 0.012, bone: 'torso' });
  s.leaf([0.24, 0.5, 0.12], 0.3, 0.2, 'aleta', { rot: [-60, 40, -90], bone: 'aleta.L', mirror: true, thick: 0.025 });
  s.set({ bone: 'torso' }).eye([0.19, 0.7, 0.33], 0.085, { style: 'big', iris: '#2b2430', dir: [0.8, 0.1, 0.75], tall: 1, mirror: true });
  s.line([[0, 0.52, 0.495], [0.08, 0.53, 0.47], [0.13, 0.56, 0.42]], 0.012, '#7d3315', { mirror: true });
  s.anchor('cabeza', [0, 0.95, 0.12], { bone: 'torso', size: 0.7 }).anchor('cara', [0, 0.7, 0.46], { bone: 'torso', size: 0.8 }).anchor('cuello', [0, 0.56, 0.1], { bone: 'torso', size: 1.4, rot: [90, 0, 0] });
  return s;
}
export function tiburon({ color = '#6f8fae' } = {}) {
  const s = new Sculpt('tiburón', { rig: 'pez', res: 80 });
  s.mat('piel', { color, rough: 0.35 }).mat('panza', '#f2f3ef');
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cola1', 'torso', [0, 0.6, -0.4]).bone('cola2', 'cola1', [0, 0.62, -0.78]).bones2('aleta', 'torso', [0.26, 0.5, 0.16]);
  s.soft('cuerpo', 0.12).ball([0, 0.6, 0.1], [0.31, 0.31, 0.62], 'piel', { bone: 'torso' }).limb([[0, 0.6, -0.3, 0.22], [0, 0.64, -0.82, 0.07]], 'piel', { bone: 'cola1' }).ball([0, 0.62, 0.6], [0.2, 0.17, 0.26], 'piel', { bone: 'torso' });
  s.paint('ball', { at: [0, 0.38, 0.2], size: [0.36, 0.2, 0.72], bone: 'torso' }, 'panza');
  s.cut('ball', { at: [0, 0.44, 0.64], size: [0.19, 0.085, 0.24], bone: 'torso', blend: 0.02 }, '#8f2f3b');
  s.hard();
  const fin = [[-0.2, 0], [0.18, 0], [-0.02, 0.24], [-0.16, 0.38]];
  s.extrude([0, 0.86, 0.04], fin, 0.06, 'piel', { rot: [0, -90, 0], bevel: 0.02, bone: 'torso' });
  s.extrude([0, 0.64, -0.78], [[0.08, -0.06], [0.08, 0.06], [-0.24, 0.46], [-0.14, 0.02], [-0.18, -0.26]], 0.05, 'piel', { rot: [0, -90, 0], bevel: 0.015, bone: 'cola2' });
  s.leaf([0.24, 0.5, 0.18], 0.5, 0.26, 'piel', { rot: [-96, 52, -40], bone: 'aleta.L', mirror: true, thick: 0.05 });
  s.set({ bone: 'torso' });
  for (let i = 0; i < 4; i++) s.cone([0.025 + i * 0.045, 0.505, 0.8 - i * i * 0.012], 0.022, 0.055, '#ffffff', { rot: [180, 0, 0], mirror: true, seg: 5 });
  s.eye([0.215, 0.7, 0.56], 0.048, { dir: [0.9, 0.15, 0.5], tall: 1, mirror: true });
  for (let i = 0; i < 3; i++) s.line([[0.285, 0.68, 0.28 - i * 0.07], [0.305, 0.56, 0.27 - i * 0.07]], 0.01, dark(color, 0.18), { mirror: true });
  s.anchor('cabeza', [0, 0.84, 0.44], { bone: 'torso', size: 0.8 }).anchor('cara', [0, 0.72, 0.74], { bone: 'torso', size: 0.75 });
  return s;
}
export function ballena({ color = '#4b7fc0' } = {}) {
  const s = new Sculpt('ballena', { rig: 'pez', res: 80 });
  s.mat('piel', { color, rough: 0.4 }).mat('panza', { color: '#eef3f5', color2: '#c9d8e2', pattern: 'stripes', axis: 'x', scale: 10, amount: 0.24, wobble: 0 });
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cola1', 'torso', [0, 0.58, -0.4]).bone('cola2', 'cola1', [0, 0.74, -0.86]).bones2('aleta', 'torso', [0.4, 0.42, 0.16]);
  s.soft('cuerpo', 0.16).ball([0, 0.62, 0.12], [0.5, 0.47, 0.6], 'piel', { bone: 'torso' }).limb([[0, 0.58, -0.34, 0.28], [0, 0.74, -0.86, 0.085]], 'piel', { bone: 'cola1' });
  s.paint('ball', { at: [0, 0.24, 0.34], size: [0.6, 0.32, 0.8], bone: 'torso' }, 'panza');
  s.hard().leaf([0.04, 0.74, -0.84], 0.44, 0.24, 'piel', { rot: [-70, 40, -62], bone: 'cola2', mirror: true, thick: 0.05 }).leaf([0.42, 0.42, 0.18], 0.42, 0.2, 'piel', { rot: [-110, 60, -20], bone: 'aleta.L', mirror: true, thick: 0.05 });
  s.set({ bone: 'torso' }).eye([0.42, 0.6, 0.48], 0.05, { dir: [0.85, 0, 0.7], tall: 1.2, mirror: true });
  s.line([[0.1, 0.47, 0.7], [0.32, 0.47, 0.58], [0.44, 0.54, 0.4]], 0.012, dark(color, 0.18), { mirror: true });
  for (const [x, h] of [[-0.12, 0.34], [0, 0.44], [0.12, 0.34]]) s.tube([[x * 0.2, 1.06, 0.1, 0.035], [x * 0.7, 1.06 + h * 0.7, 0.1, 0.045], [x * 2, 1.06 + h, 0.1, 0.05], [x * 2.8, 1.04 + h * 0.7, 0.1, 0.02]], { color: '#a7e3f5', emit: 0.25, rough: 0.2 });
  s.anchor('cabeza', [0, 1.06, 0.3], { bone: 'torso', size: 1.1 }).anchor('cara', [0, 0.66, 0.74], { bone: 'torso', size: 1.2 });
  return s;
}
export function pulpo({ color = '#d4557f' } = {}) {
  const s = new Sculpt('pulpo', { rig: 'flotante', res: 84 });
  s.mat('piel', { color, color2: pale(color, 0.1), pattern: 'speckle', scale: 4, amount: 0.45, rough: 0.35, sss: 0.4 }).mat('ventosa', pale(color, 0.2));
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cabeza', 'torso', [0, 0.62, 0]);
  s.soft('cuerpo', 0.12).ball([0, 0.92, -0.04], [0.42, 0.44, 0.4], 'piel', { bone: 'cabeza' }).ball([0, 0.58, 0.02], [0.32, 0.22, 0.3], 'piel', { bone: 'torso' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39, c = Math.sin(a), d = Math.cos(a), w = i % 2 ? 0.06 : -0.03;
    s.bone('tent' + i, 'torso', [c * 0.22, 0.5, d * 0.2]).bone('tentb' + i, 'tent' + i, [c * 0.44, 0.2, d * 0.4]);
    s.limb([[c * 0.2, 0.5, d * 0.18, 0.12], [c * 0.42, 0.24, d * 0.38, 0.095], [c * 0.6 + w, 0.09, d * 0.54, 0.07], [c * 0.72 + w * 2, 0.16 + w, d * 0.66, 0.045], [c * 0.68 + w * 3, 0.27 + w, d * 0.64, 0.025]], 'piel', { bones: ['tent' + i, 'tentb' + i, 'tentb' + i, 'tentb' + i], blend: 0.05 });
  }
  s.hard().set({ bone: 'cabeza' }).eye([0.165, 0.76, 0.34], 0.085, { style: 'dot', dir: [0.3, 0, 1], tall: 1.2, mirror: true });
  s.line([[0, 0.62, 0.355], [0.05, 0.615, 0.35], [0.085, 0.64, 0.34]], 0.012, dark(color, 0.22), { mirror: true });
  s.ball([0.27, 0.68, 0.3], [0.05, 0.03, 0.03], '#ff9fa8', { mirror: true });
  s.anchor('cabeza', [0, 1.34, -0.04], { bone: 'cabeza', size: 1 }).anchor('cara', [0, 0.78, 0.4], { bone: 'cabeza', size: 1 }).anchor('cuello', [0, 0.56, 0], { bone: 'torso', size: 1.8 }).anchor('mano', [0.5, 0.4, 0.42], { bone: 'torso', size: 0.8 });
  return s;
}
export function cangrejo({ color = '#e2503c' } = {}) {
  const s = new Sculpt('cangrejo', { rig: 'cuadrupedo', res: 72 });
  s.mat('piel', { color, color2: pale(color, 0.08), pattern: 'speckle', scale: 6, amount: 0.4, rough: 0.4 }).mat('panza', '#f8d2ae');
  s.bone('torso', 'root', [0, 0.36, 0]).bone('cabeza', 'torso', [0, 0.4, 0]).bones2('pataD', 'torso', [0.36, 0.3, 0.1]).bones2('pataT', 'torso', [0.36, 0.3, -0.14]).bones2('brazo', 'torso', [0.36, 0.44, 0.2]);
  s.soft('cuerpo', 0.06).ball([0, 0.4, 0], [0.46, 0.27, 0.34], 'piel', { bone: 'torso' }).paint('ball', { at: [0, 0.24, 0.2], size: [0.42, 0.14, 0.3], bone: 'torso' }, 'panza');
  s.hard();
  for (const [z, b] of [[0.12, 'pataD.L'], [-0.04, 'pataT.L'], [-0.2, 'pataD.L']]) s.tube([[0.36, 0.32, z, 0.05], [0.6, 0.4, z * 1.4, 0.042], [0.72, 0.02, z * 1.8, 0.012]], 'piel', { bone: b, mirror: true });
  s.tube([[0.36, 0.44, 0.18, 0.065], [0.58, 0.5, 0.32, 0.06], [0.58, 0.62, 0.42, 0.06]], 'piel', { bone: 'brazo.L', mirror: true });
  s.soft('pinza', 0.03).ball([0.58, 0.74, 0.44], [0.17, 0.2, 0.11], 'piel', { bone: 'brazo.L', mirror: true }).cut('poly', { at: [0.585, 0.88, 0.44], outline: [[-0.045, 0.14], [0.05, 0.14], [0.0, -0.12]], depth: 0.4, round: 0.01, bone: 'brazo.L', mirror: true, blend: 0.01 }, 'piel');
  s.hard().set({ bone: 'cabeza' }).tube([[0.13, 0.58, 0.16, 0.03], [0.14, 0.74, 0.2, 0.026]], 'piel', { mirror: true }).eye([0.14, 0.8, 0.22], 0.078, { style: 'dot', dir: [0.1, 0.05, 1], tall: 1.1, mirror: true });
  s.line([[0, 0.4, 0.345], [0.07, 0.405, 0.335], [0.13, 0.44, 0.32]], 0.012, '#7c2322', { mirror: true });
  s.anchor('cabeza', [0, 0.68, 0], { bone: 'torso', size: 0.9 }).anchor('cara', [0, 0.78, 0.3], { bone: 'cabeza', size: 0.8 }).anchor('mano', [0.6, 0.9, 0.46], { bone: 'brazo.L', size: 0.7 });
  return s;
}

// ------------------------------------------------------------ bichos

export function abeja({ color = '#f7c035' } = {}) {
  const s = new Sculpt('abeja', { rig: 'flotante', res: 64 });
  s.mat('piel', { color, color2: '#3a2c33', pattern: 'stripes', axis: 'z', scale: 3.2, amount: 0.42, wobble: 0.02, rough: 0.7 }).mat('cara', color).mat('ala', { color: '#dff3fb', glass: 0.5, rough: 0.1, emit: 0.1 });
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cabeza', 'torso', [0, 0.62, 0.24]).bones2('ala', 'torso', [0.1, 0.86, -0.04]);
  s.soft('cuerpo', 0.05).ball([0, 0.6, -0.1], [0.3, 0.29, 0.38], 'piel', { bone: 'torso' }).ball([0, 0.64, 0.28], [0.27, 0.26, 0.23], 'cara', { bone: 'cabeza' });
  s.hard().cone([0, 0.58, -0.44], 0.05, 0.16, '#3a2c33', { rot: [-94, 0, 0], bone: 'torso' });
  s.leaf([0.1, 0.84, -0.02], 0.52, 0.32, 'ala', { rot: [-34, -20, -42], bone: 'ala.L', mirror: true, thick: 0.02 }).leaf([0.1, 0.82, -0.12], 0.38, 0.24, 'ala', { rot: [-60, -26, -50], bone: 'ala.L', mirror: true, thick: 0.02 });
  s.set({ bone: 'cabeza' }).tube([[0.08, 0.86, 0.36, 0.014], [0.14, 1.0, 0.44, 0.012]], '#3a2c33', { mirror: true, seg: 6 }).ball([0.145, 1.02, 0.45], 0.034, '#3a2c33', { mirror: true });
  s.eye([0.125, 0.66, 0.46], 0.062, { dir: [0.35, 0, 1], tall: 1.3, mirror: true });
  s.line([[0, 0.56, 0.505], [0.05, 0.56, 0.495], [0.08, 0.585, 0.48]], 0.011, '#6b3f1f', { mirror: true }).ball([0.19, 0.57, 0.44], [0.04, 0.025, 0.02], '#f29a7c', { mirror: true });
  s.anchor('cabeza', [0, 0.88, 0.26], { bone: 'cabeza', size: 0.7 }).anchor('cara', [0, 0.68, 0.5], { bone: 'cabeza', size: 0.75 });
  return s;
}
export function mariposa({ color = '#f0803c', color2 = '#5b78e0' } = {}) {
  const s = new Sculpt('mariposa', { rig: 'flotante', res: 48 });
  s.mat('cuerpo', '#3a2f45').mat('ala', { color, rough: 0.7 }).mat('ala2', { color: color2, rough: 0.7 }).mat('borde', '#34283f').mat('punto', '#fff1c9');
  s.bone('torso', 'root', [0, 0.7, 0]).bone('cabeza', 'torso', [0, 0.98, 0]).bones2('ala', 'torso', [0.04, 0.76, 0]);
  s.soft('c', 0.04).limb([[0, 0.38, 0, 0.045], [0, 0.72, 0, 0.075], [0, 0.88, 0, 0.07]], 'cuerpo', { bone: 'torso' }).ball([0, 1.0, 0.02], 0.115, 'cuerpo', { bone: 'cabeza' }).hard();
  const w1 = [[0.02, 0.0], [0.16, 0.34], [0.46, 0.56], [0.74, 0.52], [0.78, 0.28], [0.58, 0.02], [0.3, -0.08]], w2 = [[0.02, 0], [0.3, -0.04], [0.52, -0.14], [0.52, -0.38], [0.36, -0.52], [0.2, -0.42]];
  const inset = (p, k) => { const c = [0.38, p[1][1] > 0 ? 0.24 : -0.26]; return p.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]); };
  for (const [w, m] of [[w1, 'ala'], [w2, 'ala2']]) { s.extrude([0.04, 0.76, -0.01], w, 0.025, 'borde', { bone: 'ala.L', rot: [0, -22, 0], mirror: true }); s.extrude([0.04, 0.76, -0.01], inset(w, 0.78), 0.05, m, { bone: 'ala.L', rot: [0, -22, 0], mirror: true }); }
  s.ball([0.58, 1.14, 0.22], [0.06, 0.06, 0.03], 'punto', { bone: 'ala.L', mirror: true }).ball([0.42, 0.46, 0.17], [0.05, 0.05, 0.03], 'punto', { bone: 'ala.L', mirror: true });
  s.set({ bone: 'cabeza' }).tube([[0.03, 1.08, 0.04, 0.01], [0.1, 1.26, 0.06, 0.009], [0.18, 1.34, 0.07, 0.008]], 'cuerpo', { mirror: true, seg: 6 }).ball([0.18, 1.34, 0.07], 0.022, 'cuerpo', { mirror: true });
  s.eye([0.05, 1.02, 0.12], 0.032, { style: 'big', iris: '#2b2430', dir: [0.4, 0, 1], mirror: true });
  s.anchor('cabeza', [0, 1.1, 0.02], { bone: 'cabeza', size: 0.32 });
  return s;
}
export function mariquita({ color = '#e0382f' } = {}) {
  const s = new Sculpt('mariquita', { rig: 'cuadrupedo', res: 60 });
  s.mat('concha', { color, rough: 0.2 }).mat('negro', { color: '#2c2531', rough: 0.35 });
  s.bone('torso', 'root', [0, 0.3, 0]).bone('cabeza', 'torso', [0, 0.32, 0.3]).bones2('pataD', 'torso', [0.3, 0.2, 0.18]).bones2('pataT', 'torso', [0.3, 0.2, -0.2]);
  s.soft('c', 0.02).ball([0, 0.24, -0.02], [0.46, 0.46, 0.5], 'concha', { bone: 'torso' }).box([0, -0.12, 0], [2, 0.5, 2], 'concha', { op: 'cut' });
  for (const [x, y, z] of [[0.24, 0.56, 0.12], [0.34, 0.4, -0.16], [0.16, 0.62, -0.2], [0.12, 0.5, -0.42]]) s.paint('ball', { at: [x, y, z], size: 0.1, bone: 'torso', mirror: true }, 'negro');
  s.paint('box', { at: [0, 0.6, -0.1], size: [0.03, 0.6, 1], round: 0.005, bone: 'torso' }, 'negro');
  s.hard().ball([0, 0.34, 0.42], [0.27, 0.24, 0.2], 'negro', { bone: 'cabeza' });
  for (const [z, b] of [[0.2, 'pataD.L'], [0, 'pataT.L'], [-0.24, 'pataD.L']]) s.tube([[0.3, 0.2, z, 0.035], [0.48, 0.2, z * 1.2, 0.03], [0.54, 0.02, z * 1.35, 0.02]], 'negro', { bone: b, mirror: true });
  s.set({ bone: 'cabeza' }).eye([0.12, 0.4, 0.57], 0.075, { style: 'big', iris: '#2c2531', dir: [0.3, 0.1, 1], mirror: true }).tube([[0.08, 0.54, 0.46, 0.014], [0.16, 0.72, 0.54, 0.012]], 'negro', { mirror: true }).ball([0.16, 0.73, 0.545], 0.032, 'negro', { mirror: true });
  s.line([[0, 0.27, 0.615], [0.05, 0.27, 0.605], [0.08, 0.295, 0.59]], 0.012, '#f6b5a4', { mirror: true });
  s.anchor('cabeza', [0, 0.56, 0.4], { bone: 'cabeza', size: 0.7 }).anchor('lomo', [0, 0.72, -0.1], { bone: 'torso' });
  return s;
}
export function arana({ color = '#4a3b5e' } = {}) {
  const s = new Sculpt('araña', { rig: 'cuadrupedo', res: 60 });
  s.mat('piel', { color, color2: '#e2503c', pattern: 'fur', scale: 2, amount: 0, rough: 0.8 }).mat('marca', '#e2503c');
  s.bone('torso', 'root', [0, 0.42, 0]).bone('cabeza', 'torso', [0, 0.42, 0.2]);
  for (const b of ['pataD', 'pataT']) s.bones2(b, 'torso', [0.18, 0.42, b === 'pataD' ? 0.16 : 0]);
  s.soft('c', 0.06).ball([0, 0.52, -0.28], [0.34, 0.31, 0.36], 'piel', { bone: 'torso' }).ball([0, 0.42, 0.18], [0.24, 0.2, 0.23], 'piel', { bone: 'cabeza' }).paint('ball', { at: [0, 0.8, -0.34], size: [0.1, 0.1, 0.2], bone: 'torso' }, 'marca').hard();
  [[0.26, 60, 'pataD'], [0.12, 22, 'pataT'], [-0.02, -14, 'pataD'], [-0.1, -48, 'pataT']].forEach(([z, a, b]) => { const c = Math.cos(a * 0.0175), d = Math.sin(a * 0.0175); s.tube([[0.16, 0.42, z, 0.04], [0.16 + c * 0.36, 0.74, z + d * 0.36, 0.035], [0.16 + c * 0.72, 0.02, z + d * 0.72, 0.012]], 'piel', { bone: b + '.L', mirror: true, smooth: false, seg: 7 }); });
  s.set({ bone: 'cabeza' }).eye([0.085, 0.5, 0.37], 0.06, { dir: [0.2, 0.15, 1], tall: 1.1, mirror: true }).eye([0.18, 0.55, 0.3], 0.035, { dir: [0.6, 0.3, 1], mirror: true });
  s.cone([0.05, 0.33, 0.38], 0.025, 0.09, '#fff3e0', { rot: [176, 0, 0], mirror: true });
  s.anchor('cabeza', [0, 0.62, 0.18], { bone: 'cabeza', size: 0.65 });
  return s;
}
export function caracol({ color = '#e6b98a', concha = '#c65b46' } = {}) {
  const s = new Sculpt('caracol', { rig: 'gota', res: 72 });
  s.mat('piel', { color, rough: 0.35, sss: 0.4 }).mat('concha', { color: concha, rough: 0.35 }).mat('borde', pale(concha, 0.14));
  s.soft('c', 0.08).limb([[0, 0.07, -0.56, 0.03], [0, 0.11, -0.2, 0.13], [0, 0.12, 0.3, 0.14], [0, 0.34, 0.52, 0.14], [0, 0.5, 0.56, 0.15]], 'piel').hard();
  const sp = []; for (let i = 0; i <= 26; i++) { const a = i * 0.46 - 1.2, r = 0.36 * Math.pow(0.915, i); sp.push([0.02, 0.5 + Math.sin(a) * r, -0.1 + Math.cos(a) * r, 0.2 * Math.pow(0.925, i)]); }
  s.tube(sp, 'concha', { steps: 60, seg: 14 }).tube(sp.map(([x, y, z, r]) => [x + r * 0.86, y, z, r * 0.24]), 'borde', { steps: 60, seg: 8 }).tube(sp.map(([x, y, z, r]) => [x - r * 0.86, y, z, r * 0.24]), 'borde', { steps: 60, seg: 8 });
  s.tube([[0.07, 0.6, 0.58, 0.03], [0.12, 0.82, 0.64, 0.024]], 'piel', { mirror: true }).eye([0.12, 0.86, 0.66], 0.055, { dir: [0.15, 0, 1], tall: 1.15, mirror: true });
  s.line([[0, 0.45, 0.705], [0.05, 0.45, 0.695], [0.08, 0.475, 0.68]], 0.011, '#7a4a33', { mirror: true });
  s.anchor('cabeza', [0, 0.66, 0.54], { size: 0.45 }).anchor('lomo', [0, 1.0, -0.1], {});
  return s;
}

// ------------------------------------------------------------ monstruos

export function slime({ color = '#5fd08a', nucleo = null } = {}) {
  const s = new Sculpt('slime', { rig: 'gota', res: 60 });
  s.mat('gel', { color, color2: pale(color, 0.12), pattern: 'gradient', axis: 'y', from: 0.55, to: 1.1, rough: 0.1, glass: 0.3, sss: 0.8 });
  s.soft('c', 0.16).ball([0, 0.4, 0], [0.56, 0.46, 0.54], 'gel').ball([0, 0.72, 0], [0.32, 0.3, 0.32], 'gel').ball([0, 0.12, 0], [0.62, 0.14, 0.6], 'gel', { blend: 0.1 }).box([0, -0.3, 0], [3, 0.6, 3], 'gel', { op: 'cut', blend: 0.03 }).hard();
  s.eye([0.17, 0.52, 0.5], 0.082, { dir: [0.25, 0.1, 1], tall: 1.35, mirror: true });
  s.line([[0, 0.36, 0.555], [0.06, 0.36, 0.55], [0.1, 0.39, 0.54]], 0.015, dark(color, 0.32), { mirror: true });
  s.ball([0.3, 0.4, 0.455], [0.055, 0.032, 0.03], '#ff9d9d', { mirror: true });
  if (nucleo) s.ball([0, 0.36, 0], 0.15, nucleo);
  s.anchor('cabeza', [0, 0.98, 0], { size: 1 }).anchor('cara', [0, 0.54, 0.58], { size: 1 }).anchor('cuello', [0, 0.3, 0], { size: 2.9 }).anchor('mano', [0.62, 0.4, 0.3], { size: 0.9 }).anchor('lomo', [0, 0.8, -0.3], {});
  return s;
}
export function fantasma({ color = '#eef0fb' } = {}) {
  const s = new Sculpt('fantasma', { rig: 'flotante', res: 72 });
  s.mat('tela', { color, color2: '#b9b6ea', pattern: 'gradient', axis: 'y', from: 0.75, to: 0.1, rough: 0.6, sss: 0.9, emit: 0.12 });
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cabeza', 'torso', [0, 0.9, 0]).bones2('brazo', 'torso', [0.36, 0.72, 0.08]);
  s.soft('c', 0.12).limb([[0, 0.42, 0, 0.42], [0, 0.96, 0, 0.4]], 'tela', { bone: 'torso' });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; s.limb([[Math.sin(a) * 0.32, 0.4, Math.cos(a) * 0.32, 0.15], [Math.sin(a) * 0.38, 0.14 + (i % 2) * 0.06, Math.cos(a) * 0.38, 0.075]], 'tela', { bone: 'root', blend: 0.05 }); }
  s.cut('ball', { at: [0, 0.02, 0], size: [0.34, 0.26, 0.34], blend: 0.05 }, '#8d8ac9');
  s.limb([[0.36, 0.72, 0.08, 0.12], [0.55, 0.66, 0.24, 0.085]], 'tela', { bone: 'brazo.L', mirror: true, blend: 0.08 }).hard().set({ bone: 'cabeza' });
  s.eye([0.15, 0.98, 0.365], 0.085, { dir: [0.25, 0.05, 1], tall: 1.45, mirror: true, color: '#2b2545' });
  s.ball([0, 0.78, 0.4], [0.06, 0.08, 0.04], '#2b2545').ball([0.27, 0.84, 0.32], [0.055, 0.03, 0.03], '#f7a8c4', { mirror: true });
  s.anchor('cabeza', [0, 1.33, 0], { bone: 'cabeza', size: 1.05 }).anchor('cara', [0, 0.98, 0.42], { bone: 'cabeza', size: 1.05 }).anchor('cuello', [0, 0.64, 0], { bone: 'torso', size: 2.3 }).anchor('mano', [0.58, 0.64, 0.28], { bone: 'brazo.L', size: 0.9 });
  return s;
}
export function murcielago({ color = '#6b4f8f' } = {}) {
  const s = new Sculpt('murciélago', { rig: 'flotante', res: 64 });
  s.mat('pelo', { color, color2: dark(color, 0.1), pattern: 'fur', scale: 2, rough: 0.9 }).mat('panza', pale(color, 0.16)).mat('ala', { color: dark(color, 0.08), sss: 0.5 }).mat('piel', { color: mixHex(color, '#d86a7c', 0.3), sss: 0.6 });
  s.bone('torso', 'root', [0, 0.7, 0]).bone('cabeza', 'torso', [0, 0.9, 0]);
  s.soft('c', 0.08).ball([0, 0.62, 0], [0.25, 0.28, 0.22], 'pelo', { bone: 'torso' }).ball([0, 0.94, 0.05], [0.3, 0.27, 0.26], 'pelo', { bone: 'cabeza' }).paint('ball', { at: [0, 0.58, 0.2], size: [0.16, 0.2, 0.12], bone: 'torso' }, 'panza').hard();
  s.extrude([0.17, 1.1, 0.02], [[-0.11, 0], [0.12, 0], [0.09, 0.32]], 0.07, 'pelo', { rot: [0, 12, -10], bevel: 0.02, bone: 'cabeza', mirror: true }).extrude([0.175, 1.12, 0.05], [[-0.06, 0], [0.07, 0], [0.06, 0.22]], 0.05, 'piel', { rot: [0, 12, -10], bevel: 0.01, bone: 'cabeza', mirror: true });
  wingPair(s, { at: [0.2, 0.74, -0.02], span: 0.82, arm: 'ala', skin: 'piel' });
  s.set({ bone: 'cabeza' }).eye([0.125, 0.97, 0.27], 0.07, { style: 'dot', dir: [0.3, 0.05, 1], tall: 1.2, mirror: true, iris: '#f4c13d' });
  s.line([[0, 0.83, 0.3], [0.05, 0.825, 0.295], [0.1, 0.85, 0.28]], 0.011, '#2d2138', { mirror: true }).cone([0.045, 0.83, 0.3], 0.016, 0.055, '#ffffff', { rot: [180, 0, 0], mirror: true, seg: 6 }).ball([0, 0.9, 0.32], [0.03, 0.022, 0.02], '#e58296');
  s.anchor('cabeza', [0, 1.18, 0.03], { bone: 'cabeza', size: 0.8 }).anchor('cara', [0, 0.97, 0.32], { bone: 'cabeza', size: 0.8 });
  return s;
}
export function hongo({ color = '#dd4a3c', color2 = '#fff2dc' } = {}) {
  const s = new Sculpt('hongo', { rig: 'bipedo', res: 64 });
  s.mat('gorro', { color, color2: '#fff6e6', pattern: 'spots', scale: 2.7, amount: 0.5, rough: 0.4 }).mat('tallo', { color: color2, rough: 0.7, sss: 0.4 }).mat('laminas', { color: dark(color2, 0.1) });
  s.bone('torso', 'root', [0, 0.3, 0]).bone('cabeza', 'torso', [0, 0.6, 0]).bones2('pierna', 'root', [0.13, 0.16, 0]).bones2('brazo', 'torso', [0.24, 0.42, 0.04]);
  s.soft('t', 0.08).limb([[0, 0.26, 0, 0.27], [0, 0.56, 0, 0.23]], 'tallo', { bone: 'torso' }).ball([0.13, 0.06, 0.05], [0.12, 0.075, 0.16], 'tallo', { bone: 'pierna.L', mirror: true, blend: 0.05 }).limb([[0.24, 0.4, 0.05, 0.065], [0.37, 0.32, 0.14, 0.06]], 'tallo', { bone: 'brazo.L', mirror: true, blend: 0.05 });
  s.soft('g', 0.05).ball([0, 0.7, 0], [0.62, 0.46, 0.6], 'gorro', { bone: 'cabeza' }).cut('box', { at: [0, 0.36, 0], size: [2, 0.6, 2], round: 0.05, bone: 'cabeza', blend: 0.07 }, 'laminas');
  s.hard().set({ bone: 'torso' }).eye([0.115, 0.44, 0.245], 0.06, { dir: [0.35, 0, 1], tall: 1.4, mirror: true });
  s.line([[0, 0.33, 0.275], [0.045, 0.33, 0.27], [0.075, 0.35, 0.262]], 0.011, '#7a4a3c', { mirror: true }).ball([0.18, 0.36, 0.215], [0.038, 0.024, 0.02], '#f59b8d', { mirror: true });
  s.anchor('cabeza', [0, 1.14, 0], { bone: 'cabeza', size: 0.9 }).anchor('cara', [0, 0.46, 0.3], { bone: 'torso', size: 0.7 }).anchor('mano', [0.4, 0.3, 0.18], { bone: 'brazo.L', size: 0.75 }).anchor('cuello', [0, 0.26, 0], { bone: 'torso', size: 1.55 });
  return s;
}
export function golem({ color = '#8c8f9c', nucleo = '#58d6e8' } = {}) {
  const s = new Sculpt('gólem', { rig: 'bipedo' });
  s.mat('roca', { color, color2: dark(color, 0.08), pattern: 'noise', scale: 4, rough: 0.95 }).mat('musgo', { color: '#6b9c4e', rough: 1 }).mat('nucleo', { color: nucleo, emit: 2.2 });
  s.bone('torso', 'root', [0, 0.6, 0]).bone('cabeza', 'torso', [0, 1.2, 0.08]).bones2('pierna', 'root', [0.24, 0.42, 0]).bones2('brazo', 'torso', [0.5, 1.06, 0]).bones2('codo', 'brazo', [0.66, 0.78, 0.04]);
  s.rock([0, 0.94, 0], [0.5, 0.42, 0.36], 'roca', { bone: 'torso', seed: 3 }).rock([0, 0.56, 0], [0.33, 0.2, 0.26], 'roca', { bone: 'torso', seed: 8 }).rock([0, 1.34, 0.12], [0.24, 0.2, 0.22], 'roca', { bone: 'cabeza', seed: 5 });
  s.rock([0.24, 0.2, 0.02], [0.19, 0.24, 0.21], 'roca', { bone: 'pierna.L', seed: 4, mirror: true }).rock([0.52, 1.1, 0], [0.24, 0.22, 0.24], 'roca', { bone: 'brazo.L', seed: 6, mirror: true }).rock([0.64, 0.8, 0.04], [0.14, 0.18, 0.15], 'roca', { bone: 'brazo.L', seed: 9, mirror: true }).rock([0.68, 0.46, 0.1], [0.22, 0.26, 0.23], 'roca', { bone: 'codo.L', seed: 2, mirror: true });
  s.gem([0, 0.98, 0.37], 0.12, 0.16, 'nucleo', { rot: [90, 0, 0], bone: 'torso', sides: 6 }).light([0, 0.98, 0.5], nucleo, 0.6, { bone: 'torso' });
  s.set({ bone: 'torso' }); for (const [x, y, z, r] of [[-0.3, 1.27, 0.05, 0.16], [0.18, 1.3, -0.1, 0.14], [0.5, 1.3, 0, 0.13]]) s.ball([x, y, z], [r, 0.05, r], 'musgo');
  s.set({ bone: 'cabeza' }).eye([0.1, 1.36, 0.33], 0.045, { style: 'glow', color: nucleo, dir: [0.2, 0, 1], tall: 0.9, mirror: true });
  s.anchor('cabeza', [0, 1.52, 0.1], { bone: 'cabeza', size: 0.68 }).anchor('cara', [0, 1.36, 0.36], { bone: 'cabeza', size: 0.65 }).anchor('mano', [-0.68, 0.34, 0.16], { bone: 'codo.R', size: 1.2 }).anchor('lomo', [0, 1.1, -0.34], { bone: 'torso', rot: [-80, 0, 0] }).anchor('cuello', [0, 1.2, 0.08], { bone: 'torso', size: 1.5 });
  return s;
}
export function ojo({ color = '#8b3fb5', iris = '#f2b632' } = {}) {
  const s = new Sculpt('ojo flotante', { rig: 'flotante', res: 60 });
  s.mat('piel', { color, color2: dark(color, 0.1), pattern: 'speckle', scale: 4, amount: 0.5, rough: 0.4 }).mat('globo', { color: '#fdf6ea', rough: 0.12 });
  s.bone('torso', 'root', [0, 0.7, 0]);
  s.set({ bone: 'torso' }).ball([0, 0.7, 0.03], 0.42, 'globo').soft('p', 0.05).ball([0, 0.7, -0.04], 0.45, 'piel').cut('ball', { at: [0, 0.68, 0.4], size: [0.4, 0.33, 0.42], blend: 0.04 }, 'piel');
  for (let i = 0; i < 5; i++) { const a = -70 + i * 35, r = (a * Math.PI) / 180; s.bone('tent' + i, 'torso', [Math.sin(r) * 0.36, 0.7 + Math.cos(r) * 0.36, -0.1]); s.limb([[Math.sin(r) * 0.38, 0.7 + Math.cos(r) * 0.38, -0.1, 0.06], [Math.sin(r) * 0.62, 0.72 + Math.cos(r) * 0.6, -0.12, 0.04]], 'piel', { bone: 'tent' + i }); s.ball([Math.sin(r) * 0.66, 0.73 + Math.cos(r) * 0.64, -0.1], 0.08, 'piel', { bone: 'tent' + i }); s.eye([Math.sin(r) * 0.67, 0.735 + Math.cos(r) * 0.645, -0.03], 0.05, { style: 'big', iris, bone: 'tent' + i }); }
  s.hard().eye([0, 0.68, 0.43], 0.2, { style: 'slit', iris, white: '#fdf6ea', tall: 1, bone: 'torso' });
  s.anchor('cabeza', [0, 1.13, 0], { bone: 'torso', size: 1.05 }).anchor('cara', [0, 0.7, 0.5], { bone: 'torso', size: 1 });
  return s;
}
export function cactus({ color = '#4fa86a', flor = '#f0719c', maceta = null } = {}) {
  const s = new Sculpt('cactus', { rig: 'planta', res: 64 });
  s.mat('piel', { color, color2: dark(color, 0.08), pattern: 'stripes', axis: 'x', scale: 8, amount: 0.4, wobble: 0, rough: 0.6 }).mat('pua', '#f7eec6');
  const y0 = maceta ? 0.3 : 0;
  s.bone('copa', 'root', [0, y0 + 0.1, 0]).set({ bone: 'copa' });
  s.soft('c', 0.06).limb([[0, y0 + 0.2, 0, 0.27], [0, y0 + 0.8, 0, 0.26]], 'piel').limb([[0.2, y0 + 0.5, 0, 0.1], [0.42, y0 + 0.52, 0, 0.115], [0.46, y0 + 0.78, 0, 0.11]], 'piel').limb([[-0.2, y0 + 0.38, 0, 0.09], [-0.4, y0 + 0.4, 0, 0.1], [-0.43, y0 + 0.58, 0, 0.095]], 'piel').hard();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = y0 + 0.18 + (i / 26) * 0.76, c = Math.sin(a), d = Math.cos(a); if (d > 0.55 && y > y0 + 0.44 && y < y0 + 0.78) continue; s.cone([c * 0.26, y, d * 0.26], 0.012, 0.055, 'pua', { rot: [90, (a * 180) / Math.PI, 0], seg: 4 }); }
  for (let i = 0; i < 6; i++) s.leaf([0, y0 + 1.03, 0], 0.17, 0.12, flor, { rot: [-52, i * 60, 0], bend: 40, thick: 0.02 });
  s.ball([0, y0 + 1.08, 0], 0.045, '#f9d24c');
  s.eye([0.1, y0 + 0.68, 0.245], 0.05, { dir: [0.3, 0, 1], tall: 1.3, mirror: true }).line([[0, y0 + 0.56, 0.272], [0.05, y0 + 0.56, 0.268], [0.08, y0 + 0.58, 0.262]], 0.011, '#235238', { mirror: true }).ball([0.17, y0 + 0.59, 0.215], [0.036, 0.022, 0.02], '#f59b8d', { mirror: true });
  if (maceta) s.set({ bone: 'root' }).lathe([0, 0, 0], [[0, 0], [0.24, 0], [0.32, 0.27], [0.36, 0.27], [0.36, 0.36], [0.29, 0.36], [0.28, 0.31], [0, 0.31]], maceta);
  s.anchor('cabeza', [0, y0 + 1.04, 0], { bone: 'copa', size: 0.72 }).anchor('cara', [0, y0 + 0.68, 0.28], { bone: 'copa', size: 0.7 }).anchor('mano', [0.48, y0 + 0.86, 0.06], { bone: 'copa', size: 0.7 });
  return s;
}

export { dark, pale, beast, catLikeFace, pointyEars, birdBase };
