// Sintetizador propio: osciladores sin aliasing, FM, cuerda pulsada, batería, filtros y efectos.
// Todo trabaja a 44,1 kHz sobre Float32Array; no hay ni una muestra grabada.
import { Rng } from '../core/rng.js';

export const RATE = 44100;
const TAU = Math.PI * 2;
export const hz = (note) => 440 * 2 ** ((note - 69) / 12);
export const secs = (s) => Math.max(1, Math.round(s * RATE));

// Corrección de saltos (polyBLEP): quita el chirrido digital de sierras y pulsos
const blep = (t, dt) => { if (t < dt) { const x = t / dt; return x + x - x * x - 1; } if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; } return 0; };
export const WAVES = {
  sine: (p) => Math.sin(p * TAU), triangle: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5), saw: (p, dt) => 2 * p - 1 - blep(p, dt),
  square: (p, dt) => (p < 0.5 ? 1 : -1) + blep(p, dt) - blep((p + 0.5) % 1, dt), pulse25: (p, dt) => (p < 0.25 ? 1.5 : -0.5) * 0.75 + (blep(p, dt) - blep((p + 0.75) % 1, dt)) * 0.75, pulse12: (p, dt) => (p < 0.125 ? 1.75 : -0.25) * 0.7 + (blep(p, dt) - blep((p + 0.875) % 1, dt)) * 0.7,
  nes: (p) => (Math.round((1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5)) * 7.5) / 7.5), organ: (p) => (Math.sin(p * TAU) + 0.5 * Math.sin(p * 2 * TAU) + 0.32 * Math.sin(p * 3 * TAU) + 0.22 * Math.sin(p * 4 * TAU)) * 0.5,
};

