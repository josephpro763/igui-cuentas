// Compositor: elige armonía, inventa motivos, los desarrolla y los orquesta según el estilo.
import { Rng } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { MODES, MODE_NAMES, NOTE_NAMES, parseChord, scaleOver, notesIn, nearest, voicing, isMinor } from './theory.js';
import { STYLES, BASSES, RHYTHMS, GM, GM_DRUMS } from './styles.js';
import { RATE, secs, playNote, playVoz, playDrum, reverb, echo, chorus, filter, master, writeWAV, VOICES } from './synth.js';
import { cantarMuestra } from './voz-muestra.js';

// Letras sencillas (sílabas separadas por «-»), para cuando se pide que Igui cante con letra
const LETRAS = {
  base: ['la vi-da es pa-ra so-ñar', 'pin-ta el cie-lo de co-lor', 'con i-gui voy a cre-ar', 'ba-ja el sol so-bre el mar', 'un mun-do nue-vo por ha-cer', 'bri-lla la luz al des-per-tar', 'jun-tos va-mos a ju-gar', 'ca-mi-na-mos sin pa-rar'],
  alegre: ['ho-la mun-do de co-lor', 'sal-ta y bai-la sin pa-rar', 'hoy el di-a es de re-ir', 'to-do bri-lla al des-per-tar', 'ven con-mi-go a vo-lar', 'can-ta fuer-te y a bai-lar'],
  triste: ['la llu-via ca-e so-bre mi', 'te re-cuer-do en el a-dios', 'so-lo que-da el co-ra-zon', 'el vien-to lle-va mi voz', 'ba-jo la lu-na si-go a-qui'],
};
const quitaAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Una sílaba cantable: su vocal (para los formantes) y su consonante de ataque
function troza(p) { const s = quitaAcento(p.toLowerCase()); let v = 'a'; for (const ch of s) if ('aeiou'.includes(ch)) { v = ch; break; } const c = s[0] && !'aeiou'.includes(s[0]) ? s[0] : ''; return { c, v, txt: p }; }
function letraDe(mood, rng) {
  const grupo = /alegre|feliz|divertid|optimista/.test(mood || '') ? 'alegre' : /triste|melancol|oscur|dramatic|nostalg/.test(mood || '') ? 'triste' : 'base';
  const banco = [...LETRAS[grupo], ...LETRAS.base], start = rng.int(0, banco.length - 1), lineas = banco.slice(start).concat(banco.slice(0, start));
  const sil = []; for (const l of lineas) for (const w of l.split(' ')) for (const p of w.split('-')) sil.push(troza(p));
  return { sil, texto: lineas.map((l) => l.replace(/-/g, '')).join('\n') };
}

const mod12 = (n) => ((n % 12) + 12) % 12;
export const MUSIC_STYLES = Object.fromEntries(Object.entries(STYLES).map(([id, s]) => [id, s.name]));

// ------------------------------------------------------------ forma

// Reparte los compases en secciones con su energía (1 a 4)
function plan(bars, loop, short) {
  if (short || bars <= 4) return [{ name: 'A', bars, energy: 4, end: !loop }];
  const body = [['A', 2], ['A', 3], ['B', 4], ['P', 1], ['A', 4], ['B', 4], ['A', 3], ['P', 2], ['B', 4], ['A', 4]], out = [];
  let left = bars;
  if (loop) {
    const seq = bars <= 8 ? [['A', 4]] : bars <= 16 ? [['A', 3], ['B', 4]] : bars <= 24 ? [['A', 2], ['A', 3], ['B', 4]] : body;
    for (let i = 0; left > 0; i++) { const [name, energy] = seq[i % seq.length], n = Math.min(left, 8); out.push({ name, bars: n, energy }); left -= n; }
    return out;
  }
  const intro = bars >= 16 ? 4 : 0, outro = bars >= 12 ? 4 : 0; left -= intro + outro;
  if (intro) out.push({ name: 'I', bars: intro, energy: 1 });
  const seq = left <= 8 ? [['A', 4]] : left <= 16 ? [['A', 3], ['B', 4]] : body;
  for (let i = 0; left > 0; i++) { const [name, energy] = seq[i % seq.length], n = Math.min(left, 8); out.push({ name, bars: n, energy }); left -= n; }
  if (outro) out.push({ name: 'F', bars: outro, energy: 2, end: true }); else out[out.length - 1].end = true;
  return out;
}

/** Cuántos compases caben en ese tiempo: de cuatro en cuatro, y uno más para el acorde final. Si se pide un tiempo
 *  exacto, el tempo cede un poco (nunca más de un 9 %) y un bucle puede llevar media vuelta de propina. */
