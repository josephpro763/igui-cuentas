// Efectos de sonido por capas: cada receta combina osciladores, ruido, barridos y envolventes.
import { Rng } from '../core/rng.js';
import { RATE, secs, WAVES, SVF, hz, playNote, reverb, writeWAV } from './synth.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// Valor de una curva de puntos repartidos por igual, con interpolación exponencial
const sweep = (list, t) => { if (typeof list === 'number') return list; const p = clamp(t, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(p)), f = p - i, a = list[i], b = list[i + 1]; return a > 0 && b > 0 ? a * (b / a) ** f : a + (b - a) * f; };

/**
 * Una capa: { at, dur, wave ('ruido' o una onda), f: frecuencias, a, dec, hold, gain, vib: [Hz, semitonos],
 *   arp: [semitonos], step, lp, hp, bp, q, fm: [razón, índice], trem: [Hz, prof], crush, drive, rate (ruido retro), chop }
 */
function layer(out, l, rng) {
  const { at = 0, dur = 0.3, wave = 'square', f = 440, a = 0.002, dec = 0, hold = 0, gain = 0.6, vib, arp, step = 0.06, lp, hp, bp, q = 0.8, fm, trem, crush, drive, rate, chop, shape = 1 } = l;
  const n = secs(dur), o = secs(at) - 1, L = lp ? new SVF() : null, H = hp ? new SVF() : null, B = bp ? new SVF() : null, w = WAVES[wave]; let p = rng.next() * (wave === 'sine' ? 0 : 1), m = 0, held = 0, cnt = 0, nv = 0, brown = 0;
  for (let i = 0; i < n && o + i < out.length; i++) {
    const t = i / RATE, u = i / n; let fr = sweep(f, u ** shape); if (arp) fr *= 2 ** (arp[Math.min(arp.length - 1, Math.floor(t / step))] / 12); if (vib) fr *= 2 ** ((Math.sin(TAU * vib[0] * t) * vib[1]) / 12);
    let x; if (wave === 'ruido') { if (rate) { cnt += sweep(rate, u) / RATE; if (cnt >= 1) { cnt %= 1; nv = rng.next() * 2 - 1; } x = nv; } else x = rng.next() * 2 - 1; } else if (wave === 'marron') { brown = (brown + (rng.next() * 2 - 1) * 0.06) * 0.996; x = brown * 3; } else { const dt = Math.min(0.45, fr / RATE); p = (p + dt) % 1; if (fm) { m = (m + dt * fm[0]) % 1; x = Math.sin(TAU * p + fm[1] * (fm[2] ? Math.exp(-t * fm[2]) : 1) * Math.sin(TAU * m)); } else x = w(p, dt); }
    if ((i & 7) === 0) { L?.set(clamp(sweep(lp, u), 30, 18000), q); H?.set(clamp(sweep(hp, u), 20, 18000), q); B?.set(clamp(sweep(bp, u), 30, 16000), q); }
    if (L) x = L.run(x); if (H) { H.run(x); x = H.high; } if (B) { B.run(x); x = B.band * 1.4; }
    if (drive) x = Math.tanh(x * drive); if (crush) { if (i % crush === 0) held = Math.round(x * 12) / 12; x = held; }
    let e = t < a ? t / a : dec ? (t < a + hold ? 1 : Math.exp(-(t - a - hold) * dec)) : 1 - Math.max(0, (t - a - hold) / Math.max(1e-3, dur - a - hold)); if (trem) e *= 1 - trem[1] * (0.5 + 0.5 * Math.sin(TAU * trem[0] * t)); if (chop && (t * chop) % 1 > 0.55) e *= 0.08;
    out[o + i] += x * e * gain * Math.min(1, (n - i) / 120);
  }
}
const notes = (list, voice, gap, dur, vel = 0.7) => list.map((n, i) => ({ note: n, voice, at: i * gap, dur, vel }));

