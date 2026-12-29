// La casa de Igui dentro de una página: contesta a lo mismo que el servidor del ordenador, sin servidor.
// Las creaciones se guardan en este navegador (IndexedDB) y el trabajo lo hacen dos hilos: la mesa (rápida) y el taller.
import { brief, cambios, filtro, jobView, nombreDe } from '../app/ficha.js';

const TIPO = { png: 'image/png', gif: 'image/gif', wav: 'audio/wav', mid: 'audio/midi', glb: 'model/gltf-binary', json: 'application/json', txt: 'text/plain', obj: 'text/plain', mtl: 'text/plain', stl: 'model/stl', ttf: 'font/ttf', zip: 'application/zip' };
const ext = (f) => /\.([a-z0-9]+)$/i.exec(f)?.[1].toLowerCase() || '', PASAN = new Set(['png', 'gif', 'json', 'txt', 'ttf', 'zip', 'stl', '3mf', 'svg', 'csv']), clave = (id, file) => id + '/' + file;
const error = (m, estado = 422) => Object.assign(new Error(m), { estado }), NADIE = () => error('Esa creación ya no está', 404);
class Parado extends Error {}

/** Un hilo que hace encargos de uno en uno */
class Hilo {
  constructor() { this.n = 0; this.cola = []; this.ahora = null; this.despierta(); }
  despierta() {
    this.w = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' }); this.vivo = false; this.listo = new Promise((ok, no) => { this.si = ok; this.no = no; }); this.listo.catch(() => {});
    this.w.onmessage = ({ data: m }) => { if (m.despierto) { this.vivo = true; this.si(); this.sigue(); return; } const j = this.ahora; if (!j || j.n !== m.n) return; if (m.avance !== undefined) { j.avanza?.(m.avance); return; } this.ahora = null; if (m.error !== undefined) { if (m.pila) console.warn(m.pila); j.no(error(m.error)); } else j.ok({ ...m.listo, ...(m.datos ? { datos: m.datos } : {}) }); this.sigue(); };
    this.w.onerror = (e) => { const x = new Error(e.message || 'No he podido abrir el taller en este navegador'); this.no(x); const j = this.ahora; this.ahora = null; j?.no(x); if (!this.vivo) for (const q of this.cola.splice(0)) q.no(x); else this.sigue(); };
  }
  pide(m, { avanza, empieza } = {}) { const j = { n: ++this.n, m, avanza, empieza }; j.promesa = new Promise((ok, no) => { j.ok = ok; j.no = no; }); this.cola.push(j); this.sigue(); return j; }
  sigue() { if (this.ahora || !this.vivo || !this.cola.length) return; const j = this.ahora = this.cola.shift(); j.empieza?.(); this.w.postMessage({ ...j.m, n: j.n }); }
  para(j) { const i = this.cola.indexOf(j); if (i >= 0) this.cola.splice(i, 1); else if (this.ahora === j) { this.ahora = null; this.w.terminate(); this.despierta(); } else return false; j.no(new Parado('Encargo cancelado')); return true; }
}

/** El cajón del navegador. Si no deja guardar (modo privado…), todo dura mientras la página esté abierta */
class Cajon {
  static async abrir() {
    const c = new Cajon(); try { c.db = await new Promise((ok, no) => { const r = indexedDB.open('igui', 1); r.onupgradeneeded = () => { r.result.createObjectStore('fichas', { keyPath: 'id' }); r.result.createObjectStore('archivos'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('ocupado')); }); } catch { c.db = null; } return c;
  }
  todo() { if (!this.db) return { fichas: [], archivos: new Map() }; return new Promise((ok, no) => { const t = this.db.transaction(['fichas', 'archivos']), f = t.objectStore('fichas').getAll(), k = t.objectStore('archivos').getAllKeys(), a = t.objectStore('archivos').getAll(); t.oncomplete = () => ok({ fichas: f.result, archivos: new Map(k.result.map((x, i) => [x, a.result[i]])) }); t.onerror = () => no(t.error); }); }
  cambia(fn) { if (!this.db) return Promise.resolve(); return new Promise((ok, no) => { const t = this.db.transaction(['fichas', 'archivos'], 'readwrite'); fn(t.objectStore('fichas'), t.objectStore('archivos')); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error?.name === 'QuotaExceededError' ? new Error('No queda sitio en este navegador. Vacía la papelera o elimina alguna creación.') : t.error || new Error('No he podido guardarlo')); }); }
}