// Filtro de estado variable estable (Simper): grave, agudo o banda
export class SVF {
  constructor() { this.a = 0; this.b = 0; }
  set(freq, q = 0.7) { const g = Math.tan((Math.PI * Math.min(freq, RATE * 0.45)) / RATE), k = 1 / q; this.k = k; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  run(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.low = v2; this.band = v1; this.high = x - this.k * v1 - v2; return v2; }
}
const env = (t, len, a, d, s, r) => { let e = t < a ? t / a : t < a + d ? 1 - (1 - s) * ((t - a) / d) : s; if (t > len) e = (t >= len + r ? 0 : 1 - (t - len) / r) * (len < a ? len / a : len < a + d ? 1 - (1 - s) * ((len - a) / d) : s); return e; };

// Instrumentos: { onda, voces, desafine, ataque, caída, sostén, soltar, filtro, vibrato… }
export const VOICES = {
  pulso: { wave: 'square', a: 0.003, d: 0.12, s: 0.55, r: 0.06, vib: 0.12, gain: 0.5 }, pulso25: { wave: 'pulse25', a: 0.003, d: 0.1, s: 0.6, r: 0.06, vib: 0.14, gain: 0.5 }, pulso12: { wave: 'pulse12', a: 0.002, d: 0.08, s: 0.5, r: 0.05, gain: 0.5 }, triangulo: { wave: 'nes', a: 0.003, d: 0.05, s: 0.95, r: 0.03, gain: 0.95 },
  piano: { kind: 'piano', a: 0.002, r: 0.35, gain: 0.8 }, rhodes: { kind: 'fm', ratio: 14, index: 0.55, idec: 9, ratio2: 1, index2: 1.0, a: 0.003, d: 2.2, s: 0.18, r: 0.35, trem: 0.18, gain: 0.7 }, campana: { kind: 'fm', ratio: 3.5, index: 3.2, idec: 2.4, a: 0.002, d: 1.9, s: 0, r: 0.8, gain: 0.5 }, cajita: { kind: 'fm', ratio: 4, index: 1.3, idec: 7, a: 0.001, d: 1.2, s: 0, r: 0.6, gain: 0.55 }, marimba: { kind: 'fm', ratio: 4, index: 0.9, idec: 22, a: 0.001, d: 0.42, s: 0, r: 0.15, gain: 0.85 }, vibrafono: { kind: 'fm', ratio: 4, index: 0.7, idec: 3, a: 0.002, d: 2.4, s: 0, r: 0.5, trem: 0.35, gain: 0.7 },
  guitarra: { kind: 'pluck', bright: 0.45, damp: 0.9962, r: 0.12, gain: 0.8 }, nylon: { kind: 'pluck', bright: 0.28, damp: 0.9955, r: 0.15, gain: 0.95 }, arpa: { kind: 'pluck', bright: 0.6, damp: 0.9972, r: 0.5, gain: 0.8 }, koto: { kind: 'pluck', bright: 0.85, damp: 0.995, r: 0.2, gain: 0.75 }, distorsion: { kind: 'pluck', bright: 0.8, damp: 0.998, r: 0.06, drive: 9, lp: 3600, gain: 0.42 },
  bajo: { wave: 'saw', a: 0.004, d: 0.16, s: 0.65, r: 0.06, lp: 260, lenv: 900, ldec: 7, q: 1.1, sub: 0.55, gain: 0.8 }, bajosub: { kind: 'fm', ratio: 1, index: 0.75, idec: 0.8, a: 0.006, d: 0.2, s: 0.85, r: 0.08, gain: 0.78 }, contrabajo: { kind: 'pluck', bright: 0.16, damp: 0.9965, r: 0.08, sub: 0.5, gain: 1.15 }, acido: { wave: 'saw', a: 0.002, d: 0.14, s: 0.35, r: 0.04, lp: 240, lenv: 3200, ldec: 13, q: 5.5, gain: 0.6 }, bajosintetico: { wave: 'saw', voices: 2, det: 0.09, a: 0.003, d: 0.2, s: 0.55, r: 0.05, lp: 380, lenv: 1500, ldec: 9, q: 1.4, sub: 0.5, gain: 0.7 },
  cuerdas: { wave: 'saw', voices: 5, det: 0.13, a: 0.22, d: 0.4, s: 0.85, r: 0.45, lp: 2300, vib: 0.1, gain: 0.34 }, pizzicato: { kind: 'pluck', bright: 0.3, damp: 0.984, r: 0.1, gain: 0.95 }, chelo: { wave: 'saw', voices: 2, det: 0.05, a: 0.09, d: 0.3, s: 0.85, r: 0.2, lp: 1500, vib: 0.22, gain: 0.55 }, metales: { wave: 'saw', voices: 3, det: 0.06, a: 0.05, d: 0.18, s: 0.8, r: 0.16, lp: 700, lenv: 2600, ldec: 3.2, vib: 0.08, gain: 0.45 }, coro: { kind: 'choir', a: 0.25, d: 0.3, s: 0.9, r: 0.5, gain: 0.6 }, voz: { kind: 'choir', voices: 1, a: 0.05, d: 0.16, s: 0.9, r: 0.18, vib: 0.45, breath: 0.015, lp: 3200, gain: 1 },
  flauta: { wave: 'triangle', a: 0.045, d: 0.1, s: 0.85, r: 0.1, vib: 0.2, breath: 0.05, gain: 0.75 }, ocarina: { wave: 'sine', a: 0.03, d: 0.1, s: 0.9, r: 0.12, vib: 0.22, breath: 0.03, gain: 0.8 }, clarinete: { wave: 'square', a: 0.035, d: 0.1, s: 0.8, r: 0.08, lp: 1700, vib: 0.1, gain: 0.45 }, acordeon: { wave: 'saw', voices: 3, det: 0.11, a: 0.03, d: 0.1, s: 0.9, r: 0.07, lp: 2600, gain: 0.34 },
  almohadilla: { wave: 'saw', voices: 6, det: 0.17, a: 0.8, d: 0.6, s: 0.85, r: 1.1, lp: 1100, gain: 0.3 }, almohadilla2: { wave: 'triangle', voices: 4, det: 0.12, a: 0.6, d: 0.5, s: 0.9, r: 1.1, lp: 2200, gain: 0.45 }, supersierra: { wave: 'saw', voices: 7, det: 0.2, a: 0.006, d: 0.3, s: 0.75, r: 0.18, lp: 6200, gain: 0.3 }, solista: { wave: 'saw', voices: 2, det: 0.07, a: 0.008, d: 0.2, s: 0.7, r: 0.12, lp: 3400, lenv: 1800, ldec: 5, q: 1.2, vib: 0.18, gain: 0.45 }, arpegio: { wave: 'saw', voices: 2, det: 0.06, a: 0.002, d: 0.15, s: 0.25, r: 0.08, lp: 900, lenv: 3600, ldec: 12, q: 1.6, gain: 0.45 }, organo: { wave: 'organ', a: 0.01, d: 0.05, s: 0.95, r: 0.06, trem: 0.12, gain: 0.5 }, silbido: { wave: 'sine', a: 0.03, d: 0.05, s: 0.9, r: 0.09, vib: 0.3, breath: 0.06, gain: 0.7 },
};

const FORMANTS = [[700, 0.09, 1], [1150, 0.08, 0.5], [2800, 0.05, 0.22]];

// Suma una nota a `out` empezando en la muestra `at`
export function playNote(out, at, note, dur, vel = 0.8, voice = 'piano', rng = new Rng(1)) {
  const v = typeof voice === 'string' ? VOICES[voice] : voice, f0 = hz(note), g = (v.gain ?? 0.6) * vel, len = dur, rel = v.r ?? 0.1;
  const N = Math.min(secs(len + rel), out.length - at); if (N <= 0 || f0 > RATE * 0.45) return;
  if (v.kind === 'pluck') return pluck(out, at, f0, len, N, g, v, rng);
  if (v.kind === 'piano') return piano(out, at, note, f0, len, N, g, vel, rng);
  const nv = v.voices || 1, ph = Array.from({ length: nv }, () => (nv > 1 ? rng.next() : 0)), dt = Array.from({ length: nv }, (_, i) => (f0 * 2 ** (((nv > 1 ? i / (nv - 1) - 0.5 : 0) * 2 * (v.det || 0)) / 12)) / RATE), amp = g / Math.sqrt(nv);
  const wave = WAVES[v.wave] || WAVES.sine, flt = v.lp ? new SVF() : null, F = v.kind === 'choir' ? FORMANTS.map(([f, bw]) => { const s = new SVF(); s.set(f * (note > 64 ? 1.12 : 1), 1 / bw / 2); return s; }) : null, bp = v.breath ? new SVF() : null; if (bp) bp.set(f0 * 2, 2);
  const a = v.a ?? 0.005, d = v.d ?? 0.1, s = v.s ?? 0.7; let sub = 0, mod = 0, mod2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / RATE; let e = env(t, len, a, d, s, rel); if (v.kind === 'fm' && s < 0.3) e = (t < a ? t / a : Math.exp(-(t - a) * (3 / d)) * (1 - s) + s) * (t > len ? Math.max(0, 1 - (t - len) / rel) : 1);
    const vib = v.vib ? 1 + v.vib * 0.0578 * Math.sin(TAU * 5.4 * t) * Math.min(1, Math.max(0, (t - 0.18) * 4)) : 1; let x = 0;
    if (v.kind === 'fm') {
      mod = (mod + dt[0] * v.ratio * vib) % 1; mod2 = v.ratio2 ? (mod2 + dt[0] * v.ratio2 * 1.0005) % 1 : 0; ph[0] = (ph[0] + dt[0] * vib) % 1;
      x = Math.sin(TAU * ph[0] + v.index * (0.4 + 0.6 * vel) * Math.exp(-t * v.idec) * Math.sin(TAU * mod) + (v.index2 ? v.index2 * vel * Math.exp(-t * 2.2) * Math.sin(TAU * mod2) : 0));
    } else {
      for (let k = 0; k < nv; k++) { ph[k] += dt[k] * vib; if (ph[k] >= 1) ph[k] -= 1; x += F ? WAVES.saw(ph[k], dt[k]) : wave(ph[k], dt[k]); }
      if (v.sub) { sub = (sub + dt[0] * (v.voices ? 0.5 : 1)) % 1; x = x * (1 - v.sub * 0.4) + v.sub * Math.sin(TAU * sub); }
      if (F) { let y = 0; for (let k = 0; k < 3; k++) { F[k].run(x + 0.25 * (rng.next() - 0.5)); y += F[k].band * FORMANTS[k][2]; } x = y * 1.6; }
      if (flt) { if ((i & 15) === 0) flt.set(Math.min(16000, v.lp + (v.lenv || 0) * Math.exp(-t * (v.ldec || 6)) * (0.4 + 0.6 * vel) + f0 * 0.7), v.q || 0.75); x = flt.run(x); }
      if (bp) { bp.run(rng.next() * 2 - 1); x += bp.band * v.breath * 6 * (t < 0.05 ? 2.2 : 1); }
    }
    if (v.trem) x *= 1 - v.trem * (0.5 + 0.5 * Math.sin(TAU * 4.6 * t));
    out[at + i] += x * e * amp;
  }
}
function pluck(out, at, f0, len, N, g, v, rng) {
  const P = RATE / f0 - 0.5, n = Math.max(2, Math.floor(P)), fr = P - n, buf = new Float32Array(n + 1); let lp = 0;
  for (let i = 0; i <= n; i++) { lp += (rng.next() * 2 - 1 - lp) * (0.12 + 0.88 * v.bright); buf[i] = lp; }
  const pk = Math.max(...buf.map(Math.abs)) || 1, damp = v.damp ** Math.max(0.35, f0 / 330); let i0 = 0, last = 0, sub = 0, dc = 0, prev = 0; const flt = v.lp ? new SVF() : null; if (flt) flt.set(v.lp, 0.8);
  for (let i = 0; i < N; i++) {
    const t = i / RATE, a = buf[i0], b = buf[(i0 + 1) % (n + 1)], x = a + (b - a) * fr; const y = (x + last) * 0.5 * damp; last = x; buf[i0] = y; i0 = (i0 + 1) % (n + 1);
    let s = x / pk; dc += (s - dc) * 0.002; s -= dc; if (v.sub) { sub = (sub + f0 / RATE) % 1; s = s * 0.75 + v.sub * Math.sin(TAU * sub) * Math.exp(-t * 2.4); }
    if (v.drive) { s = Math.tanh(s * v.drive * Math.exp(-t * 0.5)); s = flt.run(s); }
    const rel = t > len ? Math.max(0, 1 - (t - len) / v.r) : 1; prev = s; out[at + i] += s * g * rel * Math.min(1, i / 40);
  }
  return prev;
}
function piano(out, at, note, f0, len, N, g, vel, rng) {
  // Parciales algo inarmónicos, cada uno con su caída, y el golpe del macillo
  const K = Math.min(9, Math.floor(9000 / f0)), B = 0.00036 * 2 ** ((note - 60) / 14), dec = 1.1 * 2 ** ((note - 60) / 22), ph = [], st = [], am = [], de = [];
  for (let k = 1; k <= Math.max(1, K); k++) { ph.push(rng.next()); st.push((f0 * k * Math.sqrt(1 + B * k * k)) / RATE); am.push((1 / k ** (1.35 - 0.5 * vel)) * (k === 7 ? 0.35 : 1)); de.push(dec * (0.55 + 0.32 * k)); }
  const sum = am.reduce((a, b) => a + b, 0), L = secs(len), rel = 0.35 * RATE, fall = Math.exp(-13 / RATE), buf = new Float32Array(N);
  // Cada parcial es un oscilador recursivo (sin llamar a sin/exp por muestra)
  for (let k = 0; k < st.length; k++) {
    const w = TAU * st[k], c = 2 * Math.cos(w), d1 = Math.exp((-de[k] * 1.9) / RATE), d2 = Math.exp((-de[k] * 0.42) / RATE);
    let s1 = Math.sin(TAU * ph[k]), s2 = Math.sin(TAU * ph[k] - w), e1 = 0.72 * am[k], e2 = 0.28 * am[k];
    for (let i = 0; i < N; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; buf[i] += s * (e1 + e2); e1 *= d1; e2 *= d2; if (e1 + e2 < 1e-5) break; }
  }
  let nz = 0; for (let i = 0; i < 1300 && i < N; i++) { nz += (rng.next() * 2 - 1 - nz) * 0.22; buf[i] += nz * 0.5 * Math.exp((-i / RATE) * 120); }
  let e = 1; for (let i = 0; i < N; i++) { if (i > L) e *= fall; out[at + i] += (buf[i] / sum) * 1.9 * g * Math.min(1, i / 60) * (i > L ? e * Math.max(0, 1 - (i - L) / rel) : 1); }
}

