// PNG y APNG propios sobre zlib. Usa paleta indexada cuando hay 256 colores o menos.
import zlib from '../pagina/zlib.js';
import { Bitmap } from './bitmap.js';

const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c >>> 0;
}
export function crc32(buf, crc = 0xffffffff) {
  for (let i = 0; i < buf.length; i++) crc = CRC[(crc ^ buf[i]) & 255] ^ (crc >>> 8);
  return crc;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE((crc32(out.subarray(4, 8 + data.length)) ^ 0xffffffff) >>> 0, 8 + data.length);
  return out;
}
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function indexColors(frames) {
  const map = new Map(), list = [];
  let hasClear = false;
  const planes = [];
  for (const f of frames) {
    const n = f.width * f.height, px = new Uint8Array(n);
    const src = new Uint32Array(f.data.buffer, f.data.byteOffset, n);
    for (let i = 0; i < n; i++) {
      let c = src[i];
      if (c >>> 24 === 0) { c = 0; hasClear = true; }
      let k = map.get(c);
      if (k === undefined) {
        if (list.length === 256) return null;
        k = list.length; map.set(c, k); list.push(c);
      }
      px[i] = k;
    }
    planes.push(px);
  }
  // Los colores con transparencia van primero: así el bloque tRNS queda corto.
  const order = list.map((c, i) => i).sort((a, b) => (list[a] >>> 24) - (list[b] >>> 24));
  const remap = new Uint8Array(256);
  order.forEach((old, now) => { remap[old] = now; });
  for (const p of planes) for (let i = 0; i < p.length; i++) p[i] = remap[p[i]];
  return { colors: order.map((i) => list[i]), planes, hasClear };
}

function packIndexed(plane, w, h) {
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(plane.buffer, plane.byteOffset + y * w, w).copy(raw, y * (w + 1) + 1);
  return raw;
}
// Filtro Paeth/Sub/Up por fila, el de menor suma de diferencias.
function packTrue(f, channels) {
  const { width: w, height: h, data } = f, bpp = channels, stride = w * bpp;
  const raw = Buffer.alloc((stride + 1) * h);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  const tries = [new Uint8Array(stride), new Uint8Array(stride), new Uint8Array(stride)];
  for (let y = 0; y < h; y++) {
    for (let x = 0, s = y * w * 4, d = 0; x < w; x++, s += 4) {
      cur[d++] = data[s]; cur[d++] = data[s + 1]; cur[d++] = data[s + 2];
      if (bpp === 4) cur[d++] = data[s + 3];
    }
    const sums = [0, 0, 0];
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const v = [cur[i] - a, cur[i] - b, cur[i] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)];
      for (let k = 0; k < 3; k++) { const q = v[k] & 255; tries[k][i] = q; sums[k] += q < 128 ? q : 256 - q; }
    }
    const best = sums[0] <= sums[1] && sums[0] <= sums[2] ? 0 : sums[1] <= sums[2] ? 1 : 2;
    raw[y * (stride + 1)] = [1, 2, 4][best];
    raw.set(tries[best], y * (stride + 1) + 1);
    [prev, cur] = [cur, prev];
  }
  return raw;
}

function textChunk(key, value) {
  // iTXt sin comprimir, en UTF-8
  return chunk('iTXt', Buffer.concat([Buffer.from(key + '\0\0\0\0\0', 'latin1'), Buffer.from(value, 'utf8')]));
}

