// Dioramas: una escena entera convertida en una escultura con peana. Sirve igual para un GLB,
// una impresión 3D, un modelo de vóxeles o un sprite isométrico.
import { Rng } from '../core/rng.js';
import { mixHex, shiftHex } from '../core/color.js';
import { Sculpt } from '../sculpt/sculpt.js';
import { get, has } from '../library/catalog.js';
import { copies } from '../library/compose.js';
import { specOf, modelOf } from './world.js';
import { PLACES, GROUNDS, FLYING, SAILING, SWIMMING, sceneSize, homeOf } from './places.js';

const PATTERN = { prado: ['noise', 5], dunas: ['stripes', 5], nieve: ['noise', 3], nube: ['spots', 4], tierra: ['noise', 7], roca: ['cobble', 5], liso: ['noise', 9], baldosas: ['checker', 7], adoquin: ['cobble', 10], rastrillo: ['stripes', 12], tablas: ['planks', 6], ajedrez: ['checker', 6], losas: ['bricks', 6] };
const HUGE = new Set(['montana', 'volcan', 'castillo', 'ciudad', 'rascacielos', 'piramide', 'faro', 'torre', 'pagoda', 'iglesia', 'molino', 'templo', 'barcoPirata', 'isla', 'planeta', 'tierra', 'luna', 'cohete']);

