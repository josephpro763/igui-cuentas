// El taller vivo. Un lienzo pequeño (un píxel de arte = un píxel del lienzo) ampliado a múltiplos enteros:
// Miniclaude pasea, trabaja en el puesto que toca, enseña lo que termina, baila si hay música y duerme si nadie le habla.
import { arte, archivo, foto } from './api.js';
import { h, quieto } from './dom.js';

const ALTO = 150, SUELO = 104, PIE = 113, PASEO = 137, MINIMO = 630, MUEBLES = 594, LEJOS = [118, 141]; // alturas: borde del suelo, pie de los muebles, paseo
const azar = (a, b) => a + Math.random() * (b - a), elige = (l) => l[Math.floor(Math.random() * l.length)], entero = Math.round;
const HORA = () => { const x = new Date().getHours() + new Date().getMinutes() / 60; return x >= 6 && x < 9 ? 0 : x >= 9 && x < 18.5 ? 1 : x >= 18.5 && x < 20.5 ? 2 : 3; };

const ALTURA = 48, MEDIO = 28; // lo que ocupa Miniclaude: de los pies a la boina y del centro a la punta del brazo

// Puestos de trabajo: de qué se ocupan, qué gesto hace Miniclaude y dónde se coloca respecto al mueble
const PUESTOS = {
  puerta: { rotulo: 'Conectar con Claude', ancho: 62, aqui: [54, 126, -1] }, estanteria: { rotulo: 'Mis creaciones', ancho: 66, aqui: [-48, 127, 1] }, vitrina: { rotulo: 'Mis favoritas', ancho: 62, aqui: [-46, 127, 1] },
  cofre: { rotulo: 'Crear paso a paso', tipo: 'pack', ancho: 58, gesto: 'teclear', aqui: [-46, 126, 1] }, caballete: { rotulo: 'Hacer un dibujo', tipo: 'imagen', ancho: 62, gesto: 'pintar', aqui: [-50, 124, 1] }, arcade: { rotulo: 'Pixel art', tipo: 'sprite', ancho: 56, gesto: 'teclear', aqui: [-42, 124, 1] },
  impresora: { rotulo: 'Hacer algo en 3D', tipo: 'modelo', ancho: 70, gesto: 'pensar', aqui: [-54, 126, 1] }, sintetizador: { rotulo: 'Hacer una canción', tipo: 'musica', ancho: 74, gesto: 'teclear', aqui: [-42, 126, 1] }, radio: { rotulo: 'Hacer un sonido', tipo: 'efecto', ancho: 50, gesto: 'teclear', aqui: [-44, 126, 1] },
};
const PUESTO_DE = Object.fromEntries(Object.entries(PUESTOS).filter(([, p]) => p.tipo).map(([k, p]) => [p.tipo, k]));

const OCIO = ['¿Y si pintamos un mar de noche?', 'Con cuatro patitas se llega antes a todo.', 'Hoy huele a pintura fresca.', '¿Qué hacemos hoy?', 'El gato no ayuda mucho, la verdad.', '♪ la la la ♪', 'Me gusta el píxel de la esquina.', 'Las sombras, siempre moradas.', 'Soy cuadrado, sí. Y a mucha honra.', '¿Me haces un retrato?'], frase = () => { const f = elige(OCIO); return typeof f === 'function' ? f() : f; };

class Actor {
  constructor(sala, ropa, x, y) { this.sala = sala; this.ropa = ropa; this.x = x; this.y = y; this.lado = 1; this.gesto = 'quieto'; this.t = 0; this.guion = null; this.alza = null; this.fuera = false; this.guino = azar(2, 5); }
  poner(g) { if (this.gesto !== g) { this.gesto = g; this.t = 0; } }
  *espera(s) { for (let t = 0; t < s;) t += yield; }
  *ir(x, y, v = 36) { if (quieto()) { this.x = x; this.y = y; return; } this.poner('andar'); for (;;) { const dt = yield, dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy * 1.6); if (d < 1.5) break; const p = Math.min(1, (v * dt) / d); if (Math.abs(dx) > 1) this.lado = dx > 0 ? 1 : -1; this.x += dx * p; this.y += dy * p; } this.x = x; this.y = y; this.poner('quieto'); }
  paso(dt) { this.t += dt; if (!this.guion) this.guion = this.siguiente(); const r = this.guion.next(dt); if (r.done) this.guion = this.siguiente(); }
  dibujar(s) {
    let g = this.gesto; if (this.ropa === 'mini' && g === 'quieto') { this.guino -= 0.033; if (this.guino < 0) { g = 'parpadeo'; if (this.guino < -0.13) this.guino = azar(1.6, 5); } }
    const name = `${this.ropa}_${g}`, p = arte.taller.piezas[name] || arte.taller.piezas[`${this.ropa}_quieto`], f = quieto() ? 0 : Math.floor((this.t * 1000) / p.ms) % p.n, x = entero(this.x), y = entero(this.y); s.sombra(x, y, g === 'dormir' ? 27 : 23); s.pieza(name, x, y, f, this.lado < 0);
  }
  *siguiente() { yield* this.espera(1); }
}

