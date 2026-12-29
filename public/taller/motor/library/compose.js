// Compone una figura completa a partir de un pedido: concepto + color + material + ropa + objetos
// en la mano + montura + cara. Todo se une por los puntos de enganche de cada escultura.
import { Sculpt, buildModel } from '../sculpt/sculpt.js';
import { catalog, get, make, recast, kawaii, register } from './catalog.js';
import { RECIPES } from './recipes.js';
import { MITOS } from './myths.js';
import { attach, cover } from './people.js';
import { persona, inventaPersona, detalle, limpiaPersona } from './scratch.js';
import { criatura, inventaCriatura, limpiaCriatura, CRIATURA } from './monster.js';
import { Rng } from '../core/rng.js';
import { BICHOS, HATS, COVERS, TINTES } from './kinds.js';
import { hexToLch, shiftHex, lchToHex } from '../core/color.js';
import { MATERIAL_NAMES } from '../sculpt/materials.js';
import { sceneSize } from '../scene/places.js';
import { poseAt, resolveAnimation, MOMENTO, alSuelo } from '../sculpt/animate.js';

// Parte del cuerpo → nombres de material y de hueso que le corresponden en las esculturas
export const PARTS = {
  ojos: [[], []], pelo: [['pelo', 'melena', 'crin', 'lana'], []], piel: [['piel', 'cara'], []], alas: [['ala', 'ala2', 'membrana', 'alita', 'pluma', 'plumas'], ['ala']], ropa: [['ropa', 'tunica', 'vestido', 'tela', 'acero'], []], pantalon: [['pantalon'], []], botas: [['bota'], []], guantes: [['guante'], []], manos: [['mano'], []], barriga: [['panza'], []], cresta: [['cresta'], []],
  cola: [['cola'], ['cola']], cuernos: [['cuerno', 'asta', 'cuernos'], []], patas: [['pata', 'pie'], ['pata']], aletas: [['aleta', 'aletas'], ['aleta']], caparazon: [['concha'], []], techo: [['teja'], []], paredes: [['pared', 'muro'], []], hojas: [['hojas', 'hoja'], []], pico: [['pico'], []], orejas: [['oreja'], ['oreja']], escamas: [['escama'], []], puas: [['pua'], []], get zarpas() { return this.patas; }, mango: [['mango', 'madera', '#5a3528'], []], filo: [['hoja', 'acero', 'luz'], []],
};

// accesorio → [punto de enganche, hundido, escala]
const SPOT = {
  corona: ['cabeza', -0.02], sombreroMago: ['cabeza', -0.09], chistera: ['cabeza', -0.07], sombreroVaquero: ['cabeza', -0.1, 1.08], sombreroPirata: ['cabeza', -0.09, 1.05], gorroNavidad: ['cabeza', -0.1, 1.1], gorra: ['cabeza', -0.1, 1.06], casco: ['cabeza', -0.12, 1.05],
  cascoVikingo: ['cabeza', -0.12, 1.04], cascoAstronauta: ['cabeza', 0.08], gorroChef: ['cabeza', -0.05, 1.04], boina: ['cabeza', -0.045, 1.04], sombreroBruja: ['cabeza', -0.07, 1.05], sombreroPaja: ['cabeza', -0.09, 1.1], lazo: ['cabeza', 0], coronaFlores: ['cabeza', -0.05], yelmo: ['cabeza', -0.15, 1.05], aureola: ['cabeza', 0.1],
  cuernos: ['cabeza', -0.05], orejasGato: ['cabeza', -0.06], auriculares: ['cabeza', -0.05, 1.12], antenas: ['cabeza', -0.03],
  gafas: ['cara', 0], gafasSol: ['cara', 0], parche: ['cara', 0], bigote: ['cara', 0, 0.9], barba: ['cara', 0.03], antifaz: ['cara', 0], narizPayaso: ['cara', 0],
  bufanda: ['cuello', 0], corbata: ['cuello', 0], pajarita: ['cuello', 0], collar: ['cuello', 0], medalla: ['cuello', 0], capa: ['lomo', 0], alas: ['lomo', 0], alasMurcielago: ['lomo', 0], alasMariposa: ['lomo', 0], alasHada: ['lomo', 0], mochila: ['lomo', -0.34, 0.5, { rot: [0, 180, 0], z: -0.1 }],
};
for (const id of ['cascoBombero', 'cascoMinero', 'cascoObra', 'cascoMoto', 'cascoBici', 'cascoSamurai', 'gorraPolicia', 'gorraCapitan', 'gorroMarinero', 'sombreroDetective', 'bombin', 'gorroPescador', 'pamela', 'sombreroMexicano', 'gorroLana', 'birrete', 'gorroFiesta', 'cofia', 'capucha', 'capuchaNinja', 'gorroAviador', 'tocadoFaraon', 'turbante', 'cintaPelo', 'panuelo', 'velo', 'penacho', 'coronaLaurel', 'tiara', 'astas', 'orejasConejo', 'orejasOso', 'gafasBuceo']) SPOT[id] = ['cabeza', 0];
// Lo que hay que subir cada sombrero para que se apoye en una cabeza plana en vez de encajar en una redonda
const STAND = { cascoBombero: 0.13, cascoMinero: 0.13, cascoObra: 0.13, cascoBici: 0.1, cascoSamurai: 0.26, gorraPolicia: 0.05, gorraCapitan: 0.05, gorroMarinero: 0.05, sombreroDetective: 0.08, bombin: 0.07, gorroPescador: 0.2, pamela: 0.12, sombreroMexicano: 0.07, gorroLana: 0.17, birrete: 0.1, cofia: 0.05, tiara: 0.05, cintaPelo: 0.13, penacho: 0.12, coronaLaurel: 0.08, turbante: 0.15, panuelo: 0.2, velo: 0.06, corona: 0.03, sombreroMago: 0.045, sombreroBruja: 0.045, chistera: 0.02, sombreroVaquero: 0.02, sombreroPirata: 0.035, gorroNavidad: 0.05, gorra: 0.012, gorroChef: 0.02, boina: 0.034, sombreroPaja: 0.03, coronaFlores: 0.034 };
export const spotOf = (id) => (SPOT[id] || ['cabeza'])[0];
export const isWearable = (id) => id in SPOT || catalog.get(id)?.category === 'accesorio';

// ---------------------------------------------------------------- medidas

