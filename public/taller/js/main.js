// Arranque: monta el taller, el panel de crear y lo que hay debajo, y lo mantiene al día.
import { mundo, api, conectar, enPagina, cargarArte, cargarCatalogo, escuchar, oir, decir } from './api.js';
import { $, h, vaciar, boton, avisar, fallo, guardar } from './dom.js';
import { Sala } from './room.js';
import { Barra } from './crear.js';
import { Creaciones, Papelera } from './gallery.js';
import { abrirMesa, cerrarMesa } from './detail.js';
import { Ajustes, Conexion } from './mas.js';
import { avisoNovedad } from './novedades.js';

const HOJAS = { creaciones: ['Mis creaciones', Creaciones], ajustes: ['Ajustes', Ajustes], papelera: ['Papelera', Papelera], claude: ['Conectar con Claude', Conexion] };
let sala, barra, actual = null, detalle = '', vista = null;

function tema(nuevo = document.documentElement.dataset.tema === 'noche' ? 'dia' : 'noche') { document.documentElement.dataset.tema = nuevo; guardar('tema', nuevo); luces(); decir('tema', nuevo); }
function luces() { const noche = document.documentElement.dataset.tema === 'noche'; vaciar($('.luces'), boton({ icono: noche ? 'sol' : 'luna', titulo: noche ? 'Encender la luz' : 'Apagar la luz', clase: 'enlace', onclick: () => tema() }), boton({ icono: 'ajustes', titulo: 'Ajustes', clase: 'enlace', onclick: () => { location.hash = '#ajustes'; bajar(); } })); }
const bajar = () => $('#hoja').scrollIntoView({ block: 'start' });

/** #creaciones · #creaciones/favoritas · #ajustes · #papelera · #ver/<id> */
function ir() {
  const [donde = '', ...resto] = decodeURIComponent(location.hash.slice(1)).split('/'), dato = resto.join('/'); if (donde === 'ver' && dato) { if (!actual) mostrar('creaciones'); abrirMesa(dato, { barra, volver: () => { if (location.hash.startsWith('#ver/')) location.hash = '#' + actual + (detalle ? '/' + detalle : ''); } }); return; } cerrarMesa(); mostrar(HOJAS[donde] ? donde : 'creaciones', dato);
}
function mostrar(id, dato = '') { if (id === actual && dato === detalle) return; vista?.cerrar?.(); actual = id; detalle = dato; const hoja = $('#hoja'), [nombre, Clase] = HOJAS[id]; hoja.replaceChildren(); hoja.setAttribute('aria-label', nombre); vista = new Clase(hoja, { barra, dato, tema }); document.title = id === 'creaciones' ? 'Igui' : `${nombre} · Igui`; }

/** Se ha pulsado un mueble o un cuadro del taller */
function elegir(puesto, tipo) { if (puesto.startsWith('cuadro:')) { location.hash = `#ver/${puesto.slice(7)}`; return; } if (puesto === 'cofre') { barra.paso(); return; } if (tipo) { barra.elige(tipo); return; } location.hash = { puerta: '#claude', vitrina: '#creaciones/favoritas' }[puesto] || '#creaciones'; bajar(); }

/** Lo que cuelga de las paredes: tus favoritas y lo último que has hecho */
async function decorar() { const [v, u] = await Promise.all(['api/creaciones?favoritas=1&n=4', 'api/creaciones?n=4'].map((x) => api.ver(x).then((r) => r.creaciones, () => []))), l = []; for (const c of [...v, ...u]) if (l.length < 4 && !l.some((x) => x.id === c.id)) l.push(c); sala.colgar(l); }

async function arrancar() {
  const cargando = $('#cargando'); await conectar((v) => { cargando.style.setProperty('--v', v); });
  await Promise.all([cargarArte(), cargarCatalogo(), api.ver('api/estado').then((e) => { mundo.estado = e; for (const j of e.trabajos) mundo.trabajos.set(j.n, j); }), document.fonts.load('20px "Igui Pixel"')]);
  cargando.remove(); sala = new Sala($('#sala'), { alElegir: elegir, alTema: () => tema() }); barra = new Barra($('#encargo'), $('#tickets')); luces(); avisoNovedad($('#sala'), mundo.estado.version); vaciar($('#pie'), enPagina ? 'Igui trabaja dentro de tu navegador: lo que escribes y lo que creas se queda en este dispositivo.' : 'Igui trabaja en este ordenador, sin internet. Lo que creas es tuyo.');
  oir('trabajo', (j) => sala.trabajo(j)); oir('nueva', (c) => { sala.nueva(c).then(decorar); }); for (const s of ['borrada', 'cambio']) oir(s, decorar); oir('visitas', (v) => sala.visita(v)); oir('suena', (si) => sala.suena(si)); oir('fallo', fallo); oir('hola', (d) => { sala.visita(d.visitas); for (const j of d.trabajos) sala.trabajo(j); });
  let perdido = null; oir('conexion', (si) => { if (si) { perdido?.(); if (perdido) avisar('Igui ha vuelto.'); perdido = null; } else setTimeout(() => { if (!mundo.conectado && !perdido) perdido = avisar('Igui está dormido. Ábrelo con «Igui.cmd» y esta página volverá sola.', { tipo: 'mal', segundos: 86400 }); }, 2500); });
  sala.visita(mundo.estado.visitas); for (const j of mundo.trabajos.values()) sala.trabajo(j); decorar(); addEventListener('hashchange', ir); ir(); escuchar();
  addEventListener('keydown', (e) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); $('#texto').focus(); } }); window.igui = { sala, barra, mundo };
}
arrancar().catch((e) => { console.error(e); $('#cargando')?.remove(); fallo(e); });
