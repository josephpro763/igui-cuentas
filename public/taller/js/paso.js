// «Paso a paso»: crear sin escribir. Empiezas de cero, eliges con dibujos y ves cómo va quedando.
import { mundo, api } from './api.js';
import { h, vaciar, boton, glifo, caratula, lugar, ventana, lista, plano, mayuscula, avisar } from './dom.js';
import { Muestra } from './muestra.js';
import { sonar } from './sound.js';
import { PELOS, pregunta, masCosas, dibujo, elecciones, deTabla, colores, plegadas, casilla, dial } from './escoger.js';

const QUE = [['persona', 'Una persona', 'Un niño, una abuela, un héroe, tú…'], ['criatura', 'Un animal o criatura', 'Un bicho inventado por ti, del morro a la cola'], ['cosa', 'Una cosa', 'Se monta con piezas, como con bloques'], ['lugar', 'Un lugar', 'Una playa, un castillo, el espacio…'], ['cancion', 'Una canción', 'Del estilo que quieras'], ['sonido', 'Un sonido', 'Una moneda, un láser, una puerta…']];
const NOMBRE = { persona: 'Tu personaje', criatura: 'Tu criatura', cosa: 'Tu cosa', lugar: 'Tu lugar', cancion: 'Tu canción', sonido: 'Tu sonido' };
const COMO = [['dibujo', 'Dibujo'], ['comic', 'Cómic'], ['acuarela', 'Acuarela'], ['lapiz', 'A lápiz'], ['oleo', 'Óleo'], ['render', 'Con volumen'], ['sprite', 'Pixel art'], ['modelo', 'Figura 3D'], ['pack', 'De todo un poco']];
const HACE = { ser: [['', 'Está quieto'], ['caminar', 'Camina'], ['correr', 'Corre'], ['saltar', 'Salta'], ['bailar', 'Baila'], ['atacar', 'Ataca'], ['volar', 'Vuela'], ['saludar', 'Saluda'], ['sentarse', 'Está sentado'], ['respirar', 'Respira']], cosa: [['', 'Está quieto'], ['respirar', 'Flota'], ['bailar', 'Baila'], ['temblar', 'Tiembla'], ['girar', 'Da vueltas']] };
const PUESTO = { cabeza: ['gorra', 'chistera', 'sombreroVaquero', 'sombreroPaja', 'sombreroMago', 'gorroNavidad', 'corona', 'cascoVikingo', 'cascoAstronauta', 'coronaFlores', 'lazo', 'orejasGato', 'auriculares', 'aureola'], cara: ['gafas', 'gafasSol', 'parche', 'antifaz'], cuello: ['bufanda', 'pajarita', 'corbata', 'collar', 'medalla'], espalda: ['mochila', 'capa', 'alas'] };
const MANO = ['espada', 'escudo', 'varita', 'arco', 'flor', 'globo', 'libro', 'guitarra', 'paraguas', 'antorcha', 'helado', 'regalo', 'lupa', 'balon'];
const LUGARES = ['pradera', 'bosque', 'playa', 'castillo', 'pueblo', 'neon', 'espacio', 'submarino', 'habitacion'], CANCIONES = ['chiptune', 'aventura', 'lofi', 'epica', 'piano', 'jazz', 'terror', 'nana'];
const FORMAS = [['bola', 'Bola'], ['caja', 'Caja'], ['cilindro', 'Cilindro'], ['cono', 'Cono'], ['anillo', 'Anillo'], ['gema', 'Gema'], ['hoja', 'Hoja'], ['roca', 'Roca'], ['estrella', 'Estrella'], ['corazon', 'Corazón']];
const ACABADOS = [['', 'Normal'], ['plastico', 'Plástico'], ['metal', 'Metal'], ['oro', 'Oro'], ['cristal', 'Cristal'], ['madera', 'Madera'], ['piedra', 'Piedra'], ['tela', 'Tela'], ['neon', 'Neón'], ['galaxia', 'Galaxia'], ['arcoiris', 'Arcoíris']], SOLO = new Set(['oro', 'galaxia', 'arcoiris']);
const hay = (l) => l.filter((id) => mundo.figuras.has(id)), nombreDe = (id) => mundo.figuras.get(id)?.nombre || id, copia = (x) => structuredClone(x);