// Punto más alto (axis 1, mirando desde arriba), más adelantado (axis 2, de frente) o más a un lado (axis 0) en un lugar
export function surfaceAt(model, axis, a, b) {
  const { rest: p, idx } = model, [u, v] = axis === 1 ? [0, 2] : axis ? [0, 1] : [1, 2];
  let best = -Infinity;
  for (let t = 0; t < idx.length; t += 3) {
    const i = idx[t] * 3, j = idx[t + 1] * 3, k = idx[t + 2] * 3;
    const d = (p[j + v] - p[k + v]) * (p[i + u] - p[k + u]) + (p[k + u] - p[j + u]) * (p[i + v] - p[k + v]);
    if (Math.abs(d) < 1e-12) continue;
    const s = ((p[j + v] - p[k + v]) * (a - p[k + u]) + (p[k + u] - p[j + u]) * (b - p[k + v])) / d;
    const q = ((p[k + v] - p[i + v]) * (a - p[k + u]) + (p[i + u] - p[k + u]) * (b - p[k + v])) / d;
    if (s < -1e-4 || q < -1e-4 || s + q > 1.0001) continue;
    const h = p[i + axis] * s + p[j + axis] * q + p[k + axis] * (1 - s - q);
    if (h > best) best = h;
  }
  return best;
}
const sketch = (spec) => buildModel(spec, { detail: 0.42 });

// Los objetos sin puntos de enganche los reciben de su propia forma
export function withAnchors(s) {
  if (s.anchors.cara && s.anchors.cabeza) return s;
  const m = sketch(s), { lo, hi, size, center: c } = m.bounds, k = Math.min(1.1, Math.min(size[0], size[1]) / 0.95);
  if (!s.anchors.cabeza) {
    const top = surfaceAt(m, 1, c[0], c[2]);
    const z = Math.max(0.25, Math.min(1.1, Math.min(size[0], size[2] * 1.4) / 0.85)), y = top > -1e9 ? top : hi[1], around = [[0.3, 0], [-0.3, 0], [0, 0.25], [0, -0.25]].map(([x, q]) => surfaceAt(m, 1, c[0] + x * z, c[2] + q * z));
    s.anchor('cabeza', [c[0], y, c[2]], { size: z, ...(around.every((h) => Math.abs(h - y) < 0.035 * z) ? { llana: y } : {}) });
  }
  if (!s.anchors.cara) {
    // A media altura si ahí hay superficie; si está muy hundida, donde más sobresalga
    const rows = [0.46, 0.4, 0.54, 0.32, 0.64].map((f) => { const y = lo[1] + size[1] * f; return [c[0], y, surfaceAt(m, 2, c[0], y)]; }), front = Math.max(...rows.map((r) => r[2]));
    const best = rows.find((r) => r[2] > front - 0.22 * size[2]) || [c[0], c[1], hi[2]];
    s.anchor('cara', best[2] > -1e9 ? best : [c[0], c[1], hi[2]], { size: Math.max(0.24, k * 1.3) });
  }
  if (!s.anchors.cuello) s.anchor('cuello', [c[0], lo[1] + size[1] * 0.3, c[2]], { size: Math.max(0.3, Math.max(size[0], size[2]) / 0.42) });
  if (!s.anchors.lomo) s.anchor('lomo', [c[0], lo[1] + size[1] * 0.7, lo[2] + size[2] * 0.12], { size: Math.max(0.3, size[0] / 0.7) });
  return s;
}

// ---------------------------------------------------------------- color y material

const area = (p) => { const s = p.size; if (p.op) return 0; if (typeof s === 'number') return s * s; if (Array.isArray(s)) return s[0] * s[1] + s[1] * s[2]; if (p.path) return p.path.length * 0.12 * Math.max(...p.path.map((q) => q[3] || 0.03)); if (p.profile) return 0.5 * Math.max(...p.profile.map((q) => q[0])); if (p.length) return p.length * p.width * 0.6; return (p.r || 0.1) * (p.h || p.tube || 0.1) * 2; };

// El material que más superficie cubre
function mainMaterial(s) {
  if (s.materials.ropa && s.materials.pelo) return s.materials.tunica ? 'tunica' : 'ropa'; // en las personas, la ropa
  const sum = new Map();
  for (const p of s.parts) if (p.shape !== 'use' && p.mat !== undefined) { const k = typeof p.mat === 'string' ? p.mat : JSON.stringify(p.mat); sum.set(k, (sum.get(k) || 0) + area(p)); }
  return [...sum].filter(([k]) => !/^(piel|cara|guante|hueso|oro|plata|madera)$/.test(k)).sort((a, b) => b[1] - a[1])[0]?.[0] ?? [...sum][0]?.[0];
}
// Rayas, lunares, cuadros… sobre el material principal
const PRINT = { stripes: { scale: 5, amount: 0.42, axis: 'z', wobble: 0.5 }, spots: { scale: 5.5, amount: 0.5 }, speckle: { scale: 5, amount: 0.75 }, checker: { scale: 7 }, stars: { scale: 8, emit2: 0.4 }, gradient: { from: 0.1, to: 1.1 }, scales: { scale: 9, amount: 0.8 }, marble: { scale: 5 } };
function printed(s, name, color2) {
  const main = mainMaterial(s), deco = PRINT[name]; if (main === undefined || !deco) return s;
  const wear = (def) => { const m = typeof def === 'string' ? (def.startsWith('#') ? { color: def } : { base: def }) : { ...def }, c = m.color || '#b8b8b8', [L] = hexToLch(c); return { ...m, ...deco, pattern: name, color: c, color2: color2 || shiftHex(c, { light: L > 0.5 ? -0.24 : 0.28 }) }; };
  if (s.materials[main]) s.materials[main] = wear(s.materials[main]); else for (const p of s.parts) if (p.mat === main || JSON.stringify(p.mat) === main) p.mat = wear(p.mat);
  return s;
}
// Tiñe la figura cuando su escultor no admite color: cambia el tono del material principal
function tint(s, color) {
  const main = mainMaterial(s);
  if (main === undefined) return s;
  const [L, C, H] = hexToLch(color);
  const swap = (hex, ref) => { const a = hexToLch(hex), b = hexToLch(ref); return lchToHex([Math.max(0.08, Math.min(0.98, L + (a[0] - b[0]))), C, H]); };
  const turn = (def) => { const m = typeof def === 'string' ? (def.startsWith('#') ? { color: def } : { base: def }) : { ...def }, ref = m.color || '#999999'; return { ...m, color, ...(m.color2 ? { color2: swap(m.color2, ref) } : {}) }; };
  if (s.materials[main]) s.materials[main] = turn(s.materials[main]);
  else for (const p of s.parts) if (p.mat === main || JSON.stringify(p.mat) === main) p.mat = turn(p.mat);
  return s;
}

