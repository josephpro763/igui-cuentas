// Ilustrador 3D: el mismo mundo de las escenas, con volumen real, luz de cine y aire entre planos.
import { Rng } from '../core/rng.js';
import { clamp, lerp, smooth, RAD } from '../core/math.js';
import { Gradient, ramp, mixHex, hexToLin } from '../core/color.js';
import { Sculpt, buildModel } from '../sculpt/sculpt.js';
import { poseAt, resolveAnimation, QUIETAS, MOMENTO, alSuelo } from '../sculpt/animate.js';
import { bake } from '../three/bake.js';
import { renderSmooth } from '../render/smooth.js';

import { GROUNDS, modelOf } from './world.js';
import { shadeOf } from './pixel.js';

const TAU = Math.PI * 2, WHITE = [1, 1, 1];

// ---------------------------------------------------------------- piezas

// Malla hecha a mano; las normales se suavizan solas al terminar
class Shape {
  constructor() { this.pos = []; this.col = []; this.idx = []; this.fix = null; }
  v(x, y, z, c = WHITE) { this.pos.push(x, y, z); this.col.push(c[0], c[1], c[2]); return this.pos.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  grid(nu, nv, fn) { const o = this.pos.length / 3, n = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i, j); this.v(p[0], p[1], p[2], p[3]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * n + i; this.idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } return this; }
  ball(x, y, z, r, c, nu = 8, nv = 5) { return this.grid(nu, nv, (i, j) => { const a = (i / nu) * TAU, b = (j / nv - 0.5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r, z - Math.sin(a) * Math.cos(b) * r, c]; }); }
  done(mat = {}, normal = null) {
    const { pos, idx } = this, nor = new Float32Array(pos.length);
    if (normal) for (let i = 0; i < nor.length; i += 3) { nor[i] = normal[0]; nor[i + 1] = normal[1]; nor[i + 2] = normal[2]; } else {
      for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; } }
      for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    }
    return { pos: Float32Array.from(pos), nor, col: Float32Array.from(this.col), groups: [{ mat: { rough: 0.9, ...mat }, idx: Uint32Array.from(idx) }] };
  }
}

// Escala de color precalculada: tono 0..1 → color lineal
function scaleOf(hex, contrast = 0.7, stops = null) {
  const list = stops || ramp(hex, 7, { contrast }), g = new Gradient(list.map((c, i) => [i / (list.length - 1), c])), a = new Float32Array(97 * 3); for (let i = 0; i < 97; i++) a.set(g.at(i / 96), i * 3);
  return (v, out) => { const i = Math.round(clamp(v) * 96) * 3; out[0] = a[i]; out[1] = a[i + 1]; out[2] = a[i + 2]; return 0; };
}

const baked = new Map();
function meshOf(req, detail, plain, budget) {
  const q = Math.round(detail * 10) / 10, key = JSON.stringify([req, q, !!plain]); let m = baked.get(key);
  if (!m) { const model = modelOf(req, q, plain); m = { model, mesh: bake(model, { budget }) }; if (baked.size > 90) baked.delete(baked.keys().next().value); baked.set(key, m); }
  return m;
}
export const clearMeshes = () => baked.clear();

// ---------------------------------------------------------------- cielo

function skyPaint(w) {
  const { W, H, horizon, noise, def } = w, grad = scaleOf(null, 1, w.sky), out = [0, 0, 0], top = def.ground ? horizon : H, open = !def.space && !def.cave && !def.under, clear = !w.weather.mix || w.weatherId === 'nublado', p = noise.p;
  const sun = open && clear ? { x: W * (0.5 + w.side * (w.luna ? 0.16 : 0.27)), y: horizon * (w.luna ? 0.4 : w.hour.at + 0.03), r: H * (w.hour.dark ? (w.luna ? 0.15 : 0.062) : ['atardecer', 'amanecer'].includes(w.hourId) ? 0.085 : 0.05), c: hexToLin(w.hour.sun || w.hour.moon), moon: !w.hour.sun } : null, stars = def.space ? 0.3 : w.hour.dark && clear && open ? 0.17 : 0, neb = def.space ? (w.place === 'luna' ? ['#2a2a6a', '#4a2a6a'] : ['#6a3fc0', '#2f7fd0']).map(hexToLin) : null;
  return (u, v) => {
    const x = u * W, y = v * H; grad(y / top, out);
    if (neb) { const a = noise.fbm2(x * 0.011, y * 0.019, 4), b = noise.fbm2(x * 0.017 + 40, y * 0.024 + 9, 4), k = clamp((a + 0.32) * 1.5) * Math.exp(-(((y - H * 0.45 - (x - W / 2) * 0.22) / (H * 0.3)) ** 2)) * 0.6, m = clamp(b * 2 + 0.5); for (let i = 0; i < 3; i++) out[i] += (neb[1][i] * (1 - m) + neb[0][i] * m - out[i]) * k; }
    if (stars) { const cx = Math.floor(x / 5), cy = Math.floor(y / 5), h = p[(p[cx & 255] + cy) & 255]; if (h < 255 * stars) { const sx = (cx + 0.2 + (0.6 * p[(h + 7) & 255]) / 255) * 5, sy = (cy + 0.2 + (0.6 * p[(h + 31) & 255]) / 255) * 5, r = 0.28 + (0.42 * p[(h + 53) & 255]) / 255, d = Math.hypot(x - sx, y - sy), s = clamp(1.4 - d / r) * (0.7 + r * 2.2) * (def.space ? 1 : clamp(1.2 - y / top)); if (s > 0) { out[0] += s; out[1] += s * 0.98; out[2] += s * (h & 1 ? 1.15 : 0.85); } } }
    if (def.under) { const s = Math.max(0, noise.n2((x - y * 0.42 * -w.side) / (W * 0.09), 3)) * 0.6 * clamp(1 - y / (H * 0.8)); out[0] += s * 0.35; out[1] += s * 0.8; out[2] += s; }
    if (sun) {
      const d = Math.hypot(x - sun.x, y - sun.y); if (d < sun.r + 0.5) { const e = clamp(sun.r + 0.5 - d), k = sun.moon ? 1.25 - 0.35 * clamp(noise.fbm2(x * 0.19, y * 0.19, 2) * 2 + 0.2) : 4.2; for (let i = 0; i < 3; i++) out[i] += (sun.c[i] * k - out[i]) * e; }
      const g = Math.exp(-Math.max(0, d - sun.r) / (sun.r * (sun.moon ? 1.5 : 2.6))) * (sun.moon ? 0.16 : 0.5); for (let i = 0; i < 3; i++) out[i] += sun.c[i] * g;
    }
    return out;
  };
}