export async function abrir(alAvanzar = () => {}) {
  alAvanzar(0.1); const mesa = new Hilo(); let taller = null; const cajon = await Cajon.abrir(); let guardado; try { guardado = await cajon.todo(); } catch { cajon.db = null; guardado = { fichas: [], archivos: new Map() }; }
  const fichas = new Map(guardado.fichas.map((c) => [c.id, c])), blobs = guardado.archivos, urls = new Map(), porUrl = new Map(), trabajos = new Map(), sonidos = new Map(), voz = new EventTarget(); let seq = 0;
  alAvanzar(0.3); const catalogo = await (await fetch(new URL('../../catalogo.json', import.meta.url))).json(); alAvanzar(0.5); await mesa.listo; alAvanzar(1); navigator.storage?.persist?.().catch(() => {});
  const di = (tipo, dato) => voz.dispatchEvent(new CustomEvent(tipo, { detail: dato })), vivas = () => [...fichas.values()].filter((c) => !c.tirada).sort((a, b) => (a.id < b.id ? 1 : -1)), ficha = (id) => { const c = fichas.get(id); if (!c || c.tirada) throw NADIE(); return c; };
  const estado = () => ({ nombre: 'Igui', version: catalogo.version, pagina: true, guarda: !!cajon.db, creaciones: vivas().length, figuras: catalogo.figuras.length, trabajos: [...trabajos.values()].map(jobView), visitas: [] });
  const url = (id, file) => { const k = clave(id, file); let u = urls.get(k); if (!u && blobs.has(k)) { u = URL.createObjectURL(blobs.get(k)); urls.set(k, u); porUrl.set(u, k); } return u || ''; };
  const guarda = async (c, set) => { const n = { ...c, ...set }; await cajon.cambia((f) => f.put(n)); fichas.set(n.id, n); return n; };
  async function olvida(id) { const c = fichas.get(id), ks = c.archivos.map((f) => clave(id, f.file)); await cajon.cambia((f, a) => { f.delete(id); for (const k of ks) a.delete(k); }); fichas.delete(id); for (const k of ks) { blobs.delete(k); const u = urls.get(k); if (u) { URL.revokeObjectURL(u); urls.delete(k); porUrl.delete(u); } } }

  async function encargar(b) {
    const cerca = {}; for (const id of [b.previo, b.repetir]) if (id) cerca[id] = ficha(id); const p = await mesa.pide({ hacer: 'plan', pedido: b, fichas: cerca }).promesa; if (!p.plan) return p;
    const j = { n: ++seq, tipo: p.plan.tipo, titulo: p.plan.titulo || null, resumen: p.plan.resumen || '', texto: p.plan.texto || null, autor: 'tú', estado: 'cola', avance: 0, desde: Date.now(), ficha: null, error: null }, cuenta = () => di('trabajo', jobView(j)); trabajos.set(j.n, j); let latido = 0;
    taller ||= new Hilo(); j.hilo = taller.pide({ hacer: 'crear', plan: p.plan, ficha: p.ficha, get nombres() { return [...fichas.keys()]; } }, { empieza: () => { j.estado = 'haciendo'; cuenta(); }, avanza: (v) => { j.avance = v; if (Date.now() - latido > 90) { latido = Date.now(); cuenta(); } } });
    j.hilo.promesa.then(async ({ ficha: c, datos }) => {
      for (let base = c.id, n = 2; fichas.has(c.id); n++) c.id = `${base}-${n}`; const l = c.archivos.map((f, i) => [clave(c.id, f.file), new Blob([datos[i]], { type: TIPO[ext(f.file)] || 'application/octet-stream' })]); await cajon.cambia((f, a) => { f.put(c); for (const [k, x] of l) a.put(x, k); });
      for (const [k, x] of l) blobs.set(k, x); fichas.set(c.id, c); j.estado = 'listo'; j.avance = 1; j.ficha = c.id; j.titulo = c.titulo; di('nueva', brief(c)); cuenta();
    }).catch((e) => { j.estado = e instanceof Parado ? 'cancelado' : 'error'; j.error = e.message; cuenta(); }).finally(() => setTimeout(() => trabajos.delete(j.n), 60000)); cuenta(); return { trabajo: jobView(j), corregidas: p.corregidas, avisos: p.avisos };
  }

  async function pedir(metodo, dir, b = {}) {
    const [ruta, resto = ''] = dir.split('?'), q = new URLSearchParams(resto), t = ruta.split('/').map(decodeURIComponent), a = metodo + ' ' + t.slice(0, 2).join('/'), id = t[2];
    switch (a) {
      case 'GET api/estado': return estado();
      case 'GET api/catalogo': return catalogo;
      case 'POST api/crear': return encargar(b);
      case 'POST api/detalles': return mesa.pide({ hacer: 'detalles', figura: b.figura }).promesa;
      case 'POST api/trabajos': { const j = trabajos.get(Number(id)); return { cancelado: !!j && ['cola', 'haciendo'].includes(j.estado) && taller.para(j.hilo) }; }
      case 'GET api/papelera': return { creaciones: [...fichas.values()].filter((c) => c.tirada).sort((x, y) => (x.id < y.id ? 1 : -1)).map(brief) };
      case 'DELETE api/papelera': { const l = [...fichas.values()].filter((c) => c.tirada && (!id || c.id === id)); if (id && !l.length) throw error('No está en la papelera', 404); for (const c of l) await olvida(c.id); di('papelera', {}); return { borradas: l.length }; }
      case 'GET api/creaciones': {
        if (id) { const c = ficha(id), papa = c.padre && fichas.get(c.padre); return { ...c, de: papa && !papa.tirada ? brief(papa) : null, hijas: vivas().filter((x) => x.padre === id).map(brief) }; }
        const pasa = filtro({ tipo: q.get('tipo'), buscar: q.get('buscar'), favoritas: q.get('favoritas') === '1' }), l = vivas().filter(pasa), antes = q.get('antes'); return { total: l.length, creaciones: l.filter((c) => !antes || c.id < antes).slice(0, Math.min(200, Math.max(1, parseInt(q.get('n'), 10) || 48))).map(brief) };
      }
      case 'POST api/creaciones': { const c = fichas.get(id); if (t[3] !== 'restaurar' || !c?.tirada) throw error('No está en la papelera', 404); const n = await guarda(c, { tirada: false }); di('nueva', brief(n)); return brief(n); }
      case 'PATCH api/creaciones': { const n = await guarda(ficha(id), cambios(b)); di('cambio', brief(n)); return brief(n); }
      case 'DELETE api/creaciones': { await guarda(ficha(id), { tirada: true }); di('borrada', { id }); return { borrada: true }; }
      default: if (metodo === 'GET' && !ruta.startsWith('api/')) { const r = await fetch(dir); if (!r.ok) throw error('No está', 404); return r.json(); } throw error('Eso solo se puede hacer con Igui instalado en el ordenador', 404);
    }
  }

  /** Descargar: en claude.ai hay que pedirlo; en cualquier otra web vale un enlace */
  async function bajar(id, file) {
    const c = ficha(id), l = c.archivos.filter((f) => (file ? f.file === file : !f.hidden)); if (!l.length) throw error('Ese archivo no es de esta creación', 404); const aqui = !!window.claude?.use, solo = file && (!aqui || PASAN.has(ext(file)));
    let blob, nombre; if (solo) { blob = blobs.get(clave(id, file)); nombre = nombreDe(c, file); } else { const archivos = await Promise.all(l.map(async (f) => ({ name: f.file, data: await blobs.get(clave(id, f.file)).arrayBuffer() }))); blob = new Blob([(await mesa.pide({ hacer: 'zip', archivos }).promesa).datos], { type: TIPO.zip }); nombre = nombreDe(c, file || 'todo').replace(/\.[a-z0-9]+$/i, '') + '.zip'; }
    if (!aqui) { const u = URL.createObjectURL(blob), e = document.createElement('a'); e.href = u; e.download = nombre; document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return; }
    const d = await window.claude.use('downloads').catch(() => null); if (!d) throw new Error('Para descargar, abre esta página con tu cuenta de Claude. Las imágenes también se guardan con el botón derecho.'); try { await d.save({ filename: nombre, data: blob }); } catch (e) { if (e?.code !== 'declined') throw new Error(e?.code === 'rate_limited' ? 'Espera un momento antes de descargar otra vez.' : 'No he podido descargarlo'); }
  }

  return {
    pedir, url, bajar, eventos() { setTimeout(() => di('hola', estado()), 0); return voz; },
    async leer(u) { const k = porUrl.get(u); if (!k) throw new Error('No encuentro ese archivo'); return blobs.get(k).arrayBuffer(); },
    async boceto(p) { return mesa.pide({ px: 64, ...p, hacer: 'boceto' }).promesa; },
    async oir(dir) { let u = sonidos.get(dir); if (!u) { const q = new URLSearchParams(dir.split('?')[1]), r = await mesa.pide({ hacer: 'sonido', ...Object.fromEntries(q) }).promesa; u = URL.createObjectURL(new Blob([r.datos], { type: TIPO.wav })); sonidos.set(dir, u); if (sonidos.size > 60) { const [k, v] = sonidos.entries().next().value; URL.revokeObjectURL(v); sonidos.delete(k); } } return u; },
  };
}
