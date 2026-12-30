// Encargos con todos los detalles (los que mandan Claude y el estudio): se revisan y se convierten en plan.
import { understand, describe, titleOf, TIPOS, estiloPara } from '../brain/understand.js';
import { cleanRequest, Lesson } from '../brain/request.js';
import { plain, listText } from '../brain/text.js';
import { PLACES, PLACE_NAMES, HOURS, WEATHERS } from '../scene/places.js';
import { FORMATS } from '../scene/world.js';
import { IMAGE_STYLES } from '../scene/image.js';
import { STYLES as SPRITE_STYLES, VIEWS } from '../sprite/sprites.js';
import { MODEL_STYLES } from '../three/models.js';
import { MUSIC_STYLES } from '../audio/music.js';
import { SFX_NAMES } from '../audio/sfx.js';
import { VOICES, DRUMS } from '../audio/synth.js';
import { LETTERS, MODES } from '../audio/theory.js';

export { Lesson, TIPOS };
const fail = (m) => { throw new Lesson(m); }, isSet = (v) => v !== undefined && v !== null && v !== '';

export const ACCIONES = { idle: 'respirar', walk: 'caminar', run: 'correr', attack: 'atacar', jump: 'saltar', fly: 'volar', swim: 'nadar', dance: 'bailar', shake: 'temblar', spin: 'girar', wave: 'saludar', cheer: 'levantar los brazos', kick: 'chutar', point: 'señalar', think: 'pensar', sit: 'sentarse', kneel: 'arrodillarse', lie: 'tumbarse' };
const ACT = { quieto: 'idle', reposo: 'idle', respirar: 'idle', respirando: 'idle', caminar: 'walk', caminando: 'walk', andar: 'walk', andando: 'walk', correr: 'run', corriendo: 'run', atacar: 'attack', atacando: 'attack', ataque: 'attack', saltar: 'jump', saltando: 'jump', salto: 'jump', volar: 'fly', volando: 'fly', nadar: 'swim', nadando: 'swim', bailar: 'dance', bailando: 'dance', baile: 'dance', temblar: 'shake', temblando: 'shake', girar: 'spin', girando: 'spin', saludar: 'wave', saludando: 'wave', 'levantar los brazos': 'cheer', 'brazos arriba': 'cheer', chutar: 'kick', chutando: 'kick', patear: 'kick', señalar: 'point', señalando: 'point', pensar: 'think', pensando: 'think', sentarse: 'sit', sentado: 'sit', sentada: 'sit', arrodillarse: 'kneel', arrodillado: 'kneel', arrodillada: 'kneel', tumbarse: 'lie', tumbado: 'lie', tumbada: 'lie' };
export const actionOf = (v) => { const p = plain(v).trim(); if (/^(ninguna?|no|none|estatic[oa])$/.test(p)) return null; return ACCIONES[p] ? p : ACT[p] || fail(`No conozco la animación «${v}». Hay: ${Object.values(ACCIONES).join(', ')}`); };

// Una opción de una lista cerrada, por id o por su nombre
function choice(v, map, what, extra = {}) { const p = plain(v).trim(); if (map[v] !== undefined) return v; for (const [id, x] of Object.entries(map)) if (plain(id) === p || plain(typeof x === 'string' ? x : x?.name || '') === p) return id; if (extra[p]) return extra[p]; return fail(`${what}: no conozco «${v}». Hay: ${Object.keys(map).join(', ')}`); }
const whole = (v, what, min, max) => { const n = Math.round(Number(v)); if (!Number.isFinite(n)) fail(`${what} debe ser un número`); if (n < min || n > max) fail(`${what} debe estar entre ${min} y ${max} (he recibido ${v})`); return n; };
const real = (v, what, min, max) => { const n = Number(v); if (!Number.isFinite(n)) fail(`${what} debe ser un número`); if (n < min || n > max) fail(`${what} debe estar entre ${min} y ${max} (he recibido ${v})`); return n; };
const label = (v, what, max = 120) => { const s = String(v).trim(); if (s.length > max) fail(`${what} es demasiado largo (máximo ${max} letras)`); return s; };
export const placeOf = (v) => { if (PLACES[v]) return v; const p = plain(v).replace(/^(en |el |la |un |una )+/, ''); for (const [id, n] of Object.entries(PLACE_NAMES)) if (plain(n) === p || plain(n).replace(/^(el |la |un |una )/, '') === p || plain(id) === p) return id; const u = understand(`un paisaje de ${v}`); return u.entorno || understand(`un gato en ${v}`).entorno || fail(`No conozco el lugar «${v}». Hay: ${Object.keys(PLACES).join(', ')}`); };