// ---------------------------------------------------------------- suelo y agua

function groundPaint(w, fine) {
  const { def, k, noise } = w, G = GROUNDS[def.ground], P = def.path && GROUNDS[def.path], R = def.road && GROUNDS[def.road], main = scaleOf(G.hex), alt = G.alt && scaleOf(G.alt), path = P && scaleOf(P.hex), road = R && scaleOf(R.hex), line = scaleOf('#f2ead0'), shore = scaleOf('#d9c08a'), wetC = scaleOf('#a08a62'), hot = scaleOf(null, 1, ['#7a1f1a', '#d8401f', '#ff7a1f', '#ffc23f', '#fff0a0']), litter = (G.litter || []).map(hexToLin);
  return (x, y, z, out) => {
    const d = -z, u = x / k, t = d / k, px = t * fine; let set = main, s = G.kind, own = true;
    if (w.lavaAt?.(x, d)) { const q = noise.fbm2(u * 1.6, t * 1.3, 3) + 0.42; hot(q, out); return 0.7 + q; }
    if (R && Math.abs(x) < w.roadHalf) { own = false; set = road; s = R.kind; if (Math.abs(x) > w.roadHalf * 0.93 || (Math.abs(x) < 0.07 * k && t % 2.4 < 1.35)) set = line; } else if (P) { const mid = w.pathAt(d); if (Math.abs(x - mid) < w.pathHalf * (0.86 + 0.3 * noise.n2(t * 0.9, x > mid ? 3 : 8) + 0.1 * noise.n2(t * 5, u * 5)) * (t > 26 ? Math.max(0, 1 - (t - 26) / 20) : 1)) { own = false; set = path; s = P.kind; } }
    if (own && w.water !== null && y < w.water + 0.07 * k) set = G.kind === 'dunas' ? (y < w.water + 0.06 * k ? wetC : main) : shore;
    if (own && litter.length && noise.n2(u * 7, t * 6) > 0.5) { const c = litter[Math.max(0, Math.min(litter.length - 1, Math.floor((noise.n2(u * 9, t * 7) + 1) * 0.5 * litter.length)))]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return 0; }
    let v = shadeOf(s, u, t, px, noise, w.side); if (R && own && Math.abs(x) < w.roadHalf * 1.09) v = 0.86;
    if (G.craters && own) { const c = noise.worley2(u * 0.42 * G.craters, t * 0.42 * G.craters); if (c[2] > 0.35 && c[0] < 0.33) v += c[0] > 0.26 ? 0.16 : -0.16 + c[0] * 0.3; }
    if (G.kind === 'ajedrez' && own) { set = (Math.floor(u * 1.1) + Math.floor(t * 1.1)) & 1 ? main : alt; v = 0.62 + 0.05 * noise.n2(u, t); }
    if (def.under) v += 0.3 * clamp(1 - 7 * Math.abs(noise.n2(u * 1.1 + 5, t * 1.1))) * clamp(1.3 - t * 0.06); // redes de luz del agua
    return set(v * 0.8 + 0.18, out);
  };
}

function terrain(w, fine) {
  const { k, f, H, horizon, eye, def } = w, near = ((f * eye) / Math.max(1, H - horizon)) * 0.5, far = (def.sea !== undefined ? 24 : 100) * k, rows = [], cols = 120, g = new Shape(), kind = GROUNDS[def.ground].kind; for (let d = near; d < far; d *= 1.045) rows.push(d); rows.push(far);
  g.grid(cols, rows.length - 1, (i, j) => { const d = rows[j], x = ((i / cols) * 2 - 1) * (w.half(d) * 1.25 + 1.5 * k); return [x, w.height(x, d), -d]; });
  return g.done({ rough: kind === 'nieve' ? 0.55 : def.wet ? 0.16 : ['ajedrez', 'losas', 'liso'].includes(kind) ? 0.5 : 0.95, paint: groundPaint(w, fine) });
}

function waterSheet(w) {
  const { k, f, H, horizon, eye, def, noise } = w, near = ((f * eye) / Math.max(1, H - horizon)) * 0.5, rows = [], g = new Shape(); for (let d = near; d < 420 * k; d *= 1.25) rows.push(d);
  g.grid(8, rows.length - 1, (i, j) => { const d = rows[j]; return [((i / 8) * 2 - 1) * (w.half(d) * 1.3 + 2 * k), w.water, -d]; });
  const murky = w.place === 'pantano', deep = hexToLin(murky ? '#2f4a34' : '#125a96'), low = hexToLin(murky ? '#6f8a52' : '#4fc2d0'), sky = hexToLin(w.sky[Math.max(0, w.sky.length - 2)]);
  return g.done({ rough: 0.12, noShadow: true, paint: (x, y, z, out) => {
    const d = -z, t = d / k, u = x / k, h = t < 60 ? (w.water - w.height(x, d)) / k : 1, s = smooth(0, 0.24, h), r = 0.12 + 0.62 * smooth(4, 70, t), foam = h < 0.035 * (1.2 + noise.n2(u * 2.4, t * 2.4)) || (t < 40 && noise.n2(u * 0.5, t * 1.9) + 0.4 * noise.n2(u * 3, t * 6) > 0.86);
    for (let i = 0; i < 3; i++) out[i] = foam ? 0.92 : lerp(lerp(low[i], deep[i], s), sky[i], r); return 0;
  }, ripple: (x, y, z, n) => { const t = -z / k, u = x / k, a = 0.16 * clamp(9 / t, 0.12, 1); n[0] = a * (noise.n2(u * 1.7, t * 2.6) + 0.5 * noise.n2(u * 5, t * 7)); n[1] = 0; n[2] = a * (noise.n2(u * 1.3 + 9, t * 3.1) + 0.5 * noise.n2(u * 4 + 5, t * 8)); } });
}

