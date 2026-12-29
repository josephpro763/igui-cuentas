// El tocadiscos: canciones con sus notas en directo, y efectos con su onda y dos mandos para jugar.
import { archivo, crear, leerArchivo } from './api.js';
import { h, boton, ponerGlifo, reloj, pieza, fallo, avisar, mayuscula } from './dom.js';
import { sonar, cabezal, saltar, seguir, espectro, ponerBucle, enBucle, ponerVolumen, verVolumen, sonando } from './sound.js';

const TINTAS = ['#ffd45e', '#ff8f7a', '#7fe0c0', '#c9a2ff', '#58c8ff', '#ff9fd0', '#a6e86a', '#fff4dc'], OSCURA = ['#a8791f', '#a84a3f', '#2f8a72', '#6f4fae', '#2a72a8', '#a84a7c', '#5a9130', '#a89878'];
const PISTA = { rhodes: 'Piano eléctrico', colchon: 'Colchón', organo: 'Órgano', laud: 'Laúd', vibrafono: 'Vibráfono', xilofono: 'Xilófono', acido: 'Ácido', skank: 'Guitarra a contratiempo', bateria: 'Batería', percusion: 'Percusión', melodia: 'Melodía' };
const FASE = { intro: 'Entrada', A: 'Estrofa', B: 'Estribillo', C: 'Puente', final: 'Final', outro: 'Final' };

/** Lee lo justo de un MIDI: pistas con sus notas, en segundos */
export function leerMIDI(buf) {
  const d = new DataView(buf), n = d.getUint16(10), ppq = d.getUint16(12), out = []; let p = 14, us = 5e5; for (let t = 0; t < n && p + 8 <= d.byteLength; t++) {
    const fin = p + 8 + d.getUint32(p + 4); let q = p + 8, at = 0, corre = 0, nombre = '', canal = 0; const on = new Map(), notas = [], vlq = () => { let v = 0, b; do { b = d.getUint8(q++); v = (v << 7) | (b & 127); } while (b & 128); return v; };
    while (q < fin) { at += vlq(); let s = d.getUint8(q); if (s & 128) { q++; if (s < 0xf0) corre = s; } else s = corre; if (s === 0xff) { const k = d.getUint8(q++), l = vlq(); if (k === 3) nombre = new TextDecoder().decode(new Uint8Array(buf, q, l)); if (k === 0x51) us = (d.getUint8(q) << 16) | (d.getUint8(q + 1) << 8) | d.getUint8(q + 2); q += l; } else if (s >= 0xf0) q += vlq(); else { const c = s >> 4, a = d.getUint8(q++), b = c === 12 || c === 13 ? 0 : d.getUint8(q++); canal = s & 15; if (c === 9 && b) on.set(a, [at, b]); else if (c === 8 || c === 9) { const o = on.get(a); if (o) { notas.push({ t: o[0], d: at - o[0], n: a, v: o[1] / 127 }); on.delete(a); } } } } if (notas.length) out.push({ nombre, bateria: canal === 9, notas }); p = fin;
  } const s = us / 1e6 / ppq; for (const t of out) for (const x of t.notas) { x.t *= s; x.d *= s; } return out;
}