/** `figura`: por dónde se empieza (lo que ha salido de una frase) */
export const abrirPaso = ({ barra, que = null, figura = null } = {}) => new Paso({ barra, que, figura });

class Paso {
  constructor({ barra, que, figura }) {
    this.barra = barra; this.cuerpo = h('div.paso-todo'); this.v = ventana({ titulo: 'Paso a paso', clase: 'paso', alCerrar: () => { clearTimeout(this.pausa); this.muestra?.cerrar(); } }, this.cuerpo); this.titulo = this.v.el.querySelector('h2');
    if (figura) this.seguir(figura); else if (que) this.empezar(que); else this.portada();
  }
  portada() { this.muestra?.cerrar(); this.muestra = null; this.titulo.textContent = '¿Qué vamos a crear?'; vaciar(this.cuerpo, h('div.tarjetas', QUE.map(([id, nombre, texto]) => h('button.tarjeta.carta', { type: 'button', onclick: () => this.empezar(id) }, dibujo(`que.${id}`), h('strong', nombre), h('span', texto))))); this.cuerpo.querySelector('.tarjeta').focus({ preventScroll: true }); }
  /** Lo que ya se había dicho con palabras, listo para cambiarle cosas */
  async seguir(figura) { try { const d = await api.mandar('api/detalles', { figura }); if (d.que) { this.empezar(d.que, d); return; } } catch { /* se empieza de cero */ } this.portada(); }

  empezar(que, d = null) {
    this.que = que; this.n = 0; this.e = { op: {}, puesto: {}, mano: '', cara: '', como: 'dibujo', hace: '', lugar: '', hora: '', clima: '', quien: '', gente: [], cancion: 'chiptune', animo: '', segundos: '30', bucle: false, efecto: 'moneda', tono: 1, largo: 1, piezas: [], ojos: false, nombre: '', animada: false }; if (d) this.recibir(d); if (que === 'cosa') this.anadir('bola', false); if (que === 'lugar') this.e.lugar = 'pradera';
    this.pasos = this[que](); this.caja = h('div'); this.dicho = h('p.voz', { 'aria-live': 'polite' }); this.manda = boton({ texto: 'Crear', icono: 'mas', clase: 'principal grande', onclick: () => this.crear() }); this.hoja = h('div.paso-hoja'); this.migas = h('div.paso-migas', { role: 'group', 'aria-label': 'Pasos' }); this.pie = h('div.paso-pie');
    const inventa = que === 'persona' || que === 'criatura'; vaciar(this.cuerpo, h('div.paso-dos', h('aside.paso-lado', this.caja, this.dicho), h('div.paso-lista', this.pasos.length > 1 && this.migas, this.hoja, this.pie), h('div.paso-manda', this.manda, inventa && boton({ texto: 'Sorpréndeme', icono: 'dado', onclick: () => this.inventar() }))));
    this.muestra?.cerrar(); this.muestra = new Muestra(this.caja); this.titulo.textContent = NOMBRE[que]; if (inventa && !d) this.completar().then(() => this.ir(0)); else this.ir(0);
  }
  /** Lo que da el motor (de una frase o inventado): opciones enteras, lo que lleva puesto y lo que tiene en la mano */
  recibir(d) { this.e.op = d.opciones; this.e.puesto = {}; this.e.cara = d.cara || ''; for (const w of d.llevar || []) { const sitio = Object.keys(PUESTO).find((k) => PUESTO[k].includes(w.id)) || w.id; this.e.puesto[sitio] = w; } this.e.manos = d.sostener || []; this.e.mano = this.e.manos[0]?.id || ''; }
  /** Las opciones de partida, dichas por el motor: así siempre hay una elegida */
  async completar() { try { const d = await api.mandar('api/detalles', { figura: { id: this.que, opciones: this.que === 'persona' ? { peinado: 'corto', arriba: 'camiseta' } : { orejas: 'punta', cola: 'larga' } } }); if (d.opciones) this.e.op = d.opciones; } catch (e) { avisar(e.message, { tipo: 'mal' }); } }
  async inventar() { try { this.recibir(await api.mandar('api/detalles', { figura: { id: this.que, azar: 1 + Math.floor(Math.random() * 999982) } })); this.ir(this.n); } catch (e) { this.dicho.textContent = e.message; } }