// Hierba y florecillas, siempre de cara a la cámara
function meadow(w, rng) {
  const { k, f, H, horizon, eye, def, noise } = w, G = GROUNDS[def.ground], g = new Shape(), cs = ramp(G.hex, 7, { contrast: 0.9 }).map(hexToLin), petals = ['#ffffff', '#ffe27a', '#ff9ac0', '#c9a0ff', '#ff7a6a'].map(hexToLin), center = hexToLin('#ffc93a'), flowers = !['pantano', 'cementerio'].includes(w.place) && G.hex !== '#4f9446';
  for (let d = Math.max(1.2 * k, ((f * eye) / (H - horizon)) * 0.8); d < 26 * k; d *= 1.05) for (let i = 0; i < 34 * G.tuft; i++) {
    const x = rng.range(-1.1, 1.1) * w.half(d), dd = d * rng.range(0.97, 1.03); if (w.wet(x, dd) || (w.pathHalf && Math.abs(x - w.pathAt(dd)) < w.pathHalf * 0.98) || (w.roadHalf && Math.abs(x) < w.roadHalf * 1.1) || noise.n2(x / k * 0.4, dd / k * 0.4) < -0.42) continue;
    const y = w.height(x, dd) - 0.01 * k, h = 0.14 * k * rng.range(0.6, 1.4), blades = d < 9 * k ? 5 : 3, tone = rng.int(0, 1);
    for (let b = 0; b < blades; b++) { const u = (b / (blades - 1) - 0.5) * 2, lean = u * 0.6 + rng.range(-0.25, 0.25), hh = h * rng.range(0.6, 1), ww = 0.014 * k * (d < 9 * k ? 1 : 1.7), bx = x + u * 0.05 * k, z = -dd + rng.range(-0.03, 0.03) * k, a = g.v(bx - ww, y, z, cs[1 + tone]), c = g.v(bx + ww, y, z, cs[1 + tone]), e = g.v(bx + lean * hh * 0.35 + ww * 0.7, y + hh * 0.6, z, cs[3 + tone]), m = g.v(bx + lean * hh * 0.35 - ww * 0.7, y + hh * 0.6, z, cs[3 + tone]), q = g.v(bx + lean * hh, y + hh, z, cs[5 + (b & 1)]); g.quad(a, c, e, m); g.tri(m, e, q); }
    if (flowers && d < 16 * k && rng.chance(0.06)) { const cy = y + h * 1.15, r = 0.034 * k, c = rng.pick(petals), z = -dd + 0.05 * k, o = g.v(x, cy, z + 0.006 * k, center), ring = Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, q = r * (0.72 + 0.42 * Math.abs(Math.cos(a * 2.5))); return g.v(x + Math.cos(a) * q, cy + Math.sin(a) * q, z, c); }); ring.forEach((v, j) => g.tri(o, v, ring[(j + 1) % 20])); }
  }
  return g.idx.length ? g.done({ rough: 0.9, noShadow: true }, [0, 0.93, 0.36]) : null;
}

// ---------------------------------------------------------------- lejanía