function fitBars({ seconds, bar, loop, exact }) {
  const room = Math.max(1, seconds - (loop ? 0 : 2.8)), off = ([k, e]) => Math.abs(Math.log(room / ((k + e) * bar))), list = [], extras = loop ? [0] : exact ? [0, 1] : [1];
  for (let k = 4; k <= 600; k += 4) { for (const e of extras) list.push([k, e]); if (k * bar > room * 1.5) break; }
  if (exact && room < 4 * bar * 0.92) list.push([2, 0], [3, 0], ...(loop ? [] : [[2, 1]])); // sintonías de pocos segundos
  let best = list.reduce((a, b) => (off(b) < off(a) ? b : a)); if (exact && off(best) > Math.log(1.09)) best = [best, ...list.map(([k]) => [k, 2])].reduce((a, b) => (off(b) < off(a) ? b : a));
  return { bars: best[0], extra: best[1], stretch: exact ? clamp(((best[0] + best[1]) * bar) / room, 0.92, 1.09) : 1 };
}
const pickProgression = (book, mode, rng) => { const list = book[mode] || book[isMinor(mode) ? 'menor' : 'mayor'] || Object.values(book)[0]; return rng.pick(list); };

// Convierte «i VI-VII III V» en acordes con su sitio, repitiendo hasta llenar la sección
function harmony(text, mode, bars, beats) {
  const cells = text.trim().split(/\s+/), out = [];
  for (let b = 0; b < bars; b++) { const parts = cells[b % cells.length].split('-'); parts.forEach((s, k) => out.push({ at: b * beats + (k * beats) / parts.length, len: beats / parts.length, chord: parseChord(s, mode) })); }
  return out;
}
const chordAt = (list, t) => { let c = list[0]; for (const x of list) if (x.at <= t + 1e-6) c = x; return c; };

// ------------------------------------------------------------ melodía

// Un motivo es ritmo + contorno: eso es lo que se repite y hace que se recuerde
function motif(rng, cells) {
  const rhythm = [...rng.pick(cells), ...rng.pick(cells)], steps = [];
  let sum = 0, last = 0;
  for (let i = 0; i < rhythm.length; i++) {
    let s = rng.weighted([[1, 5], [-1, 5], [0, 1.6], [2, 2.2], [-2, 2.2], [3, 0.9], [-3, 0.7], [4, 0.45]]);
    if (Math.abs(last) >= 3) s = -Math.sign(last) * rng.pick([1, 1, 2]); // tras un salto se vuelve por grados
    if (Math.abs(sum + s) > 5) s = -s;
    steps.push(s); sum += s; last = s;
  }
  return { rhythm, steps, start: rng.pick([0, 0, 1, 2]) };
}
const vary = (m, rng) => { const s = [...m.steps], n = s.length; for (let i = Math.max(1, n - 3); i < n; i++) if (rng.chance(0.7)) s[i] = -s[i] || rng.pick([1, -1]); return { ...m, steps: s }; };

function melody({ rng, chords, bars, beats, key, mode, opt, cells, final, shift = 0 }) {
  const notes = [], phrases = Math.max(1, Math.ceil(bars / 2)), a = motif(rng, cells), b = motif(rng, cells), c = motif(rng, cells);
  const form = phrases >= 4 ? rng.pick([[a, vary(a, rng), a, b], [a, b, a, c], [a, a, b, vary(a, rng)], [a, b, vary(a, rng), c]]) : [a, b];
  const lo = opt.lo + shift, hi = opt.hi + shift, mid = (lo + hi) / 2;
  let cur = mid + rng.range(-3, 3);
  for (let p = 0; p < phrases; p++) {
    const m = form[p % form.length], close = p === phrases - 1, half = !close && p % 2 === 1; let t = p * 2 * beats;
    const phrase = [];
    for (let i = 0; i < m.rhythm.length; i++) {
      const d = m.rhythm[i], len = Math.abs(d), rest = d < 0 || (i > 1 && opt.rest && rng.chance(opt.rest * 0.6)); if (t >= bars * beats - 1e-6) break;
      const ch = chordAt(chords, t).chord, scale = notesIn(scaleOver(ch, mode), key, lo - 2, hi + 2), tones = notesIn(ch.pcs, key, lo - 2, hi + 2);
      if (i === 0) cur = nearest(tones, cur * 0.55 + (mid + m.start) * 0.45);
      else { let k = scale.indexOf(nearest(scale, cur)) + m.steps[i]; if (k < 0) k = 1; if (k >= scale.length) k = scale.length - 2; cur = scale[k]; }
      const strong = t % 2 < 1e-6 || len >= 1; if (strong && !tones.includes(cur)) { const n = nearest(tones, cur); if (Math.abs(n - cur) <= 2 || rng.chance(0.6)) cur = n; }
      if (!rest) phrase.push({ t, d: len, n: cur, v: 0.72 + (t % beats === 0 ? 0.16 : t % 1 === 0 ? 0.07 : 0) + rng.range(-0.04, 0.04) });
      t += len;
    }
    // Las frases respiran: la última nota se alarga y reposa donde toca
    const tail = phrase[phrase.length - 1];
    if (tail && (close || half)) {
      const ch = chordAt(chords, tail.t).chord, goal = close && final ? [0] : ch.pcs; tail.n = nearest(notesIn(goal.length ? goal : ch.pcs, key, lo - 2, hi + 2), tail.n);
      tail.d = Math.max(tail.d, Math.min(2, (p + 1) * 2 * beats - tail.t)); tail.v += 0.05; cur = tail.n;
    }
    notes.push(...phrase);
  }
  if (opt.chroma) for (let i = 1; i < notes.length; i++) { const x = notes[i], y = notes[i - 1]; if (y.d >= 0.5 && x.t - y.t <= y.d + 0.01 && rng.chance(opt.chroma)) { const g = 0.25; y.d -= g; notes.splice(i, 0, { t: x.t - g, d: g, n: x.n - 1, v: x.v * 0.7 }); i++; } }
  return notes;
}