  ir(n) {
    this.n = Math.max(0, Math.min(this.pasos.length - 1, n)); vaciar(this.migas, this.pasos.map(([nombre], i) => h('button.chip', { type: 'button', class: i === this.n ? 'puesta' : '', 'aria-current': i === this.n ? 'step' : null, onclick: () => this.ir(i) }, nombre))); this.pinta(); this.hoja.parentElement.scrollTop = 0; const fin = this.n === this.pasos.length - 1;
    vaciar(this.pie, boton({ texto: 'Atrás', icono: 'izquierda', onclick: () => (this.n ? this.ir(this.n - 1) : this.portada()) }), !fin && boton({ texto: 'Siguiente', icono: 'derecha', onclick: () => this.ir(this.n + 1) })); this.cambia();
  }
  pinta() { vaciar(this.hoja, this.pasos[this.n][1]()); }
  pon(k, v, otra = false) { this.e[k] = v; if (otra) this.pinta(); this.cambia(); }
  opcion(k, v, otra = false) { this.e.op[k] = v; if (otra) this.pinta(); this.cambia(); }
  prenda(k, x, otra = false) { const p = { ...(typeof this.e.op[k] === 'string' ? { tipo: this.e.op[k] } : this.e.op[k]), ...x }; for (const c of Object.keys(p)) if (p[c] === '') delete p[c]; this.opcion(k, p, otra); }

  // ---- preguntas que salen de las tablas del motor
  una(k, titulo, { tabla = this.que, quita = [], otra = false } = {}) { const t = Object.fromEntries(Object.entries(mundo.catalogo[tabla][k]).filter(([v]) => !quita.includes(v))); return pregunta(titulo, deTabla(t, `${tabla}.${k}`, { valor: this.e.op[k], cambia: (v) => this.opcion(k, v, otra) })); }
  tinte(k, titulo, o = {}) { return pregunta(titulo, colores({ valor: this.e.op[k], cambia: (v) => this.opcion(k, v || null), ...o })); }
  ropa(k, titulo) { const p = this.e.op[k] || {}, T = mundo.catalogo.persona; return [pregunta(titulo, deTabla(T[k], `persona.${k}`, { valor: p.tipo, cambia: (v) => this.prenda(k, { tipo: v }, k === 'arriba') })), p.tipo !== 'descalzo' && colores({ valor: p.color, cambia: (v) => this.prenda(k, { color: v }) })]; }