const mandoVolumen = () => { const v = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Volumen', title: 'Volumen', oninput: () => ponerVolumen(Math.max(0.0001, v.value / 100)) }); v.value = Math.round(verVolumen() * 100); return v; };

/** Base común: botón de tocar, tiempo, posición y un lienzo de píxeles grandes */
class Tocador {
  constructor(raiz, url, { titulo, musica, dura, picos }) {
    this.url = url; this.titulo = titulo; this.musica = musica; this.dura = dura; this.picos = picos || []; this.vivo = true; this.lienzo = h('canvas', { role: 'img', 'aria-label': `${titulo}, sonido`, style: { cursor: 'pointer' } }); this.g = this.lienzo.getContext('2d'); this.caja = h('div.lienzo', { style: { 'place-items': 'start' } }, this.lienzo); this.play = boton({ icono: 'play', titulo: 'Tocar o parar', clase: 'principal', onclick: () => this.tocar() }); this.tiempo = h('span'); this.barra = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': 'Posición', style: { flex: '1' }, oninput: () => this.ir((this.barra.value / 1000) * this.largo()) }); this.mandos = h('div.controles', this.play, this.tiempo, this.barra); raiz.append(this.caja, this.mandos);
    const aviso = (si) => { ponerGlifo(this.play, si ? 'pausa' : 'play'); }; this.aviso = aviso; seguir(url, aviso); aviso(sonando() === url); this.lienzo.addEventListener('click', (e) => this.pulsar(e)); let antes = 0; const vuelta = (t) => { if (!this.vivo) return; requestAnimationFrame(vuelta); if (document.hidden || t - antes < 32) return; const dt = Math.min(0.1, (t - antes) / 1000); antes = t; const c = cabezal(this.url); if (document.activeElement !== this.barra || c.si) this.barra.value = Math.round((c.t / this.largo()) * 1000); const L = this.largo(); this.tiempo.textContent = L < 10 ? `${c.t.toFixed(1).replace('.', ',')} / ${L.toFixed(1).replace('.', ',')} s` : `${reloj(c.t)} / ${reloj(L)}`; this.dibujar(c, dt); }; requestAnimationFrame(vuelta);
  }
  largo() { return cabezal(this.url).dura || this.dura || 1; }
  tocar() { sonar(this.url, { titulo: this.titulo, musica: this.musica, aviso: this.aviso, bucle: this.bucle }); }
  ir(t) { if (cabezal(this.url).dura) saltar(t); else sonar(this.url, { titulo: this.titulo, musica: this.musica, aviso: this.aviso, desde: t, bucle: this.bucle }); }
  cerrar() { this.vivo = false; seguir(this.url, null); }
  medir() { const px = window.iguiPixel, z = px.pantalla, w = Math.max(60, Math.ceil((this.caja.clientWidth * px.d) / z)), a = Math.max(50, Math.ceil((this.caja.clientHeight * px.d) / z)), c = this.lienzo; if (c.width !== w || c.height !== a) { c.width = w; c.height = a; c.style.width = (w * z) / px.d + 'px'; c.style.height = (a * z) / px.d + 'px'; } return [w, a]; }
  punto(e) { const r = this.lienzo.getBoundingClientRect(), z = window.iguiPixel.css; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; }
}

export class VisorMusica extends Tocador {
  constructor(raiz, c, { audio = 'musica.wav', midi = 'partitura.mid' } = {}) {
    super(raiz, archivo(c.id, audio), { titulo: c.titulo, musica: true, dura: c.datos.segundos, picos: c.datos.picos }); this.d = c.datos; this.bucle = !!this.d.bucle; const rep = boton({ icono: 'repetir', titulo: 'Repetir en bucle', onclick: () => { this.bucle = !this.bucle; if (cabezal(this.url).dura) ponerBucle(this.bucle); rep.classList.toggle('hundido', this.bucle); } }); rep.classList.toggle('hundido', this.bucle || (sonando() === this.url && enBucle())); this.mandos.append(rep, mandoVolumen());
    if (midi) leerArchivo(archivo(c.id, midi)).then((b) => { if (!b || !this.vivo) return; this.pistas = leerMIDI(b); const l = this.pistas.filter((t) => !t.bateria).flatMap((t) => t.notas.map((n) => n.n)); this.lo = Math.min(...l, 60) - 2; this.hi = Math.max(...l, 72) + 2; this.leyenda(raiz); }).catch(fallo);
    if (this.d.secciones?.length) { const bar = (this.d.segundosCompas = (Number(String(this.d.compas).split('/')[0]) * 60) / this.d.bpm); this.partes = this.d.secciones.map((s) => ({ nombre: FASE[s.nombre] || s.nombre, t: s.desde * bar, d: s.compases * bar })); raiz.insertBefore(h('div.fila', this.partes.map((s) => h('button.chip', { type: 'button', style: { flex: `${s.d} 1 0`, 'justify-content': 'center' }, title: `Ir a ${s.nombre.toLowerCase()}`, onclick: () => this.ir(s.t) }, s.nombre))), this.mandos); this.fichas = [...raiz.querySelectorAll('.fila > .chip')]; }
  }
  leyenda(raiz) { raiz.insertBefore(h('div.fila.mini', this.pistas.map((t, i) => h('span.fila', { style: { gap: '6px' } }, h('i', { style: { width: '12px', height: '12px', background: t.bateria ? '#8d7bb8' : TINTAS[i % 8] } }), PISTA[t.nombre] || mayuscula(t.nombre)))), this.mandos); }
  pulsar(e) { const [x] = this.punto(e), w = this.lienzo.width; this.ir(Math.max(0, cabezal(this.url).t + (x - w * 0.3) / this.ritmo())); }
  ritmo() { return Math.max(18, Math.min(70, this.lienzo.width / 9)); }
  dibujar(c) {
    const [w, a] = this.medir(), g = this.g, v = this.ritmo(), x0 = Math.round(w * 0.3), t = c.t; g.fillStyle = '#1a1230'; g.fillRect(0, 0, w, a);
    const beat = 60 / (this.d.bpm || 100), n = Number(String(this.d.compas || '4').split('/')[0]) || 4; for (let i = Math.max(0, Math.floor((t - x0 / v) / beat)); ; i++) { const x = Math.round(x0 + (i * beat - t) * v); if (x > w) break; g.fillStyle = i % n ? '#251a42' : '#3a2c62'; g.fillRect(x, 0, 1, a); }
    if (this.pistas) { const suelo = 14, alto = Math.max(1, Math.min(4, Math.floor((a - suelo - 8) / (this.hi - this.lo)))), base = Math.round((a - suelo + (this.hi - this.lo) * alto) / 2); this.pistas.forEach((p, k) => { const claro = TINTAS[k % 8], osc = OSCURA[k % 8]; for (const q of p.notas) { const x = Math.round(x0 + (q.t - t) * v); if (x > w) break; const l = Math.max(2, Math.round(q.d * v) - 1); if (x + l < 0) continue; const ya = t >= q.t && t < q.t + q.d && c.si; if (p.bateria) { const f = q.n <= 36 ? 0 : q.n <= 40 ? 1 : q.n >= 49 ? 3 : 2, y = a - 4 - f * 3; g.fillStyle = t >= q.t && t < q.t + 0.12 && c.si ? '#ffffff' : x < x0 ? '#4b3d70' : '#8d7bb8'; g.fillRect(x, y, 2, 2); continue; } const y = base - Math.round((q.n - this.lo) * alto); g.fillStyle = ya ? '#ffffff' : x + l < x0 ? osc : claro; g.fillRect(x, y, l, Math.max(2, alto)); if (alto > 2 && !ya) { g.fillStyle = osc; g.fillRect(x, y + alto - 1, l, 1); } } }); }
    g.fillStyle = '#ff8f5a'; g.fillRect(x0, 0, 1, a); g.fillRect(x0 - 2, 0, 5, 2); g.fillRect(x0 - 1, 2, 3, 1); this.fichas?.forEach((f, i) => { const s = this.partes[i]; f.classList.toggle('puesto', t >= s.t && t < s.t + s.d && (c.si || t > 0)); });
  }
}

/** Solo la onda: para efectos y para el tema de un pack */
export class VisorOnda extends Tocador {
  constructor(raiz, url, o) { super(raiz, url, { ...o, musica: !!o.musica }); this.bucle = !!o.bucle; this.mandos.append(mandoVolumen()); if (o.baile) this.caja.append(h('div', { style: { position: 'absolute', right: '12px', bottom: '8px', 'pointer-events': 'none' } }, pieza('mini_bailar'))); }
  pulsar(e) { const [x] = this.punto(e); this.ir((x / this.lienzo.width) * this.largo()); }
  dibujar(c) { const [w, a] = this.medir(), g = this.g, n = Math.floor((w - 8) / 4), q = c.t / this.largo(), P = this.picos, vivo = espectro(n); g.fillStyle = '#1a1230'; g.fillRect(0, 0, w, a); for (let i = 0; i < n; i++) { const v = (P[Math.floor((i * P.length) / n)] || 0) / 100, s = Math.max(1, Math.round((v + (vivo && c.si ? vivo[i] * 0.12 : 0)) * (a / 2 - 8))), ya = i / n <= q && c.t > 0, x = 4 + i * 4; g.fillStyle = ya ? '#ffd45e' : '#6f5aa6'; g.fillRect(x, (a >> 1) - s, 3, s * 2); g.fillStyle = ya ? '#fff4dc' : '#9a83d4'; g.fillRect(x, (a >> 1) - s, 3, 1); g.fillStyle = ya ? '#b87628' : '#46376f'; g.fillRect(x, (a >> 1) + s - 1, 3, 1); } g.fillStyle = '#ff8f5a'; g.fillRect(4 + Math.round(q * (w - 8)), 2, 1, a - 4); }
}

/** Efecto de sonido con dos mandos para probar otras versiones al momento */
export class VisorEfecto extends VisorOnda {
  constructor(raiz, c, { responder }) {
    super(raiz, archivo(c.id, c.archivos.find((f) => f.main)?.file || 'efecto.wav'), { titulo: c.titulo, dura: c.datos.segundos, picos: c.datos.picos }); const e = c.plan.efecto || { id: c.datos.efecto }, dial = (nombre, min, max, v0) => { const r = h('input', { type: 'range', min, max, step: 0.05, 'aria-label': nombre }); r.value = Math.log2(v0 || 1); r.addEventListener('change', probar); return r; }, valor = (r) => Math.round(2 ** Number(r.value) * 100) / 100; let semilla = c.plan.semilla ?? 1;
    const probar = () => { const q = new URLSearchParams({ efecto: e.id, semilla, tono: valor(tono), largo: valor(largo) }); sonar('api/oir?' + q, { titulo: c.titulo }); }, tono = dial('Tono', -1.6, 1.6, e.tono), largo = dial('Duración', -1.4, 1.4, e.largo);
    raiz.append(h('div.controles', h('label.fila', 'Tono', tono), h('label.fila', 'Duración', largo), boton({ texto: 'Otro parecido', icono: 'dado', onclick: () => { semilla = 2 + Math.floor(Math.random() * 99998); probar(); } }), h('span.hueco'), boton({ texto: 'Guardar este', onclick: () => crear({ tipo: 'efecto', datos: { efecto: e.id, tono: valor(tono), largo: valor(largo), semilla } }).then((r) => { responder(r); avisar('Lo guardo en tus creaciones.', { segundos: 2.5 }); }).catch(fallo) })));
  }
}

