// Las piezas para elegir con el dedo: opciones con dibujo, colores y listas que se despliegan.
import { arte } from './api.js';
import { h, vaciar, mayuscula } from './dom.js';

export const COLORES = ['#e2453c', '#ff8a2e', '#ffd23f', '#5fbf55', '#2fae9f', '#3f8fd8', '#6a5ad0', '#b45fd0', '#ff7fae', '#8a5a3d', '#f4efe6', '#8f96a3', '#2f2b38'];
export const PELOS = ['#33252a', '#6e432b', '#a9744a', '#ecc765', '#c9562c', '#dedae2', '#ff7fae', '#3f8fd8', '#5fbf55', '#8d5fd0'];

export const pregunta = (titulo, ...que) => h('section.pregunta', h('h3', titulo), ...que);
export const masCosas = (titulo, ...que) => h('details.mas-cosas', h('summary', titulo), h('div.columna', ...que));

/** El dibujo de una opción (un peinado, una falda, unas alas…), si está en la lámina */
export function dibujo(clave) {
  const t = arte.opciones, i = t ? t.ids.indexOf(clave) : -1; if (i < 0) return null; const filas = Math.ceil(t.ids.length / t.cols);
  return h('i.opcion-foto', { 'aria-hidden': 'true', style: { 'background-image': `url("arte/${t.archivo}")`, 'background-size': `${t.cols * 100}% ${filas * 100}%`, 'background-position': `${t.cols > 1 ? ((i % t.cols) / (t.cols - 1)) * 100 : 0}% ${filas > 1 ? (Math.floor(i / t.cols) / (filas - 1)) * 100 : 0}%` } });
}

/** Opciones para elegir: una puesta, o hasta `varias` a la vez. l: [valor, nombre, dibujo] */
export function elecciones(l, { valor = '', varias = 0, cambia, clase = '' }) {
  let puestas = varias ? [...valor] : [valor]; const caja = h('div.elecciones', { class: clase, role: 'group' }), marcar = () => { for (const b of caja.children) { const si = varias && !b.dataset.v ? !puestas.length : puestas.includes(b.dataset.v); b.classList.toggle('puesta', si); b.setAttribute('aria-pressed', String(si)); } };
  vaciar(caja, l.map(([v, nombre, d]) => h('button.eleccion', { type: 'button', class: d ? 'con-dibujo' : 'chip', dataset: { v }, onclick: () => { if (!varias) puestas = [v]; else if (!v) puestas = []; else if (puestas.includes(v)) puestas = puestas.filter((x) => x !== v); else puestas = [...puestas, v].slice(-varias); marcar(); cambia(varias ? [...puestas] : v); } }, d || null, h('span', mayuscula(nombre))))); marcar();
  caja.poner = (v) => { puestas = varias ? [...v] : [v]; marcar(); }; return caja;
}
/** Una tabla del motor ({ valor: nombre }) con sus dibujos si los hay */
export function deTabla(tabla, que, { valor, cambia, varias = 0 }) { const l = Object.entries(tabla).map(([v, n]) => [v, n, dibujo(`${que}.${v}`)]); return elecciones(l, { valor, cambia, varias, clase: l.some((x) => x[2]) ? 'fotos' : '' }); }

/** Colores a la vista y, al final, uno para elegir cualquiera. `propio`: el nombre de dejarlo como está */
export function colores({ valor = '', cambia, paleta = COLORES, propio = null }) {
  let puesto = valor || ''; const caja = h('div.gotas', { role: 'group' }), libre = h('input', { type: 'color', 'aria-label': 'Elegir otro color', oninput: () => { puesto = libre.value; marcar(); clearTimeout(caja.pausa); caja.pausa = setTimeout(() => cambia(puesto), 120); } });
  const otro = h('label.gota.otro', { title: 'Otro color' }, libre), marcar = () => { for (const b of caja.querySelectorAll('button')) { const si = b.dataset.v === puesto; b.classList.toggle('puesta', si); b.setAttribute('aria-pressed', String(si)); } const suyo = !!puesto && !paleta.includes(puesto); otro.classList.toggle('puesta', suyo); otro.style.background = suyo ? puesto : ''; if (/^#[0-9a-f]{6}$/i.test(puesto)) libre.value = puesto; };
  vaciar(caja, propio !== null && h('button.chip', { type: 'button', dataset: { v: '' }, onclick: () => { puesto = ''; marcar(); cambia(''); } }, propio), paleta.map((c, i) => h('button.gota', { type: 'button', dataset: { v: c }, 'aria-label': `Color ${i + 1}: ${c}`, style: { background: c }, onclick: () => { puesto = c; marcar(); cambia(c); } })), otro); marcar(); caja.poner = (v) => { puesto = v || ''; marcar(); }; return caja;
}

/** Unas pocas a la vista y un botón para verlas todas. `una([id, nombre])` → [valor, nombre, dibujo] */
export function plegadas(todas, primeras, cuantas, { valor, una, clase, cambia, antes = [] }) {
  const caja = h('div.escoger'); let abierto = false, puesta = valor; const pintar = () => { const l = abierto ? todas : todas.filter(([id]) => primeras.includes(id) || id === puesta).sort((a, b) => primeras.indexOf(a[0]) - primeras.indexOf(b[0])); vaciar(caja, elecciones([...antes, ...l.map(una)], { valor: puesta, clase, cambia: (v) => { puesta = v; cambia(v); } }), h('div', h('button.chip', { type: 'button', onclick: () => { abierto = !abierto; pintar(); } }, abierto ? 'Ver menos' : `Ver los ${todas.length} ${cuantas}`))); }; pintar(); return caja;
}
export const casilla = (texto, puesta, cambia) => { const c = h('input', { type: 'checkbox', onchange: () => cambia(c.checked) }); c.checked = !!puesta; return h('label.casilla', c, h('span', texto)); };
/** Un mando de deslizar con su nombre */
export function dial(nombre, { min, max, paso = 0.01, valor, cambia }) { const r = h('input', { type: 'range', min, max, step: paso, 'aria-label': nombre, oninput: () => cambia(Number(r.value)) }); r.value = valor; return h('label.dial', h('span', nombre), r); }
