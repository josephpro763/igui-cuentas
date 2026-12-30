// Pintor de escenas en pixel art: une fondo, terreno, sprites, agua, luces y clima.
import { Bitmap } from '../core/bitmap.js';
import { Rng } from '../core/rng.js';
import { clamp, RAD } from '../core/math.js';
import { ramp, mixHex, hexToLab, nearestIndex, PALETTES } from '../core/color.js';
import { renderSprite, fitView, detailFor, limitColors } from '../render/pixelize.js';
import { poseAt, resolveAnimation, ANIM_INFO, QUIETAS, MOMENTO, alSuelo } from '../sculpt/animate.js';
import { Brush, bay, rgb, paintSky, paintStars, paintNebula, paintSun, paintCloud, cloudTones, paintFar, paintRoom } from './backdrop.js';
import { GROUNDS, modelOf } from './world.js';
import { get } from '../library/catalog.js';

const hexOf = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const TAU = Math.PI * 2;

/** Devuelve un lienzo por fotograma. opciones: { frames, colors, palette, dither, onProgress } */
export function paintScene(w, { frames = 1, colors = 112, palette = null, onProgress = null } = {}) {
  const { W, H, f, horizon, eye, k, noise, def } = w, rng = new Rng(`pintura:${w.place}:${w.seed}`);
  // ---- luz del momento: tinte por hora y aire por distancia
  const fogC = rgb(w.fog), T = w.tint, cacheT = new Map();
  const tone = (hex, air = 0, own = 0) => { const key = hex + air.toFixed(2) + own; let v = cacheT.get(key); if (!v) { const c = rgb(hex); v = hexOf([0, 1, 2].map((i) => { const lit = Math.min(255, c[i] * (T[i] + (1 - T[i]) * own)); return lit + (fogC[i] - lit) * air * (own === 1 ? 0.6 : 1); })); cacheT.set(key, v); } return v; };
  const air = (d) => { const t = d / k; return clamp((1 - Math.exp(-Math.max(0, t - 6.5) * 0.026 * w.fogPower)) * 0.95, 0, 0.92); };

  // ---- fondo
  const base = new Bitmap(W, H), p = new Brush(base), Z = new Float32Array(W * H).fill(1e9), kind = new Uint8Array(W * H), GX = new Float32Array(W * H);
  const glows = []; let stars = [];
  if (w.room) {
    const Dw = Math.max(8.1 * k, w.D * 1.3); w.wallRow = Math.round(horizon + (f * eye) / Dw); paintRoom(p, w, tone, rng.fork('pared')); for (let y = w.wallRow; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, d = (f * eye) / (y + 0.5 - horizon); Z[o] = d; GX[o] = ((x + 0.5 - W / 2) / f) * d; kind[o] = 1; }
  } else {
    const rows = def.ground ? Math.min(H, horizon + 2) : H; paintSky(p, w, rows); for (let y = rows; y < H; y++) for (let x = 0; x < W; x++) p.px(x, y, fogC); const back = rng.fork('fondo');
    if (def.space) { paintNebula(p, w, rows, noise, w.place === 'luna' ? ['#2a2a6a', '#4a2a6a'] : ['#6a3fc0', '#2f7fd0']); stars = paintStars(p, w, rows, back, 1.5); } else if (w.hour.dark && !w.weather.mix && !def.cave && !def.under) stars = paintStars(p, w, rows, back, 0.8);
    if (!def.space && !def.cave && !def.under && !(w.weather.mix && w.weatherId !== 'nublado')) {
      const sx = W * (0.5 + w.side * (w.luna ? 0.16 : 0.27)), sy = horizon * (w.luna ? 0.4 : w.hour.at + 0.03), r = Math.max(5, Math.round(H * (w.hour.dark ? (w.luna ? 0.14 : 0.062) : ['atardecer', 'amanecer'].includes(w.hourId) ? 0.085 : 0.055))); paintSun(p, w, Math.round(sx), Math.round(sy), r, w.hour.sun || w.hour.moon, { moon: !w.hour.sun }); w.sunAt = [sx, sy];
    }
    const amount = def.space || def.cave || def.under ? 0 : (def.clouds || 1) * (w.weather.clouds ?? 1);
    for (let i = 0; i < Math.round((W / 72) * amount); i++) { const u = back.next(), y = horizon * (0.12 + 0.62 * u), far = 1 - u; paintCloud(p, back.range(0, W), y, (W * 0.05 + W * 0.17 * far) * back.range(0.7, 1.3), cloudTones(w, 0.12 + u * 0.4), back, w.side, horizon); }
    for (const layer of def.far || []) paintFar(p, w, layer, (c, a) => tone(c, clamp(a * (0.55 + 0.45 * Math.min(2, w.fogPower)), 0, 0.93)), back.fork(layer), noise);
    if (def.ground) paintGround(p, w, tone, air, Z, kind, GX, rng.fork('suelo'));
  }
  if (w.room) paintFloor(p, w, tone, Z, GX);
  onProgress?.(0.2);

  // Cada figura se esculpe una sola vez por escena, con el detalle del ejemplar que se ve más grande
  const need = new Map(), same = (it) => JSON.stringify([it.req, !!it.plain]);
  for (const it of w.items) { const px = (f * it.h) / it.d, X = W / 2 + (f * it.x) / it.d; if (X > -px * 1.5 && X < W + px * 1.5) need.set(same(it), Math.max(need.get(same(it)) || 0, px)); }
  const sculpted = (it) => { const px = need.get(same(it)) || 20; return modelOf(it.req, it.role === 'sujeto' ? detailFor(Math.min(190, px)) : clamp(0.3 + px / 340, 0.4, 0.82), it.plain); };

  // ---- sombras sobre el suelo
  const shade = rgb(w.hour.shade);
  for (const it of w.items) {
    const flat = it.afloat || (def.space && !def.ground) || ['nenufar', 'sol', 'luna', 'lunaLlena', 'planeta', 'tierra', 'nube', 'isla', 'montana'].includes(it.id); if (flat || it.d > 26 * k) continue;
    const m = sculpted(it), b = m.bounds, s = it.h / b.size[1], c = Math.abs(Math.cos(it.turn * RAD)), q = Math.abs(Math.sin(it.turn * RAD)), rx = Math.max(0.1 * k, (b.size[0] * c + b.size[2] * q) * s * 0.46) * (it.fly ? 0.7 : 1), rz = Math.max(0.08 * k, (b.size[2] * c + b.size[0] * q) * s * 0.4) * (it.fly ? 0.7 : 1), gy = w.room ? 0 : w.height(it.x, it.d), long = w.room ? 0.15 : w.hourId === 'dia' ? 0.35 : 0.7;
    if (it.y - gy > it.h * 1.6) continue; if (w.room && it.y > 0.3 * k) continue; const cx = it.x + w.shadowSide * rx * long, cz = it.d - rz * 0.12, y0 = Math.floor(horizon + (f * (eye - gy)) / (cz + rz * 1.2)) - 2, y1 = Math.ceil(horizon + (f * (eye - gy)) / Math.max(0.3, cz - rz * 1.2)) + 3, x0 = Math.floor(W / 2 + (f * (cx - rx * 1.6)) / it.d) - 2, x1 = Math.ceil(W / 2 + (f * (cx + rx * 1.6)) / it.d) + 2;
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { const o = y * W + x; if (!kind[o] || kind[o] === 3 || kind[o] === 4) continue; const u = (GX[o] - cx) / (rx * (1 + long * 0.6)), v = (Z[o] - cz) / rz, r = u * u + v * v; if (r < 1.15 && (r < 0.82 || bay(x, y) > (r - 0.82) * 3)) p.mix(x, y, shade, w.dark ? 0.42 : 0.36); }
  }

  // ---- hierbas, piedrecitas y flores del suelo
  const tufts = w.room || !def.ground ? [] : sprinkle(w, tone, air, rng.fork('matas'));

  // ---- sprites
  const list = w.items.map((it, i) => ({ it, i })), lightX = w.side > 0 ? 0.55 : -0.55, sprites = []; let done = 0;
  const animated = frames > 1;
  for (const { it } of list) {
    const px = (f * it.h) / it.d, X = W / 2 + (f * it.x) / it.d, Y = horizon + (f * (eye - it.y)) / it.d; done++;
    if (px < 2.4 || X < -px * 1.5 || X > W + px * 1.5) { sprites.push(null); continue; }
    const m = sculpted(it), s = px / m.bounds.size[1], look = Math.atan2(eye - it.y - it.h * 0.5, it.d) / RAD, pitch = clamp(look + (it.role === 'sujeto' && !w.room ? 3 : 1), -14, 24), yaw = it.turn - Math.atan2(it.x, it.d) / RAD, b = m.bounds.size, cy = Math.abs(Math.cos(yaw * RAD)), sy = Math.abs(Math.sin(yaw * RAD));
    const name = it.action ? resolveAnimation(m.rig, it.action) : animated && it.role === 'sujeto' ? resolveAnimation(m.rig, it.fly && ['ave', 'bipedo', 'cuadrupedo', 'flotante'].includes(m.rig) ? 'fly' : it.fly && m.rig === 'pez' ? 'swim' : 'idle') : animated && it.fly && it.role === 'decorado' && m.rig !== 'objeto' ? resolveAnimation(m.rig, m.rig === 'pez' ? 'swim' : 'fly') : null, turns = name && animated ? Math.max(1, Math.round((frames * 100) / ((ANIM_INFO[name]?.frames || 8) * (ANIM_INFO[name]?.ms || 90)))) : 1;
    const clip = {}; const phases = !name ? [null] : animated ? Array.from({ length: frames }, (_, j) => ((j / frames) * turns + it.phase) % 1) : [it.role === 'sujeto' && (it.action || 'idle') === 'idle' ? 0.12 + it.phase : MOMENTO[name] ?? 0.2], grow = name ? 1.5 : 1.06, bw = Math.ceil((b[0] * cy + b[2] * sy) * s * grow) + 8, bh = Math.ceil((b[1] * Math.cos(pitch * RAD) + (b[2] * cy + b[0] * sy) * Math.abs(Math.sin(pitch * RAD))) * s * grow) + 8, poses = phases.map((t) => { if (!name) return null; const q = poseAt(m.rig, name, t); if (!QUIETAS.has(name) || it.fly) return q; const r = q.root?.t || [0, 0, 0]; return { ...q, root: { ...q.root, t: [r[0], r[1] + alSuelo(m, q), r[2]] } }; });
    const whole = fitView(m, [null], { yaw, pitch, width: bw, height: bh, scale: s }), a = air(it.d), own = w.dark || def.cave || w.room;
    // Solo se dibuja el trozo que cae dentro del cuadro
    clip.x = clamp(whole.ox - Math.round(X) - 3, 0, bw - 1); clip.y = clamp(whole.oy - Math.round(Y) - 3, 0, bh - 1); clip.w = clamp(W + 6 + whole.ox - Math.round(X), 1, bw) - clip.x; clip.h = clamp(H + 6 + whole.oy - Math.round(Y), 1, bh) - clip.y; if (clip.w < 2 || clip.h < 2) { sprites.push(null); continue; }
    const fit = { ...whole, ox: whole.ox - clip.x, oy: whole.oy - clip.y };
    const shots = poses.map((pose) => { const r = renderSprite(m, { pose, width: clip.w, height: clip.h, fit, light: [lightX, 0.75, 0.6], outline: px < 14 ? 'none' : 'color', rim: it.role === 'sujeto', ss: it.role === 'sujeto' ? (px > 120 ? 2 : px > 60 ? 3 : px < 26 ? 5 : 4) : px > 64 ? 2 : px > 26 ? 3 : 4, data: true }); return dress(r, m, tone, a, own, it.role === 'sujeto' && (w.dark || def.cave || w.room) ? 0.34 : 0); });
    sprites.push({ shots, ox: fit.ox, oy: fit.oy, X: Math.round(X), Y: Math.round(Y), d: it.d, it, px, bw, bh, sway: /arbol|pino|palmera|sauce|cerezo|roble|abedul|flor|girasol|hierba|helecho|tulipan|lavanda|margarita|rosa|manzano|naranjo|coral|piruleta/i.test(it.id) && !it.afloat ? clamp(px / 45, 0.5, 1.8) : 0 });
    if (w.dark || def.cave || w.room?.torches || it.id === 'hoguera' || def.lava) for (const g of lamps(shots[0], m, fit, it, px)) glows.push({ ...g, x: g.x + Math.round(X) - fit.ox, y: g.y + Math.round(Y) - fit.oy, d: it.d, soft: /farola|antorcha|hoguera|vela|lampara|chimenea/.test(it.id) ? 0.9 : get(it.id).category === 'lugar' ? 0.36 : 0.6 });
    onProgress?.(0.2 + 0.65 * (done / list.length));
  }
  if (w.room?.torches) for (const u of [-0.42, 0.42]) torch(p, glows, W / 2 + u * W, w.wallRow * 0.42, H / 180);
  if (w.shelfRow) shelf(p, w, tone, rng);
  if (def.lava) for (let i = 0; i < 26; i++) { const o = rng.int(0, W * H - 1); if (kind[o] === 4) glows.push({ x: o % W, y: Math.floor(o / W), r: 16, c: rgb('#ff7a2f'), d: 1e8, soft: 0.5 }); }

  // ---- montaje de cada fotograma
  const order = [...sprites.filter(Boolean).map((s) => ({ d: s.d, s })), ...tufts.map((t) => ({ d: t.d, t }))].sort((a, b) => b.d - a.d), out = [], drops = weather(w, rng.fork('clima')), water = kind.includes(3), sky0 = base.clone();
  for (let n = 0; n < frames; n++) {
    const bmp = base.clone(), q = new Brush(bmp), t = n / frames, Zf = Z.slice();
    if (stars.length && animated) for (const [x, y, c, ph] of stars) if (kind[y * W + x] === 0 && bmp.data[(y * W + x) * 4] === c[0] && Math.sin(TAU * (t + ph)) > 0.72) q.mix(x, y, rgb(w.sky[0]), 0.6);
    if (water) paintWater(q, w, tone, sky0, Z, kind, GX, t);
    for (const { s, t: tuft } of order) { if (tuft) drawTuft(q, tuft, W, Zf); else drawSprite(q, s, s.shots[s.shots.length > 1 ? n % s.shots.length : 0], W, H, Zf, kind, animated ? t : 0, w); }
    if (def.rays && !w.hour.dark && w.weatherId === 'despejado') rays(q, w, t); if (def.mist || w.weatherId === 'niebla') mist(q, w, noise, t);
    if (glows.length) shine(q, glows, (g) => (animated ? 1 + 0.07 * Math.sin(TAU * (t * 2 + g.x)) : 1)); if (w.room?.spots) spots(q, w); if (w.room && w.windowAt && !w.hour.dark && !w.room.space) beam(q, w);
    drops(q, t); if (w.weather.bolt && (!animated || n === 0 || n === 2)) bolt(q, w, new Rng('rayo' + w.seed)); vignette(q, w); out.push(bmp);
  }
  if (palette) for (const b of out) retro(b, palette); else limitColors(out, colors);
  onProgress?.(1);
  return out;
}