const FINISH = {
  oro: '#f2b632', plata: '#d5dce6', bronce: '#c9854a', cobre: '#d9764a', hierro: '#8b93a3', metal: '#b4bdca', madera: '#b5793f', piedra: '#98a0ac', cristal: '#a8e4f7', hielo: '#a9dcf5', gema: '#e23b6a', neon: '#3af0d0', fuego: '#ff8a1f', lava: '#ff6a1f', galaxia: '#5a3fb0',
  plastico: '#ff6b5e', vinilo: '#ff7fae', tela: '#c98d5f', mate: '#e2c9a6', piel: '#e0a27a',
};
// Una figura «de oro», «de cristal», «de madera»… conserva la diferencia de luz entre sus piezas
export function madeOf(spec, name, color = null) {
  const base = color || FINISH[name] || '#b4bdca';
  if (!color && ['lava', 'galaxia', 'fuego'].includes(name)) return recast(spec, () => ({ base: name })); // su propia textura
  return recast(spec, (m) => {
    const hex = typeof m === 'string' ? (m.startsWith('#') ? m : FINISH[m] || '#b8b8b8') : m.color || '#b8b8b8';
    const light = (hexToLch(hex)[0] - 0.68) * 0.34, c = shiftHex(base, { light: Math.max(-0.16, Math.min(0.12, light, Math.max(0, 0.9 - hexToLch(base)[0]))) });
    return { base: name, color: c, ...(['oro', 'plata', 'bronce', 'cobre', 'hierro', 'metal', 'cristal', 'hielo', 'gema'].includes(name) ? {} : { color2: shiftHex(c, { light: name === 'galaxia' ? 0.3 : -0.1 }) }) };
  });
}
const revive = (json) => Object.assign(new Sculpt(json.name, { rig: json.rig, res: json.res }), JSON.parse(JSON.stringify(json)));

// «De colores»: franjas de arcoíris en la crin (unicornio, pegaso…) o en todo el cuerpo
function rainbow(s) {
  const { lo, size } = sketch(s).bounds, mat = { base: 'arcoiris', from: lo[1] - size[1] * 0.02, to: lo[1] + size[1] * 0.98 }, names = Object.keys(s.materials), hair = names.filter((n) => /^(crin|melena|pelo)$/.test(n)), main = mainMaterial(s);
  const wear = (n) => { s.materials[n] = { ...mat }; }, extra = names.filter((n) => /^(ala|ala2|membrana|cola|cresta|hojas|teja|vela)$/.test(n));
  if (hair.length && s.rig !== 'bipedo') { for (const n of [...hair, ...extra.filter((n) => n === 'cola' || /^ala/.test(n))]) wear(n); return s; }
  if (s.materials[main]) wear(main); else for (const p of s.parts) if (p.mat === main || JSON.stringify(p.mat) === main) p.mat = { ...mat };
  for (const n of extra) wear(n); return s;
}
// ---------------------------------------------------------------- desde cero: personas y criaturas

const RASGOS = Object.keys(CRIATURA);
/** Quién construye esta figura: 'persona', 'criatura' o null si tiene su propia escultura */
export function builderOf(q) {
  const c = q && catalog.get(q.id); if (!c || q.ejemplo) return null;
  if (c.libre) return !c.modelo || q.azar !== undefined || (q.opciones && Object.keys(q.opciones).length) ? c.libre : null;
  return BICHOS[q.id] && q.opciones && RASGOS.some((k) => q.opciones[k] !== undefined) ? 'criatura' : null;
}
/** Le da su propio azar a cada persona o criatura que no lo tenga: así ninguna sale repetida */
export function sembrar(list, azar = null) {
  let n = 0; const da = (q) => { if (q && catalog.get(q.id)?.libre && !q.ejemplo && q.azar === undefined) q.azar = azar === null ? 1 + Math.floor(Math.random() * 999983) : (azar + n++ * 7907) % 999983; if (q?.sobre) da(q.sobre); };
  for (const q of list || []) da(q); return list;
}
/** «Tres niños» son tres niños distintos */
export const copies = (q, n) => Array.from({ length: n }, (_, i) => (i && q.azar !== undefined ? { ...q, azar: (q.azar + i * 7919) % 999983 } : q));
const STATURE = { bebe: 0.8, nino: 1.25, joven: 1.5, adulto: 1.68, mayor: 1.58 };
/** Lo alta que es al lado de las demás (sin contar «grande» o «pequeño») */
export const statureOf = (q) => { const c = get(q.id), e = c.libre === 'persona' ? q.opciones?.edad || c.base?.edad : null; return STATURE[e] || sceneSize(q.id, c.category); };

