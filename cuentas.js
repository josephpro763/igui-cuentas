// Cuentas de Igui: registro y entrada con contraseña guardada como hash (scrypt, que Node ya trae: sin dependencias).
// Vive en el servidor local. La contraseña nunca se guarda tal cual; solo su hash y una sal al azar por usuario.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const N = 16384, R = 8, PL = 1, LARGO = 64; // parámetros de scrypt
class Fallo extends Error {}
const limpiaNombre = (n) => String(n ?? '').trim().toLowerCase();

export class Cuentas {
  constructor(dir, { vida = 30 } = {}) {
    this.at = path.join(dir, 'cuentas.json');
    this.sesiones = new Map(); // token -> { usuario, desde, visto }
    this.vida = vida * 24 * 60 * 60 * 1000; // días que dura una sesión sin usarse
    try { this.datos = JSON.parse(fs.readFileSync(this.at, 'utf8')); } catch { this.datos = { usuarios: {} }; }
    if (!this.datos.usuarios) this.datos.usuarios = {};
  }

  guardar() { fs.mkdirSync(path.dirname(this.at), { recursive: true }); const tmp = this.at + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(this.datos, null, 2)); fs.renameSync(tmp, this.at); }

  hash(contra, sal = crypto.randomBytes(16).toString('hex')) { return { sal, hash: crypto.scryptSync(contra, sal, LARGO, { N, r: R, p: PL }).toString('hex') }; }
  comprueba(contra, u) { try { const h = crypto.scryptSync(contra, u.sal, LARGO, { N, r: R, p: PL }); return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex')); } catch { return false; } }

  registra(nombre, contra) {
    const n = limpiaNombre(nombre);
    if (n.length < 2 || n.length > 24 || !/^[a-z0-9_ ]+$/.test(n)) throw new Fallo('El nombre: de 2 a 24 letras, números o guion bajo.');
    if (String(contra ?? '').length < 4) throw new Fallo('La contraseña necesita al menos 4 caracteres.');
    if (this.datos.usuarios[n]) throw new Fallo('Ese nombre ya está cogido.');
    this.datos.usuarios[n] = { ...this.hash(contra), creado: Date.now() };
    this.guardar();
    return this.abreSesion(n);
  }

  entra(nombre, contra) {
    const n = limpiaNombre(nombre), u = this.datos.usuarios[n];
    if (!u || !this.comprueba(contra, u)) throw new Fallo('Nombre o contraseña que no cuadran.');
    return this.abreSesion(n);
  }

  abreSesion(usuario) { const token = crypto.randomBytes(24).toString('hex'); const ahora = Date.now(); this.sesiones.set(token, { usuario, desde: ahora, visto: ahora }); return { token, usuario }; }
  quien(token) { if (!token) return null; const s = this.sesiones.get(token); if (!s) return null; if (Date.now() - s.visto > this.vida) { this.sesiones.delete(token); return null; } s.visto = Date.now(); return s.usuario; }
  sale(token) { this.sesiones.delete(token); }

  // Token largo y persistente para conectar Claude a esta cuenta por MCP (una URL secreta por usuario).
  conector(usuario, { nuevo = false } = {}) { const n = limpiaNombre(usuario), u = this.datos.usuarios[n]; if (!u) return null; if (nuevo || !u.conector) { u.conector = crypto.randomBytes(24).toString('hex'); this.guardar(); } return u.conector; }
  porConector(token) { if (!token || token.length < 20) return null; for (const [n, u] of Object.entries(this.datos.usuarios)) if (u.conector === token) return n; return null; }

  get cuantas() { return Object.keys(this.datos.usuarios).length; }
}

export { Fallo as FalloCuenta };