// ---------------------------------------------------------------- voz cantada
// Fuente glótica (sierra) filtrada por los formantes de cada vocal española, con vibrato y un ataque de consonante.
const VOWELS = { a: [800, 1150, 2800], e: [460, 1800, 2520], i: [300, 2200, 3000], o: [480, 900, 2500], u: [320, 760, 2300] };
const VNORM = { a: 0.3, e: 0.3, i: 0.17, o: 0.28, u: 0.13 }; // iguala el volumen entre vocales (unas resuenan más)
const AIRE = new Set('sfjzxc'.split('')), GOLPE = new Set('ptkqbdg'.split('')), NARIZ = new Set('mnñ'.split(''));
export function playVoz(out, at, note, dur, vel = 0.8, syl = null, rng = new Rng(1)) {
  const f0 = hz(note), rel = 0.2, len = dur, N = Math.min(secs(len + rel), out.length - at); if (N <= 0 || f0 > RATE * 0.45) return;
  // Los formantes MANDAN (es lo que hace distinguir la vocal). F1 fuerte, F2 marca la vocal, F3 brillo.
  const vw = (syl && VOWELS[syl.v]) || VOWELS.a, up = note > 66 ? 1.04 : 1, GAN = [1, 0.75, 0.38, 0.2], QF = [6, 8.5, 6.5, 5.5], NEUT = [500, 1500, 2500, 3300];
  const vwT = [...vw, 3300].map((f) => Math.min(f * up, RATE * 0.46)), vw0 = vwT.map((f, k) => f + (NEUT[k] - f) * 0.5); // 4º formante de «presencia» + arranque centrado
  const F = vwT.map(() => new SVF()), gl = 0.06; // transición de formantes (coarticulación)
  const c = syl && syl.c ? syl.c[0] : '', aire = AIRE.has(c), golpe = GOLPE.has(c), nariz = NARIZ.has(c), on = golpe ? 0.03 : aire ? 0.06 : nariz ? 0.05 : c ? 0.022 : 0.01;
  const a = 0.026, d = 0.12, s = 0.9, g = vel, coef = Math.min(1, (TAU * f0 * 3) / RATE), nrm = VNORM[(syl && syl.v) || 'a'] || 0.3;
  const scoop = 0.08 + rng.next() * 0.1, vrate = 5 + rng.next() * 0.8, vdep = 0.02 + rng.next() * 0.012, tcoef = Math.min(1, (TAU * (f0 * 11 + 3600)) / RATE); // afinación casi plana, vibrato con azar
  let ph = rng.next(), body = 0, nz = 0, hum = 0, jit = 0, drift = 0, tilt = 0;
  for (let i = 0; i < N; i++) {
    const t = i / RATE, e = env(t, len, a, d, s, rel), gf = Math.min(1, t / gl);
    for (let k = 0; k < F.length; k++) F[k].set(vw0[k] + (vwT[k] - vw0[k]) * gf, QF[k]); // boca que se abre hacia la vocal
    jit += (rng.next() - 0.5 - jit) * 0.004; drift += (rng.next() - 0.5 - drift) * 0.0012; // micro-desafinación y deriva humana
    const scp = t < 0.03 ? Math.pow(2, (-scoop / 12) * (1 - t / 0.03)) : 1; // «scoop» mínimo al atacar (sin theremin)
    const vib = 1 + vdep * Math.sin(TAU * (vrate + drift) * t) * Math.min(1, Math.max(0, (t - 0.12) * 3.2)) + jit * 0.012;
    ph = (ph + (f0 / RATE) * vib * scp) % 1; const src = WAVES.saw(ph, f0 / RATE);
    body += (src - body) * coef; // pecho: fundamental + primeros armónicos (que no sea un silbido)
    let form = 0; for (let k = 0; k < F.length; k++) { F[k].run(src); form += F[k].band * GAN[k]; }
    nz += (rng.next() * 2 - 1 - nz) * 0.45; let y = (form * 1.5 + body * 0.5 + nz * 0.05) * nrm;
    y *= 1 + 0.05 * Math.sin(TAU * (vrate + drift) * t + 0.9) * Math.min(1, Math.max(0, (t - 0.12) * 3)); // shimmer (temblor de intensidad)
    if (t < on) { const k = t / on; if (aire) { y = y * k + nz * 0.15 * (1 - 0.3 * k); } else if (golpe) { y = t < on * 0.55 ? nz * 0.02 : y * ((t - on * 0.55) / (on * 0.45)); } else if (nariz) { hum += (Math.sin(TAU * ph) - hum) * 0.03; y = y * k * 0.6 + hum * 0.4; } else y *= k; }
    tilt += (y - tilt) * tcoef; y = tilt + (y - tilt) * 0.75; // deja pasar más armónicos (voz áspera, no flauta)
    out[at + i] += Math.tanh(y * 1.1) * e * g; // límite suave: nunca satura
  }
}

