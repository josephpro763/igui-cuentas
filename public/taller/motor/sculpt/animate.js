// Animaciones por tipo de esqueleto. Cada una es una función del tiempo (0..1, en bucle) que
// devuelve la postura de los huesos. Sirven para los sprites, los GIF y el GLB.
import { TAU } from '../core/math.js';
import { poseModel } from './sculpt.js';

const S = (t, k = 1, phase = 0) => Math.sin(TAU * (t * k + phase));
const up = (x) => Math.max(0, x);
const ease = (x) => x * x * (3 - 2 * x);
const pulse = (t, a, b) => (t < a || t > b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

// Cola y orejas en cadena: cada tramo sigue al anterior con retraso
const chain = (names, fn) => Object.fromEntries(names.map((n, i) => [n, { r: fn(i) }]));
const TAIL = ['cola1', 'cola2', 'cola3', 'cola4', 'cola5'];

const biped = {
  idle: (t) => ({
    root: {}, torso: { t: [0, 0.012 * S(t), 0], s: [1 - 0.012 * S(t), 1 + 0.02 * S(t), 1 - 0.012 * S(t)] }, cabeza: { t: [0, 0.014 * S(t, 1, -0.08), 0], r: [1.5 * S(t, 1, -0.1), 0, 0] },
    'brazo.L': { r: [0, 0, 4 + 3 * S(t, 1, 0.1)] }, 'brazo.R': { r: [0, 0, -4 - 3 * S(t, 1, 0.1)] },
    ...chain(TAIL, (i) => [0, 9 * S(t, 1, -0.12 * i), 0]), 'ala.L': { r: [0, 8 * S(t), 0] }, 'ala.R': { r: [0, -8 * S(t), 0] },
    'oreja.L': { r: [0, 0, 3 * S(t, 1, 0.3)] }, 'oreja.R': { r: [0, 0, -3 * S(t, 1, 0.3)] }, capa: { r: [4 + 3 * S(t, 1, 0.2), 0, 0] },
  }),
  walk: (t) => {
    const a = 34;
    return {
      root: { t: [0, 0.035 * Math.abs(S(t, 1, 0.25)), 0] }, torso: { r: [3, 6 * S(t), 2.5 * S(t)] }, cabeza: { r: [-2, -5 * S(t), -2 * S(t)] },
      'pierna.L': { r: [-a * S(t), 0, 0] }, 'pierna.R': { r: [a * S(t), 0, 0] },
      'rodilla.L': { r: [38 * up(S(t, 1, 0.3)), 0, 0] }, 'rodilla.R': { r: [38 * up(S(t, 1, 0.8)), 0, 0] },
      'brazo.L': { r: [a * 0.9 * S(t), 0, 6] }, 'brazo.R': { r: [-a * 0.9 * S(t), 0, -6] },
      'codo.L': { r: [-14 - 10 * S(t), 0, 0] }, 'codo.R': { r: [-14 + 10 * S(t), 0, 0] },
      ...chain(TAIL, (i) => [0, 14 * S(t, 1, -0.12 * i), 0]), capa: { r: [16 + 5 * S(t, 2), 0, 0] },
      'oreja.L': { r: [8 * S(t, 2), 0, 0] }, 'oreja.R': { r: [8 * S(t, 2), 0, 0] },
    };
  },
  attack: (t) => {
    const w = t < 0.35 ? ease(t / 0.35) : t < 0.5 ? 1 - 2.1 * ease((t - 0.35) / 0.15) : -1.1 * (1 - ease((t - 0.5) / 0.5));
    return {
      torso: { r: [up(-w) * 14, 24 * w, 0] }, cabeza: { r: [0, -14 * w, 0] }, 'brazo.R': { r: [-70 - 75 * w, 0, -10] }, 'codo.R': { r: [-20 * up(w), 0, 0] },
      'brazo.L': { r: [18 * w, 0, 14] }, 'pierna.L': { r: [-16 * up(-w), 0, 0] }, 'pierna.R': { r: [18 * up(-w), 0, 0] }, root: { t: [0, 0, 0.09 * up(-w)] },
      capa: { r: [10 + 26 * up(-w), 0, 0] }, ...chain(TAIL, (i) => [0, -10 * w * (i + 1) * 0.5, 0]),
    };
  },
  jump: (t) => {
    const h = t < 0.18 || t > 0.86 ? 0 : Math.sin(((t - 0.18) / 0.68) * Math.PI), c = t < 0.18 ? pulse(t, 0, 0.24) : pulse(t, 0.82, 1);
    return {
      root: { t: [0, 0.5 * h, 0], s: [1 + 0.1 * c, 1 - 0.16 * c + 0.05 * h, 1 + 0.1 * c] }, 'pierna.L': { r: [-34 * h - 16 * c, 0, 0] }, 'pierna.R': { r: [18 * h - 16 * c, 0, 0] },
      'rodilla.L': { r: [48 * h + 26 * c, 0, 0] }, 'rodilla.R': { r: [30 * h + 26 * c, 0, 0] }, 'brazo.L': { r: [0, 0, 20 + 110 * h] }, 'brazo.R': { r: [0, 0, -20 - 110 * h] },
      cabeza: { r: [-10 * h, 0, 0] }, ...chain(TAIL, () => [-14 * h, 0, 0]), capa: { r: [10 + 30 * h, 0, 0] },
    };
  },
  dance: (t) => ({
    root: { t: [0.05 * S(t), 0.05 * Math.abs(S(t, 2)), 0], r: [0, 10 * S(t), 0] }, torso: { r: [0, 0, 9 * S(t)] }, cabeza: { r: [4 * S(t, 2), 0, -13 * S(t)] },
    'brazo.L': { r: [-30, 0, 78 + 46 * S(t)] }, 'brazo.R': { r: [-30, 0, -78 + 46 * S(t)] }, 'codo.L': { r: [-30, 0, 30 * S(t, 2)] }, 'codo.R': { r: [-30, 0, 30 * S(t, 2)] },
    'pierna.L': { r: [-22 * up(S(t)), 0, 8] }, 'pierna.R': { r: [-22 * up(-S(t)), 0, -8] }, 'rodilla.L': { r: [36 * up(S(t)), 0, 0] }, 'rodilla.R': { r: [36 * up(-S(t)), 0, 0] },
    ...chain(TAIL, (i) => [0, 24 * S(t, 1, -0.14 * i), 0]), 'oreja.L': { r: [0, 0, 12 * S(t, 2)] }, 'oreja.R': { r: [0, 0, 12 * S(t, 2)] }, capa: { r: [12, 0, 8 * S(t)] },
  }),
};

const quad = {
  idle: (t) => ({
    torso: { s: [1 + 0.012 * S(t), 1 + 0.02 * S(t), 1] }, cabeza: { t: [0, 0.012 * S(t, 1, -0.1), 0], r: [2 * S(t, 1, -0.1), 3 * S(t, 1, 0.2), 0] },
    ...chain(TAIL, (i) => [4 * S(t, 1, 0.1), 15 * S(t, 1, -0.13 * i), 0]), 'oreja.L': { r: [0, 0, 5 * up(S(t, 2, 0.1))] }, 'oreja.R': { r: [0, 0, -5 * up(S(t, 2, 0.4))] },
    'ala.L': { r: [0, 0, 7 * S(t)] }, 'ala.R': { r: [0, 0, -7 * S(t)] },
  }),
  walk: (t) => {
    const a = 30, leg = (p) => ({ r: [-a * S(t, 1, p), 0, 0] }), knee = (p) => ({ r: [34 * up(S(t, 1, p + 0.28)), 0, 0] });
    return {
      root: { t: [0, 0.028 * Math.abs(S(t, 1, 0.1)), 0] }, torso: { r: [1.6 * S(t, 2), 3 * S(t), 0] }, cabeza: { r: [4 * S(t, 2, 0.1), -3 * S(t), 0], t: [0, 0.015 * S(t, 2), 0] },
      'pataD.L': leg(0), 'pataD.R': leg(0.5), 'pataT.L': leg(0.5), 'pataT.R': leg(0), 'corvaD.L': knee(0), 'corvaD.R': knee(0.5), 'corvaT.L': knee(0.5), 'corvaT.R': knee(0),
      ...chain(TAIL, (i) => [6 * S(t, 2, -0.1 * i), 13 * S(t, 1, -0.13 * i), 0]), 'oreja.L': { r: [9 * S(t, 2), 0, 0] }, 'oreja.R': { r: [9 * S(t, 2), 0, 0] },
      'ala.L': { r: [0, 0, 8 * S(t, 2)] }, 'ala.R': { r: [0, 0, -8 * S(t, 2)] },
    };
  },
  run: (t) => {
    const f = { r: [-46 * S(t), 0, 0] }, b = { r: [46 * S(t, 1, 0.08), 0, 0] };
    return {
      root: { t: [0, 0.12 * up(S(t, 1, 0.2)), 0], r: [7 * S(t, 1, 0.1), 0, 0] }, cabeza: { r: [-6 * S(t, 1, 0.1), 0, 0] }, 'pataD.L': f, 'pataD.R': { r: [-46 * S(t, 1, -0.07), 0, 0] }, 'pataT.L': b, 'pataT.R': { r: [46 * S(t, 1, 0.01), 0, 0] },
      'corvaD.L': { r: [40 * up(S(t, 1, 0.3)), 0, 0] }, 'corvaD.R': { r: [40 * up(S(t, 1, 0.23)), 0, 0] }, 'corvaT.L': { r: [40 * up(S(t, 1, 0.8)), 0, 0] }, 'corvaT.R': { r: [40 * up(S(t, 1, 0.73)), 0, 0] },
      ...chain(TAIL, (i) => [18 * S(t, 1, -0.1 * i), 0, 0]), 'oreja.L': { r: [-18 + 12 * S(t), 0, 0] }, 'oreja.R': { r: [-18 + 12 * S(t), 0, 0] },
    };
  },
  attack: (t) => {
    const w = t < 0.4 ? ease(t / 0.4) : t < 0.55 ? 1 - 2 * ease((t - 0.4) / 0.15) : -1 * (1 - ease((t - 0.55) / 0.45));
    return { root: { t: [0, 0, -0.12 * w], r: [-7 * w, 0, 0] }, cabeza: { r: [-16 * w, 0, 0], t: [0, 0, -0.04 * w] }, mandibula: { r: [26 * up(-w), 0, 0] }, 'pataD.L': { r: [-24 * up(-w), 0, 0] }, 'pataD.R': { r: [-24 * up(-w), 0, 0] }, ...chain(TAIL, () => [-10 * w, 0, 0]), 'ala.L': { r: [0, 0, 26 * w] }, 'ala.R': { r: [0, 0, -26 * w] } };
  },
  jump: (t) => {
    const h = t < 0.2 || t > 0.85 ? 0 : Math.sin(((t - 0.2) / 0.65) * Math.PI), c = pulse(t, 0, 0.25) + pulse(t, 0.82, 1), v = t < 0.52 ? h : -h;
    return { root: { t: [0, 0.45 * h, 0], r: [-16 * v, 0, 0], s: [1 + 0.07 * c, 1 - 0.14 * c, 1 + 0.07 * c] }, 'pataD.L': { r: [-34 * h, 0, 0] }, 'pataD.R': { r: [-34 * h, 0, 0] }, 'pataT.L': { r: [38 * h, 0, 0] }, 'pataT.R': { r: [38 * h, 0, 0] }, ...chain(TAIL, () => [-12 * h, 0, 0]) };
  },
  fly: (t) => ({ root: { t: [0, 0.3 + 0.06 * S(t, 1, 0.25), 0], r: [-6, 0, 0] }, ...wings(t, 46), 'pataD.L': { r: [38, 0, 0] }, 'pataD.R': { r: [38, 0, 0] }, 'pataT.L': { r: [50, 0, 0] }, 'pataT.R': { r: [50, 0, 0] }, ...chain(TAIL, (i) => [7 * S(t, 1, -0.12 * i), 0, 0]) }),
};
quad.dance = (t) => ({ ...quad.idle(t), root: { t: [0, 0.07 * Math.abs(S(t)), 0], r: [0, 0, 6 * S(t)] }, cabeza: { r: [0, 0, -12 * S(t)] }, 'pataD.L': { r: [-26 * up(S(t)), 0, 0] }, 'pataD.R': { r: [-26 * up(-S(t)), 0, 0] } });

function wings(t, a) {
  return { 'ala.L': { r: [0, 0, a * S(t) + 6] }, 'ala.R': { r: [0, 0, -a * S(t) - 6] }, 'ala2.L': { r: [0, 0, a * 0.7 * S(t, 1, -0.16)] }, 'ala2.R': { r: [0, 0, -a * 0.7 * S(t, 1, -0.16)] } };
}

const bird = {
  idle: (t) => ({ torso: { s: [1, 1 + 0.02 * S(t), 1] }, cabeza: { r: [3 * S(t, 1, 0.1), 6 * S(t), 5 * S(t, 1, 0.3)] }, 'ala.L': { r: [0, 0, 5 * up(S(t))] }, 'ala.R': { r: [0, 0, -5 * up(S(t))] }, cola1: { r: [6 * S(t, 2), 0, 0] } }),
  walk: (t) => ({ root: { t: [0, 0.03 * Math.abs(S(t)), 0], r: [0, 0, 6 * S(t)] }, cabeza: { t: [0, 0, 0.03 * S(t, 2)], r: [4 * S(t, 2), 0, -4 * S(t)] }, 'pierna.L': { r: [-30 * S(t), 0, 0] }, 'pierna.R': { r: [30 * S(t), 0, 0] }, 'ala.L': { r: [0, 0, 8 + 6 * S(t, 2)] }, 'ala.R': { r: [0, 0, -8 - 6 * S(t, 2)] } }),
  fly: (t) => ({ root: { t: [0, 0.2 - 0.05 * S(t, 1, 0.05), 0], r: [-8, 0, 0] }, ...wings(t, 58), 'pierna.L': { r: [46, 0, 0] }, 'pierna.R': { r: [46, 0, 0] }, cola1: { r: [8 * S(t), 0, 0] } }),
  attack: (t) => ({ root: { t: [0, 0.05 * pulse(t, 0.2, 0.8), 0.14 * pulse(t, 0.35, 0.8)] }, cabeza: { r: [34 * pulse(t, 0.35, 0.7) - 16 * pulse(t, 0, 0.35), 0, 0] }, 'ala.L': { r: [0, 0, 60 * pulse(t, 0.1, 0.9)] }, 'ala.R': { r: [0, 0, -60 * pulse(t, 0.1, 0.9)] } }),
};
bird.jump = (t) => ({ ...bird.fly((t * 2) % 1), root: { t: [0, 0.4 * Math.sin(t * Math.PI), 0] } });
bird.dance = (t) => ({ ...bird.walk(t), 'ala.L': { r: [0, 0, 40 + 34 * S(t)] }, 'ala.R': { r: [0, 0, -40 + 34 * S(t)] }, cabeza: { r: [8 * S(t, 2), 0, -10 * S(t)] } });

const fish = {
  idle: (t) => ({ root: { t: [0, 0.04 * S(t), 0], r: [0, 5 * S(t, 1, 0.5), 0] }, cola1: { r: [0, 20 * S(t), 0] }, cola2: { r: [0, 24 * S(t, 1, -0.15), 0] }, 'aleta.L': { r: [0, 0, 16 * S(t, 2)] }, 'aleta.R': { r: [0, 0, -16 * S(t, 2)] }, ...tentacles(t) }),
  walk: (t) => fish.swim(t),
  swim: (t) => ({ root: { t: [0, 0.03 * S(t), 0], r: [0, 9 * S(t, 1, 0.45), 0] }, cola1: { r: [0, 30 * S(t), 0] }, cola2: { r: [0, 34 * S(t, 1, -0.15), 0] }, 'aleta.L': { r: [0, 0, 24 * S(t)] }, 'aleta.R': { r: [0, 0, -24 * S(t)] }, ...tentacles(t) }),
};
function tentacles(t) {
  const o = {};
  for (let i = 0; i < 8; i++) { o['tent' + i] = { r: [10 * S(t, 1, i * 0.13), 0, 10 * S(t, 1, 0.25 + i * 0.13)] }; o['tentb' + i] = { r: [16 * S(t, 1, i * 0.13 - 0.18), 0, 16 * S(t, 1, 0.07 + i * 0.13)] }; }
  return o;
}

const blob = {
  idle: (t) => ({ root: { s: [1 + 0.05 * S(t), 1 - 0.07 * S(t), 1 + 0.05 * S(t)] } }),
  walk: (t) => {
    const h = t < 0.3 || t > 0.8 ? 0 : Math.sin(((t - 0.3) / 0.5) * Math.PI), c = pulse(t, 0.05, 0.33) + 0.9 * pulse(t, 0.78, 1);
    return { root: { t: [0, 0.34 * h, 0], s: [1 + 0.2 * c - 0.09 * h, 1 - 0.26 * c + 0.14 * h, 1 + 0.2 * c - 0.09 * h] } };
  },
  attack: (t) => { const a = pulse(t, 0, 0.4), b = pulse(t, 0.4, 0.75); return { root: { t: [0, 0.12 * b, 0.32 * b], r: [22 * b - 10 * a, 0, 0], s: [1 + 0.2 * a - 0.06 * b, 1 - 0.24 * a + 0.05 * b, 1 + 0.14 * a + 0.16 * b] } }; },
};
blob.jump = blob.walk;
blob.dance = (t) => ({ root: { t: [0.07 * S(t), 0.06 * Math.abs(S(t, 2)), 0], r: [0, 0, -10 * S(t)], s: [1 + 0.06 * S(t, 2), 1 - 0.08 * S(t, 2), 1 + 0.06 * S(t, 2)] } });

const floaty = {
  idle: (t) => ({ root: { t: [0, 0.07 * S(t), 0], r: [3 * S(t, 1, 0.25), 0, 2.5 * S(t, 1, 0.5)] }, ...chain(TAIL, (i) => [0, 14 * S(t, 1, -0.14 * i), 10 * S(t, 1, -0.14 * i)]), 'brazo.L': { r: [0, 0, 8 * S(t)] }, 'brazo.R': { r: [0, 0, -8 * S(t)] }, ...wings(t, 30), ...tentacles(t) }),
  attack: (t) => ({ root: { t: [0, 0.1 * pulse(t, 0, 1), 0.3 * pulse(t, 0.4, 0.85)], s: [1 + 0.14 * pulse(t, 0.35, 0.8), 1 + 0.14 * pulse(t, 0.35, 0.8), 1] }, 'brazo.L': { r: [-90 * pulse(t, 0.2, 0.9), 0, 20] }, 'brazo.R': { r: [-90 * pulse(t, 0.2, 0.9), 0, -20] } }),
};
floaty.fly = (t) => ({ ...floaty.idle(t), ...wings(t, 52) });
floaty.walk = floaty.fly;
floaty.dance = (t) => ({ ...floaty.idle(t), root: { t: [0.06 * S(t), 0.08 * Math.abs(S(t)), 0], r: [0, 20 * S(t), 10 * S(t)] } });

// Bichito de bloque (Miniclaude): cuerpo macizo, cuatro patitas en fila que van por turnos y dos bracitos
const PAWS = { 'pata1.L': 0, 'pata2.L': 0.5, 'pata2.R': 0, 'pata1.R': 0.5 };
const paws = (t, a, lift) => Object.fromEntries(Object.entries(PAWS).map(([n, p]) => [n, { r: [-a * S(t, 1, p), 0, 0], t: [0, lift * up(S(t, 1, p + 0.25)), 0] }]));
const squash = (k) => ({ s: [1 + 0.55 * k, 1 - k, 1 + 0.55 * k] });
const critter = {
  idle: (t) => ({ torso: squash(0.03 * S(t)), 'brazo.L': { t: [0, 0.012 * S(t, 1, -0.12), 0], r: [0, 0, 5 * S(t, 1, 0.1)] }, 'brazo.R': { t: [0, 0.012 * S(t, 1, -0.12), 0], r: [0, 0, -5 * S(t, 1, 0.1)] } }),
  walk: (t) => ({ root: { t: [0, 0.03 * Math.abs(S(t, 1, 0.25)), 0] }, torso: { ...squash(0.03 * S(t, 2)), r: [2, 6 * S(t), 4 * S(t)] }, ...paws(t, 42, 0.06), 'brazo.L': { r: [0, -18 * S(t), 10 + 14 * S(t, 2)] }, 'brazo.R': { r: [0, -18 * S(t), -10 - 14 * S(t, 2)] } }),
  run: (t) => ({ root: { t: [0, 0.1 * Math.abs(S(t)), 0], r: [8, 0, 0] }, torso: { ...squash(0.07 * S(t, 2, 0.1)), r: [0, 5 * S(t), 3 * S(t)] }, ...paws(t, 64, 0.09), 'brazo.L': { t: [0, 0.08, 0], r: [0, 24, 34 + 24 * S(t, 2)] }, 'brazo.R': { t: [0, 0.08, 0], r: [0, -24, -34 - 24 * S(t, 2)] } }),
  attack: (t) => {
    const w = t < 0.35 ? ease(t / 0.35) : t < 0.5 ? 1 - 2.1 * ease((t - 0.35) / 0.15) : -1.1 * (1 - ease((t - 0.5) / 0.5)), hit = up(-w), back = up(w);
    return { root: { t: [0, 0.05 * hit, 0.2 * hit], r: [12 * hit - 7 * back, 0, 0] }, torso: { ...squash(0.08 * back - 0.05 * hit), r: [0, 26 * w, 0] }, 'brazo.R': { t: [0.08 * hit, 0.06, 0.32 * hit], r: [0, 18 + 62 * hit - 24 * back, -30 * back] }, 'brazo.L': { r: [0, 0, 26 * hit + 8] }, 'pata1.L': { r: [-26 * hit, 0, 0] }, 'pata1.R': { r: [26 * hit, 0, 0] } };
  },
  jump: (t) => {
    const h = t < 0.2 || t > 0.86 ? 0 : Math.sin(((t - 0.2) / 0.66) * Math.PI), c = pulse(t, 0, 0.26) + 0.9 * pulse(t, 0.82, 1), leg = { t: [0, -0.03 * h, 0], r: [16 * h, 0, 0] }, out = { t: [0, -0.03 * h, 0], r: [-16 * h, 0, 0] };
    return { root: { t: [0, 0.6 * h, 0] }, torso: squash(0.2 * c - 0.08 * h), 'brazo.L': { t: [0, 0.16 * h, 0], r: [0, 0, 62 * h - 24 * c] }, 'brazo.R': { t: [0, 0.16 * h, 0], r: [0, 0, -62 * h + 24 * c] }, 'pata1.L': out, 'pata1.R': out, 'pata2.L': leg, 'pata2.R': leg };
  },
  dance: (t) => ({
    root: { t: [0.09 * S(t), 0.07 * Math.abs(S(t, 2)), 0], r: [0, 12 * S(t), 0] }, torso: { ...squash(0.07 * S(t, 2, 0.12)), r: [0, 0, 11 * S(t)] }, 'brazo.L': { t: [0, 0.14 + 0.1 * S(t), 0], r: [0, 0, 40 + 42 * S(t)] }, 'brazo.R': { t: [0, 0.14 - 0.1 * S(t), 0], r: [0, 0, -40 + 42 * S(t)] },
    'pata1.L': { t: [0, 0.09 * up(S(t)), 0] }, 'pata2.L': { t: [0, 0.05 * up(S(t)), 0] }, 'pata1.R': { t: [0, 0.09 * up(-S(t)), 0] }, 'pata2.R': { t: [0, 0.05 * up(-S(t)), 0] },
  }),
};

const snake = {
  idle: (t) => ({ cabeza: { r: [4 * S(t), 8 * S(t, 1, 0.2), 0] }, ...chain(['cuello', ...TAIL], (i) => [0, 6 * S(t, 1, -0.15 * i), 0]) }),
  walk: (t) => ({ cabeza: { r: [0, 14 * S(t), 0] }, ...chain(['cuello', ...TAIL], (i) => [0, 20 * S(t, 1, -0.17 * i), 0]) }),
  attack: (t) => ({ cuello: { r: [-20 * pulse(t, 0, 0.4) + 34 * pulse(t, 0.4, 0.8), 0, 0] }, cabeza: { r: [-14 * pulse(t, 0.3, 0.8), 0, 0] }, mandibula: { r: [34 * pulse(t, 0.35, 0.85), 0, 0] } }),
};
snake.dance = (t) => ({ ...snake.walk(t), cuello: { r: [8 * S(t, 2), 0, 14 * S(t)] } });

const object = {
  idle: (t) => ({ root: { t: [0, 0.05 * S(t), 0] } }),
  dance: (t) => ({ root: { t: [0, 0.05 * Math.abs(S(t)), 0], r: [0, 0, 8 * S(t)], s: [1 + 0.04 * S(t, 2), 1 - 0.05 * S(t, 2), 1 + 0.04 * S(t, 2)] } }),
  shake: (t) => ({ root: { r: [0, 0, 7 * S(t, 2)] } }),
};
const plant = {
  idle: (t) => ({ copa: { r: [1.6 * S(t, 1, 0.25), 0, 3 * S(t)] }, tallo: { r: [0, 0, 3 * S(t)] }, cabeza: { r: [2 * S(t, 1, 0.2), 0, 5 * S(t, 1, -0.1)] } }),
};
plant.dance = (t) => ({ root: { s: [1 + 0.03 * S(t, 2), 1 - 0.04 * S(t, 2), 1 + 0.03 * S(t, 2)] }, copa: { r: [0, 0, 9 * S(t)] }, tallo: { r: [0, 0, 9 * S(t)] }, cabeza: { r: [0, 0, -9 * S(t)] } });
const WHEELS = ['ruedaD', 'ruedaT', 'ruedaM', 'ruedaN'].flatMap((r) => [r, r + '.L', r + '.R']);
const wheels = (t) => Object.fromEntries(WHEELS.map((w) => [w, { r: [360 * t, 0, 0] }]));
const rotors = (t) => Object.fromEntries(['rotor', 'rotor2', 'rotor3', 'rotor4'].map((r) => [r, { r: [0, 720 * t, 0] }]));
const vehicle = {
  idle: (t) => ({ root: { t: [0, 0.012 * S(t, 2), 0], r: [0.6 * S(t), 0, 0.6 * S(t, 1, 0.3)] }, helice: { r: [0, 0, 360 * t] }, rotor: { r: [0, 360 * t, 0] }, vela: { r: [0, 3 * S(t), 0] } }),
  walk: (t) => ({ root: { t: [0, 0.02 * Math.abs(S(t, 2)), 0] }, helice: { r: [0, 0, 360 * t] }, rotor: { r: [0, 360 * t, 0] }, ...wheels(t) }),
};
vehicle.fly = (t) => ({ root: { t: [0, 0.1 + 0.06 * S(t), 0], r: [-3, 0, 3 * S(t, 1, 0.2)] }, helice: { r: [0, 0, 720 * t] }, ...rotors(t) });

// ---- posturas: «sentado», «saludando», «de rodillas»… Se respira un poco, pero no se sale del sitio
const alza = (z, x = 0) => ({ r: [x, 0, z] });
Object.assign(biped, {
  wave: (t) => ({ ...biped.idle(t), cabeza: { r: [0, 0, 5 + 2 * S(t)] }, 'brazo.L': alza(94 + 8 * S(t, 2)), 'codo.L': { r: [0, 0, 10 + 24 * S(t, 2, 0.1)] } }),
  cheer: (t) => ({ ...biped.idle(t), root: { t: [0, 0.03 * Math.abs(S(t)), 0] }, cabeza: { r: [-8, 0, 0] }, 'brazo.L': alza(100 + 7 * S(t, 2)), 'brazo.R': alza(-100 - 7 * S(t, 2)) }),
  point: (t) => ({ ...biped.idle(t), 'brazo.L': { r: [-14, 0, 58 + 2 * S(t)] }, 'codo.L': { r: [-30, 0, 24] }, cabeza: { r: [0, 14, 0] } }),
  think: (t) => ({ ...biped.idle(t), cabeza: { r: [5, -8, 7 + 1.5 * S(t)] }, 'brazo.L': { r: [-50, 0, -6] }, 'codo.L': { r: [-92 + 2 * S(t), 0, -34] } }),
  sit: (t) => ({ torso: { t: [0, 0.01 * S(t), 0], r: [-3, 0, 0] }, cabeza: { r: [2 + 1.5 * S(t, 1, -0.1), 0, 0] }, 'pierna.L': { r: [-86, 12, 0] }, 'pierna.R': { r: [-86, -12, 0] }, 'rodilla.L': { r: [14, 0, 0] }, 'rodilla.R': { r: [14, 0, 0] }, 'brazo.L': { r: [-24, 0, 8] }, 'brazo.R': { r: [-24, 0, -8] }, capa: { r: [8, 0, 0] } }),
  kneel: (t) => ({ torso: { t: [0, 0.01 * S(t), 0], r: [4, 0, 0] }, cabeza: { r: [4 + S(t), 0, 0] }, 'pierna.L': { r: [-84, 0, 0] }, 'rodilla.L': { r: [84, 0, 0] }, 'pierna.R': { r: [8, 0, 0] }, 'rodilla.R': { r: [84, 0, 0] }, 'brazo.L': { r: [-42, 0, 4] } }),
  lie: (t) => ({ root: { r: [-90, 0, 0] }, torso: { s: [1, 1, 1 + 0.03 * S(t)] }, 'brazo.L': alza(24), 'brazo.R': alza(-24), 'pierna.L': { r: [0, 0, 7] }, 'pierna.R': { r: [0, 0, -7] } }),
  kick: (t) => { const w = t < 0.4 ? -ease(t / 0.4) : t < 0.55 ? -1 + 2 * ease((t - 0.4) / 0.15) : 1 - ease((t - 0.55) / 0.45); return { root: { r: [-7 * up(w), 0, 0] }, torso: { r: [-6 * w, 16 * w, 0] }, 'pierna.R': { r: [-70 * up(w) + 40 * up(-w), 0, 0] }, 'rodilla.R': { r: [58 * up(-w) + 8 * up(w), 0, 0] }, 'pierna.L': { r: [6 * w, 0, 0] }, 'brazo.L': { r: [-46 * w, 0, 34] }, 'brazo.R': { r: [40 * w, 0, -34] } }; },
});
Object.assign(quad, {
  sit: (t) => ({ root: { r: [-27, 0, 0] }, cabeza: { r: [21 + 2 * S(t), 0, 0] }, 'pataD.L': { r: [25, 0, 0] }, 'pataD.R': { r: [25, 0, 0] }, 'pataT.L': { r: [-52, 0, 6] }, 'pataT.R': { r: [-52, 0, -6] }, 'corvaT.L': { r: [18, 0, 0] }, 'corvaT.R': { r: [18, 0, 0] }, ...chain(TAIL, (i) => [i ? 4 : 18, 12 * S(t, 1, -0.13 * i), 0]) }),
  lie: (t) => ({ torso: { s: [1 + 0.015 * S(t), 1 + 0.02 * S(t), 1] }, cabeza: { r: [6 + S(t), 0, 0] }, 'pataD.L': { r: [-78, 0, 0] }, 'pataD.R': { r: [-78, 0, 0] }, 'pataT.L': { r: [-74, 10, 0] }, 'pataT.R': { r: [-74, -10, 0] }, ...chain(TAIL, (i) => [2, 14 + 6 * S(t, 1, -0.1 * i), 0]) }),
});
/** Las que se miran quietas: con una imagen basta */
export const QUIETAS = new Set(['cheer', 'point', 'think', 'sit', 'kneel', 'lie']);
/** El momento de cada movimiento que mejor se entiende en una imagen quieta */
export const MOMENTO = { walk: 0.12, run: 0.15, attack: 0.5, jump: 0.45, fly: 0.2, dance: 0.3, swim: 0.2, kick: 0.55, wave: 0.12 };
/** Cuánto hay que subir (o bajar) una figura para que siga tocando el suelo en esa postura */
export function alSuelo(model, pose) { const { pos } = poseModel(model, pose); let y = Infinity; for (let i = 1; i < pos.length; i += 3) if (pos[i] < y) y = pos[i]; return y < 1e9 ? model.bounds.lo[1] - y : 0; }

export const RIGS = { bipedo: biped, cuadrupedo: quad, bichito: critter, ave: bird, pez: fish, gota: blob, flotante: floaty, serpiente: snake, objeto: object, planta: plant, vehiculo: vehicle };

export const ANIM_INFO = {
  idle: { frames: 6, ms: 150 }, walk: { frames: 8, ms: 90 }, run: { frames: 8, ms: 65 }, attack: { frames: 8, ms: 70 }, jump: { frames: 10, ms: 75 },
  fly: { frames: 8, ms: 70 }, swim: { frames: 8, ms: 90 }, dance: { frames: 12, ms: 80 }, shake: { frames: 8, ms: 60 }, spin: { frames: 16, ms: 80 }, wave: { frames: 10, ms: 90 }, kick: { frames: 10, ms: 70 }, ...Object.fromEntries([...QUIETAS].map((k) => [k, { frames: 6, ms: 150 }])),
};
export const animationsOf = (rig) => [...Object.keys(RIGS[rig] || object).filter((k) => !QUIETAS.has(k)), 'spin'];

// La pedida, o la más parecida que tenga ese esqueleto
export function resolveAnimation(rig, name) {
  const set = RIGS[rig] || object;
  if (name === 'spin' || set[name]) return name;
  const alt = { run: ['walk', 'fly', 'swim'], walk: ['fly', 'swim'], fly: ['jump', 'idle'], swim: ['walk'], jump: ['fly', 'dance'], attack: ['jump', 'shake'], dance: ['idle'], wave: ['dance'], cheer: ['jump'], kick: ['attack', 'jump'] }[name] || [];
  return alt.find((a) => set[a]) || 'idle';
}
export function poseAt(rig, name, t) {
  if (name === 'spin') return { root: { r: [0, 360 * t, 0] } };
  const set = RIGS[rig] || object;
  return (set[name] || set.idle || object.idle)(((t % 1) + 1) % 1);
}
