// La conversación con el taller: peticiones, avisos en directo y lo que la página recuerda.
// En el ordenador contesta el servidor de Igui; en la página publicada, el motor va dentro (motor/pagina/casa.js).

export const arte = {}; // qué hay en cada lámina de arte (se rellena al arrancar)
export const mundo = { estado: null, catalogo: null, trabajos: new Map(), figuras: new Map(), conectado: false };
const bus = new EventTarget();
export const oir = (tipo, fn) => { const f = (e) => fn(e.detail); bus.addEventListener(tipo, f); return () => bus.removeEventListener(tipo, f); };
export const decir = (tipo, dato) => bus.dispatchEvent(new CustomEvent(tipo, { detail: dato }));

let casa = null; export const enPagina = document.documentElement.dataset.igui === 'pagina';
/** Antes que nada: en la página publicada se abre el taller de dentro */
export async function conectar(alAvanzar) { if (enPagina) casa = await (await import('../motor/pagina/casa.js')).abrir(alAvanzar); }

async function pedir(metodo, url, cuerpo) {
  if (casa) return casa.pedir(metodo, url, cuerpo);
  let r; try { r = await fetch(url, { method: metodo, headers: cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }); } catch { throw new Error('Igui está dormido. Ábrelo otra vez con «Igui.cmd».'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || 'No he podido hacerlo'); e.estado = r.status; throw e; } return d;
}
export const api = { ver: (u) => pedir('GET', u), mandar: (u, b = {}) => pedir('POST', u, b), cambiar: (u, b) => pedir('PATCH', u, b), quitar: (u) => pedir('DELETE', u) };
export const archivo = (id, file) => (casa ? casa.url(id, file) : `archivos/${encodeURIComponent(id)}/${encodeURIComponent(file)}`);
/** El contenido de un archivo del taller, y un sonido listo para tocar */
export const leerArchivo = async (url) => { if (casa) return casa.leer(url); const r = await fetch(url); if (!r.ok) throw new Error('No encuentro ese archivo'); return r.arrayBuffer(); };
export const sonidoDe = async (url) => (casa && url.startsWith('api/') ? casa.oir(url) : url);
/** Un vistazo a una figura: { datos, vista } */
export async function boceto(pide) { if (casa) return casa.boceto(pide); const r = await fetch('api/boceto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pide) }); if (!r.ok) throw new Error('No me sale el boceto'); return { datos: await r.arrayBuffer(), vista: r.headers.get('X-Vista')?.split(',').map(Number) }; }
/** Lo que necesita un enlace para descargar un archivo, o la creación entera si no se dice cuál */
export const paraBajar = (id, file = null) => (casa ? { href: '#', role: 'button', onclick: (e) => { e.preventDefault(); casa.bajar(id, file).catch((x) => decir('fallo', x)); } } : { href: file ? `${archivo(id, file)}?descargar=1` : `api/creaciones/${id}/zip`, download: '' });

export async function cargarCatalogo() { const c = await api.ver('api/catalogo'); mundo.catalogo = c; mundo.figuras = new Map(c.figuras.map((f) => [f.id, f])); decir('catalogo', c); return c; }
export async function cargarArte() {
  const j = await api.ver('arte/arte.json'); Object.assign(arte, j); arte.imagen = await foto('arte/' + j.taller.archivo); arte.vistasImagen = await foto('arte/' + j.vistas.archivo); arte.taller.medida = [arte.imagen.width, arte.imagen.height]; return arte;
}
export const foto = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No he podido cargar ' + url)); i.src = url; });

/** Avisos en directo del taller; si se corta, el navegador vuelve a intentarlo solo */
export function escuchar() {
  const s = casa ? casa.eventos() : new EventSource('api/eventos'), llega = (tipo, fn) => s.addEventListener(tipo, (e) => { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.detail; fn?.(d); decir(tipo, d); });
  llega('hola', (d) => { mundo.estado = d; mundo.trabajos = new Map(d.trabajos.map((j) => [j.n, j])); mundo.conectado = true; decir('conexion', true); });
  llega('trabajo', (j) => { mundo.trabajos.set(j.n, j); if (!['cola', 'haciendo'].includes(j.estado)) setTimeout(() => mundo.trabajos.delete(j.n), 60000); });
  llega('nueva', () => { if (mundo.estado) mundo.estado.creaciones++; }); llega('borrada', () => { if (mundo.estado) mundo.estado.creaciones--; }); llega('cambio'); llega('papelera'); llega('visitas', (v) => { if (mundo.estado) mundo.estado.visitas = v; });

  s.onerror = () => { if (mundo.conectado) { mundo.conectado = false; decir('conexion', false); } }; return s;
}

/** Encarga algo: { texto, previo, tipo, opciones } | { tipo, datos } | { repetir, version, semilla } */
export const crear = (pedido) => api.mandar('api/crear', pedido);