  persona() {
    const P = mundo.catalogo, { e } = this, tapa = () => ['vestido', 'tunica', 'kimono'].includes(e.op.arriba?.tipo);
    return [
      ['Cuerpo', () => [this.una('quien', '¿Quién es?'), this.una('edad', '¿Qué edad tiene?'), pregunta('¿De qué color es su piel?', colores({ valor: e.op.piel, paleta: Object.values(P.pieles), cambia: (v) => this.opcion('piel', v) })), this.una('cuerpo', '¿Cómo es su cuerpo?'), this.una('estatura', '¿Cómo es de alto?')]],
      ['Pelo', () => [this.una('peinado', '¿Qué peinado lleva?'), this.tinte('pelo', '¿De qué color?', { paleta: PELOS }), this.una('barba', '¿Tiene barba?')]],
      ['Cara', () => [this.una('mirada', 'Los ojos'), this.tinte('ojos', 'Color de los ojos', { propio: 'Negros' }), this.una('boca', 'La boca'), masCosas('Más de la cara', this.una('orejas', 'Las orejas'), pregunta('Detalles', h('div.fila', casilla('Pecas', e.op.pecas, (v) => this.opcion('pecas', v)), casilla('Mofletes', e.op.mofletes, (v) => this.opcion('mofletes', v)), casilla('Pestañas', e.op.pestanas, (v) => this.opcion('pestanas', v)))))]],
      ['Ropa', () => [...this.ropa('arriba', '¿Qué lleva arriba?'), pregunta('¿Con dibujo?', deTabla(P.persona.dibujo, 'persona.dibujo', { valor: e.op.arriba?.dibujo || 'liso', cambia: (v) => this.prenda('arriba', { dibujo: v }) })), pregunta('¿Algo en el pecho?', deTabla(P.persona.pecho, 'persona.pecho', { valor: e.op.pecho, cambia: (v) => { if (v !== 'texto') delete e.op.texto; else e.op.texto ||= 'A'; this.opcion('pecho', v, true); } }), e.op.pecho === 'texto' && h('input.campo.corto', { value: e.op.texto || '', maxlength: 4, 'aria-label': 'Qué pone', oninput: (x) => { if (x.target.value.trim()) this.opcion('texto', x.target.value.trim()); } })), !tapa() && this.ropa('abajo', '¿Y abajo?'), this.ropa('pies', '¿Y en los pies?')]],
      ['Cosas', () => this.cosas()], ['Final', () => this.final('ser')],
    ];
  }
  criatura() {
    const { e } = this, base = () => [this.una('cuerpo', '¿Qué forma tiene?'), this.tinte('color', '¿De qué color es?'), this.una('talla', '¿Y su tamaño?'), this.una('piel', '¿Cómo es su piel?'), this.una('dibujo', '¿Con dibujo?', { otra: true }), e.op.dibujo !== 'liso' && this.tinte('color2', 'Color del dibujo')];
    return [
      ['Cuerpo', base], ['Cabeza', () => [this.una('hocico', '¿Qué morro tiene?'), this.una('orejas', 'Las orejas'), this.una('cuantos', '¿Cuántos ojos?'), this.una('mirada', '¿Cómo mira?'), this.tinte('ojos', 'Color de los ojos', { propio: 'Negros' }), this.una('boca', 'La boca'), this.una('cuernos', '¿Tiene cuernos?')]],
      ['Extras', () => [this.una('cola', '¿Tiene cola?'), this.una('alas', '¿Tiene alas?'), this.una('lomo', '¿Algo en el lomo?'), masCosas('Más colores', this.tinte('panza', 'La barriga', { propio: 'El suyo' }), this.tinte('acento', 'Cresta, pinchos y aletas', { propio: 'El suyo' }), this.tinte('ala', 'Las alas', { propio: 'El suyo' }))]],
      ['Cosas', () => this.cosas()], ['Final', () => this.final('ser')],
    ];
  }
  cosas() {
    const { e } = this, uno = (sitio, titulo) => {
      const tono = h('div'), pintar = () => { const w = e.puesto[sitio]; vaciar(tono, w && colores({ valor: w.color, propio: 'Su color', cambia: (c) => { if (c) w.color = c; else delete w.color; this.cambia(); } })); }; pintar();
      return pregunta(titulo, elecciones([['', 'Nada'], ...hay(PUESTO[sitio]).map((id) => [id, nombreDe(id), dibujo(`cosa.${id}`)])], { valor: e.puesto[sitio]?.id || '', clase: 'fotos', cambia: (v) => { if (v) e.puesto[sitio] = { id: v }; else delete e.puesto[sitio]; pintar(); this.cambia(); } }), tono);
    };
    return [uno('cabeza', '¿Algo en la cabeza?'), uno('cara', '¿Y en la cara?'), uno('cuello', '¿En el cuello?'), uno('espalda', '¿Y en la espalda?'), pregunta('¿Qué lleva en la mano?', elecciones([['', 'Nada'], ...hay(MANO).map((id) => [id, nombreDe(id), dibujo(`cosa.${id}`)])], { valor: e.mano, clase: 'fotos', cambia: (v) => { e.mano = v; e.manos = v ? [{ id: v }] : []; this.cambia(); } }))];
  }
  final(tipo) {
    const { e } = this, imagen = !['sprite', 'modelo', 'pack'].includes(e.como); return [
      pregunta('¿Cómo lo quieres?', elecciones(COMO.filter(([v]) => tipo === 'ser' || v !== 'pack').map(([v, n]) => [v, n, dibujo(`como.${v}`)]), { valor: e.como, clase: 'fotos', cambia: (v) => this.pon('como', v, true) })), !['modelo', 'pack'].includes(e.como) && pregunta('¿Qué hace?', elecciones(HACE[tipo], { valor: e.hace, cambia: (v) => this.pon('hace', v) })),
      imagen && pregunta('¿Dónde está?', h('div.fila', this.sitio('Nada detrás'), e.lugar && this.menu('hora'), e.lugar && this.menu('clima'))), pregunta('¿Cómo se llama?', h('input.campo.corto', { value: e.nombre, maxlength: 40, placeholder: 'Si quieres', 'aria-label': 'Su nombre', oninput: (x) => { e.nombre = x.target.value; } }))];
  }
  sitio(vacio) { return lista('', mundo.catalogo.opciones.imagen.lugar, { nombre: 'Lugar', vacio, valor: this.e.lugar, cambia: (v) => this.pon('lugar', v, true) }).el; }
  menu(k) { return lista('', mundo.catalogo.opciones.imagen[k], { nombre: k === 'hora' ? 'Hora' : 'Tiempo', vacio: k === 'hora' ? 'A cualquier hora' : 'Con cualquier tiempo', valor: this.e[k], cambia: (v) => this.pon(k, v) }).el; }

