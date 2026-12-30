// El arte del estudio. Todo lo que se ve en la web lo dibuja el propio motor de Igui: la mascota y sus
// gestos, los muebles, el paisaje de la ventana, los iconos, las carátulas, los botones y la letra.
//   node src/app/cli.js arte [letras pieles taller vistas iconos grandes lugares musica opciones]
import fs from 'node:fs';
import path from 'node:path';
import { ESTUDIO } from './home.js';
import { coverOf, shrink } from './create.js';
import { Bitmap } from '../core/bitmap.js';
import { encodePNG } from '../core/png.js';
import { shiftHex, mixHex } from '../core/color.js';
import { buildTTF, drawText, PIXEL, MINI } from '../core/font.js';
import { buildModel } from '../sculpt/sculpt.js';
import { poseAt, ANIM_INFO } from '../sculpt/animate.js';
import { renderSprite, fitView, limitColors, detailFor, rampsFor } from '../render/pixelize.js';
import { catalog, get } from '../library/catalog.js';
import { compose } from '../library/compose.js';
import { makeSprite } from '../sprite/sprites.js';
import { makeImage } from '../scene/image.js';
import { makeSheet } from '../scene/lamina.js';
import { makeModel } from '../three/models.js';
import { frameCamera, gather, renderSmooth } from '../render/smooth.js';
import { customFigure } from '../library/custom.js';
import { PERSONA } from '../library/scratch.js';
import { CRIATURA } from '../library/monster.js';
import { PLACES } from '../scene/places.js';
import { MUSIC_STYLES } from '../audio/music.js';

const S = (t, k = 1, p = 0) => Math.sin(Math.PI * 2 * (t * k + p)), png = (b) => encodePNG(b, { text: { Software: 'Igui' }, level: 9 });
const INK = '#2a1d33', GOLD = '#e9b13c', CREAM = '#fff4dc';

// ---------------------------------------------------------------- esculturas a escala fija