/** figuras: 'texto', { id, … } o una lista mezclada */
export function subjectsOf(v, { max = 12 } = {}) {
  const list = Array.isArray(v) ? v : [v], out = []; for (const q of list) { if (typeof q === 'string') { const u = understand(q); if (!u.sujetos?.length) fail(u.tipo === 'duda' ? u.respuesta : `No veo ninguna figura en «${q}»`); if (u.desconocidas?.length) fail(`En «${q}» no conozco ${listText(u.desconocidas.map((w) => `«${w}»`), 'ni')}. Dilo de otra forma o esculpe tú la figura con «piezas».`); out.push(...u.sujetos); } else { const r = cleanRequest(q); if (r.accion) r.accion = actionOf(r.accion); out.push(r); } } if (out.length > max) fail(`Demasiadas figuras (máximo ${max})`); return out;
}

function finish(p) { for (const k of Object.keys(p)) if (p[k] === undefined || p[k] === null || p[k] === false) delete p[k]; if (p.dibujo) { p.resumen = `Dibujo a mano de ${p.dibujo.ancho}×${p.dibujo.alto}${p.dibujo.fotogramas.length > 1 ? `, ${p.dibujo.fotogramas.length} fotogramas` : ''}`; p.titulo = p.nombre || 'Dibujo'; delete p.sujetos; return p; } p.resumen = p.partitura ? `Partitura propia: ${p.partitura.tracks.length} pistas, ${p.partitura.bars} compases a ${p.partitura.bpm} bpm` : describe(p); p.titulo = titleOf(p); return p; }
function common(a, p) {
  if (isSet(a.nombre)) p.nombre = label(a.nombre, 'El nombre', 60); if (isSet(a.rotulo)) p.rotulo = label(a.rotulo, 'El rótulo', 90); if (isSet(a.semilla)) p.semilla = whole(a.semilla, 'La semilla', 0, 2147483647); if (isSet(a.variaciones) && Number(a.variaciones) > 1) p.variaciones = whole(a.variaciones, 'Las variaciones', 1, p.tipo === 'sprite' ? 8 : 4); p.texto = isSet(a.texto) ? label(a.texto, 'El texto', 1200) : p.texto; return p;
}
const figures = (a) => { const v = a.figuras ?? a.figura ?? a.sujetos; return isSet(v) ? subjectsOf(v) : []; };
function measures(a, p, max) { if (isSet(a.ancho) || isSet(a.alto)) { p.ancho = whole(a.ancho ?? a.alto, 'El ancho', 8, max); p.alto = whole(a.alto ?? a.ancho, 'El alto', 8, max); } else if (isSet(a.tamano)) p.tamano = whole(a.tamano, 'El tamaño', 8, max); }
const QUALITY = { baja: 1, media: 1, alta: 1, maxima: 1 };