// Segunda voz derivada de la melodía
function counter(kind, mel, { chords, key, mode, layer, rng, bars, beats }) {
  const lo = layer.lo, hi = layer.hi || layer.lo + 18, out = [];
  if (kind === 'larga') {
    let cur = (lo + hi) / 2; for (const c of chords) { const tones = notesIn(c.chord.pcs, key, lo, hi); cur = nearest(tones, cur + rng.pick([-3, 0, 2, 3])); out.push({ t: c.at, d: c.len * 0.98, n: cur, v: 0.6 }); }
    return out;
  }
  if (kind === 'eco') { // contesta en los huecos con la cola de la frase
    for (let b = 1; b < bars; b += 2) { const from = (b - 1) * beats, src = mel.filter((m) => m.t >= from && m.t < from + beats).slice(0, 4); for (const m of src) { const t = m.t + beats + (beats === 4 ? 2 : 1) - 0; if (t < bars * beats && t < (b + 1) * beats) out.push({ t, d: Math.min(0.9, m.d), n: fit(m.n + 12, lo, hi), v: 0.5 }); } }
    return out;
  }
  for (const m of mel) {
    const ch = chordAt(chords, m.t).chord;
    if (kind === 'octava') out.push({ ...m, n: fit(m.n - 12, lo, hi), v: m.v * 0.75 });
    else { const scale = notesIn(scaleOver(ch, mode), key, lo - 5, hi + 12), k = scale.indexOf(nearest(scale, m.n)); out.push({ ...m, n: fit(scale[Math.max(0, k - 2)], lo, hi), v: m.v * 0.7 }); }
  }
  return out;
}
const fit = (n, lo, hi) => { while (n < lo) n += 12; while (n > hi) n -= 12; return n; };

// ------------------------------------------------------------ acompañamiento

function bassLine(layer, { chords, key, beats, bars, mode, rng, energy }) {
  const out = [], lo = layer.lo, at = (pc) => { let n = lo + mod12(pc + key - lo); if (n > lo + 9) n -= n - 12 >= lo - 4 ? 12 : 0; return n; };
  for (let i = 0; i < chords.length; i++) {
    const c = chords[i], next = chords[(i + 1) % chords.length], r = at(c.chord.bass), nr = at(next.chord.bass), fifth = (() => { const f = c.chord.shape.find((s) => s >= 6 && s <= 8) ?? 7; const n = r + f; return n > lo + 14 ? n - 12 : n; })();
    if (layer.bass === 'caminante') {
      const scale = notesIn(scaleOver(c.chord, mode), key, lo - 5, lo + 19); let k = r;
      for (let b = 0; b < c.len; b++) {
        if (b === 0) k = r; else if (b === c.len - 1) k = nr + (rng.chance(0.5) ? 1 : -1) * (rng.chance(0.65) ? 1 : 2); else { const up = nr >= r ? 1 : -1, idx = scale.indexOf(nearest(scale, k)); k = b === 2 && rng.chance(0.55) ? fifth : scale[clamp(idx + up * rng.pick([1, 1, 2]), 0, scale.length - 1)]; }
        out.push({ t: c.at + b, d: 0.92, n: k, v: 0.78 + (b % 2 ? 0.08 : 0) });
        if (rng.chance(0.12)) out.push({ t: c.at + b + 0.5, d: 0.35, n: k, v: 0.5 });
      }
      continue;
    }
    for (const [t, d, what] of BASSES[layer.bass]) {
      const scaled = beats === 3 && layer.bass !== 'vals' && layer.bass !== 'larga' ? t * 0.75 : t; if (scaled >= c.len - 1e-6) continue;
      const third = c.chord.shape.find((s) => s === 3 || s === 4) ?? 7;
      const n = what === 'r' ? r : what === 'o' ? r + 12 : what === '5' ? fifth : what === '3' ? r + third : what === '7' ? r + (c.chord.shape.find((s) => s === 10 || s === 11) ?? 12) : what === 'n' ? nr : nr + (nr > r ? -1 : 1) * (rng.chance(0.5) ? 1 : 2);
      out.push({ t: c.at + scaled, d: Math.min(layer.bass === 'larga' ? c.len * 0.98 : d, c.len - scaled), n, v: (t === 0 ? 0.9 : 0.76) * (energy < 2 ? 0.85 : 1) });
    }
  }
  return out;
}