// Colorea un sprite con la luz de la escena; lo que brilla conserva su color de noche
function dress({ bmp, key }, m, tone, air, own, star = 0) {
  const d = bmp.data, a = Math.round(air * 14) / 14, lit = [];
  for (let o = 0; o < key.length; o++) {
    const i = o * 4; if (!d[i + 3]) continue; const mat = key[o] >= 0 ? m.materials[key[o] >> 1] : null, on = mat && mat.emit + (key[o] & 1 ? mat.emit2 : 0) > 0.5, c = rgb(tone(hexOf([d[i], d[i + 1], d[i + 2]]), a, on && own ? 1 : star)); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; if (on) lit.push(o, c[0], c[1], c[2]);
  }
  return { bmp, lit };
}
// Focos de luz de un sprite: el centro de sus zonas encendidas
function lamps(shot, m, fit, it, px) {
  const { lit, bmp } = shot, n = lit.length / 4; if (n < 2) return []; const cells = new Map(), size = Math.max(6, px * 0.3);
  for (let i = 0; i < lit.length; i += 4) { const x = lit[i] % bmp.width, y = Math.floor(lit[i] / bmp.width), k = `${Math.floor(x / size)},${Math.floor(y / size)}`, c = cells.get(k) || [0, 0, 0, 0, 0, 0]; c[0] += x; c[1] += y; c[2] += lit[i + 1]; c[3] += lit[i + 2]; c[4] += lit[i + 3]; c[5]++; cells.set(k, c); }
  const fire = /farola|antorcha|hoguera|vela|lampara|chimenea/.test(it.id); // lo que alumbra de verdad llega más lejos
  return [...cells.values()].filter((c) => c[5] >= 2).sort((a, b) => b[5] - a[5]).slice(0, 5).map((c) => ({ x: c[0] / c[5], y: c[1] / c[5], c: [c[2] / c[5], c[3] / c[5], c[4] / c[5]], r: fire ? clamp(Math.sqrt(c[5]) * 5 + px * 0.12, 9, 52) : clamp(Math.sqrt(c[5]) * 2.6 + px * 0.06, 5, 30) }));
}