export function encodePNG(frames, { delay = 100, text = {}, level = 9, loops = 0 } = {}) {
  const list = Array.isArray(frames) ? frames : [frames];
  const { width: w, height: h } = list[0];
  const idx = indexColors(list);
  let opaque = true;
  if (!idx) for (const f of list) for (let i = 3; i < f.data.length; i += 4) if (f.data[i] !== 255) { opaque = false; break; }
  const type = idx ? 3 : opaque ? 2 : 6;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = type;
  const parts = [SIGNATURE, chunk('IHDR', ihdr)];
  if (list.length > 1) {
    const actl = Buffer.alloc(8);
    actl.writeUInt32BE(list.length, 0); actl.writeUInt32BE(loops, 4);
    parts.push(chunk('acTL', actl));
  }
  if (idx) {
    const plte = Buffer.alloc(idx.colors.length * 3), trns = [];
    idx.colors.forEach((c, i) => {
      plte[i * 3] = c & 255; plte[i * 3 + 1] = (c >> 8) & 255; plte[i * 3 + 2] = (c >> 16) & 255;
      if (c >>> 24 < 255) trns[i] = c >>> 24;
    });
    parts.push(chunk('PLTE', plte));
    if (trns.length) parts.push(chunk('tRNS', Buffer.from(trns)));
  }
  for (const [k, v] of Object.entries(text)) parts.push(textChunk(k, String(v)));
  const delays = Array.isArray(delay) ? delay : list.map(() => delay);
  let seq = 0;
  list.forEach((f, i) => {
    const raw = idx ? packIndexed(idx.planes[i], w, h) : packTrue(f, opaque ? 3 : 4);
    const z = zlib.deflateSync(raw, { level });
    if (list.length > 1) {
      const fc = Buffer.alloc(26);
      fc.writeUInt32BE(seq++, 0); fc.writeUInt32BE(w, 4); fc.writeUInt32BE(h, 8);
      fc.writeUInt16BE(Math.round(delays[i]), 20); fc.writeUInt16BE(1000, 22);
      parts.push(chunk('fcTL', fc));
    }
    if (i === 0) parts.push(chunk('IDAT', z));
    else {
      const s = Buffer.alloc(4); s.writeUInt32BE(seq++, 0);
      parts.push(chunk('fdAT', Buffer.concat([s, z])));
    }
  });
  parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

// Lee PNG de 8 bits (gris, RGB, paleta, con o sin alfa) y de 1/2/4 bits con paleta o gris.
export function decodePNG(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('El archivo no es un PNG');
  let pos = 8, w = 0, h = 0, depth = 8, type = 6, plte = null, trns = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos), name = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9];
      if (data[12]) throw new Error('PNG entrelazado: no compatible');
      if (depth === 16) throw new Error('PNG de 16 bits: no compatible');
      if (w * h > 40e6) throw new Error('La imagen es demasiado grande');
    } else if (name === 'PLTE') plte = data;
    else if (name === 'tRNS') trns = data;
    else if (name === 'IDAT') idat.push(data);
    else if (name === 'IEND') break;
    pos += 12 + len;
  }
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  const bpp = Math.max(1, (ch * depth) >> 3), stride = Math.ceil((w * ch * depth) / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat), { maxOutputLength: (stride + 1) * h + 1024 });
  const out = new Bitmap(w, h);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = raw[y * (stride + 1) + 1 + i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let s;
      if (depth < 8) { const bit = x * depth; s = (cur[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1); }
      if (type === 3) {
        const k = depth < 8 ? s : cur[x];
        out.data[o] = plte[k * 3]; out.data[o + 1] = plte[k * 3 + 1]; out.data[o + 2] = plte[k * 3 + 2];
        out.data[o + 3] = trns && k < trns.length ? trns[k] : 255;
      } else if (type === 0 || type === 4) {
        const g = depth < 8 ? Math.round((s * 255) / ((1 << depth) - 1)) : cur[x * ch];
        out.data[o] = out.data[o + 1] = out.data[o + 2] = g;
        out.data[o + 3] = type === 4 ? cur[x * 2 + 1] : 255;
      } else {
        out.data[o] = cur[x * ch]; out.data[o + 1] = cur[x * ch + 1]; out.data[o + 2] = cur[x * ch + 2];
        out.data[o + 3] = ch === 4 ? cur[x * 4 + 3] : 255;
      }
    }
    [prev, cur] = [cur, prev];
  }
  return out;
}
