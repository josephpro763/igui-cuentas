// El aviso de novedades: cuando hay una versión nueva que no has visto, aparece un Miniclaude en el taller;
// al pulsarlo sale una carta que la explica. Lo que ya has visto se recuerda en este navegador.
import { ventana, boton, h, pieza, guardado, guardar } from './dom.js';

// La más nueva, arriba. Cada una: versión, título y explicación en cristiano.
// (La voz de cantar está apagada por ahora, así que no la anunciamos: no prometemos lo que no hace.)
export const NOVEDADES = [];

const mayor = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }) > 0; // «0.0.9» > «0.0.8»
function nuevas(version) { const visto = guardado('visto', '0.0.0'); return NOVEDADES.filter((n) => mayor(n.v, visto) && !(version && mayor(n.v, version))); }
function marcar(version) { const alto = NOVEDADES[0]?.v || '0.0.0'; guardar('visto', version && mayor(version, alto) ? version : alto); }

/** Abre la carta de novedades (si hay alguna sin ver). Al cerrarla, quedan vistas. */
export function abrirCarta(version) {
  const lista = nuevas(version); if (!lista.length) return null;
  const v = ventana({ titulo: lista.length > 1 ? 'Novedades de Igui' : '¡Novedad en Igui!', clase: 'corta', dibujo: pieza('mini_feliz', { k: 1 }), alCerrar: () => marcar(version) },
    ...lista.map((n) => h('section.bloque', h('h3', n.titulo), h('p', n.texto))),
    h('div.fila.final', boton({ texto: '¡Entendido!', clase: 'principal', onclick: () => v.cerrar() })));
  return v;
}

/** Si hay novedades sin ver, pone el aviso (un Miniclaude) en el taller. Devuelve cómo quitarlo. */
export function avisoNovedad(raiz, version) {
  if (!nuevas(version).length) return () => {};
  const quita = () => b.remove();
  const b = h('button.novedad-aviso', { type: 'button', title: 'Hay novedades', 'aria-label': 'Ver las novedades de Igui', onclick: () => { quita(); abrirCarta(version); } }, pieza('mini_feliz', { k: 1 }), h('span', '¡Novedad!'));
  raiz.append(b); return quita;
}