function drawSprite(q, s, shot, W, H, Z, kind, t, w) {
  const { bmp } = shot, d = bmp.data, x0 = s.X - s.ox, y0 = s.Y - s.oy, eps = s.d * 0.004 + 0.02;
  if (kind.includes(3) && s.d > w.D * 0.7) for (let j = 0; j < Math.min(s.oy, s.px * 0.9); j++) { // reflejo en el agua
    const y = s.Y + j; if (y < 0 || y >= H) continue; const wob = Math.round(Math.sin(j * 0.75 + t * TAU) * Math.min(1.6, 0.4 + j * 0.04)); for (let i = 0; i < bmp.width; i++) { const a = ((s.oy - 1 - j) * bmp.width + i) * 4, x = x0 + i + wob; if (x < 0 || x >= W || a < 0 || !d[a + 3] || kind[y * W + x] !== 3 || Z[y * W + x] > s.d + 1.5) continue; if ((j + (i >> 2)) % 5 === 4) continue; q.mix(x, y, [d[a], d[a + 1], d[a + 2]], 0.46 - 0.2 * (j / Math.max(1, s.oy))); }
  }
  for (let j = 0; j < bmp.height; j++) {
    const y = y0 + j; if (y < 0 || y >= H) continue; const off = s.sway && t !== undefined ? Math.round(s.sway * clamp((s.oy - j) / Math.max(1, s.oy)) ** 1.6 * Math.sin(TAU * (t + s.it.phase))) * (t || s.sway ? 1 : 0) : 0, shift = t ? off : off && t === 0 ? off : 0;
    for (let i = 0; i < bmp.width; i++) { const a = (j * bmp.width + i) * 4; if (!d[a + 3]) continue; const x = x0 + i + shift; if (x < 0 || x >= W) continue; const o = y * W + x; if (Z[o] < s.d - eps && kind[o] && !(y >= s.Y - 1)) continue; if (s.it.afloat && y > s.Y && kind[o] === 3 && j > s.oy) continue; const b = o * 4; q.d[b] = d[a]; q.d[b + 1] = d[a + 1]; q.d[b + 2] = d[a + 2]; q.d[b + 3] = 255; Z[o] = Math.min(Z[o], s.d); }
  }
}

