// Una creación abierta: a un lado se ve y al otro se descarga, se cambia o se elimina.
import { mundo, api, archivo, crear, oir, leerArchivo, paraBajar, enPagina } from './api.js';
import { h, vaciar, boton, bajada, glifo, icono, chico, ventana, copiar, avisar, fallo, hace, peso, numero, mayuscula } from './dom.js';
import { VisorSprite, VisorImagen, ACCION } from './sprite-view.js';
import { VisorModelo } from './model-view.js';
import { VisorMusica, VisorOnda, VisorEfecto } from './music-view.js';
import { estampa, borrar, estrella } from './gallery.js';

const CAMBIOS = {
  sprite: ['en azul', 'con sombrero', 'corriendo', 'bailando', 'en 8 direcciones', 'con bufanda roja', 'estilo 8 bits', '4 versiones'], spriteCosa: ['en azul', 'de oro', 'de cristal', 'girando', 'con cara feliz', 'en 8 direcciones', 'estilo 8 bits', '4 versiones'], imagen: ['de noche', 'al atardecer', 'con lluvia', 'en acuarela', 'con movimiento', 'en la nieve', 'más cerca', '4 versiones'],
  modelo: ['de oro', 'de cristal', 'en vóxeles', 'low poly', 'con capa', 'en rojo', 'calidad alta'], modeloCosa: ['de oro', 'de cristal', 'en vóxeles', 'low poly', 'en rojo', 'con cara feliz', 'calidad alta'], musica: ['más rápida', 'más lenta', 'más triste', 'con piano', 'en bucle', 'más larga', 'con otra melodía'], efecto: ['más agudo', 'más grave', 'más largo', 'más corto', '3 versiones'], pack: ['en verde', 'con sombrero de copa', 'con espada', 'de noche', 'de oro'],
};
const PARA = { png: 'Imagen', gif: 'GIF animado', glb: 'Modelo 3D completo', obj: 'Modelo 3D sencillo', mtl: 'Colores del OBJ', stl: 'Para impresora 3D', vox: 'Para MagicaVoxel', wav: 'Sonido', mid: 'Partitura MIDI', json: 'Datos de la hoja' }, NOMBRE = { 'hoja.png': 'Hoja con todos los fotogramas', 'hoja_grande.png': 'La hoja, ampliada', 'sprite.png': 'Tamaño real', 'grande.png': 'Ampliado', 'fotograma.png': 'Primer fotograma', 'animacion.png': 'PNG animado', 'vista.png': 'Foto', 'giro.gif': 'GIF girando', 'imagen.png': 'Tamaño real', 'portada.png': 'Portada', 'onda.png': 'Dibujo del sonido', 'direcciones.gif': 'Todas las direcciones', 'lamina.png': 'Lámina', 'escena.png': 'Escena', 'icono_32.png': 'Icono', 'tema.wav': 'Su música', 'versiones.png': 'Todas juntas', 'sprite_grande.png': 'Ampliado', 'direcciones.png': 'Las 8 direcciones', 'direcciones.json': 'Datos de las direcciones', 'modelo_vista.png': 'Foto del modelo', 'animacion.gif': 'GIF animado' };
/** Cómo se llama cada archivo en la lista: «Caminando: hoja», «Versión 2», «Foto»… */
const llamar = (f) => { const ext = f.file.split('.').pop(), gesto = /^([a-z]+)(_hoja)?\.(gif|png|json)$/.exec(f.file); if (NOMBRE[f.file]) return NOMBRE[f.file]; if (f.version) return `Versión ${f.version}`; if (gesto && ACCION[gesto[1]]) return `${ACCION[gesto[1]]}: ${ext === 'gif' ? 'GIF' : ext === 'json' ? 'datos' : 'hoja'}`; return PARA[ext] || f.file; };
/** Propuestas que le pegan a esta creación: a una poción no se le ofrece correr, ni oro a lo que ya es de oro */
const propuestas = (c) => {
  const d = c.datos || {}, id = c.plan?.sujetos?.[0]?.id, f = id && mundo.figuras.get(id), cosa = f && !['animal', 'fantasia', 'personaje'].includes(f.cat), r = c.resumen.toLowerCase(), dicho = (s) => r.includes(s) || r.includes(s.replace(/^en /, ''));
  return (CAMBIOS[c.tipo + (cosa ? 'Cosa' : '')] || CAMBIOS[c.tipo]).filter((s) => !dicho(s) && !(s === 'en vóxeles' && d.estilo === 'voxel') && !(s === 'low poly' && d.estilo === 'lowpoly') && !(s === 'estilo 8 bits' && d.estilo === 'bits8') && !(s === 'en acuarela' && d.estilo === 'acuarela') && !(s === 'calidad alta' && (d.estilo === 'voxel' || c.plan?.calidad === 'alta')) && !(s === 'con sombrero' && /sombrero|chistera|gorr[ao]|boina|corona|casco|yelmo/.test(r)) && !(d.versiones && /versiones/.test(s)) && !(s === 'con movimiento' && c.plan?.animada) && !(s === 'de noche' && d.hora === 'noche') && !(s === 'al atardecer' && d.hora === 'atardecer') && !(['con lluvia', 'en la nieve', 'al atardecer', 'de noche'].includes(s) && ['luna', 'espacio', 'marte', 'submarino', 'cueva'].includes(c.plan?.entorno)) && !(s === 'con lluvia' && /lluvia|tormenta/.test(d.clima || '')) && !(s === 'en la nieve' && (d.clima === 'nieve' || /nieve|nevad/.test(r)))).slice(0, 5);
};
let mesa = null;

