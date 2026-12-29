// Construye el mundo de una escena: cámara, terreno, luz y cada cosa en su sitio.
// El mismo mundo lo pintan después el pintor de píxeles y el ilustrador 3D.
import { Rng, hash } from '../core/rng.js';
import { Noise } from '../core/noise.js';
import { clamp, lerp, smooth } from '../core/math.js';
import { mixHex } from '../core/color.js';
import { buildModel } from '../sculpt/sculpt.js';
import { get, has } from '../library/catalog.js';
import { compose, copies, statureOf } from '../library/compose.js';
import { PLACES, HOURS, WEATHERS, GROUNDS, FLYING, SAILING, SWIMMING, sceneSize, homeOf } from './places.js';

export const FORMATS = { horizontal: [320, 180], cuadrada: [224, 224], vertical: [180, 288], panoramica: [448, 160], retrato: [200, 240] };

// La escultura de un pedido tal como va dentro de una escena
export function specOf(req, plain = false) {
  const s = compose(req); if (plain) { s.eyes = []; s.lines = []; }
  // En un paisaje sobra la peana de césped con la que se presenta suelto
  if (['lugar', 'naturaleza'].includes(get(req.id).category)) s.parts = s.parts.filter((p) => !(p.shape === 'cyl' && p.h <= 0.09 && p.r >= 0.5 && Math.abs(p.at?.[1] ?? 1) < 0.05));
  return s;
}
// Cuando nieva, el lugar entero se cubre: cambia el suelo, los árboles se nievan y las flores se esconden
const SNOWY = { pino: 'pinoNevado', abedul: 'pinoNevado', arbol: 'pinoNevado', manzano: 'pinoNevado', roble: 'arbolSeco', sauce: 'arbolSeco', arbolOtono: 'arbolSeco', arbusto: 'roca', flor: '', margarita: '', tulipan: '', lavanda: '', rosa: '', girasol: '', hierba: '', helecho: '', seta: '', mariposa: '', nenufar: '', maiz: '', hoja: '' };
function snowed(p) {
  if (p.room || p.under || p.cave || p.space || p.lava || !p.ground || !['prado', 'tierra', 'dunas', 'roca'].includes(GROUNDS[p.ground].kind)) return p;
  return { ...p, ground: 'nieve', leaf: '#8fb0b4', scatter: p.scatter.map(([ids, ...o]) => [ids.map((id) => SNOWY[id] ?? id).filter(Boolean), ...o]).filter(([ids]) => ids.length) };
}
const cache = new Map(); // modelos ya esculpidos, compartidos entre escenas
export function modelOf(req, detail, plain = false) {
  const q = Math.round(detail * 10) / 10, key = JSON.stringify([req, q, plain]);
  let m = cache.get(key);
  if (!m) {
    const s = specOf(req, plain); m = buildModel(s, { detail: q }); m.view = s.view || null; if (cache.size > 160) cache.delete(cache.keys().next().value); cache.set(key, m);
  }
  return m;
}
export const clearModels = () => cache.clear();

/**
 * pedido: { entorno, hora, clima, sujetos: [{ ...compose, cantidad, accion, tam }], formato, ancho, alto, semilla, camara }
 */
// Donde no crece nada, las rocas van sin musgo y del color del suelo
const PELADA = { luna: '#8f90a0', marte: '#a5563a', duna: '#b98a5c', arena: '#a89880', nieve: '#8b95a5', ceniza: '#5c5560', caverna: '#6d6684', fondo: '#6f8a8c' };

