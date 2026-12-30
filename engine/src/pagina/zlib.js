// Compresor DEFLATE propio (y su descompresor) para el navegador, con los mismos nombres que el zlib de Node.
import { Bufer } from './bufer.js';

const CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
export function crc32(b, c = 0) { c = ~c >>> 0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
function adler(b) { let x = 1, y = 0; for (let i = 0; i < b.length;) { const n = Math.min(b.length, i + 3800); for (; i < n; i++) { x += b[i]; y += x; } x %= 65521; y %= 65521; } return ((y << 16) | x) >>> 0; }

// ---- tablas de longitudes y distancias
const LB = [], LE = [], DB = [], DE = []; { let b = 3; for (let i = 0; i < 28; i++) { const e = i < 8 ? 0 : (i >> 2) - 1; LB.push(b); LE.push(e); b += 1 << e; } LB.push(258); LE.push(0); b = 1; for (let i = 0; i < 30; i++) { const e = i < 4 ? 0 : (i >> 1) - 1; DB.push(b); DE.push(e); b += 1 << e; } }
const LC = new Uint8Array(259); for (let i = 0; i < 29; i++) for (let l = LB[i]; l < Math.min(259, LB[i] + (1 << LE[i])); l++) LC[l] = i; LC[258] = 28;
const DC = new Uint8Array(512); for (let i = 0; i < 30; i++) for (let d = DB[i]; d < DB[i] + (1 << DE[i]); d++) { const k = d - 1; if (k < 256) DC[k] = i; else DC[256 + (k >> 7)] = i; }
const dc = (d) => (d <= 256 ? DC[d - 1] : DC[256 + ((d - 1) >> 7)]), ORDEN = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** Longitudes de un código de Huffman de `max` bits como mucho */
function largos(frec, max) {
  const s = []; for (let i = 0; i < frec.length; i++) if (frec[i]) s.push(i); const out = new Uint8Array(frec.length); if (!s.length) return out; if (s.length === 1) { out[s[0]] = 1; return out; } s.sort((a, b) => frec[a] - frec[b] || a - b);
  const n = s.length, w = new Float64Array(2 * n - 1), padre = new Int32Array(2 * n - 1); for (let i = 0; i < n; i++) w[i] = frec[s[i]]; let h = 0, m = n; for (let k = n; k < 2 * n - 1; k++) { let t = 0; for (let j = 0; j < 2; j++) { const x = h < n && (m >= k || w[h] <= w[m]) ? h++ : m++; t += w[x]; padre[x] = k; } w[k] = t; }
  const hondo = new Uint8Array(2 * n - 1), cuantos = new Int32Array(Math.max(max, 64) + 1); for (let i = 2 * n - 3; i >= 0; i--) { hondo[i] = hondo[padre[i]] + 1; if (i < n) cuantos[Math.min(max, hondo[i])]++; }
  let suma = 0; for (let i = 1; i <= max; i++) suma += cuantos[i] * 2 ** (max - i); while (suma > 2 ** max) { let b = max - 1; while (!cuantos[b]) b--; cuantos[b]--; cuantos[b + 1] += 2; cuantos[max]--; suma--; }
  let i = 0; for (let b = max; b > 0; b--) for (let k = cuantos[b]; k > 0; k--) out[s[i++]] = b; return out;
}
/** De longitudes a códigos, ya con los bits al revés, que es como se escriben */
function codigos(l) { const c = new Uint16Array(16), sig = new Uint16Array(16), out = new Uint16Array(l.length); for (const x of l) c[x]++; c[0] = 0; for (let b = 1; b < 16; b++) sig[b] = (sig[b - 1] + c[b - 1]) << 1; for (let i = 0; i < l.length; i++) if (l[i]) { let v = sig[l[i]]++, r = 0; for (let k = 0; k < l[i]; k++) { r = (r << 1) | (v & 1); v >>= 1; } out[i] = r; } return out; }

function comprimir(src, nivel) {
  const N = src.length; let out = new Uint8Array(Math.max(1024, (N >> 2) + 1024)), p = 0, hold = 0, bits = 0; const pon = (v, n) => { hold |= v << bits; bits += n; while (bits >= 8) { if (p === out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; } out[p++] = hold & 255; hold >>>= 8; bits -= 8; } };
  const cadena = nivel >= 8 ? 96 : nivel >= 5 ? 32 : 10, bastante = nivel >= 8 ? 130 : 48, HB = 15, cabeza = new Int32Array(1 << HB).fill(-1), prev = new Int32Array(32768), LOTE = 32768, lit = new Uint16Array(LOTE), dist = new Uint16Array(LOTE); let k = 0, desde = 0;
  const llave = (i) => ((src[i] << 10) ^ (src[i + 1] << 5) ^ src[i + 2]) & 32767, mete = (i) => { if (i + 2 < N) { const h = llave(i); prev[i & 32767] = cabeza[h]; cabeza[h] = i; } };
  let mejorD = 0; const busca = (i) => { mejorD = 0; if (i + 2 >= N) return 0; let j = cabeza[llave(i)], n = cadena, mejor = 2; const tope = Math.min(258, N - i), lim = i - 32768; while (j >= 0 && j > lim && n-- > 0) { if (src[j + mejor] === src[i + mejor] && src[j] === src[i]) { let l = 0; while (l < tope && src[j + l] === src[i + l]) l++; if (l > mejor) { mejor = l; mejorD = i - j; if (l >= bastante || l === tope) break; } } const q = prev[j & 32767]; if (q >= j) break; j = q; } return mejorD ? mejor : 0; };
  const vuelca = (fin, hasta) => {
    const FL = new Uint32Array(286), FD = new Uint32Array(30); FL[256] = 1; for (let i = 0; i < k; i++) if (dist[i]) { FL[257 + LC[lit[i]]]++; FD[dc(dist[i])]++; } else FL[lit[i]]++;
    const ll = largos(FL, 15), dl = largos(FD, 15); if (!dl.some(Boolean)) dl[0] = 1; let nl = 286, nd = 30; while (nl > 257 && !ll[nl - 1]) nl--; while (nd > 1 && !dl[nd - 1]) nd--;
    const todo = [...ll.subarray(0, nl), ...dl.subarray(0, nd)], rle = [], FC = new Uint32Array(19); for (let i = 0; i < todo.length;) { const v = todo[i]; let n = 1; while (i + n < todo.length && todo[i + n] === v) n++; i += n; if (v === 0) { while (n >= 11) { const m = Math.min(n, 138); rle.push([18, m - 11, 7]); n -= m; } if (n >= 3) { rle.push([17, n - 3, 3]); n = 0; } } else { rle.push([v]); n--; while (n >= 3) { const m = Math.min(n, 6); rle.push([16, m - 3, 2]); n -= m; } } while (n-- > 0) rle.push([v]); } for (const [c] of rle) FC[c]++;
    const cl = largos(FC, 7); let nc = 19; while (nc > 4 && !cl[ORDEN[nc - 1]]) nc--; let peso = 17 + nc * 3; for (const [c, , e = 0] of rle) peso += cl[c] + e; for (let i = 0; i < 286; i++) peso += FL[i] * (ll[i] + (i > 256 ? LE[i - 257] : 0)); for (let i = 0; i < 30; i++) peso += FD[i] * (dl[i] + DE[i]);
    if (peso > (hasta - desde) * 8 + 40 + 40 * Math.ceil((hasta - desde) / 65535)) { for (let a = desde; a < hasta || a === desde;) { const n = Math.min(65535, hasta - a), ult = fin && a + n >= hasta; pon(ult ? 1 : 0, 1); pon(0, 2); if (bits) pon(0, 8 - bits); pon(n & 255, 8); pon(n >> 8, 8); pon(~n & 255, 8); pon((~n >> 8) & 255, 8); for (let i = 0; i < n; i++) pon(src[a + i], 8); a += n; if (!n) break; } }
    else { const lc = codigos(ll), dcod = codigos(dl), cc = codigos(cl); pon(fin ? 1 : 0, 1); pon(2, 2); pon(nl - 257, 5); pon(nd - 1, 5); pon(nc - 4, 4); for (let i = 0; i < nc; i++) pon(cl[ORDEN[i]], 3); for (const [c, v, e] of rle) { pon(cc[c], cl[c]); if (e) pon(v, e); } for (let i = 0; i < k; i++) if (dist[i]) { const a = LC[lit[i]], b = dc(dist[i]); pon(lc[257 + a], ll[257 + a]); if (LE[a]) pon(lit[i] - LB[a], LE[a]); pon(dcod[b], dl[b]); if (DE[b]) pon(dist[i] - DB[b], DE[b]); } else pon(lc[lit[i]], ll[lit[i]]); pon(lc[256], ll[256]); }
    k = 0; desde = hasta;
  };
  let i = 0, l = busca(0), d = mejorD; while (i < N) {
    mete(i); if (l < 3) { lit[k] = src[i]; dist[k++] = 0; i++; l = busca(i); d = mejorD; } else { let l2 = 0, d2 = 0; if (l < bastante && i + 1 < N) { l2 = busca(i + 1); d2 = mejorD; } if (l2 > l) { lit[k] = src[i]; dist[k++] = 0; i++; l = l2; d = d2; } else { lit[k] = l; dist[k++] = d; for (let q = 1; q < l; q++) mete(i + q); i += l; l = busca(i); d = mejorD; } } if (k === LOTE) vuelca(false, i);
  }
  vuelca(true, N); if (bits) pon(0, 8 - bits); return out.subarray(0, p);
}

function descomprimir(b, at = 0, tope = Infinity) {
  let out = new Uint8Array(Math.max(4096, b.length * 4)), n = 0, hold = 0, bits = 0; const lee = (k) => { while (bits < k) { if (at >= b.length) throw new Error('Datos comprimidos incompletos'); hold |= b[at++] << bits; bits += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; bits -= k; return v; };
  const cabe = (m) => { if (n + m > tope) throw new Error('Los datos ocupan demasiado'); if (n + m > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + m)); o.set(out); out = o; } }, arbol = (l) => { const c = new Uint16Array(16), off = new Uint16Array(16), s = new Uint16Array(l.length); for (const x of l) c[x]++; c[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + c[i - 1]; for (let i = 0; i < l.length; i++) if (l[i]) s[off[l[i]]++] = i; return { c, s }; };
  const sim = ({ c, s }) => { let cod = 0, pri = 0, idx = 0; for (let i = 1; i < 16; i++) { cod |= lee(1); const q = c[i]; if (cod - q < pri) return s[idx + cod - pri]; idx += q; pri = (pri + q) << 1; cod <<= 1; } throw new Error('Datos comprimidos estropeados'); };
  for (let fin = 0; !fin;) {
    fin = lee(1); const tipo = lee(2); if (tipo === 0) { hold = bits = 0; const m = b[at] | (b[at + 1] << 8); at += 4; cabe(m); out.set(b.subarray(at, at + m), n); at += m; n += m; continue; } if (tipo === 3) throw new Error('Datos comprimidos estropeados'); let L, D;
    if (tipo === 1) { const l = new Uint8Array(288); l.fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); L = arbol(l); D = arbol(new Uint8Array(30).fill(5)); } else { const nl = lee(5) + 257, nd = lee(5) + 1, nc = lee(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < nc; i++) cl[ORDEN[i]] = lee(3); const C = arbol(cl), l = new Uint8Array(nl + nd); for (let i = 0; i < l.length;) { const s = sim(C); if (s < 16) l[i++] = s; else { const v = s === 16 ? l[i - 1] : 0; let r = s === 16 ? 3 + lee(2) : s === 17 ? 3 + lee(3) : 11 + lee(7); while (r-- > 0) l[i++] = v; } } L = arbol(l.subarray(0, nl)); D = arbol(l.subarray(nl)); }
    for (;;) { const s = sim(L); if (s < 256) { cabe(1); out[n++] = s; } else if (s === 256) break; else { const a = s - 257, m = LB[a] + lee(LE[a]), q = sim(D), d = DB[q] + lee(DE[q]); if (d > n) throw new Error('Datos comprimidos estropeados'); cabe(m); for (let i = 0; i < m; i++, n++) out[n] = out[n - d]; } }
  } return out.subarray(0, n);
}

export const deflateRawSync = (b, { level = 6 } = {}) => Bufer.from(comprimir(b, level)), inflateRawSync = (b) => Bufer.from(descomprimir(b));
export function deflateSync(b, { level = 6 } = {}) { const c = comprimir(b, level), r = Bufer.alloc(c.length + 6); r[0] = 0x78; r[1] = 0x9c; r.set(c, 2); r.writeUInt32BE(adler(b), c.length + 2); return r; }
export const inflateSync = (b, { maxOutputLength = Infinity } = {}) => Bufer.from(descomprimir(b, 2, maxOutputLength));
export default { crc32, deflateSync, inflateSync, deflateRawSync, inflateRawSync };
