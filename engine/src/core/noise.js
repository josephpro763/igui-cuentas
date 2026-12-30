// Ruido de gradiente (Perlin mejorado) en 2D y 3D, fBm, crestas y Worley.
import { Rng } from './rng.js';

const G2 = [1, 0, -1, 0, 0, 1, 0, -1, 0.7071, 0.7071, -0.7071, 0.7071, 0.7071, -0.7071, -0.7071, -0.7071];

export class Noise {
  constructor(seed = 1) {
    const rng = new Rng(seed);
    const p = rng.shuffle(Array.from({ length: 256 }, (_, i) => i));
    this.p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }

  // Valores aproximados en [-1, 1]
  n2(x, y) {
    const p = this.p;
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = (p[p[X] + Y] & 7) * 2, b = (p[p[X + 1] + Y] & 7) * 2;
    const c = (p[p[X] + Y + 1] & 7) * 2, d = (p[p[X + 1] + Y + 1] & 7) * 2;
    const n00 = G2[a] * xf + G2[a + 1] * yf;
    const n10 = G2[b] * (xf - 1) + G2[b + 1] * yf;
    const n01 = G2[c] * xf + G2[c + 1] * (yf - 1);
    const n11 = G2[d] * (xf - 1) + G2[d + 1] * (yf - 1);
    const top = n00 + u * (n10 - n00), bot = n01 + u * (n11 - n01);
    return (top + v * (bot - top)) * 1.5;
  }

  n3(x, y, z) {
    const p = this.p;
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const X = xi & 255, Y = yi & 255, Z = zi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const w = zf * zf * zf * (zf * (zf * 6 - 15) + 10);
    const A = p[X] + Y, B = p[X + 1] + Y;
    const AA = p[A] + Z, AB = p[A + 1] + Z, BA = p[B] + Z, BB = p[B + 1] + Z;
    const g = (h, a, b, c) => {
      h &= 15;
      const q = h < 8 ? a : b, r = h < 4 ? b : h === 12 || h === 14 ? a : c;
      return ((h & 1) ? -q : q) + ((h & 2) ? -r : r);
    };
    const x1 = lerp(g(p[AA], xf, yf, zf), g(p[BA], xf - 1, yf, zf), u);
    const x2 = lerp(g(p[AB], xf, yf - 1, zf), g(p[BB], xf - 1, yf - 1, zf), u);
    const x3 = lerp(g(p[AA + 1], xf, yf, zf - 1), g(p[BA + 1], xf - 1, yf, zf - 1), u);
    const x4 = lerp(g(p[AB + 1], xf, yf - 1, zf - 1), g(p[BB + 1], xf - 1, yf - 1, zf - 1), u);
    return lerp(lerp(x1, x2, v), lerp(x3, x4, v), w);
  }

  fbm2(x, y, octaves = 5, gain = 0.5, lac = 2) {
    let sum = 0, amp = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.n2(x, y);
      norm += amp;
      amp *= gain;
      // La rotación entre octavas evita la rejilla visible.
      const nx = (x * 0.8 - y * 0.6) * lac + 17.3;
      y = (x * 0.6 + y * 0.8) * lac + 9.1;
      x = nx;
    }
    return sum / norm;
  }

  fbm3(x, y, z, octaves = 4, gain = 0.5, lac = 2) {
    let sum = 0, amp = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.n3(x, y, z);
      norm += amp;
      amp *= gain; x = x * lac + 5.2; y = y * lac + 1.3; z = z * lac + 8.7;
    }
    return sum / norm;
  }

  // Crestas de montaña, en [0, 1]
  ridge2(x, y, octaves = 5, gain = 0.5, lac = 2) {
    let sum = 0, amp = 1, norm = 0, prev = 1;
    for (let i = 0; i < octaves; i++) {
      let n = 1 - Math.abs(this.n2(x, y));
      n *= n;
      sum += amp * n * prev;
      norm += amp;
      prev = n; amp *= gain;
      const nx = (x * 0.8 - y * 0.6) * lac + 3.1;
      y = (x * 0.6 + y * 0.8) * lac + 7.7;
      x = nx;
    }
    return sum / norm;
  }

  // Celdas: devuelve [distancia al punto más cercano, al segundo, id de celda 0..1]
  worley2(x, y) {
    const p = this.p;
    const xi = Math.floor(x), yi = Math.floor(y);
    let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j;
      const h = p[p[cx & 255] + (cy & 255)];
      const dx = cx + p[h] / 255 - x, dy = cy + p[h + 1] / 255 - y;
      const d = dx * dx + dy * dy;
      if (d < f1) { f2 = f1; f1 = d; id = h / 255; } else if (d < f2) f2 = d;
    }
    return [Math.sqrt(f1), Math.sqrt(f2), id];
  }

  worley3(x, y, z) {
    const p = this.p;
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let f1 = 9, f2 = 9, id = 0;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, cz = zi + k;
      const h = p[p[p[cx & 255] + (cy & 255)] + (cz & 255)];
      const dx = cx + p[h] / 255 - x, dy = cy + p[h + 1] / 255 - y, dz = cz + p[h + 2] / 255 - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < f1) { f2 = f1; f1 = d; id = h / 255; } else if (d < f2) f2 = d;
    }
    return [Math.sqrt(f1), Math.sqrt(f2), id];
  }
}

function lerp(a, b, t) { return a + t * (b - a); }