  // ---- una cosa hecha con piezas
  cosa() { return [['Piezas', () => this.piezas()], ['Final', () => this.final('cosa')]]; }
  anadir(forma, avisa = true) { const l = this.e.piezas, suelo = l.length ? Math.max(...l.map((p) => p.y + p.alto / 2)) : 0, lado = l.length ? 0.45 : 0.9, alto = ['anillo', 'estrella', 'corazon', 'hoja'].includes(forma) ? lado : lado * 0.9; l.push({ forma, ancho: lado, alto, fondo: ['estrella', 'corazon', 'hoja'].includes(forma) ? lado * 0.25 : lado, x: 0, y: suelo + alto / 2, z: 0, giro: 0, vuelta: 0, inclina: 0, color: ['#ff8a2e', '#3f8fd8', '#ffd23f', '#5fbf55', '#ff7fae'][(l.length) % 5], acabado: '', espejo: false }); this.pieza = l.length - 1; if (avisa) { this.pinta(); this.cambia(); } }
  piezas() {
    const { e } = this, l = e.piezas, p = l[this.pieza ??= 0], poner = (k, otra) => (v) => { p[k] = v; if (otra) this.pinta(); this.cambia(); }, mando = (k, nombre, min, max, paso) => dial(nombre, { min, max, paso, valor: p[k], cambia: poner(k) });
    return [
      pregunta('Añade una pieza', elecciones(FORMAS.map(([v, n]) => [v, n, dibujo(`forma.${v}`)]), { valor: null, clase: 'fotos', cambia: (v) => { if (l.length < 40) this.anadir(v); else avisar('Con 40 piezas ya no me caben más.'); } })),
      l.length > 1 && pregunta('¿Cuál cambio?', elecciones(l.map((q, i) => [String(i), `${i + 1}. ${FORMAS.find((f) => f[0] === q.forma)[1]}`]), { valor: String(this.pieza), cambia: (v) => { this.pieza = Number(v); this.pinta(); } })),
      p && pregunta(`${FORMAS.find((f) => f[0] === p.forma)[1]} ${this.pieza + 1}`, colores({ valor: p.color, cambia: poner('color') }), elecciones(ACABADOS, { valor: p.acabado, cambia: poner('acabado') }), h('div.diales', mando('ancho', 'Ancho', 0.05, 2), mando('alto', 'Alto', 0.05, 2), !['cilindro', 'cono', 'gema'].includes(p.forma) && mando('fondo', 'Fondo', 0.05, 2), mando('x', 'Izquierda o derecha', -1.2, 1.2), mando('y', 'Abajo o arriba', 0, 2.4), mando('z', 'Detrás o delante', -1.2, 1.2), mando('giro', 'Tumbar', -180, 180, 5), mando('vuelta', 'Girar', -180, 180, 5), mando('inclina', 'Inclinar', -180, 180, 5)),
        h('div.fila', casilla('Repetir al otro lado', p.espejo, poner('espejo')), h('span.hueco'), boton({ texto: 'Duplicar', icono: 'copiar', onclick: () => { l.push({ ...copia(p), x: p.x + 0.2 }); this.pieza = l.length - 1; this.pinta(); this.cambia(); } }), l.length > 1 && boton({ texto: 'Quitar', icono: 'papelera', onclick: () => { l.splice(this.pieza, 1); this.pieza = Math.max(0, this.pieza - 1); this.pinta(); this.cambia(); } }))),
      pregunta('¿Tiene cara?', casilla('Ponle ojos y sonrisa', e.ojos, (v) => { e.ojos = v; this.cambia(); })),
    ];
  }
  /** De los mandos a la escultura que entiende el motor */
  escultura() {
    const { e } = this, r3 = (v) => Math.round(v * 1000) / 1000, estrella = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? 0.45 : 1; return [r3(Math.cos(t) * r * a), r3(Math.sin(t) * r * b)]; }), corazon = (a, b) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [r3((Math.sin(t) ** 3) * a), r3(((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * b)]; });
    const piezas = e.piezas.map((p) => { const { ancho: a, alto: b, fondo: f } = p, en = [r3(p.x), r3(p.y), r3(p.z)], abajo = [en[0], r3(p.y - b / 2), en[2]], o = { giro: [p.inclina, p.vuelta, p.giro], espejo: p.espejo && Math.abs(p.x) > 0.02, material: p.acabado ? (SOLO.has(p.acabado) ? p.acabado : { base: p.acabado, color: p.color }) : p.color }; switch (p.forma) {
      case 'caja': return { forma: 'caja', tam: [a, b, f], redondeo: Math.min(a, b, f) * 0.12, en, ...o }; case 'cilindro': return { forma: 'cilindro', radio: a / 2, alto: b, en, ...o }; case 'cono': return { forma: 'cono', radio: a / 2, alto: b, en: abajo, ...o }; case 'anillo': return { forma: 'anillo', radio: Math.max(a, b) / 2.5, grosor: Math.max(0.02, f * 0.14), en, ...o };
      case 'gema': return { forma: 'gema', radio: a / 2, alto: b, en, ...o }; case 'hoja': return { forma: 'hoja', largo: b, ancho: a, curva: 20, en: abajo, ...o }; case 'roca': return { forma: 'roca', tam: [a / 2, b / 2, f / 2], en, ...o }; case 'estrella': return { forma: 'silueta', contorno: estrella(5, a / 2, b / 2), fondo: f, bisel: Math.min(0.03, f * 0.3), en, ...o }; case 'corazon': return { forma: 'silueta', contorno: corazon(a / 2, b / 2), fondo: f, bisel: Math.min(0.03, f * 0.3), en, ...o }; default: return { forma: 'bola', tam: [a / 2, b / 2, f / 2], en, ...o }; } });
    const q = { nombre: e.nombre.trim() || 'Mi invento', piezas, vista: { giro: 24, picado: 12 } }; if (e.ojos) { const g = [...e.piezas].sort((a, b) => b.ancho * b.alto - a.ancho * a.alto)[0], k = Math.min(g.ancho, g.alto), z = g.z + (['cilindro', 'cono', 'gema'].includes(g.forma) ? g.ancho : g.fondo) / 2, y = g.y + k * 0.08, hondo = g.forma === 'caja' || g.forma === 'estrella' || g.forma === 'corazon' ? 0 : k * 0.06, m = k * 0.12; q.ojos = [{ en: [g.x + k * 0.17, y, z - hondo], radio: k * 0.075, estilo: 'grande' }, { en: [g.x - k * 0.17, y, z - hondo], radio: k * 0.075, estilo: 'grande' }].map((o) => ({ ...o, espejo: false })); q.lineas = [{ camino: [[g.x - m, y - k * 0.16, z - hondo * 0.6], [g.x - m * 0.4, y - k * 0.21, z - hondo * 0.3], [g.x + m * 0.4, y - k * 0.21, z - hondo * 0.3], [g.x + m, y - k * 0.16, z - hondo * 0.6]], grosor: k * 0.016, material: '#3a2a35' }]; } return q;
  }

  // ---- lugares, canciones y sonidos
  lugar() {
    const { e } = this, O = mundo.catalogo.opciones.imagen, quien = h('input.campo', { value: e.quien, maxlength: 200, placeholder: 'Un niño y un perro con gorra…', 'aria-label': 'Quién sale', oninput: () => { e.quien = quien.value.trim(); clearTimeout(this.pausa); this.pausa = setTimeout(() => this.leerGente(), 400); } });
    return [['Lugar', () => [pregunta('¿Dónde?', plegadas(Object.entries(O.lugar), LUGARES, 'lugares', { valor: e.lugar, clase: 'lugares', una: ([id, n]) => [id, n, lugar(id, 2 / 3)], cambia: (v) => this.pon('lugar', v) })), pregunta('¿Quién sale?', quien, this.gente = h('p.suave', 'Escríbelo, o déjalo vacío y sale solo el lugar.')), pregunta('¿A qué hora?', elecciones([['', 'La que mejor quede'], ...Object.entries(O.hora)], { valor: e.hora, cambia: (v) => this.pon('hora', v) })), pregunta('¿Qué tiempo hace?', elecciones([['', 'El de siempre'], ...Object.entries(O.clima)], { valor: e.clima, cambia: (v) => this.pon('clima', v) })), pregunta('¿Cómo lo pinto?', elecciones(COMO.map(([v, t]) => [v === 'sprite' ? 'pixel' : v, t, dibujo(`como.${v}`)]).filter(([v]) => v in O.estilo), { valor: e.pinta || 'render', clase: 'fotos', cambia: (v) => this.pon('pinta', v) }), casilla('Con movimiento', e.animada, (v) => this.pon('animada', v)))]]];
  }
  async leerGente() { const { e } = this, dicho = e.quien, di = (t) => { this.gente.textContent = t; }; if (!dicho) { e.gente = []; di('Escríbelo, o déjalo vacío y sale solo el lugar.'); this.cambia(); return; } try { const r = await api.mandar('api/crear', { texto: dicho, tipo: 'imagen', probar: true, azar: (this.azar ||= 1 + Math.floor(Math.random() * 999982)) }); if (dicho !== e.quien) return; if (r.respuesta) { e.gente = []; di(r.respuesta.texto); } else { e.gente = r.figuras; di(r.avisos.join(' ') || (r.figuras.length ? 'Entendido.' : 'Ahí no veo a nadie.')); } this.cambia(); } catch (x) { di(x.message); } }
  cancion() { const { e } = this, O = mundo.catalogo.opciones.musica; return [['Canción', () => [pregunta('¿De qué estilo?', plegadas(Object.entries(mundo.catalogo.musica), CANCIONES, 'estilos', { valor: e.cancion, clase: 'discos', una: ([id, n]) => [id, n, caratula(id, 2 / 3)], cambia: (v) => this.pon('cancion', v) })), pregunta('¿Cómo quieres que suene?', elecciones([['', 'Como le vaya mejor'], ...Object.entries(O.animo)], { valor: e.animo, cambia: (v) => this.pon('animo', v) })), pregunta('¿Cuánto dura?', elecciones([['15', '15 segundos'], ['30', '30 segundos'], ['60', '1 minuto'], ['120', '2 minutos']], { valor: e.segundos, cambia: (v) => this.pon('segundos', v) }), casilla('Que se repita sin cortes, para un juego', e.bucle, (v) => this.pon('bucle', v))), masCosas('Más opciones', lista('Instrumento principal', O.instrumento, { valor: e.instrumento || '', cambia: (v) => this.pon('instrumento', v) }).el)]]]; }
  sonido() {
    const { e } = this, todos = Object.entries(mundo.catalogo.efectos); return [['Sonido', () => { const caja = h('div'), busca = h('input.campo', { type: 'search', placeholder: 'Busca: moneda, láser, puerta…', 'aria-label': 'Buscar un sonido', oninput: () => pintar() }), pintar = () => { const q = plano(busca.value.trim()), l = todos.filter(([, n]) => plano(n).includes(q)); vaciar(caja, l.length ? elecciones(l, { valor: e.efecto, cambia: (v) => { this.pon('efecto', v); this.oir(); } }) : h('p.suave', `No tengo ningún sonido que se llame «${busca.value.trim()}».`)); }; pintar();
      return [pregunta('¿Qué suena?', h('p.suave', 'Pulsa uno para escucharlo.'), h('div.busca', glifo('buscar'), busca), caja), pregunta('¿Agudo o grave?', elecciones([['0.6', 'Más grave'], ['1', 'Normal'], ['1.5', 'Más agudo']], { valor: String(e.tono), cambia: (v) => { this.pon('tono', Number(v)); this.oir(); } })), pregunta('¿Corto o largo?', elecciones([['0.6', 'Más corto'], ['1', 'Normal'], ['1.7', 'Más largo']], { valor: String(e.largo), cambia: (v) => { this.pon('largo', Number(v)); this.oir(); } }))]; }]];
  }
  oir() { sonar('api/oir?' + new URLSearchParams({ efecto: this.e.efecto, tono: this.e.tono, largo: this.e.largo })); }

  // ---- lo elegido, listo para encargar
  figura() { const { e, que } = this; if (que === 'cosa') return this.escultura(); const op = Object.fromEntries(Object.entries(e.op).filter(([, v]) => v !== null && v !== undefined)); if (e.nombre.trim()) op.nombre = e.nombre.trim(); return { id: que, opciones: copia(op), ...(Object.keys(e.puesto).length ? { llevar: copia(Object.values(e.puesto)) } : {}), ...(e.manos?.length ? { sostener: copia(e.manos) } : {}), ...(e.cara ? { cara: e.cara } : {}) }; }
  pedido() {
    const { e, que } = this, lleno = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false)); if (que === 'cancion') return ['musica', lleno({ estilo: e.cancion, segundos: Number(e.segundos), animo: e.animo, bucle: e.bucle, instrumento: e.instrumento })]; if (que === 'sonido') return ['efecto', { efecto: e.efecto, tono: e.tono, largo: e.largo }];
    if (que === 'lugar') return ['imagen', lleno({ lugar: e.lugar, hora: e.hora, clima: e.clima, estilo: e.pinta || 'render', animada: e.animada, figuras: e.gente.length ? e.gente : null })]; const f = this.figura(), nombre = e.nombre.trim(); if (e.como === 'sprite') return ['sprite', lleno({ figura: f, animacion: e.hace, nombre })]; if (e.como === 'modelo' || e.como === 'pack') return [e.como, lleno({ figura: f, nombre })];
    return ['imagen', lleno({ figuras: [f], estilo: e.como, animacion: e.hace, animada: !!e.hace, lugar: e.lugar, hora: e.lugar && e.hora, clima: e.lugar && e.clima, nombre })];
  }
  /** Algo ha cambiado: se rehace la vista previa y la frase que cuenta lo que va a salir */
  cambia() { const [tipo, datos] = this.pedido(), { e, que } = this, turno = (this.turno = (this.turno || 0) + 1); if (que === 'cancion') this.muestra.cancion(e.cancion); else if (que === 'sonido') this.muestra.sonido(); else if (que === 'lugar') { if (e.gente.length) this.muestra.figura(e.gente, { donde: e.lugar }); else this.muestra.lugar(e.lugar); } else this.muestra.figura(this.figura(), { pixel: e.como === 'sprite' && this.n === this.pasos.length - 1, donde: tipo === 'imagen' ? e.lugar || null : null, respira: que !== 'cosa' });
    api.mandar('api/crear', { tipo, datos, probar: true }).then((r) => { if (turno !== this.turno) return; this.dicho.textContent = `${r.resumen}.`; this.manda.disabled = false; }).catch((x) => { if (turno !== this.turno) return; this.dicho.textContent = x.message; this.manda.disabled = x.estado === 422; }); }
  async crear() { this.manda.disabled = true; try { await this.barra.encargar(...this.pedido()); this.v.cerrar(); document.querySelector('#encargo').scrollIntoView({ block: 'nearest' }); } catch (x) { this.dicho.textContent = mayuscula(x.message); this.manda.disabled = false; } }
}
