// Pedidos escritos a mano (los que mandan la guía del estudio y Claude): se revisan y se dejan en su forma exacta.
import { MATERIAL_NAMES, material } from '../sculpt/materials.js';
import { catalog, get, has } from '../library/catalog.js';
import { customFigure } from '../library/custom.js';
import { understand } from './understand.js';
import { plain, listText } from './text.js';

/** Un fallo que se le puede contar a quien lo ha pedido */
export class Lesson extends Error {}
export const fail = (m) => { throw new Lesson(m); };
export const pick = (o, ...names) => { for (const n of names) if (o[n] !== undefined && o[n] !== null) return o[n]; return undefined; };
export const num = (v, what, { min = -12, max = 12, def } = {}) => { if (v === undefined) return def; const n = typeof v === 'string' ? parseFloat(v) : v; if (!Number.isFinite(n)) fail(`${what} debe ser un número (he recibido ${JSON.stringify(v)})`); return Math.max(min, Math.min(max, n)); };

const KEYS = ['id', 'color', 'color2', 'material', 'dibujo', 'tonos', 'quitar', 'llevar', 'sostener', 'sobre', 'cara', 'opciones', 'azar', 'ejemplo', 'miembros', 'adornos', 'en', 'postura'], OWN = ['materiales', 'materials', 'ojos', 'eyes', 'huesos', 'bones', 'esqueleto', 'rig', 'lineas', 'lines', 'luces', 'lights', 'anclas', 'anchors'];
/** Nombre en español o inglés, o id → id del catálogo */
export function resolveName(name) {
  const raw = String(typeof name === 'object' && name ? name.id ?? name.nombre ?? '' : name ?? '').trim(); if (has(raw)) return raw; const p = plain(raw);
  for (const c of catalog.values()) if (c.es.some((n) => plain(n) === p) || c.english.some((n) => plain(n) === p)) return c.id; const q = understand(raw); if (q.sujetos?.length && !q.desconocidas?.length) return q.sujetos[0].id; return fail(`No conozco «${raw}»${q.sugerencias?.length ? `. ¿Quizá ${listText(q.sugerencias, 'o')}?` : ''}`);
}
const hexOf = (c, what) => { if (c === undefined || c === null) return undefined; if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase(); if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1).toLowerCase()].map((x) => x + x).join(''); const p = plain(c), hex = material({ color: p }).color; if (hex !== '#a0a0a8') return hex; const q = understand(`gato ${p}`).sujetos?.[0]?.color; return q || fail(`${what}: no conozco el color «${c}». Usa «#rrggbb» o un nombre como rojo, azul, verde…`); };
/** Revisa y normaliza una petición escrita a mano (la que manda Claude) */
export function cleanRequest(q) {
  if (typeof q === 'string') { const u = understand(q); if (!u.sujetos?.length) fail(u.respuesta || `No entiendo «${q}»`); return u.sujetos[0]; } if (!q || typeof q !== 'object') fail('Cada figura debe ser un nombre o un objeto con «id»');
  const custom = q.escultura || (pick(q, 'piezas', 'parts') || OWN.some((k) => q[k] !== undefined && k !== 'ojos') ? q : null); if (custom) { const { cantidad, tam, accion, ...extra } = q, based = pick(custom, 'basado_en', 'based_on') !== undefined, own = based ? {} : cleanRequest({ ...Object.fromEntries(KEYS.filter((k) => k !== 'id' && k !== 'opciones' && extra[k] !== undefined).map((k) => [k, extra[k]])), cantidad, tam, accion, id: 'gato' }); return { ...own, ...customFigure(custom) }; }
  if (pick(q, 'basado_en', 'based_on') !== undefined) q = { ...q, id: pick(q, 'basado_en', 'based_on') };
  const id = resolveName(pick(q, 'id', 'concepto', 'nombre_concepto', 'figura') ?? fail('Falta «id»: qué figura es')), o = { id }, what = `«${get(id).name}»`; for (const k of Object.keys(q)) if (KEYS.includes(k) && k !== 'id' && q[k] !== undefined && q[k] !== null) o[k] = q[k];
  for (const k of ['color', 'color2']) if (o[k] !== undefined) o[k] = hexOf(o[k], what); if (o.material !== undefined && !MATERIAL_NAMES.includes(o.material)) { const m = understand(`gato de ${o.material}`).sujetos?.[0]?.material; if (!m) fail(`${what}: no conozco el material «${o.material}». Hay: ${MATERIAL_NAMES.join(', ')}`); o.material = m; }
  if (o.dibujo !== undefined) { const D = { rayas: 'stripes', manchas: 'spots', lunares: 'speckle', cuadros: 'checker', estrellas: 'stars', degradado: 'gradient', escamas: 'scales', marmol: 'marble' }, d = D[plain(o.dibujo)] || o.dibujo; if (!Object.values(D).includes(d)) fail(`${what}: no conozco el dibujo «${o.dibujo}». Hay: ${Object.keys(D).join(', ')}`); o.dibujo = d; }
  if (o.cara !== undefined) { const f = { feliz: 'feliz', contento: 'feliz', happy: 'feliz', triste: 'triste', sad: 'triste', enfadado: 'enfadado', angry: 'enfadado', dormido: 'dormido', sleepy: 'dormido' }[plain(o.cara)]; if (!f) fail(`${what}: la cara puede ser feliz, triste, enfadado o dormido`); o.cara = f; } if (o.tonos) o.tonos = Object.fromEntries(Object.entries(o.tonos).map(([k, c]) => [k, hexOf(c, `${what}, ${k}`)]));
  for (const k of ['llevar', 'sostener']) if (o[k]) { o[k] = (Array.isArray(o[k]) ? o[k] : [o[k]]).slice(0, 8).map((w) => cleanRequest(typeof w === 'string' ? { id: w } : w)); if (!o[k].length) delete o[k]; } if (o.sobre) o.sobre = cleanRequest(typeof o.sobre === 'string' ? { id: o.sobre } : o.sobre); if (o.quitar) o.quitar = (Array.isArray(o.quitar) ? o.quitar : [o.quitar]).map((x) => { try { return resolveName(x); } catch { return plain(x); } });
  if (o.azar !== undefined) o.azar = Math.abs(Math.round(num(o.azar, 'azar', { min: -1e9, max: 1e9 }))) % 999983; if (o.ejemplo !== undefined && !(o.ejemplo = !!o.ejemplo)) delete o.ejemplo;
  if (o.opciones && (typeof o.opciones !== 'object' || Array.isArray(o.opciones))) delete o.opciones; if (id === 'escultura') { if (!o.opciones?.malla) fail('A la figura a medida le faltan las «piezas»'); if (q.nombre) o.nombre = String(q.nombre).slice(0, 48); o.genero = q.genero === 'f' ? 'f' : 'm'; } const n = pick(q, 'cantidad', 'count'), t = pick(q, 'tam', 'tamano', 'size'); if (n !== undefined && n > 1) o.cantidad = Math.round(num(n, 'cantidad', { min: 1, max: 12 })); if (t !== undefined) o.tam = num(t, 'tam', { min: 0.3, max: 3 }); if (q.accion) o.accion = String(q.accion); return o;
}