function chordLayer(layer, ctx) {
  const { chords, key, beats, rng, energy } = ctx, out = []; let prev = ctx.memory[layer.id] || null;
  const tones = (c) => { const v = voicing(c.chord, key, prev, layer.lo, layer.size || 3); prev = v; return v; };
  const ladder = (c, oct) => { let base = tones(c); if (layer.arp?.fromBass) { const lo = layer.lo, r = lo + mod12(c.chord.bass + key - lo); base = [r, ...notesIn(c.chord.pcs, key, r + 1, r + 12).slice(0, 3)]; } const all = []; for (let o = 0; o < oct; o++) all.push(...base.map((n) => n + 12 * o)); return [...new Set(all)].sort((a, b) => a - b); };
  let step = 0;
  for (const c of chords) {
    const end = c.at + c.len;
    if (layer.pad) { let v = tones(c); if (layer.open) v = [v[0], v[v.length - 1], v[0] + 12]; for (const n of v) out.push({ t: c.at, d: c.len * 0.99, n, v: 0.62 + energy * 0.04 }); } else if (layer.comp) {
      const v = tones(c), pat = layer.comp2 && rng.chance(0.45) ? layer.comp2 : layer.comp;
      for (const [t, d] of pat) { const at = beats === 3 && t >= 3 ? null : t; if (at === null || at >= c.len) continue; v.forEach((n, k) => out.push({ t: c.at + at + (layer.strum || 0) * k * (Math.round(at * 2) % 2 ? v.length - 1 - 2 * k < 0 ? 1 : 1 : 1), d: Math.min(d, c.len - at), n, v: (at % 1 === 0 ? 0.74 : 0.62) + rng.range(-0.05, 0.05) })); }
    } else if (layer.power) {
      const r = layer.lo + mod12(c.chord.root + key - layer.lo) - (mod12(c.chord.root + key - layer.lo) > 8 ? 12 : 0), n = Math.max(layer.lo - 3, r); for (const [t, d] of layer.power) if (t < c.len) for (const k of [0, 7, 12]) out.push({ t: c.at + t, d: Math.min(d, c.len - t), n: n + k, v: 0.8 });
    } else if (layer.arp) {
      const { rate, order, oct = 1, gate = 1, skip = 0 } = layer.arp, l = ladder(c, oct), n = l.length;
      for (let t = c.at; t < end - 1e-6; t += rate, step++) {
        const i = Math.round((t - c.at) / rate); if (skip && rng.chance(skip)) continue; let k;
        if (Array.isArray(order)) k = Math.min(n - 1, order[Math.round(t / rate) % order.length]); else if (order === 'sube') k = i % n; else if (order === 'baja') k = n - 1 - (i % n); else if (order === 'azar') k = rng.int(0, n - 1); else { const p = Math.max(1, 2 * n - 2), q = i % p; k = q < n ? q : p - q; }
        out.push({ t, d: Math.min(rate * gate, rate * gate), n: l[k], v: 0.66 + (i % Math.round(1 / rate) === 0 ? 0.12 : 0) + rng.range(-0.05, 0.05) });
      }
    } else if (layer.ost) {
      const { rate, steps } = layer.ost, r = layer.lo + mod12(c.chord.root + key - layer.lo), third = c.chord.shape.find((s) => s === 3 || s === 4) ?? 7, fifth = c.chord.shape.find((s) => s >= 6 && s <= 8) ?? 7, set = [0, fifth, third, 12];
      for (let t = c.at; t < end - 1e-6; t += rate) { const k = Math.round(t / rate) % steps.length; out.push({ t, d: rate * 0.85, n: r + set[steps[k]], v: k % Math.round(1 / rate) === 0 ? 0.85 : 0.62 }); }
    } else if (layer.cluster) { // racimo disonante que crece
      const r = layer.lo + mod12(c.chord.root + key - layer.lo); for (const k of [0, 1, 6]) out.push({ t: c.at + rng.range(0, 0.6), d: c.len * 0.9, n: r + k, v: 0.42 + rng.range(0, 0.2) });
    }
  }
  if (layer.drone) { const total = chords[chords.length - 1].at + chords[chords.length - 1].len, r = layer.lo + mod12(key - layer.lo); for (let t = 0; t < total; t += beats * 4) for (const k of layer.drone) out.push({ t, d: Math.min(beats * 4, total - t) * 0.99, n: r + k, v: 0.6 }); }
  ctx.memory[layer.id] = prev; return out;
}