// ---------------------------------------------------------------- suelo

export function shadeOf(kindName, u, t, px, noise, side) {
  // u, t: coordenadas del mundo normalizadas; px: tamaño de un píxel en esas unidades. Devuelve tono 0..1
  const fine = clamp(1 - px * 5), mid = clamp(1 - px * 1.6);
  switch (kindName) {
    case 'prado': return 0.54 + 0.2 * noise.fbm2(u * 0.4, t * 0.3, 3) + 0.13 * noise.n2(u * 0.13 + 4, t * 0.1) + 0.11 * fine * noise.n2(u * 4.2, t * 3);
    case 'dunas': return 0.6 + 0.17 * noise.fbm2(u * 0.28, t * 0.22, 3) + 0.075 * mid * Math.sin(t * 5.2 + 2.6 * noise.n2(u * 0.55, t * 0.4) + u * 0.8);
    case 'nieve': return 0.78 + 0.17 * noise.fbm2(u * 0.26, t * 0.24, 3) + 0.04 * fine * noise.n2(u * 5, t * 4);
    case 'nube': { const c = noise.worley2(u * 0.5, t * 0.62); return 0.92 - 0.42 * c[0] + 0.1 * noise.n2(u, t); }
    case 'tierra': return 0.5 + 0.2 * noise.fbm2(u * 0.9, t * 0.8, 3) + 0.14 * fine * noise.n2(u * 7, t * 6);
    case 'roca': { const c = noise.worley2(u * 0.75, t * 0.75); return 0.46 + 0.22 * (c[2] - 0.5) + 0.13 * noise.fbm2(u * 1.4, t * 1.2, 2) - (c[1] - c[0] < 0.07 + px * 0.5 ? 0.24 * mid : 0); }
    case 'liso': return 0.46 + 0.07 * noise.fbm2(u * 0.8, t * 0.7, 2) + 0.05 * fine * noise.n2(u * 12, t * 11);
    case 'adoquin': { const c = noise.worley2(u * 2.3, t * 2.3); return 0.56 + 0.2 * (c[2] - 0.5) - (c[1] - c[0] < 0.12 + px ? 0.3 * mid : 0); }
    case 'baldosas': { const a = u * 1.15, b = t * 1.15, e = px * 1.15; return 0.6 + 0.07 * (((Math.floor(a) * 37 + Math.floor(b) * 91) % 5) / 5 - 0.5) + 0.06 * noise.n2(u * 0.6, t * 0.6) - (a - Math.floor(a) < e || b - Math.floor(b) < e * 2.2 ? 0.2 * mid : 0); }
    case 'losas': { const b = t * 0.95, r = Math.floor(b), a = u * 0.8 + (r & 1) * 0.5, e = px * 0.9; return 0.5 + 0.13 * (((Math.floor(a) * 53 + r * 31) % 7) / 7 - 0.5) - (a - Math.floor(a) < e || b - r < e * 2 ? 0.24 : 0) + 0.05 * noise.n2(u * 2, t * 2); }
    case 'rastrillo': return 0.66 + 0.08 * mid * Math.sin(u * 13 + 1.5 * noise.n2(u, t * 0.5)) + 0.06 * noise.n2(u * 0.6, t * 0.5);
    case 'tablas': { const a = u * 1.7, i = Math.floor(a), e = px * 1.7, cut = t * 0.42 + ((i * 0.37) % 1); return 0.55 + 0.17 * (((i * 71) % 9) / 9 - 0.5) + 0.05 * noise.n2(u * 9, t * 0.9) - (a - i < e ? 0.26 : 0) - (cut - Math.floor(cut) < px * 1.2 ? 0.2 : 0); }
    default: return 0.55 + side * 0;
  }
}