function farLayers(w, add) {
  const { k, f, H, def, noise } = w, rng = new Rng(`lejos:${w.place}:${w.seed}`), tall = (frac, t) => ((frac * H * t) / f) * k, spread = (t) => w.half(t * k) * 1.2, leaf = def.leaf || (w.weatherId === 'nieve' ? '#9fc0c4' : '#5fae62');
  const peak = (x, t, h, rad, { hex, snow = 0, snowHex = '#ffffff', rough = 0.35, flat = 1, fog = 0.5, down = 0, strata = false }) => {
    const g = new Shape(), S = 48, R = 18, s = rng.range(0, 90), rock = scaleOf(hex, 0.85), white = hexToLin(snowHex), c = [0, 0, 0], y0 = down || -0.3 * k;
    g.grid(S, R, (i, j) => { const q = j / R, a = ((i % S) / S) * TAU * (down ? -1 : 1), ca = Math.cos(a), sa = Math.sin(a), n = noise.fbm2(ca * 2.1 + s, sa * 2.1 + q * 1.7, 3), rr = rad * (1 - q * (flat < 1 ? 0.72 : 1)) * (1 + rough * 0.9 * noise.n2(ca * 1.7 + s, sa * 1.7 + 4) * (1 - q)), hh = h * Math.min(flat, q ** (strata ? 0.42 : 1.22)) * (1 + rough * n * (1 - q) * 1.4); rock(0.52 + 0.34 * noise.n2(ca * 4 + s, q * 7) + (strata ? 0.16 * Math.sign(Math.sin(q * 26)) : 0), c); const top = snow && q > 1 - snow + 0.2 * noise.n2(ca * 5 + s, sa * 5); return [x + ca * rr, y0 + (down ? -hh : hh), -t * k - sa * rr, top ? white : [c[0], c[1], c[2]]]; });
    add(g.done({ rough: 0.95, fog }));
  };
  const range = (n, t, lo, hi, wide, o) => { for (let i = 0; i < n; i++) { const h = tall(rng.range(lo, hi), t); peak(((i + rng.range(0.1, 0.9)) / n * 2 - 1) * spread(t) * 1.1, t * rng.range(0.94, 1.12), h, h * rng.range(...wide), o); } };
  const grove = (ids, n, t0, t1, scale = 1, fog = 0.75) => { for (let i = 0; i < n; i++) { const t = lerp(t0, t1, ((i * 7) % n) / n) * rng.range(0.95, 1.05), id = rng.pick(ids), x = ((i + rng.range(0.1, 0.9)) / n * 2 - 1) * spread(t), h = 4.6 * k * scale * rng.range(0.8, 1.35), { model, mesh } = meshOf({ id }, 0.4, true, 3000); add(mesh, { at: [x, (def.sea !== undefined ? 0 : w.height(x, t * k)) - 0.1 * k, -t * k], yaw: rng.range(0, 360), scale: h / model.bounds.size[1], mat: { fog } }); } };
  const tower = (n, t, lo, hi, colors, luz) => { for (let i = 0; i < n; i++) { const { model, mesh } = meshOf({ id: 'rascacielos', color: rng.pick(colors), opciones: { luz: rng.pick(luz) } }, 0.5, true, 14000), h = tall(rng.range(lo, hi), t); add(mesh, { at: [((i + rng.range(0.2, 0.8)) / n * 2 - 1) * spread(t), 0, -t * k * rng.range(0.9, 1.15)], yaw: rng.range(-20, 20), scale: [(h / model.bounds.size[1]) * rng.range(1, 1.5), h / model.bounds.size[1], h / model.bounds.size[1]], mat: { fog: 0.55 } }); } };
  for (const layer of def.far || []) switch (layer) {
    case 'cordillera': range(8, 78, 0.17, 0.33, [0.95, 1.3], { hex: '#7486b4', snow: 0.45, fog: 0.4 }); break;
    case 'montes': range(8, 62, 0.08, 0.17, [1.2, 1.9], { hex: mixHex('#6f8fb0', leaf, 0.45), fog: 0.55, rough: 0.25 }); break;
    case 'picos': range(11, 48, 0.1, 0.24, [0.5, 0.8], { hex: '#5f4a68', fog: 0.45, rough: 0.6 }); break;
    case 'crateres': range(8, 60, 0.03, 0.09, [1.6, 2.4], { hex: '#a6a6b8', fog: 0.2 }); break;
    case 'mesas': range(6, 52, 0.09, 0.2, [0.9, 1.6], { hex: '#c76f4c', flat: 0.9, fog: 0.5, rough: 0.2, strata: true }); break;
    case 'dunas': range(7, 46, 0.03, 0.08, [3, 4.6], { hex: '#e8b468', fog: 0.5, rough: 0.12 }); break;
    case 'colinas': range(8, 44, 0.04, 0.09, [2.4, 3.6], { hex: mixHex(leaf, '#7fc060', 0.5), fog: 0.6, rough: 0.12 }); break;
    case 'fuji': peak(-w.side * spread(80) * 0.42, 80, tall(0.32, 80), tall(0.32, 80) * 1.7, { hex: '#7089bd', snow: 0.42, fog: 0.4, rough: 0.08 }); break;
    case 'helados': range(7, 56, 0.1, 0.24, [0.7, 1], { hex: '#e8a4e2', snow: 0.5, snowHex: '#fff4f8', fog: 0.45, rough: 0.12 }); break;
    case 'volcan': { const { model, mesh } = meshOf({ id: 'volcan' }, 0.8, true, 30000), h = tall(0.4, 64); add(mesh, { at: [-w.side * spread(64) * 0.42, -0.4 * k, -64 * k], scale: h / model.bounds.size[1], mat: { fog: 0.35 } }); break; }
    case 'pinar': grove([w.def.ground === 'nieve' || w.weatherId === 'nieve' ? 'pinoNevado' : 'pino'], 46, 30, 52, 1.1); break;
    case 'bosque': grove(w.place === 'otono' ? ['arbolOtono'] : ['cementerio', 'pantano'].includes(w.place) ? ['arbolSeco', 'arbol'] : ['arbol', 'roble'], 44, 28, 50); break;
    case 'palmeral': grove(['palmera', 'arbol'], 34, 26, 44); break;
    case 'corales': grove(['coral'], 30, 14, 28, 0.55, 1); break;
    case 'rascacielos': tower(24, 60, 0.13, 0.34, ['#7a8bb0', '#8a92b4', '#6f7fa8', '#9a86a8'], ['#ffe08a', '#ffd0a0']); break;
    case 'neones': tower(24, 46, 0.14, 0.36, ['#3a2a78', '#2c2a68', '#4a2a7a'], ['#ff5fae', '#4ad8ff', '#ffd84a', '#b06aff']); break;
    case 'estalactitas': { for (let i = 0; i < 40; i++) { const t = rng.range(7.5, 24), x = rng.range(-1.1, 1.1) * w.half(t * k), h = rng.range(0.8, 2.6) * k * (t / 12), top = w.eye + ((w.horizon + 14) / f) * t * k; peak(x, t, h, h * rng.range(0.14, 0.24), { hex: '#6a5f98', down: top, fog: 1, rough: 0.3 }); } range(9, 26, 0.1, 0.2, [0.8, 1.4], { hex: '#4a4272', fog: 1 }); break; }
    default: break;
  }
  if (!def.space && !def.cave && !def.under) { // nubes de algodón
    const n = Math.round((def.clouds || 1) * (w.weather.clouds ?? 1) * 4), low = layerHas(def, 'nubes') ? 8 : 0; for (let i = 0; i < n + low; i++) { const t = rng.range(80, 120), u = i < n ? rng.next() : 0.98, y = w.horizon * (0.12 + 0.6 * u), { model, mesh } = meshOf({ id: 'nube' }, 0.6, true, 5000), wide = ((w.W * (0.07 + 0.2 * (1 - u)) * rng.range(0.7, 1.3) * (i < n ? 1 : 1.6)) / f) * t * k, s = wide / model.bounds.size[0]; add(mesh, { at: [rng.range(-1.05, 1.05) * w.half(t * k), w.eye + ((w.horizon - y) / f) * t * k, -t * k], yaw: rng.range(-25, 25), scale: [s, s * rng.range(0.7, 1), s], tint: w.weather.bolt ? '#5a6282' : w.weather.mix ? '#b4bfce' : null, mat: { fog: 0.25 + 0.3 * u, noShadow: true } }); }
  }
}
const layerHas = (def, id) => (def.far || []).includes(id);

// ---------------------------------------------------------------- interiores