const asItem = (w) => (typeof w === 'string' ? { id: w } : w), suma = (a, b) => ({ ...(typeof a === 'string' ? { tipo: a } : a || {}), ...(typeof b === 'string' ? { tipo: b } : b || {}) });
const GESTO = { persona: { feliz: ['sonrisa'], triste: ['triste'], enfadado: ['enfado'], dormido: ['recta', 'dormida'] }, criatura: { feliz: ['sonrisa'], triste: ['triste'], enfadado: ['enfado'], dormido: ['seria', 'dormida'] } };
/** Construye la figura con lo pedido; lo demás sale de su azar. Devuelve la escultura y lo que lleva puesto y en las manos */
function fromScratch(req, c, kind, solo = false) {
  const q = req.opciones || {}, fuera = new Set(req.quitar || []), wear = [...(req.llevar || [])], hold = [...(req.sostener || [])], sitio = new Set([...fuera].filter((x) => catalog.has(x)).map((x) => (isWearable(x) ? spotOf(x) : 'mano'))), G = GESTO[kind][req.cara]; let o;
  if (kind === 'persona') {
    const { el, ella, ...B } = c.base || {}, quien = q.quien || B.quien, mas = quien === 'chica' ? ella : !q.edad || ['adulto', 'mayor'].includes(q.edad) ? el : null; o = { ...B, ...mas, ...q }; for (const z of ['arriba', 'abajo', 'pies']) if (B[z] && q[z]) o[z] = suma(B[z], q[z]);
    if (req.azar !== undefined && !req.color && !q.arriba && TINTES[c.id]) o.arriba = { ...suma(o.arriba), color: new Rng(`tinte:${c.id}:${req.azar}`).pick(TINTES[c.id]) };
    if (req.color) { o.color = req.color; if (o.arriba) { o.arriba = suma(o.arriba); delete o.arriba.color2; } } if (req.color2) o.color2 = req.color2; if (req.dibujo) o.dibujo = req.dibujo; if (req.tonos) o.tonos = req.tonos; if (G) { o.boca = G[0]; if (G[1]) o.mirada = G[1]; }
    const suyo = (c.viste?.llevar || []).map(asItem).filter((w) => !sitio.has(spotOf(w.id)) && !wear.some((x) => x.id === w.id || (spotOf(w.id) === 'cabeza' && spotOf(x.id) === 'cabeza'))); wear.unshift(...suyo); if (!sitio.has('mano')) hold.push(...(c.viste?.sostener || []).map(asItem).filter((h) => !hold.some((x) => x.id === h.id)));
    for (let i = wear.length - 1; i >= 0; i--) { const w = wear[i]; if (w.id !== 'barba' && w.id !== 'bigote') continue; if (quien !== 'chica' || (req.llevar || []).includes(w)) o.barba ??= w.id === 'barba' ? 'larga' : 'bigote'; wear.splice(i, 1); } // la barba nace de la cara, no se pega encima
    if (fuera.has('pelo')) o.peinado = 'calvo'; if (fuera.has('barba') || fuera.has('bigote')) o.barba = 'no'; if (fuera.has('botas')) o.pies = 'descalzo'; if (fuera.has('guantes')) delete o.guantes;
    if (req.azar !== undefined) { o = inventaPersona(o, req.azar); if (!wear.length && !c.viste) wear.push(...detalle(o, req.azar).filter((d) => catalog.has(d.id) && !sitio.has(spotOf(d.id)))); }
    if (wear.some((w) => COVERS.has(w.id))) o.peinado = 'calvo'; o.gorro = wear.some((w) => HATS.has(w.id)); if (o.gorro && ['picos', 'cresta', 'tupe'].includes(o.peinado)) o.peinado = 'corto'; return { s: solo ? null : persona(o), o, wear, hold };
  }
  const A = BICHOS[c.id]; o = { ...(c.libre ? c.base : A ? { color: A.color, ...A.base, ...A.cara } : {}), ...q };
  if (req.color) o.color = req.color; if (req.color2) o.color2 = req.color2; if (req.dibujo) o.dibujo = req.dibujo; if (req.tonos) o.tonos = req.tonos; if (G) { o.boca = G[0]; if (G[1]) o.mirada = G[1]; }
  for (const k of ['alas', 'cuernos', 'cola', 'orejas']) if (fuera.has(k)) o[k] = 'no'; if (fuera.has('escamas') || fuera.has('pelo')) o.piel = 'liso'; if (['cresta', 'puas', 'caparazon', 'aletas'].some((k) => fuera.has(k))) o.lomo = 'no'; if (fuera.has('pico')) o.hocico = 'no';
  if (c.libre && req.azar !== undefined && !o.mezcla) o = inventaCriatura(o, req.azar); return { s: solo ? null : criatura(o), o, wear, hold };
}
/** Todo lo que lleva una persona o criatura, ya decidido, para seguir cambiándolo a mano. null si la figura no se hace así */
export function detallar(req) {
  const c = catalog.get(req.id), kind = c && (builderOf(req) || c.libre); if (!kind) return null; const { o, wear, hold } = fromScratch({ ...req, ejemplo: undefined }, c, kind, true), { gorro, ...q } = kind === 'persona' ? limpiaPersona(o) : limpiaCriatura(o);
  return { que: kind, opciones: q, llevar: wear, sostener: hold.slice(0, 2), ...(req.cara ? { cara: req.cara } : {}) };
}

// ---------------------------------------------------------------- pedido completo

const SEAT = { // cómo se sube alguien: escala del jinete, hundido y postura
  silla: { k: 1.25, sit: true, sink: 0.27 }, sillon: { k: 1.05, sit: true, sink: 0.2 }, sofa: { k: 0.92, sit: true, sink: 0.2 }, trono: { k: 0.95, sit: true, sink: 0.22 }, taburete: { k: 1.2, sit: true, sink: 0.27 }, banco: { k: 0.95, sit: true, sink: 0.27 }, columpio: { k: 0.95, sit: true, sink: 0.27 },
  kart: { k: 0.62, sit: true, sink: 0.3 }, descapotable: { k: 0.55, sink: 0.55 }, jeep: { k: 0.55, sink: 0.55 }, escuter: { k: 0.8, sit: true, sink: 0.3 }, patinete: { k: 0.86 }, quad: { k: 0.7, sit: true, sink: 0.3 }, triciclo: { k: 0.8, sit: true, sink: 0.3 }, monociclo: { k: 0.8, sit: true, sink: 0.26 }, sillaRuedas: { k: 0.72, sit: true, sink: 0.16 }, vagoneta: { k: 0.62, sink: 0.5 }, lancha: { k: 0.5, sink: 0.5 }, canoa: { k: 0.5, sit: true, sink: 0.24 }, kayak: { k: 0.5, sit: true, sink: 0.24 }, barca: { k: 0.5, sit: true, sink: 0.24 }, gondola: { k: 0.5, sink: 0.2 }, motoAgua: { k: 0.7, sit: true, sink: 0.3 }, alfombraVoladora: { k: 0.8, sit: true, sink: 0.3 }, caballitoBalancin: { k: 0.7, sit: true, sink: 0.3 },
  patineta: { k: 0.86, side: true }, trineo: { k: 0.72, sit: true, sink: 0.24 }, moto: { k: 0.8, sit: true, sink: 0.3 }, bicicleta: { k: 0.8, sit: true, sink: 0.3 }, coche: { k: 0.62, sink: 0.62 }, taxi: { k: 0.62, sink: 0.62 }, carreras: { k: 0.62, sink: 0.5 }, tractor: { k: 0.62, sit: true, sink: 0.32 },
  tanque: { k: 0.6, sink: 0.45 }, avioneta: { k: 0.62, sink: 0.55 }, avion: { k: 0.6, sit: true, sink: 0.3 }, globoAerostatico: { k: 0.4, y: 0.34, sink: 0 }, barcoPirata: { k: 0.4 }, velero: { k: 0.5 }, ovni: { k: 0.5, sink: 0.5 }, nube: { k: 0.8, sit: true, sink: 0.3 }, escoba: { k: 1, sit: true, sink: 0.26 }, varita: { k: 1, sit: true, sink: 0.26 }, lapiz: { k: 1, sit: true, sink: 0.26 }, cohete: { k: 0.55, sit: true, sink: 0.2 },
};
const ON_TOP = new Set(['tocon', 'roca', 'tronco', 'caja', 'barril', 'cofre', 'tarta', 'magdalena', 'lingote', 'isla', 'islaTropical', 'iceberg', 'libro', 'donut', 'cubik']);
const SIT = { 'pierna.L': { r: [-82, 14, 0] }, 'pierna.R': { r: [-82, -14, 0] }, 'rodilla.L': { r: [58, 0, 0] }, 'rodilla.R': { r: [58, 0, 0] }, 'brazo.L': { r: [-42, 0, 6] }, 'brazo.R': { r: [-42, 0, -6] } };