// Recetas: (rng, k) => capas. `k` es el tono relativo que da variedad entre semillas
export const EFFECTS = {
  salto: ['salto', (r, k) => [{ wave: 'square', dur: 0.24, f: [260 * k, 420 * k, 760 * k], dec: 9, gain: 0.5, lp: 5200 }]],
  doblesalto: ['doble salto', (r, k) => [{ wave: 'square', dur: 0.14, f: [320 * k, 620 * k], dec: 12, gain: 0.45 }, { at: 0.1, wave: 'square', dur: 0.24, f: [480 * k, 1080 * k], dec: 10, gain: 0.5 }]],
  aterrizar: ['aterrizaje', (r, k) => [{ wave: 'sine', dur: 0.18, f: [170 * k, 50], dec: 18, gain: 0.9 }, { wave: 'ruido', dur: 0.14, lp: [1800, 300], dec: 26, gain: 0.5 }]],
  moneda: ['moneda', (r, k) => [{ wave: 'pulse25', dur: 0.08, f: 988 * k, gain: 0.45, dec: 4 }, { at: 0.075, wave: 'pulse25', dur: 0.42, f: 1319 * k, gain: 0.5, dec: 8 }, { at: 0.075, wave: 'sine', dur: 0.4, f: 2638 * k, gain: 0.18, dec: 9 }]],
  gema: ['gema', (r, k) => [0, 4, 7, 12, 16].map((s, i) => ({ at: i * 0.045, wave: 'sine', dur: 0.5, f: 1175 * k * 2 ** (s / 12), fm: [2.76, 1.2, 14], dec: 9, gain: 0.32 })), 0.35],
  objeto: ['recoger objeto', (r, k) => notes([72, 76, 79, 84].map((n) => n + Math.round(12 * Math.log2(k))), 'pulso25', 0.055, 0.12)],
  llave: ['llave', (r, k) => [...[0, 0.05, 0.13].map((at) => ({ at, wave: 'sine', dur: 0.24, f: r.range(2600, 4200) * k, fm: [1.41, 2, 20], dec: 18, gain: 0.32 })), ...notes([79, 86], 'cajita', 0.12, 0.3).map((n) => ({ ...n, at: n.at + 0.2 }))], 0.3],
  cofre: ['abrir cofre', (r, k) => [{ wave: 'saw', dur: 0.42, f: [90, 150, 120], fm: [0.51, 3], lp: 1300, gain: 0.32, trem: [26, 0.8] }, { at: 0.36, wave: 'marron', dur: 0.2, dec: 18, gain: 0.7 }, ...notes([67, 72, 76, 79, 84], 'campana', 0.075, 0.9, 0.7).map((n) => ({ ...n, at: n.at + 0.42 }))], 0.45],
  laser: ['láser', (r, k) => [{ wave: 'saw', dur: 0.26, f: [2300 * k, 700 * k, 150 * k], dec: 9, gain: 0.45, lp: [9000, 1800] }, { wave: 'square', dur: 0.16, f: [3100 * k, 220 * k], dec: 14, gain: 0.25 }]],
  laserpesado: ['cañón láser', (r, k) => [{ wave: 'sine', dur: 0.5, f: [80, 1500 * k], gain: 0.3, a: 0.4 }, { at: 0.46, wave: 'saw', dur: 0.8, f: [900 * k, 190 * k, 70 * k], dec: 3.4, gain: 0.6, drive: 2.4, vib: [32, 0.7], lp: [8000, 900] }, { at: 0.46, wave: 'ruido', dur: 0.5, lp: [7000, 400], dec: 7, gain: 0.45 }], 0.25],
  disparo: ['disparo', (r, k) => [{ wave: 'ruido', dur: 0.34, lp: [9000, 500], dec: 15, gain: 0.95, drive: 1.6 }, { wave: 'sine', dur: 0.2, f: [230 * k, 45], dec: 17, gain: 0.95 }], 0.2],
  recarga: ['recarga', () => [{ wave: 'ruido', dur: 0.05, bp: 3200, q: 3, dec: 60, gain: 1 }, { at: 0.2, wave: 'ruido', dur: 0.09, bp: 1800, q: 2.5, dec: 36, gain: 1 }, { at: 0.34, wave: 'ruido', dur: 0.05, bp: 4200, q: 3, dec: 60, gain: 1.1 }, { at: 0.34, wave: 'sine', dur: 0.06, f: 420, dec: 50, gain: 0.4 }]],
  flecha: ['flecha', (r, k) => [{ wave: 'triangle', dur: 0.18, f: [190 * k, 120 * k], vib: [42, 1.5], dec: 16, gain: 0.7 }, { at: 0.03, wave: 'ruido', dur: 0.32, bp: [2600, 5200, 1600], q: 1.6, a: 0.05, dec: 9, gain: 0.7 }]],
  explosion: ['explosión', (r, k) => [{ wave: 'ruido', dur: 1.5, lp: [6500, 900, 160], dec: 3, gain: 1.1, drive: 2.2 }, { wave: 'sine', dur: 0.9, f: [150 * k, 42, 28], dec: 4.2, gain: 1.1, drive: 1.6 }, { at: 0.08, wave: 'marron', dur: 1.7, dec: 2.2, gain: 0.8 }, { at: 0.02, wave: 'ruido', rate: [6000, 700], dur: 0.6, dec: 6, gain: 0.35 }], 0.35],
  explosionchica: ['explosión pequeña', (r, k) => [{ wave: 'ruido', rate: [9000 * k, 900], dur: 0.45, dec: 8, gain: 0.7 }, { wave: 'square', dur: 0.24, f: [220 * k, 40], dec: 13, gain: 0.45 }]],
  golpe: ['golpe', (r, k) => [{ wave: 'sine', dur: 0.2, f: [210 * k, 60], dec: 17, gain: 1, drive: 1.8 }, { wave: 'ruido', dur: 0.12, lp: [4200, 700], dec: 32, gain: 0.8 }]],
  puñetazo: ['puñetazo', (r, k) => [{ wave: 'ruido', dur: 0.1, bp: [900, 2400], a: 0.06, gain: 0.35 }, { at: 0.08, wave: 'sine', dur: 0.2, f: [170 * k, 48], dec: 17, gain: 1.1, drive: 2.2 }, { at: 0.08, wave: 'ruido', dur: 0.09, lp: 2600, dec: 38, gain: 0.8 }]],
  espada: ['espadazo', (r, k) => [{ wave: 'ruido', dur: 0.28, bp: [1100, 5200 * k, 1700], q: 1.9, a: 0.07, dec: 11, gain: 1.1 }, { at: 0.05, wave: 'sine', dur: 0.34, f: 2900 * k, fm: [1.53, 1.4, 9], dec: 13, gain: 0.16 }]],
  choque: ['choque de espadas', (r, k) => [...[2100, 3170, 4480, 5630].map((f, i) => ({ wave: 'sine', dur: 0.9, f: f * k, fm: [1.41, 1.6, 12], dec: 5 + i * 1.6, gain: 0.26 })), { wave: 'ruido', dur: 0.05, hp: 3500, dec: 55, gain: 0.8 }], 0.3],
  escudo: ['escudo', (r, k) => [{ wave: 'sine', dur: 0.6, f: [340 * k, 310 * k], fm: [2.4, 2.4, 9], dec: 6.5, gain: 0.6 }, { wave: 'ruido', dur: 0.07, bp: 1700, dec: 40, gain: 0.8 }], 0.25],
  daño: ['daño', (r, k) => [{ wave: 'square', dur: 0.26, f: [420 * k, 150 * k, 90 * k], dec: 9, gain: 0.5, vib: [38, 1.4] }, { wave: 'ruido', rate: 5200, dur: 0.12, dec: 22, gain: 0.45 }]],
  muerte: ['muerte', (r, k) => [...[0, -2, -5, -9, -14].map((s, i) => ({ at: i * 0.11, wave: 'pulse25', dur: 0.16, f: [440 * k * 2 ** (s / 12), 400 * k * 2 ** (s / 12)], dec: 9, gain: 0.45 })), { at: 0.55, wave: 'square', dur: 0.6, f: [150 * k, 40], vib: [22, 2], dec: 4.5, gain: 0.42 }, { at: 0.55, wave: 'ruido', rate: [2600, 400], dur: 0.6, dec: 6, gain: 0.3 }]],
  curar: ['curación', (r, k) => [...[0, 4, 7, 11, 14, 19].map((s, i) => ({ at: i * 0.07, wave: 'sine', dur: 0.9, f: 523 * k * 2 ** (s / 12), dec: 4.5, gain: 0.26 })), { wave: 'ruido', dur: 0.9, bp: [3000, 9000], a: 0.4, gain: 0.1 }], 0.55],
  mejora: ['mejora', (r, k) => [{ wave: 'pulse25', dur: 0.62, f: 262 * k, arp: [0, 4, 7, 12, 4, 7, 12, 16, 7, 12, 16, 19], step: 0.05, gain: 0.45, hold: 0.45 }, { at: 0.1, wave: 'triangle', dur: 0.55, f: [262 * k, 1047 * k], gain: 0.4 }], 0.15],
  nivel: ['subida de nivel', (r, k) => [...notes([60, 64, 67, 72], 'metales', 0.11, 0.16, 0.8), { note: 76, voice: 'metales', at: 0.44, dur: 0.8, vel: 0.9 }, { note: 72, voice: 'metales', at: 0.44, dur: 0.8, vel: 0.7 }, { note: 67, voice: 'metales', at: 0.44, dur: 0.8, vel: 0.7 }, ...notes([84, 88, 91, 96, 100], 'cajita', 0.05, 0.6, 0.6).map((n) => ({ ...n, at: n.at + 0.46 }))], 0.4],
  victoria: ['victoria', () => [...notes([67, 67, 67, 72], 'metales', 0.13, 0.12, 0.85), ...[60, 64, 67, 76].map((n) => ({ note: n, voice: 'metales', at: 0.72, dur: 1.2, vel: 0.8 })), ...notes([84, 86, 88, 91, 96], 'campana', 0.07, 0.9, 0.6).map((n) => ({ ...n, at: n.at + 0.72 })), { at: 0.72, wave: 'ruido', dur: 1.2, hp: 6000, dec: 3.2, gain: 0.3 }], 0.4],
  derrota: ['derrota', () => [...notes([67, 66, 65], 'metales', 0.3, 0.26, 0.7), { note: 64, voice: 'metales', at: 0.9, dur: 1.1, vel: 0.75 }, { note: 52, voice: 'metales', at: 0.9, dur: 1.1, vel: 0.6 }], 0.35],
  mover: ['mover cursor', (r, k) => [{ wave: 'pulse25', dur: 0.05, f: 760 * k, dec: 30, gain: 0.5 }]],
  elegir: ['confirmar', (r, k) => [{ wave: 'pulse25', dur: 0.06, f: 660 * k, dec: 14, gain: 0.45 }, { at: 0.055, wave: 'pulse25', dur: 0.2, f: 990 * k, dec: 14, gain: 0.5 }]],
  cancelar: ['cancelar', (r, k) => [{ wave: 'pulse25', dur: 0.07, f: 520 * k, dec: 14, gain: 0.45 }, { at: 0.065, wave: 'pulse25', dur: 0.18, f: 347 * k, dec: 14, gain: 0.5 }]],
  error: ['error', (r, k) => [0, 0.14].map((at) => ({ at, wave: 'square', dur: 0.11, f: 155 * k, lp: 1900, gain: 0.55 }))],
  acierto: ['acierto', () => notes([79, 84, 88], 'cajita', 0.08, 0.6, 0.85), 0.25],
  notificacion: ['notificación', () => notes([76, 83], 'marimba', 0.12, 0.5, 0.9), 0.3],
  texto: ['voz de texto', (r, k) => Array.from({ length: 9 }, (_, i) => ({ at: i * 0.062, wave: 'pulse25', dur: 0.045, f: 430 * k * 2 ** (r.pick([-2, 0, 0, 2, 3, 5]) / 12), dec: 22, gain: 0.4 }))],
  pausa: ['pausa', (r, k) => [659, 523, 659, 523].map((f, i) => ({ at: i * 0.075, wave: 'pulse25', dur: 0.09, f: f * k, dec: 12, gain: 0.4 }))],
  magia: ['hechizo', (r, k) => [{ wave: 'sine', dur: 0.95, f: [400 * k, 1500 * k, 2400 * k], fm: [2.01, 2.2], vib: [13, 0.8], a: 0.05, gain: 0.32 }, ...Array.from({ length: 9 }, () => ({ at: r.range(0.1, 0.8), wave: 'sine', dur: 0.4, f: r.range(1800, 4800) * k, dec: 12, gain: 0.16 })), { wave: 'ruido', dur: 0.9, bp: [1500, 8000], a: 0.4, gain: 0.18 }], 0.55],
  fuego: ['bola de fuego', (r, k) => [{ wave: 'marron', dur: 1, lp: [900, 3400, 500], a: 0.05, dec: 2.8, gain: 1.4, drive: 1.6 }, { wave: 'ruido', dur: 0.8, bp: [500 * k, 1900 * k, 600], q: 0.9, a: 0.09, dec: 4, gain: 0.8 }], 0.2],
  hielo: ['hielo', (r, k) => [...Array.from({ length: 14 }, (_, i) => ({ at: i * 0.028 * r.range(0.8, 1.3), wave: 'sine', dur: 0.4, f: r.range(2400, 7600) * k, fm: [1.7, 0.9, 20], dec: 13, gain: 0.17 })), { wave: 'ruido', dur: 0.4, hp: 5200, dec: 9, gain: 0.35 }], 0.45],
  rayo: ['rayo', (r, k) => [{ wave: 'ruido', rate: [14000, 5000], dur: 0.6, hp: 900, dec: 6, gain: 0.8, chop: 38 }, { wave: 'saw', dur: 0.45, f: [130 * k, 60], vib: [55, 5], dec: 7, gain: 0.5, drive: 3 }], 0.3],
  veneno: ['veneno', (r, k) => Array.from({ length: 8 }, (_, i) => ({ at: i * 0.075 + r.range(0, 0.03), wave: 'sine', dur: 0.1, f: [170 * k * r.range(0.8, 1.5), 430 * k * r.range(0.8, 1.6)], dec: 16, gain: 0.5 })), 0.2],
  teletransporte: ['teletransporte', (r, k) => [{ wave: 'sine', dur: 0.42, f: [240 * k, 3400 * k], vib: [24, 2.5], gain: 0.42, a: 0.02 }, { at: 0.42, wave: 'sine', dur: 0.5, f: [3400 * k, 300 * k], vib: [24, 2.5], dec: 5, gain: 0.42 }, { at: 0.36, wave: 'ruido', dur: 0.24, bp: 4200, dec: 11, gain: 0.4 }], 0.4],
  impulso: ['impulso', (r, k) => [{ wave: 'ruido', dur: 0.32, bp: [700, 3600 * k, 1100], q: 1.1, a: 0.04, dec: 8, gain: 1 }, { wave: 'sine', dur: 0.16, f: [130, 60], dec: 16, gain: 0.5 }]],
  portal: ['portal', (r, k) => [{ wave: 'saw', dur: 1.8, f: [70 * k, 110 * k, 82 * k], voices: 1, vib: [5, 0.6], lp: [300, 1800, 500], a: 0.4, gain: 0.5 }, { wave: 'sine', dur: 1.8, f: [420 * k, 640 * k, 420 * k], fm: [0.5, 3.2], trem: [9, 0.7], a: 0.5, gain: 0.24 }, { wave: 'ruido', dur: 1.8, bp: [500, 2400, 700], q: 2, a: 0.6, gain: 0.3 }], 0.55],
  pasos: ['pasos', (r) => [0, 0.34, 0.68, 1.02].flatMap((at) => [{ at, wave: 'ruido', dur: 0.09, lp: r.range(900, 1700), dec: 42, gain: 0.9 }, { at, wave: 'sine', dur: 0.08, f: [r.range(95, 130), 60], dec: 36, gain: 0.7 }])],
  pasosnieve: ['pasos en la nieve', (r) => [0, 0.42, 0.84].flatMap((at) => Array.from({ length: 7 }, (_, i) => ({ at: at + i * 0.018, wave: 'ruido', dur: 0.05, bp: r.range(1600, 4200), q: 1.2, dec: 48, gain: 0.55 })))],
  puerta: ['puerta', (r, k) => [{ wave: 'saw', dur: 0.62, f: [95 * k, 175 * k, 130 * k], trem: [31, 0.9], bp: [700, 1500], q: 2.4, gain: 0.5 }, { at: 0.62, wave: 'sine', dur: 0.24, f: [125, 58], dec: 16, gain: 1 }, { at: 0.62, wave: 'ruido', dur: 0.1, lp: 1500, dec: 34, gain: 0.7 }], 0.25],
  boton: ['botón', (r, k) => [{ wave: 'ruido', dur: 0.02, bp: 2600, q: 2, dec: 120, gain: 0.9 }, { wave: 'sine', dur: 0.06, f: [620 * k, 360 * k], dec: 42, gain: 0.6 }]],
  palanca: ['palanca', () => [{ wave: 'ruido', dur: 0.05, bp: 1300, q: 2, dec: 55, gain: 0.9 }, { at: 0.09, wave: 'ruido', dur: 0.07, bp: 2300, q: 2, dec: 42, gain: 1 }, { at: 0.09, wave: 'sine', dur: 0.14, f: [230, 110], dec: 22, gain: 0.7 }]],
  romper: ['cristal roto', (r) => [{ wave: 'ruido', dur: 0.12, hp: 2600, dec: 26, gain: 0.9 }, ...Array.from({ length: 24 }, () => { const at = Math.abs(r.gauss()) * 0.22; return { at, wave: 'sine', dur: 0.3, f: r.range(2200, 9000), dec: r.range(14, 34), gain: 0.2 }; })], 0.25],
  romperpiedra: ['piedra rota', (r) => [{ wave: 'marron', dur: 0.4, dec: 9, gain: 1.4, drive: 2 }, ...Array.from({ length: 10 }, () => ({ at: Math.abs(r.gauss()) * 0.16, wave: 'ruido', dur: 0.07, lp: r.range(500, 2200), dec: 38, gain: 0.8 }))]],
  burbujas: ['burbujas', (r, k) => Array.from({ length: 11 }, () => { const f = r.range(320, 900) * k; return { at: r.range(0, 1.1), wave: 'sine', dur: 0.09, f: [f, f * 2.1], dec: 19, gain: 0.45 }; }), 0.25],
  salpicadura: ['salpicadura', (r) => [{ wave: 'ruido', dur: 0.6, bp: [1300, 3200, 900], q: 0.7, a: 0.01, dec: 6.5, gain: 1.1 }, { wave: 'sine', dur: 0.16, f: [260, 90], dec: 17, gain: 0.7 }, ...Array.from({ length: 7 }, () => ({ at: r.range(0.15, 0.65), wave: 'sine', dur: 0.07, f: [r.range(500, 900), r.range(1000, 1900)], dec: 26, gain: 0.25 }))], 0.2],
  lluvia: ['lluvia', (r) => [{ wave: 'ruido', dur: 5, hp: 1500, lp: 7600, a: 0.6, hold: 3.6, gain: 0.32 }, { wave: 'marron', dur: 5, a: 0.6, hold: 3.6, lp: 700, gain: 0.35 }, ...Array.from({ length: 90 }, () => ({ at: r.range(0.1, 4.7), wave: 'sine', dur: 0.03, f: [r.range(1600, 4600), r.range(900, 1500)], dec: 80, gain: r.range(0.05, 0.2) }))], 0.2],
  viento: ['viento', (r) => [{ wave: 'ruido', dur: 5, bp: [280, 620, 330, 880, 300], q: 2.6, a: 1, hold: 2.8, gain: 1 }, { wave: 'marron', dur: 5, a: 1, hold: 2.8, lp: 320, gain: 0.7 }], 0.25],
  olas: ['olas', () => [0, 2.7].flatMap((at) => [{ at, wave: 'ruido', dur: 3.2, lp: [400, 3000, 900, 350], a: 1.1, hold: 0.3, gain: 0.6 }, { at, wave: 'marron', dur: 3.2, a: 1, hold: 0.4, gain: 0.6 }]), 0.2],
  trueno: ['trueno', (r) => [{ wave: 'ruido', dur: 0.2, hp: 1400, dec: 18, gain: 0.7 }, ...[0.03, 0.32, 0.7, 1.15].map((at, i) => ({ at, wave: 'marron', dur: 2.2, lp: [900, 220, 90], dec: 1.7 + i * 0.2, gain: 1.9 - i * 0.3, drive: 1.7 })), { at: 0.03, wave: 'sine', dur: 1.7, f: [62, 34], dec: 2.2, gain: 0.7 }], 0.45],
  campana: ['campana', (r, k) => [0.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.17].map((h, i) => ({ wave: 'sine', dur: 3.4, f: 330 * k * h, dec: 0.9 + i * 0.42, gain: 0.34 / (1 + i * 0.35) })), 0.45],
  alarma: ['alarma', (r, k) => [0, 1, 2, 3].map((i) => ({ at: i * 0.42, wave: 'square', dur: 0.36, f: [620 * k, 930 * k], lp: 3600, gain: 0.42, hold: 0.3 }))],
  sirena: ['sirena', (r, k) => [{ wave: 'saw', dur: 2.8, f: [520, 960, 520, 960, 520].map((x) => x * k), lp: 2700, hold: 2.5, gain: 0.45 }], 0.25],
  reloj: ['tictac', () => [0, 0.5, 1, 1.5].map((at, i) => ({ at, wave: 'sine', dur: 0.05, f: i % 2 ? 1650 : 2200, fm: [2.3, 1.5, 60], dec: 70, gain: 0.7 })), 0.15],
  latido: ['latido', () => [0, 0.26, 1, 1.26].map((at, i) => ({ at, wave: 'sine', dur: 0.24, f: [i % 2 ? 72 : 92, 40], dec: 13, gain: i % 2 ? 0.75 : 1 }))],
  motor: ['motor', (r, k) => [{ wave: 'saw', dur: 2.6, f: [48 * k, 110 * k, 82 * k, 150 * k, 105 * k], fm: [0.5, 2.4], lp: [500, 1500, 900], hold: 2.1, a: 0.1, gain: 0.55, drive: 2 }, { wave: 'marron', dur: 2.6, hold: 2.1, a: 0.1, gain: 0.45 }]],
  helicoptero: ['helicóptero', () => [{ wave: 'marron', dur: 3, chop: 11, hold: 2.4, a: 0.3, gain: 1.4 }, { wave: 'ruido', dur: 3, chop: 11, bp: 900, hold: 2.4, a: 0.3, gain: 0.5 }]],
  nave: ['nave espacial', (r, k) => [{ wave: 'saw', dur: 2.2, f: [60 * k, 260 * k, 420 * k], lp: [400, 2600], a: 0.3, gain: 0.45, vib: [7, 0.3] }, { wave: 'ruido', dur: 2.2, bp: [400, 3000], a: 0.6, gain: 0.5 }], 0.35],
  robot: ['robot', (r, k) => Array.from({ length: 6 }, (_, i) => ({ at: i * 0.11, wave: 'square', dur: 0.09, f: r.pick([440, 587, 698, 880, 1175, 1397]) * k, fm: [r.pick([0.5, 1.5, 2]), 2], gain: 0.42 })), 0.1],
  maullido: ['maullido', (r, k) => [{ wave: 'saw', dur: 0.62, f: [560 * k, 830 * k, 760 * k, 480 * k], bp: [900, 1900, 1500, 800], q: 2.2, a: 0.07, hold: 0.25, gain: 1, vib: [7, 0.25] }, { wave: 'saw', dur: 0.62, f: [560 * k, 830 * k, 760 * k, 480 * k], bp: [2700, 3300, 2900, 2300], q: 3, a: 0.07, hold: 0.25, gain: 0.4 }], 0.12],
  ladrido: ['ladrido', (r, k) => [0, 0.27].flatMap((at) => [{ at, wave: 'saw', dur: 0.15, f: [310 * k, 520 * k, 230 * k], bp: [800, 1500, 700], q: 1.4, a: 0.012, dec: 9, gain: 1.1, drive: 2 }, { at, wave: 'ruido', dur: 0.11, bp: 1500, dec: 20, gain: 0.4 }]), 0.1],
  pajaro: ['pájaro', (r, k) => Array.from({ length: 6 }, (_, i) => { const f = r.range(2500, 4100) * k; return { at: i * 0.13 + r.range(0, 0.05), wave: 'sine', dur: 0.09, f: [f, f * r.range(1.15, 1.5), f * 0.9], a: 0.01, gain: 0.4 }; }), 0.3],
  rana: ['rana', (r, k) => [0, 0.38].map((at) => ({ at, wave: 'saw', dur: 0.28, f: [125 * k, 185 * k], trem: [52, 1], bp: [700, 1300], q: 2, a: 0.02, hold: 0.15, gain: 1 }))],
  grillos: ['grillos', () => Array.from({ length: 5 }, (_, i) => ({ at: i * 0.55, wave: 'sine', dur: 0.32, f: 4300, trem: [44, 1], a: 0.03, hold: 0.2, gain: 0.35 })), 0.25],
  rugido: ['rugido', (r, k) => [{ wave: 'saw', dur: 1.6, f: [72 * k, 125 * k, 98 * k, 52 * k], fm: [0.51, 3.4], vib: [23, 1.4], bp: [380, 950, 700, 300], q: 0.9, a: 0.13, hold: 0.6, gain: 1.1, drive: 3 }, { wave: 'marron', dur: 1.6, a: 0.15, hold: 0.6, bp: [500, 1100, 500], gain: 1.3 }], 0.4],
  zombi: ['zombi', (r, k) => [{ wave: 'saw', dur: 1.4, f: [88 * k, 72 * k, 105 * k, 66 * k], vib: [6, 0.8], bp: [420, 760, 520, 350], q: 1.6, a: 0.2, hold: 0.6, gain: 1.2, drive: 1.8 }, { wave: 'ruido', dur: 1.4, bp: 900, q: 1.5, a: 0.3, hold: 0.4, gain: 0.16 }], 0.4],
  fantasma: ['fantasma', (r, k) => [{ wave: 'sine', dur: 2.1, f: [420 * k, 610 * k, 380 * k], vib: [5.5, 0.6], a: 0.4, hold: 0.8, gain: 0.55 }, { wave: 'ruido', dur: 2.1, bp: [900, 1500, 800], q: 3, a: 0.5, hold: 0.6, gain: 0.4 }], 0.65],
  risa: ['risa', (r, k) => Array.from({ length: 6 }, (_, i) => ({ at: i * 0.13, wave: 'saw', dur: 0.1, f: [(420 - i * 18) * k, (330 - i * 16) * k], bp: [1100, 900], q: 1.6, a: 0.012, dec: 9, gain: 1 })), 0.2],
  aplausos: ['aplausos', (r) => Array.from({ length: 170 }, () => ({ at: r.range(0, 2.4) ** 1, wave: 'ruido', dur: 0.03, bp: r.range(900, 2600), q: 1.6, dec: 95, gain: r.range(0.15, 0.6) })), 0.25],
  camara: ['cámara', () => [{ wave: 'ruido', dur: 0.03, bp: 3600, q: 1.5, dec: 90, gain: 1 }, { at: 0.07, wave: 'ruido', dur: 0.05, bp: 2100, q: 1.5, dec: 60, gain: 1 }]],
  telefono: ['teléfono', () => [0, 0.55].map((at) => ({ at, wave: 'sine', dur: 0.42, f: 1250, fm: [1.25, 1.1], trem: [21, 0.9], hold: 0.36, gain: 0.55 })), 0.15],
  comer: ['comer', (r) => [0, 0.17, 0.36].flatMap((at) => Array.from({ length: 5 }, (_, i) => ({ at: at + i * 0.014, wave: 'ruido', dur: 0.04, bp: r.range(900, 3200), q: 1.4, dec: 55, gain: 0.7 })))],
  beber: ['beber', (r, k) => [0, 0.2, 0.4, 0.6].map((at) => ({ at, wave: 'sine', dur: 0.12, f: [240 * k, 520 * k], dec: 11, gain: 0.6 }))],
  corazon: ['vida extra', () => notes([72, 79, 76, 84, 83, 91], 'pulso25', 0.085, 0.11, 0.7), 0.12],
  dormir: ['dormir', () => notes([84, 79, 76, 72, 67], 'cajita', 0.2, 0.9, 0.6), 0.5],
  secreto: ['secreto', () => notes([67, 66, 63, 57, 56, 64, 68, 72], 'campana', 0.1, 0.4, 0.75), 0.4],
  cuenta: ['cuenta atrás', () => [0, 1, 2].map((at) => ({ at: at * 0.7, wave: 'square', dur: 0.14, f: 440, dec: 8, gain: 0.5 })).concat([{ at: 2.1, wave: 'square', dur: 0.6, f: 880, dec: 4, gain: 0.55 }])],
};
export const SFX_NAMES = Object.fromEntries(Object.entries(EFFECTS).map(([id, e]) => [id, e[0]]));