function wallTone(kind, u, v, noise) {
  switch (kind) {
    case 'papel': if (v < 1.02) return 0.42 + (v > 0.94 ? 0.3 : 0) - (Math.abs(((u / 0.62) % 1 + 1) % 1 - 0.5) > 0.45 ? 0.12 : 0) - (v < 0.2 ? 0.12 : 0); return Math.floor(u / 0.3) & 1 ? 0.6 : 0.7;
    case 'tablas': { const a = u / 0.42, i = Math.floor(a); return 0.56 + (((i * 37) % 5 + 5) % 5) * 0.03 - (a - i < 0.06 ? 0.3 : 0) + 0.07 * noise.n2(u * 9, v * 0.8) - (Math.abs(v - 2.45) < 0.08 ? 0.18 : 0); }
    case 'piedra': { const r = Math.floor(v / 0.42), a = u / 0.8 + (r & 1) * 0.5, i = Math.floor(a), e = v / 0.42 - r; return e < 0.09 || a - i < 0.05 ? 0.26 : 0.56 + ((((i * 53 + r * 31) % 7) + 7) % 7 - 3) * 0.035 + (e > 0.86 ? 0.1 : 0) + 0.07 * noise.n2(u * 4, v * 4); }
    case 'azulejo': if (v > 1.7) return 0.62 + 0.03 * noise.n2(u, v); if (v > 1.6) return 0.24; { const a = u / 0.34, b = v / 0.34; return a - Math.floor(a) < 0.08 || b - Math.floor(b) < 0.08 ? 0.5 : 0.94; }
    case 'metal': { const a = u / 1.3, b = v / 0.98, x = a - Math.floor(a), y = b - Math.floor(b); if (x < 0.025 || y < 0.035) return 0.14; if (Math.hypot((x - 0.08) * 1.3, (y - 0.1) * 0.98) < 0.03 || Math.hypot((x - 0.93) * 1.3, (y - 0.1) * 0.98) < 0.03) return 0.9; return 0.56 + (y > 0.93 ? 0.15 : 0); }
    default: return 0.6;
  }
}

