// Láminas: solo lo que se ha pedido, dibujado sobre papel y sin paisaje por medio. A tinta, a lápiz, en acuarela,
// de cómic, al óleo o en 3D; quieta o en movimiento, como un dibujo animado.
import { Bitmap } from '../core/bitmap.js';
import { Rng } from '../core/rng.js';
import { Noise } from '../core/noise.js';
import { hexToRgb, mixHex } from '../core/color.js';
import { clamp } from '../core/math.js';
import { buildModel } from '../sculpt/sculpt.js';
import { poseAt, resolveAnimation, ANIM_INFO } from '../sculpt/animate.js';
import { renderToon, boxOf } from '../render/toon.js';
import { makeModel, renderModel } from '../three/models.js';
import { oil, watercolor, pencil } from './filters.js';

export const LAMINAS = new Set(['dibujo', 'lapiz', 'acuarela', 'comic', 'oleo', 'render']);
const LONG = { rapida: 768, normal: 1080, alta: 1536 }, SHAPE = { cuadrada: [1, 1], horizontal: [4, 3], vertical: [3, 4], panoramica: [16, 9], retrato: [3, 4] };
const PAPER = ['#fbf6ec', '#f8f4ee', '#fdf5e8'], TINTS = ['#ffdcc2', '#ffe7a8', '#cfeccd', '#bfe6ea', '#cfdcff', '#e4d3fb', '#ffd3de'], VIVID = ['#ffc83d', '#ff8f6b', '#5fc7e8', '#8fd36a', '#b795f0', '#ff9ec2'];
const LOOK = { dibujo: {}, comic: { grosor: 1.45, trama: 1 }, acuarela: { grosor: 0.5, tinta: '#5b4a58', contraste: 0.7 }, lapiz: { grosor: 0.85, tinta: '#1f1d24', contraste: 0.6 } };
const rgb = (hex) => hexToRgb(hex).map((v) => v * 255);

/** El papel: un tono suave y, detrás de la figura, una mancha redonda de color */
function ground(W, H, style, r, marco, fondo) {
  const b = new Bitmap(W, H), d = b.data, base = rgb(fondo || r.pick(style === 'comic' ? VIVID : PAPER)), tint = rgb(fondo ? mixHex(fondo, '#ffffff', 0.35) : r.pick(TINTS)), noise = new Noise(r.int(1, 9999)), S = Math.min(W, H), R = S * 0.41, k = 900 / Math.max(W, H), cell = Math.max(6, Math.round(S / 62));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, u = x * k, v = y * k, dx = x - marco.cx, dy = y - marco.cy, dist = Math.hypot(dx, dy); let m = 0, g = 1, to = tint;
    if (style === 'comic') { // rayos y puntos de imprenta
      m = Math.sin(Math.atan2(dy, dx) * 14) > 0 ? 0.32 : 0; to = [255, 255, 255]; const e = Math.hypot(((x + y) / cell) % 1 - 0.5, (((x - y) / cell) % 1 + 1) % 1 - 0.5); if (e < 0.45 * clamp(dist / (S * 0.72) - 0.35)) g = 0.86;
    } else if (style === 'lapiz') g = 1 + 0.022 * noise.fbm2(u * 0.35, v * 0.35, 2);
    else if (style === 'acuarela') { const e = dist / R + 0.16 * noise.fbm2(u * 0.011, v * 0.011, 4); m = clamp((1.12 - e) * 6) * (0.55 + 0.35 * noise.fbm2(u * 0.008 + 9, v * 0.008, 3)) + 0.3 * clamp(1 - Math.abs(e - 1.08) * 16); } else m = clamp(R - dist + 0.5) * 0.85;
    m = clamp(m); for (let i = 0; i < 3; i++) d[o + i] = (base[i] + (to[i] - base[i]) * m) * g; d[o + 3] = 255;
  }
  return b;
}
function drop(paper, sombra, force) { const d = paper.data; for (let i = 0; i < sombra.length; i++) if (sombra[i]) { const q = sombra[i] * force; d[i * 4] *= 1 - q; d[i * 4 + 1] *= 1 - q; d[i * 4 + 2] *= 1 - q * 0.86; } }

/**
 * spec: la escultura · opciones: { style, seed, formato, width, height, quality, anim, frames, ms, view, fondo, onProgress }
 * Devuelve lo mismo que makeImage: { name, style, frames, ms, world, smooth }
 */
export function makeSheet(spec, { style = 'dibujo', seed = 1, formato = 'cuadrada', width = 0, height = 0, quality = 'normal', anim = null, frames = 0, ms: paso = 0, view = {}, fondo = null, onProgress = null } = {}) {
  const moving = !!anim, [a, b] = SHAPE[formato] || SHAPE.cuadrada, long = moving ? 440 : LONG[quality] || LONG.normal, fit = width && height ? Math.min(1, (moving ? 640 : 2048) / Math.max(width, height)) : 1;
  const W = Math.max(64, Math.round(width && height ? width * fit : (long * a) / Math.max(a, b))), H = Math.max(64, Math.round(width && height ? height * fit : (long * b) / Math.max(a, b))), yaw = Math.abs(view.yaw ?? 22), pitch = clamp(view.pitch ?? 10, 4, 24), r = new Rng(`lamina:${spec.name}:${seed}`), flat = /^#[0-9a-f]{6}$/i.test(fondo || '') ? fondo : null;
  const count = moving ? clamp(frames || ANIM_INFO[anim]?.frames || 8, 2, 16) : 1, ms = moving ? paso || ANIM_INFO[anim]?.ms || 90 : 0, done = (list) => { onProgress?.(1); return { name: spec.name, style, frames: list, ms, world: { name: null, hourId: null, weatherId: null }, smooth: true }; };
  if (style === 'oleo' || style === 'render') {
    const made = makeModel(spec, { quality: moving ? 'media' : 'alta' }), o = { width: W, height: H, yaw, pitch, margin: 0.8, ...(flat ? { background: [flat, mixHex(flat, '#ffffff', 0.4)] } : {}) }, list = []; onProgress?.(0.3);
    for (let i = 0; i < count; i++) { const q = renderModel(made, { ...o, anim, t: i / count, ss: moving ? 1 : 2 }), f = q instanceof Bitmap ? q : new Bitmap(q.width, q.height, q.data); list.push(style === 'oleo' ? oil(f) : f); onProgress?.(0.3 + (0.65 * (i + 1)) / count); } return done(list);
  }
  const model = buildModel(spec, { detail: moving ? 0.85 : 1.15 }), name = moving ? resolveAnimation(model.rig, anim) : null, poses = Array.from({ length: count }, (_, i) => (name ? poseAt(model.rig, name, i / count) : null)), caja = moving ? boxOf(model, poses, { yaw, pitch }) : null; onProgress?.(0.15); let paper = null;
  return done(poses.map((pose, i) => {
    const t = renderToon(model, { pose, width: W, height: H, yaw, pitch, caja, margin: 0.78, ...LOOK[style] }); paper ||= ground(W, H, style, r, t.marco, flat); const page = paper.clone(); drop(page, t.sombra, style === 'comic' ? 0.3 : style === 'lapiz' ? 0.12 : 0.15); page.blit(style === 'lapiz' ? pencil(t.dibujo, t.oscuro) : t.dibujo); onProgress?.(0.15 + (0.8 * (i + 1)) / count); return style === 'acuarela' ? watercolor(page) : page;
  }));
}
