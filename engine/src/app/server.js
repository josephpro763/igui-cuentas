// El servidor del estudio. Solo escucha en este equipo: nada sale a internet ni entra desde fuera.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { ESTUDIO, PUERTO, RAIZ, VERSION } from './home.js';
import { CREAN, Lesson, brief, cambios, jobView, planDe, respuestaDe, vistazo } from './pedido.js';
import { detalles, sonido } from './vistazo.js';
import { nombreDe } from './ficha.js';
import { Session } from './mcp.js';
import { Cuentas, FalloCuenta } from './cuentas.js';
import { watchVisitors } from './activity.js';
import { catalogue } from './labels.js';
import { catalog } from '../library/catalog.js';
import { slug } from '../brain/text.js';
import { writeZIP } from '../core/zip.js';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.gif': 'image/gif', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.mid': 'audio/midi', '.glb': 'model/gltf-binary', '.obj': 'text/plain; charset=utf-8', '.mtl': 'text/plain; charset=utf-8', '.stl': 'model/stl', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4' };
const CSP = "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", MAX = 4 * 1024 * 1024;
class Http extends Error { constructor(status, m) { super(m); this.status = status; } }
const no = (status, m) => { throw new Http(status, m); };

/** Arranca el estudio. `ocioso`: minutos sin nadie mirando tras los que se apaga solo (0 = nunca) */
export async function serve({ igui, port = PUERTO, ocioso = 0, abrirCarpeta = openFolder } = {}) {
  const clients = new Set(), sessions = new Map(), streams = new Map(), sounds = new Map(), sketches = new Map(), beat = new Map(); let visits = [], own = new Set(), quiet = Date.now();
  const cuentas = new Cuentas(igui.home.datos); // cuentas con contraseña (hash scrypt), guardadas en datos/cuentas.json
  const galleta = (req, n) => { const m = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; };
  const ponGalleta = (token) => ({ 'Set-Cookie': `igui_sesion=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token ? 2592000 : 0}` });
  const quienEntra = (req) => cuentas.quien(galleta(req, 'igui_sesion'));
  const say = (type, data) => { const m = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) c.write(m); };

  // ---- lo que pasa en el taller se cuenta a todas las páginas abiertas
  const onJob = (j) => { quiet = Date.now(); if (j.estado === 'haciendo' && j.avance > 0) { if (quiet - (beat.get(j.n) || 0) < 90) return; beat.set(j.n, quiet); } else if (!['cola', 'haciendo'].includes(j.estado)) beat.delete(j.n); say('trabajo', j); };
  igui.on('trabajo', onJob);
  const gallery = igui.store.watch((what, id, card) => say(what, card ? brief(card) : { id })), people = watchVisitors(igui.home, (list) => { visits = list; say('visitas', guests()); });

  const guests = () => [...visits, ...[...sessions.values()].filter((s) => s.autor).map((s) => ({ autor: s.autor, desde: s.since, via: 'http', trabajos: [] }))];
  const ping = setInterval(() => { for (const c of clients) c.write(': sigo aquí\n\n'); for (const [id, s] of sessions) if (Date.now() - s.used > 36e5) sessions.delete(id); if (ocioso && !clients.size && !igui.trabajos().some((j) => ['cola', 'haciendo'].includes(j.estado)) && Date.now() - quiet > ocioso * 6e4) close(); }, 20000); ping.unref?.();

  // ---- respuestas
  const head = (res, status, h) => { res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', ...h }); };
  const json = (res, data, status = 200, h = {}) => { const b = Buffer.from(JSON.stringify(data)); head(res, status, { 'Content-Type': MIME['.json'], 'Content-Length': b.length, 'Cache-Control': 'no-store', ...h }); res.end(b); };
  const bytes = (req, res, b, type, h = {}) => { head(res, 200, { 'Content-Type': type, 'Content-Length': b.length, 'Cache-Control': 'no-store', ...h }); res.end(req.method === 'HEAD' ? undefined : b); };
  function file(req, res, at, { name = null } = {}) {
    let st; try { st = fs.statSync(at); } catch { no(404, 'No está'); } if (!st.isFile()) no(404, 'No está'); const type = MIME[path.extname(at).toLowerCase()] || 'application/octet-stream', tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
    const h = { 'Content-Type': type, ETag: tag, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes', ...(type.startsWith('text/html') ? { 'Content-Security-Policy': CSP } : {}), ...(name ? { 'Content-Disposition': `attachment; filename="${slug(path.parse(name).name)}${path.extname(name)}"; filename*=UTF-8''${encodeURIComponent(name)}` } : {}) };
    if (req.headers['if-none-match'] === tag) { head(res, 304, h); res.end(); return; } let from = 0, to = st.size - 1, status = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (r && (r[1] || r[2])) { if (r[1]) { from = +r[1]; if (r[2]) to = Math.min(to, +r[2]); } else from = Math.max(0, st.size - +r[2]); if (from > to) { head(res, 416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return; } status = 206; h['Content-Range'] = `bytes ${from}-${to}/${st.size}`; }
    h['Content-Length'] = Math.max(0, to - from + 1); head(res, status, h); if (req.method === 'HEAD' || !st.size) { res.end(); return; } const s = fs.createReadStream(at, { start: from, end: to }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  }
  const body = (req) => new Promise((ok, bad) => { let n = 0; const all = []; req.on('data', (d) => { n += d.length; if (n > MAX) { bad(new Http(413, 'Es demasiado grande')); req.pause(); } else all.push(d); }).on('end', () => { const t = Buffer.concat(all).toString('utf8'); if (!t.trim()) return ok({}); try { ok(JSON.parse(t)); } catch { bad(new Http(400, 'Eso no es JSON')); } }).on('error', bad); });
  const card = (id) => igui.ficha(id) || no(404, 'Esa creación ya no está'), shown = (store) => store.ids().map((id) => store.read(id)).filter(Boolean).map(brief);

  // ---- encargos
  function order(b) {
    const plan = planDe(b, card); if (!CREAN.has(plan.tipo)) return respuestaDe(plan); if (b.probar) return vistazo(plan); // solo quiere saber qué saldría
    const job = igui.encolar(plan, { autor: 'tú' }); return { trabajo: jobView(job), corregidas: plan.corregidas || [], avisos: plan.avisos || [] };
  }
  function sound(q) { const o = Object.fromEntries(['efecto', 'semilla', 'tono', 'largo'].map((k) => [k, q.get(k)])), key = JSON.stringify(o); let w = sounds.get(key); if (!w) { w = sonido(o) || no(404, 'No conozco ese sonido'); sounds.set(key, w); if (sounds.size > 60) sounds.delete(sounds.keys().next().value); } return w; }
  async function sketch(q) { const px = q.get('px') === '96' ? 96 : 64; let figura; try { figura = JSON.parse(q.get('figura') || ''); } catch { no(400, 'No entiendo esa figura'); } return (await draft(figura, px)).datos; }
  async function draft(figura, px, modo = 'png') { const key = modo + px + JSON.stringify(figura); let b = sketches.get(key); if (!b) { b = await igui.boceto(figura, px, modo); sketches.set(key, b); if (sketches.size > 60) sketches.delete(sketches.keys().next().value); } return b; }
  const state = () => ({ nombre: 'Igui', version: VERSION, carpeta: igui.home.creaciones, creaciones: igui.store.ids().length, figuras: catalog.size, trabajos: igui.trabajos(), visitas: guests(), mcp: { http: `http://127.0.0.1:${where()}/mcp`, programa: 'node', archivo: path.join(RAIZ, 'src', 'app', 'mcp-stdio.js') } });

  // ---- MCP por HTTP (Streamable HTTP)
  async function mcp(req, res) {
    const sid = req.headers['mcp-session-id']; if (req.method === 'DELETE') { sessions.delete(sid); head(res, 204, {}); res.end(); return; } if (req.method !== 'POST') { head(res, 405, { Allow: 'POST, DELETE' }); res.end(); return; }
    let m; try { m = await body(req); } catch (e) { json(res, { jsonrpc: '2.0', id: null, error: { code: -32700, message: e.message } }, e.status || 400); return; }
    const all = Array.isArray(m) ? m : [m], hello = all.some((x) => x?.method === 'initialize'); let s = sessions.get(sid), id = sid; if (sid && !s && !hello) { json(res, { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Esa sesión ya terminó' } }, 404); return; }
    if (!s) { s = new Session(igui, (n) => streams.get(n.params?.progressToken)?.write(`event: message\ndata: ${JSON.stringify(n)}\n\n`), { url: `http://127.0.0.1:${where()}/`, onHello: () => setTimeout(() => say('visitas', guests()), 0) }); s.since = Date.now(); s.autor = null; if (hello) { id = crypto.randomUUID(); sessions.set(id, s); if (sessions.size > 60) sessions.delete(sessions.keys().next().value); } else s.autor = 'Claude'; } s.used = Date.now();
    const h = hello ? { 'Mcp-Session-Id': id } : {}, tokens = all.map((x) => x?.params?._meta?.progressToken).filter((t) => t !== undefined), live = tokens.length > 0 && /text\/event-stream/.test(req.headers.accept || '');
    if (live) { head(res, 200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', ...h }); res.flushHeaders(); for (const t of tokens) streams.set(t, res); } res.on('close', () => { if (!res.writableFinished) for (const x of all) if (x?.id !== undefined) s.running.get(x.id)?.abort(); });
    const r = await s.handle(m); for (const t of tokens) streams.delete(t); if (res.destroyed) return; if (live) { if (r) res.write(`event: message\ndata: ${JSON.stringify(r)}\n\n`); res.end(); } else if (r) json(res, r, 200, h); else { head(res, 202, h); res.end(); }
  }

  // ---- rutas
  async function route(req, res) {
    const url = new URL(req.url, 'http://igui'), p = decodeURIComponent(url.pathname), q = url.searchParams, M = req.method, is = (m, re) => (M === m || (m === 'GET' && M === 'HEAD') ? re.exec(p) : null); let m;
    if (p === '/mcp') return mcp(req, res);
    if (is('GET', /^\/api\/eventos$/)) { head(res, 200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' }); res.write(`retry: 1500\nevent: hola\ndata: ${JSON.stringify(state())}\n\n`); clients.add(res); res.on('close', () => { clients.delete(res); quiet = Date.now(); }); return undefined; }
    if (is('GET', /^\/api\/estado$/)) return json(res, state());
    if (is('GET', /^\/api\/cuenta\/yo$/)) return json(res, { usuario: quienEntra(req) });
    if (is('POST', /^\/api\/cuenta\/registro$/)) { const b = await body(req), s = cuentas.registra(b.nombre, b.contra); return json(res, { usuario: s.usuario }, 200, ponGalleta(s.token)); }
    if (is('POST', /^\/api\/cuenta\/entrar$/)) { const b = await body(req), s = cuentas.entra(b.nombre, b.contra); return json(res, { usuario: s.usuario }, 200, ponGalleta(s.token)); }
    if (is('POST', /^\/api\/cuenta\/salir$/)) { const t = galleta(req, 'igui_sesion'); if (t) cuentas.sale(t); return json(res, { adios: true }, 200, ponGalleta('')); }
    if (is('GET', /^\/api\/catalogo$/)) return json(res, catalogue());
    if (is('POST', /^\/api\/crear$/)) return json(res, order(await body(req)));
    if ((m = is('POST', /^\/api\/trabajos\/(\d+)\/cancelar$/))) return json(res, { cancelado: igui.cancelar(m[1]) });
    if (is('GET', /^\/api\/creaciones$/)) { const r = igui.store.list({ tipo: q.get('tipo') || null, buscar: q.get('buscar') || '', favoritas: q.get('favoritas') === '1', antes: q.get('antes') || null, n: Math.min(200, Math.max(1, parseInt(q.get('n'), 10) || 48)) }); return json(res, { total: r.total, creaciones: r.creaciones.map(brief) }); }
    if ((m = is('GET', /^\/api\/creaciones\/([^/]+)\/zip$/))) { const c = card(m[1]), b = writeZIP(c.archivos.filter((f) => !f.hidden).map((f) => ({ name: f.file, data: fs.readFileSync(igui.store.file(c.id, f.file)) }))); return bytes(req, res, b, 'application/zip', { 'Content-Disposition': `attachment; filename="${slug(c.titulo)}.zip"` }); }
    if ((m = is('POST', /^\/api\/creaciones\/([^/]+)\/restaurar$/))) { return json(res, brief(igui.store.restore(m[1]) || no(404, 'No está en la papelera'))); }
    if (is('GET', /^\/api\/papelera$/)) return json(res, { creaciones: shown(igui.papelera) });
    if ((m = is('DELETE', /^\/api\/papelera(?:\/([^/]+))?$/))) { const n = (m[1] ? [m[1]] : igui.papelera.ids()).filter((id) => igui.papelera.purge(id)).length; if (m[1] && !n) no(404, 'No está en la papelera'); say('papelera', {}); return json(res, { borradas: n }); }
    if (is('GET', /^\/api\/boceto$/)) return bytes(req, res, await sketch(q), 'image/png');
    if (is('POST', /^\/api\/boceto$/)) { const b = await body(req), glb = b.modo === 'glb', r = await draft(b.figura ?? no(400, 'Falta la figura'), b.px === 96 ? 96 : 64, glb ? 'glb' : 'png'); return bytes(req, res, r.datos, glb ? MIME['.glb'] : 'image/png', r.vista ? { 'X-Vista': r.vista.join(',') } : {}); } // las figuras hechas pieza a pieza no caben en una dirección
    if (is('POST', /^\/api\/detalles$/)) { const b = await body(req); return json(res, detalles(b.figura ?? no(400, 'Falta la figura'))); } // con «azar», una persona o criatura inventada
    if ((m = is('GET', /^\/api\/creaciones\/([^/]+)$/))) { const c = card(m[1]), kids = igui.store.list({ n: 5000 }).creaciones.filter((x) => x.padre === c.id).map(brief), dad = c.padre && igui.ficha(c.padre); return json(res, { ...c, de: dad ? brief(dad) : null, hijas: kids }); }
    if ((m = is('PATCH', /^\/api\/creaciones\/([^/]+)$/))) { const b = await body(req), c = card(m[1]); return json(res, brief(igui.store.update(c.id, cambios(b)))); }
    if ((m = is('DELETE', /^\/api\/creaciones\/([^/]+)$/))) { return json(res, { borrada: igui.store.remove(card(m[1]).id) }); } // va a la papelera
    if ((m = is('GET', /^\/archivos\/([^/]+)\/([^/]+)$/))) { const old = !igui.ficha(m[1]) && igui.papelera.read(m[1]), c = old || card(m[1]), at = (old ? igui.papelera : igui.store).file(c.id, m[2]) || no(404, 'Ese archivo no es de esta creación'); return file(req, res, at, { name: q.has('descargar') ? nombreDe(c, m[2]) : null }); }
    if ((m = is('GET', /^\/miniaturas\/([\w]+)\.png$/))) { if (!catalog.has(m[1])) no(404, 'No conozco esa figura'); return file(req, res, await igui.miniatura(m[1], q.get('px') === '96' ? 96 : 32)); }
    if (is('GET', /^\/api\/oir$/)) return bytes(req, res, sound(q), 'audio/wav');
    if (is('POST', /^\/api\/carpeta$/)) { const { id } = await body(req), dir = id ? igui.store.folder(card(id).id) : igui.home.creaciones; abrirCarpeta(dir); return json(res, { carpeta: dir }); }
    if (is('POST', /^\/api\/apagar$/)) { json(res, { adios: true }); setTimeout(close, 120); return undefined; }
    if (p.startsWith('/api/')) no(404, 'No sé hacer eso');
    if (is('GET', /^\/entrar$/)) return file(req, res, path.join(ESTUDIO, 'entrar.html'));
    if (!['GET', 'HEAD'].includes(M)) no(405, 'Eso no se puede hacer aquí');
    const at = path.join(ESTUDIO, path.normalize(p === '/' ? '/index.html' : p)); if (!at.startsWith(ESTUDIO + path.sep) || /(^|[\\/])\./.test(path.relative(ESTUDIO, at))) no(404, 'No está'); return file(req, res, at);
  }

  // Solo se atiende a páginas de este mismo estudio: otra web abierta en el navegador no puede mandar aquí
  const local = (h) => { const m = /^(127\.0\.0\.1|localhost|\[::1\])(?::(\d+))?$/i.exec(h || ''); return !!m && Number(m[2] || 80) === where(); };
  const server = http.createServer((req, res) => {
    Promise.resolve().then(() => { const o = req.headers.origin; if (!local(req.headers.host) || (o && !local(o.replace(/^https?:\/\//, ''))) || req.headers['sec-fetch-site'] === 'cross-site') no(403, 'Igui solo habla con este equipo'); return route(req, res); }).catch((e) => {
      const status = e.status || (e instanceof Lesson || e instanceof FalloCuenta ? 422 : e instanceof URIError ? 400 : 500); if (status === 500) process.stderr.write(`igui: ${e.stack}\n`); if (res.headersSent) res.destroy(); else json(res, { error: status === 500 ? 'Algo se ha roto por dentro. Vuelve a intentarlo.' : e.message }, status);
    });
  });
  const where = () => server.address()?.port ?? port; await new Promise((ok, bad) => { server.once('error', bad); server.listen(port, '127.0.0.1', () => { server.off('error', bad); ok(); }); });
  let gone = null; const finished = new Promise((r) => { gone = r; }); let closing = null;
  function close() { closing ||= (async () => { clearInterval(ping); gallery.close(); people.close(); igui.off('trabajo', onJob); for (const c of clients) c.end(); server.closeAllConnections?.(); await new Promise((r) => server.close(r)); gone(); })(); return closing; }
  return { url: `http://127.0.0.1:${where()}/`, port: where(), close, finished, state };
}

function openFolder(dir) { const [cmd, args] = process.platform === 'win32' ? ['explorer.exe', [dir]] : process.platform === 'darwin' ? ['open', [dir]] : ['xdg-open', [dir]]; const c = spawn(cmd, args, { detached: true, stdio: 'ignore' }); c.on('error', () => {}); c.unref(); }