/**
 * pedido: { id, color, color2, opciones, material, dibujo, tonos: { ojos, pelo, alas… }, quitar: ['alas', 'corona'…],
 *   llevar: [{id, color}], sostener: [{id, color}], sobre: {id, color}, cara: 'feliz'|…|null, nombre }
 */
export function compose(req, { depth = 0 } = {}) {
  const c = get(req.id), opts = { ...(req.opciones || {}) };
  if (req.color) opts.color = req.color;
  if (req.color2) opts.color2 = req.color2;
  const kind = builderOf(req), hecha = kind ? fromScratch(req, c, kind) : null; let s = hecha ? hecha.s : make(req.id, opts);
  if (!(s instanceof Sculpt)) s = revive(s);
  const tailor = s.prendas || {}; // hay cuerpos que piden la ropa a medida
  if (!hecha) {
  if (req.color && JSON.stringify(s.toJSON()) === JSON.stringify(toJSON(make(req.id, { ...opts, color: undefined })))) s = tint(s, req.color);
  if (req.dibujo) printed(s, req.dibujo, req.color2);
  for (const [part, hex] of Object.entries(req.tonos || {})) {
    if (part === 'ojos') { for (const e of s.eyes) e.iris = hex; continue; }
    for (const m of (PARTS[part] || [[part]])[0]) if (s.materials[m]) { const old = s.materials[m], d = old.color && old.color2 ? hexToLch(old.color2)[0] - hexToLch(old.color)[0] : -0.1; s.materials[m] = { ...old, color: hex, ...(old.color2 ? { color2: shiftHex(hex, { light: Math.max(-0.3, Math.min(0.3, d)) }) } : {}) }; } else for (const p of s.parts) if (p.mat === m) p.mat = hex; if (part === 'filo') for (const p of s.parts) if (p.mat?.blade) p.mat = { ...p.mat, color: hex };
  }
  for (const q of req.quitar || []) {
    const [mats, bones] = PARTS[q] || [[], []], where = catalog.has(q) ? (isWearable(q) ? spotOf(q) : 'mano') : null, off = (b) => bones.some((x) => typeof b === 'string' && new RegExp(`^${x}\\d*(\\.[LR])?$`).test(b));
    s.parts = s.parts.filter((p) => !(where && p.slot === where) && !(where === 'mano' && p.slot === 'mano2') && !mats.includes(p.mat) && !off(p.bone) && !(p.bones || []).some(off));
  }
  }
  const wear = (hecha?.wear || req.llevar || []).filter((w) => catalog.has(w.id)), hold = (hecha?.hold || req.sostener || []).filter((h) => catalog.has(h.id));
  if (req.cara || wear.length || hold.length) withAnchors(s);
  if (req.cara) kawaii(s, { mood: req.cara });
  if (req.cara) for (const e of s.eyes) { if (e.style === 'bar') e.mood = req.cara; else if (req.cara === 'dormido') e.style = 'closed'; }
  if (req.material === 'arcoiris') rainbow(s);
  else if (req.material && MATERIAL_NAMES.includes(req.material)) s = revive(madeOf(s, req.material, req.color));

  if (req.adornos?.length) adornar(s, req.adornos);
  if (req.miembros) s = conPatas(s, req.miembros);

  const taken = new Set();
  for (const w of wear) {
    if (/^(guantes|manoplas|guantesBoxeo)$/.test(w.id) && s.anchors.mano) { // los guantes van en las manos, uno en cada una
      const d = s.anchors.mano, i = s.anchors.mano2 || { ...d, at: [-d.at[0], d.at[1], d.at[2]], bone: typeof d.bone === 'string' ? d.bone.replace('.R', '.L') : d.bone }, r = (w.id === 'guantesBoxeo' ? 0.13 : 0.1) * (d.size || 1), hex = w.color || '#e2455a'; s.hard();
      for (const a of [d, i]) s.ball([a.at[0], a.at[1], a.at[2] - 0.05], [r, r, r * 1.1], { color: hex, rough: 0.6 }, { bone: a.bone }); continue;
    }
    let [where, move = 0, scale = 1, mas = {}] = SPOT[w.id] || ['cabeza', 0, 1];
    if (!taken.has(where) && where !== 'cara') s.parts = s.parts.filter((p) => p.slot !== where); // quita el sombrero que ya llevaba
    taken.add(where);
    const a = s.anchors[where] || s.anchors.cabeza, n = [...taken].length, cut = tailor[w.id];
    if (typeof cut === 'function') { const item = cut({ ...(w.color ? { color: w.color } : {}), ...(w.color2 ? { color2: w.color2 } : {}) }); cover(s, item).use(item, { bone: a.bone, slot: where }); continue; }
    if (where === 'cabeza' && a.llana !== undefined && STAND[w.id] !== undefined) move = (a.llana - a.at[1]) / a.size + STAND[w.id] * (Array.isArray(cut) ? cut[1] : cut ?? scale);
    attach(s, compose(w, { depth: depth + 1 }), where, { scale: cut ?? scale, move: [0, move * a.size, where === 'cuello' ? 0.004 * n : (mas.z || 0) * a.size], ...(mas.rot ? { rot: mas.rot } : {}) });
  }
  for (const h of hold.filter((q) => q.en === 'hombro')) { // «un loro en el hombro»
    const item = compose(h, { depth: depth + 1 }), b = sketch(item).bounds, a = s.anchors.cuello || s.anchors.cabeza, z = a.size || 1, k = (0.44 * z) / Math.max(...b.size); s.use(item, { at: [a.at[0] + 0.27 * z - b.center[0] * k, a.at[1] - 0.03 * z - b.lo[1] * k, a.at[2] - b.center[2] * k], scale: k, bone: a.bone, slot: 'hombro' });
  }
  for (const h of hold.filter((q) => q.en === 'pies')) { // el balón que se chuta
    const item = compose(h, { depth: depth + 1 }), b = sketch(item).bounds, m = sketch(s).bounds, k = (0.3 * m.size[1]) / Math.max(...b.size) / 1.25; s.use(item, { at: [-0.13 - b.center[0] * k, m.lo[1] - b.lo[1] * k + 0.1, m.hi[2] + 0.42 - b.center[2] * k], scale: k });
  }
  hold.filter((q) => !q.en).slice(0, 2).forEach((h, i) => {
    const item = compose(h, { depth: depth + 1 }), hc = get(h.id), where = i ? 'mano2' : 'mano', a = s.anchors[where];
    s.parts = s.parts.filter((p) => p.slot !== where && !(i === 0 && p.slot === 'mano'));
    const b = sketch(item).bounds, max = Math.max(...b.size), grip = b.lo[1] < -0.12 && b.size[1] > b.size[0] * 1.1; // el mango está en el origen
    if (a) {
      if (grip) attach(s, item, where, { scale: Math.min(1, 1.18 / max) });
      else { const k = 0.56 / max, q = a.rot || [0, 0, 0]; attach(s, item, where, { scale: k, rot: [-q[0], -q[1] + (hc.view.yaw ? 0 : 0), -q[2]], move: [-b.center[0] * k * (a.size || 1), (-b.lo[1] - b.size[1] * 0.24) * k * (a.size || 1), 0.05 + b.size[2] * k * 0.4] }); }
    } else if (hc && (c.category === 'mueble' || ON_TOP.has(c.id))) { // encima: una tarta en la mesa, velas en la tarta
      if (c.id === 'impresora3d') { // la impresora imprime lo que le pidas, sobre su cama
        s.parts = s.parts.filter((p) => p.slot !== 'impreso'); const k = 0.4 / max; // fuera el dino de muestra
        s.use(item, { at: [0.02 - b.center[0] * k, 0.255 - b.lo[1] * k, 0.04 - b.center[2] * k], scale: k, slot: 'impreso' });
      } else {
      const M = sketch(s), m = M.bounds, wide = Math.max(m.size[0], m.size[2]), k = ((c.category === 'mueble' ? 0.36 : 0.5) * wide) / max, n = hold.length > 1 ? (i ? 0.22 : -0.22) : c.id === 'mesa' ? -0.14 : 0, x = m.center[0] + n * m.size[0], z = m.center[2] + m.size[2] * 0.08, y = surfaceAt(M, 1, x, z);
      s.use(item, { at: [x - b.center[0] * k, (y > -1e9 ? y : m.hi[1]) - b.lo[1] * k - 0.005, z - b.center[2] * k], scale: k });
      }
    } else { // sin manos: lo tiene al lado, en el suelo
      const m = sketch(s).bounds, k = (0.62 * Math.max(m.size[1], m.size[0])) / max;
      s.use(item, { at: [(i ? 1 : -1) * (m.size[0] / 2 + (b.size[0] * k) / 2 + 0.04) + m.center[0], m.lo[1] - b.lo[1] * k, m.hi[2] * 0.4], scale: k });
    }
  });
  const sobre = req.sobre || (hecha && c.sobre) || null; if (sobre && catalog.has(sobre.id) && depth < 2) s = ride(s, compose(sobre, { depth: depth + 1 }), sobre.id, sobre.postura);
  s.name = req.nombre || c.name;
  return s;
}
const toJSON = (s) => (s.toJSON ? s.toJSON() : s);