export const ORDERS = {
  sprite(a) {
    const p = { tipo: 'sprite', sujetos: figures(a) }; if (isSet(a.dibujo)) p.dibujo = drawing(a.dibujo); else if (!p.sujetos.length) fail('Dime qué figura quieres («figura»)'); measures(a, p, 512); if (isSet(a.animacion)) p.anim = actionOf(a.animacion); if (isSet(a.fotogramas)) p.fotogramas = whole(a.fotogramas, 'Los fotogramas', 2, 32); if (isSet(a.ms)) p.ms = whole(a.ms, 'Los milisegundos', 20, 2000);
    if (isSet(a.direcciones) && Number(a.direcciones) > 1) p.direcciones = Number(a.direcciones) > 4 ? 8 : 4; if (isSet(a.vista)) p.vista = choice(a.vista, VIEWS, 'La vista'); if (isSet(a.estilo)) p.estilo = choice(a.estilo, SPRITE_STYLES, 'El estilo', { gameboy: 'consola', pixel: 'igui', normal: 'igui' }); if (isSet(a.colores)) p.colores = whole(a.colores, 'Los colores', 2, 256);
    if (isSet(a.fondo) && a.fondo !== 'transparente') p.fondo = cleanRequest({ id: 'gato', color: a.fondo }).color; return finish(common(a, p));
  },
  imagen(a) {
    const p = { tipo: 'imagen', sujetos: figures(a) }; if (isSet(a.lugar)) p.entorno = placeOf(a.lugar); if (!p.sujetos.length && !p.entorno) fail('Dime al menos una figura o un lugar'); if (isSet(a.hora)) p.hora = choice(a.hora, HOURS, 'La hora', { 'de dia': 'dia', 'de noche': 'noche' }); if (isSet(a.clima)) p.clima = choice(a.clima, WEATHERS, 'El clima'); if (isSet(a.estilo)) p.estilo = choice(a.estilo, IMAGE_STYLES, 'El estilo'); if (isSet(a.formato)) p.formato = choice(a.formato, FORMATS, 'El formato');
    measures(a, p, 2048); if (p.tamano) { p.ancho = p.alto = p.tamano; delete p.tamano; } if (isSet(a.camara)) p.camara = choice(a.camara, { cerca: 1, lejos: 1, alta: 1, baja: 1 }, 'La cámara'); if (a.animada) { p.animada = true; if (isSet(a.fotogramas)) p.fotogramas = whole(a.fotogramas, 'Los fotogramas', 4, 24); } if (isSet(a.animacion)) { p.anim = actionOf(a.animacion); for (const s of p.sujetos) s.accion ||= p.anim; } if (isSet(a.calidad)) p.calidad = choice(a.calidad, QUALITY, 'La calidad'); if (isSet(a.colores)) p.colores = whole(a.colores, 'Los colores', 2, 256); if (!p.sujetos.length) delete p.sujetos; return finish(common(a, p));
  },
  modelo(a) {
    const p = { tipo: 'modelo', sujetos: figures(a) }; if (a.diorama || isSet(a.lugar)) p.diorama = true; if (isSet(a.lugar)) p.entorno = placeOf(a.lugar); if (!p.sujetos.length && !p.entorno) fail('Dime qué figura quieres («figura») o un lugar para el diorama'); if (isSet(a.estilo)) p.estilo = choice(a.estilo, MODEL_STYLES, 'El estilo', { voxeles: 'voxel', liso: 'suave', normal: 'suave', 'low poly': 'lowpoly' }); if (isSet(a.calidad)) p.calidad = choice(a.calidad, QUALITY, 'La calidad'); if (a.giro) p.giro = true; if (isSet(a.voxeles)) p.voxeles = whole(a.voxeles, 'Los vóxeles', 8, 126); if (isSet(a.altura)) p.altura = real(a.altura, 'La altura en milímetros', 5, 2000);
    if (isSet(a.formatos)) { const f = (Array.isArray(a.formatos) ? a.formatos : [a.formatos]).map((x) => choice(String(x).toLowerCase(), { glb: 1, obj: 1, stl: 1, vox: 1 }, 'El formato')); if (f.length) p.formatos = [...new Set(f)]; } if (!p.sujetos.length) delete p.sujetos; return finish(common(a, p));
  },
  musica(a) {
    if (isSet(a.pistas)) return finish(common(a, { tipo: 'musica', musica: { estilo: isSet(a.estilo) ? choice(a.estilo, MUSIC_STYLES, 'El estilo') : 'aventura', bucle: !!a.bucle, bpm: isSet(a.bpm) ? whole(a.bpm, 'El tempo', 30, 260) : 110 }, partitura: score(a) }));
    const m = {}, p = { tipo: 'musica', musica: m }; if (isSet(a.estilo)) { const u = MUSIC_STYLES[a.estilo] ? null : understand(`música ${a.estilo}`); m.estilo = u?.musica && !u.desconocidas ? u.musica.estilo : choice(a.estilo, MUSIC_STYLES, 'El estilo'); } if (isSet(a.animo)) { const mood = { alegre: 'alegre', feliz: 'alegre', triste: 'triste', melancolico: 'triste', melancolica: 'triste', tranquila: 'tranquila', tranquilo: 'tranquila', relajada: 'tranquila', intensa: 'intensa', intenso: 'intensa', energica: 'intensa', oscura: 'oscura', oscuro: 'oscura' }; m.animo = mood[plain(a.animo)] || fail(`El ánimo puede ser alegre, triste, tranquila, intensa u oscura`); }
    if (isSet(a.segundos)) m.segundos = real(a.segundos, 'La duración', 4, 300); if (isSet(a.bpm)) m.bpm = whole(a.bpm, 'El tempo', 40, 220); if (isSet(a.tono)) { const t = /^(do|re|mi|fa|sol|la|si|[a-g])\s*(#|b|sostenido|bemol)?\s*(mayor|menor|m)?$/.exec(plain(a.tono).trim()); if (!t) fail(`No entiendo el tono «${a.tono}». Ejemplos: «La menor», «Do», «F#»`); m.tono = (LETTERS[t[1]] + (/#|sost/.test(t[2] || '') ? 1 : t[2] ? 11 : 0)) % 12; if (t[3]) m.modo = t[3] === 'mayor' ? 'mayor' : 'menor'; }
    if (isSet(a.modo)) m.modo = choice(a.modo, MODES, 'El modo'); if (a.bucle) m.bucle = true; if (a.voz) m.voz = true; if (a.letra) { m.letra = true; m.voz = true; } if (isSet(a.instrumento)) m.instrumento = voiceOf(a.instrumento); if (a.bateria === false) m.bateria = false; if (!m.estilo) m.estilo = understand(`música ${m.animo || ''}`).musica?.estilo || 'aventura'; return finish(common(a, p));
  },
  efecto(a) {
    const v = a.efecto ?? a.id ?? a.nombre; if (!isSet(v)) fail('Dime qué efecto quieres («efecto»)'); let id = SFX_NAMES[v] ? v : Object.entries(SFX_NAMES).find(([, n]) => plain(n) === plain(v))?.[0]; const e = {}; if (!id) { const u = understand(`sonido de ${v}`); if (u.tipo !== 'efecto') fail(`No conozco el efecto «${v}». Hay: ${Object.keys(SFX_NAMES).join(', ')}`); Object.assign(e, u.efecto); id = u.efecto.id; } e.id = id; if (isSet(a.tono)) e.tono = real(a.tono, 'El tono', 0.25, 4); if (isSet(a.largo)) e.largo = real(a.largo, 'El largo', 0.25, 4); const { nombre: _n, ...rest } = a; return finish(common(a.efecto || a.id ? a : rest, { tipo: 'efecto', efecto: e }));
  },
  pack(a) { const p = { tipo: 'pack', sujetos: figures(a).slice(0, 1) }; if (!p.sujetos.length) fail('Dime de quién es el pack («figura»)'); delete p.sujetos[0].cantidad; if (isSet(a.lugar)) p.entorno = placeOf(a.lugar); if (isSet(a.hora)) p.hora = choice(a.hora, HOURS, 'La hora'); return finish(common(a, p)); },
};

export const voiceOf = (v) => { if (VOICES[v]) return v; const u = understand(`música con ${v}`); return u.musica?.instrumento || fail(`No conozco el instrumento «${v}». Hay: ${Object.keys(VOICES).join(', ')}`); };

// ---------------------------------------------------------------- dibujo a mano

/** { filas: ['..aa..', …] | fotogramas: [[…], […]], colores: { a: '#ff0000' }, ms } */
function drawing(d) {
  if (!d || typeof d !== 'object') fail('«dibujo» debe tener «filas» (o «fotogramas») y «colores»'); const frames = d.fotogramas || (d.filas ? [d.filas] : null); if (!Array.isArray(frames) || !frames.length || frames.length > 64) fail('El dibujo necesita «filas» (o de 1 a 64 «fotogramas», cada uno con sus filas)'); const map = {}; for (const [k, c] of Object.entries(d.colores || {})) { if ([...k].length !== 1 || k === '.' || k === ' ') fail(`Cada color se nombra con una sola letra (el punto y el espacio son transparentes): «${k}» no vale`); map[k] = cleanRequest({ id: 'gato', color: c }).color; }
  const rows = frames.map((f, n) => { const r = typeof f === 'string' ? f.split('\n') : f; if (!Array.isArray(r) || !r.length || r.length > 256) fail(`El fotograma ${n + 1} debe tener entre 1 y 256 filas`); return r.map((x, y) => { const s = String(x); if ([...s].length > 256) fail(`La fila ${y + 1} es demasiado larga (máximo 256)`); for (const ch of s) if (ch !== '.' && ch !== ' ' && !map[ch]) fail(`Fila ${y + 1}: la letra «${ch}» no está en «colores»`); return s; }); });
  const w = Math.max(...rows.flat().map((r) => [...r].length)), h = Math.max(...rows.map((r) => r.length)); if (!w) fail('El dibujo está vacío'); return { fotogramas: rows, colores: map, ancho: w, alto: h, ms: d.ms ? whole(d.ms, 'Los milisegundos', 20, 2000) : 120 };
}

// ---------------------------------------------------------------- partitura a mano

const NOTE = /^([a-g]|do|re|mi|fa|sol|la|si)(#|b|s)?(-?\d)?$/;
function pitch(t, octave, what) { const m = NOTE.exec(t.toLowerCase()); if (!m) fail(`${what}: no entiendo la nota «${t}». Ejemplos: C4, F#3, Bb5, Do4, Sol#3`); const o = m[3] !== undefined ? +m[3] : octave, n = 12 * (o + 1) + LETTERS[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0); if (n < 12 || n > 120) fail(`${what}: la nota «${t}» queda fuera del registro`); return n; }
/** «C4:1 E4:0.5 [C4 E4 G4]:2 R:1» → notas con su momento (en pulsos) */
export function notesOf(text, what = 'La pista') {
  const out = []; let t = 0, octave = 4; const re = /(\[[^\]]*\]|[^\s:\]]+)(?::([\d./]+))?(!)?/g, src = String(text).replace(/[|,]/g, ' '); for (let m; (m = re.exec(src));) { const [, body, len, loud] = m; let d = 1; if (len) { const [a, b] = len.split('/').map(Number); d = b ? a / b : a; } if (!(d > 0 && d <= 64)) fail(`${what}: duración imposible en «${m[0]}»`); if (/^[rs-]$/i.test(body) || /^(silencio|rest)$/i.test(body)) { t += d; continue; } for (const n of body.startsWith('[') ? body.slice(1, -1).trim().split(/\s+/) : [body]) { if (!n) fail(`${what}: acorde vacío`); const k = pitch(n, octave, what); octave = Math.floor(k / 12) - 1; out.push({ t, s: t, d: d * 0.96, n: k, v: loud ? 0.95 : 0.76 }); } t += d; if (out.length > 6000) fail(`${what}: demasiadas notas`); } return { notes: out, beats: t };
}
function score(a) {
  if (!Array.isArray(a.pistas) || !a.pistas.length || a.pistas.length > 16) fail('«pistas» debe tener entre 1 y 16 pistas'); const beats = isSet(a.compas) ? whole(String(a.compas).split('/')[0], 'El compás', 2, 7) : 4, tracks = []; let total = 0;
  a.pistas.forEach((p, i) => { const what = `La pista ${i + 1}`, { notes, beats: len } = notesOf(p.notas ?? fail(`${what} necesita «notas»`), what), rep = isSet(p.repetir) ? whole(p.repetir, `${what}, «repetir»`, 1, 64) : 1, all = []; if (!notes.length) fail(`${what} no tiene notas`); for (let r = 0; r < rep; r++) all.push(...notes.map((n) => ({ ...n, t: n.t + r * len, s: n.t + r * len }))); total = Math.max(total, len * rep); const v = voiceOf(p.instrumento || 'piano'); tracks.push({ id: label(p.nombre || p.instrumento || 'piano', what, 40), voice: v, drum: false, gain: 0.75 * (isSet(p.volumen) ? real(p.volumen, `${what}, «volumen»`, 0, 2) : 1), pan: isSet(p.pan) ? real(p.pan, `${what}, «pan»`, -1, 1) : 0, rev: isSet(p.sala) ? real(p.sala, `${what}, «sala»`, 0, 1) : 0.18, echo: isSet(p.eco) ? real(p.eco, `${what}, «eco»`, 0, 1) : 0, chorus: false, duck: 0, lead: i === 0, notes: all }); });
  const kit = { caja2: 'caja' }, D = a.bateria; if (D && typeof D === 'object') { const hits = []; const bars = Math.ceil(total / beats); for (const [name, pat] of Object.entries(D)) { const id = DRUMS[name] ? name : DRUMS[kit[name]] ? kit[name] : { kick: 'bombo', snare: 'caja', hat: 'platillo', hihat: 'platillo', charles: 'platillo', plato: 'crash', clap: 'palmas', tom: 'timbal' }[plain(name)]; if (!id || !DRUMS[id]) fail(`Batería: no conozco «${name}». Hay: ${Object.keys(DRUMS).join(', ')}`); const s = String(pat).replace(/[\s|]/g, ''); if (!s || !/^[xo.\-]+$/i.test(s)) fail(`Batería, «${name}»: usa x (fuerte), o (suave) y . (silencio), una letra por semicorchea`); for (let k = 0; k < bars * beats * 4; k++) { const v = { x: 0.95, o: 0.6 }[s[k % s.length].toLowerCase()]; if (v) hits.push({ t: k / 4, s: k / 4, name: id, v }); } } tracks.push({ id: 'batería', voice: null, drum: true, gain: 0.8, pan: 0, rev: 0.07, echo: 0, notes: hits.sort((x, y) => x.t - y.t) }); }
  const bars = Math.max(1, Math.ceil(total / beats - 1e-6)), bpm = isSet(a.bpm) ? whole(a.bpm, 'El tempo', 30, 260) : 110; if ((bars * beats * 60) / bpm > 600) fail('La canción dura más de diez minutos'); return { bpm, beats, bars, tracks };
}

// Lo mínimo para que un encargo sea válido mientras se revisan sus opciones
const NEED = { sprite: { figura: { id: 'gato' } }, modelo: { figura: { id: 'gato' } }, imagen: { lugar: 'pradera' }, pack: { figura: { id: 'gato' } }, efecto: { efecto: 'moneda' }, musica: {} };
/** Suma a un plan ya entendido lo que se ha elegido a mano en el estudio */
export function adjust(plan, opciones) {
  const a = Object.fromEntries(Object.entries(opciones || {}).filter(([, v]) => isSet(v) && v !== 'auto')); if (!Object.keys(a).length || !ORDERS[plan.tipo]) return plan;
  for (const k of ['figura', 'figuras', 'sujetos', 'efecto', 'pistas', 'dibujo']) if (a[k] !== undefined) fail(`«${k}» no es una opción`); const probe = ORDERS[plan.tipo]({ ...NEED[plan.tipo], ...a }), p = { ...plan };
  for (const [k, v] of Object.entries(probe)) { if (['tipo', 'sujetos', 'titulo', 'resumen', 'texto'].includes(k) || (k === 'entorno' && !a.lugar)) continue; if (k === 'musica' || k === 'efecto') { const { id: _i, estilo, ...rest } = v; p[k] = { ...p[k], ...rest, ...(a.estilo ? { estilo } : {}) }; if (a.bpm) delete p[k].ritmo; } else p[k] = v; }
  if (a.animacion) { const act = actionOf(a.animacion); if (act) p.anim = act; else delete p.anim; if (p.sujetos) p.sujetos = p.sujetos.map(({ accion, ...s }) => (act ? { ...s, accion: act } : s)); }
  if (probe.tamano) { delete p.ancho; delete p.alto; } else if (probe.ancho) delete p.tamano; if (p.tipo === 'modelo' && a.lugar) p.diorama = true; return finish(p);
}

/** De los datos de una herramienta al plan. `tipo` es el de TIPOS. */
export const orderFrom = (tipo, args = {}) => { const p = (ORDERS[tipo] || (() => fail(`No sé hacer «${tipo}»`)))(args || {}); if (p.tipo !== 'imagen' || p.estilo) return p; p.estilo = p.colores ? 'pixel' : estiloPara(p, plain(JSON.stringify(args)), true); return finish(p); };