function room(w, fine, add, lamps, rng) {
  const r = w.room, { k, f, W, H, horizon, eye, noise } = w, Dw = Math.max(8.1 * k, w.D * 1.3), X = (p) => ((p - W / 2) / f) * Dw, Y = (p) => eye + ((horizon - p) / f) * Dw, y1 = horizon + (f * eye) / Dw, hw = w.half(Dw) * 1.5, top = Y(0) + 1.5 * k, U = Dw / f, sc = H / 180, wall = scaleOf(r.color, 0.8), G = GROUNDS[r.floor], main = scaleOf(G.hex), alt = G.alt && scaleOf(G.alt), rug = (r.rug || r.carpet) && scaleOf(r.rug || r.carpet), trim = hexToLin('#f6e3b0'), D = w.D / k;
  add(new Shape().grid(6, 10, (i, j) => [((i / 6) * 2 - 1) * hw, 0, -lerp(Dw, w.D * 0.3, 1 - j / 10)]).done({ rough: ['ajedrez', 'baldosas'].includes(G.kind) ? 0.34 : G.kind === 'tablas' ? 0.6 : 0.75, paint: (x, y, z, out) => {
    const u = x / k, t = -z / k; if (rug) { const e = r.carpet ? Math.abs(u) / 1.25 : Math.hypot(u / 2.7, (t - D) / 1.25); if (e < 1) { if (e > 0.9 || (e > 0.72 && e < 0.78)) { out[0] = trim[0]; out[1] = trim[1]; out[2] = trim[2]; return 0; } return rug(0.62 + 0.09 * noise.n2(u * 22, t * 22), out); } }
    if (G.kind === 'ajedrez') return ((Math.floor(u * 1.15) + Math.floor(t * 1.15)) & 1 ? main : alt)(0.66, out); return main(shadeOf(G.kind, u, t, t * fine, noise, 1) * 0.8 + 0.18, out);
  } }));
  if (r.wall === 'telon') add(new Shape().grid(420, 6, (i, j) => { const x = ((i / 420) * 2 - 1) * hw, u = x / k; return [x, (j / 6) * top, -Dw + 0.13 * k * Math.sin(u * 7.5 + Math.sin(u * 1.3) * 1.4)]; }).done({ rough: 0.75, paint: (x, y, z, out) => wall(0.66, out) })); else add(new Shape().grid(4, 4, (i, j) => [((i / 4) * 2 - 1) * hw, (j / 4) * top, -Dw]).done({ rough: r.wall === 'metal' ? 0.35 : r.wall === 'azulejo' ? 0.2 : 0.9, paint: (x, y, z, out) => wall(wallTone(r.wall, x / k, y / k, noise) * 0.85 + 0.12, out) }));
  const s = new Sculpt('pared'), z = -Dw, wood = { color: '#b98a4a', color2: '#94672f', pattern: 'wood', scale: 3 / k }, panel = (cx, cy, a, b, paint, emit) => add(new Shape().grid(1, 1, (i, j) => [cx + (i - 0.5) * a, cy + (j - 0.5) * b, z + 0.05 * k]).done({ rough: 0.4, noShadow: true, paint: (x, y, _, out) => paint((x - cx) / a + 0.5, (cy - y) / b + 0.5, out) || emit }));
  if (r.wall !== 'telon') s.box([0, 0.09 * k, z + 0.04 * k], [hw * 2, 0.18 * k, 0.08 * k], mixHex(r.color, '#3a2a30', 0.45), { round: 0.01 * k });
  if (r.window !== undefined) {
    const a = (r.wide ? 150 : 46) * sc * U, b = (r.wide ? 58 : 46) * sc * U, cx = X(W / 2 + r.window * W), cy = Y(y1 * 0.14) - b / 2, sky = scaleOf(null, 1, r.space ? ['#05060f', '#141238', '#2c1c5c'] : w.sky), m = r.space ? { color: '#9aa6be', metal: 0.7, rough: 0.35 } : '#f3e8d2', e = 0.1 * k, hill = hexToLin('#5fa060'), dark = w.hour.dark || r.space;
    panel(cx, cy, a, b, (u, v, out) => { sky(v, out); if (r.space) { const d = Math.hypot((u - 0.72) * a, (v - 0.62) * b) / b; if (d < 0.36) { const q = clamp(0.9 - ((u - 0.6) * a + (v - 0.5) * b) / b + 0.16 * Math.sin(v * 30)); out[0] = 0.75 * q; out[1] = 0.3 * q; out[2] = 0.14 * q; return 0; } } else if (v > 0.8 - Math.sin(u * 7) * 0.05) { for (let i = 0; i < 3; i++) out[i] = hill[i] * (dark ? 0.12 : 0.9); return 0; } if (dark) { const h = noise.worley2(u * 14, (v * 14 * b) / a); if (h[0] < 0.07) { out[0] = out[1] = out[2] = 1; } if (!r.space && Math.hypot((u - 0.7) * a, (v - 0.28) * b) < b * 0.1) { out[0] = 1; out[1] = 0.96; out[2] = 0.82; } } else if (noise.fbm2(u * 4, v * 9, 3) > 0.16) { out[0] = out[1] = out[2] = 0.95; } return 0; }, dark ? 0.55 : 0.85);
    for (const [x, y, p, q] of [[cx, cy + b / 2, a + e * 2, e], [cx, cy - b / 2, a + e * 3.4, e * 1.3], [cx - a / 2, cy, e, b], [cx + a / 2, cy, e, b], ...(r.wide ? [[cx - a / 6, cy, e * 0.5, b], [cx + a / 6, cy, e * 0.5, b]] : [[cx, cy, e * 0.5, b], [cx, cy, a, e * 0.5]])]) s.box([x, y, z + 0.08 * k], [p, q, 0.12 * k], m, { round: 0.02 * k });
    if (!dark) lamps.push({ at: [cx, cy, z + 1.1 * k], rgb: hexToLin(w.hourId === 'dia' ? '#fff3d0' : '#ffbf80').map((v) => v * 1.5), radius: 2.6 * k });
  }
  const spots = [-0.62, 0.62, -0.34, 0.36]; for (let i = 0; i < (r.pictures || 0); i++) { const a = rng.int(20, 27) * sc * U, b = rng.int(17, 23) * sc * U, cx = X(W / 2 + spots[i % 4] * W * 0.5), cy = Y(y1 * rng.range(0.16, 0.24)) - b / 2, c = rng.pick([['#8fd0f0', '#66a85a', '#ffe08a'], ['#f0a088', '#6a4a80', '#fff0b8'], ['#2a3a78', '#46608a', '#f3f1dc'], ['#ffc4dc', '#c86a9a', '#ffffff']]).map(hexToLin); panel(cx, cy, a, b, (u, v, out) => { const q = v > 0.62 + Math.sin(u * 8 + i) * 0.07 ? c[1] : Math.hypot((u - 0.68) * a, (v - 0.32) * b) < b * 0.13 ? c[2] : c[0]; out[0] = q[0]; out[1] = q[1]; out[2] = q[2]; return 0; }, r.neon ? 0.8 : 0); for (const [x, y, p, q] of [[cx, cy + b / 2, a + 0.12 * k, 0.09 * k], [cx, cy - b / 2, a + 0.12 * k, 0.09 * k], [cx - a / 2, cy, 0.09 * k, b], [cx + a / 2, cy, 0.09 * k, b]]) s.box([x, y, z + 0.07 * k], [p, q, 0.1 * k], wood, { round: 0.02 * k }); }
  if (r.shelf) { const y = Y(y1 * 0.4), x0 = X(W * (r.window > 0 ? 0.13 : 0.66)), a = W * 0.21 * U; s.box([x0 + a / 2, y - 0.05 * k, z + 0.2 * k], [a + 0.1 * k, 0.09 * k, 0.4 * k], wood, { round: 0.02 * k }); r.shelf.forEach((id, i) => { const { model, mesh } = meshOf({ id }, 0.6, true, 9000), h = (H * 0.085 * U) / Math.max(model.bounds.size[1], model.bounds.size[0] * 0.8); add(mesh, { at: [x0 + (a / r.shelf.length) * (i + 0.5), y - model.bounds.lo[1] * h, z + 0.2 * k], yaw: -20, scale: h }); }); }
  if (r.board) { const a = W * 0.42 * U, b = y1 * 0.46 * U, cy = Y(y1 * 0.14) - b / 2, green = scaleOf('#2f6a55'); panel(0, cy, a, b, (u, v, out) => { green(0.55 + 0.12 * noise.fbm2(u * 6, v * 4, 3), out); const q = v * 6, i = Math.floor(q); if (i > 0 && i < 5 && u > 0.06 && u < 0.35 + ((i * 7) % 4) * 0.12 && Math.abs(q - i - 0.5 + 0.2 * Math.sin(u * 90 + i)) < 0.09 && noise.n2(u * 40, i) > -0.35) { out[0] = out[1] = out[2] = 0.85; } return 0; }, 0); for (const [x, y, p, q] of [[0, cy + b / 2, a + 0.2 * k, 0.12 * k], [0, cy - b / 2, a + 0.2 * k, 0.16 * k], [-a / 2, cy, 0.12 * k, b], [a / 2, cy, 0.12 * k, b]]) s.box([x, y, z + 0.08 * k], [p, q, 0.14 * k], wood, { round: 0.02 * k }); }
  if (r.banners) for (const u of [-0.74, -0.38, 0.38, 0.74]) { const x = X(W / 2 + u * W * 0.5), a = 8 * sc * U, b = y1 * 0.6 * U, y = Y(8); s.extrude([x, y, z + 0.08 * k], [[-a, 0], [-a, -b + a], [0, -b], [a, -b + a], [a, 0]], 0.04 * k, 'oro').extrude([x, y, z + 0.11 * k], [[-a * 0.82, 0], [-a * 0.82, -b + a * 1.02], [0, -b + a * 0.24], [a * 0.82, -b + a * 1.02], [a * 0.82, 0]], 0.03 * k, r.banners).ball([x, y - b * 0.45, z + 0.13 * k], [a * 0.36, a * 0.36, 0.03 * k], 'oro'); }
  if (r.neon) for (const [v, c] of [[0.12, '#ff4f9a'], [0.17, '#4ad8ff']]) { s.box([0, Y(y1 * v), z + 0.1 * k], [hw * 1.8, 0.05 * k, 0.05 * k], { color: c, emit: 2.2 }, { round: 0.02 * k }); for (const x of [-0.6, 0, 0.6]) lamps.push({ at: [x * hw, Y(y1 * v), z + 0.9 * k], rgb: hexToLin(c).map((q) => q * 1.6), radius: 2.4 * k }); }
  if (r.torches) for (const u of [-0.42, 0.42]) { const { model, mesh } = meshOf({ id: 'antorcha' }, 0.6, true, 12000), h = 1.05 * k, x = X(W / 2 + u * W), y = Y(y1 * 0.5); add(mesh, { at: [x, y, z + 0.22 * k], scale: h / model.bounds.size[1] }); lamps.push({ at: [x, y + h, z + 0.75 * k], rgb: hexToLin('#ff9a3a').map((q) => q * 3), radius: 3.4 * k }); }
  if (r.spots) ['#ff9ad0', '#fff0b0', '#8ad8ff'].slice(0, r.spots).forEach((c, i) => lamps.push({ at: [(i - 1) * 2.6 * k, 4.2 * k, -w.D + 1.4 * k], rgb: hexToLin(c).map((q) => q * 2.6), radius: 4 * k }));
  if (s.parts.length) add(bake(buildModel(s.toJSON(), { detail: 0.7 }), { budget: 30000 }));
}

