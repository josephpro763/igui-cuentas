// Fábrica de sprites: quietos, animados, en 8 direcciones, con hoja, GIF, APNG y metadatos.
import { buildModel } from '../sculpt/sculpt.js';
import { poseAt, resolveAnimation, ANIM_INFO } from '../sculpt/animate.js';
import { renderSprite, fitView, limitColors, detailFor, rampsFor } from '../render/pixelize.js';
import { rolled } from '../library/catalog.js';
import { Bitmap } from '../core/bitmap.js';
import { PALETTES } from '../core/color.js';
import { encodePNG } from '../core/png.js';
import { encodeGIF } from '../core/gif.js';

// Las ocho direcciones de un juego en vista cenital
export const DIRECTIONS = [['sur', 0], ['sureste', -45], ['este', -90], ['noreste', -135], ['norte', 180], ['noroeste', 135], ['oeste', 90], ['suroeste', 45]];
export const VIEWS = {
  frente: { yaw: 0, pitch: 6 }, espalda: { yaw: 180, pitch: 8 }, derecha: { yaw: -78, pitch: 6 }, izquierda: { yaw: 78, pitch: 6 }, arriba: { yaw: 0, pitch: 62 }, isometrica: { yaw: 45, pitch: 30 }, trescuartos: { yaw: 32, pitch: 14 }, picado: { yaw: 20, pitch: 36 },
};
const SIDE = new Set(['walk', 'run', 'attack', 'swim', 'fly']); // se entienden mejor de lado

export const STYLES = {
  igui: {}, consola: { palette: PALETTES.consola, tones: 4, outline: 'black' }, pico: { palette: PALETTES.pico }, neon: { palette: PALETTES.neon, outline: 'light' }, otono: { palette: PALETTES.otono }, hielo: { palette: PALETTES.hielo }, sepia: { palette: PALETTES.sepia }, grises: { palette: PALETTES.grises },
  sinborde: { outline: 'none' }, pegatina: { outline: 'light' }, tramado: { dither: 1 }, bits8: { colors: 12, tones: 3, outline: 'black' }, bits16: { colors: 24, tones: 5 },
};

export function makeSprite(spec, o = {}) {
  const style = STYLES[o.style] || {}, W = Math.round(o.width || o.size || 64), H = Math.round(o.height || o.size || 64), long = Math.max(W, H);
  const anim = o.anim ? resolveAnimation(spec.rig || 'objeto', o.anim) : null;
  const base = { yaw: 20, pitch: 10, ...(o.view || {}) };
  if (o.view?.name && VIEWS[o.view.name]) Object.assign(base, VIEWS[o.view.name]);
  else if (anim && SIDE.has(anim) && !o.view?.fixed && ['bipedo', 'cuadrupedo', 'ave', 'pez', 'serpiente', 'vehiculo', 'gota', 'bichito'].includes(spec.rig)) Object.assign(base, { yaw: spec.rig === 'bichito' ? -36 : -58, pitch: 9 }); // al bichito se le reconoce por la cara
  const roll = !anim && !o.directions && !o.view?.name ? base.roll || 0 : 0;
  const model = o.model || buildModel(roll ? rolled(spec, roll) : spec, { detail: detailFor(long) });
  const info = ANIM_INFO[anim] || { frames: 1, ms: 120 }, n = anim ? Math.max(2, Math.min(32, o.frames || info.frames)) : 1, ms = o.ms || info.ms;
  const rig = spec.rig || 'objeto', poses = Array.from({ length: n }, (_, i) => (anim ? poseAt(rig, anim, i / n) : null));
  const margin = o.margin ?? Math.max(1, Math.round(long / 32)) + 1;
  const outline = o.outline || style.outline || 'color', dither = o.dither ?? style.dither ?? 0, tones = o.tones || style.tones || 0;
  const dirs = o.directions === 8 ? DIRECTIONS : o.directions === 4 ? DIRECTIONS.filter((_, i) => i % 2 === 0) : [[null, base.yaw]];

  // El mismo encuadre para todas las direcciones: el personaje no salta al girar
  let fits = dirs.map(([, yaw]) => fitView(model, poses, { yaw, pitch: o.directions ? base.pitch && o.view?.pitch !== undefined ? base.pitch : 24 : base.pitch, width: W, height: H, margin }));
  if (dirs.length > 1) {
    const scale = Math.min(...fits.map((f) => f.scale)), ground = Math.min(...fits.map((f) => f.oy - ((f.oy - H / 2) * (1 - scale / f.scale))));
    fits = dirs.map(([, yaw]) => fitView(model, poses, { yaw, pitch: o.view?.pitch ?? 24, width: W, height: H, margin, scale, ground: Math.round(ground) }));
  }
  const T = tones || (fits[0].scale * Math.max(...model.bounds.size) < 26 ? 4 : fits[0].scale * Math.max(...model.bounds.size) < 54 ? 5 : 6), ramps = rampsFor(model.materials, T);
  const rows = dirs.map(([name, yaw], k) => ({
    name, frames: poses.map((pose) => renderSprite(model, { pose, width: W, height: H, fit: fits[k], outline, dither, tones: T, ramps, light: [!o.directions && yaw < 0 ? 0.55 : -0.55, 0.75, 0.6] })),
  }));
  const all = rows.flatMap((r) => r.frames), palette = o.palette || style.palette || null;
  limitColors(all, Math.max(2, Math.min(256, o.colors || style.colors || 32)), palette);
  if (o.background) for (const f of all) { const c = f.clone(); f.fill(o.background); f.blit(c); }
  const colors = new Map(); for (const f of all) for (const [c, q] of f.colors()) colors.set(c, (colors.get(c) || 0) + q);
  return { name: spec.name, width: W, height: H, anim, ms, rows, frames: rows[0].frames, palette: [...colors].sort((a, b) => b[1] - a[1]).map(([c]) => c), model, triangles: model.idx.length / 3, rig };
}