// ---------------------------------------------------------------- batería

const noiseAt = (rng) => rng.next() * 2 - 1;
export const DRUMS = {
  bombo: { len: 0.42, fn: (t, r, s) => { s.p = (s.p || 0) + (46 + 170 * Math.exp(-t * 34)) / RATE; return Math.tanh(1.8 * Math.sin(TAU * s.p)) * Math.exp(-t * 8.5) + (t < 0.004 ? noiseAt(r) * 0.35 : 0); } },
  bombo808: { len: 0.95, fn: (t, r, s) => { s.p = (s.p || 0) + (43 + 95 * Math.exp(-t * 26)) / RATE; return Math.tanh(1.5 * Math.sin(TAU * s.p)) * Math.exp(-t * 3.4); } },
  caja: { len: 0.26, fn: (t, r, s) => { s.f ||= new SVF(); if (!s.k) { s.f.set(1900, 0.8); s.k = 1; } s.p = (s.p || 0) + (175 + 60 * Math.exp(-t * 40)) / RATE; s.f.run(noiseAt(r)); return 0.6 * Math.sin(TAU * s.p) * Math.exp(-t * 24) + (s.f.high * 0.35 + s.f.band * 0.45) * Math.exp(-t * 17); } },
  cajasuave: { len: 0.2, fn: (t, r, s) => { s.f ||= new SVF(); if (!s.k) { s.f.set(1300, 0.9); s.k = 1; } s.f.run(noiseAt(r)); s.p = (s.p || 0) + 190 / RATE; return 0.4 * Math.sin(TAU * s.p) * Math.exp(-t * 30) + s.f.band * 0.65 * Math.exp(-t * 22); } },
  aro: { len: 0.07, fn: (t, r, s) => { s.p = (s.p || 0) + 1720 / RATE; return Math.sin(TAU * s.p) * Math.exp(-t * 90) * 0.7 + (t < 0.003 ? noiseAt(r) * 0.5 : 0); } },
  platillo: { len: 0.07, fn: (t, r, s) => hat(t, r, s, 70) }, abierto: { len: 0.34, fn: (t, r, s) => hat(t, r, s, 11) }, crash: { len: 1.7, fn: (t, r, s) => hat(t, r, s, 2.6) * 0.9 }, ride: { len: 0.6, fn: (t, r, s) => { s.q = (s.q || 0) + 3100 / RATE; return hat(t, r, s, 6) * 0.5 + 0.12 * Math.sin(TAU * s.q + 1.4 * Math.sin(TAU * s.q * 1.47)) * Math.exp(-t * 7); } },
  palmas: { len: 0.24, fn: (t, r, s) => { s.f ||= new SVF(); if (!s.k) { s.f.set(1500, 1.6); s.k = 1; } s.f.run(noiseAt(r)); const e = Math.exp(-(t % 0.011) * 260) * (t < 0.033 ? 1 : 0) + (t >= 0.033 ? Math.exp(-(t - 0.033) * 24) : 0); return s.f.band * e * 1.15; } },
  timbal: { len: 0.4, fn: (t, r, s) => { s.p = (s.p || 0) + (105 + 75 * Math.exp(-t * 15)) / RATE; return Math.sin(TAU * s.p) * Math.exp(-t * 9) * 0.95; } }, timbalgrave: { len: 1.1, fn: (t, r, s) => { s.p = (s.p || 0) + (58 + 34 * Math.exp(-t * 18)) / RATE; s.n = (s.n || 0) + (noiseAt(r) - (s.n || 0)) * 0.08; return (Math.sin(TAU * s.p) + s.n * 1.2 * Math.exp(-t * 14)) * Math.exp(-t * 4.2); } },
  maraca: { len: 0.06, fn: (t, r, s) => { s.f ||= new SVF(); if (!s.k) { s.f.set(6200, 0.9); s.k = 1; } s.f.run(noiseAt(r)); return s.f.high * 0.5 * Math.min(1, t * 160) * Math.exp(-t * 60); } }, conga: { len: 0.3, fn: (t, r, s) => { s.p = (s.p || 0) + (205 + 40 * Math.exp(-t * 60)) / RATE; return Math.sin(TAU * s.p) * Math.exp(-t * 14) * 0.85; } }, congaaguda: { len: 0.22, fn: (t, r, s) => { s.p = (s.p || 0) + (320 + 60 * Math.exp(-t * 60)) / RATE; return Math.sin(TAU * s.p) * Math.exp(-t * 19) * 0.8; } }, cencerro: { len: 0.26, fn: (t, r, s) => { s.p = (s.p || 0) + 562 / RATE; s.q = (s.q || 0) + 845 / RATE; return (Math.sign(Math.sin(TAU * s.p)) + Math.sign(Math.sin(TAU * s.q))) * 0.2 * Math.exp(-t * 14); } }, claves: { len: 0.08, fn: (t, r, s) => { s.p = (s.p || 0) + 2450 / RATE; return Math.sin(TAU * s.p) * Math.exp(-t * 55) * 0.8; } }, triangulito: { len: 0.9, fn: (t, r, s) => { s.p = (s.p || 0) + 4800 / RATE; return Math.sin(TAU * s.p + 0.9 * Math.sin(TAU * s.p * 1.41)) * Math.exp(-t * 4.5) * 0.3; } },
  bombo8: { len: 0.18, fn: (t, r, s) => { s.p = (s.p || 0) + (60 + 260 * Math.exp(-t * 30)) / RATE; return WAVES.nes(s.p % 1) * Math.exp(-t * 13); } }, caja8: { len: 0.13, fn: (t, r, s) => lfsr(s, 9000) * Math.exp(-t * 24) * 0.75 }, platillo8: { len: 0.04, fn: (t, r, s) => lfsr(s, 22000) * Math.exp(-t * 85) * 0.5 },
};
const RATIOS = [2, 3, 4.16, 5.43, 6.79, 8.21];
function hat(t, r, s, dec) { if (!s.f) { s.f = new SVF(); s.f.set(7600, 0.9); s.h = RATIOS.map(() => 0); } let x = 0; for (let i = 0; i < 6; i++) { s.h[i] = (s.h[i] + (330 * RATIOS[i]) / RATE) % 1; x += s.h[i] < 0.5 ? 1 : -1; } s.f.run(x * 0.16 + noiseAt(r) * 0.35); return s.f.high * Math.exp(-t * dec) * 0.85; }
function lfsr(s, rate) { if (s.reg === undefined) { s.reg = 1; s.c = 0; s.o = 1; } s.c += rate / RATE; while (s.c >= 1) { s.c--; const b = (s.reg ^ (s.reg >> 1)) & 1; s.reg = (s.reg >> 1) | (b << 14); s.o = s.reg & 1 ? 1 : -1; } return s.o; }

