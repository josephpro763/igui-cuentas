// Piezas pequeñas con las que se monta toda la página. El texto entra siempre como texto, nunca como HTML.
import { arte } from './api.js';

export const $ = (s, r = document) => r.querySelector(s);

/** h('button.boton.principal#id', { onclick, title }, hijo, 'texto', …) */
export function h(tag, props = {}, ...kids) {
  const m = /^([\w-]*)((?:[.#][\w-]+)*)$/.exec(tag), el = document.createElement(m[1] || 'div');
  for (const t of m[2].match(/[.#][\w-]+/g) || []) if (t[0] === '.') el.classList.add(t.slice(1)); else el.id = t.slice(1);
  if (props === null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {}; }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'class') el.classList.add(...v.split(' ').filter(Boolean));
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (typeof v !== 'string' && k in el) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x !== undefined && x !== null && x !== false)); return el;
}
export const vaciar = (el, ...kids) => { el.replaceChildren(...kids.flat(9).filter((x) => x !== undefined && x !== null && x !== false)); return el; };

// ---------------------------------------------------------------- iconos de línea y botones

const SVG = 'http://www.w3.org/2000/svg', TRAZO = { // rejilla de 24; los que empiezan por «!» van rellenos
  mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', cerrar: 'M6 6l12 12M18 6 6 18', bien: 'M5 13l4.5 4.5L19 7', derecha: 'M5 12h14M13 6l6 6-6 6', izquierda: 'M19 12H5M11 6l-6 6 6 6',
  play: '!M8 5.3c0-.8.9-1.3 1.6-.8l9.6 6.6c.6.4.6 1.3 0 1.7l-9.6 6.7c-.7.5-1.6 0-1.6-.8z', pausa: '!M7 5h3.6v14H7zM13.4 5H17v14h-3.6z', bajar: 'M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14',
  papelera: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.2 11v5M13.8 11v5', carpeta: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', copiar: 'M9 9h10.5v10.5H9zM15 5.5v-1H4.5V15h1',
  repetir: 'M5 11V9.5A3.5 3.5 0 0 1 8.5 6H19M16 3l3 3-3 3M19 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3', sonido: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.7 7.7 0 0 1 0 10.8', buscar: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3 20 20',
  dado: 'M6 4.5h12A1.5 1.5 0 0 1 19.5 6v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V6A1.5 1.5 0 0 1 6 4.5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', ampliar: 'M4.5 9V4.5H9M19.5 9V4.5H15M4.5 15v4.5H9M19.5 15v4.5H15', lapiz: 'M4.5 19.5l.8-3.8L15.8 5.2a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L8.3 18.7zM14 7l3 3',
  cubo: 'M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM12 12l7.5-4.3M12 12v8.5M12 12 4.5 7.7', pixel: 'M4.5 4.5h5v5h-5zM9.5 9.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z', otra: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4', luna: 'M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z', volver: 'M9 6 4.5 10.5 9 15M4.5 10.5H15a4.5 4.5 0 0 1 0 9h-3', despues: 'M5 7l5 5-5 5M12.5 7l5 5-5 5',
  estrella: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z', lucida: '!M12 3.4l2.6 5.4 6 .8-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6-4.4-4.1 6-.8z', ayuda: 'M9.2 9a2.9 2.9 0 1 1 4.4 2.5c-1 .6-1.6 1.2-1.6 2.5M12 17.5h.01', ajustes: 'M5 7h7M17 7h2M5 17h2M12 17h7M14.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9.5 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', varios: 'M4.5 6.5 6 8l3-3M4.5 16.5 6 18l3-3M12.5 7h7M12.5 17h7',
};
export function glifo(n) { const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path'), d = TRAZO[n]; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', d[0] === '!' ? 'glifo lleno' : 'glifo'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d.replace('!', '')); s.append(p); return s; }
export const ponerGlifo = (el, n) => el.querySelector('.glifo').replaceWith(glifo(n));
/** Botón con icono y, si se quiere, texto. Sin texto a la vista lleva siempre su nombre para lectores de pantalla. */
export function boton({ texto = '', icono = null, titulo = texto, clase = '', ...props } = {}) {
  return h('button.boton', { type: 'button', class: `${clase}${texto ? '' : ' solo'}`, title: titulo && titulo !== texto ? titulo : null, 'aria-label': texto ? null : titulo, ...props }, icono && glifo(icono), texto && h('span', texto));
}
/** Enlace para descargar con cara de botón */
export const bajada = (props, texto, clase = '') => h('a.boton', { ...props, class: clase }, glifo('bajar'), h('span', texto));

// ---------------------------------------------------------------- recortes de las láminas de arte

const recorte = (archivo, x, y, w, alto, hoja, k) => h('i.recorte', { 'aria-hidden': 'true', style: { '--x': x, '--y': y, '--w': w, '--h': alto, '--hw': hoja[0], '--hh': hoja[1], '--k': k, 'background-image': `url("${archivo}")` } });
const casilla = (t, id, k, w = t.px, a = t.px) => { const i = Math.max(0, t.ids.indexOf(id)), cols = t.cols || t.ids.length; return recorte('arte/' + t.archivo, (i % cols) * w, Math.floor(i / cols) * a, w, a, [cols * w, Math.ceil(t.ids.length / cols) * a], k); };
/** El mismo dibujo, más pequeño y con el píxel igual de nítido */
export const chico = (el) => { el.classList.add('chico'); return el; };
/** Icono de 24 px de cada tipo de creación, y su hermano grande de 48 */
export const icono = (id, k = 1) => casilla(arte.tipos, id, k), grande = (id, k = 1) => casilla(arte.grandes, id, k);
/** Portada de un estilo de música y vista de un lugar */
export const caratula = (id, k = 1) => casilla(arte.musica, id, k), lugar = (id, k = 1) => casilla(arte.lugares, id, k, arte.lugares.w, arte.lugares.h);
/** Icono de 32 px de cualquier figura del catálogo (si está en la lámina) */
/** Una pieza suelta del taller (Miniclaude, un mueble, el logotipo…). Si tiene fotogramas, se anima. */
export function pieza(nombre, { k = 1, animada = true } = {}) {
  const p = arte.taller.piezas[nombre], el = recorte('arte/' + arte.taller.archivo, p.x, p.y, p.w, p.h, arte.taller.medida, k); if (p.n > 1 && animada && !quieto()) { let i = 0; const t = setInterval(() => { if (!el.isConnected && i > 3) { clearInterval(t); return; } i++; const f = i % p.n; el.style.setProperty('--x', p.x + (f % p.cols) * (p.w + 1)); el.style.setProperty('--y', p.y + Math.floor(f / p.cols) * (p.h + 1)); }, p.ms || 120); } return el;
}

// ---------------------------------------------------------------- lo que la página recuerda

export const guardado = (k, si) => { try { return localStorage.getItem('igui.' + k) ?? si; } catch { return si; } };
export const guardar = (k, v) => { try { localStorage.setItem('igui.' + k, String(v)); } catch { /* sin memoria */ } };
/** ¿Se prefiere sin movimiento? Lo dice el ordenador o se elige en Ajustes */
export const quieto = () => guardado('quieto', '') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- imágenes con el píxel bien cuadrado

/** Ajusta una imagen a un hueco (en píxeles CSS) usando solo ampliaciones enteras. Las suaves se ajustan sin más. */
export function encajar(img, W, H, { suave = false, max = 99, recortar = true, llenar = false } = {}) {
  const w = img.naturalWidth || img.width, a = img.naturalHeight || img.height, d = window.devicePixelRatio || 1; if (!w || !a) return 1;
  if (llenar) { const k = suave ? Math.max(W / w, H / a) * d : Math.ceil(Math.max((W * d) / w, (H * d) / a)), ve = Math.min(1, (W * d) / (w * k)) * Math.min(1, (H * d) / (a * k)); if (ve > 0.5) { img.style.width = (w * k) / d + 'px'; img.style.height = (a * k) / d + 'px'; img.style.imageRendering = suave ? 'auto' : 'pixelated'; return k; } }
  if (suave) { const k = Math.min(W / w, H / a, 4 / d); img.style.width = w * k + 'px'; img.style.height = a * k + 'px'; img.style.imageRendering = 'auto'; return k; }
  const k = Math.min(max, Math.floor(Math.min((W * d) / w, (H * d) / a))); if (k >= 1 || recortar) { const n = Math.max(1, k); img.style.width = (w * n) / d + 'px'; img.style.height = (a * n) / d + 'px'; return n; }
  const f = Math.min(W / w, H / a); img.style.width = w * f + 'px'; img.style.height = a * f + 'px'; img.style.imageRendering = 'auto'; return f;
}

// ---------------------------------------------------------------- textos

export const hace = (fecha) => { const s = (Date.now() - new Date(fecha)) / 1000; if (s < 50) return 'ahora mismo'; if (s < 3600) return `hace ${Math.max(1, Math.round(s / 60))} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; if (s < 172800) return 'ayer'; if (s < 604800) return `hace ${Math.round(s / 86400)} días`; return new Date(fecha).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }); };
export const numero = (n, dec = 0) => Number(n).toLocaleString('es', { maximumFractionDigits: dec });
export const peso = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${numero(b / 1024, b < 10240 ? 1 : 0)} KB` : `${numero(b / 1048576, 1)} MB`);
export const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const mayuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const plano = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---------------------------------------------------------------- avisos y ventanas

const encima = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
/** Aviso breve abajo. `accion`: { texto, hacer } */
export function avisar(texto, { tipo = 'bien', accion = null, segundos = accion ? 10 : 4.5 } = {}) {
  const caja = $('#avisos'), sitio = encima(); if (caja.parentNode !== sitio) sitio.append(caja); // con una ventana abierta, el aviso va dentro para que se vea y se pueda pulsar
  const quitar = () => { clearTimeout(t); el.remove(); }, el = h(`div.aviso.${tipo}`, h('span', texto), accion && boton({ texto: accion.texto, onclick: () => { quitar(); accion.hacer(); } }), h('button.quitar', { type: 'button', 'aria-label': 'Cerrar aviso', onclick: quitar }, glifo('cerrar'))); let t = setTimeout(quitar, segundos * 1000);
  el.addEventListener('mouseenter', () => clearTimeout(t)); el.addEventListener('mouseleave', () => { t = setTimeout(quitar, 2500); }); while (caja.children.length > 2) caja.firstChild.remove(); caja.append(el); return quitar;
}
export const fallo = (e) => avisar(e?.message || String(e), { tipo: 'mal', segundos: 8 });

/** Ventana encima de todo. Devuelve { el, cerrar }. */
export function ventana({ titulo, clase = '', alCerrar = null, dibujo = null }, ...kids) {
  const cerrar = () => { if (el.open) el.close(); }, el = h('dialog.ventana', { class: clase, 'aria-label': titulo }, h('div.ventana-caja.panel', h('header.ventana-cabeza', dibujo, h('h2', titulo), boton({ icono: 'cerrar', titulo: 'Cerrar', clase: 'enlace', onclick: cerrar })), h('div.ventana-cuerpo', ...kids)));
  el.addEventListener('close', () => { const a = $('#avisos'); el.remove(); if (!a.isConnected) encima().append(a); alCerrar?.(); }); el.addEventListener('mousedown', (e) => { if (e.target === el) cerrar(); }); document.body.append(el); el.showModal(); return { el, cerrar };
}
/** Una pregunta de sí o no, para lo que no tiene vuelta atrás */
export const confirmar = (titulo, texto, si) => new Promise((ok) => { let dicho = false; const v = ventana({ titulo, clase: 'corta', alCerrar: () => ok(dicho) }, h('p', texto), h('div.fila.final', boton({ texto: 'Cancelar', onclick: () => v.cerrar() }), boton({ texto: si, clase: 'peligro', onclick: () => { dicho = true; v.cerrar(); } }))); });
export async function copiar(texto, dicho = 'Copiado') {
  try { await navigator.clipboard.writeText(texto); } catch { const t = h('textarea', { style: { position: 'fixed', opacity: 0 } }); t.value = texto; encima().append(t); t.select(); document.execCommand('copy'); t.remove(); }
  avisar(dicho, { segundos: 2.5 });
}
/** Lista desplegable. `opciones`: { valor: nombre } · `vacio`: cómo se llama no elegir nada (null: hay que elegir) · `nombre` en las opciones: el que se lee en voz alta si no hay rótulo a la vista */
export function lista(rotulo, opciones, { valor = '', vacio = 'Automático', cambia = null, nombre = null, id = 'l' + Math.random().toString(36).slice(2, 8) } = {}) {
  const s = h('select.campo', { id, 'aria-label': nombre, onchange: () => cambia?.(s.value) }, vacio !== null && h('option', { value: '' }, vacio), Object.entries(opciones).map(([v, n]) => h('option', { value: v }, n))); s.value = valor; return { el: h('label.lista', { for: id }, rotulo && h('span', rotulo), s), campo: s };
}
