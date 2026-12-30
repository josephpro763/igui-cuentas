// Del plan a los archivos. Aquí se decide el tamaño, la vista y los extras de cada creación.
import { Rng, hash } from '../core/rng.js';
import { Bitmap } from '../core/bitmap.js';
import { shiftHex, mixHex, COLORS } from '../core/color.js';
import { encodePNG } from '../core/png.js';
import { encodeGIF } from '../core/gif.js';
import { drawText, measure, LINE } from '../core/font.js';
import { buildModel } from '../sculpt/sculpt.js';
import { animationsOf, ANIM_INFO, QUIETAS } from '../sculpt/animate.js';
import { get, has } from '../library/catalog.js';
import { compose, ensemble, builderOf, copies, statureOf, posado } from '../library/compose.js';
import { makeSprite, spriteFiles, spriteSheet, sheetJSON, zoomFor, STYLES } from '../sprite/sprites.js';
import { limitColors } from '../render/pixelize.js';
import { makeImage, imageFiles, IMAGE_STYLES } from '../scene/image.js';
import { makeSheet, LAMINAS } from '../scene/lamina.js';
import { buildDiorama } from '../scene/diorama.js';
import { homeOf } from '../scene/places.js';
import { makeModel, modelFiles, renderModel, triangleCount, backdrop } from '../three/models.js';
import { composeSong, renderSong, songFiles, MUSIC_STYLES } from '../audio/music.js';
import { makeEffect, effectFiles, SFX_NAMES } from '../audio/sfx.js';
import { writeWAV } from '../audio/synth.js';

const BEING = new Set(['animal', 'fantasia', 'personaje']), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const asBitmap = (f) => (f instanceof Bitmap ? f : new Bitmap(f.width, f.height, f.data));
const png = (b, text) => encodePNG(b, { text: { Software: 'Igui', ...text }, level: b.width * b.height > 4e5 ? 6 : 9 });

// ---------------------------------------------------------------- variaciones

const COATS = ['#e8964a', '#8f96a3', '#3a3644', '#f1e6d6', '#c98d5f', '#a9744a', '#f2b8c6', '#7fb2d9', '#9b7bd1', '#7ccfa0', '#f3cf62', '#e0705f'], HUES = ['rojo', 'coral', 'naranja', 'ambar', 'lima', 'verde', 'turquesa', 'cian', 'azul', 'indigo', 'morado', 'magenta', 'rosa', 'oro', 'plata', 'carbon'].map((n) => COLORS[n]);
const EXTRAS = ['bufanda', 'lazo', 'gafas', 'pajarita', 'gorra', 'coronaFlores', 'corona', 'gafasSol', 'auriculares', 'capa', 'collar', 'chistera', 'antenas', 'gorroNavidad', 'sombreroPaja'];
/** La semilla 1 es la figura tal cual; las demás cambian color y complementos sin tocar lo que se pidió */
export function variant(q, seed = 1) {
  if (!seed || seed === 1) return q; if (!q.id || q.id === 'escultura' || !has(q.id)) return q; // figura a medida (escultura/piezas): se deja tal cual, la variedad no toca lo que se definió a mano
  if (q.opciones && typeof q.opciones === 'object' && Object.keys(q.opciones).length) return q; // figura detallada pieza a pieza: ya está decidida, no se recolorea
  if (builderOf(q)) return { ...q, azar: hash(`${q.azar ?? 0}:${seed}`) % 999983 }; const r = new Rng(`version:${q.id}:${seed}`), being = BEING.has(get(q.id).category), o = structuredClone(q);
  const hexOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  if (!o.material) { if (hexOk(o.color)) o.color = shiftHex(o.color, { hue: r.range(-28, 28), light: r.range(-0.08, 0.08) }); else if (!o.color && being) o.color = r.pick(get(q.id).category === 'animal' ? COATS : HUES); }
  // Solo se inyecta color a seres (personas/animales): a un edificio o lugar no se le mete un color que su constructor no espera (daba materiales NaN)
  if (being) { if (!o.llevar?.length && r.chance(0.5)) o.llevar = [{ id: r.pick(EXTRAS) }]; if (!o.cara && r.chance(0.22)) o.cara = r.pick(['feliz', 'dormido']); }
  return o;
}
const strip = ({ cantidad, accion, tam, ...rest }) => rest;
const seedOf = (plan, i = 0) => (plan.semilla ?? 1) + i;

// ---------------------------------------------------------------- láminas y vistas

/** Reduce una imagen promediando: para miniaturas de renders suaves */
export function shrink(b, long) {
  const k = Math.max(b.width, b.height) / long; if (k <= 1) return b; const W = Math.max(1, Math.round(b.width / k)), H = Math.max(1, Math.round(b.height / k)), out = new Bitmap(W, H), s = b.data, d = out.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor((x * b.width) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * b.width) / W)), y0 = Math.floor((y * b.height) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * b.height) / H)); let r = 0, g = 0, l = 0, a = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const o = (j * b.width + i) * 4, q = s[o + 3]; r += s[o] * q; g += s[o + 1] * q; l += s[o + 2] * q; a += q; n++; }
    const o = (y * W + x) * 4; if (a) { d[o] = r / a; d[o + 1] = g / a; d[o + 2] = l / a; d[o + 3] = a / n; }
  }
  return out;
}
function paper(w, h, cell) { const b = new Bitmap(w, h); for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) b.rect(x, y, cell, cell, ((x + y) / cell) & 1 ? '#eadfce' : '#f4ecdf'); return b; }
/** Los fotogramas en cuadrícula sobre papel: así se juzga una animación en una sola imagen */
export function contact(frames, { target = 640, cols = 0, gap = 2 } = {}) {
  const w = frames[0].width + gap, h = frames[0].height + gap, n = frames.length; let c = cols; if (!c) { let best = 0; for (let q = 1; q <= n; q++) { const k = Math.min(1.5 / (q * w), 1 / (Math.ceil(n / q) * h)); if (k > best + 1e-9) { best = k; c = q; } } }
  const r = Math.ceil(n / c), k = Math.max(1, Math.floor(target / Math.max(c * w + gap, r * h + gap))), b = paper((c * w + gap) * k, (r * h + gap) * k, 6 * k); frames.forEach((f, i) => b.blit(f.scale(k), ((i % c) * w + gap) * k, (Math.floor(i / c) * h + gap) * k)); return b;
}
const some = (frames, max) => (frames.length <= max ? frames : Array.from({ length: max }, (_, i) => frames[Math.floor((i * frames.length) / max)]));

