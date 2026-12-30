// GIF animado con paleta global y transparencia. Pensado para pixel art (256 colores o menos).
import { reducePalette, hexToLab, nearestIndex, hexToRgb } from './color.js';

export function encodeGIF(frames, { delay = 100, loop = true } = {}) {
  const { width: w, height: h } = frames[0];
  // Paleta común a todos los fotogramas
  const count = new Map();
  for (const f of frames) for (const [c, n] of f.colors()) count.set(c, (count.get(c) || 0) + n);
  const palette = count.size > 255 ? reducePalette(count, 255) : [...count.keys()];
  const labs = palette.map(hexToLab), index = new Map(palette.map((c, i) => [c, i + 1]));
  const find = (hex) => {
    let i = index.get(hex);
    if (i === undefined) { i = nearestIndex(labs, hexToLab(hex)) + 1; index.set(hex, i); }
    return i;
  };
  let bits = 1;
  while (1 << bits < palette.length + 1) bits++;
  bits = Math.max(2, bits);
  const out = [];
  const u16 = (n) => out.push(n & 255, (n >> 8) & 255);
  out.push(...Buffer.from('GIF89a'));
  u16(w); u16(h);
  out.push(0x80 | 0x70 | (bits - 1), 0, 0, 0, 0, 0); // índice 0 = transparente
  for (let i = 1; i < 1 << bits; i++) {
    const c = palette[i - 1] ? hexToRgb(palette[i - 1]).map((x) => Math.round(x * 255)) : [0, 0, 0];
    out.push(...c);
  }
  if (loop && frames.length > 1) out.push(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  const delays = Array.isArray(delay) ? delay : frames.map(() => delay);
  const hexOf = new Map();
  frames.forEach((f, k) => {
    out.push(0x21, 0xf9, 4, (2 << 2) | 1); // borrar al terminar el fotograma, con transparencia
    u16(Math.max(2, Math.round(delays[k] / 10)));
    out.push(0, 0, 0x2c); u16(0); u16(0); u16(w); u16(h);
    out.push(0, bits);
    const px = new Uint8Array(w * h);
    const src = new Uint32Array(f.data.buffer, f.data.byteOffset, w * h);
    for (let i = 0; i < px.length; i++) {
      const c = src[i];
      if (c >>> 24 < 128) continue;
      const key = c & 0xffffff;
      let v = hexOf.get(key);
      if (v === undefined) {
        const hex = '#' + [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((x) => x.toString(16).padStart(2, '0')).join('');
        v = find(hex); hexOf.set(key, v);
      }
      px[i] = v;
    }
    lzw(px, bits, out);
    out.push(0);
  });
  out.push(0x3b);
  return Buffer.from(out);
}

function lzw(px, minBits, out) {
  const clear = 1 << minBits, end = clear + 1;
  let size = minBits + 1, next = end + 1, acc = 0, nbits = 0;
  let dict = new Map(), block = [];
  const emit = (code) => {
    acc |= code << nbits; nbits += size;
    while (nbits >= 8) {
      block.push(acc & 255); acc >>>= 8; nbits -= 8;
      if (block.length === 255) { out.push(255, ...block); block = []; }
    }
  };
  emit(clear);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const key = cur * 256 + px[i], found = dict.get(key);
    if (found !== undefined) { cur = found; continue; }
    emit(cur);
    if (next < 4096) {
      dict.set(key, next++);
      if (next - 1 === 1 << size && size < 12) size++;
    } else {
      emit(clear); dict = new Map(); next = end + 1; size = minBits + 1;
    }
    cur = px[i];
  }
  emit(cur); emit(end);
  if (nbits > 0) block.push(acc & 255);
  if (block.length) out.push(block.length, ...block);
}
