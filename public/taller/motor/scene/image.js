// Fábrica de imágenes: una escena entra y sale en pixel art, animada, en 3D suave o pintada.
import { buildWorld, FORMATS } from './world.js';
import { paintScene } from './pixel.js';
import { illustrate } from './illustrate.js';
import { oil, watercolor, comic, pencil, ink } from './filters.js';
import { PALETTES } from '../core/color.js';
import { encodePNG } from '../core/png.js';
import { encodeGIF } from '../core/gif.js';

export const IMAGE_STYLES = {
  pixel: { name: 'pixel art' }, consola: { name: 'consola portátil', palette: PALETTES.consola }, retro: { name: 'ordenador de 16 colores', palette: PALETTES.pico }, neon: { name: 'pixel art neón', palette: PALETTES.neon }, otono: { name: 'pixel art otoñal', palette: PALETTES.otono }, hielo: { name: 'pixel art helado', palette: PALETTES.hielo }, sepia: { name: 'pixel art sepia', palette: PALETTES.sepia }, grises: { name: 'pixel art en grises', palette: PALETTES.grises },
  dibujo: { name: 'dibujo', smooth: true, filter: ink }, lapiz: { name: 'dibujo a lápiz', smooth: true, filter: pencil }, render: { name: 'ilustración 3D', smooth: true }, oleo: { name: 'óleo', smooth: true, filter: oil }, acuarela: { name: 'acuarela', smooth: true, filter: watercolor }, comic: { name: 'cómic', smooth: true, filter: comic },
};
const LONG = { rapida: 768, normal: 1152, alta: 1536 };

/**
 * pedido: el de buildWorld. opciones: { style, animated, frames, colors, palette, quality, onProgress }
 * Devuelve { name, style, frames, ms, world, smooth }
 */
export function makeImage(req = {}, { style = 'pixel', animated = false, frames = 12, colors = 112, palette = null, quality = 'normal', onProgress = null } = {}) {
  const st = IMAGE_STYLES[style] || IMAGE_STYLES.pixel, ask = { ...req };
  // Un tamaño concreto se pinta en pequeño y se amplía a múltiplos exactos: el píxel sigue siendo cuadrado
  if (ask.ancho && ask.alto) { const long = Math.max(ask.ancho, ask.alto), k = Math.max(1, Math.round(long / 360)); ask.ancho = Math.max(48, Math.min(640, Math.round(ask.ancho / k))); ask.alto = Math.max(48, Math.min(640, Math.round(ask.alto / k))); }
  const world = buildWorld(ask), title = world.cast.length ? `${[...new Set(world.cast.map((c) => c.c.name))].slice(0, 3).join(', ')} · ${world.name}` : world.name;
  if (st.smooth) {
    const long = LONG[quality] || LONG.normal, width = Math.round(world.W >= world.H ? long : (long * world.W) / world.H), img = illustrate(world, { width, ss: 2, onProgress: onProgress && ((v) => onProgress(v * 0.92)) }), out = st.filter ? st.filter(img) : img; onProgress?.(1);
    return { name: title, style: IMAGE_STYLES[style] ? style : 'render', frames: [out], ms: 0, world, smooth: true };
  }
  return { name: title, style: IMAGE_STYLES[style] ? style : 'pixel', frames: paintScene(world, { frames: animated ? Math.max(4, Math.min(24, frames)) : 1, colors, palette: palette || st.palette || null, onProgress }), ms: 110, world, smooth: false };
}

export function imageFiles(img) {
  const { frames, ms, smooth, name } = img, [f] = frames, text = { Software: 'Igui', Title: name }, long = Math.max(f.width, f.height), files = [], add = (id, file, mime, data, extra = {}) => files.push({ id, file, mime, data, ...extra });
  if (smooth) { if (frames.length > 1) { add('gif', 'animacion.gif', 'image/gif', encodeGIF(frames, { delay: ms }), { main: true }); add('apng', 'animacion.png', 'image/png', encodePNG(frames, { delay: ms, text, level: 6 })); } add('imagen', 'imagen.png', 'image/png', encodePNG(f, { text, level: 6 }), { main: frames.length === 1 }); return files; }
  const k = Math.max(1, Math.floor(1300 / long));
  if (frames.length > 1) { const g = Math.max(1, Math.floor(800 / long)); add('gif', 'animacion.gif', 'image/gif', encodeGIF(frames.map((b) => b.scale(g)), { delay: ms }), { main: true, zoom: g }); add('apng', 'animacion.png', 'image/png', encodePNG(frames, { delay: ms, text })); }
  add('grande', 'grande.png', 'image/png', encodePNG(f.scale(k), { text }), { main: frames.length === 1, zoom: k }); add('imagen', 'imagen.png', 'image/png', encodePNG(f, { text }));
  return files;
}
export { FORMATS };
