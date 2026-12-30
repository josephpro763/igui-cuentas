// Servidor público de Igui: SOLO cuentas + vídeos de presentación. Nada del taller (ni crear, ni borrar, ni apagar).
// Pensado para un host como Render: escucha en 0.0.0.0 y en el puerto que diga la variable PORT. Sin dependencias.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Cuentas, FalloCuenta } from './cuentas.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PUBLICO = path.join(AQUI, 'public');
const DATOS = process.env.IGUI_DATOS || path.join(AQUI, 'datos'); // en Render, apúntalo a un disco para que las cuentas no se borren
const PORT = Number(process.env.PORT) || 8080;
const cuentas = new Cuentas(DATOS);

// Motor de Igui en diferido: el servidor arranca igual aunque el motor no esté construido.
// Se carga la primera vez que Claude usa /mcp. Así login y web funcionan siempre.
let mcp = null, motorFallo = null;
async function motorMcp() {
  if (mcp) return mcp;
  if (motorFallo) throw motorFallo;
  try {
    process.env.IGUI_CASA ||= DATOS; // creaciones y datos del taller, junto a las cuentas
    const { Igui } = await import('./engine/src/app/engine.js');
    const { makeMcp } = await import('./engine/src/app/remote.js');
    mcp = makeMcp({ igui: new Igui({ autor: 'Claude' }), cuentas, base: null });
    return mcp;
  } catch (e) { motorFallo = e; process.stderr.write(`igui-web: el motor no cargó: ${e.stack}\n`); throw e; }
}
const conectorUrl = (req, token) => `${seguro(req) ? 'https' : 'http'}://${req.headers.host}/mcp/${token}`;

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.mp4': 'video/mp4' };
const CSP = "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const MAX = 64 * 1024;

class Http extends Error { constructor(status, m) { super(m); this.status = status; } }
const no = (status, m) => { throw new Http(status, m); };

// freno sencillo contra fuerza bruta: por IP, unos pocos intentos de cuenta por minuto
const golpes = new Map();
function frena(ip) { const t = Date.now(), e = golpes.get(ip) || { n: 0, t }; if (t - e.t > 60000) { e.n = 0; e.t = t; } e.n++; golpes.set(ip, e); if (golpes.size > 5000) golpes.clear(); if (e.n > 15) no(429, 'Demasiados intentos. Espera un minuto.'); }

const seguro = (req) => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
const galleta = (req, n) => { const m = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; };
const ponGalleta = (req, token) => ({ 'Set-Cookie': `igui_sesion=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token ? 2592000 : 0}${seguro(req) ? '; Secure' : ''}` });

const head = (res, status, h) => res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...h });
const json = (res, data, status = 200, h = {}) => { const b = Buffer.from(JSON.stringify(data)); head(res, status, { 'Content-Type': MIME['.json'], 'Content-Length': b.length, 'Cache-Control': 'no-store', ...h }); res.end(b); };
const body = (req) => new Promise((ok, bad) => { let n = 0; const all = []; req.on('data', (d) => { n += d.length; if (n > MAX) { bad(new Http(413, 'Es demasiado grande')); req.destroy(); } else all.push(d); }).on('end', () => { const t = Buffer.concat(all).toString('utf8'); if (!t.trim()) return ok({}); try { ok(JSON.parse(t)); } catch { bad(new Http(400, 'Eso no es JSON')); } }).on('error', bad); });

