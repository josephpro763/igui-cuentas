// Escritor de ZIP: para llevarse una creación entera con un clic.
import zlib from '../pagina/zlib.js';

const stamp = (d) => [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];

/** files: [{ name, data }] → Buffer. Lo que ya viene comprimido (PNG, GIF) se guarda tal cual */
export function writeZIP(files, date = new Date()) {
  const [time, day] = stamp(date), body = [], index = []; let at = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8'), data = Buffer.from(f.data), crc = zlib.crc32(data) >>> 0, small = /\.(png|gif)$/i.test(f.name) ? null : zlib.deflateRawSync(data, { level: 6 }), packed = !!small && small.length < data.length, out = packed ? small : data;
    const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(packed ? 8 : 0, 8); head.writeUInt16LE(time, 10); head.writeUInt16LE(day, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(out.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46); entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); head.copy(entry, 6, 4, 30); entry.writeUInt32LE(at, 42);
    body.push(head, name, out); index.push(entry, name); at += head.length + name.length + out.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...body, dir, end]);
}

/** Lector mínimo, para comprobar que lo escrito se puede abrir */
export function readZIP(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); if (end < 0) throw new Error('No es un ZIP'); const n = buf.readUInt16LE(end + 10); let at = buf.readUInt32LE(end + 16); const out = [];
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('Índice del ZIP estropeado'); const how = buf.readUInt16LE(at + 10), crc = buf.readUInt32LE(at + 16), size = buf.readUInt32LE(at + 20), full = buf.readUInt32LE(at + 24), len = buf.readUInt16LE(at + 28), skip = buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32), from = buf.readUInt32LE(at + 42), name = buf.toString('utf8', at + 46, at + 46 + len);
    if (buf.readUInt32LE(from) !== 0x04034b50) throw new Error('Cabecera del ZIP estropeada'); const start = from + 30 + buf.readUInt16LE(from + 26) + buf.readUInt16LE(from + 28), raw = buf.subarray(start, start + size), data = how === 8 ? zlib.inflateRawSync(raw) : raw; if (data.length !== full || zlib.crc32(data) >>> 0 !== crc) throw new Error(`«${name}» está dañado`); out.push({ name, data }); at += 46 + len + skip;
  }
  return out;
}