// Hoja de sprites: una fila por dirección
export function spriteSheet(sprite) {
  const { rows, width: w, height: h } = sprite, n = rows[0].frames.length, sheet = new Bitmap(w * n, h * rows.length);
  rows.forEach((r, y) => r.frames.forEach((f, x) => sheet.blit(f, x * w, y * h)));
  return sheet;
}
// Metadatos compatibles con Aseprite (los leen Phaser, Godot, Unity, PixiJS…)
export function sheetJSON(sprite, image = 'hoja.png') {
  const { rows, width: w, height: h, ms, anim } = sprite, n = rows[0].frames.length, frames = [], tags = [];
  rows.forEach((r, y) => {
    const name = [anim || 'quieto', r.name].filter(Boolean).join('_');
    tags.push({ name, from: y * n, to: y * n + n - 1, direction: 'forward' });
    r.frames.forEach((_, x) => frames.push({ filename: `${name}_${x}`, frame: { x: x * w, y: y * h, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: ms }));
  });
  return { frames, meta: { app: 'Igui', version: '1.0', image, format: 'RGBA8888', size: { w: w * n, h: h * rows.length }, scale: '1', frameTags: tags, palette: sprite.palette } };
}

export const zoomFor = (w, h, target = 512) => Math.max(1, Math.floor(target / Math.max(w, h)));

// Todos los archivos listos para guardar
export function spriteFiles(sprite, { zoom = 0 } = {}) {
  const { rows, frames, width: w, height: h, ms, name } = sprite, k = zoom || zoomFor(w, h), files = [], text = { Software: 'Igui', Title: name || 'sprite' };
  const add = (id, file, mime, data, extra = {}) => files.push({ id, file, mime, data, ...extra });
  if (frames.length > 1) {
    add('gif', 'animacion.gif', 'image/gif', encodeGIF(frames.map((f) => f.scale(k)), { delay: ms }), { main: rows.length === 1, zoom: k });
    add('apng', 'animacion.png', 'image/png', encodePNG(frames, { delay: ms, text }));
    add('hoja', 'hoja.png', 'image/png', encodePNG(spriteSheet(sprite), { text }));
    add('datos', 'hoja.json', 'application/json', Buffer.from(JSON.stringify(sheetJSON(sprite), null, 1)));
    add('fotograma', 'fotograma.png', 'image/png', encodePNG(frames[0], { text }));
  } else if (rows.length > 1) {
    const sheet = spriteSheet(sprite), z = Math.max(1, Math.floor(768 / sheet.height));
    add('grande', 'hoja_grande.png', 'image/png', encodePNG(sheet.scale(Math.min(z, 8))), { main: true });
    add('hoja', 'hoja.png', 'image/png', encodePNG(sheet, { text })); add('datos', 'hoja.json', 'application/json', Buffer.from(JSON.stringify(sheetJSON(sprite), null, 1)));
  } else {
    add('grande', 'grande.png', 'image/png', encodePNG(frames[0].scale(k), { text }), { main: true, zoom: k });
    add('sprite', 'sprite.png', 'image/png', encodePNG(frames[0], { text }));
  }
  if (rows.length > 1 && frames.length > 1) {
    // GIF con todas las direcciones a la vez
    const cols = rows.length > 4 ? 4 : rows.length, z = Math.max(1, Math.floor(640 / (cols * w)));
    const wall = frames.map((_, i) => { const b = new Bitmap(cols * w, Math.ceil(rows.length / cols) * h); rows.forEach((r, j) => b.blit(r.frames[i], (j % cols) * w, Math.floor(j / cols) * h)); return b.scale(z); });
    add('todas', 'direcciones.gif', 'image/gif', encodeGIF(wall, { delay: ms }), { main: true });
  }
  return files;
}
