// Figuras esculpidas a medida, pieza a pieza: así puede Claude hacer algo que no está en el catálogo.
// Solo valen para esa creación: van guardadas dentro de su ficha.
import { Sculpt, buildModel } from '../sculpt/sculpt.js';
import { RIGS } from '../sculpt/animate.js';
import { MATERIAL_NAMES, PATTERNS, material } from '../sculpt/materials.js';
import { compose, revive, withAnchors } from './compose.js';
import { resolveName, cleanRequest, fail, pick, num } from '../brain/request.js';
import { plain } from '../brain/text.js';

// ---------------------------------------------------------------- lectura tolerante

const vec = (v, what, len = 3, def) => { if (v === undefined) return def; if (typeof v === 'number') v = Array(len).fill(v); if (!Array.isArray(v) || v.length < len) fail(`${what} debe ser una lista de ${len} números`); return v.slice(0, len).map((x) => num(x, what)); };
const points = (v, what, { len = 3, min = 2, extra = 0 } = {}) => { if (!Array.isArray(v) || v.length < min || v.length > 200) fail(`${what} debe tener entre ${min} y 200 puntos`); return v.map((p) => { if (!Array.isArray(p) || p.length < len) fail(`Cada punto de ${what} necesita ${len} números`); return p.slice(0, len + extra).map((x) => num(x, what)); }); };
const rotation = (v) => (v === undefined ? undefined : typeof v === 'number' ? [0, v, 0] : vec(v, 'giro').map((x) => x));

const SHAPE = { bola: 'ball', esfera: 'ball', ball: 'ball', sphere: 'ball', elipse: 'ball', caja: 'box', box: 'box', cubo: 'box', cilindro: 'cyl', cylinder: 'cyl', cyl: 'cyl', disco: 'cyl', cono: 'cone', cone: 'cone', anillo: 'torus', torus: 'torus', aro: 'torus', torno: 'lathe', lathe: 'lathe', miembro: 'limb', limb: 'limb', extremidad: 'limb', capsula: 'limb', tubo: 'tube', tube: 'tube', silueta: 'extrude', extrude: 'extrude', contorno: 'extrude', hoja: 'leaf', leaf: 'leaf', pluma: 'leaf', petalo: 'leaf', roca: 'rock', rock: 'rock', cristal: 'crystal', crystal: 'crystal', gema: 'gem', gem: 'gem', figura: 'use', use: 'use', concepto: 'use' };
const EYES = { punto: 'dot', dot: 'dot', grande: 'big', big: 'big', rendija: 'slit', slit: 'slit', cerrado: 'closed', closed: 'closed' };