/** Fotografía una escultura a `k` píxeles por unidad, con los pies siempre en el mismo punto */
function shoot(spec, { poses = [null], k = 0, tall = 0, yaw = 20, pitch = 8, side = 128, light = -0.55, colors = 40, tones = 5 } = {}) {
  const model = buildModel(spec, { detail: detailFor(tall || 72) }), scale = k || tall / model.bounds.size[1], fit = fitView(model, poses, { yaw, pitch, width: side, height: side, margin: 1, scale }), ramps = rampsFor(model.materials, tones); fit.ox = side >> 1; fit.oy = side - Math.round(side * 0.18);
  const all = poses.map((pose) => renderSprite(model, { pose, width: side, height: side, fit, tones, ramps, light: [light, 0.75, 0.6] })); limitColors(all, colors); return trim(all, fit.ox, fit.oy);
}
/** Recorta todos los fotogramas por la misma caja y recuerda dónde está el punto de apoyo */
function trim(all, ox = 0, oy = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1; for (const f of all) { const b = f.bounds(); if (!b) continue; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  return { frames: all.map((f) => f.crop(x0, y0, x1 - x0, y1 - y0)), ax: ox - x0, ay: oy - y0 };
}
const piece = (b, ax = b.width >> 1, ay = b.height) => ({ frames: [b], ax, ay });

// Gestos propios de Miniclaude, además de los que tiene cualquier bichito de bloque. Los brazos se estiran un
// poco para que se lean de lejos y los ojos se pasean por la cara: es toda la expresión que necesita.
const puff = (t, k = 0.03, n = 1) => ({ s: [1 + 0.55 * k * S(t, n), 1 - k * S(t, n), 1 + 0.55 * k * S(t, n)] }), LONG = [1.4, 1, 1], GLANCE = [0, 0, 1, 1, 1, 1, 0, 0, -1, -1, -1, -1];
const TUCKED = Object.fromEntries(['pata1.L', 'pata1.R', 'pata2.L', 'pata2.R'].map((b) => [b, { s: [1.1, 0.3, 1.1] }]));
const MOVES = {
  pintar: { n: 8, ms: 110, fn: (t) => ({ torso: { ...puff(t, 0.025), r: [0, 0, 2.5 * S(t)] }, ojos: { t: [0.05, 0.035 * S(t), 0] }, 'brazo.L': { t: [0, 0.08 + 0.09 * S(t), 0.02], r: [0, -10 + 10 * S(t, 2), 8 + 26 * S(t)] }, 'brazo.R': { r: [0, 0, -8 * S(t)] } }) },
  teclear: { n: 8, ms: 90, fn: (t) => ({ torso: { ...puff(t, 0.03, 2), r: [3, 0, -3] }, ojos: { t: [0.05 * S(t), -0.03, 0] }, 'brazo.L': { t: [0, 0.04, 0.04], r: [0, -24, 4 + 30 * S(t, 2)], s: LONG }, 'brazo.R': { t: [0.02, 0.04, 0.12], r: [0, 74, -4 + 30 * S(t, 2)], s: LONG } }) },
  saludar: { n: 8, ms: 95, fn: (t) => ({ torso: { ...puff(t), r: [0, 0, 4 + 2 * S(t)] }, 'brazo.L': { t: [0.01, 0.2, 0], r: [0, 0, 52 + 26 * S(t, 2)], s: LONG }, 'brazo.R': { r: [0, 0, 8 * S(t)] } }) },
  mostrar: { n: 8, ms: 100, fn: (t) => ({ root: { t: [0, 0.05 * Math.abs(S(t)), 0] }, torso: puff(t, 0.05, 2), 'brazo.L': { t: [0, 0.27, 0], r: [0, 0, 70 + 9 * S(t, 2)], s: LONG }, 'brazo.R': { t: [0, 0.27, 0], r: [0, 0, -70 - 9 * S(t, 2)], s: LONG } }) },
  pensar: { n: 8, ms: 150, fn: (t) => ({ torso: { ...puff(t, 0.02), r: [0, 0, 3] }, ojos: { t: [0.07 + 0.02 * S(t), 0.08, 0] }, 'brazo.L': { t: [-0.12, -0.02, 0.34], r: [0, -58, 34 + 8 * S(t, 2)], s: LONG } }) },
  mirar: { n: 12, ms: 170, fn: (t) => { const g = GLANCE[Math.round(t * 12)]; return { torso: { ...puff(t, 0.02, 2), r: [0, 7 * g, 0] }, ojos: { t: [0.08 * g, 0.01, 0] } }; } },
  dormir: { n: 8, ms: 230, fn: (t) => ({ root: { t: [0, -0.165, 0] }, torso: puff(t, 0.05), 'brazo.L': { t: [0, -0.1, 0], r: [0, 0, -14] }, 'brazo.R': { t: [0, -0.1, 0], r: [0, 0, 14] }, ...TUCKED }) },
};
const loop = (fn, n) => Array.from({ length: n }, (_, i) => fn(i / n)), stock = (rig, anim) => loop((t) => poseAt(rig, anim, t), ANIM_INFO[anim].frames);
const mood = (spec, cara) => { for (const e of spec.eyes) e.mood = cara; return spec; };
/** Miniclaude con su boina de artista; `hand` le pone algo en la mano que mira al mueble */
function mini({ cara = null, gorro = { id: 'boina' }, hand = null } = {}) { const s = compose({ id: 'miniclaude', ...(gorro ? { llevar: [gorro] } : {}) }); if (hand) s.use(compose({ id: hand }), { at: [0.82, 0.5, 0.06], rot: [0, 0, -58], scale: 0.4, bone: 'brazo.L' }); return cara ? mood(s, cara) : s; }
// Cuando Claude entra por MCP lo hace como un cartero: gorra azul y el encargo en la mano
const postman = () => compose({ id: 'miniclaude', color: '#eba27d', llevar: [{ id: 'gorra', color: '#3f6fc4', color2: '#ffd45e' }], sostener: [{ id: 'carta' }] });

function actors() {
  const out = {}, K = 37, act = (name, spec, poses, ms, o = {}) => { out[name] = { ...shoot(spec, { poses, k: K, side: 128, yaw: -22, light: 0.55, ...o }), ms }; }, own = (a) => stock('bichito', a), LOOKS = { pintar: { hand: 'pincel' }, mostrar: { cara: 'feliz' }, dormir: { cara: 'dormido', gorro: { id: 'gorroNavidad', color: '#5b6fd6' } } };
  act('mini_quieto', mini(), own('idle'), 150); act('mini_parpadeo', mini({ cara: 'dormido' }), own('idle'), 150); act('mini_feliz', mini({ cara: 'feliz' }), own('idle'), 150); act('mini_andar', mini(), own('walk'), 80, { yaw: -40, pitch: 9 }); act('mini_bailar', mini({ cara: 'feliz' }), own('dance'), 80); act('mini_saltar', mini(), own('jump'), 70);
  for (const [name, m] of Object.entries(MOVES)) act('mini_' + name, mini(LOOKS[name]), loop(m.fn, m.n), m.ms, name === 'teclear' ? { yaw: -34, pitch: 11 } : {});
  act('claude_quieto', postman(), own('idle'), 150); act('claude_andar', postman(), own('walk'), 80, { yaw: -40, pitch: 9 }); act('claude_saludar', postman(), loop(MOVES.saludar.fn, 8), 95);
  act('gato', compose({ id: 'gato', color: '#f0a24a', cara: 'dormido' }), stock('cuadrupedo', 'idle').map((p) => ({ ...p, root: { t: [0, -0.16, 0] }, cabeza: { r: [16, 0, 0] }, 'pataD.L': { r: [-74, 0, 0] }, 'pataD.R': { r: [-74, 0, 0] }, 'pataT.L': { r: [-60, 0, 0] }, 'pataT.R': { r: [-60, 0, 0] } })), 330, { k: 22, yaw: 40, light: -0.55 });
  return out;
}
/** El retrato que habla desde la barra de encargos: normal, parpadeo y contento */
function portraits() {
  const faces = [mini(), mini({ cara: 'dormido' }), mini({ cara: 'feliz' })], N = 56;
  const all = faces.map((spec) => { const model = buildModel(spec, { detail: 1 }), fit = fitView(model, [null], { yaw: 15, pitch: 6, width: N, height: N, margin: 1, scale: 39 }); fit.ox = (N >> 1) - 1; fit.oy = 55; return renderSprite(model, { width: N, height: N, fit, tones: 6 }); }); limitColors(all, 32); return { frames: all, ax: 0, ay: 0, ms: 200 };
}

function furniture() {
  const out = {}, put = (name, q, o) => { out[name] = shoot(compose(typeof q === 'string' ? { id: q } : q), o); };
  put('puerta', 'puerta', { tall: 90, yaw: 0, pitch: 3 }); put('estanteria', 'estanteria', { tall: 82, yaw: 12, pitch: 9 }); put('vitrina', 'vitrina', { tall: 80, yaw: 12, pitch: 8 }); put('caballete', 'caballete', { tall: 72, yaw: 24, pitch: 7 }); put('arcade', 'arcade', { tall: 78, yaw: 30, pitch: 10 }); put('sintetizador', 'sintetizador', { tall: 40, yaw: 22, pitch: 16, side: 144 });
  put('radio', 'radio', { tall: 34, yaw: 20, pitch: 10 }); put('cofre', 'cofre', { tall: 32, yaw: 22, pitch: 14 }); put('cofre_abierto', { id: 'cofre', opciones: { abierto: true } }, { tall: 47, yaw: 22, pitch: 14 }); put('sofa', { id: 'sofa', color: '#d8736a' }, { tall: 40, yaw: 14, pitch: 14, side: 144 });
  put('maceta', 'maceta', { tall: 36, yaw: 10, pitch: 10 }); put('girasol', { id: 'maceta', color: '#7fc25a' }, { tall: 28, yaw: -30, pitch: 10 }); put('gramofono', 'gramofono', { tall: 44, yaw: 24, pitch: 12 }); put('acuario', 'acuario', { tall: 24, yaw: 0, pitch: 10 }); put('globo', 'tierra', { tall: 26, yaw: -20, pitch: 10 });
  // La impresora imprime de verdad: la figura crece por filas y el cabezal va y viene
  const heads = [-0.2, -0.07, 0.06, 0.19], at = { tall: 58, yaw: 24, pitch: 13, side: 128 }, raw = (o) => { const spec = compose({ id: 'impresora3d', opciones: o }), model = buildModel(spec, { detail: detailFor(72) }), scale = at.tall / model.bounds.size[1], fit = fitView(model, [null], { yaw: at.yaw, pitch: at.pitch, width: 128, height: 128, margin: 1, scale }); fit.ox = 64; fit.oy = 104; return { f: renderSprite(model, { width: 128, height: 128, fit, tones: 5 }), scale, oy: fit.oy }; };
  const bare = heads.map((cabezal) => raw({ figura: false, cabezal })), full = heads.map((cabezal) => raw({ figura: true, cabezal })), low = Math.round(full[0].oy - 0.2 * full[0].scale), high = Math.round(full[0].oy - 0.72 * full[0].scale), steps = 6, frames = [];
  for (let s = 0; s <= steps; s++) heads.forEach((_, i) => { const cut = Math.round(low + (high - low) * (s / steps)), b = bare[i].f.clone(); for (let y = cut; y < 128; y++) for (let x = 0; x < 128; x++) { const c = full[i].f.get(x, y); if (c[3]) b.set(x, y, c); } frames.push(b); });
  limitColors(frames, 40); out.impresora = { ...trim(frames, 64, 104), fases: steps + 1, cabezales: heads.length };
  return out;
}

// ---------------------------------------------------------------- dibujado a mano: paredes, suelo, ventana

const WALL = 104, FLOOR = 46; // la pared mide 104 píxeles de alto y el suelo 46
const rows = (r, map) => Bitmap.fromRows(r, map);
function wall() {
  const W = 48, b = new Bitmap(W, WALL), base = '#b79fd6', lo = '#ab92cc', hi = '#c6b2e0'; b.rect(0, 0, W, WALL, base);
  for (let x = 0; x < W; x += 24) b.rect(x, 0, 12, 78, mixHex(base, lo, 0.55)); // rayas anchas
  const star = ['..h..', '.hhh.', 'hhhhh', '.hhh.', '..h..'], paw = ['h.h.h', 'h.h.h', '.....', '.hhh.', '.hhh.']; [[6, 18, star], [30, 34, paw], [6, 50, paw], [30, 2, star], [30, 66, star]].forEach(([x, y, d]) => b.blit(rows(d, { h: hi }), x + 1, y));
  b.rect(0, 0, W, 9, '#7d4a34').rect(0, 0, W, 2, '#5b3327').rect(0, 2, W, 1, '#a8694a').rect(0, 8, W, 1, '#5b3327').rect(0, 9, W, 1, '#8c73b2').rect(0, 10, W, 1, '#9d85c2'); for (const x of [5, 21, 40]) b.rect(x, 4 + (x % 3), 7, 1, '#683b2b'); // viga
  b.rect(0, 78, W, 26, '#a4643f').rect(0, 77, W, 1, '#8c73b2').rect(0, 78, W, 1, '#e0a06a').rect(0, 79, W, 2, '#c07a4e').rect(0, 81, W, 1, '#6b3d2c'); // zócalo de madera
  for (let x = 0; x < W; x += 16) { b.rect(x, 82, 1, 19, '#6b3d2c').rect(x + 1, 82, 1, 19, '#c07a4e').rect(x + 4, 85, 9, 13, '#94573a').rect(x + 4, 85, 9, 1, '#6b3d2c').rect(x + 4, 85, 1, 13, '#6b3d2c').rect(x + 5, 97, 8, 1, '#c07a4e').rect(x + 12, 86, 1, 12, '#c07a4e'); }
  return b.rect(0, 101, W, 1, '#e0a06a').rect(0, 102, W, 2, '#7d4a34');
}
function floor() {
  const W = 96, b = new Bitmap(W, FLOOR), tones = ['#cf9460', '#c98c58', '#d59c68', '#c58752']; let y = 0; const heights = [6, 8, 9, 11, 12];
  heights.forEach((h, r) => { const step = 32, off = [0, 18, 7, 25, 12][r]; for (let i = -1; i < 4; i++) { const x = i * step + off, c = tones[(i * 3 + r * 2 + 12) % 4]; for (let k = x; k < x + step; k++) { const px = ((k % W) + W) % W; b.rect(px, y, 1, h, c); } const s = ((x % W) + W) % W; b.rect(s, y, 1, h, '#8d5637').rect((s + 1) % W, y + 1, 1, h - 2, shiftHex(c, { light: 0.05 })); for (const [dx, dy, l] of [[8, 0.35, 9], [19, 0.65, 7]]) for (let q = 0; q < l; q++) b.set((((x + dx + q) % W) + W) % W, y + Math.round(h * dy), shiftHex(c, { light: -0.045 })); } b.rect(0, y + h - 1, W, 1, '#8d5637').rect(0, y, W, 1, '#dfa873'); y += h; });
  b.rect(0, 0, W, 1, '#4c2b2a').rect(0, 1, W, 2, '#a26a47'); return b; // sombra junto a la pared
}
const VIEW_W = 112, VIEW_H = 60;
function windowFrame() {
  const W = VIEW_W + 16, H = VIEW_H + 18, b = new Bitmap(W, H), wood = '#8d5637', lit = '#c98c58', low = '#5b3327'; b.rect(2, 2, W - 4, H - 8, wood).frame(2, 2, W - 4, H - 8, INK).rect(3, 3, W - 6, 1, lit).rect(3, 3, 1, H - 10, lit).rect(3, H - 8, W - 6, 1, low).rect(W - 4, 3, 1, H - 10, low);
  for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < VIEW_W; x++) b.erase(8 + x, 8 + y); b.frame(7, 7, VIEW_W + 2, VIEW_H + 2, INK);
  const bar = (x, y, w, h) => b.rect(x, y, w, h, wood).rect(x, y, w > h ? w : 1, w > h ? 1 : h, lit).rect(w > h ? x : x + w - 1, w > h ? y + h - 1 : y, w > h ? w : 1, w > h ? 1 : h, low); for (const x of [8 + 36, 8 + 73]) { b.rect(x - 1, 8, 5, VIEW_H, INK); bar(x, 8, 3, VIEW_H); } b.rect(8, 8 + 19, VIEW_W, 5, INK); bar(8, 8 + 20, VIEW_W, 3); for (const x of [44, 81]) b.rect(x, 28, 3, 3, wood);
  b.rect(0, H - 7, W, 7, INK).rect(1, H - 6, W - 2, 5, '#b87a4e').rect(1, H - 6, W - 2, 1, '#e8b283').rect(1, H - 2, W - 2, 1, low); return b; // alféizar
}
function curtain() { const b = new Bitmap(26, 74), c = '#e2726a'; for (let x = 0; x < 26; x++) { const h = 74 - Math.round((x / 25) ** 2 * 30), fold = [0.05, 0.02, -0.03, -0.09, -0.05, 0][x % 6]; b.rect(x, 0, 1, h, shiftHex(c, { light: fold })); b.set(x, h - 1, INK); b.set(x, h - 2, shiftHex(c, { light: -0.14 })); b.set(x, h - 4, '#ffd98c'); if (x > 0) { const p = 74 - Math.round(((x - 1) / 25) ** 2 * 30); for (let y = h; y < p; y++) b.set(x - 1 + 1, y, y === h ? INK : [0, 0, 0, 0]); } } b.rect(0, 0, 26, 1, INK).rect(0, 0, 1, 74, INK); b.rect(25, 0, 1, 44, INK); return b; }
function rug() { const W = 124, H = 26, b = new Bitmap(W, H), rings = [['#6b2f4f', 0], ['#c24a62', 1], ['#ffd98c', 4], ['#c24a62', 6], ['#8f5fc4', 9], ['#ffd98c', 13], ['#e2726a', 15]]; for (const [c, k] of rings) b.ellipse(W / 2 - 0.5, H / 2 - 0.5, W / 2 - 1 - k * 2.6, H / 2 - 1 - k * 0.62, c); return b; }
function doormat() { const b = new Bitmap(46, 9); b.rect(1, 0, 44, 9, INK).rect(0, 1, 46, 7, INK).rect(2, 1, 42, 7, '#7fae5a'); for (let x = 3; x < 43; x += 2) { b.set(x, x % 4 === 1 ? 1 : 2, '#9cc877'); b.set(x, 7, '#668f47'); } drawText(b, 'HOLA', 23, -1, '#fff4dc', { align: 'center', face: MINI }); return b; }
function table(w = 64, h = 27) { const b = new Bitmap(w, h), m = '#a8683f'; b.rect(4, 8, 5, h - 8, INK).rect(w - 9, 8, 5, h - 8, INK).rect(5, 8, 3, h - 9, '#8d5637').rect(w - 8, 8, 3, h - 9, '#8d5637').rect(5, 8, 1, h - 9, m).rect(w - 8, 8, 1, h - 9, m).rect(0, 0, w, 9, INK).rect(1, 1, w - 2, 3, '#d59c68').rect(1, 4, w - 2, 4, m).rect(1, 7, w - 2, 1, '#7d4a34').rect(w / 2 - 7, 5, 14, 2, '#8d5637').rect(w / 2 - 1, 5, 2, 1, GOLD); return b; }
function hanger() { return rows(['..k..', '..k..', '.kgk.', '..k..'], { k: INK, g: GOLD }); }
function bulbs() { return ['#ffd45e', '#ff8f7a', '#7fe0c0', '#c9a2ff'].map((c) => rows(['.kk.', 'kddk', 'kchk', 'kcck', '.kk.'], { k: INK, d: '#6b5a4a', c, h: '#ffffff' })); }
function lampHang() { const b = new Bitmap(29, 40); b.rect(14, 0, 1, 24, INK); for (let y = 0; y < 9; y++) { const w = 4 + y; b.rect(14 - w, 23 + y, w * 2 + 1, 1, INK); if (y) b.rect(15 - w, 23 + y, w * 2 - 1, 1, y < 3 ? '#ffb36b' : '#f0824f').rect(15 - w, 23 + y, Math.max(1, w >> 1), 1, '#ffd0a0'); } b.rect(2, 32, 25, 1, INK).rect(11, 33, 7, 2, '#fff6cf').rect(12, 35, 5, 1, '#ffe48a').frame(10, 32, 9, 4, INK).rect(11, 33, 7, 2, '#fff6cf'); return b; }
/** Halo de luz en bandas, para sumarlo por la noche */
function glow(r, color, power = 0.5) { const N = r * 2, b = new Bitmap(N, N), c = [0, 2, 4].map((i) => parseInt(color.slice(1 + i, 3 + i), 16)), M = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - r + 0.5, y - r + 0.5) / r; if (d >= 1) continue; const v = (1 - d) ** 1.5 * 6, q = Math.floor(v + (M[y & 3][x & 3] + 0.5) / 16) / 6; if (q > 0) { const i = (y * N + x) * 4; b.data.set([c[0], c[1], c[2], Math.round(255 * power * Math.min(1, q))], i); } } return b; }
function logo(k = 4) { const text = 'Igui', w = PIXEL.measure(text) * k + 14, b = new Bitmap(w, 11 * k + 2), at = [6, k > 2 ? -2 : 0], put = (dx, dy, c) => drawText(b, text, at[0] + dx, at[1] + dy, c, { k }); const g = k > 2 ? 2 : 1; for (let i = -g; i <= g; i++) for (let j = -g; j <= g * 2; j++) if (Math.abs(i) + Math.max(0, Math.abs(j) - (j > 0 ? g : 0)) < g * 2) put(i, j, INK); put(0, g, '#8f3f2c'); const t = new Bitmap(w, b.height); drawText(t, text, at[0], at[1], '#ffffff', { k }); const ramp = ['#fff1dc', '#ffdcb8', '#ffc194', '#f5a175', '#e7845b', '#d56f4b'], q = t.bounds(); for (let y = q.y; y < q.y + q.h; y++) for (let x = 0; x < w; x++) if (t.alpha(x, y)) b.set(x, y, ramp[Math.min(5, Math.floor(((y - q.y) / (7 * k)) * 6))]); for (let y = q.y; y < q.y + q.h; y++) for (let x = 0; x < w; x++) if (t.alpha(x, y) && !t.alpha(x, y - 1) && !t.alpha(x - 1, y - 1)) b.set(x, y, '#ffffff'); const f = b.bounds(); return b.crop(f.x, f.y, f.w, f.h); }