function paintGround(p, w, tone, air, Z, kind, GX, rng) {
  const { W, H, f, horizon, eye, k, noise, def } = w, near = (f * eye) / Math.max(1, H - horizon) * 0.72, far = (def.sea !== undefined ? 420 : 130) * k, G = GROUNDS[def.ground], P = def.path && GROUNDS[def.path], R = def.road && GROUNDS[def.road], N = 7;
  const make = (hex) => { const r = ramp(hex, N, { contrast: 0.85 }); return Array.from({ length: 13 }, (_, a) => r.map((c) => rgb(tone(c, a / 14)))); }, main = make(G.hex), alt = G.alt ? make(G.alt) : null, path = P && make(P.hex), road = R && make(R.hex), hot = ['#7a1f1a', '#d8401f', '#ff7a1f', '#ffc23f', '#fff0a0'].map(rgb), line = make('#f2ead0'), shoreC = make('#d9c08a'), wetC = make('#6f5a44');
  const list = []; for (let d = near; d < far; d *= d < 60 * k ? 1.02 : 1.07) list.push(d);
  for (let x = 0; x < W; x++) {
    let top = H, pd = near * 0.98, ph = null;
    for (const d of list) {
      const X = ((x + 0.5 - W / 2) / f) * d, h = w.height(X, d), wet = w.water !== null && h < w.water, y = horizon + (f * (eye - (wet ? w.water : h))) / d, yi = Math.max(0, Math.ceil(y - 0.5));
      if (yi < top) for (let r = top - 1; r >= yi; r--) {
        const o = r * W + x, q = (top - r - 0.5) / (top - yi || 1), dd = pd + (d - pd) * clamp(q), xx = ((x + 0.5 - W / 2) / f) * dd, u = xx / k, t = dd / k, px = t / f; Z[o] = dd; GX[o] = xx; if (wet) { kind[o] = 3; p.px(x, r, [60, 120, 180]); continue; }
        const a = Math.round(air(dd) * 14), lava = w.lavaAt?.(xx, dd); if (lava) { kind[o] = 4; const v = noise.fbm2(u * 1.6, t * 1.3, 3) + 0.42; p.px(x, r, hot[clamp(Math.floor(v * 4.4 + (bay(x, r) - 0.5) * 0.7), 0, 4)]); continue; }
        let set = main, s = G.kind; kind[o] = 1; const slope = ph === null ? 0 : (h - w.height(X + w.side * 0.35 * k, d)) / (0.35 * k); let v;
        if (R && Math.abs(xx) < w.roadHalf) { kind[o] = 2; set = road; s = R.kind; const m = Math.abs(xx) / w.roadHalf; if (m > 0.93 || (Math.abs(xx) < 0.07 * k && t % 2.4 < 1.35)) { set = line; } } else if (P && Math.abs(xx - w.pathAt(dd)) < w.pathHalf * (0.86 + 0.3 * noise.n2(t * 0.9, xx > w.pathAt(dd) ? 3 : 8)) * (t > 26 ? Math.max(0, 1 - (t - 26) / 20) : 1)) { kind[o] = 2; set = path; s = P.kind; } else if (w.water !== null && h < w.water + 0.07 * k) { set = G.kind === 'dunas' ? (h < w.water + 0.06 * k ? wetC : main) : shoreC; if (G.kind === 'dunas') s = 'dunas'; }
        v = shadeOf(s, u, t, px, noise, w.side) + clamp(slope * 0.42, -0.24, 0.24); if (R && kind[o] === 1 && Math.abs(xx) < w.roadHalf * 1.09) v = 0.86;
        if (G.craters && kind[o] === 1) { const c = noise.worley2(u * 0.42 * G.craters, t * 0.42 * G.craters); if (c[2] > 0.35 && c[0] < 0.33) v += c[0] > 0.26 ? 0.2 : -0.2 + c[0] * 0.3; }
        if (G.kind === 'ajedrez') { set = (Math.floor(u * 1.1) + Math.floor(t * 1.1)) & 1 ? main : alt; v = 0.58 + 0.06 * noise.n2(u, t); }
        if (def.leaf && G.litter && noise.n2(u * 6, t * 5) > 0.62) { p.px(x, r, rgb(tone(G.litter[Math.floor((noise.n2(u * 9, t * 7) + 1) * 1.49)], a / 14))); continue; }
        p.px(x, r, set[Math.min(12, a)][clamp(Math.floor(v * N + (bay(x, r) - 0.5) * 0.62), 0, N - 1)]);
      }
      if (yi < top) top = yi; pd = d; ph = h; if (top <= 0) break;
    }
  }
  if (def.wet) for (let y = horizon + 1; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (!kind[o]) continue; const sy = 2 * horizon - y - 6, b = (Math.max(0, sy + Math.round(noise.n2(x * 0.2, y * 0.5) * 2)) * W + x) * 4; if (noise.fbm2(GX[o] * 0.5, Z[o] * 0.4, 2) > -0.12) p.mix(x, y, [p.d[b], p.d[b + 1], p.d[b + 2]], 0.42); }
  void rng;
}

function paintFloor(p, w, tone, Z, GX) {
  const { W, H, k, noise, room } = w, G = GROUNDS[room.floor], N = 7, main = ramp(G.hex, N, { contrast: 0.8 }).map((c) => rgb(tone(c, 0))), alt = G.alt && ramp(G.alt, N, { contrast: 0.8 }).map((c) => rgb(tone(c, 0))), rug = (room.rug || room.carpet) && ramp(room.rug || room.carpet, 5).map((c) => rgb(tone(c, 0))), trim = rgb(tone('#f6e3b0', 0));
  for (let y = w.wallRow; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, u = GX[o] / k, t = Z[o] / k; let v = shadeOf(G.kind, u, t, t / w.f, noise, w.side), set = main; if (G.kind === 'ajedrez') { set = (Math.floor(u * 1.15) + Math.floor(t * 1.15)) & 1 ? main : alt; v = 0.62; }
    v -= 0.2 * clamp(1 - (y - w.wallRow) / (H * 0.07)); v += 0.06 * clamp((y - w.wallRow) / (H - w.wallRow)) - 0.1 * Math.abs(x / W - 0.5);
    if (rug) { const D = w.D / k, e = room.carpet ? Math.max(Math.abs(u) / 1.25, 0) : Math.hypot(u / 2.7, (t - D) / 1.25); if (e < 1) { p.px(x, y, e > 0.9 || (e > 0.72 && e < 0.78) ? trim : rug[clamp(Math.floor(2.2 + 0.8 * noise.n2(u * 5, t * 5) + (bay(x, y) - 0.5)), 0, 4)]); continue; } }
    p.px(x, y, set[clamp(Math.floor(v * N + (bay(x, y) - 0.5) * 0.5), 0, N - 1)]);
  }
}

function paintWater(q, w, tone, base, Z, kind, GX, t) {
  const { W, H, horizon, k, noise } = w, tint = rgb(tone(w.place === 'pantano' ? '#4a7a5a' : '#2f7fc4', 0)), deep = rgb(tone(w.place === 'pantano' ? '#2f5238' : '#17508f', 0)), foam = rgb(tone('#ffffff', 0.05)), glint = rgb(tone(w.hourId === 'atardecer' ? '#ffd9a0' : w.hour.dark ? '#a8bcf0' : '#dff4ff', 0, w.hour.dark ? 1 : 0));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x; if (kind[o] !== 3) continue; const d = Z[o] / k, u = GX[o] / k, wob = Math.round(noise.n2(u * 1.4, d * 2.2 + Math.sin(TAU * t) * 0.35) * clamp(5 / d, 0.4, 2.6)), sy = clamp(Math.round(2 * horizon - y - 1), 0, horizon), b = (sy * W + clamp(x + wob, 0, W - 1)) * 4, r = [base.data[b], base.data[b + 1], base.data[b + 2]], near = clamp((y - horizon) / (H - horizon)), mixK = clamp(0.34 + near * 0.5);
    const c = [0, 1, 2].map((i) => r[i] * (1 - mixK) + (tint[i] * (1 - near * 0.55) + deep[i] * near * 0.55) * mixK), wave = Math.sin(d * 3.1 + 3 * noise.n2(u * 0.45, d * 0.35) + Math.sin(TAU * t) * 0.9) + 0.5 * noise.n2(u * 2.2 + Math.cos(TAU * t) * 0.3, d * 1.7); q.px(x, y, c);
    if (wave > 1.08 + 0.12 * bay(x, y)) q.mix(x, y, glint, 0.42); else if (wave < -1.12) q.mix(x, y, deep, 0.3);
    if (w.sunAt && w.weatherId === 'despejado' && Math.abs(x - w.sunAt[0]) < 5 + (y - horizon) * 0.16 && noise.n2(x * 0.24, y * 0.9 + Math.sin(TAU * t) * 1.2) > 0.16) q.mix(x, y, glint, 0.6);
    const h = w.height(GX[o], Z[o]) - w.water; if (h > -0.05 * k * (1 + 0.35 * Math.sin(TAU * t + u)) && noise.n2(u * 3, d * 2) > -0.35) q.mix(x, y, foam, 0.75);
  }
}