function drumLine(style, { energy, bars, beats, rng, last, first }) {
  const sets = style.drums; if (!sets) return [];
  const level = Object.keys(sets).map(Number).filter((k) => k <= energy).sort((a, b) => b - a)[0]; if (!level) return [];
  const out = [], steps = beats * 4, set = sets[level], fill = Object.keys(set).find((k) => /caja|timbal/.test(k));
  for (let b = 0; b < bars; b++) {
    const filling = fill && (b === bars - 1 || (b % 8 === 7)) && energy >= 2;
    for (const [name, pat] of Object.entries(set)) for (let s = 0; s < steps; s++) {
      if (name === 'crash' && b % 4) continue; if (filling && s >= steps - 4 && /caja|bombo$/.test(name)) continue;
      const v = { x: 0.95, o: 0.62, '-': 0.32 }[pat[s % pat.length]]; if (v) out.push({ t: b * beats + s / 4, name, v: v * (s % 4 === 0 ? 1 : 0.9) + rng.range(-0.04, 0.04) });
    }
    if (filling) { const kind = rng.int(0, 2); for (let s = 0; s < 4; s++) if (kind !== 1 || s !== 1) out.push({ t: (b + 1) * beats - 1 + s / 4, name: kind === 2 && s > 1 && !/8$/.test(fill) ? 'timbal' : fill, v: 0.5 + s * 0.13 }); }
    if (style.rolls && energy >= 3 && b % 2) for (let k = 0; k < 6; k++) out.push({ t: b * beats + 3 + k / 6, name: 'platillo', v: 0.35 + k * 0.07 });
  }
  if (first && energy >= 3 && !/8$/.test(fill || '') && !set.crash) out.push({ t: 0, name: 'crash', v: 0.55 });
  if (last) out.push({ t: bars * beats - beats, name: set.crash || energy >= 3 ? 'crash' : Object.keys(set)[0], v: 0.6 });
  return out;
}

// ------------------------------------------------------------ canción

/**
 * Compone sin renderizar. opciones: { style, seconds, exact, seed, key, mode, bpm, loop, mood, instrument }
 */