class Mascota extends Actor {
  constructor(sala, x) { super(sala, 'mini', x, PASEO); this.quietud = 0; }
  interrumpir(guion) { this.alza = null; this.guion = guion; }
  *siguiente() { // sin encargos: pasea, comenta algo o se echa una siesta
    const s = this.sala, job = s.enMarcha(); if (job) { yield* this.trabajar(job); return; } if (s.musica) { yield* this.bailar(); return; }
    this.poner('quieto'); if (s.ocio > 100) { yield* this.dormir(); return; } for (let t = 0, fin = azar(7, 16); t < fin;) { t += yield; if (s.enMarcha() || s.musica) return; }
    const r = Math.random(); if (r < 0.4) yield* this.ir(...s.sitioLibre()); else if (r < 0.55) { this.poner('pensar'); s.decir(frase(), 5); yield* this.espera(5); } else if (r < 0.75) { this.poner('mirar'); yield* this.espera(4); }
  }
  *trabajar(job) {
    const s = this.sala, k = PUESTO_DE[job.tipo] || 'caballete', p = PUESTOS[k], m = s.sitios[k]; yield* this.ir(m.x + p.aqui[0], p.aqui[1], 90); this.lado = p.aqui[2]; this.poner(p.gesto); let t = 0;
    while (s.enMarcha()?.n === job.n) { const dt = yield; t += dt; if (t > 0.34) { t = 0; s.taller(k, job.tipo); } } this.poner('quieto');
  }
  *mostrar(img, texto) { const s = this.sala; this.y = Math.max(this.y, 128); this.poner('mostrar'); this.alza = { img, t: 0 }; s.decir(texto, 3.4); s.confeti(this.x, this.y - ALTURA - 20, 12); yield* this.espera(3.3); this.alza = null; this.poner('feliz'); yield* this.espera(0.8); }
  *saludar(texto) { this.poner('saludar'); if (texto) this.sala.decir(texto, 4); yield* this.espera(2.4); this.poner('quieto'); }
  *duda(texto) { this.poner('pensar'); this.sala.decir(texto, 4); yield* this.espera(3.4); }
  *bailar() { const s = this.sala; this.poner('bailar'); let t = 0; while (s.musica && !s.enMarcha()) { t += yield; if (t > 1) { t = 0; s.nota(this.x + azar(-24, 24), this.y - ALTURA); } } this.poner('quieto'); }
  *dormir() { const s = this.sala; yield* this.ir(s.siesta, 141); this.lado = 1; this.poner('dormir'); let t = 0; while (s.ocio > 1 && !s.enMarcha() && !s.musica) { t += yield; if (t > 1.7) { t = 0; s.zeta(this.x + 20, this.y - ALTURA + 4); } } this.poner('feliz'); yield* this.espera(0.5); }
}

class Visita extends Actor {
  constructor(sala, nombre, orden) { super(sala, 'claude', sala.sitios.puerta.x, PIE + 2); this.nombre = nombre; this.orden = orden; this.guion = this.entrar(); }
  casa() { const s = this.sala; return [s.sitios.puerta.x + 62 + this.orden * 60, PASEO - 3 + (this.orden % 2) * 5]; }
  *entrar() { const s = this.sala; s.abrir(2.2); yield* this.espera(0.5); yield* this.ir(...this.casa(), 44); this.lado = 1; this.poner('saludar'); if (!this.orden) { s.decir(`¡Hola, ${this.nombre}! Pasa, pasa.`, 4); if (!s.enMarcha()) s.mini.interrumpir(s.mini.saludar()); } yield* this.espera(2.4); this.poner('quieto'); }
  *salir() { const s = this.sala; s.abrir(4); yield* this.ir(s.sitios.puerta.x, PIE + 2, 60); this.fuera = true; yield; }
  despedir() { this.yendose = true; this.guion = this.salir(); }
  *siguiente() { const s = this.sala, job = s.enMarcha(); if (this.yendose) { this.fuera = true; return; } if (job && job.autor === this.nombre) { const k = PUESTO_DE[job.tipo], p = PUESTOS[k]; yield* this.ir(Math.max(MEDIO + 4, s.sitios[k].x + p.aqui[0] - MEDIO * 2 - 6), 131); this.lado = 1; while (s.enMarcha()?.n === job.n) yield; yield* this.espera(1.6); return; } const [x, y] = this.casa(); if (Math.abs(this.x - x) > 3) yield* this.ir(x, y, 40); this.lado = s.mini.x > this.x ? 1 : -1; this.poner('quieto'); yield* this.espera(azar(1, 3)); }
}