// Matas, piedras y brillos repartidos por el suelo
function sprinkle(w, tone, air, rng) {
  const { W, H, f, horizon, eye, k, def } = w, G = GROUNDS[def.ground], out = [], cs = ramp(G.hex, 7, { contrast: 1 }), petals = ['#ffffff', '#ffe27a', '#ff9ac0', '#c9a0ff', '#ff7a6a'];
  for (let d = Math.max(1.4 * k, (f * eye) / (H - horizon) * 0.9); d < 24 * k; d *= 1.055) {
    const n = Math.round((W / 20) * (G.tuft ?? 0.35)); for (let i = 0; i < n; i++) {
      const x = rng.range(-1.06, 1.06) * w.half(d), dd = d * rng.range(0.98, 1.03); if (w.wet(x, dd) || w.lavaAt?.(x, dd) || (w.pathHalf && Math.abs(x - w.pathAt(dd)) < w.pathHalf * 0.95) || (w.roadHalf && Math.abs(x) < w.roadHalf * 1.1)) continue;
      const s = (f * 0.13 * k * rng.range(0.7, 1.35)) / dd, X = Math.round(W / 2 + (f * x) / dd), Y = Math.round(horizon + (f * (eye - w.height(x, dd))) / dd), a = Math.round(air(dd) * 14) / 14, light = rng.chance(0.5), pick = (j) => rgb(tone(cs[j], a));
      if (G.tuft) out.push({ d: dd, X, Y, s, kind: rng.chance(0.055) && G.hex !== '#4f9446' && def.hills !== undefined && w.place !== 'pantano' && w.place !== 'cementerio' ? 'flor' : 'mata', a: pick(light ? 5 : 1), b: pick(light ? 4 : 2), c: rgb(tone(rng.pick(petals), a)), lean: rng.range(-0.5, 0.5) });
      else if (rng.chance(0.42)) out.push({ d: dd, X, Y, s: s * 0.7, kind: G.sprinkles ? 'confite' : 'piedra', a: pick(5), b: pick(2), c: rgb(tone(rng.pick(['#ff5f8a', '#5fc8ff', '#ffe04a', '#8aea6a', '#b07aff']), a)), lean: rng.range(-1, 1) });
    }
  }
  return out;
}
function drawTuft(q, t, W, Z) {
  const h = Math.max(1, Math.round(t.s)), put = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < q.H && Z[y * W + x] >= t.d - 0.6) q.px(x, y, c); };
  if (t.kind === 'piedra') { const r = Math.max(1, Math.round(h * 0.5)); for (let i = -r; i <= r; i++) { put(t.X + i, t.Y, t.b); if (Math.abs(i) < r) put(t.X + i, t.Y - 1, t.a); } return; }
  if (t.kind === 'confite') { const n = Math.max(1, Math.round(h * 0.6)); for (let i = 0; i < n; i++) put(t.X + i, t.Y + Math.round(i * t.lean * 0.7), t.c); return; }
  for (let j = 0; j < h; j++) { put(t.X + Math.round(t.lean * j * 0.35), t.Y - j, t.kind === 'flor' ? t.b : t.a); if (h > 2 && t.kind === 'mata') { if (j < h * 0.75) { put(t.X - 1 - Math.round(j * 0.55), t.Y - j, t.b); put(t.X + 1 + Math.round(j * 0.55), t.Y - j, t.b); } if (h > 6 && j < h * 0.5) { put(t.X - 2 - Math.round(j * 0.9), t.Y - j, t.a); put(t.X + 2 + Math.round(j * 0.9), t.Y - j, t.a); } } }
  if (t.kind === 'flor') { const x = t.X + Math.round(t.lean * h * 0.35), y = t.Y - h; put(x, y, t.c); if (h > 2) { put(x - 1, y, t.c); put(x + 1, y, t.c); put(x, y - 1, t.c); put(x, y + 1, t.c); put(x, y, [255, 214, 80]); } }
}

// ---------------------------------------------------------------- luces y ambiente

