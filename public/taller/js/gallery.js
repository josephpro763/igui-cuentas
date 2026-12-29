// Lo que has creado, con tus favoritas dentro, y la papelera.
import { api, archivo, oir } from './api.js';
import { h, vaciar, boton, glifo, ponerGlifo, encajar, hace, avisar, fallo, mayuscula, confirmar } from './dom.js';
import { sonar, sonando } from './sound.js';

/** Cómo se llama cada cosa */
export const TIPO = { sprite: 'Pixel art', imagen: 'Dibujo', modelo: '3D', musica: 'Canción', efecto: 'Sonido', pack: 'De todo un poco' };

const LOTE = 24, medidor = new ResizeObserver((l) => { for (const e of l) e.target.querySelector('img')?.ajustar?.(); });
/** El dibujo de una creación ajustado al hueco donde se ponga, con el píxel siempre cuadrado */
export function estampa(c, { llenar = ['imagen', 'musica', 'pack', 'modelo'].includes(c.tipo) && !c.versiones } = {}) {
  const img = h('img', { alt: '', loading: 'lazy', decoding: 'async', draggable: false }); img.ajustar = () => { const p = img.parentElement; if (p?.clientWidth && img.naturalWidth) encajar(img, p.clientWidth, p.clientHeight, { suave: c.suave, llenar }); }; img.addEventListener('load', () => { if (!img.parentElement) return; img.ajustar(); medidor.observe(img.parentElement); }); img.src = archivo(c.id, c.mini); return img;
}

// ---------------------------------------------------------------- lo que se puede hacer con una creación

/** Elimina con vuelta atrás: va a la papelera y el aviso permite recuperarla */
export async function borrar(c) { try { await api.quitar(`api/creaciones/${c.id}`); avisar(`«${mayuscula(c.titulo)}» está en la papelera.`, { accion: { texto: 'Deshacer', hacer: () => recuperar(c) } }); return true; } catch (e) { fallo(e); return false; } }
const recuperar = (c) => api.mandar(`api/creaciones/${c.id}/restaurar`).catch(fallo);
/** La estrella de las favoritas */
export function estrella(c, { conTexto = false } = {}) {
  const b = boton({ icono: 'estrella', texto: conTexto ? 'Favorita' : '', titulo: 'Favorita', clase: `lucir ${conTexto ? '' : 'enlace'}`, onclick: () => api.cambiar(`api/creaciones/${c.id}`, { favorita: !b.c.favorita }).then((r) => { b.pinta(r); }).catch(fallo) });
  b.pinta = (x) => { b.c = x; const si = !!x.favorita, t = si ? 'Quitar de favoritas' : 'Marcar como favorita'; b.classList.toggle('si', si); ponerGlifo(b, si ? 'lucida' : 'estrella'); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(si)); }; b.pinta(c); return b;
}
const tirar = (c) => boton({ icono: 'papelera', titulo: 'Eliminar', clase: 'enlace tirar', onclick: () => borrar(c) });

/** Una creación en su marco, con los botones que toquen debajo */
function cuadro(c, { botones = [], alPulsar = null } = {}) {
  const u = archivo(c.id, c.principal), suena = ['musica', 'efecto'].includes(c.tipo) && boton({ icono: sonando() === u ? 'pausa' : 'play', titulo: 'Escuchar', clase: 'principal suena', onclick: () => sonar(u, { musica: c.tipo === 'musica', aviso: (si) => ponerGlifo(suena, si ? 'pausa' : 'play') }) }), nombre = h('p', mayuscula(c.titulo)), nota = h('p.mini.suave'), t = { c, nombre, nota, poner: (x) => { t.c = x; nombre.textContent = mayuscula(x.titulo); nota.textContent = `${TIPO[x.tipo]} · ${hace(x.fecha)}`; t.luce?.pinta(x); } };
  t.el = h('article.cuadro', h('button.foto.marco', { type: 'button', 'aria-label': `Abrir ${c.titulo}`, title: c.resumen, onclick: () => { if (!alPulsar?.(t)) location.hash = `#ver/${c.id}`; } }, estampa(c)), suena, h('div.datos-cuadro', h('div', nombre, nota), botones.map((f) => f(c)))); t.luce = [...t.el.querySelectorAll('.lucir')][0]; t.poner(c); return t;
}
const cabecera = (titulo, texto, ...mandos) => h('div.cabecera', h('div', h('h2', titulo), texto && h('p.suave', texto)), mandos.length ? h('div.fila', mandos) : null);
/** Título de una página de dentro, con su botón para volver */
export const encabezar = (titulo, texto, { a = '#creaciones', volver = 'Mis creaciones' } = {}) => [h('div', boton({ texto: volver, icono: 'izquierda', clase: 'enlace', onclick: () => { location.hash = a; } })), cabecera(titulo, texto)];