const kits = new Map(); // cada golpe se sintetiza una vez y se reutiliza
export function playDrum(out, at, name, vel = 1) {
  let b = kits.get(name);
  if (!b) { const d = DRUMS[name]; if (!d) throw new Error('Golpe desconocido: ' + name); const n = secs(d.len), rng = new Rng(name), st = {}; b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = d.fn(i / RATE, rng, st) * Math.min(1, (n - i) / 200); kits.set(name, b); }
  const n = Math.min(b.length, out.length - at); for (let i = 0; i < n; i++) out[at + i] += b[i] * vel;
}

// ---------------------------------------------------------------- efectos

export function reverb(x, { size = 0.8, damp = 0.35, wet = 1 } = {}) {
  // Red de ocho retardos con mezcla de Householder: sala estéreo densa
  const L = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797].map((n) => Math.round(n * (0.6 + size))), buf = L.map((n) => new Float32Array(n)), pos = L.map(() => 0), lp = L.map(() => 0), fb = 0.72 + 0.2 * Math.min(1, size), l = new Float32Array(x.length), r = new Float32Array(x.length), y = new Float32Array(8), pre = 520; let hp = 0;
  for (let i = 0; i < x.length; i++) {
    const s = i >= pre ? x[i - pre] : 0; hp += (s - hp) * 0.012; const inp = (s - hp) * 0.32; let sum = 0; for (let k = 0; k < 8; k++) { y[k] = buf[k][pos[k]]; lp[k] += (y[k] - lp[k]) * (1 - damp); sum += lp[k]; } sum *= 0.25;
    for (let k = 0; k < 8; k++) { buf[k][pos[k]] = (lp[k] - sum) * fb + inp * (k & 1 ? -1 : 1); if (++pos[k] >= L[k]) pos[k] = 0; }
    l[i] = (y[0] + y[2] - y[5] + y[7]) * wet; r[i] = (y[1] - y[3] + y[4] + y[6]) * wet;
  }
  return [l, r];
}
export function echo(x, time, fb = 0.4, tone = 0.45) { const d = secs(time), l = new Float32Array(x.length), r = new Float32Array(x.length); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const p = i >= d ? r[i - d] : 0, q = i >= d ? l[i - d] : 0; a += (p * fb + (i >= d ? x[i - d] : 0) - a) * (1 - tone * 0.8); l[i] = a; b += (q * fb - b) * (1 - tone * 0.8); r[i] = b; } return [l, r]; }
export function chorus(x, depth = 0.0032, rate = 0.55) { const l = new Float32Array(x.length), r = new Float32Array(x.length), at = (p) => { const i = Math.floor(p), f = p - i; return i < 0 ? 0 : x[i] + ((x[i + 1] || 0) - x[i]) * f; }; for (let i = 0; i < x.length; i++) { const t = (i / RATE) * TAU * rate, b = 0.011; l[i] = 0.72 * x[i] + 0.5 * at(i - (b + depth * Math.sin(t)) * RATE); r[i] = 0.72 * x[i] + 0.5 * at(i - (b + depth * Math.sin(t + 2.1)) * RATE); } return [l, r]; }
export function filter(x, freq, type = 'low', q = 0.7) { const f = new SVF(); f.set(freq, q); for (let i = 0; i < x.length; i++) { f.run(x[i]); x[i] = f[type]; } return x; }