export const cerrarMesa = () => mesa?.irse();
export async function abrirMesa(id, ctx) { let c; try { c = await api.ver(`api/creaciones/${encodeURIComponent(id)}`); } catch (e) { fallo(e); ctx.volver?.(); return; } mesa?.irse(); mesa = new Mesa(c, ctx); }

class Mesa {
  constructor(c, ctx) {
    this.c = c; this.ctx = ctx; this.version = 0; this.visor = h('div.visor'); this.ficha = h('div.ficha'); this.sueltas = []; this.v = ventana({ titulo: mayuscula(c.titulo), clase: 'mesa', dibujo: chico(icono(c.tipo)), alCerrar: () => { this.fin(); if (!this.callada) ctx.volver?.(); } }, this.visor, this.ficha); this.v.el.querySelector('h2').replaceChildren(this.nombre()); this.pintarFicha(); this.ver(); this.sueltas.push(oir('borrada', ({ id }) => { if (id === c.id) this.v.cerrar(); }));
  }
  /** Se cierra sin tocar la dirección: la página ya va a otro sitio */
  irse() { this.callada = true; this.v.cerrar(); }
  fin() { this.dentro?.cerrar?.(); for (const f of this.sueltas) f(); if (mesa === this) mesa = null; }
  hay(f) { return this.c.archivos.some((x) => x.file === f); }
  url(f) { return archivo(this.c.id, f); }

  // ---- el visor que toca según lo que sea
  ver() {
    const { c } = this, d = c.datos || {}, o = { titulo: c.titulo }; this.dentro?.cerrar?.(); this.visor.replaceChildren(); const poner = (V, ...a) => { this.dentro = new V(this.visor, ...a); }, n = this.version;
    if (d.versiones && c.tipo !== 'efecto') this.visor.append(this.tiraVersiones(d.versiones));
    if (c.tipo === 'sprite') { if (d.versiones) poner(VisorImagen, this.url(n ? `version_${n}.png` : 'versiones.png'), o); else poner(VisorSprite, [{ nombre: ACCION[d.animacion] || 'Quieto', png: this.url(this.hay('hoja.png') ? 'hoja.png' : 'sprite.png'), json: this.hay('hoja.json') ? this.url('hoja.json') : null }], o); }
    else if (c.tipo === 'imagen') poner(VisorImagen, this.url(d.versiones ? (n ? `version_${n}.png` : 'versiones.png') : this.hay('animacion.png') ? 'animacion.png' : 'imagen.png'), { ...o, suave: c.suave });
    else if (c.tipo === 'modelo') { if (d.versiones && !n) poner(VisorImagen, this.url('vista.png'), { ...o, suave: true }); else poner(VisorModelo, this.url(n ? `modelo_${n}.glb` : 'modelo.glb'), { ...o, fondo: d.fondo, reserva: this.url('vista.png') }); }
    else if (c.tipo === 'musica') poner(VisorMusica, c); else if (c.tipo === 'efecto') { poner(VisorEfecto, c, { responder: (r) => this.ctx.barra.responder(r) }); if (d.versiones) this.visor.append(h('div.controles', Array.from({ length: d.versiones }, (_, i) => boton({ texto: `Versión ${i + 1}`, icono: 'play', onclick: () => import('./sound.js').then((s) => s.sonar(this.url(`efecto_${i + 1}.wav`))) })))); }
    else if (c.tipo === 'pack') this.pack();
  }
  tiraVersiones(n) { const uno = (i, t) => h('button.chip', { type: 'button', class: this.version === i ? 'puesto' : '', 'aria-pressed': String(this.version === i), onclick: () => { this.version = i; this.ver(); } }, t); return h('div.fila', uno(0, 'Todas'), Array.from({ length: n }, (_, i) => uno(i + 1, String(i + 1))), this.version > 0 && boton({ texto: `Quedarme con la ${this.version}`, onclick: () => this.encargar({ repetir: this.c.id, version: this.version }) })); }
  pack(cual = 'lamina') {
    const { c } = this, d = c.datos, o = { titulo: c.titulo }, partes = { lamina: 'Todo junto', anima: 'En movimiento', escena: 'Escena', tres: 'En 3D', tema: 'Su música' }; this.dentro?.cerrar?.(); this.visor.replaceChildren(h('div.fila', Object.entries(partes).map(([k, t]) => h('button.chip', { type: 'button', class: k === cual ? 'puesto' : '', 'aria-pressed': String(k === cual), onclick: () => this.pack(k) }, t)))); const poner = (V, ...a) => { this.dentro = new V(this.visor, ...a); };
    if (cual === 'lamina' || cual === 'escena') poner(VisorImagen, this.url(`${cual}.png`), { ...o, escala: 4 }); else if (cual === 'tres') poner(VisorModelo, this.url('modelo.glb'), { ...o, fondo: d.fondo, reserva: this.url('modelo_vista.png') }); else if (cual === 'tema') poner(VisorOnda, this.url('tema.wav'), { ...o, musica: true, bucle: true, dura: d.segundos, picos: d.picos, baile: true }); else poner(VisorSprite, [...(d.animaciones || []).map((a) => ({ nombre: ACCION[a] || a, png: this.url(`${a}_hoja.png`), json: this.url(`${a}_hoja.json`) })), { nombre: '8 direcciones', png: this.url('direcciones.png'), json: this.url('direcciones.json') }], o);
  }