function room() {
  const out = { pared: piece(wall(), 0, 0), suelo: piece(floor(), 0, 0), ventana: piece(windowFrame(), 0, 0), cortina: piece(curtain(), 0, 0), alfombra: piece(rug(), 62, 13), felpudo: piece(doormat(), 23, 4), mesita: piece(table(64, 27), 32, 27), mesita2: piece(table(44, 25), 22, 25), gancho: piece(hanger(), 2, 0), colgante: piece(lampHang(), 14, 0), logo: piece(logo(), 0, 0), logo_chico: piece(logo(2), 0, 0), halo: piece(glow(64, '#ffd48a', 0.62)), halo_frio: piece(glow(44, '#7cf0e0', 0.5)), halo_mini: piece(glow(20, '#ffd48a', 0.6)) };
  out.bombillas = { frames: bulbs(), ax: 2, ay: 0 }; return out;
}

// ---------------------------------------------------------------- pieles de la interfaz (nueve trozos)

const CUT = { 0: [], 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1] };
/** Una placa con esquinas escalonadas y varios anillos: cada anillo tiene su luz (arriba-izquierda) y su sombra */
function plate(w, h, r, rings, fill, { lip = null, lipH = 0, top = 0 } = {}) {
  const b = new Bitmap(w, h + top), H = h - lipH, cut = CUT[r], inset = (y, n) => (y < r ? cut[y] : y >= n - r ? cut[n - 1 - y] : 0), solid = (n, off) => { const m = new Uint8Array(w * h); for (let y = 0; y < n; y++) { const k = inset(y, n); for (let x = k; x < w - k; x++) m[(y + off) * w + x] = 1; } return m; };
  if (lip) { const m = solid(h, 0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { const edge = !m[y * w + x - 1] || !m[y * w + x + 1] || x === 0 || x === w - 1 || y === h - 1 || !m[(y + 1) * w + x]; b.set(x, y + top, edge ? rings[0][0] : lip); } }
  let m = solid(H, 0); const at = (q, x, y) => x >= 0 && y >= 0 && x < w && y < H && q[y * w + x];
  for (const [tl, br = tl, mid = tl] of rings) { const next = m.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { if (!at(m, x, y)) continue; const L = !at(m, x - 1, y), R = !at(m, x + 1, y), T = !at(m, x, y - 1), B = !at(m, x, y + 1), D = !at(m, x - 1, y - 1) || !at(m, x + 1, y - 1) || !at(m, x - 1, y + 1) || !at(m, x + 1, y + 1); if (!L && !R && !T && !B && !(D && r > 2)) continue; next[y * w + x] = 0; b.set(x, y + top, (T || L) && (B || R) ? mid : T || L ? tl : B || R ? br : !at(m, x - 1, y - 1) || !at(m, x + 1, y - 1) ? tl : br); } m = next; }
  if (fill) for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) b.set(x, y + top, typeof fill === 'function' ? fill(x, y) : fill); return b;
}