// ---------------------------------------------------------------- partículas

function particles(w, add, lamps, rng) {
  const { k, f, W, H, horizon, eye, life } = w; if (!life) return; const g = new Shape(), scale = ((W * H) / 57600) ** 0.5, spot = (d0 = 2.6, d1 = 13) => { const d = lerp(d0, d1, rng.next() ** 0.7) * k; return [rng.range(-1.05, 1.05) * w.half(d), eye + ((horizon - rng.range(0, H)) / f) * d, -d]; }, many = (n, fn) => { for (let i = 0; i < n * scale; i++) fn(i); }, col = (l) => l.map(hexToLin);
  switch (life) {
    case 'lluvia': case 'lluviafina': many(life === 'lluvia' ? 340 : 170, () => { const [x, y, z] = spot(2, 15), h = 0.34 * k, a = 0.007 * k * (-z / (5 * k) + 0.6), s = w.side * 0.2 * h, c = [0.75, 0.85, 1]; g.quad(g.v(x - a, y, z, c), g.v(x + a, y, z, c), g.v(x + a + s, y + h, z, c), g.v(x - a + s, y + h, z, c)); }); add(g.done({ alpha: life === 'lluvia' ? 0.42 : 0.25, rough: 0.5, noShadow: true }, [0, 0.9, 0.4])); break;
    case 'copos': many(320, () => { const [x, y, z] = spot(1.8, 16); g.ball(x, y, z, rng.range(0.018, 0.042) * k, WHITE, 6, 4); }); add(g.done({ rough: 0.6, noShadow: true })); break;
    case 'petalos': case 'hojas': { const cs = col(life === 'petalos' ? ['#ffc4dc', '#ff9ec4', '#fff0f6'] : w.place === 'otono' ? ['#e2682c', '#f0a030', '#c8402c'] : ['#8fc05a', '#d8b04a', '#6aa04a']); many(90, () => { const [x, y, z] = spot(2.2, 11), a = rng.range(0, TAU), r = 0.055 * k, b = rng.range(0.35, 1), c = rng.pick(cs), P = [[-1, 0], [-0.2, -0.62], [1, 0], [-0.2, 0.62]].map(([i, j]) => g.v(x + (Math.cos(a) * i - Math.sin(a) * j * b) * r, y + (Math.sin(a) * i + Math.cos(a) * j * b) * r, z, c)); g.quad(...P); }); add(g.done({ rough: 0.8 }, [0.2, 0.75, 0.62])); break; }
    case 'luciernagas': case 'espiritus': { const c = hexToLin(life === 'espiritus' ? '#7affd0' : '#e8ff6a'); many(38, (i) => { const [x, , z] = spot(3, 13), y = w.height(x, -z) + rng.range(0.25, 2.4) * k; g.ball(x, y, z, rng.range(0.014, 0.028) * k, c); if (i < 4) lamps.push({ at: [x, y, z], rgb: c.map((v) => v * 0.7), radius: 0.8 * k }); }); add(g.done({ emit: c, power: 3, noShadow: true })); break; }
    case 'polen': case 'polvo': case 'polvoestelar': { const c = hexToLin(life === 'polen' ? '#fff6c0' : life === 'polvo' ? '#ffe2b8' : '#cfe0ff'); many(30, () => { const [x, y, z] = spot(4, 10); g.ball(x, y, z, rng.range(0.005, 0.011) * k, c, 6, 4); }); add(g.done({ emit: c, power: 0.5, alpha: 0.55, noShadow: true })); break; }
    case 'burbujas': case 'burbujasverdes': { const c = life === 'burbujas' ? [0.8, 0.98, 1] : [0.4, 1, 0.45]; many(58, () => { const [x, y, z] = spot(2.6, 12); g.ball(x, y, z, rng.range(0.02, 0.075) * k, c, 12, 8); }); add(g.done({ alpha: 0.3, rough: 0.05, noShadow: true })); break; }
    case 'brasas': { const c = hexToLin('#ff7a2a'); many(90, () => { const [x, y, z] = spot(2, 14); g.ball(x, y, z, rng.range(0.01, 0.026) * k, c, 6, 4); }); add(g.done({ emit: c, power: 3, noShadow: true })); break; }
    case 'gaviotas': { const c = hexToLin(w.hour.dark ? '#aab8e0' : '#ffffff'); for (let i = 0; i < 5; i++) { const d = rng.range(24, 40) * k, x = rng.range(-0.85, 0.85) * w.half(d), y = eye + ((horizon * rng.range(0.4, 0.85)) / f) * d, s = 0.75 * k, up = rng.range(0.25, 0.6); for (const e of [1, -1]) { const a = g.v(x, y, -d, c), b = g.v(x + e * s * 0.5, y + s * up * 0.6, -d, c), q = g.v(x + e * s, y + s * up * 0.35, -d, c), m = g.v(x + e * s * 0.45, y + s * up * 0.32, -d, c); if (e > 0) { g.tri(a, m, b); g.tri(m, q, b); } else { g.tri(a, b, m); g.tri(m, b, q); } } } add(g.done({ rough: 0.9, noShadow: true, fog: 0.4 }, [0, 0.8, 0.6])); break; }
    default: break;
  }
}

