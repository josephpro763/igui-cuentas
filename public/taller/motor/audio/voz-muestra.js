// Muestreador de voz: canta una sílaba afinando una vocal HUMANA grabada (voz-datos.js).
// Pliega el tono por octavas para no deformar los formantes, repite el tramo sostenido para durar,
// y le pone un pequeño ataque de consonante. No es un cantante: timbre humano, uniones de muestreador.
import { VOZ_LIBRE } from './voz-datos.js';
import { VOZ_CONS } from './voz-cons.js';
import { RATE } from './synth.js';

const SR = VOZ_LIBRE.rate; // frecuencia de las muestras (22050)
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

let VOC = null;
function b64bytes(s) { if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(s, 'base64')); const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
// Periodo local y cuán periódico es (autocorrelación normalizada alrededor del periodo esperado)
function periodoLocal(f, o, per) {
  const lo = Math.round(per * 0.82), hi = Math.round(per * 1.22), span = Math.min(f.length - o - hi, Math.round(per * 3));
  if (span < per) return { lag: per, sim: 0 };
  let best = per, bv = -1;
  for (let lag = lo; lag <= hi; lag++) { let s = 0, e1 = 0, e2 = 0; for (let i = 0; i < span; i++) { const a = f[o + i], b = f[o + i + lag]; s += a * b; e1 += a * a; e2 += b * b; } const vv = s / (Math.sqrt(e1 * e2) + 1e-9); if (vv > bv) { bv = vv; best = lag; } }
  return { lag: best, sim: bv };
}
function cargar() {
  if (VOC) return VOC; VOC = {};
  for (const [k, v] of Object.entries(VOZ_LIBRE.vocales)) {
    const u = b64bytes(v.pcm), i16 = new Int16Array(u.buffer, u.byteOffset, u.byteLength >> 1), n = i16.length, f0 = new Float32Array(n);
    for (let i = 0; i < n; i++) f0[i] = i16[i] / 32768;
    // Busca el punto MÁS estable (más periódico) y repite solo unos pocos periodos ahí: tono plano, sin subida.
    const per = SR / v.hz; let bo = Math.floor(n * 0.35), bl = per, bs = -1;
    for (let o = Math.round(per); o + Math.round(per * 4) < n; o += Math.round(per * 0.5)) { const r = periodoLocal(f0, o, per); if (r.sim > bs) { bs = r.sim; bo = o; bl = r.lag; } }
    const L = Math.max(2, Math.round((bl * 3) / 1)) | 0, cf = Math.min(L >> 2, Math.round(SR * 0.004)); // ~3 periodos
    const f = new Float32Array(L); for (let i = 0; i < L; i++) f[i] = f0[bo + i];
    for (let i = 0; i < cf && bo + L + i < n; i++) { const w = i / cf; f[i] = f[i] * w + f0[bo + L + i] * (1 - w); } // costura corta
    VOC[k] = { f, L, hz: SR / bl }; // tono corregido por el periodo local
  }
  return VOC;
}

export const credito = VOZ_LIBRE.credito + ' · ' + VOZ_CONS.credito;

// Consonantes grabadas, decodificadas una sola vez.
let CONSD = null;
function cargarCons() {
  if (CONSD) return CONSD; CONSD = {};
  for (const [k, v] of Object.entries(VOZ_CONS.cons)) { const u = b64bytes(v.pcm), i16 = new Int16Array(u.buffer, u.byteOffset, u.byteLength >> 1), f = new Float32Array(i16.length); for (let i = 0; i < i16.length; i++) f[i] = i16[i] / 32768; CONSD[k] = { f, voiced: v.voiced }; }
  return CONSD;
}
// Qué consonante grabada corresponde a cada letra (c y g dependen de la vocal)
function consKey(c, fin) {
  if (!c || c === 'h' || c === 'w' || c === 'u') return null;
  if (c === 'c') return fin ? 's' : 'k'; if (c === 'q') return 'k'; if (c === 'z' || c === 'x') return 's';
  if (c === 'v') return 'b'; if (c === 'g') return fin ? 'j' : 'g';
  return c; // p t k b d g m n s f j l r y
}

/** Canta una sílaba (consonante + vocal), afinada a `note`, durante `dur` s, sumándola en `out` (a RATE).
 *  Vocal y consonante son humanas (grabadas); así se forman PALABRAS de verdad. */
export function cantarMuestra(out, at, note, dur, vel, syl, rng) {
  const voc = cargar(), vow = (syl && syl.v) || 'a', v = voc[vow] || voc.a, f = v.f, L = v.L;
  let target = hz(note); const base = v.hz; // pliega por octavas: ratio dentro de [0.707, 1.414]
  while (target / base > 1.414) target /= 2; while (target / base < 0.707) target *= 2;
  const paso0 = (target / base) * (SR / RATE);
  const total = Math.min(Math.floor(dur * RATE), out.length - at); if (total <= 0) return;
  // --- Consonante de ataque (humana, grabada): antes de la vocal, para que se formen PALABRAS. ---
  const c = syl && syl.c ? String(syl.c).toLowerCase() : '', fin = /[eiéí]/.test(vow);
  const kc = consKey(c, fin), cv = kc && cargarCons()[kc];
  let cLen = 0;
  if (cv) {
    const cs = cv.f, cn = cs.length, stepC = SR / RATE, lim = Math.floor(total * 0.6);
    cLen = Math.min(Math.round(cn / stepC), lim);
    const gc = (cv.voiced ? 0.9 : 0.8) * vel;
    for (let i = 0; i < cLen; i++) { const p = i * stepC, idx = p | 0, a = cs[idx], b = cs[idx + 1 < cn ? idx + 1 : idx]; out[at + i] += (a + (b - a) * (p - idx)) * gc; }
  }

  // --- Vocal: unísono de 10 voces humanas, el resto de la nota ---
  const at2 = at + cLen, n = total - cLen; if (n <= 0) return;
  const atk = Math.min(n * 0.3, Math.round(RATE * 0.012)) | 0, rel = Math.min(n * 0.3, Math.round(RATE * 0.025)) | 0;
  const N = 10, spread = 0.008, vdep = 0.012, g = 0.9 / Math.sqrt(N);
  const ph = new Float64Array(N), dt = new Float64Array(N), vr = new Float64Array(N), vp = new Float64Array(N);
  for (let k = 0; k < N; k++) { ph[k] = rng.next() * L; dt[k] = 1 + (k / (N - 1) - 0.5) * 2 * spread + (rng.next() - 0.5) * 0.0016; vr[k] = 4.7 + rng.next() * 1.1; vp[k] = rng.next() * 6.2831853; }
  for (let i = 0; i < n; i++) {
    const tt = i / RATE, cre = Math.min(1, tt / 0.3);
    let e = 1; if (i < atk) e = Math.sin(((i / atk) * Math.PI) / 2); else if (i > n - rel) e = (n - i) / rel;
    let s = 0;
    for (let k = 0; k < N; k++) { const p = ph[k], idx = p | 0; s += f[idx] + (f[idx + 1 < L ? idx + 1 : 0] - f[idx]) * (p - idx); ph[k] += paso0 * dt[k] * (1 + Math.sin(tt * vr[k] * 6.2831853 + vp[k]) * vdep * cre); if (ph[k] >= L) ph[k] -= L; }
    out[at2 + i] += s * e * vel * g;
  }
}