  nombre() { const { c } = this, n = h('input.nombre-obra', { value: mayuscula(c.titulo), maxlength: 80, 'aria-label': 'Nombre', title: 'Pulsa para cambiarle el nombre', autocomplete: 'off', spellcheck: false, onkeydown: (e) => { if (e.key === 'Enter') n.blur(); }, onchange: () => api.cambiar(`api/creaciones/${c.id}`, { titulo: n.value }).then((r) => { c.titulo = r.titulo; n.value = mayuscula(r.titulo); }).catch(fallo) }); return n; }

  // ---- la ficha de al lado: lo importante a la vista y los detalles plegados
  pintarFicha() {
    const { c } = this, principal = c.archivos.find((f) => f.main) || c.archivos[0], bajar = (clase) => (c.tipo === 'pack' ? bajada(paraBajar(c.id), 'Descargar todo', clase) : bajada(paraBajar(c.id, principal.file), 'Descargar', clase)), otra = (texto, clase = '') => boton({ texto, icono: 'dado', clase, onclick: () => this.encargar({ repetir: c.id }) }), fuera = boton({ texto: 'Eliminar', icono: 'papelera', onclick: async () => { if (await borrar(c)) this.v.cerrar(); } });
    vaciar(this.ficha, h('div', h('p', `${c.resumen}.`), h('p.mini.suave', `${mayuscula(hace(c.fecha))}${c.autor === 'tú' ? '' : `, lo pidió ${c.autor}`}`)), h('div.acciones', [bajar('principal'), otra('Otra versión'), estrella(c, { conTexto: true }), fuera]), this.cambiar(), this.familia(), h('details', h('summary', 'Todos los archivos'), this.archivos()), this.detalles());
  }
  cambiar() {
    const { c } = this; this.va = h('div', { 'aria-live': 'polite' }); if (c.plan?.dibujo || c.plan?.partitura) return this.va; const t = h('input.campo', { placeholder: `Por ejemplo: ${{ musica: 'más rápida', efecto: 'más grave' }[c.tipo] || 'en azul'}`, maxlength: 400, 'aria-label': 'Qué le cambio' }), manda = (texto) => texto && this.encargar({ texto, previo: c.id }, t);
    return h('section.retoque', h('h3', '¿Le cambio algo?'), h('form', { onsubmit: (e) => { e.preventDefault(); manda(t.value.trim()); } }, t, h('button.boton', { type: 'submit' }, h('span', 'Cambiar'))), h('div.sugeridos', propuestas(c).map((s) => h('button.chip', { type: 'button', onclick: () => manda(s) }, s))), this.va);
  }
  /** Encarga algo a partir de esta creación, enseña cómo va y abre el resultado al terminar */
  async encargar(pedido, campo = null) {
    try {
      const r = await crear(pedido); if (!r.trabajo) { vaciar(this.va, h('p', r.respuesta.texto)); return; } if (campo) campo.value = ''; const { n } = r.trabajo, b = h('div.barra.espera', h('i')); vaciar(this.va, h('p', [r.trabajo.resumen, ...r.avisos].join('. ')), b); this.va.scrollIntoView({ block: 'nearest' }); const ver = (j) => { if (j.n !== n) return; b.classList.toggle('espera', !j.avance); b.style.setProperty('--v', j.avance || 0); if (j.estado === 'listo') { suelta(); if (mesa === this) location.hash = `#ver/${j.ficha}`; } else if (j.estado === 'error') { suelta(); vaciar(this.va, h('p', `No me ha salido: ${j.error}`)); } else if (j.estado === 'cancelado') { suelta(); this.va.replaceChildren(); } }, suelta = oir('trabajo', ver); this.sueltas.push(suelta); const ya = mundo.trabajos.get(n); if (ya) ver(ya);
    } catch (e) { vaciar(this.va, h('p', e.message)); }
  }
  detalles() {
    const { c } = this, d = c.datos || {}, l = Array.isArray(d.colores) ? d.colores : [], f = [], pon = (k, v) => { if (v !== undefined && v !== null && v !== '') f.push(h('dt', k), h('dd', String(v))); }, O = mundo.catalogo.opciones, de = (t, k, v) => (O[t]?.[k] || {})[v] || v; if (d.ancho) pon('Tamaño', `${d.ancho}×${d.alto} píxeles`); if (c.tipo !== 'musica' && c.tipo !== 'efecto') pon('Estilo', d.estilo && de(c.tipo, 'estilo', d.estilo)); if (c.tipo === 'musica') { pon('Estilo', mayuscula(d.estiloNombre || '')); pon('Velocidad', `${numero(d.bpm)} golpes por minuto`); pon('Tono', d.tonalidad); pon('Compás', d.compas); pon('Acordes', typeof d.acordes === 'string' ? d.acordes : Array.isArray(d.acordes) ? d.acordes.join(' ') : null); }
    if (d.fotogramas) pon('Fotogramas', d.fotogramas); if (d.lugar) pon('Lugar', mayuscula(d.lugar)); if (d.hora) pon('Hora', de('imagen', 'hora', d.hora)); if (d.clima) pon('Tiempo', de('imagen', 'clima', d.clima)); if (d.triangulos && c.tipo !== 'sprite') pon('Triángulos', numero(d.triangulos)); if (d.voxeles?.length) pon('Cubitos', d.voxeles.join('×')); if (d.segundos) pon('Duración', `${numero(d.segundos, 1)} segundos`); if (d.tema) pon('Su música', mayuscula(d.tema)); if (c.tardo) pon('Tardé', `${numero(c.tardo / 1000, 1)} segundos`);
    return h('details', h('summary', 'Detalles'), h('div.bloque', h('dl.datos', f), l.length > 0 && [h('div.fila.sep', h('span.suave', `Sus ${l.length} colores`), boton({ texto: 'Copiar', icono: 'copiar', titulo: 'Copiar todos los colores', clase: 'enlace', onclick: () => copiar(l.join('\n'), 'Colores copiados') })), h('div.paleta', l.map((x) => h('button', { type: 'button', title: x, 'aria-label': `Copiar ${x}`, style: { background: x }, onclick: () => copiar(x, `${x} copiado`) })))]));
  }
  archivos() {
    const { c } = this, l = c.archivos.filter((f) => !f.hidden), principal = l.find((f) => f.main); return h('div.bloque', h('div.archivos', l.map((f) => h('a.archivo', { ...paraBajar(c.id, f.file), title: f.file }, glifo('bajar'), h('span', llamar(f)), h('span.mini.suave', `${f.file.split('.').pop().toUpperCase()}, ${peso(f.bytes)}`)))), h('div.fila', l.length > 1 && c.tipo !== 'pack' && bajada(paraBajar(c.id), 'Todos en un ZIP'), !c.suave && principal && /\.(png|gif)$/.test(principal.file) && boton({ texto: 'Copiar imagen', icono: 'copiar', onclick: () => this.copiarImagen(principal) }), !enPagina && boton({ texto: 'Abrir su carpeta', icono: 'carpeta', onclick: () => api.mandar('api/carpeta', { id: c.id }).catch(fallo) })));
  }
  /** De dónde viene y qué versiones han salido de ella */
  familia() { const { c } = this, l = [...(c.de ? [[c.de, 'Viene de']] : []), ...(c.hijas || []).map((x) => [x, 'Versión'])]; if (!l.length) return null; return h('section', h('h3', 'Otras versiones'), h('div.familia', l.slice(0, 9).map(([x, t]) => h('button', { type: 'button', title: `${t}: ${mayuscula(x.titulo)}`, 'aria-label': `${t}: ${x.titulo}`, onclick: () => { location.hash = `#ver/${x.id}`; } }, estampa(x))))); }
  async copiarImagen(f) { try { const b = new Blob([await leerArchivo(this.url(f.file.endsWith('.gif') ? (this.hay('fotograma.png') ? 'fotograma.png' : 'imagen.png') : f.file))], { type: 'image/png' }); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); avisar('Imagen copiada', { segundos: 2.5 }); } catch { fallo(new Error('El navegador no me deja copiar la imagen. Usa «Descargar».')); } }
}