export class Sala {
  /** `alElegir(puesto)` se llama al pulsar un mueble; `alTema()` al tocar la lámpara */
  constructor(raiz, { alElegir, alTema }) {
    this.raiz = raiz; this.alElegir = alElegir; this.lienzo = h('canvas', { role: 'img', 'aria-label': 'El taller de Igui: Miniclaude, un bichito naranja con boina, en un cuarto acogedor con caballete, máquina recreativa, impresora 3D y sintetizador' }); this.g = this.lienzo.getContext('2d'); this.rotulo = h('div.rotulo.mini', { hidden: true }); this.globo = h('div.bocadillo', { hidden: true, role: 'status' }); this.botones = h('div.sala-sitios');
    raiz.append(this.lienzo, this.rotulo, this.globo, this.botones); this.alTema = alTema; this.sitios = {}; this.brillos = []; this.visitas = new Map(); this.trabajos = new Map(); this.cuadros = []; this.ocio = 0; this.t = 0; this.cam = null; this.musica = false; this.puerta = 0; this.apuntado = null; this.tintes = {}; this.siluetas = new Map(); this.contorno = new Map();
    this.medir(); this.mini = new Mascota(this, this.siesta); this.mini.guion = this.mini.saludar(null); this.cam = this.limite(this.mini.x - this.W / 2);
    for (const [k, p] of Object.entries(PUESTOS)) this.botones.append(h('button', { type: 'button', onfocus: () => this.apuntar(k), onblur: () => this.apuntar(null), onclick: () => this.elegir(k) }, p.rotulo));
    this.lienzo.addEventListener('pointermove', (e) => { this.ocio = 0; this.apuntar(this.que(e)); }); this.lienzo.addEventListener('pointerleave', () => this.apuntar(null)); this.lienzo.addEventListener('click', (e) => { const q = this.que(e); if (q) this.elegir(q); });
    new ResizeObserver(() => { this.medir(); this.dibujar(); }).observe(raiz); for (const ev of ['keydown', 'pointerdown', 'scroll']) addEventListener(ev, () => { this.ocio = 0; }, { passive: true });
    let antes = performance.now(), junto = 0; const vuelta = (ahora) => { requestAnimationFrame(vuelta); const dt = Math.min(0.1, (ahora - antes) / 1000); antes = ahora; if (document.hidden) return; junto += dt; if (junto < (quieto() ? 0.5 : 1 / 24)) return; const paso = junto; junto = 0; if (this.raiz.getBoundingClientRect().bottom < 0) return; this.paso(paso); this.dibujar(); }; requestAnimationFrame(vuelta);
  }

  // ---- medidas: cuántos píxeles de arte caben y dónde va cada mueble
  medir() {
    const px = window.iguiPixel, z = px.pantalla; this.z = z / px.d; this.W = Math.ceil((this.raiz.clientWidth * px.d) / z); this.lienzo.width = this.W; this.lienzo.height = ALTO; this.lienzo.style.width = this.W * this.z + 'px'; this.lienzo.style.height = ALTO * this.z + 'px'; this.g.imageSmoothingEnabled = false;
    const M = (this.M = Math.max(MINIMO, this.W)), hueco = Math.max(3, Math.min(50, (M - MUEBLES - 6) / 8)), s = {}; let x = Math.max(3, (M - MUEBLES - hueco * 8) / 2); const pon = (k, w) => { s[k] = { x: entero(x + w / 2), w }; x += w + hueco; };
    pon('puerta', 62); pon('estanteria', 64); pon('vitrina', 60); this.ventana = entero(x + 4); s.cofre = { x: entero(x + 28), w: 58 }; this.sofa = entero(x + 98); x += 136 + hueco; pon('caballete', 44); pon('arcade', 54); pon('impresora', 64); pon('sintetizador', 66); pon('radio', 44); this.sitios = s; this.hueco = hueco; this.siesta = entero(this.ventana + 64); this.fin = entero(x);
    if (this.mini) { this.mini.x = Math.min(this.mini.x, M - MEDIO - 4); this.cam = this.meta = this.limite(this.mini.x - this.W / 2); }
  }
  limite(x) { return entero(Math.max(0, Math.min(this.M - this.W, x))); }
  /** La vista se queda quieta: solo se corre si Miniclaude se va a salir del cuadro */
  seguir(dt) { const x = this.mini.x, m = Math.min(70, this.W / 4), c = this.meta ?? this.cam; if (x < c + m) this.meta = this.limite(x - this.W * 0.4); else if (x > c + this.W - m) this.meta = this.limite(x - this.W * 0.6); else this.meta = this.limite(c); this.cam += (this.meta - this.cam) * Math.min(1, dt * 1.8); if (Math.abs(this.meta - this.cam) < 0.6) this.cam = this.meta; }
  sitioLibre() { const m = Math.min(70, this.W / 4) + 2, a = this.cam + m, b = this.cam + this.W - m; return [azar(Math.max(m, a), Math.min(this.M - m, b)), azar(...LEJOS)]; }

