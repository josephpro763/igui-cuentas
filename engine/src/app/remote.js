// MCP de Igui por internet, para que Claude se conecte desde la web.
// Cada cuenta tiene su URL secreta (/mcp/<token>). El transporte es Streamable HTTP, igual que en el estudio local,
// pero aquí la puerta se abre con el token de la cuenta en vez del candado «solo este equipo».
// `makeMcp` es el manejador reutilizable (lo monta también el servidor público web-cuentas);
// `serveRemote` levanta un servidor suelto con él (útil para probar en local).
import http from 'node:http';
import crypto from 'node:crypto';
import { Igui } from './engine.js';
import { Session } from './mcp.js';
import { Cuentas } from './cuentas.js';

class Http extends Error { constructor(status, m) { super(m); this.status = status; } }
const MAX = 4 * 1024 * 1024;
const readBody = (req) => new Promise((ok, bad) => { let n = 0; const all = []; req.on('data', (d) => { n += d.length; if (n > MAX) { bad(new Http(413, 'Es demasiado grande')); req.destroy(); } else all.push(d); }).on('end', () => { const t = Buffer.concat(all).toString('utf8'); if (!t.trim()) return ok({}); try { ok(JSON.parse(t)); } catch { bad(new Http(400, 'Eso no es JSON')); } }).on('error', bad); });

/** Crea el manejador MCP con token. `base` es la URL pública (para la herramienta «estudio»). */
export function makeMcp({ igui, cuentas, base = null }) {
  const sessions = new Map(); // mcp-session-id -> { s, streams, used }
  const head = (res, status, h = {}) => res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*', ...h });
  const json = (res, data, status = 200, h = {}) => { const b = Buffer.from(JSON.stringify(data)); head(res, status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store', ...h }); res.end(b); };

  async function handle(req, res, token) {
    const user = cuentas.porConector(token);
    if (!user) { json(res, { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'URL de conexión no válida. Entra en tu cuenta y copia tu URL otra vez.' } }, 401); return; }
    const sid = req.headers['mcp-session-id'];
    if (req.method === 'DELETE') { sessions.delete(sid); head(res, 204); res.end(); return; }
    if (req.method !== 'POST') { head(res, 405, { Allow: 'POST, DELETE' }); res.end(); return; }
    let m; try { m = await readBody(req); } catch (e) { json(res, { jsonrpc: '2.0', id: null, error: { code: -32700, message: e.message } }, e.status || 400); return; }
    const all = Array.isArray(m) ? m : [m], hello = all.some((x) => x?.method === 'initialize');
    let entry = sessions.get(sid), id = sid;
    if (sid && !entry && !hello) { json(res, { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Esa sesión ya terminó' } }, 404); return; }
    if (!entry) {
      const streams = new Map();
      const s = new Session(igui, (n) => streams.get(n.params?.progressToken)?.write(`event: message\ndata: ${JSON.stringify(n)}\n\n`), { autor: user, url: base });
      entry = { s, streams, used: Date.now() };
      if (hello) { id = crypto.randomUUID(); sessions.set(id, entry); if (sessions.size > 200) sessions.delete(sessions.keys().next().value); }
    }
    entry.used = Date.now(); entry.s.autor = user; // todo lo que cree esta sesión va a nombre de esta cuenta
    const h = hello ? { 'Mcp-Session-Id': id } : {};
    const tokens = all.map((x) => x?.params?._meta?.progressToken).filter((t) => t !== undefined), live = tokens.length > 0 && /text\/event-stream/.test(req.headers.accept || '');
    if (live) { head(res, 200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', ...h }); res.flushHeaders?.(); for (const t of tokens) entry.streams.set(t, res); }
    res.on('close', () => { if (!res.writableFinished) for (const x of all) if (x?.id !== undefined) entry.s.running.get(x.id)?.abort(); });
    const r = await entry.s.handle(m); for (const t of tokens) entry.streams.delete(t);
    if (res.destroyed) return;
    if (live) { if (r) res.write(`event: message\ndata: ${JSON.stringify(r)}\n\n`); res.end(); }
    else if (r) json(res, r, 200, h); else { head(res, 202, h); res.end(); }
  }

  const sweep = setInterval(() => { for (const [k, v] of sessions) if (Date.now() - v.used > 36e5) sessions.delete(k); }, 60000); sweep.unref?.();
  return { handle, sessions, stop: () => clearInterval(sweep) };
}

/** Servidor suelto que solo sirve el MCP remoto (para probar en local). */
export async function serveRemote({ igui, port = Number(process.env.PORT) || 8787, base = process.env.IGUI_BASE || null } = {}) {
  igui ||= new Igui({ autor: 'Claude' });
  const cuentas = new Cuentas(igui.home.datos);
  const mcp = makeMcp({ igui, cuentas, base });
  const json = (res, data, status = 200) => { const b = Buffer.from(JSON.stringify(data)); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Access-Control-Allow-Origin': '*' }); res.end(b); };
  const server = http.createServer((req, res) => {
    Promise.resolve().then(() => {
      if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, mcp-session-id, mcp-protocol-version', 'Access-Control-Max-Age': '86400' }); return res.end(); }
      const p = decodeURIComponent(new URL(req.url, 'http://igui').pathname), m = /^\/mcp\/([A-Za-z0-9]+)\/?$/.exec(p);
      if (m) return mcp.handle(req, res, m[1]);
      if (p === '/' || p === '/salud') return json(res, { nombre: 'Igui', estado: 'vivo' });
      throw new Http(404, 'No está');
    }).catch((e) => { const status = e.status || 500; if (status === 500) process.stderr.write(`igui-remoto: ${e.stack}\n`); if (res.headersSent) res.destroy(); else json(res, { error: e.message }, status); });
  });
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(port, '0.0.0.0', () => { server.off('error', bad); ok(); }); });
  const where = () => server.address()?.port ?? port;
  return { port: where(), igui, cuentas, mcp, url: (token) => `http://127.0.0.1:${where()}/mcp/${token}`, close: () => { mcp.stop(); return new Promise((r) => server.close(r)); } };
}