function skins(night) {
  const ink = night ? '#0e0920' : INK, out = {}, paper = night ? '#2c2148' : CREAM, edge = night ? ['#a58bdc', '#6a5390', '#8a72bd'] : ['#f7cf6a', '#c07f2e', GOLD], seam = night ? '#1b1331' : '#7a4a2c';
  out.panel = plate(24, 24, 4, [[ink], edge, [seam], night ? ['#43346a', '#241a3d'] : ['#ffffff', '#f0dcb4']], paper);
  out.hoja = plate(16, 16, 2, [[night ? '#5d4a86' : '#c9a777'], night ? ['#3a2d5c', '#2a1f45'] : ['#fffdf4', '#f6e6c4']], night ? '#33284f' : '#fffaeb');

  out.campo = plate(16, 16, 2, [[ink], night ? ['#0b0718', '#3a2d5c'] : ['#d9bf92', '#fffdf4']], night ? '#170f2b' : '#fffdf6');
  out.marco = plate(24, 24, 3, [[ink], night ? ['#c9a6f0', '#5d4890', '#9a7fcb'] : ['#ffe08a', '#b87628', GOLD], night ? ['#7d65ae', '#47376d'] : ['#d99a35', '#8f5620'], [ink]], null);
  out.marco_vivo = plate(24, 24, 3, [[ink], ['#d9ffd0', '#37a585', '#7fe0a4'], ['#6fd6a0', '#2b8a70'], [ink]], null); out.bocadillo = plate(16, 16, 3, [[INK]], '#fffaf0'); out.chip = plate(12, 12, 2, [[night ? '#7d65ae' : '#a9743f']], night ? '#3d2f5c' : '#ffe9bd'); out.chip_vivo = plate(12, 12, 2, [[ink], ['#c9ffd2', '#37a585']], '#6fd6a0');
  out.pestana = plate(20, 20, 3, [[ink], night ? ['#7d65ae', '#33264a'] : ['#e8b283', '#7d4a34']], night ? '#47376d' : '#a4643f'); out.pestana_viva = plate(20, 20, 3, [[ink], edge], paper); out.barra = plate(12, 10, 1, [[ink], ['#0d081b', '#3d2f5c']], '#1a1230');
  const dye = { verde: ['#5fcf97', '#c9ffd2', '#37a585', '#1f6f5c'], crema: night ? ['#54427e', '#8a72bd', '#3d2f5c', '#261b42'] : ['#ffe9bd', '#fffdf4', '#efcb8c', '#b88347'], rojo: ['#ea6a62', '#ffc2b4', '#c4434e', '#7d2640'] };
  for (const [name, [c, hi, lo, lip]] of Object.entries(dye)) { const up = shiftHex(c, { light: 0.045 }); out[`boton_${name}`] = plate(16, 18, 2, [[ink], [hi, lo]], c, { lip, lipH: 3 }); out[`boton_${name}_luz`] = plate(16, 18, 2, [[ink], [hi, lo]], up, { lip, lipH: 3 }); out[`boton_${name}_hundido`] = plate(16, 16, 2, [[ink], [lo, hi]], shiftHex(c, { light: -0.03 }), { lip, lipH: 1, top: 2 }); }
  return out;
}