/** La figura, quieta en una postura («sentado», «corriendo»…). Sin postura, tal cual */
export function posado(spec, accion) {
  if (!accion || accion === 'idle') return spec; const name = resolveAnimation(spec.rig || 'objeto', accion); if (name === 'idle' || name === 'spin') return spec;
  const pose = poseAt(spec.rig, name, MOMENTO[name] ?? 0.12), m = sketch(spec), s = new Sculpt(spec.name, { rig: 'objeto', res: spec.res }); s.use(spec, { pose, at: [0, ['jump', 'fly'].includes(name) ? 0 : alSuelo(m, pose), 0] });
  s.view = spec.view || (name === 'lie' ? { yaw: 58, pitch: 22 } : name === 'sit' ? { yaw: 34, pitch: 12 } : ['walk', 'run', 'kick', 'attack', 'swim'].includes(name) ? { yaw: 46, pitch: 9 } : undefined); if (!s.view) delete s.view; return s;
}

// «Una hamburguesa con patas y brazos»: la figura sube y le salen piernas de goma, con sus zapatos y sus guantes
function conPatas(s, { patas, brazos, color } = {}) {
  withAnchors(s); const m = sketch(s), { lo, hi, size, center: c } = m.bounds, W = Math.max(0.3, Math.min(size[0], 1.6)), k = Math.max(0.42, Math.min(1.3, (size[0] + size[1]) / 2)), L = patas ? 0.36 * k : 0, dy = L - lo[1], r = 0.042 * k, tinta = color || '#3a2f3d', y = (v) => v + dy, cy = lo[1] + size[1] * 0.46, cx = (a) => { const v = surfaceAt(m, 0, cy + a, c[2]); return v > -1e9 ? v : hi[0]; }, x = W * 0.21, X = cx(0) - 0.03 * k, q = new Sculpt(s.name, { rig: 'bipedo', res: 72 });
  q.bone('torso', 'root', [c[0], y(lo[1] + 0.02), c[2]]).bones2('brazo', 'torso', [X, y(cy), c[2]]).bones2('codo', 'brazo', [X + 0.16 * k, y(cy - 0.1 * k), c[2] + 0.03 * k]).bones2('pierna', 'root', [x, y(lo[1] + 0.03 * k), c[2]]).bones2('rodilla', 'pierna', [x, y(lo[1]) - L * 0.46, c[2]]);
  q.use(s, { at: [0, dy, 0], bone: 'torso' }); q.mat('goma', { color: tinta, rough: 0.6 }).mat('bota', { color: '#d8403a', rough: 0.5 }).mat('guante', { color: '#fdfaf2', rough: 0.6 });
  if (patas) q.soft('patas', 0.02).limb([[x, y(lo[1] + 0.08 * k), c[2], r], [x, y(lo[1]) - L * 0.46, c[2] + 0.01, r], [x, 0.06 * k, c[2], r]], 'goma', { bones: ['pierna.L', 'rodilla.L'], mirror: true }).ball([x + 0.012 * k, 0.052 * k, c[2] + 0.05 * k], [0.09 * k, 0.062 * k, 0.135 * k], 'bota', { bone: 'rodilla.L', mirror: true }).cut('box', { at: [0, -0.5, 0], size: [9, 1, 9] }, 'bota').hard();
  if (brazos) q.soft('brazos', 0.02).limb([[X, y(cy), c[2], r * 0.92], [X + 0.16 * k, y(cy - 0.1 * k), c[2] + 0.03 * k, r * 0.92]], 'goma', { bone: 'brazo.L', mirror: true }).limb([[X + 0.16 * k, y(cy - 0.1 * k), c[2] + 0.03 * k, r * 0.92], [X + 0.2 * k, y(cy - 0.24 * k), c[2] + 0.13 * k, r * 0.92]], 'goma', { bone: 'codo.L', mirror: true }).ball([X + 0.205 * k, y(cy - 0.27 * k), c[2] + 0.15 * k], 0.075 * k, 'guante', { bone: 'codo.L', mirror: true }).hard();
  for (const [n, a] of Object.entries(s.anchors)) q.anchors[n] = { ...a, at: [a.at[0], y(a.at[1]), a.at[2]], bone: 'torso' };
  if (brazos) q.anchor('mano', [-X - 0.205 * k, y(cy - 0.27 * k), c[2] + 0.16 * k], { bone: 'codo.R', size: 0.86 * k, rot: [18, 0, 12] }).anchor('mano2', [X + 0.205 * k, y(cy - 0.27 * k), c[2] + 0.17 * k], { bone: 'codo.L', size: 0.72 * k });
  q.view = { yaw: 24, pitch: 8 }; return q;
}