export function buildWorld(req = {}) {
  const subjects = (req.sujetos || []).filter((s) => has(s.id)), first = subjects[0] ? get(subjects[0].id) : null;
  const placeId = PLACES[req.entorno] ? req.entorno : first ? homeOf(first.id, first.category) : 'pradera', place = req.clima === 'nieve' ? snowed(PLACES[placeId]) : PLACES[placeId];
  const seed = req.semilla ?? 1, rng = new Rng(`escena:${placeId}:${seed}`), noise = new Noise(hash(`terreno:${placeId}:${seed}`));
  const hourId = HOURS[req.hora] ? req.hora : place.hour || 'dia', hour = HOURS[hourId], weatherId = WEATHERS[req.clima] ? req.clima : 'despejado', weather = WEATHERS[weatherId], room = place.room || null;
  const [W, H] = req.ancho && req.alto ? [Math.round(req.ancho), Math.round(req.alto)] : FORMATS[req.formato] || FORMATS.horizontal;
  const f = Math.max(0.94 * W, 1.36 * H);

  // ---- protagonistas y encuadre
  const cast = [];
  for (const s of subjects) { const c = get(s.id); copies(s, clamp(Math.round(s.cantidad || 1), 1, 12)).forEach((q, i) => { if (cast.length < 14) cast.push({ req: strip(q), id: s.id, c, action: s.accion || null, size: statureOf(s) * (s.tam || 1), i }); }); }
  const big = cast.length ? Math.max(...cast.map((c) => c.size)) : 1.65, vast = big > 3.4, n = cast.length;
  const fill = !n ? 0.46 : vast ? 0.66 : n === 1 ? 0.5 : n === 2 ? 0.45 : n <= 4 ? 0.39 : 0.31, zoom = { cerca: 1.4, lejos: 0.62 }[req.camara] || 1;
  let D = 6 * ((0.46 * H) / (fill * zoom * H)) * (f * 1.65) / (6 * 0.46 * H); // distancia a la que 1,65 ocupa lo deseado
  const wide = cast.map((c) => { const m = modelOf(c.req, 0.45), b = m.bounds.size, k = 1.65 * (c.size / big) ** 0.7 / Math.max(b[1], 0.35 * Math.max(b[0], b[2])); c.h = b[1] * k; c.w = Math.max(b[0], b[2] * 0.75) * k; c.model = m; return c.w; });
  const span = wide.reduce((a, b) => a + b, 0) * (n > 5 ? 0.55 : 1.05); if (n) D = Math.max(D, (f * span) / (0.8 * W), (f * Math.max(...cast.map((c) => c.h))) / (0.72 * H));
  const airborne = n && cast.every((c) => (FLYING.has(c.id) || c.action === 'fly') && !room) && !place.under, sail = place.sea !== undefined && n && cast.every((c) => SAILING.has(c.id));
  const horizon = Math.round(H * (req.camara === 'alta' ? 0.24 : req.camara === 'baja' ? 0.64 : room ? 0.4 : airborne ? 0.6 : place.space && !place.ground ? 0.5 : vast ? 0.56 : 0.45)), foot = room ? 0.86 : airborne ? 0.94 : vast ? 0.84 : n > 4 ? 0.8 : 0.85;
  const eye = Math.max(0.5, ((foot * H - horizon) * D) / f), rel = clamp((big / 1.65) ** -0.4, 0.62, 1.16), k = D / 6; // k: escala de distancias del decorado

  const side = req.sol === 'derecha' ? 1 : req.sol === 'izquierda' ? -1 : rng.sign(), half = (d) => ((W / 2) / f) * d;
  const w = { place: placeId, name: place.name, seed, W, H, f, horizon, eye, D, k, rel, side, room, hourId, hour, weatherId, weather, def: place, rng, noise, items: [], cast, dark: !!hour.dark && !place.bright, half, luna: !!req.luna && !!hour.dark };

  // ---- cielo
  let sky = place.sky && (!req.hora || req.hora === place.hour || hourId === 'dia') ? place.sky : hour.sky; if (weather.mix) sky = sky.map((c) => mixHex(c, hour.dark ? mixHex(weather.mix[0], '#0a1030', 0.72) : weather.mix[0], weather.mix[1]));
  if (place.under) sky = hour.dark ? ['#0b2350', '#0d3566', '#12507e', '#1c6f94'] : hourId === 'dia' ? ['#5fd0e6', '#2f9fd0', '#1f74b4', '#1a5796'] : ['#8fb8d8', '#4a88c0', '#2f64a6', '#27508a'];
  if (place.cave) sky = ['#0c0a1c', '#15122c', '#221c42', '#2f2858']; if (place.space && !place.sky) sky = ['#05060f', '#0a0b22', '#141238', '#241a52'];
  if (place.gloom) sky = sky.map((c) => mixHex(c, hour.dark ? '#16263a' : place.gloom[0], place.gloom[1]));
  w.sky = sky; w.fog = place.under ? mixHex(sky[2], sky[3], 0.4) : place.cave ? '#1d1838' : place.space ? '#0d0d24' : place.sky || place.gloom || weather.mix ? sky[sky.length - 1] : hour.fog; w.fogPower = (place.under ? 2.6 : place.cave ? 1.8 : place.space ? 0.25 : place.mist ? 1.7 : 1) * (weather.fog || 1);
  const dim = weather.dim || 1, warm = place.warm && !hour.dark ? [1.03, 0.99, 0.92] : room && place.warm ? [1.35, 1.12, 0.78] : [1, 1, 1], base = place.bright ? [0.86, 0.88, 1.02] : room && hour.dark ? [0.66, 0.66, 0.84] : place.cave ? [0.68, 0.68, 1] : place.under ? (hour.dark ? [0.42, 0.6, 0.86] : [0.74, 0.96, 1.06]) : hour.tint;
  w.tint = base.map((v, i) => v * dim * warm[i]);

  // ---- terreno
  const hills = place.hills ?? 0.8, bend = rng.range(-1, 1), wave = rng.range(0, 6);
  w.pathAt = (d) => { const t = d / k; return k * (bend * 0.9 * Math.sin(t * 0.14 + wave * 0.3) * Math.min(1, Math.max(0, t - 3) / 7) * (1 + t * 0.03) + (t < 9 ? 0 : 0)); };
  w.riverAt = (d) => { const t = d / k; return k * ((bend > 0 ? 1 : -1) * (2.7 + 1.5 * Math.sin(t * 0.22 + wave)) * (1 - Math.min(0.6, t * 0.012))); };
  w.height = (x, d) => {
    if (room || !place.ground) return 0; const t = d / k, u = x / k; let h = hills * (0.05 * noise.n2(u * 0.5, t * 0.5) + smooth(9, 34, t) * 1.9 * (noise.fbm2(u * 0.055 + 3, t * 0.05, 3) + 0.22) + smooth(3.5, 9, Math.abs(u)) * smooth(5, 12, t) * 0.7 * (noise.n2(u * 0.16, t * 0.12 + 7) + 0.4));
    if (place.sea !== undefined) h = lerp(h, -0.35, smooth(place.sea - 1.4, place.sea + 0.7, t + 0.5 * noise.n2(u * 0.3, 2)));
    if (place.lake) { const e = smooth(place.lake[0] - 1, place.lake[0] + 0.6, t + 0.7 * noise.n2(u * 0.25, 5)) * (1 - smooth(place.lake[1] - 3, place.lake[1] + 1, t)); h = lerp(h * (t > place.lake[1] ? 1 : 0.4), -0.3, e); }
    if (place.river) h -= 0.5 * (1 - smooth(0.7, 1.5, Math.abs(x - w.riverAt(d)) / k)); if (place.ponds) h -= 0.4 * smooth(0.12, 0.3, noise.n2(u * 0.35 + 9, t * 0.3)) * smooth(0.6, 2, Math.abs(u) + Math.max(0, t - 7));
    return h * k;
  };
  w.water = place.sea !== undefined || place.lake || place.river || place.ponds ? -0.12 * k : null; w.wet = (x, d) => w.water !== null && w.height(x, d) < w.water;
  w.lavaAt = place.lava ? (x, d) => { const t = d / k; return Math.abs(x / k - (bend > 0 ? 1 : -1) * (2.9 + 1.3 * Math.sin(t * 0.3 + wave)) * (1 - Math.min(0.55, t * 0.012))) < 0.42 + 0.2 * noise.n2(t * 0.7, 3); } : null;
  w.roadHalf = place.road ? 2.1 * k * Math.max(1, (n ? Math.max(...cast.map((c) => c.w)) : 1) / 2.6) : 0; w.pathHalf = place.path ? 0.95 * k : 0;

  // ---- los protagonistas se colocan con aire entre ellos
  const order = cast.map((c, i) => i), total = span || 1; let cur = -total / 2;
  const mid = n === 1 && !vast && !airborne && !place.road ? rng.pick([-0.1, 0.1, 0]) * half(D) : 0;
  for (const i of order) {
    const c = cast[i], own = c.w * (n > 5 ? 0.55 : 1.05), x = n === 1 ? mid : cur + own / 2 + mid; cur += own; const back = n > 2 ? (i % 2 ? 0.95 : -0.1) * k * (n > 5 ? 1.4 : 0.8) : n === 2 ? (i ? 0.25 * k : 0) : 0, d = D + back;
    const inWater = place.sea !== undefined && (sail || (SAILING.has(c.id) && place.sea < 12)), swim = place.under && SWIMMING.has(c.id), fly = FLYING.has(c.id) || c.action === 'fly' || (place.space && !place.ground);
    let y = room ? 0 : w.height(x, d); if (inWater) y = w.water - c.h * (['velero', 'barcoPirata'].includes(c.id) ? 0.06 : c.id === 'islaTropical' || c.id === 'isla' ? 0.1 : 0.3);
    if (swim) y += c.h * rng.range(0.35, 0.75); else if (fly) y += place.space && !place.ground ? eye - c.h * 0.55 : airborne ? eye * 0.55 : c.h * rng.range(0.3, 0.55);
    const hint = c.model.view || c.c.view || {}, side0 = n === 1 ? (mid > 0 ? 1 : mid < 0 ? -1 : 1) : Math.sign(x) || 1, base0 = Math.abs(hint.yaw ?? 24);
    const turn = side0 * (vast ? 24 : c.model.view ? 52 : clamp(base0, 14, 62) * (n > 1 ? 0.9 : 1));
    w.items.push({ role: 'sujeto', req: c.req, id: c.id, model: null, h: c.h, x, y, d, turn, action: c.action, phase: (i * 0.37) % 1, fly: fly || swim, afloat: inWater, tilt: c.c.view?.pitch });
  }
  const taken = w.items.map((i) => ({ x: i.x, d: i.d, r: Math.max(0.5, cast[w.items.indexOf(i)].w * 0.6) }));

  // ---- decorado
  if (room) for (const [id, u, dist, up = 0, scale = 1, color] of place.props) {
    if (!has(id) || (n && cast.some((c) => c.id === id) && !['estanteria', 'barril', 'arcade'].includes(id))) continue; const d = dist * k * (D > 6.6 * k ? D / (6 * k) : 1), x = u * half(d) * 0.98, h = sceneSize(id, get(id).category) * scale * 0.98 * clamp(rel, 0.85, 1.15) * k;
    if (Math.abs(x) < (n ? span / 2 + 0.1 : 0) && up === 0 && Math.abs(u) < 0.36 && dist < 7.2) continue;
    w.items.push({ role: 'mueble', req: { id, ...(color ? { color } : {}) }, id, h, x, y: up * k * clamp(rel, 0.85, 1.15), d: d - (up ? 0.05 * k : 0), turn: u * -14, phase: 0 });
  } else for (const [ids, count, d0, d1, o] of place.scatter || []) {
    if (n && cast.some((c) => ids.length === 1 && c.id === ids[0]) && count === 1) continue; // ya es protagonista
    if (w.luna && ids[0] === 'isla') continue; // que nada tape la luna
    const many = Math.round(count * (W / 320) ** 0.5 * (o.side === undefined ? 0.8 : 1)); let last = 0;
    for (let i = 0; i < Math.max(count ? 1 : 0, many); i++) {
      const id = rng.pick(ids), size = sceneSize(id, get(id).category) * (o.scale || 1) * rng.range(0.82, 1.2) * rel * k, small = size < 1.3 * k; let ok = null;
      for (let tries = 0; tries < 14 && !ok; tries++) {
        const u = count <= 3 ? rng.next() : (i + rng.next()) / Math.max(1, many), t = d0 * (d1 / d0) ** u, d = t * k * (t > 5 ? Math.max(1, D / (6 * k)) : 1), hw = half(d), gap = (o.side || 0) * hw;
        let x = o.at !== undefined ? o.at * hw + (n === 1 ? -Math.sign(mid || 1) * 0.12 * hw : 0) : rng.sign() * lerp(gap, hw * (small ? 1.02 : 1.14), Math.sqrt(rng.next())); if (o.line) x = (last % 2 ? 1 : -1) * Math.max(gap, (w.roadHalf || w.pathHalf) + (small ? 0.4 : 0.55 * size)); if (o.lane) x = rng.sign() * w.roadHalf * 0.45;
        if (!o.air && !o.sea && !o.lane) { if (w.pathHalf && Math.abs(x - w.pathAt(d)) < w.pathHalf + size * (small ? 0.2 : 0.3)) { if (o.at === undefined) continue; } if (w.roadHalf && Math.abs(x) < w.roadHalf + size * 0.25) continue; if (w.wet(x, d) && id !== 'nenufar') continue; if (w.lavaAt?.(x, d)) continue; }
        if ((o.sea || (id === 'nenufar' && place.ponds)) && !w.wet(x, d)) continue;
        const r = size * (small ? 0.26 : 0.3), front = taken.some((q, j) => j < w.items.filter((z) => z.role === 'sujeto').length && d < q.d + 1.2 * k && Math.abs(x * (q.d / d) - q.x) < q.r + r * (q.d / d) + 0.12 * k); if (front && o.at === undefined) continue;
        if (taken.some((q) => Math.hypot(q.x - x, (q.d - d) * 0.8) < (q.r + r) * (small ? 0.75 : 0.85)) && tries < 11) continue; ok = { x, d, r };
      }
      if (!ok) continue; last++; taken.push(ok); const y = o.air ? w.height(ok.x, ok.d) + rng.range(...o.air) * k * (ok.d / k > 9 ? ok.d / (9 * k) : 1) : o.sea ? w.water - size * (id === 'nenufar' ? 0.3 : id === 'islaTropical' ? 0.05 : 0.08) : id === 'nenufar' ? w.water : w.height(ok.x, ok.d) - (small ? 0 : size * 0.012);
      const v = get(id).view || {}; w.items.push({ role: 'decorado', req: id === 'roca' && PELADA[place.ground] ? { id, opciones: { musgo: false }, color: PELADA[place.ground] } : { id }, id, h: size, x: ok.x, y, d: ok.d, turn: o.turn ? (ok.x > 0 ? 26 : -26) : o.lane ? (ok.x > 0 ? 180 : 0) : small ? rng.range(-60, 60) : (v.yaw ? rng.sign() * 22 : rng.range(-30, 30)), phase: rng.next(), plain: !!o.plain, fly: !!o.air, afloat: !!o.sea || (id === 'nenufar'), variant: rng.int(0, 1), glow: o.glow });
    }
  }
  if (!w.items.some((i) => i.role === 'sujeto')) w.empty = true;
  w.items.sort((a, b) => b.d - a.d);
  w.life = req.particulas ?? (weather.fall || place.life?.[hourId] || '');
  w.shadowSide = -side;
  return w;
}
const strip = ({ cantidad, accion, tam, ...rest }) => rest;
export { GROUNDS };