/** pedido: { entorno, sujetos, semilla } → Sculpt listo para makeModel o makeSprite */
export function buildDiorama(req = {}) {
  const subjects = (req.sujetos || []).filter((s) => has(s.id)), first = subjects[0] ? get(subjects[0].id) : null, id = PLACES[req.entorno] ? req.entorno : first ? homeOf(first.id, first.category) : 'pradera', place = PLACES[id], room = place.room, rng = new Rng(`diorama:${id}:${req.semilla ?? 1}`);
  const s = new Sculpt(req.nombre || `diorama ${place.name}`, { rig: 'objeto', res: 70 }), G = GROUNDS[room ? room.floor : place.ground || 'nube'], R = 1.35, base = room ? 0.06 : 0.02, [pattern, scale] = PATTERN[G.kind] || ['noise', 5], top = { color: G.hex, color2: G.alt || shiftHex(G.hex, { light: -0.05 }), pattern, scale, rough: 0.95, amount: 0.5 };
  const wet = place.under ? false : place.sea !== undefined || place.lake || place.river || place.ponds, taken = [];

  // ---- peana
  if (room) {
    s.box([0, -0.03, 0], [R * 1.8, 0.14, R * 1.8], { base: 'madera', color: '#8a5a3a' }, { round: 0.02 }).box([0, 0.05, 0], [R * 1.72, 0.03, R * 1.72], top, { round: 0.005 });
    const h = 1.75, wall = { color: room.color, color2: shiftHex(room.color, { light: -0.06 }), pattern: { papel: 'stripes', tablas: 'planks', piedra: 'bricks', azulejo: 'checker', metal: 'tiles', telon: 'stripes' }[room.wall] || 'stripes', axis: 'x', scale: room.wall === 'piedra' ? 5 : 6, amount: 0.4, wobble: 0, rough: 0.9 };
    s.box([0, h / 2, -R * 0.89], [R * 1.8, h, 0.08], wall, { round: 0.01 }).box([-R * 0.89, h / 2, 0], [0.08, h, R * 1.8], { ...wall, axis: 'z' }, { round: 0.01 }); for (const [p, q] of [[[0, h, -R * 0.89], [R * 1.84, 0.06, 0.12]], [[-R * 0.89, h, 0], [0.12, 0.06, R * 1.84]], [[0, 0.12, -R * 0.84], [R * 1.72, 0.13, 0.03]], [[-R * 0.84, 0.12, 0], [0.03, 0.13, R * 1.72]]]) s.box(p, q, mixHex(room.color, '#3a2a30', 0.5), { round: 0.01 });
    if (room.window !== undefined) { const sky = room.space ? ['#141238', '#5a3fa0'] : ['#5aaaea', '#d9f1fa']; s.box([0.25, 1.12, -R * 0.855], [0.52, 0.52, 0.02], { color: sky[1], color2: sky[0], pattern: 'gradient', axis: 'y', from: 0.86, to: 1.38, emit: 0.5 }, { round: 0.005 }); for (const [p, q] of [[[0.25, 1.4, -R * 0.84], [0.62, 0.05, 0.05]], [[0.25, 0.84, -R * 0.84], [0.66, 0.06, 0.08]], [[-0.02, 1.12, -R * 0.84], [0.05, 0.52, 0.05]], [[0.52, 1.12, -R * 0.84], [0.05, 0.52, 0.05]], [[0.25, 1.12, -R * 0.84], [0.025, 0.52, 0.04]], [[0.25, 1.12, -R * 0.84], [0.52, 0.025, 0.04]]]) s.box(p, q, '#f3e8d2', { round: 0.01 }); }
    if (room.rug || room.carpet) [[0.84, '#f6e3b0'], [0.78, room.rug || room.carpet], [0.62, '#f6e3b0'], [0.58, room.rug || room.carpet]].forEach(([q, c], i) => s.cyl([0.1, 0.07 + i * 0.006, 0.12], q, 0.02, { color: c, rough: 1 }, { seg: 40 }));
  } else {
    const soil = place.space ? '#8d8d9c' : ['dunas', 'nieve', 'nube'].includes(G.kind) ? shiftHex(G.hex, { light: -0.14 }) : '#8a5d3f';
    s.lathe([0, 0, 0], [[0, -0.5], [R * 0.5, -0.46], [R * 0.82, -0.3], [R * 0.95, -0.12], [R * 0.97, -0.05], [0, -0.05]], { color: soil, color2: shiftHex(soil, { light: -0.07 }), pattern: 'cobble', scale: 6, rough: 0.95 }, { seg: 40 }).cyl([0, -0.03, 0], R, 0.1, top, { seg: 48, round: 0.03 });
    if (place.path || place.road) { const P = GROUNDS[place.road || place.path]; for (let i = -6; i <= 6; i++) { const t = i / 6, w = (place.road ? 0.42 : 0.25) * Math.min(1, Math.sqrt(Math.max(0, 1.02 - t * t)) * 1.6); s.cyl([Math.sin(t * 2.2) * (place.road ? 0 : 0.2) + 0.1, 0.024, t * R * 0.9], w, 0.022, { color: P.hex, color2: shiftHex(P.hex, { light: -0.05 }), pattern: place.road ? 'noise' : 'cobble', scale: 9, rough: 0.95 }, { seg: 20 }); } }
    if (wet) { const x = place.sea !== undefined ? 0 : 0.62, z = place.sea !== undefined ? -0.55 : 0.36, r = place.sea !== undefined ? 0.86 : 0.44; s.cyl([x, 0.028, z], r, 0.02, { color: '#3f9fd8', color2: '#8fdcf4', pattern: 'marble', scale: 3, rough: 0.06, glass: 0.2 }, { seg: 36 }); taken.push([x, z, r * 0.8, 'agua']); }
    if (place.lava) { s.cyl([0.7, 0.028, 0.3], 0.36, 0.02, { color: '#ff7a1f', color2: '#ffd23f', pattern: 'marble', scale: 4, emit: 1.6 }, { seg: 30 }); taken.push([0.7, 0.3, 0.32, 'agua']); }
  }

  // ---- protagonistas en el centro y decorado alrededor
  const cast = subjects.flatMap((q) => copies(q, Math.max(1, Math.min(4, q.cantidad || 1)))).slice(0, 5);
  cast.forEach((q, i) => {
    const { cantidad: _n, accion, tam, ...rest } = q, h = (cast.length > 1 ? 0.68 : 0.95) * (HUGE.has(q.id) ? 1.35 : 1), n = cast.length, a = n > 1 ? ((i / n) * Math.PI * 2 + 0.5) : 0, d = n > 1 ? 0.46 : 0, at = [Math.sin(a) * d, base, Math.cos(a) * d + (n > 1 ? 0.1 : 0.12)], swim = place.under && SWIMMING.has(q.id), fly = FLYING.has(q.id) || accion === 'fly' || swim, sail = SAILING.has(q.id) && place.sea !== undefined; if (sail) { at[0] = 0; at[2] = -0.45; } else if (place.sea !== undefined) at[2] += 0.42; if (fly) at[1] += 0.3;
    s.use(specOf(rest), { at, scale: (h * Math.min(1.4, Math.max(0.6, tam || 1))) / tallness(rest), rot: [0, 12, 0] }); taken.push([at[0], at[2], h * 0.42]);
  });
  const list = room ? place.props.filter(([p, , , up]) => has(p) && !up).map(([p, , , , k]) => [p, k || 1]) : (place.scatter || []).flatMap(([ids, n, , , o]) => (o.sea || o.lane || HUGE.has(ids[0]) ? [] : Array.from({ length: Math.min(4, Math.max(1, Math.round(n / 3))) }, (_, i) => [ids[i % ids.length], Math.min(1.6, o.scale || 1), o.air])));
  let count = 0; for (const [p, k, up] of list) {
    if (count >= 13 || !has(p) || cast.some((q) => q.id === p)) continue; const c = get(p), h = Math.min(1.15, sceneSize(p, c.category) * (room ? 0.44 : 0.235) * k + 0.05), r = Math.min(0.42, h * 0.32 + 0.03), room1 = !!room;
    for (let t = 0; t < 30; t++) {
      const wall = room1 ? rng.chance(0.5) : 0, e = R * 0.62, x = room1 ? (wall ? rng.range(-e * 0.8, e) : -e) : Math.sin(rng.range(0, 6.28)) * 0, a = room1 ? 0 : h > 0.5 ? rng.range(Math.PI * 0.62, Math.PI * 1.62) : rng.range(0, 6.283), d = Math.sqrt(rng.range(0.24, 0.8)) * R, X = room1 ? x : Math.sin(a) * d, Z = room1 ? (wall ? -e : rng.range(-e * 0.8, e)) : Math.cos(a) * d;
      if (taken.some(([tx, tz, tr, kind]) => Math.hypot(tx - X, tz - Z) < (tr + r) * (kind ? 1 : 0.9))) continue; s.use(specOf({ id: p }), { at: [X, up ? 0.55 + rng.range(0, 0.4) : base, Z], scale: h / tallness({ id: p }), rot: [0, room1 ? (wall ? 0 : 90) : rng.range(-50, 50), 0] }); taken.push([X, Z, r]); count++; break;
    }
  }
  s.view = { yaw: 34, pitch: 28 }; return s;
}
// Altura de una pieza (o casi su anchura, si es muy ancha), medida en un modelo sencillo
const tallness = (req) => { const [x, y, z] = modelOf(req, 0.4).bounds.size; return Math.max(y, Math.max(x, z) * 0.72); };