// ---------------------------------------------------------------- mis creaciones

export class Creaciones {
  constructor(raiz, { barra, dato }) {
    this.barra = barra; this.tipo = dato === 'favoritas' ? 'favoritas' : ''; this.buscar = ''; this.elegidas = null; this.tarjetas = new Map(); this.cuadros = h('div.cuadros'); this.final = h('div');
    this.busca = h('input.campo', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar en mis creaciones', oninput: () => { clearTimeout(this.pausa); this.pausa = setTimeout(() => { this.buscar = this.busca.value.trim(); this.cargar(); }, 220); } }); this.que = h('select.campo', { 'aria-label': 'Qué enseñar', style: { width: 'auto' }, onchange: () => { this.tipo = this.que.value; this.cargar(); } }, h('option', { value: '' }, 'Todo'), h('option', { value: 'favoritas' }, 'Favoritas'), Object.entries(TIPO).map(([t, n]) => h('option', { value: t }, n))); this.que.value = this.tipo;
    this.mandos = h('div.fila', { hidden: true }, this.que, h('div.busca', glifo('buscar'), this.busca), boton({ texto: 'Elegir varias', icono: 'varios', onclick: () => this.elegir(!this.elegidas) })); this.cabeza = h('div.cabecera', h('div', h('h2', 'Mis creaciones')), this.mandos); this.cesta = h('div.barra-elegir.panel', { hidden: true }); raiz.append(this.cabeza, this.cuadros, this.final, this.cesta);
    this.sueltas = [oir('nueva', (c) => this.nueva(c)), oir('cambio', (c) => this.tarjetas.get(c.id)?.poner(c)), oir('borrada', ({ id }) => this.quitar(id))]; this.ojo = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting) && this.queda && !this.cargando) this.mas(); }, { rootMargin: '600px' }); this.ojo.observe(this.final); this.cargar(); this.reloj = setInterval(() => { for (const t of this.tarjetas.values()) t.poner(t.c); }, 60000);
  }
  cerrar() { for (const f of this.sueltas) f(); this.ojo.disconnect(); clearInterval(this.reloj); clearTimeout(this.pausa); }
  async cargar() { this.turno = (this.turno || 0) + 1; this.antes = null; this.queda = false; const t = this.turno; try { const r = await this.pedir(); if (t !== this.turno) return; this.tarjetas.clear(); this.cuadros.replaceChildren(); this.poner(r); } catch (e) { fallo(e); } }
  pedir() { const q = new URLSearchParams({ n: LOTE }); if (this.tipo === 'favoritas') q.set('favoritas', 1); else if (this.tipo) q.set('tipo', this.tipo); if (this.buscar) q.set('buscar', this.buscar); if (this.antes) q.set('antes', this.antes); return api.ver('api/creaciones?' + q); }
  async mas() { this.cargando = true; const t = this.turno; try { const r = await this.pedir(); if (t === this.turno) this.poner(r); } catch (e) { fallo(e); } finally { this.cargando = false; } }
  poner({ creaciones }) { for (const c of creaciones) if (!this.tarjetas.has(c.id)) this.cuadros.append(this.tarjeta(c)); this.antes = creaciones.at(-1)?.id || this.antes; this.queda = creaciones.length === LOTE; this.vacio(); }
  tarjeta(c) { const t = cuadro(c, { botones: [estrella, tirar], alPulsar: (x) => this.elegidas && this.marcar(x) }); this.tarjetas.set(c.id, t); return t.el; }
  /** Sin nada creado se explica cómo empezar; con pocas cosas no hacen falta ni buscador ni filtros */
  vacio() {
    const busca = !!(this.tipo || this.buscar), nada = !this.tarjetas.size; this.mandos.hidden = !busca && this.tarjetas.size < 2; this.cabeza.hidden = nada && !busca; if (!nada) { this.final.replaceChildren(); return; }
    const hueco = this.buscar ? `No encuentro nada con «${this.buscar}».` : this.tipo === 'favoritas' ? 'Todavía no tienes favoritas. Pulsa la estrella de las que más te gusten.' : 'Todavía no has creado nada de este tipo.';
    vaciar(this.final, busca ? h('div.vacio', h('p', hueco), boton({ texto: 'Ver todo', onclick: () => { this.busca.value = this.buscar = this.que.value = this.tipo = ''; this.cargar(); } })) : h('div.vacio', h('p', 'Aquí se guardará todo lo que crees.')));
  }
  nueva(c) { if (this.tarjetas.has(c.id) || (this.tipo && this.tipo !== c.tipo && !(this.tipo === 'favoritas' && c.favorita)) || this.buscar) return; this.cuadros.prepend(this.tarjeta(c)); this.vacio(); }
  quitar(id) { const t = this.tarjetas.get(id); if (!t) return; t.el.remove(); this.tarjetas.delete(id); if (this.elegidas?.delete(id)) this.contar(); this.vacio(); }

  // ---- elegir varias para eliminarlas de una vez
  elegir(si) { this.elegidas = si ? new Set() : null; for (const t of this.tarjetas.values()) this.sello(t); this.cesta.hidden = !si; if (si) this.contar(); }
  marcar(t) { if (!this.elegidas.delete(t.c.id)) this.elegidas.add(t.c.id); this.sello(t); this.contar(); return true; }
  sello(t) { const si = !!this.elegidas?.has(t.c.id); t.el.classList.toggle('elegido', si); t.el.querySelector('.marca')?.remove(); if (this.elegidas) { const m = h('input.marca', { type: 'checkbox', tabindex: -1, 'aria-hidden': 'true' }); m.checked = si; t.el.append(m); } }
  contar() { const n = this.elegidas.size; vaciar(this.cesta, h('span', n ? `${n} ${n === 1 ? 'elegida' : 'elegidas'}` : 'Pulsa las que quieras eliminar'), h('span.hueco'), boton({ texto: 'Elegir todas', onclick: () => { for (const t of this.tarjetas.values()) { this.elegidas.add(t.c.id); this.sello(t); } this.contar(); } }), boton({ texto: 'Eliminar', icono: 'papelera', clase: 'peligro', disabled: !n, onclick: () => this.tirarElegidas() }), boton({ texto: 'Terminar', onclick: () => this.elegir(false) })); }
  async tirarElegidas() { const l = [...this.elegidas]; this.elegir(false); let n = 0; for (const id of l) try { await api.quitar(`api/creaciones/${id}`); n++; } catch (e) { fallo(e); } if (n) avisar(n === 1 ? 'Una creación está en la papelera.' : `${n} creaciones están en la papelera.`, { accion: { texto: 'Deshacer', hacer: async () => { for (const id of l) await recuperar({ id }); } } }); }
}