// Detalles sobre una figura que no los traía: una puerta en el tronco, ventanitas, llamas pintadas en los lados
function adornar(s, lista) {
  const m = sketch(s), { lo, size, center: c } = m.bounds, frente = (x, y) => surfaceAt(m, 2, x, y);
  const arco = (w, h) => [[-w, 0], [w, 0], ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * w, h - w + Math.sin(a) * w]; })];
  for (const a of lista) {
    if (a.id === 'puerta') { const h = Math.min(0.42, size[1] * 0.24), w = h * 0.34, y = lo[1] + size[1] * 0.03, z = Math.max(frente(c[0], y + h * 0.3), frente(c[0], y + h * 0.75)); if (z < -1e9) continue; s.extrude([c[0], y, z], arco(w * 1.24, h * 1.1), h * 0.16, '#6b4a30', { bone: 'root', bevel: 0.01 }).extrude([c[0], y + 0.004, z + h * 0.05], arco(w, h), h * 0.14, a.color || '#c8553c', { bone: 'root', bevel: 0.008 }).ball([c[0] + w * 0.55, y + h * 0.42, z + h * 0.15], h * 0.045, 'oro', { bone: 'root' }); }
    if (a.id === 'ventana') for (const d of [1, -1]) { const x = c[0] + d * size[0] * 0.17, y = lo[1] + size[1] * 0.42, z = frente(x, y), r = Math.min(0.1, size[0] * 0.09); if (z > -1e9) s.cyl([x, y, z], r * 1.25, 0.05, '#6b4a30', { rot: [90, 0, 0], bone: 'root' }).cyl([x, y, z + 0.02], r, 0.05, { color: '#ffe08a', emit: 0.7 }, { rot: [90, 0, 0], bone: 'root' }); }
    if (a.id === 'llamas') { const y = lo[1] + size[1] * 0.42, z = c[2] + size[2] * 0.24, L = size[2] * 0.6, h = size[1] * 0.13, x = Math.max(surfaceAt(m, 0, y, c[2]), surfaceAt(m, 0, y, z)); if (x < -1e9) continue; const llama = (k) => [[-0.02, -0.9], [0.5, -0.8], [0.32, -0.45], [0.86, -0.35], [0.42, 0.05], [1, 0.2], [0.4, 0.5], [0.72, 0.95], [0.1, 0.85], [-0.06, 0.3]].map(([p, q]) => [p * L * k, q * h * k]); s.extrude([x, y, z], llama(1), 0.035, { color: '#ff8a1f', emit: 0.25 }, { rot: [0, 90, 0], bone: 'root', mirror: true, bevel: 0.004 }).extrude([x + 0.012, y, z], llama(0.62), 0.035, { color: '#ffd84a', emit: 0.35 }, { rot: [0, 90, 0], bone: 'root', mirror: true, bevel: 0.004 }); }
  }
  return s;
}

/** Varias figuras juntas en una sola escultura, cada una a su tamaño: [{ ...pedido, cantidad, tam }] */
export function ensemble(list) {
  const all = list.flatMap((q) => copies(q, Math.max(1, Math.min(6, Math.round(q.cantidad || 1))))).slice(0, 8); if (all.length === 1) return compose(all[0]);
  const figs = all.map((q) => { const spec = posado(compose(q), q.accion), b = sketch(spec).bounds, h = statureOf(q) ** 0.62 * (q.tam || 1), k = h / Math.max(b.size[1], 0.5 * Math.max(b.size[0], b.size[2])); return { spec, b, k, w: Math.max(b.size[0], b.size[2] * 0.7) * k }; });
  const rows = figs.length > 5 ? [figs.filter((_, i) => i % 2 === 0), figs.filter((_, i) => i % 2)] : [figs], s = new Sculpt([...new Set(all.map((q) => q.nombre || get(q.id).name))].join(' y '), { rig: 'objeto', res: 60 });
  rows.forEach((row, r) => { let x = -row.reduce((a, f) => a + f.w * 1.04, 0) / 2 + (r ? 0.3 : 0); for (const f of row) { s.use(f.spec, { at: [x + f.w * 0.52 - f.b.center[0] * f.k, -f.b.lo[1] * f.k, -r * 0.9], scale: f.k }); x += f.w * 1.04; } });
  s.view = { yaw: 14, pitch: 12 }; return s;
}