// ---------------------------------------------------------------- iconos

const TYPES = { sprite: { id: 'arcade' }, imagen: { id: 'cuadro' }, modelo: { id: 'cubik' }, musica: { id: 'casete' }, efecto: { id: 'altavoz' }, pack: { id: 'cofre', opciones: { abierto: true } }, mias: { id: 'paletaPintor' }, vitrina: { id: 'estrella' }, idea: { id: 'bombilla' }, mas: { id: 'mochila' }, catalogo: { id: 'libro' }, papelera: { id: 'cubo' }, ayuda: { id: 'cartel' }, claude: { id: 'miniclaude' }, ajustes: { id: 'engranaje' } };
const icon = (q, size) => { const spec = compose(q); return makeSprite(spec, { size, view: spec.view || get(q.id).view, margin: 1 }).frames[0]; };

// ---------------------------------------------------------------- hojas y archivos

/** Coloca muchas piezas en una sola lámina y devuelve dónde ha quedado cada una */
function pack(pieces, width = 1024) {
  const list = Object.entries(pieces).map(([name, p]) => ({ name, p, w: p.frames[0].width, h: p.frames[0].height, n: p.frames.length })), at = {}; let x = 0, y = 0, high = 0; const spots = [];
  for (const it of list.sort((a, b) => b.h - a.h || b.w - a.w)) { const cols = Math.min(it.n, Math.floor(width / (it.w + 1))), lines = Math.ceil(it.n / cols), W = cols * (it.w + 1), H = lines * (it.h + 1); if (x + W > width + 1) { x = 0; y += high; high = 0; } spots.push([it, x, y, cols]); at[it.name] = { x, y, w: it.w, h: it.h, ...(it.n > 1 ? { n: it.n, cols } : {}), ax: it.p.ax, ay: it.p.ay, ...(it.p.ms ? { ms: it.p.ms } : {}), ...(it.p.fases ? { fases: it.p.fases, cabezales: it.p.cabezales } : {}) }; x += W; high = Math.max(high, H); }
  const sheet = new Bitmap(width, y + high); for (const [it, sx, sy, cols] of spots) it.p.frames.forEach((f, i) => sheet.blit(f, sx + (i % cols) * (it.w + 1), sy + Math.floor(i / cols) * (it.h + 1))); return { sheet, at };
}
function grid(cells, px, cols) { const b = new Bitmap(cols * px, Math.ceil(cells.length / cols) * px); cells.forEach((c, i) => b.blit(c, (i % cols) * px, Math.floor(i / cols) * px)); return b; }