export function composeSong({ style = 'aventura', seconds = 40, exact = false, seed = 1, key = null, mode = null, bpm = null, loop = false, mood = null, instrument = null, drums = true, punch = 1, ambience = null, voz = false, letra = false } = {}) {
  // Voz APAGADA: el código de canto está guardado, pero las canciones salen instrumentales. Pon VOZ_ACTIVA = true para reactivarla.
  const VOZ_ACTIVA = false;
  const canta = VOZ_ACTIVA && (voz || letra), lyr = canta && letra ? letraDe(mood, new Rng(`letra:${style}:${seed}`)) : null, lyrAt = { i: 0 };
  const st = STYLES[style]; if (!st) throw new Error('Estilo musical desconocido: ' + style);
  const rng = new Rng(`musica:${style}:${seed}`), beats = st.beats || 4;
  let modes = st.modes; const bright = Object.fromEntries(Object.entries(modes).filter(([m]) => !isMinor(m))), dark = Object.fromEntries(Object.entries(modes).filter(([m]) => isMinor(m)));
  if (/alegre|feliz|divertid|optimista/.test(mood || '')) modes = Object.keys(bright).length ? bright : { mayor: 1 };
  if (/triste|melancol|oscur|dramatic|nostalg/.test(mood || '')) modes = Object.keys(dark).length ? dark : { menor: 1 };
  const m = mode && MODES[mode] ? mode : rng.weighted(Object.entries(modes)), root = key ?? rng.int(0, 11), chordMode = st.chords || m;
  let tempo = bpm || Math.round(rng.range(...st.bpm)); if (!bpm && /tranquil|calma|relaj|triste|suave|lent/.test(mood || '')) tempo = Math.round(tempo * 0.9); if (!bpm && /rapid|energ|frenet|intens|accion/.test(mood || '')) tempo = Math.round(tempo * 1.1);
  tempo = clamp(tempo, 40, 220);
  const fit = st.short ? { bars: 4, extra: 0, stretch: 1 } : fitBars({ seconds, bar: (beats * 60) / tempo, loop, exact }), bars = fit.bars + fit.extra, sections = plan(fit.bars, loop, st.short); sections[sections.length - 1].bars += fit.extra; if (!bpm) tempo = Math.round(tempo * fit.stretch * 100) / 100; const barTime = (beats * 60) / tempo;
  const book = { A: pickProgression(st.a, chordMode, rng), B: pickProgression(st.b, chordMode, rng) }; book.I = book.A; book.P = pickProgression(st.b, chordMode, rng.fork('puente')); book.F = book.A;
  const tracks = new Map(), track = (id, voice, o = {}) => { if (!tracks.has(id)) tracks.set(id, { id, voice, drum: false, gain: 0.6, pan: 0, rev: 0, echo: 0, notes: [], ...o }); return tracks.get(id); };
  const themes = {}, memory = {}, mel = st.mel; let bar = 0;
  const lead = instrument && VOICES[instrument] ? instrument : mel.voice;

  sections.forEach((sec, si) => {
    const off = bar * beats, r = rng.fork(`${sec.name}${si}`), chords = harmony(book[sec.name], chordMode, sec.bars, beats), last = si === sections.length - 1;
    if (sec.end) { const tonic = parseChord(isMinor(chordMode) ? 'i' : 'I', chordMode); for (const c of chords) if (c.at >= (sec.bars - 1) * beats) c.chord = tonic; }
    // El tema A vuelve igual; el puente deja respirar
    const slot = sec.name === 'F' ? 'A' : sec.name;
    if (slot !== 'I' && (slot !== 'P' || sec.energy > 1)) {
      const id = `${slot}${sec.bars >= 8 ? 8 : 4}`;
      if (!themes[id]) themes[id] = melody({ rng: rng.fork('tema ' + id), chords, bars: sec.bars, beats, key: root, mode: m, opt: mel, cells: RHYTHMS[slot === 'B' ? mel.rb : mel.r], final: false, shift: slot === 'B' ? 2 : 0 });
      let theme = themes[id].filter((n) => n.t < sec.bars * beats).map((n) => ({ ...n }));
      if (sec.end) { theme = theme.filter((n) => n.t < (sec.bars - 1) * beats); theme.push({ t: (sec.bars - 1) * beats, d: beats, n: nearest(notesIn([0], root, mel.lo - 2, mel.hi + 2), theme.length ? theme[theme.length - 1].n : (mel.lo + mel.hi) / 2), v: 0.85 }); }
      const second = mel.alt && !instrument && sec.name === 'B', t = second ? track('segunda melodía', mel.alt, { gain: mel.gain * (canta ? 0.4 : 1), rev: mel.rev, echo: mel.echo || 0, lead: true, pan: 0.08 }) : track('melodía', lead, { gain: mel.gain * (canta ? 0.4 : 1), rev: mel.rev, echo: mel.echo || 0, lead: true });
      for (const n of theme) t.notes.push({ ...n, t: n.t + off });
      // Voz que canta la melodía (solo si se pide); baja las notas muy agudas para que sean cantables. Con letra, cada nota lleva su sílaba.
      if (canta) { const vt = track('voz', 'voz', { gain: 1.12, rev: 0.12, pan: 0, canta: true }), laVoc = ['a', 'a', 'o', 'a', 'e']; for (const n of theme) { const sung = n.n > 74 ? n.n - 12 : n.n < 50 ? n.n + 12 : n.n, nota = { ...n, n: sung, t: n.t + off, v: Math.min(1, n.v * 0.9) }; nota.syl = letra ? lyr.sil[lyrAt.i++ % lyr.sil.length] : { c: 'l', v: laVoc[lyrAt.i++ % laVoc.length] }; vt.notes.push(nota); } }
      sec.theme = theme;
    }
    for (const layer of st.layers) {
      if (sec.energy < (layer.min || 1) && !(sec.end && layer.bass)) continue;
      const ctx = { chords, key: root, mode: m, beats, bars: sec.bars, rng: r.fork(layer.id), energy: sec.energy, memory };
      const notes = layer.counter ? (sec.theme ? counter(layer.counter, sec.theme, { ...ctx, layer }) : []) : layer.bass ? bassLine(layer, ctx) : chordLayer(layer, ctx);
      const t = track(layer.id, layer.voice, layer); if (t.notes !== undefined && !Array.isArray(t.notes)) t.notes = [];
      for (const n of notes) { if (sec.end && n.t > (sec.bars - 1) * beats + 0.01) continue; if (sec.end && n.t >= (sec.bars - 1) * beats - 1e-6) n.d = beats; t.notes.push({ ...n, t: n.t + off }); }
    }
    if (st.drums && drums) { const t = track('batería', null, { drum: true, gain: (st.dg || 0.8) * punch, rev: st.gated ? 0.16 : 0.07 }); for (const n of drumLine(st, { energy: sec.energy, bars: sec.bars, beats, rng: r.fork('bateria'), last: sec.end, first: si > 0 })) { if (sec.end && n.t > (sec.bars - 1) * beats + 0.01) continue; t.notes.push({ ...n, t: n.t + off }); } }
    sec.start = bar; bar += sec.bars;
  });

  // La voz canta ligada (legato): cada sílaba dura hasta la siguiente, para que no suene separada.
  const vozT = tracks.get('voz'); if (vozT) { vozT.notes.sort((a, b) => a.t - b.t); for (let i = 0; i < vozT.notes.length - 1; i++) { const g = vozT.notes[i + 1].t - vozT.notes[i].t; if (g > 0) vozT.notes[i].d = Math.max(vozT.notes[i].d, g); } }
  const list = [...tracks.values()].filter((t) => t.notes.length).map((t) => ({ id: t.id, voice: t.voice, drum: t.drum, canta: !!t.canta, gain: t.gain, pan: t.pan || 0, rev: t.rev || 0, echo: t.echo || 0, chorus: !!t.chorus, duck: t.duck || 0, lead: !!t.lead, notes: t.notes.sort((a, b) => a.t - b.t) }));
  // Ajuste humano y balanceo
  const h = st.human ?? 0.5;
  for (const t of list) for (const n of t.notes) {
    const f = n.t % 1, base = Math.floor(n.t + 1e-6);
    if (st.swing && f > 1e-6) n.s = base + (f <= 0.5 ? (f / 0.5) * (0.5 + st.swing) : 0.5 + st.swing + ((f - 0.5) / 0.5) * (0.5 - st.swing));
    else if (st.swing16) { const e = Math.floor(n.t * 2 + 1e-6) / 2, g = n.t - e; n.s = g > 1e-6 && Math.abs(g - 0.25) < 0.02 ? e + 0.25 + st.swing16 : n.t; } else n.s = n.t;
    n.s += (h * rng.gauss() * 0.0045 * tempo) / 60; if (n.s < 0) n.s = 0; if (h && !t.drum) n.v = clamp(n.v * (1 + rng.gauss() * 0.03 * h), 0.1, 1);
  }
  const text = { key: NOTE_NAMES[root], mode: MODE_NAMES[m] };
  return { style, styleName: st.name, seed, bpm: tempo, beats, bars, key: root, mode: m, tonality: `${text.key} ${text.mode}`, loop, seconds: bars * barTime, sections: sections.map(({ name, bars: b, energy, start }) => ({ name, bars: b, energy, start })), progression: book.A, tracks: list, ...(ambience ? { ambience } : {}), ...(lyr ? { letra: lyr.texto } : {}) };
}