// ---------------------------------------------------------------- imagen final

/** Ilustra un mundo ya construido con `buildWorld`. Devuelve un lienzo de alta resolución. */
export function illustrate(w, { width = 1152, ss = 2, onProgress = null, time = 0 } = {}) {
  const up = width / w.W, height = Math.round(w.H * up), { k, f, def, hour } = w, fine = 1 / (f * up), rng = new Rng(`ilustra:${w.place}:${w.seed}`), list = [], lamps = [], add = (mesh, o = {}) => mesh && list.push({ mesh, ...o });
  if (w.room) room(w, fine, add, lamps, rng.fork('sala')); else { if (def.ground) { add(terrain(w, fine)); if (GROUNDS[def.ground].tuft) add(meadow(w, rng.fork('hierba'))); } if (w.water !== null) add(waterSheet(w)); farLayers(w, add); }
  onProgress?.(0.15);

  const need = new Map(), same = (it) => JSON.stringify([it.req, !!it.plain]), size = (it) => ((f * it.h) / it.d) * up, seen = (it) => { const X = (f * it.x) / it.d; return Math.abs(X) < w.W * 0.5 + (f * it.h * 1.6) / it.d; };
  for (const it of w.items) if (seen(it)) need.set(same(it), Math.max(need.get(same(it)) || 0, size(it)));
  const lit = w.dark || def.cave || w.room;
  w.items.forEach((it, n) => {
    if (!seen(it) || size(it) < 3) return; const px = need.get(same(it)), star = it.role === 'sujeto', { model, mesh } = meshOf(it.req, star ? clamp(0.55 + px / 900, 0.7, 1.1) : it.role === 'mueble' ? 0.7 : clamp(0.34 + px / 1000, 0.4, 0.8), it.plain, star ? 60000 : it.role === 'mueble' ? 26000 : clamp(px * 36, 3500, 16000)), s = it.h / model.bounds.size[1];
    const name = it.action ? resolveAnimation(model.rig, it.action) : star ? resolveAnimation(model.rig, it.fly && ['ave', 'bipedo', 'cuadrupedo', 'flotante'].includes(model.rig) ? 'fly' : it.fly && model.rig === 'pez' ? 'swim' : 'idle') : null, t = MOMENTO[name] ?? 0.12 + it.phase, pose = name ? poseAt(model.rig, name, (t + time) % 1) : null, sube = QUIETAS.has(name) && !it.fly ? alSuelo(model, pose) * s : 0;
    add(mesh, { at: [it.x, it.y + sube, -it.d], yaw: -it.turn, scale: s, pose });
    if (lit) { const a = -it.turn * RAD, c = Math.cos(a), q = Math.sin(a); for (const l of model.lights) { const [x, y, z] = l.at.map((v) => v * s); lamps.push({ at: [it.x + x * c + z * q, it.y + y, -it.d - x * q + z * c], rgb: hexToLin(l.color).map((v) => v * (l.power || 1) * (w.room ? 1.5 : 2.1)), radius: (star ? 1.7 : 2.7) * k * Math.sqrt(l.power || 1) }); } }
    onProgress?.(0.15 + (0.35 * n) / w.items.length);
  });
  particles(w, add, lamps, rng.fork('aire'));
  lamps.sort((a, b) => Math.hypot(a.at[0], a.at[2] + w.D) / a.radius - Math.hypot(b.at[0], b.at[2] + w.D) / b.radius);

  const T = w.tint, dim = w.weather.dim || 1, inside = !!w.room, dusk = ['amanecer', 'atardecer'].includes(w.hourId), night = w.dark || def.cave;
  const light = inside ? { yaw: w.side * 34, pitch: 54, color: hour.dark ? (def.warm ? '#ffcf9a' : def.bright ? '#e8e6ff' : '#c0ccff') : '#fff0dc', power: def.bright ? 1.7 : hour.dark ? 1.15 : 2.2, soft: 0.03 } : { yaw: w.side * (dusk ? 52 : 40), pitch: hour.light.pitch, color: def.under ? '#c8f4ff' : def.cave ? '#8f9cff' : def.space ? '#fff6e6' : hour.light.color, power: (def.under ? 2.1 : def.cave ? 0.85 : def.space ? 2.9 : hour.light.power) * (dim < 1 ? 0.55 : 1), soft: 0.014 * (dim < 1 ? 2.4 : 1) };
  const am = hour.ambient, sky = inside ? { top: mixHex(w.room.color, '#ffffff', 0.45), horizon: '#fff2e2', bottom: mixHex(GROUNDS[w.room.floor].hex, '#ffffff', 0.2), power: def.bright ? 0.62 : hour.dark ? 0.42 : 0.78 } : def.under ? { top: '#8fe4ff', horizon: '#4aa8d8', bottom: '#2f7f9a', power: 0.85 } : def.cave ? { top: '#3f3a80', horizon: '#54509a', bottom: '#2c2650', power: 0.75 } : def.space ? { top: '#3a3a78', horizon: '#4a4a8a', bottom: '#3a3a5a', power: 0.5 } : { ...am, bottom: def.ground ? mixHex(am.bottom, GROUNDS[def.ground].hex, 0.45) : am.bottom, power: am.power * (dim < 1 ? 1.25 : 1) }; void T;
  onProgress?.(0.55);
  const img = renderSmooth(list, { width, height, ss, cam: { eye: [0, w.eye, 0], dir: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], f: f * up, D: w.D, shift: w.horizon / w.H }, light, sky, lamps: lamps.slice(0, 10), skyAt: skyPaint(w), fog: inside ? null : { color: w.fog, near: (w.fogPower > 1.2 ? 6.5 : 9) * k, density: ((w.fogPower > 1.2 ? 0.024 : 0.015) * w.fogPower) / k }, shadowReach: inside ? 0 : 20 * k, shadowSize: 1536, ao: 1, aoWorld: 0.34 * k, bloom: night ? 0.8 : 0.45, exposure: night ? 1.25 : 1.04, saturation: 1.14, vignette: inside || night ? 0.42 : 0.24 });
  onProgress?.(1);
  return img;
}