// ---------------------------------------------------------------- texto

function wrap(text, width, k) { const lines = []; let cur = ''; for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (cur && measure(t, k) > width) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
/** Rótulo sobre una imagen: arriba en los carteles, abajo en las demás */
export function caption(img, text, { top = img.height > img.width } = {}) {
  const b = asBitmap(img); let k = Math.max(1, Math.round(b.width / (top ? 92 : 150))), lines; for (; ; k--) { lines = wrap(text, b.width * 0.88, k); if (k <= 1 || (lines.length <= 3 && Math.max(...lines.map((l) => measure(l, k))) <= b.width * 0.9)) break; }
  const h = lines.length * LINE * k; let y = top ? Math.round(b.height * 0.06) : b.height - h - Math.round(b.height * 0.05); for (const l of lines) { drawText(b, l, Math.round(b.width / 2), y, '#fff4dc', { k, outline: '#2a1d33', shadow: '#2a1d33', align: 'center' }); y += LINE * k; } return b;
}
/** Bocadillo de cómic encima de un sprite */
export function bubble(frames, text) {
  const W0 = frames[0].width, H0 = frames[0].height, k = Math.max(1, Math.round(W0 / 110)), lines = wrap(text, Math.max(W0 * 1.1, 48 * k), k), tw = Math.max(...lines.map((l) => measure(l, k))), bw = tw + 10 * k, bh = lines.length * LINE * k + 6 * k; let top = H0, cx = W0 / 2;
  for (const f of frames) { const q = f.bounds(); if (q && q.y < top) { top = q.y; cx = q.x + q.w / 2; } } const lift = Math.max(0, bh + 6 * k - top), W = Math.max(W0, bw + 2), H = H0 + lift, dx = Math.round((W - W0) / 2), x = Math.round(clamp(dx + cx - bw / 2, 1, W - bw - 1)), y = Math.max(0, top + lift - bh - 6 * k), tip = Math.round(dx + cx);
  return frames.map((f) => { const b = new Bitmap(W, H), ink = '#2a1d33', c = '#fff8ea'; b.blit(f, dx, lift); b.rect(x + 2 * k, y, bw - 4 * k, bh, ink).rect(x, y + 2 * k, bw, bh - 4 * k, ink).rect(x + k, y + k, bw - 2 * k, bh - 2 * k, ink).rect(x + 2 * k, y + k, bw - 4 * k, bh - 2 * k, c).rect(x + k, y + 2 * k, bw - 2 * k, bh - 4 * k, c); for (let i = 0; i < 4; i++) { b.rect(tip - (4 - i) * k, y + bh - k + i * k, (4 - i) * 2 * k, k, ink); if (i < 3) b.rect(tip - (3 - i) * k, y + bh - k + i * k, (3 - i) * 2 * k, k, c); } lines.forEach((l, i) => drawText(b, l, x + Math.round(bw / 2), y + 3 * k + i * LINE * k, ink, { k, align: 'center' })); return b; });
}

// ---------------------------------------------------------------- pixel art

const single = (list) => list.length === 1 && !(list[0].cantidad > 1);
const lookOf = (plan) => ({ style: plan.estilo && STYLES[plan.estilo] ? plan.estilo : 'igui', colors: plan.colores, background: /^#/.test(plan.fondo || '') ? plan.fondo : null });

/** Varias figuras en un sprite: cada una se anima por su cuenta y todas pisan el mismo suelo */
function groupSprite(plan, list, { width, height }) {
  const figs = list.flatMap((q) => copies(q, clamp(Math.round(q.cantidad || 1), 1, 8))).slice(0, 8).map((q) => { const spec = compose(strip(q)), b = buildModel(spec, { detail: 0.42 }).bounds.size, c = get(q.id), h = statureOf(q) ** 0.62 * (q.tam || 1), k = h / Math.max(b[1], 0.5 * Math.max(b[0], b[2])); return { q, c, spec, w: Math.max(b[0], b[2] * 0.7) * k, h: b[1] * k }; });
  const n = figs.length, W = width || clamp(66 * n, 112, 256), H = height || 96, pack = n > 5 ? 0.62 : 0.96, K = Math.min((W - 4) / (figs.reduce((a, f) => a + f.w, 0) * pack), (H - 5) / Math.max(...figs.map((f) => f.h))), anim = plan.anim || figs.find((f) => f.q.accion)?.q.accion || null, count = anim ? plan.fotogramas || ANIM_INFO[anim]?.frames || 8 : 1, look = lookOf(plan), fights = anim === 'attack'; let ms = plan.ms || (anim ? ANIM_INFO[anim]?.ms : 120) || 110;
  figs.forEach((f, i) => { const right = n > 1 && i >= n / 2, v = f.spec.view || f.c.view || {}, yaw = Math.abs(v.yaw ?? 20); f.s = makeSprite(f.spec, { ...look, background: null, colors: 48, width: Math.ceil(f.w * K) + 6, height: Math.ceil(f.h * K) + 6, margin: 2, anim, frames: count, ms, view: plan.vista ? { name: plan.vista } : { ...v, yaw: right ? yaw : -yaw } }); f.flip = right && fights; f.b = f.s.frames.map((x) => x.bounds()).filter(Boolean); });
  const wide = figs.reduce((a, f) => a + f.s.width, 0) * pack; let x = (W - wide) / 2 + ((pack - 1) * figs[figs.length - 1].s.width) / 2; const frames = Array.from({ length: count }, () => new Bitmap(W, H)), order = []; for (const f of figs) { f.x = Math.round(x); x += f.s.width * pack; order.push(f); }
  if (n > 5) order.sort((a, b) => figs.indexOf(a) % 2 - figs.indexOf(b) % 2 || 0); for (const f of order) { const base = Math.max(...f.b.map((q) => q.y + q.h)), up = n > 5 && figs.indexOf(f) % 2 === 0 ? Math.round(H * 0.06) : 0; frames.forEach((b, i) => b.blit(f.s.frames[i % f.s.frames.length], f.x, H - 2 - base - up, { flipX: f.flip })); }
  limitColors(frames, clamp(plan.colores || STYLES[look.style].colors || 56, 2, 256), STYLES[look.style].palette || null); if (look.background) for (const b of frames) { const c = b.clone(); b.fill(look.background); b.blit(c); }
  const seen = new Map(); for (const f of frames) for (const [c, q] of f.colors()) seen.set(c, (seen.get(c) || 0) + q); return { name: plan.titulo || 'grupo', width: W, height: H, anim, ms, rows: [{ name: null, frames }], frames, palette: [...seen].sort((a, b) => b[1] - a[1]).map(([c]) => c), triangles: figs.reduce((a, f) => a + f.s.triangles, 0), rig: 'objeto' };
}
function drawn({ dibujo: d, titulo, fondo }) {
  const frames = d.fotogramas.map((rows) => { const b = new Bitmap(d.ancho, d.alto); if (/^#/.test(fondo || '')) b.fill(fondo); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (d.colores[ch]) b.set(x, y, d.colores[ch]); })); return b; }), seen = new Map(); for (const f of frames) for (const [c, q] of f.colors()) seen.set(c, (seen.get(c) || 0) + q);
  return { name: titulo, width: d.ancho, height: d.alto, anim: frames.length > 1 ? 'dibujo' : null, ms: d.ms, rows: [{ name: null, frames }], frames, palette: [...seen].sort((a, b) => b[1] - a[1]).map(([c]) => c), triangles: 0, rig: 'objeto' };
}
export function spriteOf(plan, seed = 1) {
  const list = (plan.sujetos || []).map((q) => variant(q, seed)), size = plan.ancho ? { width: plan.ancho, height: plan.alto } : plan.tamano ? { width: plan.tamano, height: plan.tamano } : {}, dirs = plan.direcciones || 0;
  let s; if (plan.dibujo) s = drawn(plan); else if (!single(list) && !dirs) s = groupSprite(plan, list, plan.tamano ? { width: plan.tamano * Math.min(3, Math.max(1, list.length)), height: plan.tamano } : size); else {
    const q = list[0], spec = single(list) ? compose(strip(q)) : ensemble(list), def = dirs ? 64 : q.sobre ? 112 : 96, view = plan.vista ? { name: plan.vista } : { ...(spec.view || (single(list) ? get(q.id).view : {})) }; if (seed > 1 && !plan.vista && !dirs && new Rng('lado' + seed).chance(0.5) && view.yaw) view.yaw = -view.yaw;
    s = makeSprite(spec, { ...lookOf(plan), width: size.width || def, height: size.height || def, view: dirs ? (plan.vista ? view : undefined) : view, anim: plan.anim || q.accion || null, frames: plan.fotogramas, ms: plan.ms, directions: dirs });
  }
  if (plan.rotulo) { const all = s.rows.map((r) => bubble(r.frames, plan.rotulo)); s.rows = s.rows.map((r, i) => ({ ...r, frames: all[i] })); s.frames = s.rows[0].frames; s.width = s.frames[0].width; s.height = s.frames[0].height; }
  s.name = plan.titulo || s.name; return s;
}
const spriteData = (s, plan) => ({ ancho: s.width, alto: s.height, estilo: plan.estilo || 'igui', ...(s.frames.length > 1 ? { fotogramas: s.frames.length, ms: s.ms, animacion: s.anim } : {}), ...(s.rows.length > 1 ? { direcciones: s.rows.map((r) => r.name) } : {}), colores: s.palette.slice(0, 64), triangulos: s.triangles });

function doSprite(plan, tell) {
  const n = plan.variaciones || 1; if (n === 1) { const s = spriteOf(plan, seedOf(plan)); tell(0.8); const files = spriteFiles(s), f = s.rows.length > 1 ? (s.frames.length > 1 ? s.rows.map((r) => r.frames[1]) : s.rows.map((r) => r.frames[0])) : some(s.frames, 12); return { files, data: spriteData(s, plan), view: contact(f), mini: files.find((x) => x.id === 'apng')?.file || (s.rows.length > 1 ? 'hoja.png' : 'sprite.png') }; }
  const all = [], files = []; for (let i = 0; i < n; i++) { all.push(spriteOf(plan, seedOf(plan, i))); tell((0.9 * (i + 1)) / n); } const cells = all.map((s) => s.frames[0]), sheet = contact(cells, { target: 760, gap: 4 }); files.push({ id: 'versiones', file: 'versiones.png', mime: 'image/png', data: png(sheet, { Title: plan.titulo }), main: true });
  all.forEach((s, i) => { files.push({ id: `version${i + 1}`, file: `version_${i + 1}.png`, mime: 'image/png', data: encodePNG(s.frames.length > 1 ? s.frames : s.frames[0], { delay: s.ms, text: { Software: 'Igui' } }), version: i + 1 }); if (s.frames.length > 1) files.push({ id: `gif${i + 1}`, file: `version_${i + 1}.gif`, mime: 'image/gif', data: encodeGIF(s.frames.map((f) => f.scale(zoomFor(s.width, s.height))), { delay: s.ms }), version: i + 1 }); }); return { files, data: { ...spriteData(all[0], plan), versiones: n }, view: sheet, mini: shrinkTo(files, sheet, 256) };
}
const shrinkTo = (files, b, long) => { files.push({ id: 'mini', file: 'mini.png', mime: 'image/png', data: png(shrink(b, long)), hidden: true }); return 'mini.png'; };

// ---------------------------------------------------------------- 3D

export function modelOfPlan(plan, seed = 1) {
  const list = (plan.sujetos || []).map((q) => variant(q, seed)), spec = plan.diorama ? buildDiorama({ entorno: plan.entorno, sujetos: list, semilla: seed, nombre: plan.titulo }) : single(list) ? posado(compose(strip(list[0])), QUIETAS.has(plan.anim || list[0].accion) ? plan.anim || list[0].accion : null) : ensemble(list); if (plan.titulo) spec.name = plan.titulo;
  const made = makeModel(spec, { style: plan.estilo || 'suave', quality: plan.calidad || 'media', voxels: plan.voxeles || (plan.diorama ? 72 : 0), height: plan.altura || 80 }), v = spec.view || (single(list) && list[0] ? get(list[0].id).view : null) || {}; made.camera = { yaw: plan.diorama ? 34 : clamp(Math.abs(v.yaw ?? 28), 18, 62), pitch: plan.diorama ? 28 : clamp(v.pitch ?? 16, 10, 34) }; return made;
}
const modelData = (made, plan) => ({ estilo: made.style, fondo: backdrop(made.name, made.mesh), triangulos: triangleCount(made.mesh), vertices: made.mesh.pos.length / 3, animaciones: made.style === 'voxel' || plan.diorama ? [] : made.animations, ...(made.vox ? { voxeles: [made.vox.X ?? made.vox.size?.[0], made.vox.Y ?? made.vox.size?.[1], made.vox.Z ?? made.vox.size?.[2]].filter((x) => x !== undefined) } : {}) });
function doModel(plan, tell) {
  const n = plan.variaciones || 1, formats = plan.formatos || (plan.estilo === 'voxel' ? ['glb', 'obj', 'stl', 'vox'] : ['glb', 'obj', 'stl']); if (n === 1) { const made = modelOfPlan(plan, seedOf(plan)); tell(0.4); const shot = renderModel(made, { size: 640, ...made.camera }); tell(0.65); const files = modelFiles(made, { formats, preview: 0, spin: plan.giro ? 20 : 0 }); files.unshift({ id: 'vista', file: 'vista.png', mime: 'image/png', data: png(shot, { Title: plan.titulo }), main: true }); return { files, data: modelData(made, plan), view: shot, mini: shrinkTo(files, shot, 240), smooth: true }; }
  const files = [], shots = []; let first = null; for (let i = 0; i < n; i++) { const made = modelOfPlan(plan, seedOf(plan, i)); first ||= made; shots.push(asBitmap(renderModel(made, { size: 384, ...made.camera }))); files.push(...modelFiles(made, { formats: ['glb'], preview: 0 }).map((f) => ({ ...f, id: `${f.id}${i + 1}`, file: `modelo_${i + 1}.glb`, version: i + 1 }))); tell((0.95 * (i + 1)) / n); }
  const sheet = contact(shots, { target: 800, gap: 0, cols: n > 2 ? 2 : n }); files.unshift({ id: 'vista', file: 'vista.png', mime: 'image/png', data: png(sheet), main: true }); return { files, data: { ...modelData(first, plan), versiones: n }, view: sheet, mini: shrinkTo(files, sheet, 240), smooth: true };
}

// ---------------------------------------------------------------- imágenes

/** Sin sitio, hora ni tiempo, la figura va sola sobre el papel */
const alone = (p) => !!p.sujetos?.length && LAMINAS.has(p.estilo) && !p.entorno && !p.hora && !p.clima && !p.camara;
function sheetOf(plan, seed, onProgress) {
  const list = plan.sujetos.map((q) => variant(q, 1)), one = single(list), spec = one ? posado(compose(strip(list[0])), plan.animada ? null : plan.anim || list[0].accion) : ensemble(list), img = makeSheet(spec, { style: plan.estilo, seed, formato: plan.formato, width: plan.ancho || plan.tamano || 0, height: plan.alto || plan.tamano || 0, quality: { baja: 'rapida', alta: 'alta', maxima: 'alta' }[plan.calidad] || 'normal', anim: plan.animada ? plan.anim || list[0].accion || 'idle' : null, frames: plan.fotogramas, ms: plan.ms, view: spec.view || (one ? get(list[0].id).view : {}) || {}, fondo: plan.fondo, onProgress });
  if (plan.rotulo) img.frames = img.frames.map((f) => caption(f, plan.rotulo)); if (plan.titulo) img.name = plan.titulo; return img;
}
export function imageOf(plan, seed = 1, onProgress = null, extra = {}) {
  if (alone(plan)) return sheetOf(plan, seed, onProgress);
  const img = makeImage({ entorno: plan.entorno, hora: plan.hora, clima: plan.clima, sujetos: plan.sujetos || [], formato: plan.formato, ancho: plan.ancho || (plan.tamano ? plan.tamano : undefined), alto: plan.alto || (plan.tamano ? plan.tamano : undefined), camara: plan.camara, semilla: seed, sol: plan.sol, luna: plan.luna, ...(plan.vida ? { particulas: plan.vida } : {}), ...extra }, { style: plan.estilo || 'pixel', animated: !!plan.animada, frames: plan.fotogramas || 12, colors: plan.colores ? clamp(plan.colores, 2, 256) : 112, quality: { baja: 'rapida', media: 'normal', alta: 'alta', maxima: 'alta' }[plan.calidad] || 'normal', onProgress });
  if (plan.rotulo) img.frames = img.frames.map((f) => caption(f, plan.rotulo)); if (plan.titulo) img.name = plan.titulo; return img;
}
const imageData = (img) => ({ ancho: img.frames[0].width, alto: img.frames[0].height, estilo: img.style, ...(img.world.name ? { lugar: img.world.name, hora: img.world.hourId, clima: img.world.weatherId } : {}), ...(img.frames.length > 1 ? { fotogramas: img.frames.length, ms: img.ms } : {}) });
function doImage(plan, tell) {
  const n = plan.variaciones || 1; if (n === 1) { const img = imageOf(plan, seedOf(plan), (v) => tell(v * 0.85)), files = imageFiles(img), f = asBitmap(img.frames[0]), view = img.smooth && img.frames.length === 1 ? shrink(f, 768) : img.smooth ? contact(some(img.frames, 4), { target: 900, cols: 2 }) : img.frames.length > 1 ? contact(some(img.frames, 4), { target: 900, cols: 2 }) : f.scale(Math.max(1, Math.floor(960 / Math.max(f.width, f.height)))); return { files, data: imageData(img), view, mini: img.smooth ? shrinkTo(files, f, 320) : img.frames.length > 1 ? 'animacion.png' : 'imagen.png', smooth: img.smooth }; }
  const all = [], files = []; for (let i = 0; i < n; i++) all.push(imageOf({ ...plan, sujetos: (plan.sujetos || []).map((q) => (i && builderOf(q) ? variant(q, i + 1) : q)), animada: false, hora: plan.hora || alone(plan) ? plan.hora : ['dia', 'atardecer', 'noche', 'amanecer'][i % 4] }, seedOf(plan, i), (v) => tell((0.95 * (i + v)) / n))); const small = all.map((im) => (im.smooth ? shrink(asBitmap(im.frames[0]), 480) : asBitmap(im.frames[0]))), sheet = contact(small, { target: 960, cols: 2, gap: all[0].smooth ? 6 : 3 });
  files.push({ id: 'versiones', file: 'versiones.png', mime: 'image/png', data: png(sheet), main: true }); all.forEach((im, i) => files.push({ id: `version${i + 1}`, file: `version_${i + 1}.png`, mime: 'image/png', data: png(im.smooth ? im.frames[0] : im.frames[0].scale(Math.max(1, Math.floor(1300 / Math.max(im.frames[0].width, im.frames[0].height))))), version: i + 1 })); return { files, data: { ...imageData(all[0]), versiones: n }, view: sheet, mini: shrinkTo(files, sheet, 320), smooth: all[0].smooth };
}

// ---------------------------------------------------------------- sonido

const peaks = (a, n) => { const len = a.left.length, out = []; for (let i = 0; i < n; i++) { let m = 0; const from = Math.floor((i * len) / n), to = Math.floor(((i + 1) * len) / n), step = Math.max(1, Math.floor((to - from) / 900)); for (let j = from; j < to; j += step) m = Math.max(m, Math.abs(a.left[j]), Math.abs(a.right[j])); out.push(m); } const top = Math.max(0.02, ...out); return out.map((v) => Math.round((v / top) * 100)); };
/** La onda dibujada en píxeles, con color según el nombre */
export function waveArt(list, name = '', { width = 160, height = 64 } = {}) {
  const b = new Bitmap(width, height), h = hash('onda' + name), base = shiftHex('#ff8f5a', { hue: h % 360 }), n = Math.floor((width - 12) / 3); b.fill('#1d1530'); for (let y = 8; y < height; y += 8) for (let x = (y / 8) & 1 ? 4 : 0; x < width; x += 8) b.set(x, y, '#2b2145');
  for (let i = 0; i < n; i++) { const v = list[Math.floor((i * list.length) / n)] / 100, s = Math.max(1, Math.round(v * (height / 2 - 6))), x = 6 + i * 3, c = shiftHex(base, { hue: (i / n) * 70 }); b.rect(x, height / 2 - s, 2, s * 2, c); b.rect(x, height / 2 - s, 2, 1, mixHex(c, '#ffffff', 0.55)); b.rect(x, height / 2 + s - 1, 2, 1, shiftHex(c, { light: -0.18 })); } return b;
}
// Carátula: cada estilo tiene su escena
const COVER = { chiptune: ['arcade', 'noche', { id: 'robot', llevar: [{ id: 'auriculares' }] }], aventura: ['pradera', 'dia', { id: 'explorador' }], jefe: ['volcan', 'noche', { id: 'dragon', color: '#a0304a' }], epica: ['castillo', 'atardecer', { id: 'caballero' }], lofi: ['habitacion', 'noche', { id: 'gato', llevar: [{ id: 'auriculares' }] }], ambiental: ['lago', 'amanecer', { id: 'ciervo' }], synthwave: ['neon', 'noche', { id: 'carreras', color: '#ff4fa3' }], piano: ['salon', 'atardecer', { id: 'piano' }], fantasia: ['bosque', 'noche', { id: 'hada' }], terror: ['cementerio', 'noche', { id: 'fantasma' }], jazz: ['taberna', 'noche', { id: 'trompetista' }], techno: ['escenario', 'noche', { id: 'dj' }], house: ['escenario', 'noche', { id: 'alien', llevar: [{ id: 'gafasSol' }] }], latina: ['playa', 'atardecer', { id: 'loro', llevar: [{ id: 'sombreroPaja' }] }], salsa: ['playa', 'noche', { id: 'bailarina' }], infantil: ['parque', 'dia', { id: 'oso', sostener: [{ id: 'globo' }] }], navidad: ['navidad', 'noche', { id: 'santa' }], medieval: ['castillo', 'dia', { id: 'rey' }], japonesa: ['japon', 'amanecer', { id: 'kitsune' }], espacio: ['espacio', null, { id: 'astronauta' }], oceano: ['submarino', 'dia', { id: 'ballena' }], rock: ['escenario', 'noche', { id: 'musico' }], metal: ['volcan', 'noche', { id: 'demonio', sostener: [{ id: 'guitarra' }] }], balada: ['escenario', 'noche', { id: 'cantante' }], tienda: ['pueblo', 'dia', { id: 'comercio' }], misterio: ['biblioteca', 'noche', { id: 'detective' }], desierto: ['desierto', 'atardecer', { id: 'camello' }], trap: ['neon', 'noche', { id: 'perro', llevar: [{ id: 'gafasSol' }, { id: 'gorra' }] }], funk: ['escenario', 'noche', { id: 'gorila', llevar: [{ id: 'gafasSol' }], sostener: [{ id: 'guitarra' }] }], disco: ['escenario', 'noche', { id: 'zorro', llevar: [{ id: 'gafasSol' }, { id: 'corbata' }] }], nana: ['habitacion', 'noche', { id: 'peluche', cara: 'dormido' }], vals: ['trono', 'noche', { id: 'princesa' }], circo: ['escenario', 'dia', { id: 'payaso' }], reggae: ['playa', 'dia', { id: 'perezoso', llevar: [{ id: 'gorra', color: '#46a85a' }] }], dnb: ['neon', 'noche', { id: 'robot', color: '#8a49b8' }], tropical: ['playa', 'dia', { id: 'flamenco', llevar: [{ id: 'gafasSol' }] }], victoria: ['castillo', 'dia', { id: 'leon', llevar: [{ id: 'corona' }] }], granja: ['granja', 'amanecer', { id: 'vaca' }] };
// Cuando no se pide estilo: lo elige el ánimo, y si no, varía con la semilla (así dos canciones seguidas no suenan igual)
const POOL_MUSICA = ['aventura', 'piano', 'lofi', 'fantasia', 'ambiental', 'balada', 'chiptune', 'tropical', 'infantil', 'medieval', 'synthwave', 'jazz', 'latina', 'granja', 'vals', 'disco', 'oceano', 'espacio', 'rock', 'funk', 'reggae', 'japonesa'];
function estiloMusica(estilo, mood, seed) {
  if (MUSIC_STYLES[estilo]) return estilo;
  const por = [[/triste|melancol|nostalg|pena/, 'piano'], [/terror|miedo|tenebros|siniestr/, 'terror'], [/oscur|dramatic|tension/, 'misterio'], [/epic|heroic|batalla|guerra|final/, 'epica'], [/calma|relaj|tranquil|suave|dormir|nana/, 'ambiental'], [/fiesta|baile|bailar|discoteca|marcha/, 'disco'], [/navidad|navide/, 'navidad'], [/misterio|intriga|detective/, 'misterio'], [/duro|potente|rabia|furi/, 'metal']];
  for (const [re, st] of por) if (re.test(mood)) return st;
  return new Rng('estilo:' + seed).pick(POOL_MUSICA);
}
export function songOf(plan, seed = 1) {
  const m = plan.musica || {}, mood = [m.animo, m.ritmo === 'rapido' ? 'rapida' : m.ritmo === 'lento' ? 'lenta' : ''].filter(Boolean).join(' ');
  return composeSong({ style: estiloMusica(m.estilo, mood, seed), seconds: clamp(m.segundos || 40, 4, 300), exact: !!m.segundos, seed, key: Number.isInteger(m.tono) ? m.tono : null, mode: m.modo || null, bpm: m.bpm || null, loop: !!m.bucle, mood, instrument: m.instrumento || null, drums: m.bateria !== false, punch: m.bateria === 'fuerte' ? 1.45 : 1, ambience: m.ambiente || null, voz: !!m.voz, letra: !!m.letra });
}
// Una partitura escrita a mano (por Claude, por ejemplo) con la misma forma que las compuestas aquí
function written({ partitura: p, musica: m }, seed) { return { style: m.estilo, styleName: 'partitura propia', seed, bpm: p.bpm, beats: p.beats, bars: p.bars, key: 0, mode: 'mayor', tonality: 'libre', loop: !!m.bucle, seconds: (p.bars * p.beats * 60) / p.bpm, sections: [{ name: 'A', bars: p.bars, energy: 3, start: 0 }], progression: '', tracks: p.tracks }; }
export function coverOf(style, seed = 1, title = null, size = 160) { const [entorno, hora, q] = COVER[style] || COVER.aventura, img = makeImage({ entorno, hora, sujetos: has(q.id) ? [q] : [], ancho: size, alto: size, semilla: seed }, { colors: size > 100 ? 80 : 48 }), f = img.frames[0]; return title ? caption(f, title, { top: false }) : f; }
function doMusic(plan, tell) {
  const seed = seedOf(plan), m = plan.musica, song = plan.partitura ? written(plan, seed) : songOf(plan, seed); tell(0.05); const cover = coverOf(song.style, seed, plan.nombre || null); tell(0.2); const audio = renderSong(song, { onProgress: (v) => tell(0.2 + v * 0.7) }), files = songFiles(song, audio), picos = peaks(audio, 160);
  files.push({ id: 'portada', file: 'portada.png', mime: 'image/png', data: png(cover.scale(4), { Title: plan.titulo || song.styleName }) }); files.push({ id: 'mini', file: 'mini.png', mime: 'image/png', data: png(cover), hidden: true });
  const view = new Bitmap(cover.width * 2, cover.height * 2 + 64); view.blit(cover.scale(2)); view.blit(waveArt(picos, song.style, { width: cover.width * 2, height: 64 }), 0, cover.height * 2);
  return { files, view, mini: 'mini.png', data: { estilo: song.style, estiloNombre: song.styleName, bpm: song.bpm, tonalidad: song.tonality, segundos: Math.round(audio.seconds * 10) / 10, compas: `${song.beats}/4`, compases: song.bars, bucle: !!song.loop, secciones: song.sections.map((s) => ({ nombre: s.name, compases: s.bars, energia: s.energy, desde: s.start })), acordes: song.progression, pistas: song.tracks.map((t) => ({ nombre: t.id, voz: t.voice || 'batería', notas: t.notes.length })), picos }, bpmReal: song.bpm, m };
}
function doEffect(plan, tell) {
  const e = plan.efecto, n = plan.variaciones || 1, files = []; let first = null, picos = null; for (let i = 0; i < n; i++) { const a = makeEffect(e.id, { seed: seedOf(plan, i), pitch: clamp(e.tono || 1, 0.25, 4), length: clamp(e.largo || 1, 0.25, 4) }); if (!first) { first = a; picos = peaks(a, 96); } files.push(...effectFiles(a).map((f) => (n > 1 ? { ...f, id: `audio${i + 1}`, file: `efecto_${i + 1}.wav`, main: i === 0, version: i + 1 } : f))); tell((0.9 * (i + 1)) / n); }
  const art = waveArt(picos, e.id); files.push({ id: 'onda', file: 'onda.png', mime: 'image/png', data: png(art) }, { id: 'mini', file: 'mini.png', mime: 'image/png', data: png(waveArt(picos, e.id, { width: 78, height: 78 })), hidden: true }); return { files, view: art.scale(4), mini: 'mini.png', data: { efecto: e.id, nombre: SFX_NAMES[e.id], segundos: Math.round(first.seconds * 100) / 100, picos, ...(n > 1 ? { versiones: n } : {}) } };
}

// ---------------------------------------------------------------- pack de personaje

const THEME = { animal: 'infantil', fantasia: 'fantasia', personaje: 'aventura', objeto: 'tienda', arma: 'epica', comida: 'infantil', naturaleza: 'ambiental', lugar: 'medieval', mueble: 'lofi', vehiculo: 'synthwave', accesorio: 'chiptune' }, THEME_OF = { miniclaude: 'chiptune', pirata: 'aventura', ninja: 'japonesa', samurai: 'japonesa', bruja: 'misterio', fantasma: 'terror', zombi: 'terror', vampiro: 'terror', esqueleto: 'terror', dragon: 'jefe', demonio: 'metal', caballero: 'epica', rey: 'medieval', astronauta: 'espacio', alien: 'espacio', robot: 'chiptune', santa: 'navidad', payaso: 'circo', vaquero: 'desierto', dj: 'techno', musico: 'rock', granjero: 'granja', sirena: 'oceano', ballena: 'oceano', pez: 'oceano', pulpo: 'oceano', tiburon: 'jefe', camello: 'desierto', vaca: 'granja', cerdo: 'granja' };
export const themeFor = (id) => THEME_OF[id] || THEME[get(id).category] || 'aventura';
/** Lámina de presentación: el personaje, sus poses, sus direcciones y su paleta */
function poster(title, { hero, poses, dirs, palette, scene }) {
  const W = 320, H = 200, b = new Bitmap(W, H), ink = '#2a1d33', gold = '#e9b13c', cream = '#fff4dc'; b.blit(shrinkFit(scene, W, H)); for (let i = 3; i < b.data.length; i += 4) { b.data[i - 3] = b.data[i - 3] * 0.42 + 24; b.data[i - 2] = b.data[i - 2] * 0.36 + 16; b.data[i - 1] = b.data[i - 1] * 0.5 + 38; b.data[i] = 255; }
  b.frame(3, 3, W - 6, H - 6, gold).frame(5, 5, W - 10, H - 10, ink); for (const [x, y] of [[2, 2], [W - 6, 2], [2, H - 6], [W - 6, H - 6]]) b.rect(x, y, 4, 4, cream); const k = measure(title, 2) < W - 40 ? 2 : 1; drawText(b, title, W / 2, 11, cream, { k, outline: ink, shadow: ink, align: 'center' });
  const card = (x, y, w, h) => { b.rect(x, y, w, h, '#33264a').frame(x, y, w, h, '#6a5390'); return b; }; card(12, 40, 104, 128); b.ellipse(64, 154, 34, 6, '#241a36'); b.blit(hero, 64 - Math.round(hero.width / 2), 158 - (hero.bounds()?.y ?? 0) - (hero.bounds()?.h ?? hero.height));
  poses.slice(0, 8).forEach((p, i) => { const x = 124 + (i % 4) * 47, y = 40 + Math.floor(i / 4) * 44; card(x, y, 43, 41); b.blit(p, x + Math.round((43 - p.width) / 2), y + 40 - p.height); }); dirs.slice(0, 8).forEach((d, i) => b.blit(d, 124 + i * 23, 132)); if (dirs.length) b.rect(124, 166, 184, 1, '#6a5390');
  palette.slice(0, 18).forEach((c, i) => b.rect(124 + (i % 18) * 10, 174, 9, 12, c)); drawText(b, 'IGUI', 64, 174, gold, { outline: ink, align: 'center' }); return b;
}
/** Tarjeta del pack para la galería: el personaje delante de su sitio y algunas de sus miradas */
function packCard(hero, dirs, palette, scene) {
  const W = 168, H = 84, b = new Bitmap(W, H), box = hero.bounds() || { y: 0, h: hero.height }; b.blit(shrinkFit(scene, W, H));
  for (let y = 0; y < H; y++) for (let x = 64; x < W; x++) { if (x < 72 && (x + y) % 2 === 0) continue; const o = (y * W + x) * 4; b.data[o] = b.data[o] * 0.36 + 26; b.data[o + 1] = b.data[o + 1] * 0.3 + 17; b.data[o + 2] = b.data[o + 2] * 0.46 + 40; }
  b.ellipse(33, 76, 24, 4, '#241a36'); b.blit(hero, 33 - Math.round(hero.width / 2), 78 - box.y - box.h); dirs.slice(0, 6).forEach((d, i) => b.blit(d, 71 + (i % 3) * 32, 2 + Math.floor(i / 3) * 34)); palette.slice(0, 13).forEach((c, i) => b.rect(74 + i * 7, 74, 6, 6, c)); return b;
}
function shrinkFit(src, W, H) { const b = asBitmap(src), k = Math.max(W / b.width, H / b.height), out = new Bitmap(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = Math.min(b.width - 1, Math.floor((x + (b.width * k - W) / 2) / k)), sy = Math.min(b.height - 1, Math.floor((y + (b.height * k - H) / 2) / k)), o = (sy * b.width + sx) * 4; out.data.set(b.data.subarray(o, o + 4), (y * W + x) * 4); } return out; }
function doPack(plan, tell) {
  const seed = seedOf(plan), q = strip(variant(plan.sujetos[0], seed)), c = get(q.id), spec = compose(q), title = plan.titulo || c.name, text = { Software: 'Igui', Title: title }, files = [], add = (id, file, mime, data, o = {}) => files.push({ id, file, mime, data, ...o }), view = spec.view || c.view, rig = spec.rig;
  const hero = makeSprite(spec, { size: 96, view }), icon = makeSprite(spec, { size: 32, view }); add('sprite', 'sprite.png', 'image/png', encodePNG(hero.frames[0], { text })); add('grande', 'sprite_grande.png', 'image/png', encodePNG(hero.frames[0].scale(6), { text })); add('icono', 'icono_32.png', 'image/png', encodePNG(icon.frames[0], { text })); tell(0.08);
  const known = animationsOf(rig), anims = ['idle', 'walk', 'fly', 'swim', 'run', 'attack', 'jump', 'dance'].filter((a) => known.includes(a)).slice(0, 5), poses = []; anims.forEach((a, i) => { const s = makeSprite(spec, { size: 64, anim: a, frames: Math.min(8, ANIM_INFO[a]?.frames || 8), view }); add(`anim_${a}`, `${a}.gif`, 'image/gif', encodeGIF(s.frames.map((f) => f.scale(6)), { delay: s.ms })); add(`hoja_${a}`, `${a}_hoja.png`, 'image/png', encodePNG(spriteSheet(s), { text })); add(`datos_${a}`, `${a}_hoja.json`, 'application/json', Buffer.from(JSON.stringify(sheetJSON(s, `${a}_hoja.png`)))); const p = makeSprite(spec, { size: 40, anim: a, frames: 4, view }); poses.push(p.frames[1], p.frames[3]); tell(0.08 + (0.36 * (i + 1)) / anims.length); });
  const dirs = makeSprite(spec, { size: 48, directions: 8 }); add('direcciones', 'direcciones.png', 'image/png', encodePNG(spriteSheet(dirs), { text })); add('datos_direcciones', 'direcciones.json', 'application/json', Buffer.from(JSON.stringify(sheetJSON(dirs, 'direcciones.png')))); const small = makeSprite(spec, { size: 32, directions: 8, model: dirs.model }); tell(0.5);
  const scene = imageOf({ sujetos: [q], entorno: plan.entorno || homeOf(q.id, c.category), hora: plan.hora, clima: plan.clima }, seed); add('escena', 'escena.png', 'image/png', encodePNG(scene.frames[0].scale(4), { text })); tell(0.6); const back = makeImage({ sujetos: [], entorno: scene.world.place, hora: scene.world.hourId, semilla: seed }, { colors: 48 }).frames[0]; tell(0.65);
  const made = makeModel(spec, { quality: 'media' }), v = { yaw: clamp(Math.abs(view?.yaw ?? 28), 18, 62), pitch: 14 }; files.push(...modelFiles(made, { formats: ['glb', 'stl'], preview: 0 })); add('vista3d', 'modelo_vista.png', 'image/png', png(renderModel(made, { size: 512, ...v }), text)); tell(0.82);
  const song = composeSong({ style: themeFor(q.id), seconds: 18, seed, loop: true }), audio = renderSong(song); add('tema', 'tema.wav', 'audio/wav', writeWAV([audio.left, audio.right])); tell(0.97);
  const sheet = poster(title, { hero: hero.frames[0], poses, dirs: small.rows.map((r) => r.frames[0]), palette: hero.palette, scene: back }); files.unshift({ id: 'lamina', file: 'lamina.png', mime: 'image/png', data: encodePNG(sheet.scale(4), { text }), main: true }); files.push({ id: 'mini', file: 'mini.png', mime: 'image/png', data: encodePNG(packCard(makeSprite(spec, { size: 72, view }).frames[0], small.rows.map((r) => r.frames[0]), hero.palette, back), { text }), hidden: true });
  return { files, view: sheet.scale(3), mini: 'mini.png', data: { animaciones: anims, direcciones: 8, colores: hero.palette, triangulos: triangleCount(made.mesh), fondo: backdrop(made.name, made.mesh), tema: song.styleName, bpm: song.bpm, segundos: Math.round(audio.seconds * 10) / 10, picos: peaks(audio, 96), lugar: scene.world.name } };
}

// ---------------------------------------------------------------- entrada única

const MAKERS = { sprite: doSprite, modelo: doModel, imagen: doImage, musica: doMusic, efecto: doEffect, pack: doPack };
export const CREATES = Object.keys(MAKERS);
/** plan → { tipo, titulo, archivos, datos, vista (PNG), mini, suave }. `onProgress(0..1)` */
export function create(plan, { onProgress = null } = {}) {
  const fn = MAKERS[plan.tipo]; if (!fn) throw new Error(`No sé crear algo de tipo «${plan.tipo}»`); let last = 0; const tell = (v) => { if (onProgress && v > last + 0.004) { last = v; onProgress(Math.min(0.99, v)); } }; tell(0.01);
  const r = fn(plan, tell), title = plan.titulo || (plan.tipo === 'musica' ? songTitle(r.data, seedOf(plan)) : plan.tipo); if (r.bpmReal) plan = { ...plan, musica: { ...plan.musica, bpmReal: r.bpmReal } };
  return { tipo: plan.tipo, titulo: title, plan, archivos: r.files, datos: r.data, vista: png(asBitmap(r.view)), mini: r.mini, suave: !!r.smooth };
}
export const ESTILOS_IMAGEN = IMAGE_STYLES;

// Las canciones sin nombre reciben uno con gracia
const SONG_A = ['La vuelta de', 'El baile de', 'Un paseo con', 'La noche de', 'El sueño de', 'Carta para', 'El camino de', 'Lluvia sobre', 'La canción de', 'Tarde con', 'El secreto de', 'Un té con'], SONG_B = { terror: ['las sombras', 'la casa vacía', 'el espejo'], navidad: ['los renos', 'la primera nieve', 'los cascabeles'], espacio: ['las estrellas', 'Saturno', 'el último cohete'], oceano: ['las medusas', 'la marea', 'el coral'], jefe: ['el gigante', 'el último dragón', 'la tormenta'], epica: ['los valientes', 'el rey', 'las mil banderas'], lofi: ['el gato', 'la ventana', 'los lápices'], synthwave: ['los neones', 'la autopista', 'la ciudad violeta'], japonesa: ['los cerezos', 'el estanque', 'la luna'], desierto: ['las dunas', 'el oasis', 'la caravana'], granja: ['las gallinas', 'el molino', 'la cosecha'] }, SONG_C = ['el bichito naranja', 'los faroles', 'el viento', 'las mariposas', 'el tejado', 'la colina', 'los duendes', 'el tranvía', 'la abuela', 'los charcos', 'el faro', 'las cometas', 'el jardín', 'las hormigas'];
export function songTitle(d, seed) { const r = new Rng(`titulo:${d.estilo}:${seed}`), who = r.pick(r.chance(0.6) && SONG_B[d.estilo] ? SONG_B[d.estilo] : SONG_C); return `${r.pick(SONG_A)} ${who}`.replace(/\bde el\b/, 'del'); }