// ------------------------------------------------------------ render

// Lo que se oye detrás: lluvia, olas, viento o una hoguera, muy bajito para que mande la música
function fondo(L, R, que, r) {
  const N = L.length, w = { lluvia: 0.06, tormenta: 0.075, olas: 0.09, viento: 0.08, fuego: 0.03 }[que] || 0.06, lp = [0, 0], hp = [0, 0], a = { lluvia: 0.42, tormenta: 0.36, olas: 0.1, viento: 0.035, fuego: 0.05 }[que] || 0.3, gotas = { lluvia: 26, tormenta: 34, fuego: 9 }[que] || 0;
  for (let i = 0; i < N; i++) { const t = i / RATE, g = que === 'olas' ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.75)) ** 2 : que === 'viento' ? 0.55 + 0.45 * Math.sin(t * 0.5) * Math.sin(t * 0.17 + 1) : 1, z = w * g * (que === 'viento' ? 3.4 : que === 'olas' ? 1.7 : 1); for (let k = 0; k < 2; k++) { lp[k] += (r.next() * 2 - 1 - lp[k]) * a; hp[k] += (lp[k] - hp[k]) * 0.02; (k ? R : L)[i] += (lp[k] - hp[k]) * z; } }
  for (let j = 0, n = Math.round((N / RATE) * gotas); j < n && N > 2000; j++) { const at = r.int(0, N - 1200), p = r.next(), f = que === 'fuego' ? r.range(900, 2600) : r.range(1800, 5200), v = w * r.range(0.15, 0.55), len = que === 'fuego' ? 240 : 520; for (let i = 0; i < len; i++) { const s = Math.sin((i * f * Math.PI * 2) / RATE) * Math.exp(-i / (len * 0.2)) * v; L[at + i] += s * p; R[at + i] += s * (1 - p); } }
}

export function renderSong(song, { onProgress = null } = {}) {
  const st = STYLES[song.style], beat = 60 / song.bpm, body = song.bars * song.beats * beat, tail = song.loop ? 3 : 2.8, N = secs(body + tail);
  const L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N), rng = new Rng('render' + song.seed);
  let kicks = null; const drums = song.tracks.find((t) => t.drum);
  if (st.pump && drums) { // la mezcla respira con el bombo
    kicks = new Float32Array(N).fill(1); const w = secs(Math.min(0.32, beat * 0.8)); for (const n of drums.notes) if (/^bombo/.test(n.name)) { const at = secs(n.s * beat); for (let i = 0; i < w && at + i < N; i++) { const g = 1 - st.pump * (1 - i / w) ** 1.6; if (g < kicks[at + i]) kicks[at + i] = g; } }
  }
  song.tracks.forEach((t, ti) => {
    const buf = new Float32Array(N), seed = rng.fork(t.id);
    if (t.drum) for (const n of t.notes) playDrum(buf, Math.max(0, secs(n.s * beat) - 1), n.name, n.v);
    else if (t.canta) for (const n of t.notes) cantarMuestra(buf, Math.max(0, secs(n.s * beat) - 1), n.n, Math.max(0.04, n.d * beat), n.v, n.syl, seed);
    else for (const n of t.notes) playNote(buf, Math.max(0, secs(n.s * beat) - 1), n.n, Math.max(0.04, n.d * beat), n.v, t.voice, seed);
    if (!t.drum && !/bajo|contrabajo/.test(t.voice)) filter(buf, t.voice === 'piano' ? 70 : 110, 'high', 0.7);
    if (t.duck && kicks) for (let i = 0; i < N; i++) buf[i] *= 1 - (1 - kicks[i]) * t.duck;
    const g = t.gain * 0.34, a = ((t.pan + 1) * Math.PI) / 4, gl = Math.cos(a) * Math.SQRT2 * g, gr = Math.sin(a) * Math.SQRT2 * g;
    if (t.chorus) { const [l, r] = chorus(buf); for (let i = 0; i < N; i++) { L[i] += l[i] * gl; R[i] += r[i] * gr; } } else for (let i = 0; i < N; i++) { L[i] += buf[i] * gl; R[i] += buf[i] * gr; }
    if (t.echo) { const [l, r] = echo(buf, beat * 0.75, 0.42); for (let i = 0; i < N; i++) { L[i] += l[i] * g * t.echo * 1.5; R[i] += r[i] * g * t.echo * 1.5; } }
    if (t.rev) for (let i = 0; i < N; i++) send[i] += buf[i] * g * t.rev;
    onProgress?.((ti + 1) / (song.tracks.length + 2));
  });
  const [rl, rr] = reverb(send, { size: st.room || 0.75, damp: 0.35 }), wet = 2.6 * (st.wet ?? 0.8); for (let i = 0; i < N; i++) { L[i] += rl[i] * wet; R[i] += rr[i] * wet; }
  if (song.ambience) fondo(L, R, song.ambience, rng.fork('fondo'));
  if (st.vinyl) { const r = rng.fork('vinilo'); let lp = 0; for (let i = 0; i < N; i++) { lp += (r.next() - 0.5 - lp) * 0.2; const crack = r.next() < 0.00011 ? (r.next() - 0.5) * 0.35 : 0, v = (lp * 0.02 + crack) * st.vinyl; L[i] += v; R[i] += v * 0.9; } }
  if (st.scrape) { const r = rng.fork('roces'), k = Math.max(1, Math.round(body / 14)); for (let j = 0; j < k; j++) { const b = new Float32Array(secs(2.6)); playNote(b, 0, r.int(74, 92), 2, 0.5, { wave: 'saw', voices: 3, det: 0.9, a: 1.2, d: 0.2, s: 0.8, r: 0.5, lp: 2600, vib: 1.4, gain: 0.3 }, r); const at = secs(r.range(3, Math.max(4, body - 4))), p = r.range(0.2, 0.8); for (let i = 0; i < b.length && at + i < N; i++) { L[at + i] += b[i] * st.scrape * 0.22 * p; R[at + i] += b[i] * st.scrape * 0.22 * (1 - p); } } }
  if (st.warm) { filter(L, st.warm, 'low', 0.6); filter(R, st.warm, 'low', 0.6); }
  let l = L, r = R;
  if (song.loop) { const n = secs(body); l = L.slice(0, n); r = R.slice(0, n); for (let i = n; i < N && i - n < n; i++) { l[i - n] += L[i]; r[i - n] += R[i]; } } // la cola vuelve al principio: bucle perfecto
  master(l, r); if (!song.loop) { const f = secs(1.6), n = l.length; for (let i = 0; i < f; i++) { const g = i / f; l[n - 1 - i] *= g; r[n - 1 - i] *= g; } }
  onProgress?.(1);
  return { left: l, right: r, seconds: l.length / RATE };
}

