// El panel de crear: dices lo que quieres, lo ves al momento y pulsas «Crear». Debajo salen los encargos en marcha.
import { mundo, api, crear, oir } from './api.js';
import { h, vaciar, boton, icono, pieza, fallo, mayuscula } from './dom.js';
import { Muestra } from './muestra.js';
import { abrirPaso } from './paso.js';
import { sonar } from './sound.js';

const TIPOS = [['', 'Igui elige'], ['imagen', 'Dibujo'], ['sprite', 'Pixel art'], ['modelo', '3D'], ['musica', 'Canción'], ['efecto', 'Sonido']];
const PIDE = { '': 'Un niño con gorra roja y mochila…', imagen: 'Un niño con gorra roja y mochila…', sprite: 'Una niña pirata corriendo…', modelo: 'Un robot con antenas…', musica: 'Una canción alegre con piano…', efecto: 'Una puerta que chirría…' };
const SERES = ['animal', 'fantasia', 'personaje'], suerte = () => Math.floor(Math.random() * 999983);
const vivo = (l) => l.every((q) => SERES.includes(mundo.figuras.get(q.id)?.cat));

export class Barra {
  constructor(raiz, tickets) {
    this.tickets = tickets; this.dado = new Map(); this.mios = new Set(); this.tipo = ''; this.azar = suerte(); this.turno = 0;
    this.caja = h('div'); this.voz = h('p.voz', { 'aria-live': 'polite' }); this.extra = h('div.respuesta', { hidden: true });
    this.texto = h('textarea.campo', { id: 'texto', rows: 2, maxlength: 1200, 'aria-label': 'Escribe lo que quieres crear', placeholder: PIDE[''], autocomplete: 'off', spellcheck: false, oninput: () => this.escribe(), onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.enviar(); } } });
    this.clases = h('div.clases', { role: 'group', 'aria-label': 'Qué quieres que haga' }, TIPOS.map(([t, n]) => h('button.chip', { type: 'button', dataset: { t }, onclick: () => this.elige(t) }, n))); this.manda = boton({ texto: 'Crear', icono: 'mas', clase: 'principal grande', type: 'submit' });
    raiz.append(this.caja, h('form.dialogo', { onsubmit: (e) => { e.preventDefault(); this.enviar(); } }, h('div.dice', h('h1', h('span.logo', { 'aria-label': 'Igui' }, pieza('logo_chico')), h('span', '¿Qué quieres crear?')), h('div.luces')), this.texto, this.clases, h('div.contesta', this.voz, this.extra), h('div.manos', this.manda, boton({ texto: 'Paso a paso', titulo: 'Crear eligiendo, sin escribir', onclick: () => this.paso() }))));
    this.muestra = new Muestra(this.caja); this.marcar(); this.hablar('Escríbelo con tus palabras. Lo verás aquí al momento.');
    oir('trabajo', (j) => this.ticket(j)); for (const j of mundo.trabajos.values()) this.ticket(j); oir('hola', (d) => { for (const [n, t] of this.dado) if (!d.trabajos.some((j) => j.n === n)) { t.el.remove(); this.dado.delete(n); } d.trabajos.forEach((j) => this.ticket(j)); });
  }

  // ---- lo que se elige y lo que se escribe
  marcar() { for (const b of this.clases.children) { const si = b.dataset.t === this.tipo; b.classList.toggle('puesta', si); b.setAttribute('aria-pressed', String(si)); } this.texto.placeholder = PIDE[this.tipo]; }
  elige(t) { this.tipo = t; this.marcar(); this.mirar(); this.texto.focus({ preventScroll: true }); }
  poner(t) { this.texto.value = t; this.escribe(); }
  escribe() { clearTimeout(this.pausa); if (this.texto.value.trim()) this.pausa = setTimeout(() => this.mirar(), 350); else this.mirar(); }
  /** El creador paso a paso; si ya hay algo escrito, empieza por ahí */
  paso() { clearTimeout(this.pausa); const f = this.texto.value.trim() && this.visto?.texto === this.texto.value.trim() ? this.visto.figuras : []; abrirPaso({ barra: this, figura: f?.length === 1 ? f[0] : null }); }
  /** Pregunta qué saldría y lo enseña. No crea nada */
  async mirar() {
    const texto = this.texto.value.trim(), n = ++this.turno; if (!texto) { this.visto = null; this.muestra.nada(); this.hablar(this.tipo === 'musica' ? 'Dime cómo la quieres, o pulsa «Crear» y la invento yo.' : 'Escríbelo con tus palabras. Lo verás aquí al momento.'); return; }
    let r; try { r = await crear({ texto, tipo: this.tipo || undefined, azar: this.azar, probar: true }); } catch (e) { if (n === this.turno) { this.visto = null; this.muestra.nada(); this.hablar(e.message); } return; } if (n !== this.turno) return;
    if (r.respuesta) { this.visto = null; this.muestra.nada(); this.contestar(r.respuesta); return; } this.visto = { ...r, texto }; this.hablar([`${r.resumen}.`, ...r.avisos].join(' '), r.tipo === 'efecto' ? [{ texto: 'Escuchar', hacer: () => sonar('api/oir?' + new URLSearchParams({ efecto: r.efecto.id, tono: r.efecto.tono || 1, largo: r.efecto.largo || 1 })) }] : []);
    if (r.tipo === 'musica') this.muestra.cancion(r.musica.estilo); else if (r.tipo === 'efecto') this.muestra.sonido(); else if (r.figuras.length) this.muestra.figura(r.figuras, { pixel: r.tipo === 'sprite' ? r.estilo !== 'liso' : r.tipo === 'imagen' && ['pixel', 'retro', 'bits8'].includes(r.estilo), donde: r.lugar, respira: vivo(r.figuras) }); else this.muestra.lugar(r.lugar || 'pradera');
  }

  // ---- lo que contesta Igui
  hablar(texto, opciones = []) { this.voz.textContent = texto.replace(/\.\./g, '.'); vaciar(this.extra, opciones.map((o) => h('button.chip', { type: 'button', onclick: o.hacer }, o.texto))); this.extra.hidden = !opciones.length; }
  contestar(r) { const dicho = this.texto.value.trim(); this.hablar(r.texto, (r.sugerencias || []).slice(0, 4).map((s) => ({ texto: s, hacer: () => this.poner(r.desconocidas?.length === 1 ? dicho.replace(new RegExp(r.desconocidas[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), s) : s) }))); }
  responder({ trabajo, respuesta, avisos = [] }) { if (trabajo) { this.mios.add(trabajo.n); this.hablar(['¡Marchando!', `${trabajo.resumen}.`, ...avisos].join(' ')); } else this.contestar(respuesta); }

  // ---- encargar
  async enviar() {
    clearTimeout(this.pausa); const texto = this.texto.value.trim(); if (!texto && this.tipo !== 'musica') { this.paso(); return; } this.turno++; this.manda.disabled = true;
    try { const r = await crear({ texto, tipo: this.tipo || undefined, azar: this.azar }); this.responder(r); if (r.trabajo) { this.azar = suerte(); this.texto.value = ''; this.visto = null; } } catch (e) { this.hablar(e.message); } finally { this.manda.disabled = false; }
  }
  /** Un encargo ya elegido pieza a pieza (lo usa «Paso a paso») */
  async encargar(tipo, datos) { const r = await crear({ tipo, datos }); this.responder(r); return r; }

  ticket(j) {
    let t = this.dado.get(j.n); if (!['cola', 'haciendo'].includes(j.estado)) { if (t) { t.el.remove(); this.dado.delete(j.n); this.plegar(); } if (!this.mios.delete(j.n)) return; if (j.estado === 'error') { this.hablar(`No me ha salido: ${j.error}`); return; } if (j.estado !== 'listo') { this.hablar('Lo he dejado.'); return; }
      const ver = () => { location.hash = `#ver/${j.ficha}`; }; if (this.texto.value.trim() || document.querySelector('dialog[open]')) this.hablar(`¡Listo! «${mayuscula(j.titulo)}» está en tus creaciones.`, [{ texto: 'Verlo', hacer: ver }]); else { this.muestra.nada(); this.hablar('¡Listo! ¿Qué hacemos ahora?'); ver(); } return; }
    if (!t) { const p = h('p'), nota = h('span.mini.suave'), b = h('div.barra', h('i')); t = { p, nota, b, el: h('div.ticket.carta', icono(j.tipo), h('div', p, b, nota), boton({ texto: 'Cancelar', onclick: () => api.mandar(`api/trabajos/${j.n}/cancelar`).catch(fallo) })) }; this.dado.set(j.n, t); this.tickets.append(t.el); this.plegar(); }
    t.p.textContent = j.titulo ? mayuscula(j.titulo) : j.resumen; t.nota.textContent = `${j.autor === 'tú' ? '' : j.autor + ' · '}${j.estado === 'cola' ? 'Esperando su turno' : j.avance ? `${Math.round(j.avance * 100)} %` : 'Empezando'}`; t.b.classList.toggle('espera', j.estado === 'cola' || !j.avance); t.b.style.setProperty('--v', Math.max(0.03, j.avance || 0));
  }
  /** Con muchos encargos a la vez solo se ven los primeros; el resto se cuenta en una línea */
  plegar() {
    const l = [...this.dado.values()], de = this.todos ? l.length : 2, resto = l.length - de; l.forEach((t, i) => { t.el.hidden = i >= de; }); this.colas ||= h('button.chip', { type: 'button', onclick: () => { this.todos = !this.todos; this.plegar(); } }); if (l.length <= 2) { this.todos = false; this.colas.remove(); return; } this.colas.textContent = resto > 0 ? `y ${resto} más esperando` : 'Ver menos'; this.tickets.append(this.colas);
  }
}