// Todas las luces se funden en un solo mapa: varias juntas no queman la imagen
function shine(q, glows, pulse) {
  const { W, H } = q, map = new Float32Array(W * H * 3);
  for (const g of glows) {
    const R = g.r * 1.7 * pulse(g), soft = g.soft || 0.85; for (let y = Math.max(0, Math.floor(g.y - R)); y <= Math.min(H - 1, g.y + R); y++) for (let x = Math.max(0, Math.floor(g.x - R)); x <= Math.min(W - 1, g.x + R); x++) {
      const t = 1 - Math.hypot(x - g.x, (y - g.y) * 1.05) / R; if (t <= 0) continue; const s = Math.floor(t * t * 4.4 + bay(x, y) * 0.9) / 4.4; if (s <= 0) continue; const a = Math.min(0.55, s * 0.6) * soft, o = (y * W + x) * 3; for (let k = 0; k < 3; k++) { const v = g.c[k] * a; map[o + k] = Math.max(map[o + k], v) + Math.min(map[o + k], v) * 0.22; }
    }
  }
  for (let o = 0; o < W * H; o++) for (let k = 0; k < 3; k++) { const v = Math.min(190, map[o * 3 + k]); if (v) q.d[o * 4 + k] = 255 - ((255 - q.d[o * 4 + k]) * (255 - v)) / 255; }
}
function rays(q, w, t) {
  const { W, H } = w, dir = -w.side, under = w.def.under, c = rgb(under ? '#a8f0ff' : '#fff2b8'), n = under ? 5 : 4; for (let i = 0; i < n; i++) { const x0 = W * ((i + 0.5) / n) + (w.side > 0 ? W * 0.12 : -W * 0.12), wide = W * (0.022 + 0.02 * ((i * 7) % 3)), k = 0.13 + 0.05 * Math.sin(TAU * t + i * 1.7); for (let y = 0; y < H * 0.86; y++) { const mid = x0 + dir * y * 0.42, half = wide * (1 + y * 0.008), fade = 1 - y / (H * 0.86); for (let x = Math.floor(mid - half); x <= mid + half; x++) { const a = k * fade * 1.7; if (bay(x, y) < a * 3) q.add(x, y, c, 0.16); } } }
}
function mist(q, w, noise, t) { const c = rgb(w.fog === '#22336e' ? '#5a6ea8' : mixHex(w.fog, '#ffffff', 0.25)), k = w.weatherId === 'niebla' ? 1.25 : 0.8; for (let y = Math.floor(w.horizon * 0.8); y < w.H; y++) for (let x = 0; x < w.W; x++) { const v = noise.fbm2(x * 0.012 + Math.sin(TAU * t) * 0.12, y * 0.05, 3) + 0.24 - Math.abs(y - w.horizon * 1.25) / (w.H * 0.42), i = Math.floor(clamp(v * k) * 4 + bay(x, y) * 0.95); if (i > 0) q.mix(x, y, c, Math.min(0.5, i * 0.13)); } }
function vignette(q, w) { const { W, H } = w, k = w.dark || w.room ? 0.34 : 0.2, c = rgb(w.dark ? '#05061a' : '#1f1a44'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = Math.hypot((x / W - 0.5) * 1.5, (y / H - 0.5) * 1.35), i = Math.floor(clamp((r - 0.6) * 2.2) * 3 + bay(x, y) * 0.95); if (i > 0) q.mix(x, y, c, (i * k) / 3); } }
function beam(q, w) { const { x, y, a, b } = w.windowAt, c = rgb(w.hourId === 'dia' ? '#fff3c8' : '#ffc890'), dir = -w.side; for (let v = 0; v < w.H - y; v++) { const Y = y + v, mid = x + dir * v * 0.62, half = a * 0.42 + v * 0.1; for (let X = Math.floor(mid - half); X <= mid + half; X++) { const s = v > b * 0.4 ? 0.34 - (v / w.H) * 0.22 : 0; if (bay(X, Y) < s) q.add(X, Y, c, 0.2); } } }
function spots(q, w) { const n = w.room.spots, colors = ['#ff9ad0', '#fff0b0', '#8ad8ff', '#b8ff9a']; for (let i = 0; i < n; i++) { const x0 = w.W * ((i + 0.5) / n), tx = w.W * (0.5 + (i - (n - 1) / 2) * 0.12), c = rgb(colors[i % 4]); for (let y = 0; y < w.H * 0.92; y++) { const u = y / (w.H * 0.9), mid = x0 + (tx - x0) * u, half = 2 + u * w.W * 0.075; for (let x = Math.floor(mid - half); x <= mid + half; x++) if (bay(x, y) < 0.42 - 0.2 * u) q.add(x, y, c, 0.24); } } }
function torch(p, glows, x, y, s) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < 12 * s; j++) for (let i = -1; i <= 1; i++) p.px(x + i, y + j, rgb(i < 0 ? '#a8703f' : '#6a4228')); for (let i = -3; i <= 3; i++) p.px(x + i, y, rgb('#4a4660')); const flame = ['#ffb02f', '#ffe27a', '#ff6a2f'].map(rgb); for (let j = 0; j < 10 * s; j++) { const h = Math.round((1 - j / (10 * s)) * 3.4 * s * Math.sin(Math.min(1, (10 * s - j) / 3) * 1.57)); for (let i = -h; i <= h; i++) p.px(x + i, y - 1 - j, flame[Math.abs(i) < h * 0.45 && j < 6 * s ? 1 : Math.abs(i) < h ? 0 : 2]); } glows.push({ x, y: y - 4 * s, r: 34 * s, c: rgb('#ffa040'), d: 1e8 }); }
function bolt(q, w, rng) { let x = w.W * rng.range(0.2, 0.8), y = 0; const c = rgb('#f4f0ff'), halo = rgb('#a9b4ff'); while (y < w.horizon) { const nx = x + rng.range(-4, 4); for (let i = 0; i < 4; i++) { const X = x + ((nx - x) * i) / 4; q.mix(X - 1, y + i, halo, 0.6); q.mix(X + 1, y + i, halo, 0.6); q.px(X, y + i, c); } x = nx; y += 4; } for (let j = 0; j < w.horizon; j++) for (let i = 0; i < w.W; i++) if (bay(i, j) < 0.3) q.add(i, j, halo, 0.12); }
function shelf(p, w, tone, rng) {
  const items = w.room.shelf, y = w.shelfRow, c = ramp('#9a6a42', 4).map((h) => rgb(tone(h, 0))), x0 = Math.round(w.W * (w.room.window > 0 ? 0.13 : 0.66)), a = Math.round(w.W * 0.21), s = Math.round(w.H * 0.1);
  for (let i = -2; i < a + 2; i++) for (let j = 0; j < 4; j++) p.px(x0 + i, y + j, c[j === 0 ? 3 : j === 3 ? 0 : 1]);
  items.forEach((id, i) => { const m = modelOf({ id }, 0.45), r = renderSprite(m, { width: s, height: s, yaw: 20, pitch: 6, data: true }), { bmp } = dress(r, m, tone, 0, true), b = bmp.bounds(); if (!b) return; for (let v = 0; v < b.h; v++) for (let u = 0; u < b.w; u++) { const o = ((b.y + v) * s + b.x + u) * 4; if (bmp.data[o + 3]) p.px(x0 + Math.round((a / items.length) * (i + 0.5)) - Math.floor(b.w / 2) + u, y - b.h + v, [bmp.data[o], bmp.data[o + 1], bmp.data[o + 2]]); } }); void rng;
}