// Masterización: quita continua, comprime con suavidad y limita sin recortar
export function master(L, R, { peak = 0.94, target = -15 } = {}) {
  const n = L.length; let dl = 0, dr = 0; for (let i = 0; i < n; i++) { dl += (L[i] - dl) * 0.0007; dr += (R[i] - dr) * 0.0007; L[i] -= dl; R[i] -= dr; }
  const win = 4410; const loud = []; for (let i = 0; i + win <= n; i += win) { let s = 0; for (let k = i; k < i + win; k++) s += L[k] * L[k] + R[k] * R[k]; loud.push(s / (2 * win)); }
  loud.sort((a, b) => b - a); const top = loud.slice(0, Math.max(1, Math.ceil(loud.length * 0.6))), rms = Math.sqrt(top.reduce((a, b) => a + b, 0) / top.length) || 1e-6, gain = Math.min(12, 10 ** (target / 20) / rms);
  let e = 0; for (let i = 0; i < n; i++) { let a = L[i] * gain, b = R[i] * gain; const p = Math.max(Math.abs(a), Math.abs(b)); e = p > e ? e + (p - e) * 0.012 : e + (p - e) * 0.00012; const g = e > 0.42 ? (0.42 + (e - 0.42) * 0.45) / e : 1; a *= g; b *= g; L[i] = a; R[i] = b; }
  // Limitador con anticipación
  const look = 128, g = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (p > peak) { const need = peak / p; for (let k = Math.max(0, i - look); k <= i; k++) if (g[k] > need) g[k] = need; } }
  let s = 1; for (let i = 0; i < n; i++) { s = g[i] < s ? s + (g[i] - s) * 0.09 : s + (1 - s) * 0.0006 * (g[i] >= s ? 1 : 0); if (s > g[i]) s = Math.min(s, g[i] + (s - g[i]) * 0.9); L[i] = Math.max(-peak, Math.min(peak, L[i] * Math.min(s, g[i] + 0.02))); R[i] = Math.max(-peak, Math.min(peak, R[i] * Math.min(s, g[i] + 0.02))); }
  return [L, R];
}

export function writeWAV(channels, rate = RATE) {
  const n = channels[0].length, c = channels.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  let o = 44; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(channels[k][i] * 32767))), o); o += 2; }
  return b;
}
