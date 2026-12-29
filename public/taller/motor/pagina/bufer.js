// Lo justo del Buffer de Node para que el motor de Igui funcione dentro de un navegador.
const DE = new TextDecoder(), A = new TextEncoder();
const letras = (s, como = 'utf8') => { s = String(s); if (como === 'latin1' || como === 'binary') return Uint8Array.from(s, (c) => c.charCodeAt(0) & 255); if (como === 'utf16le') { const b = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[i * 2] = c & 255; b[i * 2 + 1] = c >> 8; } return b; } if (como === 'base64') return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return A.encode(s); };

export class Bufer extends Uint8Array {
  static alloc(n, con = 0) { const b = new Bufer(n); if (con) b.fill(con); return b; }
  static from(x, a, b) { if (typeof x === 'string') { const l = letras(x, a), r = new Bufer(l.length); r.set(l); return r; } if (x instanceof ArrayBuffer) return new Bufer(x, a, b); const r = new Bufer(x.length); r.set(x); return r; }
  static concat(l, total = l.reduce((n, b) => n + b.length, 0)) { const r = new Bufer(total); let at = 0; for (const b of l) { r.set(b, at); at += b.length; } return r; }
  static byteLength(x) { return typeof x === 'string' ? A.encode(x).length : x.byteLength; }
  static isBuffer(x) { return x instanceof Bufer; }
  get #v() { return new DataView(this.buffer, this.byteOffset, this.byteLength); }
  write(s, at = 0, largo, como) { if (typeof at === 'string') { como = at; at = 0; } else if (typeof largo === 'string') { como = largo; largo = undefined; } const l = letras(s, como).subarray(0, Math.min(largo ?? Infinity, this.length - at)); this.set(l, at); return l.length; }
  writeUInt32LE(v, o = 0) { this.#v.setUint32(o, v, true); return o + 4; } writeUInt32BE(v, o = 0) { this.#v.setUint32(o, v); return o + 4; }
  writeUInt16LE(v, o = 0) { this.#v.setUint16(o, v, true); return o + 2; } writeUInt16BE(v, o = 0) { this.#v.setUint16(o, v); return o + 2; }
  writeInt16LE(v, o = 0) { this.#v.setInt16(o, v, true); return o + 2; } writeFloatLE(v, o = 0) { this.#v.setFloat32(o, v, true); return o + 4; } writeUInt8(v, o = 0) { this[o] = v; return o + 1; }
  readUInt32LE(o = 0) { return this.#v.getUint32(o, true); } readUInt32BE(o = 0) { return this.#v.getUint32(o); } readUInt16LE(o = 0) { return this.#v.getUint16(o, true); } readUInt16BE(o = 0) { return this.#v.getUint16(o); }
  copy(a, en = 0, de = 0, hasta = this.length) { const l = Uint8Array.prototype.subarray.call(this, de, hasta); a.set(l, en); return l.length; }
  equals(b) { if (b.length !== this.length) return false; for (let i = 0; i < b.length; i++) if (b[i] !== this[i]) return false; return true; }
  swap16() { for (let i = 0; i + 1 < this.length; i += 2) { const t = this[i]; this[i] = this[i + 1]; this[i + 1] = t; } return this; }
  toString(como = 'utf8', de = 0, hasta = this.length) { const l = Uint8Array.prototype.subarray.call(this, de, hasta); if (como === 'latin1' || como === 'base64') { let s = ''; for (let i = 0; i < l.length; i += 8192) s += String.fromCharCode(...l.subarray(i, i + 8192)); return como === 'base64' ? btoa(s) : s; } return DE.decode(l); }
}
globalThis.Buffer ??= Bufer;
globalThis.process ??= { env: {} };