// Partículas y clima: cada una recorre un bucle cerrado, así el GIF no da saltos
function weather(w, rng) {
  const { W, H, life, side } = w, many = (n) => Math.round((n * W * H) / 57600), list = (n, fn) => Array.from({ length: many(n) }, fn), wrap = (v, m) => ((v % m) + m) % m, dot = (q, x, y, c, a = 1) => (a === 1 ? q.px(x, y, c) : q.mix(x, y, c, a));
  switch (life) {
    case 'lluvia': case 'lluviafina': { const fine = life === 'lluviafina', c = rgb(w.dark ? '#8fa8e0' : '#dcebf8'), l = list(fine ? 90 : 190, () => [rng.range(0, W), rng.range(0, H), rng.int(4, 8), rng.int(2, 4)]); return (q, t) => { for (const [x, y, n, v] of l) { const Y = wrap(y + t * v * H, H), X = wrap(x + side * -(Y * 0.22), W); for (let i = 0; i < n; i++) dot(q, X - side * -i * 0.22, Y - i, c, fine ? 0.35 : 0.5); if (Y > H * 0.7 && (n & 1)) { dot(q, X - 1, Y + 1, c, 0.4); dot(q, X + 1, Y + 1, c, 0.4); } } }; }
    case 'copos': { const l = list(120, () => [rng.range(0, W), rng.range(0, H), rng.next(), rng.int(1, 2), rng.range(0, TAU)]), c = rgb(w.dark ? '#dfe8ff' : '#ffffff'); return (q, t) => { for (const [x, y, z, v, a] of l) { const X = wrap(x + Math.sin(TAU * t + a) * 4, W), Y = wrap(y + t * v * H, H); dot(q, X, Y, c); if (z > 0.66) { dot(q, X + 1, Y, c); dot(q, X, Y + 1, c); dot(q, X + 1, Y + 1, c); } if (z > 0.95) { dot(q, X - 1, Y, c, 0.7); dot(q, X + 2, Y + 1, c, 0.7); } } }; }
    case 'petalos': case 'hojas': { const cs = (life === 'petalos' ? ['#ffc4dc', '#ff9ec4', '#fff0f6'] : w.place === 'otono' ? ['#e2682c', '#f0a030', '#c8402c'] : ['#8fc05a', '#d8b04a', '#6aa04a']).map(rgb), l = list(46, () => [rng.range(0, W), rng.range(0, H), rng.int(1, 2), rng.range(0, TAU), rng.int(0, 2)]); return (q, t) => { for (const [x, y, v, a, i] of l) { const X = wrap(x - side * t * W * 0.5 * v + Math.sin(TAU * t * 2 + a) * 5, W), Y = wrap(y + t * v * H, H), flip = Math.sin(TAU * t * 3 + a) > 0; dot(q, X, Y, cs[i]); dot(q, X + 1, Y + (flip ? 0 : 1), cs[i]); if (i === 0) dot(q, X + (flip ? 2 : 0), Y + 1, cs[(i + 1) % 3]); } }; }
    case 'luciernagas': case 'espiritus': { const c = rgb(life === 'espiritus' ? '#8affd8' : '#f4ff8a'), l = list(26, () => [rng.range(0, W), rng.range(w.horizon * 0.75, H * 0.95), rng.range(0, TAU), rng.next()]); return (q, t) => { for (const [x, y, a, z] of l) { const on = 0.5 + 0.5 * Math.sin(TAU * t + a * 3); if (on < 0.18) continue; const X = x + Math.sin(TAU * t + a) * 5, Y = y + Math.cos(TAU * t + a) * 3; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const r = Math.hypot(i, j); if (r < 3.4 && bay(X + i, Y + j) < (1 - r / 3.4) * on) q.add(X + i, Y + j, c, 0.4); } dot(q, X, Y, c); if (z > 0.6) dot(q, X + 1, Y, c); } }; }
    case 'polen': case 'polvo': case 'polvoestelar': { const c = rgb(life === 'polen' ? '#fffbd0' : life === 'polvo' ? '#ffe6c0' : '#cfe0ff'), l = list(life === 'polvo' ? 34 : 24, () => [rng.range(0, W), rng.range(H * 0.15, H * 0.9), rng.range(0, TAU)]); return (q, t) => { for (const [x, y, a] of l) dot(q, x + Math.sin(TAU * t + a) * 6, y + Math.cos(TAU * t + a * 2) * 4, c, 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(TAU * t + a * 5))); }; }
    case 'burbujas': case 'burbujasverdes': { const c = rgb(life === 'burbujas' ? '#d8fbff' : '#9affa0'), l = list(38, () => [rng.range(0, W), rng.range(0, H), rng.int(0, 3), rng.range(0, TAU), rng.int(1, 2)]); return (q, t) => { for (const [x, y, r, a, v] of l) { const X = x + Math.sin(TAU * t + a) * 3, Y = wrap(y - t * v * H, H); if (!r) dot(q, X, Y, c, 0.7); else for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (Math.abs(d - r) < 0.55) dot(q, X + i, Y + j, c, 0.62); } if (r > 1) dot(q, X - r * 0.4, Y - r * 0.4, [255, 255, 255]); } }; }
    case 'brasas': { const cs = ['#ffd24a', '#ff8a2f', '#ff5a2a'].map(rgb), l = list(60, () => [rng.range(0, W), rng.range(0, H), rng.int(0, 2), rng.range(0, TAU), rng.int(1, 2)]); return (q, t) => { for (const [x, y, i, a, v] of l) { const X = x + Math.sin(TAU * t + a) * 5, Y = wrap(y - t * v * H, H); dot(q, X, Y, cs[i]); if (i === 0) { q.add(X + 1, Y, cs[1], 0.4); q.add(X - 1, Y, cs[1], 0.4); q.add(X, Y - 1, cs[1], 0.4); } } }; }
    case 'gaviotas': { const c = rgb(w.hour.dark ? '#aab8e0' : '#5a6a8a'), l = Array.from({ length: 4 }, () => [rng.range(0.1, 0.9) * W, rng.range(0.15, 0.6) * w.horizon, rng.next()]); return (q, t) => { for (const [x, y, a] of l) { const X = Math.round(x + Math.sin(TAU * (t + a)) * 5), Y = Math.round(y), up = Math.sin(TAU * (t * 2 + a)) > 0; for (const s of [-1, 1]) { dot(q, X + s, Y - (up ? 1 : 0), c); dot(q, X + s * 2, Y - (up ? 2 : 0), c); dot(q, X + s * 3, Y - (up ? 1 : -1), c); } dot(q, X, Y, c); } }; }
    default: return () => {};
  }
}

// Paleta fija con trama ordenada, como en las consolas de antes
export function retro(bmp, palette, strength = 0.11) {
  const labs = palette.map(hexToLab), cache = new Map(), out = palette.map(rgb), d = bmp.data, sp = strength * 255;
  for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) { const o = (y * bmp.width + x) * 4; if (!d[o + 3]) continue; const n = (bay(x, y) - 0.5) * sp, c = [0, 1, 2].map((k) => clamp(d[o + k] + n, 0, 255) & 0xfc), key = (c[0] << 16) | (c[1] << 8) | c[2]; let i = cache.get(key); if (i === undefined) cache.set(key, (i = nearestIndex(labs, hexToLab(hexOf(c))))); d[o] = out[i][0]; d[o + 1] = out[i][1]; d[o + 2] = out[i][2]; }
  return bmp;
}
export const SCENE_PALETTES = PALETTES;
