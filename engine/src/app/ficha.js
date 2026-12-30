// Las fichas: cómo se llama, se ordena, se busca y se resume una creación. Vale igual en carpetas que en un navegador.
import { plain, slug } from '../brain/text.js';

const two = (n) => String(n).padStart(2, '0');
export const stamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
export const STAMP = /^(?:\.haciendo-)?(\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d)_/;
/** Nombre nuevo: fecha, hora y título. Dos creaciones nunca comparten segundo, así el orden de los nombres es siempre el de creación */
export function baseId(title, names, date = new Date()) {
  let last = ''; for (const n of names) { const s = STAMP.exec(n)?.[1]; if (s && s > last) last = s; } let at = date;
  if (last >= stamp(date)) { const [y, m, d, h, i, s] = last.split(/[-_]/).map(Number), after = new Date(y, m - 1, d, h, i, s + 1); if (after - date < 3e5) at = after; } // si alguna carpeta viene del futuro, no se la persigue
  return `${stamp(at)}_${slug(title || 'creacion').slice(0, 44) || 'creacion'}`;
}
/** Un filtro para la galería: tipo, favoritas y palabras sueltas */
export function filtro({ tipo = null, buscar = '', favoritas = false } = {}) {
  const words = plain(buscar || '').split(/\s+/).filter(Boolean); return (c) => { if ((tipo && c.tipo !== tipo) || (favoritas && !c.favorita)) return false; if (!words.length) return true; const text = plain([c.titulo, c.resumen, c.texto, c.autor].filter(Boolean).join(' ')); return words.every((w) => text.includes(w)); };
}
/** Lo que se puede cambiar de una ficha a mano */
export function cambios(b) { const set = {}; if (typeof b.favorita === 'boolean') set.favorita = b.favorita; if (typeof b.titulo === 'string' && b.titulo.trim()) set.titulo = b.titulo.trim().slice(0, 80); return set; }
/** El nombre con el que se descarga un archivo suelto */
export const nombreDe = (c, file) => `${c.titulo} - ${file}`.replace(/[\\/:*?"<>|]/g, '');

export const jobView = ({ n, tipo, titulo, resumen, texto, autor, estado, avance, desde, ficha, error }) => ({ n, tipo, titulo, resumen, texto, autor, estado, avance: Math.round(avance * 1000) / 1000, desde, ficha, error });
/** Lo justo de una creación para enseñarla en una lista */
export const brief = (c) => { const m = c.archivos.find((f) => f.main) || c.archivos[0], d = c.datos || {}; return { id: c.id, tipo: c.tipo, titulo: c.titulo, resumen: c.resumen, autor: c.autor, fecha: c.fecha, favorita: !!c.favorita, mini: c.mini, suave: !!c.suave, principal: m?.file, ancho: d.ancho, alto: d.alto, segundos: d.segundos, estilo: d.estilo, versiones: d.versiones }; };