// ------------------------------------------------------------ MIDI

export function writeMIDI(song) {
  const PPQ = 480, chunk = (id, bytes) => { const h = Buffer.alloc(8); h.write(id, 0, 'latin1'); h.writeUInt32BE(bytes.length, 4); return Buffer.concat([h, Buffer.from(bytes)]); };
  const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; }, text = (kind, s) => { const b = [...Buffer.from(s, 'utf8')]; return [0, 0xff, kind, ...vlq(b.length), ...b]; };
  const us = Math.round(60e6 / song.bpm), chunks = [], end = song.bars * song.beats * PPQ;
  chunks.push(chunk('MTrk', [...text(3, `Igui - ${song.styleName}`), 0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, song.beats, 2, 24, 8, 0, 0xff, 0x2f, 0]));
  let ch = 0;
  for (const t of song.tracks) {
    const c = t.drum ? 9 : ch % 16 === 9 ? ++ch % 16 : ch % 16, ev = []; if (!t.drum) ch++;
    for (const n of t.notes) { const note = t.drum ? GM_DRUMS[n.name] ?? 38 : clamp(Math.round(n.n), 0, 127), a = Math.max(0, Math.round((n.s ?? n.t) * PPQ)), b = Math.min(end + PPQ * 2, a + Math.max(30, Math.round((t.drum ? 0.2 : n.d) * PPQ) - 6)), v = clamp(Math.round(n.v * 112), 1, 127); ev.push([a, 1, [0x90 | c, note, v]], [b, 0, [0x80 | c, note, 0]]); }
    ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const out = [...text(3, t.id)]; if (!t.drum) out.push(0, 0xc0 | c, GM[t.voice] ?? 0); out.push(0, 0xb0 | c, 10, clamp(Math.round(64 + t.pan * 60), 0, 127));
    let last = 0; for (const [at, , b] of ev) { out.push(...vlq(at - last), ...b); last = at; } out.push(0, 0xff, 0x2f, 0); chunks.push(chunk('MTrk', out));
  }
  const head = Buffer.alloc(14); head.write('MThd', 0, 'latin1'); head.writeUInt32BE(6, 4); head.writeUInt16BE(1, 8); head.writeUInt16BE(chunks.length, 10); head.writeUInt16BE(PPQ, 12);
  return Buffer.concat([head, ...chunks]);
}

export function songFiles(song, audio) {
  return [{ id: 'audio', file: 'musica.wav', mime: 'audio/wav', data: writeWAV([audio.left, audio.right]), main: true }, { id: 'midi', file: 'partitura.mid', mime: 'audio/midi', data: writeMIDI(song) }, ...(song.letra ? [{ id: 'letra', file: 'letra.txt', mime: 'text/plain', data: Buffer.from(song.letra, 'utf8') }] : [])];
}