function file(req, res, at) {
  let st; try { st = fs.statSync(at); } catch { no(404, 'No está'); } if (!st.isFile()) no(404, 'No está');
  const type = MIME[path.extname(at).toLowerCase()] || 'application/octet-stream', tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
  const h = { 'Content-Type': type, ETag: tag, 'Cache-Control': type.startsWith('video') ? 'public, max-age=86400' : 'no-cache', 'Accept-Ranges': 'bytes', ...(type.startsWith('text/html') ? { 'Content-Security-Policy': CSP } : {}) };
  if (req.headers['if-none-match'] === tag) { head(res, 304, h); return res.end(); }
  let from = 0, to = st.size - 1, status = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (r && (r[1] || r[2])) { if (r[1]) { from = +r[1]; if (r[2]) to = Math.min(to, +r[2]); } else from = Math.max(0, st.size - +r[2]); if (from > to) { head(res, 416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); } status = 206; h['Content-Range'] = `bytes ${from}-${to}/${st.size}`; }
  h['Content-Length'] = Math.max(0, to - from + 1); head(res, status, h);
  if (req.method === 'HEAD' || !st.size) return res.end();
  const s = fs.createReadStream(at, { start: from, end: to }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
}

function estatico(req, res, p) {
  const rel = path.normalize(p === '/' ? '/index.html' : p), at = path.join(PUBLICO, rel);
  if (!at.startsWith(PUBLICO + path.sep) && at !== path.join(PUBLICO, 'index.html')) no(404, 'No está');
  if (/(^|[\\/])\./.test(path.relative(PUBLICO, at))) no(404, 'No está');
  return file(req, res, at);
}

async function route(req, res) {
  const url = new URL(req.url, 'http://igui'), p = decodeURIComponent(url.pathname), M = req.method;
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  // Conector MCP remoto: aquí es donde Claude habla con Igui (puerta abierta por el token de la cuenta).
  const mm = /^\/mcp\/([A-Za-z0-9]+)\/?$/.exec(p);
  if (mm) {
    if (M === 'OPTIONS') { head(res, 204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, mcp-session-id, mcp-protocol-version', 'Access-Control-Max-Age': '86400' }); return res.end(); }
    const h = await motorMcp(); return h.handle(req, res, mm[1]);
  }
  // Tu URL de conexión (solo con sesión abierta). POST genera una nueva (revoca la anterior).
  if (p === '/api/cuenta/conector') {
    const user = cuentas.quien(galleta(req, 'igui_sesion')); if (!user) no(401, 'Entra a tu cuenta para ver tu URL de conexión.');
    if (M === 'GET') return json(res, { url: conectorUrl(req, cuentas.conector(user)) });
    if (M === 'POST') return json(res, { url: conectorUrl(req, cuentas.conector(user, { nuevo: true })) });
    no(405, 'Eso no se puede hacer aquí');
  }
  if (p === '/api/cuenta/yo' && M === 'GET') return json(res, { usuario: cuentas.quien(galleta(req, 'igui_sesion')) });
  if (p === '/api/cuenta/registro' && M === 'POST') return body(req).then((b) => { frena(ip); const s = cuentas.registra(b.nombre, b.contra); json(res, { usuario: s.usuario }, 200, ponGalleta(req, s.token)); });
  if (p === '/api/cuenta/entrar' && M === 'POST') return body(req).then((b) => { frena(ip); const s = cuentas.entra(b.nombre, b.contra); json(res, { usuario: s.usuario }, 200, ponGalleta(req, s.token)); });
  if (p === '/api/cuenta/salir' && M === 'POST') { const t = galleta(req, 'igui_sesion'); if (t) cuentas.sale(t); return json(res, { adios: true }, 200, ponGalleta(req, '')); }
  if (p.startsWith('/api/')) no(404, 'No sé hacer eso');
  if (!['GET', 'HEAD'].includes(M)) no(405, 'Eso no se puede hacer aquí');
  // El taller (editor) solo con sesión abierta; sin ella, a la puerta.
  if (p === '/taller') { head(res, 302, { Location: '/taller/' }); return res.end(); }
  if (p === '/taller/') { if (!cuentas.quien(galleta(req, 'igui_sesion'))) { head(res, 302, { Location: '/' }); return res.end(); } return file(req, res, path.join(PUBLICO, 'taller', 'index.html')); }
  return estatico(req, res, p);
}

const server = http.createServer((req, res) => {
  Promise.resolve().then(() => route(req, res)).catch((e) => {
    const status = e.status || (e instanceof FalloCuenta ? 422 : 500); if (status === 500) process.stderr.write(`igui-web: ${e.stack}\n`);
    if (res.headersSent) res.destroy(); else json(res, { error: status === 500 ? 'Algo se ha roto. Vuelve a intentarlo.' : e.message }, status);
  });
});
server.listen(PORT, '0.0.0.0', () => console.log(`Igui (cuentas + vídeos) escuchando en el puerto ${PORT} · datos en ${DATOS}`));
