// Todo lo que suena en la página pasa por aquí: una sola cosa a la vez, con su analizador para dibujar el sonido.
import { decir, sonidoDe } from './api.js';
import { fallo } from './dom.js';

let ctx = null, nodo = null; const audio = new Audio(); audio.preload = 'metadata'; let url = null, puesto = null, aviso = null, esMusica = false, buclea = false;
let volumen = 0.8; try { const v = Number(localStorage.getItem('igui.volumen')); if (v > 0 && v <= 1) volumen = v; } catch { /* sin memoria */ } audio.volume = volumen;

function despertar() { if (!ctx) try { ctx = new AudioContext(); const f = ctx.createMediaElementSource(audio); nodo = ctx.createAnalyser(); nodo.fftSize = 2048; nodo.smoothingTimeConstant = 0.72; f.connect(nodo); nodo.connect(ctx.destination); } catch { ctx = null; nodo = null; } ctx?.resume?.(); }
const cuenta = () => { const si = !audio.paused && !audio.ended; aviso?.(si); decir('suena', si && esMusica); decir('sonido', { url, si }); };
for (const e of ['play', 'pause', 'ended']) audio.addEventListener(e, cuenta);

export const sonando = () => (audio.paused ? null : url);
/** Toca `u` (o lo pausa si ya estaba sonando). `aviso(si)` se llama cada vez que empieza o para. */
export function sonar(u, { musica = false, aviso: a = null, desde = null, bucle = false } = {}) {
  if (url === u && !audio.paused && desde === null) { audio.pause(); return; } if (url !== u) { aviso?.(false); audio.pause(); url = u; puesto = null; } aviso = a; esMusica = musica; buclea = bucle; audio.loop = bucle; despertar(); const toca = () => { if (desde !== null) audio.currentTime = desde; else if (audio.ended) audio.currentTime = 0; audio.play().catch((e) => { if (e.name !== 'AbortError') fallo(new Error('El navegador no me deja tocar eso ahora mismo.')); }); };
  if (puesto === u) toca(); else sonidoDe(u).then((s) => { if (url !== u) return; audio.src = s; puesto = u; toca(); }).catch(fallo);
}
export const parar = () => { audio.pause(); };
export const seguir = (u, a) => { if (url === u) aviso = a; };
export const cabezal = (u) => (url === u ? { t: audio.currentTime, dura: audio.duration || 0, si: !audio.paused } : { t: 0, dura: 0, si: false });
export const saltar = (t) => { audio.currentTime = Math.max(0, t); };
export const ponerBucle = (si) => { buclea = si; audio.loop = si; };
export const ponerVolumen = (v) => { volumen = v; audio.volume = v; try { localStorage.setItem('igui.volumen', String(v)); } catch { /* sin memoria */ } };
export const verVolumen = () => volumen;
/** Espectro de lo que suena ahora, 0–1, en `n` bandas musicales */
export function espectro(n) { if (!nodo || audio.paused) return null; const d = new Uint8Array(nodo.frequencyBinCount); nodo.getByteFrequencyData(d); const out = [], top = Math.log(d.length * 0.55), low = Math.log(2); for (let i = 0; i < n; i++) { const a = Math.floor(Math.exp(low + ((top - low) * i) / n)), b = Math.max(a + 1, Math.floor(Math.exp(low + ((top - low) * (i + 1)) / n))); let m = 0; for (let k = a; k < b; k++) m = Math.max(m, d[k]); out.push(m / 255); } return out; }
export const enBucle = () => buclea;