  // ---- lo que pasa en el taller
  enMarcha() { let j = null; for (const x of this.trabajos.values()) if (x.estado === 'haciendo' && (!j || x.n < j.n)) j = x; return j; }
  trabajo(j) { const antes = this.trabajos.get(j.n); this.ocio = 0; if (['cola', 'haciendo'].includes(j.estado)) { this.trabajos.set(j.n, j); if (j.estado === 'haciendo' && antes?.estado !== 'haciendo' && !this.mini.alza) this.mini.interrumpir(this.mini.trabajar(j)); return; } this.trabajos.delete(j.n); if (j.estado === 'error') this.mini.interrumpir(this.mini.duda('Uy, se me ha torcido el pincel.')); }
  async nueva(c) { const img = await foto(archivo(c.id, c.mini)).catch(() => null); if (img) this.mini.interrumpir(this.mini.mostrar(this.reducir(img, 46, 40, c.suave), elige(['¡Tachán!', '¡Listo!', '¡Mira qué cosa!', '¡Recién hecho!', '¡Me encanta!']))); }
  visita(lista) { const ahora = new Map(lista.map((v, i) => [`${v.autor}·${i}`, v])); for (const [k, v] of this.visitas) if (!ahora.has(k) && !v.yendose) v.despedir(); let i = 0; for (const [k, v] of ahora) { const ya = this.visitas.get(k); if (i < 3 && (!ya || ya.yendose)) this.visitas.set(k, new Visita(this, v.autor, i)); i++; } }
  suena(si) { this.musica = si; this.ocio = 0; }
  abrir(s) { this.puerta = Math.max(this.puerta, s); }
  /** Cuelga estas creaciones en la pared, en lugar de las que hubiera */
  async colgar(lista) { const n = (this.colgada = (this.colgada || 0) + 1), antes = new Map(this.cuadros.map((c) => [c.id, c])), l = await Promise.all(lista.map(async (c) => { if (antes.has(c.id)) return antes.get(c.id); const img = await foto(archivo(c.id, c.mini)).catch(() => null); return img && { id: c.id, img: this.reducir(img, 40, 30, c.suave, true) }; })); if (n === this.colgada) this.cuadros = l.filter(Boolean); }
  /** Encoge un dibujo a tamaño de cuadrito, promediando: así se reconoce aunque sea diminuto */
  reducir(img, W, H, suave, llenar = false) {
    const a = document.createElement('canvas'); a.width = img.width; a.height = img.height; const q = a.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0); let x0 = 0, y0 = 0, w = a.width, y = a.height; const d = q.getImageData(0, 0, w, y).data; let l = w, r = -1, t = y, b = -1; for (let j = 0; j < y; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > b) b = j; } if (r > l && b > t) { x0 = l; y0 = t; w = r - l + 1; y = b - t + 1; }
    const lleno = llenar && w * y > a.width * a.height * 0.98, k = lleno ? Math.max(W / w, H / y) : Math.min(1, W / w, H / y), c = document.createElement('canvas'); c.width = lleno ? W : Math.max(1, entero(w * k)); c.height = lleno ? H : Math.max(1, entero(y * k)); const g = c.getContext('2d'); g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high'; if (lleno) { const sw = W / k, sh = H / k; g.drawImage(a, x0 + (w - sw) / 2, y0 + (y - sh) / 2, sw, sh, 0, 0, W, H); } else g.drawImage(a, x0, y0, w, y, 0, 0, c.width, c.height); return c;
  }

  // ---- ratón y teclado
  punto(e) { const r = this.lienzo.getBoundingClientRect(); return [(e.clientX - r.left) / this.z + this.cam, (e.clientY - r.top) / this.z]; }
  que(e) {
    const [x, y] = this.punto(e); if (Math.abs(x - this.mini.x) < MEDIO - 1 && y > this.mini.y - ALTURA && y < this.mini.y + 2) return 'mini'; const l = this.lampara(); if (Math.abs(x - l) < 15 && y < 40) return 'lampara'; for (const c of this.colgados || []) if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) return `cuadro:${c.id}`;
    for (const [k, s] of Object.entries(this.sitios)) { const p = arte.taller.piezas[k], alto = k === 'impresora' || k === 'radio' ? p.h + 26 : p.h; if (Math.abs(x - s.x) < Math.max(p.w, 40) / 2 + 1 && y > PIE - alto && y < PIE + 6) return k; } return null;
  }
  apuntar(k) { if (this.apuntado === k) return; this.apuntado = k; this.lienzo.classList.toggle('apunta', !!k); const r = this.rotulo; if (!k) { r.hidden = true; return; } r.textContent = k === 'mini' ? 'Miniclaude' : k === 'lampara' ? (document.documentElement.dataset.tema === 'noche' ? 'Encender la luz' : 'Apagar la luz') : k.startsWith('cuadro:') ? 'Ver esta creación' : PUESTOS[k].rotulo; r.hidden = false; this.situar(); }
  elegir(k) { this.ocio = 0; if (k === 'mini') { this.mini.interrumpir(elige([() => this.mini.saludar(elige(['¡Hola!', '¡Aquí estoy!', '¿Pintamos algo?', '¡Je, je! Cosquillas no.'])), () => this.mini.saltar()])()); this.corazones(this.mini.x, this.mini.y - ALTURA - 2, 5); return; } if (k === 'lampara') { this.alTema(); return; } const s = this.sitios[k]; if (s && !this.enMarcha()) { const p = PUESTOS[k], ig = this.mini; ig.interrumpir((function* () { yield* ig.ir(s.x + p.aqui[0], p.aqui[1], 80); ig.lado = p.aqui[2]; yield* ig.espera(3); })()); } this.alElegir(k, PUESTOS[k]?.tipo || null); }
  situar() { // el rótulo y el bocadillo van en la página, por encima del lienzo
    const k = this.apuntado, W = this.raiz.clientWidth, pon = (el, x, y) => { const w = el.offsetWidth, px = Math.max(4, Math.min(W - w - 4, (x - this.cam) * this.z - w / 2)), n = window.iguiPixel.d; el.style.transform = `translate(${Math.round(px * n) / n}px, ${Math.round(y * n) / n}px)`; return (x - this.cam) * this.z - w / 2 - px; };
    if (k) { let x, y; if (k === 'mini') { x = this.mini.x; y = this.mini.y - ALTURA - 13; } else if (k === 'lampara') { x = this.lampara(); y = 44; } else if (k.startsWith('cuadro:')) { const c = this.colgados?.find((q) => k === `cuadro:${q.id}`); x = c ? c.x + c.w / 2 : 0; y = c ? c.y + c.h + 3 : 0; } else { x = this.sitios[k].x; y = PIE - arte.taller.piezas[k].h - (k === 'impresora' || k === 'radio' ? 26 : 0) - 13; } pon(this.rotulo, x, Math.max(3, y) * this.z); }
    if (!this.globo.hidden) { const a = this.quienHabla || this.mini, alto = this.globo.offsetHeight, falta = pon(this.globo, a.x, Math.max(2, (a.y - ALTURA - (a.alza ? 52 : 8)) * this.z - alto)); this.globo.style.setProperty('--punta', falta + 'px'); }
  }
  decir(texto, segundos = 3.5, quien = null) { clearTimeout(this.calla); this.quienHabla = quien; this.globo.textContent = texto; this.globo.hidden = false; this.situar(); this.calla = setTimeout(() => { this.globo.hidden = true; }, segundos * 1000); }

  // ---- brillitos
  chispa(x, y, o = {}) { if (this.brillos.length < 260) this.brillos.push({ x, y, vx: 0, vy: 0, g: 0, t: 0, vida: 0.8, color: '#ffe39a', w: 1, ...o }); }
  confeti(x, y, n) { if (!quieto()) for (let i = 0; i < n; i++) this.chispa(x + azar(-20, 20), y + azar(-8, 14), { vx: azar(-46, 46), vy: azar(-60, -8), g: 110, vida: azar(0.9, 1.9), color: elige(['#ff8f7a', '#ffd45e', '#7fe0c0', '#c9a2ff', '#58c8ff', '#ffffff']), w: elige([1, 2, 2]) }); }
  corazones(x, y, n) { for (let i = 0; i < n; i++) this.chispa(x + azar(-20, 20), y + azar(-6, 6), { vy: azar(-22, -12), vx: azar(-6, 6), vida: 1.1, forma: 'corazon', color: '#ff6f7d' }); }
  nota(x, y) { this.chispa(x, y, { vy: -18, vx: azar(-8, 8), vida: 1.4, forma: elige(['nota', 'notas']), color: elige(['#ffd45e', '#ff8f7a', '#7fe0c0', '#c9a2ff']) }); }
  zeta(x, y) { this.chispa(x, y, { vy: -9, vx: 5, vida: 2.2, forma: 'zeta', color: '#ffffff' }); }
  taller(k) { // lo que salta de cada puesto cuando se trabaja en él
    const { x } = this.sitios[k]; if (quieto()) return; if (k === 'caballete') this.chispa(x + azar(-16, 10), azar(52, 84), { vy: azar(6, 20), g: 40, color: elige(['#e2455a', '#ffd23f', '#3f8fd0', '#63bb58', '#c9a2ff']), w: elige([1, 2]), vida: 0.7 }); else if (k === 'arcade') this.chispa(x + azar(-18, 2), azar(50, 74), { vx: azar(-26, -4), vy: azar(-20, 10), color: elige(['#7cf0e0', '#ffd23f', '#ff6f91']), w: 2, vida: 0.6 }); else if (k === 'sintetizador') this.nota(x + azar(-26, 26), 66); else if (k === 'radio') this.chispa(x + azar(-8, 8), 48, { vy: -16, vx: azar(-12, 12), forma: 'onda', color: '#7cf0e0', vida: 0.8 }); else if (k === 'cofre') this.chispa(x + azar(-18, 18), 78, { vy: azar(-40, -18), g: 30, vida: 0.9, color: elige(['#ffe39a', '#ffd23f', '#ffffff']) }); else if (k === 'impresora') this.chispa(x + azar(-8, 8), 58 + azar(0, 8), { vy: azar(-10, 6), vida: 0.35, color: '#fff0a0' });
  }

  // ---- pintar
  hoja(noche) { // la misma lámina, teñida para cuando se apaga la luz
    if (!noche) return arte.imagen; if (this.tintes.noche) return this.tintes.noche; const c = document.createElement('canvas'), i = arte.imagen; c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.66; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#4a3f9c'; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0); return (this.tintes.noche = c);
  }
  pieza(nombre, x, y, f = 0, giro = false, hoja = this.lamina) { const p = arte.taller.piezas[nombre]; if (!p) return; const n = p.n || 1, i = ((f % n) + n) % n, sx = p.x + (i % (p.cols || 1)) * (p.w + 1), sy = p.y + Math.floor(i / (p.cols || 1)) * (p.h + 1), g = this.g; x = entero(x - this.cam); y = entero(y); if (giro) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(hoja, sx, sy, p.w, p.h, -p.ax, y - p.ay, p.w, p.h); g.restore(); } else g.drawImage(hoja, sx, sy, p.w, p.h, x - p.ax, y - p.ay, p.w, p.h); }
  rect(x, y, w, a, c) { this.g.fillStyle = c; this.g.fillRect(entero(x - this.cam), entero(y), w, a); }
  sombra(x, y, r) { const g = this.g; g.fillStyle = 'rgba(42, 18, 40, .26)'; for (const [k, d] of [[1, 0], [0.86, -1], [0.86, 1], [0.5, 2], [0.5, -2]]) { const w = entero(r * k); g.fillRect(entero(x - this.cam) - w, y + d, w * 2, 1); } }
  borde(nombre, x, y, f, color) { // contorno claro alrededor de lo señalado
    const p = arte.taller.piezas[nombre], n = `${nombre}:${f}:${color}`; let c = this.contorno.get(n); if (!c) { c = document.createElement('canvas'); c.width = p.w + 2; c.height = p.h + 2; const g = c.getContext('2d'), sx = p.x + (f % (p.cols || 1)) * (p.w + 1), sy = p.y + Math.floor(f / (p.cols || 1)) * (p.h + 1); for (const [i, j] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(arte.imagen, sx, sy, p.w, p.h, i, j, p.w, p.h); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); this.contorno.set(n, c); } this.g.drawImage(c, entero(x - this.cam) - p.ax - 1, y - p.ay - 1);
  }
  lampara() { return entero((this.sitios.arcade.x + this.sitios.caballete.x) / 2 + 2); }

  paso(dt) { this.t += dt; this.ocio += dt; this.puerta = Math.max(0, this.puerta - dt); this.mini.paso(dt); for (const [k, v] of this.visitas) { v.paso(dt); if (v.fuera) this.visitas.delete(k); } for (const b of this.brillos) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.brillos = this.brillos.filter((b) => b.t < b.vida); this.seguir(dt); if (this.mini.alza) this.mini.alza.t += dt; if (this.apuntado || !this.globo.hidden) this.situar(); }

  dibujar() {
    const { g, W, M, t, sitios: s } = this, noche = document.documentElement.dataset.tema === 'noche', P = arte.taller.piezas, cam = this.cam; this.lamina = this.hoja(noche); const hora = noche ? 3 : HORA(), job = this.enMarcha(), k = job && PUESTO_DE[job.tipo], redondo = entero(cam); this.cam = redondo;
    for (let x = -((redondo % P.pared.w) + P.pared.w) % P.pared.w; x < W; x += P.pared.w) g.drawImage(this.lamina, P.pared.x, P.pared.y, P.pared.w, P.pared.h, x, 0, P.pared.w, P.pared.h); for (let x = -(redondo % P.suelo.w); x < W; x += P.suelo.w) g.drawImage(this.lamina, P.suelo.x, P.suelo.y, P.suelo.w, P.suelo.h, x, SUELO, P.suelo.w, P.suelo.h);
    this.ventanal(hora, noche); this.guirnalda(noche); this.exposicion(); this.rincones(noche);
    // muebles con puesto
    const ap = this.apuntado, luz = noche ? '#ffe39a' : '#ffffff', pon = (n, m, x, y, f = 0) => { if (ap === n) this.borde(m, x, y, f, luz); this.pieza(m, x, y, f); };
    this.entrada(s.puerta.x, noche); pon('estanteria', 'estanteria', s.estanteria.x, PIE); pon('vitrina', 'vitrina', s.vitrina.x, PIE); this.sombra(this.sofa, PIE + 1, 38); this.pieza('sofa', this.sofa, PIE); this.pieza('gato', this.sofa + 6, PIE - 15, Math.floor(t / 0.6)); this.sombra(s.cofre.x, PIE + 1, 24); pon('cofre', k === 'cofre' ? 'cofre_abierto' : 'cofre', s.cofre.x, PIE + 1); this.sombra(s.caballete.x, PIE + 2, 20); pon('caballete', 'caballete', s.caballete.x, PIE + 2); this.sombra(s.arcade.x, PIE + 1, 25); pon('arcade', 'arcade', s.arcade.x, PIE + 1); this.pantalla(s.arcade.x, PIE + 1, k === 'arcade');
    this.sombra(s.impresora.x, PIE + 1, 30); this.pieza('mesita', s.impresora.x, PIE + 1); const im = P.impresora, fase = k === 'impresora' ? Math.min(im.fases - 1, Math.floor((job.avance || 0) * im.fases)) : im.fases - 1, va = k === 'impresora' ? [0, 1, 2, 3, 2, 1][Math.floor(t * 4) % 6] : 2; pon('impresora', 'impresora', s.impresora.x - 2, PIE - 24, fase * im.cabezales + va); this.sombra(s.sintetizador.x, PIE + 1, 28); pon('sintetizador', 'sintetizador', s.sintetizador.x, PIE); this.sombra(s.radio.x, PIE + 1, 20); this.pieza('mesita2', s.radio.x, PIE + 1); pon('radio', 'radio', s.radio.x, PIE - 22);
    this.pieza('alfombra', this.siesta, 137); if (noche) this.luces(s, hora); else this.rayoDeSol(hora);
    const gente = [this.mini, ...this.visitas.values()].filter((a) => !a.fuera).sort((a, b) => a.y - b.y); for (const a of gente) { if (a === this.mini && ap === 'mini') this.borde('mini_quieto', a.x, entero(a.y), 0, luz); a.dibujar(this); }
    if (this.mini.alza) this.trofeo(this.mini); this.colgante(noche); if (job && k) this.progreso(s[k].x, k, job); this.particulas(); this.cam = cam;
  }
  ventanal(hora, noche) {
    const { g } = this, x = this.ventana - this.cam, y = 13, [w, a] = arte.taller.vista, dia = Math.floor(Date.now() / 864e5) % arte.vistas.lugares.length; if (x > this.W || x < -160) return; g.drawImage(arte.vistasImagen, hora * w, dia * a, w, a, x + 8, y + 8, w, a);
    if (hora === 3) for (let i = 0; i < 9; i++) if (Math.sin(this.t * (0.3 + i * 0.05) + i * 2) > 0.5) g.fillStyle = '#ffffff', g.fillRect(x + 12 + ((i * 37) % 100), y + 11 + ((i * 13) % 22), 1, 1); this.pieza('ventana', this.ventana, y); this.pieza('cortina', this.ventana - 6, y - 2); this.pieza('cortina', this.ventana + P(arte, 'ventana').w + 6, y - 2, 0, true); this.rect(this.ventana - 9, y - 3, P(arte, 'ventana').w + 18, 3, '#2a1d33'); this.rect(this.ventana - 8, y - 2, P(arte, 'ventana').w + 16, 1, noche ? '#8a6a3a' : '#e9b13c');
  }
  guirnalda(noche) { const paso = 26; for (let i = Math.floor(this.cam / paso) - 1; i * paso < this.cam + this.W + paso; i++) { const x0 = i * paso; for (let q = 0; q < paso; q++) { const y = 10 + Math.round(7 * (1 - ((q - paso / 2) / (paso / 2)) ** 2)); this.rect(x0 + q, y, 1, 1, '#2a1d33'); } if (x0 > this.ventana - 24 && x0 < this.ventana + 132) continue; this.pieza('bombillas', x0 + 13, 17, ((i % 4) + 4) % 4, false, arte.imagen); } }
  exposicion() { // unas pocas creaciones, colgadas en la pared
    const s = this.sitios, sitios = [[s.sintetizador.x - 46, 24], [s.sintetizador.x + 1, 24]]; if (this.hueco > 24) sitios.push([entero((s.estanteria.x + s.vitrina.x) / 2) - 24, 22]); if (this.M - s.radio.x > 90) sitios.push([s.radio.x + 34, 26]); this.colgados = []; sitios.forEach(([x, y], i) => { const c = this.cuadros[i], w = 46, a = 36; this.pieza('gancho', x + w / 2, y - 6); if (this.apuntado === `cuadro:${c?.id}`) this.rect(x - 1, y - 1, w + 2, a + 2, '#ffffff'); this.rect(x, y, w, a, '#2a1d33'); this.rect(x + 1, y + 1, w - 2, a - 2, '#e9b13c'); this.rect(x + 1, y + a - 2, w - 2, 1, '#a86a24'); this.rect(x + w - 2, y + 1, 1, a - 2, '#a86a24'); this.rect(x + 2, y + 2, w - 4, a - 4, '#2a1d33'); this.rect(x + 3, y + 3, w - 6, a - 6, '#efe0c4'); if (!c) return; this.g.drawImage(c.img, entero(x - this.cam) + 3 + ((40 - c.img.width) >> 1), y + 3 + ((30 - c.img.height) >> 1)); this.colgados.push({ id: c.id, x, y, w, h: a }); });
  }
  rincones(noche) { const s = this.sitios, h2 = this.hueco; this.pieza('globo', s.estanteria.x + 14, PIE - 82); if (h2 > 16) { this.pieza('maceta', entero((s.puerta.x + s.estanteria.x) / 2) - 1, PIE + 1); this.pieza('girasol', entero((s.caballete.x + s.arcade.x) / 2) + 2, PIE + 1); } if (h2 > 28) this.pieza('gramofono', entero((s.arcade.x + s.impresora.x) / 2) - 4, PIE + 1); if (this.M - s.radio.x > 74) { this.sombra(s.radio.x + 56, PIE + 1, 20); this.pieza('mesita2', s.radio.x + 56, PIE + 1); this.pieza('acuario', s.radio.x + 56, PIE - 22); } if (s.puerta.x > 74) this.pieza('maceta', s.puerta.x - 48, PIE + 1); this.pieza('felpudo', s.puerta.x, PIE + 9); }
  entrada(x, noche) { const p = arte.taller.piezas.puerta, a = Math.min(1, Math.min(this.puerta, 0.4) / 0.4); if (this.apuntado === 'puerta') this.borde('puerta', x, PIE, 0, noche ? '#ffe39a' : '#ffffff'); this.pieza('puerta', x, PIE); if (a <= 0) return; const g = this.g, w = 38, h2 = 72, ox = entero(x - this.cam) - 19, oy = PIE - h2 - 5; g.save(); g.beginPath(); for (let i = 0; i < h2; i++) { const m = i < 14 ? entero(19 - Math.sqrt(Math.max(0, 1 - ((14 - i) / 14) ** 2)) * 19) : 0; g.rect(ox + m, oy + i, w - m * 2, 1); } g.clip(); g.fillStyle = '#ffdf9a'; g.fillRect(ox, oy, w, h2); g.fillStyle = '#ffeec4'; g.fillRect(ox + 8, oy, w - 16, h2); const lw = entero(w * (1 - a * 0.8)); g.drawImage(this.lamina, p.x + p.ax - 19, p.y + p.ay - h2 - 5, w, h2, ox, oy, lw, h2); g.fillStyle = '#2a1d33'; g.fillRect(ox + lw, oy, 1, h2); g.restore(); }
  pantalla(x, y, activa) { const g = this.g, ox = entero(x - this.cam) - 20, oy = y - 57; if (activa) for (let i = 0; i < 6; i++) { const q = (this.t * 6 + i * 5) % 20; g.fillStyle = ['#ffd23f', '#ff6f91', '#ffffff'][i % 3]; g.fillRect(ox + 3 + ((i * 7) % 17), oy + 2 + entero(q * 0.7), 1, 1); } }
  colgante(noche) { const x = this.lampara(); if (this.apuntado === 'lampara') this.borde('colgante', x, 9, 0, '#ffffff'); this.pieza('colgante', x, 9, 0, false, arte.imagen); if (noche) this.halo('halo_mini', x, 44, 0.5); }
  halo(nombre, x, y, fuerza = 1) { const p = arte.taller.piezas[nombre], g = this.g; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = fuerza; g.drawImage(arte.imagen, p.x, p.y, p.w, p.h, entero(x - this.cam) - (p.w >> 1), entero(y) - (p.h >> 1), p.w, p.h); g.restore(); }
  luces(s, hora) { this.halo('halo', this.lampara(), 58, 0.95); this.halo('halo', this.lampara(), 112, 0.5); this.halo('halo_frio', s.arcade.x - 8, 62, 0.9); this.halo('halo_frio', s.sintetizador.x - 16, 82, 0.5); this.halo('halo_mini', s.impresora.x, 62, 0.9); this.halo('halo', s.puerta.x, 40, 0.35); if (hora !== 3) this.halo('halo', this.ventana + 62, 60, 0.5); for (let i = Math.floor(this.cam / 104) * 104; i < this.cam + this.W; i += 104) this.halo('halo_mini', i + 13, 20, 0.6); }
  rayoDeSol(hora) { if (hora === 3) return; const g = this.g, c = ['255, 214, 170', '255, 246, 214', '255, 176, 120'][hora]; g.save(); g.globalCompositeOperation = 'lighter'; for (let y = SUELO; y < ALTO; y++) { const q = (y - SUELO) * 0.9; for (const [a, w] of [[10, 32], [48, 32], [85, 32]]) { g.fillStyle = `rgba(${c}, ${0.15 - (y - SUELO) * 0.0018})`; g.fillRect(entero(this.ventana - this.cam + a + q), y, w, 1); } } g.restore(); }
  trofeo(a) { const g = this.g, { img, t } = a.alza, x = entero(a.x - this.cam), y = entero(a.y) - ALTURA - 5 - img.height - entero(Math.sin(t * 2.4)), cy = y + (img.height >> 1); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const q = t * 0.22 + (i * Math.PI) / 4; for (let r = 22; r < 40; r += 2) { g.fillStyle = `rgba(255, 220, 130, ${0.5 - r * 0.011})`; g.fillRect(entero(x + Math.cos(q) * r), entero(cy + Math.sin(q) * r), 2, 2); } } g.restore(); this.halo('halo_mini', a.x, cy, 0.9); g.drawImage(img, x - (img.width >> 1), y); }
  progreso(x, k, job) { const y = Math.max(12, PIE - arte.taller.piezas[k].h - (k === 'impresora' || k === 'radio' ? 25 : 0) - 9), w = 36; this.rect(x - w / 2, y, w, 6, '#2a1d33'); this.rect(x - w / 2 + 1, y + 1, w - 2, 4, '#fff4dc'); const n = Math.max(1, entero((w - 4) * (job.avance || 0))); this.rect(x - w / 2 + 2, y + 2, n, 2, '#37a585'); this.rect(x - w / 2 + 2, y + 2, n, 1, '#6fd6a0'); }
  particulas() { for (const b of this.brillos) { const q = b.t / b.vida; if (!b.forma) { this.rect(b.x, b.y, b.w, b.w, b.color); continue; } for (const [x, y, w] of FORMAS[b.forma]) this.rect(entero(b.x) + x - 1, entero(b.y) + y, w + 2, 1, '#2a1d33'), this.rect(entero(b.x) + x, entero(b.y) + y - 1, w, 3, '#2a1d33'); for (const [x, y, w] of FORMAS[b.forma]) this.rect(entero(b.x) + x, entero(b.y) + y, w, 1, b.color); } }
}
Mascota.prototype.saltar = function* () { this.poner('saltar'); yield* this.espera(0.72); this.poner('quieto'); };
const P = (a, n) => a.taller.piezas[n];
// Dibujitos de una sola tinta: tramos [x, y, ancho]
const FORMAS = {
  corazon: [[0, 0, 2], [3, 0, 2], [0, 1, 5], [0, 2, 5], [1, 3, 3], [2, 4, 1]], nota: [[2, 0, 1], [2, 1, 2], [2, 2, 1], [2, 3, 1], [0, 4, 3], [0, 5, 2]], notas: [[2, 0, 5], [2, 1, 1], [6, 1, 1], [2, 2, 1], [6, 2, 1], [2, 3, 1], [6, 3, 1], [0, 4, 3], [4, 4, 3], [0, 5, 2], [4, 5, 2]], zeta: [[0, 0, 4], [2, 1, 1], [1, 2, 1], [0, 3, 4]], onda: [[1, 0, 3], [0, 1, 1], [4, 1, 1]],
};
export { PUESTOS };