export function makeEffect(id, { seed = 1, pitch = 1, length = 1, wet = null } = {}) {
  const def = EFFECTS[id]; if (!def) throw new Error('Efecto desconocido: ' + id);
  const rng = new Rng(`efecto:${id}:${seed}`), k = pitch * (seed === 1 ? 1 : 2 ** (rng.range(-2.5, 2.5) / 12)), parts = def[1](rng, k), room = wet ?? def[2] ?? 0.06;
  const end = Math.max(...parts.map((p) => (p.at || 0) + (p.dur ?? 0.3) + (p.note !== undefined ? 0.9 : 0))) * length + 0.05 + room * 2.2, N = secs(end), dry = new Float32Array(N);
  for (const p of parts) { if (p.note !== undefined) playNote(dry, Math.max(0, secs((p.at || 0) * length) - 1), p.note + 12 * Math.log2(pitch), p.dur * length, p.vel, p.voice, rng); else layer(dry, { ...p, at: (p.at || 0) * length, dur: (p.dur ?? 0.3) * length, dec: p.dec ? p.dec / length : 0, hold: (p.hold || 0) * length }, rng); }
  const [l, r] = reverb(dry, { size: 0.35 + room, damp: 0.4 }); let peak = 1e-6; for (let i = 0; i < N; i++) { l[i] = dry[i] + l[i] * room * 1.7; r[i] = dry[i] + r[i] * room * 1.7; peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); }
  const g = 0.92 / peak, f = Math.min(N, secs(0.03)); for (let i = 0; i < N; i++) { const e = i > N - f ? (N - i) / f : 1; l[i] *= g * e; r[i] *= g * e; }
  let last = N; while (last > 400 && Math.abs(l[last - 1]) < 0.0012 && Math.abs(r[last - 1]) < 0.0012) last--; // sin silencio sobrante
  return { id, name: def[0], left: l.slice(0, last), right: r.slice(0, last), seconds: last / RATE };
}
export const effectFiles = (e) => [{ id: 'audio', file: 'efecto.wav', mime: 'audio/wav', data: writeWAV([e.left, e.right]), main: true }];
export { hz };