// ---------------------------------------------------------------- las opciones de «Paso a paso»

const FOTO = 112;
/** Una foto con volumen de una figura; `caja` [altura, tamaño] acerca la cámara a un trozo */
function foto(spec, { caja = null, yaw = 20, pitch = 8, margin = 0.92, size = FOTO, fino = false } = {}) { const made = makeModel(spec, { quality: fino ? 'media' : 'baja' }); return renderSmooth([], { world: gather([{ mesh: made.mesh, pose: null }]), width: size, height: size, transparent: true, ss: 2, cam: frameCamera(made.mesh.pos, { yaw, pitch, fov: 20, width: size, height: size, margin, ...(caja ? { focus: [0, caja[0], 0], dist: caja[1] / 2 / Math.tan(Math.PI / 18) } : {}) }), light: { yaw: yaw - 42, pitch: 50 } }); }
const NENE = { quien: 'chico', edad: 'nino', piel: '#f7cda8', pelo: '#6e432b', peinado: 'corto', arriba: { tipo: 'camiseta', color: '#f2a53d' }, abajo: { tipo: 'pantalon', color: '#4a6fb8' }, pies: { tipo: 'zapatillas', color: '#d8403a' }, mofletes: true }, BICHO = { cuerpo: 'pie', color: '#6cc3a0', panza: '#f4efd6', hocico: 'corto', orejas: 'redondas', cola: 'corta', boca: 'sonrisa', mirada: 'normal', cuernos: 'no', alas: 'no', lomo: 'no' };
const CABEZA = [1.08, 1.22], CARA = [0.92, 0.72], TORSO = [0.46, 0.7], PIERNAS = [0.27, 0.62], PIES = [0.13, 0.46]; // altura del centro y trozo que se ve
const PONER = ['gorra', 'chistera', 'sombreroVaquero', 'sombreroPaja', 'sombreroMago', 'gorroNavidad', 'corona', 'cascoVikingo', 'cascoAstronauta', 'coronaFlores', 'lazo', 'orejasGato', 'auriculares', 'aureola', 'gafas', 'gafasSol', 'parche', 'antifaz', 'bufanda', 'pajarita', 'corbata', 'collar', 'medalla', 'mochila', 'capa', 'alas'], MANO = ['espada', 'escudo', 'varita', 'arco', 'flor', 'globo', 'libro', 'guitarra', 'paraguas', 'antorcha', 'helado', 'regalo', 'lupa', 'balon'];
function retratos() {
  const l = {}, P = (o, f) => () => foto(compose({ id: 'persona', opciones: { ...NENE, ...o } }), f), C = (o, f) => () => foto(compose({ id: 'criatura', opciones: { ...BICHO, ...o } }), { yaw: 26, pitch: 10, ...f }), todas = (T, que, k, fn) => { for (const v of Object.keys(T[k])) l[`${que}.${k}.${v}`] = fn(v); }, chica = { quien: 'chica', peinado: 'bob' }, de = (k) => (v) => ({ [k]: v });
  l['que.persona'] = P({}, { yaw: 22 }); l['que.criatura'] = C({ cuerpo: 'pie', cuernos: 'dos', alas: 'murcielago', cola: 'punta', color: '#9b7bd1' }); l['que.cosa'] = () => foto(compose(customFigure({ nombre: 'piezas', piezas: [{ forma: 'caja', tam: [0.7, 0.45, 0.6], redondeo: 0.06, en: [0, 0.23, 0], material: '#3f8fd8' }, { forma: 'cilindro', radio: 0.22, alto: 0.4, en: [0, 0.65, 0], material: '#ffd23f' }, { forma: 'bola', tam: 0.24, en: [0, 1.05, 0], material: '#e2453c' }] })), { yaw: 32, pitch: 18 }); l['que.lugar'] = () => shrink(makeImage({ entorno: 'playa', ancho: 448, alto: 448, estilo: 'render', semilla: 5 }).frames[0], FOTO); l['que.cancion'] = () => foto(compose({ id: 'casete' }), { yaw: 16 }); l['que.sonido'] = () => foto(compose({ id: 'altavoz' }), { yaw: 24 });
  todas(PERSONA, 'persona', 'quien', (v) => P(v === 'chica' ? chica : {}, { caja: CABEZA })); todas(PERSONA, 'persona', 'edad', (v) => P({ edad: v, ...(v === 'mayor' ? { pelo: '#dedae2' } : {}) })); for (const k of ['cuerpo', 'estatura']) todas(PERSONA, 'persona', k, (v) => P({ [k]: v, edad: 'joven' }, { caja: [0.84, 1.95], yaw: 10 }));
  todas(PERSONA, 'persona', 'peinado', (v) => P({ peinado: v }, { caja: CABEZA, yaw: 32 })); todas(PERSONA, 'persona', 'barba', (v) => P({ barba: v, edad: 'adulto' }, { caja: CABEZA, yaw: 14 })); todas(PERSONA, 'persona', 'mirada', (v) => P(de('mirada')(v), { caja: CARA, yaw: 6, pitch: 2 })); todas(PERSONA, 'persona', 'boca', (v) => P(de('boca')(v), { caja: CARA, yaw: 6, pitch: 2 })); todas(PERSONA, 'persona', 'orejas', (v) => P({ orejas: v, peinado: 'rapado' }, { caja: CABEZA, yaw: 24 }));
  todas(PERSONA, 'persona', 'arriba', (v) => P({ arriba: { tipo: v, color: '#3f8fd8' } }, { caja: TORSO, yaw: 14 })); todas(PERSONA, 'persona', 'abajo', (v) => P({ abajo: { tipo: v, color: '#4a6fb8' } }, { caja: PIERNAS, yaw: 14 })); todas(PERSONA, 'persona', 'pies', (v) => P({ pies: { tipo: v, color: '#d8403a' }, abajo: { tipo: 'corto', color: '#4a6fb8' } }, { caja: PIES, yaw: 34, pitch: 16, fino: true })); todas(PERSONA, 'persona', 'dibujo', (v) => P({ arriba: { tipo: 'camiseta', color: '#f4efe6', color2: '#e2453c', dibujo: v } }, { caja: TORSO, yaw: 10, fino: true })); todas(PERSONA, 'persona', 'pecho', (v) => P({ pecho: v, texto: v === 'texto' ? 'A' : undefined, arriba: { tipo: 'camiseta', color: '#3f8fd8' } }, { caja: TORSO, yaw: 6 }));
  for (const k of ['cuerpo', 'talla', 'cola', 'alas', 'lomo']) todas(CRIATURA, 'criatura', k, (v) => C({ [k]: v, ...(k === 'cola' || k === 'lomo' ? { cuerpo: 'cuatro' } : {}) }, k === 'cola' || k === 'lomo' ? { yaw: 118, pitch: 14 } : k === 'alas' ? { yaw: 205 } : {})); todas(CRIATURA, 'criatura', 'piel', (v) => C({ piel: v })); todas(CRIATURA, 'criatura', 'dibujo', (v) => C({ dibujo: v, color2: '#2f7f8f' }));
  for (const k of ['hocico', 'orejas', 'cuernos', 'cuantos', 'mirada', 'boca']) todas(CRIATURA, 'criatura', k, (v) => C({ cuerpo: 'bola', [k]: v }, { yaw: k === 'hocico' ? 38 : 16 })); for (const id of [...PONER, ...MANO]) l[`cosa.${id}`] = () => { const s = compose({ id }), v = s.view || get(id).view || {}; return foto(s, { yaw: v.yaw ?? 24, pitch: v.pitch ?? 10 }); };
  const forma = (q) => () => foto(compose(customFigure({ nombre: 'forma', piezas: [{ en: [0, 0.5, 0], material: '#ff9a4a', ...q }] })), { yaw: 28, pitch: 18, margin: 0.8 }), lados = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i)); Object.assign(l, { 'forma.bola': forma({ forma: 'bola', tam: 0.5 }), 'forma.caja': forma({ forma: 'caja', tam: [0.9, 0.9, 0.9], redondeo: 0.08 }), 'forma.cilindro': forma({ forma: 'cilindro', radio: 0.42, alto: 0.95 }), 'forma.cono': forma({ forma: 'cono', radio: 0.46, alto: 1, en: [0, 0, 0] }), 'forma.anillo': forma({ forma: 'anillo', radio: 0.38, grosor: 0.13 }), 'forma.gema': forma({ forma: 'gema', radio: 0.4, alto: 0.95, material: { base: 'gema', color: '#45b8e8' } }), 'forma.hoja': forma({ forma: 'hoja', largo: 1, ancho: 0.55, curva: 20, en: [0, 0, 0], material: '#5fbf55' }), 'forma.roca': forma({ forma: 'roca', tam: [0.5, 0.42, 0.46], material: '#8f96a3' }), 'forma.estrella': forma({ forma: 'silueta', contorno: lados(10, (t, i) => [Math.cos(t + Math.PI / 2) * (i % 2 ? 0.24 : 0.52), Math.sin(t + Math.PI / 2) * (i % 2 ? 0.24 : 0.52)]), fondo: 0.2, bisel: 0.03, material: '#ffd23f' }), 'forma.corazon': forma({ forma: 'silueta', contorno: lados(28, (t) => [Math.sin(t) ** 3 * 0.5, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 0.5]), fondo: 0.22, bisel: 0.03, material: '#e2453c' }) });
  const nene = () => compose({ id: 'persona', opciones: { ...NENE, mirada: 'felices' }, llevar: [{ id: 'gorra', color: '#e2453c' }] }); for (const v of ['dibujo', 'comic', 'acuarela', 'lapiz', 'oleo', 'render']) l[`como.${v}`] = () => shrink(makeSheet(nene(), { style: v, width: 448, height: 448 }).frames[0], FOTO); l['como.sprite'] = () => { const s = makeSprite(nene(), { size: 48, margin: 1 }).frames[0], b = new Bitmap(FOTO, FOTO); b.blit(s.scale(2), Math.round(FOTO / 2 - s.width), Math.round(FOTO / 2 - s.height)); return b; }; l['como.modelo'] = () => foto(nene(), { yaw: 40, pitch: 22 }); return l;
}

