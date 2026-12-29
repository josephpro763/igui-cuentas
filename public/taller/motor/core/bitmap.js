// Lienzo RGBA de 8 bits para pixel art: dibujo sin suavizado, copias, contornos y escalado.
import { hexToRgb } from './color.js';

const cache = new Map();
export function rgba(color) {
  if (Array.isArray(color)) return color;
  let c = cache.get(color);
  if (!c) {
    const h = String(color).replace('#', '');
    const a = h.length === 8 ? parseInt(h.slice(6), 16) : 255;
    c = [...hexToRgb(h.slice(0, h.length === 8 ? 6 : h.length)).map((x) => Math.round(x * 255)), a];
    cache.set(color, c);
  }
  return c;
}

export class Bitmap {
  constructor(width, height, data) {
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.data = data || new Uint8ClampedArray(this.width * this.height * 4);
  }
  clone() { return new Bitmap(this.width, this.height, this.data.slice()); }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  alpha(x, y) { return this.inside(x, y) ? this.data[(y * this.width + x) * 4 + 3] : 0; }
  get(x, y) {
    if (!this.inside(x, y)) return [0, 0, 0, 0];
    const i = (y * this.width + x) * 4, d = this.data;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  }
  set(x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (!this.inside(x, y)) return;
    const c = rgba(color), i = (y * this.width + x) * 4, d = this.data;
    if (c[3] === 255) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    if (c[3] === 0) return;
    const a = c[3] / 255, b = d[i + 3] / 255, o = a + b * (1 - a);
    d[i] = (c[0] * a + d[i] * b * (1 - a)) / o;
    d[i + 1] = (c[1] * a + d[i + 1] * b * (1 - a)) / o;
    d[i + 2] = (c[2] * a + d[i + 2] * b * (1 - a)) / o;
    d[i + 3] = o * 255;
  }
  erase(x, y) { if (this.inside(x, y)) this.data.fill(0, (y * this.width + x) * 4, (y * this.width + x) * 4 + 4); }
  fill(color) { return this.rect(0, 0, this.width, this.height, color); }
  rect(x, y, w, h, color) {
    x = Math.round(x); y = Math.round(y);
    for (let j = Math.max(0, y); j < Math.min(this.height, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.width, x + w); i++) this.set(i, j, color);
    return this;
  }
  frame(x, y, w, h, color) {
    this.rect(x, y, w, 1, color); this.rect(x, y + h - 1, w, 1, color);
    this.rect(x, y, 1, h, color); this.rect(x + w - 1, y, 1, h, color);
    return this;
  }
  line(x0, y0, x1, y1, color, size = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    const o = Math.floor((size - 1) / 2);
    for (;;) {
      if (size === 1) this.set(x0, y0, color); else this.rect(x0 - o, y0 - o, size, size, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return this;
  }
  ellipse(cx, cy, rx, ry, color, filled = true) {
    const inside = (x, y) => ((x - cx) / (rx + 0.25)) ** 2 + ((y - cy) / (ry + 0.25)) ** 2 <= 1;
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        if (!inside(x, y)) continue;
        if (filled || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) this.set(x, y, color);
      }
    return this;
  }
  polygon(points, color) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.height - 1, Math.ceil(Math.max(...ys))); y++) {
      const xs = [], yc = y + 0.5;
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) this.set(x, y, color);
    }
    return this;
  }
  flood(x, y, color) {
    if (!this.inside(x, y)) return this;
    const from = this.get(x, y).join(), c = rgba(color);
    if (from === c.join()) return this;
    const stack = [[x, y]];
    while (stack.length) {
      const [i, j] = stack.pop();
      if (!this.inside(i, j) || this.get(i, j).join() !== from) continue;
      const k = (j * this.width + i) * 4;
      this.data[k] = c[0]; this.data[k + 1] = c[1]; this.data[k + 2] = c[2]; this.data[k + 3] = c[3];
      stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return this;
  }
  blit(src, x = 0, y = 0, { flipX = false, tint = null, alpha = 1 } = {}) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < src.height; j++) for (let i = 0; i < src.width; i++) {
      const k = (j * src.width + (flipX ? src.width - 1 - i : i)) * 4;
      const a = src.data[k + 3];
      if (!a) continue;
      const c = tint ? rgba(tint) : [src.data[k], src.data[k + 1], src.data[k + 2], a];
      this.set(x + i, y + j, alpha === 1 && !tint ? c : [c[0], c[1], c[2], Math.round(a * alpha)]);
    }
    return this;
  }
  crop(x, y, w, h) {
    const out = new Bitmap(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (!this.inside(x + i, y + j)) continue;
      const s = ((y + j) * this.width + x + i) * 4;
      out.data.set(this.data.subarray(s, s + 4), (j * w + i) * 4);
    }
    return out;
  }
  bounds() {
    let x0 = this.width, y0 = this.height, x1 = -1, y1 = -1;
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (!this.data[(y * this.width + x) * 4 + 3]) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  scale(k) {
    k = Math.max(1, Math.round(k));
    if (k === 1) return this.clone();
    const W = this.width * k, H = this.height * k, out = new Bitmap(W, H);
    const src = new Uint32Array(this.data.buffer, this.data.byteOffset, this.width * this.height);
    const dst = new Uint32Array(out.data.buffer);
    for (let y = 0; y < H; y++) {
      const sy = Math.floor(y / k) * this.width;
      for (let x = 0; x < W; x++) dst[y * W + x] = src[sy + Math.floor(x / k)];
    }
    return out;
  }
  // Contorno exterior de 1 píxel; `pick` elige el color según el vecino
  outline(pick, diagonal = false) {
    const src = this.clone();
    const near = diagonal
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (src.alpha(x, y)) continue;
      const n = near.find(([dx, dy]) => src.alpha(x + dx, y + dy) > 0);
      if (n) this.set(x, y, typeof pick === 'function' ? pick(src.get(x + n[0], y + n[1]), x, y) : pick);
    }
    return this;
  }
  colors() {
    const map = new Map();
    for (let i = 0; i < this.data.length; i += 4) {
      if (!this.data[i + 3]) continue;
      const h = '#' + [0, 1, 2].map((k) => this.data[i + k].toString(16).padStart(2, '0')).join('');
      map.set(h, (map.get(h) || 0) + 1);
    }
    return map;
  }
  // Dibujo por filas de texto: cada letra es un color del mapa y el punto o espacio, transparente.
  static fromRows(rows, map) {
    const w = Math.max(...rows.map((r) => [...r].length));
    const b = new Bitmap(w, rows.length);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      if (!map[ch]) throw new Error(`Fila ${y + 1}: la letra «${ch}» no está en los colores`);
      b.set(x, y, map[ch]);
    }));
    return b;
  }
}