const TUCK = { 'pata1.L': { r: [-80, 0, 0] }, 'pata1.R': { r: [-80, 0, 0] }, 'pata2.L': { r: [76, 0, 0] }, 'pata2.R': { r: [76, 0, 0] } }; // el bichito se sienta con las patitas recogidas

// Sube una figura encima de otra
function ride(rider, mount, id, postura) {
  const up = sketch(mount).bounds; let lying = false;
  if (['arma', 'objeto'].includes(get(id).category) && up.size[1] > 2.4 * Math.max(up.size[0], up.size[2])) { const flat = new Sculpt(mount.name, { rig: 'flotante', res: mount.res }); flat.use(mount, { rot: [-90, 0, 0], at: [0, 0.34, up.center[1]] }); mount = flat; lying = true; } // la escoba se monta tumbada
  if (postura === 'lie' && rider.bones.some((b) => b.name === 'pierna.L')) { const t = posado(rider, 'lie'); let q = t; if (up.size[0] > up.size[2]) { q = new Sculpt(rider.name, { rig: 'objeto', res: rider.res }); q.use(t, { rot: [0, 90, 0] }); } q.anchors ||= {}; const f = ride(q, mount, id, 'tumbado'); f.view = { yaw: 30, pitch: 22 }; return f; }
  const m = sketch(mount), r = sketch(rider), o = postura === 'tumbado' ? { k: 0.95 } : postura === 'encima' ? { k: 0.62 } : SEAT[id] || {}, mb = m.bounds, rb = r.bounds, animal = mount.anchors.lomo && !['vehiculo', 'lugar', 'mueble'].includes(get(id).category);
  const k = (o.k ?? (animal ? 0.72 : 0.6)) * Math.min(1.25, Math.max(mb.size[2], mb.size[0], 0.8) / 1.5) * (1.45 / Math.max(0.6, postura === 'tumbado' ? Math.max(...rb.size) : rb.size[1], rider.rig === 'bichito' ? 1.65 : 0)); // el bichito es más ancho que alto
  const x = 0, z = animal ? mount.anchors.lomo.at[2] : mb.center[2] * 0.6 + (get(id).category === 'mueble' && o.sit ? mb.size[2] * 0.12 : 0);
  const seat = o.y ?? (animal ? mount.anchors.lomo.at[1] : surfaceAt(m, 1, x, z)), top = seat > -1e9 ? seat : mb.hi[1];
  const stub = rider.rig === 'bichito', sit = !['encima', 'tumbado'].includes(postura) && (o.sit || animal || (postura === 'sit' && !lying)) && (stub || rider.bones.some((b) => b.name === 'pierna.L')), sink = stub ? 0.16 : (o.sink ?? (sit ? 0.3 : 0)) * rb.size[1] * (sit && !animal ? 0.9 : sit ? 0.95 : 1);
  const s = new Sculpt(rider.name, { rig: mount.rig, res: mount.res });
  s.bones = mount.bones.map((b) => ({ ...b })); s.materials = mount.materials; s.parts = mount.parts; s.eyes = mount.eyes; s.lines = mount.lines; s.groups = mount.groups; s.lights = mount.lights;
  s.use(rider, { at: [x - rb.center[0] * k, top - (rb.lo[1] + sink) * k, z], scale: k, bone: s.bones.some((b) => b.name === 'torso') ? 'torso' : undefined, rot: o.side ? [0, 62, 0] : [0, 0, 0], detail: 1, ...(sit ? { pose: stub ? TUCK : SIT } : {}) });
  s.view = animal ? { yaw: 58, pitch: 14 } : lying ? { yaw: 62, pitch: 10 } : { yaw: 42, pitch: 14 };
  const head = rider.anchors.cabeza;
  if (head) s.anchor('cabeza', [x + head.at[0] * k, top + (head.at[1] - rb.lo[1] - sink) * k, z + head.at[2] * k], { size: head.size * k });
  return s;
}
export { revive };
register({ id: 'escultura', name: 'figura a medida', category: 'objeto', gender: 'f', make: ({ malla }) => revive(malla) }, { hidden: true }); // la que esculpe Claude pieza a pieza: viaja entera dentro del pedido

// Un concepto hecho de una petición: «un michibruja es un gato negro con sombrero de bruja»
export const fromRequest = (def, peticion) => register({ ...def, peticion, make: ({ color, color2, ...o } = {}) => compose({ ...peticion, ...(color ? { color, material: undefined } : {}), ...(color2 ? { color2 } : {}), opciones: { ...peticion.opciones, ...o }, nombre: def.name }, { depth: 1 }) });
for (const [id, [text, category, peticion, gender = 'm']] of Object.entries({ ...RECIPES, ...MITOS })) {
  if (catalog.has(id) || !catalog.has(peticion.id)) throw new Error(`Receta «${id}»: ${catalog.has(id) ? 'ya existe' : 'no hay ' + peticion.id}`);
  const [es, english] = text.split('|').map((t) => t.split(',').map((w) => w.trim())), b = get(peticion.id), def = { id, name: es[0], es, english, en: english[0], category, gender, view: b.view };
  if (b.libre !== 'persona') { fromRequest(def, peticion); continue; }
  // Un oficio hecho de una persona: «leñador» es un hombre con camisa de cuadros y hacha, y cada leñador es distinto
  const { color, color2, dibujo } = peticion, ropa = { ...(color ? { color } : {}), ...(color2 ? { color2 } : {}), ...(dibujo ? { dibujo } : {}) };
  register({ ...def, peticion, libre: 'persona', oficio: true, base: { quien: gender === 'f' ? 'chica' : 'chico', ...b.base, ...(gender === 'f' ? { quien: 'chica' } : {}), ...peticion.opciones, arriba: { ...(b.base.arriba || {}), ...(peticion.opciones?.arriba || {}), ...ropa } }, viste: { llevar: [...(b.viste?.llevar || []), ...(peticion.llevar || [])], sostener: [...(b.viste?.sostener || []).filter(() => !peticion.sostener), ...(peticion.sostener || [])] }, sobre: peticion.sobre, make: ({ color: k, color2: k2, ...o } = {}) => compose({ id, ...(k ? { color: k } : {}), ...(k2 ? { color2: k2 } : {}), ...(Object.keys(o).length ? { opciones: o } : {}) }, { depth: 1 }) });
}