export const VISTAS = ['pradera', 'playa', 'montana', 'japon', 'pueblo', 'bosque', 'lago'], HORAS = ['amanecer', 'dia', 'atardecer', 'noche'];
const PARTS = {
  letras(save) { save('igui-pixel.ttf', buildTTF('Igui Pixel', PIXEL)); },
  pieles(save) { const css = [false, true].map((night) => `:root${night ? '[data-tema="noche"]' : ''} {\n${Object.entries(skins(night)).map(([k, b]) => `  --p-${k.replaceAll('_', '-')}: url("data:image/png;base64,${png(b).toString('base64')}");`).join('\n')}\n}\n`); save('pieles.css', Buffer.from('/* Generado por src/app/arte.js: no lo edites a mano */\n' + css.join(''))); },
  taller(save, index) { const { sheet, at } = pack({ ...actors(), ...furniture(), ...room(), retrato: portraits() }); save('taller.png', png(sheet)); index.taller = { archivo: 'taller.png', pared: WALL, suelo: FLOOR, vista: [VIEW_W, VIEW_H], piezas: at }; save('favicon.png', png(makeSprite(compose({ id: 'miniclaude' }), { size: 32, view: { yaw: 14, pitch: 8 }, margin: 0 }).frames[0])); },
  vistas(save, index) { const cells = VISTAS.flatMap((entorno, i) => HORAS.map((hora) => makeImage({ entorno, hora, ancho: VIEW_W, alto: VIEW_H, semilla: 3 + i }, { colors: 48 }).frames[0])), b = new Bitmap(VIEW_W * 4, VIEW_H * VISTAS.length); cells.forEach((c, i) => b.blit(c, (i % 4) * VIEW_W, Math.floor(i / 4) * VIEW_H)); save('vistas.png', png(b)); index.vistas = { archivo: 'vistas.png', lugares: VISTAS, horas: HORAS }; },
  iconos(save, index, tell) { const names = Object.keys(TYPES); save('tipos.png', png(grid(names.map((k) => icon(TYPES[k], 24)), 24, names.length))); index.tipos = { archivo: 'tipos.png', px: 24, ids: names }; const ids = [...catalog.keys()], cols = 24, cells = ids.map((id, i) => { if (i % 60 === 0) tell(`${i}/${ids.length}`); return icon({ id }, 32); }); save('iconos.png', png(grid(cells, 32, cols))); index.iconos = { archivo: 'iconos.png', px: 32, cols, ids }; },
  grandes(save, index) { const ids = ['sprite', 'imagen', 'modelo', 'musica', 'efecto', 'pack']; save('grandes.png', png(grid(ids.map((k) => icon(TYPES[k], 48)), 48, ids.length))); index.grandes = { archivo: 'grandes.png', px: 48, ids }; },
  lugares(save, index, tell) { const W = 96, H = 54, cols = 9, ids = Object.keys(PLACES), b = new Bitmap(W * cols, H * Math.ceil(ids.length / cols)); ids.forEach((entorno, i) => { if (i % 15 === 0) tell(`${i}/${ids.length}`); b.blit(makeImage({ entorno, ancho: W, alto: H, semilla: 5 }, { colors: 48 }).frames[0], (i % cols) * W, Math.floor(i / cols) * H); }); save('lugares.png', png(b)); index.lugares = { archivo: 'lugares.png', w: W, h: H, cols, ids }; },
  // Cada opción de «Paso a paso», dibujada: peinados, ropa, colas, alas, piezas, maneras de pintar…
  opciones(save, index, tell) { const l = retratos(), ids = Object.keys(l).filter((k) => !process.env.IGUI_SOLO || new RegExp(process.env.IGUI_SOLO).test(k)), cols = 14, cells = ids.map((k, i) => { if (i % 25 === 0) tell(`${i}/${ids.length}`); return l[k](); }); limitColors(cells, 254); save('opciones.png', png(grid(cells, FOTO, cols))); index.opciones = { archivo: 'opciones.png', cols, ids }; },
  musica(save, index) { const ids = Object.keys(MUSIC_STYLES), px = 72; save('musica.png', png(grid(ids.map((id) => coverOf(id, 1, null, px)), px, 8))); index.musica = { archivo: 'musica.png', px, cols: 8, ids }; },
};
export const PARTES = Object.keys(PARTS);

/** Dibuja las partes pedidas (o todas) en studio/arte y pone al día arte.json */
export function makeArt(only = PARTES, { dir = path.join(ESTUDIO, 'arte'), tell = () => {} } = {}) {
  fs.mkdirSync(dir, { recursive: true }); const at = path.join(dir, 'arte.json'); let index = {}; try { index = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { /* primera vez */ }
  for (const name of only) { if (!PARTS[name]) throw new Error(`No sé dibujar «${name}». Hay: ${PARTES.join(', ')}`); const t0 = Date.now(), save = (file, data) => { fs.writeFileSync(path.join(dir, file), data); tell(`${file} (${Math.max(1, Math.round(data.length / 1024))} KB)`); }; PARTS[name](save, index, tell); fs.writeFileSync(at, JSON.stringify(index)); tell(`${name}: ${((Date.now() - t0) / 1000).toFixed(1)} s`); }
  return dir;
}