// ---------------------------------------------------------------- la papelera

/** Una pared sencilla: pide su lista, la cuelga y la repasa cuando algo cambia */
class Pared {
  constructor(raiz, { barra }, cabeza, sucesos) { this.barra = barra; this.caja = h('div.cuadros'); this.final = h('div'); raiz.append(...[cabeza].flat(), this.caja, this.final); this.sueltas = sucesos.map((s) => oir(s, () => this.cargar())); this.cargar(); }
  cerrar() { for (const f of this.sueltas) f(); }
  async cargar() { const t = (this.turno = (this.turno || 0) + 1); try { const r = await this.pedir(); if (t !== this.turno) return; vaciar(this.caja, r.creaciones.map((c) => this.uno(c).el)); vaciar(this.final, this.pie(r)); this.lista = r.creaciones; } catch (e) { fallo(e); } }
}

export class Papelera extends Pared {
  constructor(raiz, ctx) { super(raiz, ctx, encabezar('Papelera', 'Lo que eliminas espera aquí, por si te arrepientes.', { a: '#ajustes', volver: 'Ajustes' }), ['borrada', 'nueva', 'papelera']); }
  pedir() { return api.ver('api/papelera'); }
  uno(c) { return cuadro(c, { alPulsar: () => true, botones: [() => boton({ texto: 'Recuperar', icono: 'volver', clase: 'enlace', onclick: () => api.mandar(`api/creaciones/${c.id}/restaurar`).then(() => avisar(`«${mayuscula(c.titulo)}» ha vuelto a tus creaciones.`)).catch(fallo) })] }); }
  pie({ creaciones: l }) { return l.length ? h('div.fila.final', boton({ texto: 'Vaciar la papelera', icono: 'papelera', clase: 'peligro', onclick: async () => { if (await confirmar('¿Vaciar la papelera?', l.length === 1 ? 'La creación que hay dentro se borrará para siempre. No se puede deshacer.' : `Las ${l.length} creaciones que hay dentro se borrarán para siempre. No se puede deshacer.`, 'Borrar para siempre')) api.quitar('api/papelera').catch(fallo); } })) : h('div.vacio', h('p', 'La papelera está vacía.')); }
}