function readMaterial(m, what) {
  if (typeof m === 'string') { if (!m.startsWith('#') && !MATERIAL_NAMES.includes(m)) { try { return { color: material(m).color }; } catch { /* sigue */ } } return m; }
  if (!m || typeof m !== 'object') fail(`El material de ${what} debe ser un color «#rrggbb», un acabado o un objeto`);
  const o = {}, base = pick(m, 'base', 'acabado'), dibujo = pick(m, 'dibujo', 'pattern', 'patron'); if (base !== undefined) { if (!MATERIAL_NAMES.includes(base)) fail(`No conozco el acabado «${base}». Hay: ${MATERIAL_NAMES.join(', ')}`); o.base = base; }
  if (dibujo !== undefined && dibujo !== null) { const real = { rayas: 'stripes', manchas: 'spots', lunares: 'speckle', cuadros: 'checker', degradado: 'gradient', ladrillos: 'bricks', tejas: 'tiles', madera: 'wood', tablas: 'planks', escamas: 'scales', ruido: 'noise', pelo: 'fur', marmol: 'marble', estrellas: 'stars', hierba: 'grass', hojas: 'leaf', ventanas: 'windows', adoquines: 'cobble', arcoiris: 'rainbow' }[plain(dibujo)] || dibujo; if (!PATTERNS.includes(real)) fail(`No conozco el dibujo «${dibujo}». Hay: ${PATTERNS.join(', ')}`); o.pattern = real; }
  for (const [k, names] of Object.entries({ color: ['color'], color2: ['color2'], axis: ['axis', 'eje'] })) { const v = pick(m, ...names); if (v !== undefined) o[k] = v; }
  for (const [k, names, min, max] of [['rough', ['rough', 'aspereza'], 0, 1], ['metal', ['metal'], 0, 1], ['emit', ['emit', 'brillo'], 0, 4], ['emit2', ['emit2', 'brillo2'], 0, 4], ['glass', ['glass', 'vidrio'], 0, 0.95], ['sss', ['sss', 'translucido'], 0, 1], ['scale', ['scale', 'escala'], 0.1, 60], ['amount', ['amount', 'cantidad'], 0, 1], ['from', ['from', 'desde'], -12, 12], ['to', ['to', 'hasta'], -12, 12]]) { const v = pick(m, ...names); if (v !== undefined) o[k] = num(v, k, { min, max }); }
  for (const k of ['color', 'color2']) if (o[k] !== undefined && !/^#[0-9a-f]{6}$/i.test(o[k])) { const hex = material({ color: String(o[k]) }).color; o[k] = hex; } return o;
}

/** De la descripción en JSON a una escultura de verdad */
export function sculptFrom(def) {
  const base = pick(def, 'basado_en', 'based_on', 'basado', 'base'); let s;
  const req = pick(def, 'peticion', 'request') || (base ? { ...def, id: resolveName(base) } : null);
  if (req) { s = compose(cleanRequest(req)); if (!(s instanceof Sculpt)) s = revive(s); } else s = new Sculpt(pick(def, 'nombre', 'name') || 'figura', { res: num(pick(def, 'detalle', 'res'), 'detalle', { min: 30, max: 90, def: 60 }) });
  const rig = pick(def, 'esqueleto', 'rig'); if (rig) { if (!RIGS[rig]) fail(`No conozco el esqueleto «${rig}». Hay: ${Object.keys(RIGS).join(', ')}`); s.rig = rig; } s.name = pick(def, 'nombre', 'name') || s.name; s.set({ group: undefined, bone: undefined, mirror: undefined, blend: undefined });
  for (const [name, m] of Object.entries(pick(def, 'materiales', 'materials') || {})) s.mat(name, readMaterial(m, `«${name}»`));
  const bones = pick(def, 'huesos', 'bones') || {}, list = Array.isArray(bones) ? bones.map((b) => [pick(b, 'nombre', 'name'), [pick(b, 'padre', 'parent') || 'root', pick(b, 'en', 'at')]]) : Object.entries(bones).map(([n, b]) => [n, Array.isArray(b) ? b : [pick(b, 'padre', 'parent') || 'root', pick(b, 'en', 'at')]]);
  if (list.length > 60) fail('Una figura puede tener 60 huesos como mucho'); for (const [n, [parent, at]] of list) { const p = vec(at, `el hueso «${n}»`); if (/\.L$/.test(n) || !/\.R$/.test(n)) (/\.L$/.test(n) ? s.bones2(n.slice(0, -2), String(parent).replace(/\.[LR]$/, ''), p) : s.bone(n, parent, p)); } // «ala.L» crea también «ala.R»
  const names = new Set(s.bones.map((b) => b.name)), boneOf = (o, what) => { const b = pick(o, 'hueso', 'bone'); if (b === undefined) return undefined; if (!names.has(b)) fail(`${what} usa el hueso «${b}», que no existe. Hay: ${[...names].join(', ')}`); return b; };
  const matOf = (o, what) => { const m = pick(o, 'material', 'mat', 'color'); if (m === undefined) return Object.keys(s.materials)[0] || '#c9b8a6'; if (typeof m === 'string') { if (s.materials[m]) return m; if (/^#[0-9a-f]{6}$/i.test(m) || MATERIAL_NAMES.includes(m)) return m; const known = material({ color: m }).color; if (known !== '#a0a0a8' || m === 'gris') return known; fail(`${what} usa el material «${m}», que no está en «materiales»`); } return readMaterial(m, what); };
  const parts = pick(def, 'piezas', 'parts') || []; if (!Array.isArray(parts)) fail('«piezas» debe ser una lista'); if (parts.length > 400) fail('Una figura puede tener 400 piezas como mucho');
  if (!parts.length && !req) fail('Hace falta al menos una pieza, o «basado_en» para partir de una figura conocida');
  parts.forEach((p, i) => {
    const what = `La pieza ${i + 1}`; if (!p || typeof p !== 'object') fail(`${what} debe ser un objeto`); const f = pick(p, 'forma', 'shape'), shape = SHAPE[plain(f)]; if (!shape) fail(`${what}: no conozco la forma «${f}». Hay: ${[...new Set(Object.keys(SHAPE).filter((k) => !/^(ball|sphere|box|cylinder|cyl|cone|torus|lathe|limb|tube|extrude|leaf|rock|crystal|gem|use)$/.test(k)))].join(', ')}`);
    const at = vec(pick(p, 'en', 'at', 'posicion'), `${what}, «en»`, 3, [0, 0, 0]), op = plain(pick(p, 'operacion', 'op') || ''), o = { bone: boneOf(p, what), rot: rotation(pick(p, 'giro', 'rot')), mirror: !!pick(p, 'espejo', 'mirror'), group: pick(p, 'grupo', 'group') };
    const blend = pick(p, 'fusion', 'blend'); if (o.group !== undefined) { o.group = String(o.group); o.blend = num(blend, 'fusion', { min: 0, max: 0.6, def: 0.08 }); } if (/^(cort|cut|pint|paint)/.test(op)) { if (!o.group) fail(`${what}: para cortar o pintar hace falta decir de qué «grupo»`); if (!['ball', 'box', 'cyl', 'torus', 'limb'].includes(shape)) fail(`${what}: solo se puede cortar o pintar con bola, caja, cilindro, anillo o miembro`); o.op = /^(cort|cut)/.test(op) ? 'cut' : 'paint'; } if (o.group === undefined) o.group = null;
    const mat = shape === 'use' ? null : matOf(p, what), size = (k, d) => num(pick(p, ...k), `${what}, «${k[0]}»`, { min: 0.002, max: 8, def: d }), round = num(pick(p, 'redondeo', 'round'), 'redondeo', { min: 0, max: 1 }); if (round !== undefined) o.round = round;
    const need = (v, k) => (v === undefined ? fail(`${what} (${f}) necesita «${k}»`) : v), r = size(['radio', 'r', 'radius']), h = size(['alto', 'h', 'height', 'largo']);
    switch (shape) {
      case 'ball': { const t = pick(p, 'tam', 'size', 'tamano') ?? r; s.ball(at, vec(need(t, 'tam'), what).map((x) => Math.max(0.004, Math.abs(x))), mat, o); break; }
      case 'box': s.box(at, vec(need(pick(p, 'tam', 'size', 'tamano'), 'tam'), what).map((x) => Math.max(0.004, Math.abs(x))), mat, o); break;
      case 'cyl': s.cyl(at, need(r, 'radio'), need(h, 'alto'), mat, { ...o, r2: size(['radio2', 'r2']) }); break;
      case 'cone': s.cone(at, need(r, 'radio'), need(h, 'alto'), mat, o); break;
      case 'torus': s.torus(at, need(r, 'radio'), size(['grosor', 'tube', 'thickness'], (r || 0.2) * 0.25), mat, o); break;
      case 'lathe': s.lathe(at, points(need(pick(p, 'perfil', 'profile'), 'perfil'), `${what}, «perfil»`, { len: 2, min: 2 }).map(([a, b]) => [Math.max(0, a), b]), mat, o); break;
      case 'limb': case 'tube': { const w = size(['radio', 'r', 'radius'], 0.05), path2 = points(need(pick(p, 'camino', 'path'), 'camino'), `${what}, «camino»`, { len: 3, extra: 1 }).map((q) => (q.length > 3 ? [q[0], q[1], q[2], Math.max(0.003, Math.abs(q[3]))] : [...q, w])); s[shape](path2, mat, o); break; }
      case 'extrude': { const out = points(need(pick(p, 'contorno', 'outline'), 'contorno'), `${what}, «contorno»`, { len: 2, min: 3 }), turn = out.reduce((a, q, k) => { const n = out[(k + 1) % out.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0); s.extrude(at, turn < 0 ? out.reverse() : out, size(['fondo', 'depth'], 0.06), mat, { ...o, bevel: num(pick(p, 'bisel', 'bevel'), 'bisel', { min: 0, max: 0.2, def: 0 }) }); break; }
      case 'leaf': s.leaf(at, need(h, 'largo'), size(['ancho', 'width'], h * 0.4), mat, { ...o, bend: num(pick(p, 'curva', 'bend'), 'curva', { min: -160, max: 160, def: 20 }), thick: 0.02 }); break;
      case 'rock': s.rock(at, vec(pick(p, 'tam', 'size') ?? r ?? 0.2, what).map(Math.abs), mat, { ...o, seed: i + 1 }); break;
      case 'crystal': case 'gem': s[shape](at, need(r, 'radio'), need(h, 'alto'), mat, o); break;
      case 'use': { const id = resolveName(pick(p, 'id', 'figura_id', 'nombre', 'concepto') ?? fail(`${what} (figura) necesita «id»`)), color = pick(p, 'color'); s.use(compose({ id, ...(color ? { color: material({ color }).color } : {}) }, { depth: 1 }), { at, rot: o.rot, bone: o.bone, mirror: o.mirror, scale: num(pick(p, 'escala', 'scale'), 'escala', { min: 0.01, max: 6, def: 1 }) }); break; }
      default:
    }
  });
  for (const e of pick(def, 'ojos', 'eyes') || []) { const st = pick(e, 'estilo', 'style'), style = st === undefined ? 'big' : EYES[plain(st)] || fail(`No conozco los ojos «${st}». Hay: punto, grande, rendija, cerrado`), at = vec(pick(e, 'en', 'at'), 'los ojos'); s.eye(at, num(pick(e, 'radio', 'r'), 'radio del ojo', { min: 0.01, max: 1, def: 0.05 }), { style, mirror: pick(e, 'espejo', 'mirror') ?? Math.abs(at?.[0] ?? 0) > 0.001, bone: boneOf(e, 'Un ojo'), ...(pick(e, 'color', 'iris') ? { iris: material({ color: pick(e, 'color', 'iris') }).color } : {}), dir: vec(pick(e, 'hacia', 'dir'), 'hacia', 3, [Math.sign(at[0]) * 0.12, 0, 1]) }); }
  for (const l of pick(def, 'lineas', 'lines') || []) s.line(points(pick(l, 'camino', 'path'), 'una línea'), num(pick(l, 'radio', 'r', 'grosor'), 'grosor', { min: 0.002, max: 0.2, def: 0.011 }), matOf(l, 'Una línea'), { bone: boneOf(l, 'Una línea'), mirror: !!pick(l, 'espejo', 'mirror') });
  for (const l of pick(def, 'luces', 'lights') || []) s.light(vec(pick(l, 'en', 'at'), 'una luz'), material({ color: pick(l, 'color') || '#ffd27a' }).color, num(pick(l, 'fuerza', 'power'), 'fuerza', { min: 0, max: 4, def: 1 }));
  for (const [name, a] of Object.entries(pick(def, 'anclas', 'anchors') || {})) { const o = Array.isArray(a) ? { en: a } : a; s.anchor(name, vec(pick(o, 'en', 'at'), `el ancla «${name}»`), { size: num(pick(o, 'tam', 'size'), 'tam', { min: 0.05, max: 4, def: 0.9 }), bone: boneOf(o, `El ancla «${name}»`) || (names.has('cabeza') && ['cabeza', 'cara'].includes(name) ? 'cabeza' : 'root') }); }
  const v = pick(def, 'vista', 'view'); if (v) s.view = { yaw: num(pick(v, 'giro', 'yaw'), 'giro', { min: -180, max: 180, def: 22 }), pitch: num(pick(v, 'picado', 'pitch'), 'picado', { min: -80, max: 89, def: 14 }) }; return s;
}

// Mueve y escala la escultura entera: así da igual en qué medidas la describan
function transform(s, k, dy) {
  const P = (p) => p && [p[0] * k, (p[1] + dy) * k, p[2] * k, ...p.slice(3).map((r) => r * k)], N = (v) => (Array.isArray(v) ? v.map((x) => x * k) : v === undefined ? v : v * k);
  for (const p of s.parts) { if (p.at || !p.path) p.at = P(p.at || [0, 0, 0]); if (p.path) p.path = p.path.map(P); for (const f of ['size', 'r', 'r2', 'h', 'tube', 'length', 'width', 'depth', 'blend', 'round', 'bevel', 'thick', 'tip']) if (p[f] !== undefined && !(f === 'tip' && p.shape === 'crystal')) p[f] = N(p[f]); if (p.profile) p.profile = p.profile.map(([a, b]) => [a * k, b * k]); if (p.outline) p.outline = p.outline.map(([a, b]) => [a * k, b * k]); if (p.shape === 'use') p.scale = N(p.scale ?? 1); }
  for (const e of s.eyes) { e.at = P(e.at); e.r *= k; } for (const l of s.lines) { l.path = l.path.map(P); l.r *= k; } for (const a of Object.values(s.anchors)) { a.at = P(a.at); a.size *= k; } for (const b of s.bones) if (b.parent !== null) b.at = P(b.at); for (const l of s.lights) l.at = P(l.at);
  // Los dibujos dependen de la posición: se reescalan con la figura
  const redraw = (m) => { const r = material(m); if (!r.pattern) return m; const o = { ...(typeof m === 'string' ? (MATERIAL_NAMES.includes(m) ? { base: m } : { color: m }) : m), scale: r.scale / k }, up = (r.axis || 'y') === 'y'; for (const f of ['from', 'to']) if (r[f] !== undefined || r.pattern === 'gradient') o[f] = ((r[f] ?? (f === 'to' ? 1 : 0)) + (up ? dy : 0)) * k; return o; };
  for (const n of Object.keys(s.materials)) s.materials[n] = redraw(s.materials[n]);
  for (const p of [...s.parts, ...s.lines]) if (p.mat && !s.materials[p.mat]) p.mat = redraw(p.mat);
  return s;
}
function prove(s) { const m = buildModel(s, { detail: 0.6 }), t = m.idx.length / 3; if (!t) fail('La figura no tiene nada que ver: todas sus piezas han quedado vacías'); if (t > 260000) fail('La figura es demasiado compleja'); if (![...m.bounds.lo, ...m.bounds.hi].every(Number.isFinite)) fail('Alguna pieza tiene medidas imposibles'); return m.bounds; }

/** De la descripción de Claude a un pedido normal: { id: 'escultura', nombre, genero, opciones: { malla } } */
export function customFigure(def) {
  const nombre = String(pick(def, 'nombre', 'name') || 'figura a medida').trim().slice(0, 48), genero = /^f/.test(pick(def, 'genero', 'gender') || '') || (!pick(def, 'genero') && /a$/.test(nombre.split(' ')[0])) ? 'f' : 'm';
  let s = sculptFrom({ ...def, nombre }); const b = prove(s), size = Math.max(...b.size), k = size > 3.2 || size < 0.5 ? 1.4 / size : 1, dy = pick(def, 'apoyar') === false ? 0 : -b.lo[1]; if (k !== 1 || Math.abs(dy) > 0.015) s = transform(s, k, dy); withAnchors(s);
  return { id: 'escultura', nombre, genero, opciones: { malla: JSON.parse(JSON.stringify(s.toJSON())) } };
}

export const GUIDE = `CÓMO ESCULPIR UNA FIGURA A MEDIDA
Si algo no está en el catálogo, esculpe tú la figura y ponla en «figura» (o «figuras») de pixel_art, modelo_3d, imagen o pack_personaje. Vale solo para esa creación; para usarla otra vez, mándala de nuevo.
Medidas: el suelo es y=0, la figura mira hacia +Z y mide 1–2 unidades de alto. +X es SU izquierda (a la derecha de quien la mira de frente). Los giros van en grados [x,y,z].
La figura es: { nombre, genero:'m'|'f', materiales, piezas, ojos, … }. Con basado_en:"gato" las piezas se añaden a una figura del catálogo (que puede llevar color, llevar, quitar…).
materiales: { cuerpo: { color:"#e89a4a", base:"piel", dibujo:"rayas", color2:"#8a5a3d", escala:5, brillo:0 } }  · acabados: ${MATERIAL_NAMES.join(', ')} · dibujos: rayas manchas lunares cuadros degradado ladrillos tejas madera tablas escamas ruido pelo marmol estrellas hierba hojas ventanas adoquines arcoiris
piezas: [{ forma, en:[x,y,z], material, giro:[x,y,z], espejo:true (copia simétrica al otro lado), hueso, grupo, fusion }]
  bola {tam:[rx,ry,rz]} · caja {tam:[ancho,alto,fondo], redondeo} · cilindro {radio, alto, radio2} (centrado en «en», eje Y) · cono {radio, alto} (nace en «en» y sube) · anillo {radio, grosor} (mira a Z) · miembro {camino:[[x,y,z,radio],…]} (patas, brazos, colas) · tubo {camino} · torno {perfil:[[radio,y],…]} (jarrones, copas) · silueta {contorno:[[x,y],…], fondo} (placas con forma) · hoja {largo, ancho, curva} (alas, pétalos, orejas) · roca {tam} · cristal {radio, alto} · gema {radio, alto} · figura {id:"corona", escala, color} (usa otra figura del catálogo)
  Las bolas, cajas, cilindros, anillos y miembros con el mismo «grupo» se funden como arcilla (fusion 0.04–0.15): úsalo para cuerpos y cabezas. operacion:"cortar" o "pintar" quita o tiñe parte de un grupo.
ojos: [{ en:[0.12,1.0,0.3], radio:0.05, estilo:"grande"|"punto"|"rendija"|"cerrado", color, hueso }]  (se duplican solos al otro lado) · lineas: [{ camino, grosor, material }] para bocas y bigotes
Para que se anime: esqueleto (${Object.keys(RIGS).join(', ')}) y huesos: { torso:["root",[0,0.5,0]], cabeza:["torso",[0,0.9,0.1]], "pierna.L":["root",[0.13,0.4,0]] } (los .L crean su .R). Bípedos: torso cabeza brazo codo pierna rodilla. Cuadrúpedos: torso cabeza pataD corvaD pataT corvaT cola1…5 oreja. Aves: torso cabeza ala ala2 pierna cola1. Peces: cola1 cola2 aleta. Vehículos: ruedaD ruedaT helice rotor. Cada pieza dice a qué hueso va.
anclas: { cabeza:[0,1.3,0], cara:[0,1,0.3], cuello:[…], lomo:[…], mano:[…] } para poder ponerle sombreros y cosas (si faltan, se calculan).
Consejo: cuerpo y cabeza grandes y redondos, pocas piezas claras, colores con contraste; mira la imagen y corrige.`;
