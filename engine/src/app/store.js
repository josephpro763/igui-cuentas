// La galería: cada creación es una carpeta normal con sus archivos y una ficha igui.json.
import fs from 'node:fs';
import path from 'node:path';
import { slug, plain } from '../brain/text.js';
import { baseId, filtro } from './ficha.js';

const OK = /^[\p{L}\d][\p{L}\d_.-]{2,110}$/u;
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// En Windows el antivirus puede tener la carpeta cogida un instante: se insiste un poco
function insist(fn) { for (let i = 0; ; i++) try { return fn(); } catch (e) { if (i >= 12 || !['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes(e.code)) throw e; pause(25 + i * 20); } }

export class Store {
  constructor(home) { this.dir = home.creaciones; this.trash = home.papelera; this.cache = new Map(); fs.mkdirSync(this.dir, { recursive: true }); }

  /** Nombre de carpeta nuevo: fecha, hora y título. Dos creaciones nunca comparten segundo, así el orden de los nombres es siempre el de creación */
  newId(title, date = new Date()) { const base = baseId(title, fs.readdirSync(this.dir), date); let id = base; for (let n = 2; fs.existsSync(path.join(this.dir, id)) || fs.existsSync(path.join(this.dir, '.haciendo-' + id)); n++) id = `${base}-${n}`; return id; }

  /** Guarda de golpe: se escribe aparte y se cambia el nombre al final, así nadie ve carpetas a medias */
  save(id, card, files) {
    const tmp = path.join(this.dir, '.haciendo-' + id), end = path.join(this.dir, id); fs.mkdirSync(tmp, { recursive: true });
    try {
      for (const f of files) fs.writeFileSync(path.join(tmp, f.file), f.data);
      const full = { version: 1, id, ...card, archivos: files.map(({ data, ...f }) => ({ ...f, bytes: Buffer.byteLength(data) })) }; fs.writeFileSync(path.join(tmp, 'igui.json'), JSON.stringify(full, null, 1)); insist(() => fs.renameSync(tmp, end)); return full;
    } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw e; }
  }

  folder(id) { if (typeof id !== 'string' || !OK.test(id) || id.includes('..')) return null; const p = path.join(this.dir, id); return path.dirname(p) === this.dir ? p : null; }
  /** Ruta de un archivo, solo si figura en la ficha */
  file(id, name) { const c = this.read(id); return c && c.archivos.some((a) => a.file === name) ? path.join(this.folder(id), name) : null; }

  read(id) {
    const dir = this.folder(id); if (!dir) return null; const at = path.join(dir, 'igui.json'); let t; try { t = fs.statSync(at).mtimeMs; } catch { this.cache.delete(id); return null; }
    const old = this.cache.get(id); if (old && old.t === t) return old.card; try { const card = JSON.parse(fs.readFileSync(at, 'utf8')); if (!card || !Array.isArray(card.archivos) || !card.tipo) return null; card.id = id; this.cache.set(id, { t, card }); return card; } catch { return null; }
  }
  ids() { try { return fs.readdirSync(this.dir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name).sort().reverse(); } catch { return []; } }
  list({ tipo = null, buscar = '', favoritas = false, n = 60, antes = null } = {}) {
    const pasa = filtro({ tipo, buscar, favoritas }), out = []; let total = 0; for (const id of this.ids()) { const c = this.read(id); if (!c || !pasa(c)) continue; total++; if (antes && id >= antes) continue; if (out.length < n) out.push(c); } return { total, creaciones: out };
  }
  latest(tipo = null) { return this.list({ tipo, n: 1 }).creaciones[0] || null; }
  /** Busca por id exacto, trozo de id, título o «última» */
  find(ref) {
    if (!ref || /^([uú]ltim[ao]|last|latest)$/i.test(ref)) return this.latest(); const exact = this.read(ref); if (exact) return exact; const p = plain(ref), all = this.list({ n: 5000 }).creaciones; return all.find((c) => plain(c.titulo || '') === p) || all.find((c) => c.id.includes(slug(ref))) || all.find((c) => plain(c.titulo || '').includes(p)) || null;
  }
  update(id, patch) { const c = this.read(id); if (!c) return null; const next = { ...c, ...patch, id }, at = path.join(this.folder(id), 'igui.json'); fs.writeFileSync(at + '.tmp', JSON.stringify(next, null, 1)); insist(() => fs.renameSync(at + '.tmp', at)); this.cache.delete(id); return this.read(id); }

  /** Borrar es mandar a la papelera: se puede deshacer */
  remove(id) { const dir = this.folder(id); if (!dir || !this.read(id)) return false; fs.mkdirSync(this.trash, { recursive: true }); const to = path.join(this.trash, id); fs.rmSync(to, { recursive: true, force: true }); insist(() => fs.renameSync(dir, to)); this.cache.delete(id); return true; }
  restore(id) { const dir = this.folder(id), from = path.join(this.trash, id); if (!dir || !fs.existsSync(from) || fs.existsSync(dir)) return null; insist(() => fs.renameSync(from, dir)); return this.read(id); }

  /** Borra para siempre: solo se usa con lo que ya está en la papelera */
  purge(id) { const dir = this.folder(id); if (!dir || !this.read(id)) return false; insist(() => fs.rmSync(dir, { recursive: true, force: true })); this.cache.delete(id); return true; }

  /** Avisa de lo que cambia en la carpeta, lo haga quien lo haga: fn('nueva'|'cambio'|'borrada', id, ficha) */
  watch(fn) {
    let known = new Map(), timer = null, off = false; const look = () => { const now = new Map(); for (const id of this.ids()) { const c = this.read(id); if (c) now.set(id, this.cache.get(id).t); } return now; }; known = look();
    const check = () => { timer = null; if (off) return; const now = look(); for (const [id, t] of now) if (!known.has(id)) fn('nueva', id, this.read(id)); else if (known.get(id) !== t) fn('cambio', id, this.read(id)); for (const id of known.keys()) if (!now.has(id)) fn('borrada', id, null); known = now; };
    let w = null; try { w = fs.watch(this.dir, () => { if (!timer) timer = setTimeout(check, 90); }); w.on('error', () => {}); } catch { /* sin vigilancia, queda el repaso */ } const every = setInterval(check, 4000); every.unref?.(); return { check, close: () => { off = true; clearTimeout(timer); clearInterval(every); w?.close(); } };
  }
}
