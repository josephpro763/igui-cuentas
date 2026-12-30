// Herramientas de lenguaje: limpiar, trocear, singularizar, quitar diminutivos y perdonar erratas.

// Minúsculas y sin tildes (la ñ se conserva: «caña» no es «cana»)
export const plain = (s) => String(s ?? '').toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ').normalize('NFC');

/** Trocea una frase: palabras, números, colores «#ff8800», medidas «64x64» y signos que separan ideas */
export function tokenize(text) {
  const out = [], re = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|\d+\s*[x×]\s*\d+|\d+[a-zñ]{1,4}\b|\d+(?:[.,]\d+)?(?=\s*(?:px|bpm|fps|seg|s\b|min|k\b))|[a-zñ]+(?:[-'][a-zñ0-9]+)*|\d+(?:[.,]\d+)?|[,;.:!?()+&"«»\n]/g, low = plain(text);
  for (let m; (m = re.exec(low));) out.push({ w: m[0].replace(/\s+/g, ''), at: m.index, sep: /^[,;.:!?()+&"«»\n]$/.test(m[0]) });
  return out;
}

// La palabra y sus singulares posibles
export function singulars(w) {
  const out = [w], add = (x) => { if (x.length > 1 && !out.includes(x)) out.push(x); };
  if (w.length > 3) {
    if (/ces$/.test(w)) add(w.slice(0, -3) + 'z'); if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/es$/.test(w)) { add(w.slice(0, -2)); add(w.slice(0, -1)); } else if (/s$/.test(w)) add(w.slice(0, -1));
  }
  return out;
}
// Posibles formas base de una palabra, de la más fiel a la más atrevida (diminutivos, cambio de género)
export function forms(w) {
  const out = singulars(w), add = (x) => { if (x.length > 1 && !out.includes(x)) out.push(x); };
  for (const b of [...out]) {
    let m;
    if ((m = /^(.{2,})(?:ec|c)it([oa])$/.exec(b))) { add(m[1]); add(m[1] + m[2]); add(m[1] + 'e'); add(m[1] + (m[2] === 'a' ? 'o' : 'a')); }
    if ((m = /^(.{2,})(?:it|ill|ic|uel)([oa])$/.exec(b))) { const r = m[1]; add(r + m[2]); add(r); add(r + 'e'); add(r + (m[2] === 'a' ? 'o' : 'a')); if (/qu$/.test(r)) add(r.slice(0, -2) + 'c' + m[2]); if (/gu$/.test(r)) add(r.slice(0, -1) + m[2]); if (/c$/.test(r)) add(r.slice(0, -1) + 'z' + m[2]); }
    if ((m = /^(.{3,})(?:ot|az|on|az)([oa])$/.exec(b))) add(m[1] + m[2]);
    if ((m = /^(.{3,})a$/.exec(b))) { add(m[1] + 'o'); add(m[1]); }
  }
  return out;
}

// Distancia de Damerau-Levenshtein con tope: letras cambiadas, de más, de menos o bailadas
export function distance(a, b, max = 3) {
  if (a === b) return 0; const n = a.length, m = b.length; if (Math.abs(n - m) > max) return max + 1;
  let p2 = [], p1 = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const row = [i]; let low = i;
    for (let j = 1; j <= m; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1; let v = Math.min(p1[j] + 1, row[j - 1] + 1, p1[j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      row.push(v); if (v < low) low = v;
    }
    if (low > max) return max + 1; p2 = p1; p1 = row;
  }
  return p1[m];
}
// Como suena en español: b/v, c/z/s, ll/y, g/j, h muda, k/qu
export const sound = (w) => w.replace(/h/g, '').replace(/v/g, 'b').replace(/qu(?=[ei])/g, 'k').replace(/c(?=[ei])/g, 's').replace(/[cq]/g, 'k').replace(/z/g, 's').replace(/ll/g, 'y').replace(/g(?=[ei])/g, 'j').replace(/gu(?=[ei])/g, 'g').replace(/x/g, 's').replace(/w/g, 'gu').replace(/(.)\1+/g, '$1');

// Qué letras lleva una palabra, en 27 bits: cada errata cambia como mucho una, así que se descarta sin medir la distancia
const letters = (w) => { let m = 0; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i); m |= 1 << (c >= 97 && c <= 122 ? c - 97 : 26); } return m; };
const count = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const faces = new Map(), faceOf = (w) => { let f = faces.get(w); if (!f) { const s = sound(w); faces.set(w, f = { s, w: letters(w), m: letters(s) }); } return f; };
const near = (a, b, limit) => count(a & ~b) <= limit && count(b & ~a) <= limit;

/** La palabra conocida más parecida, o null. `list` = [[texto, valor]] */
export function closest(word, list, { loose = false } = {}) {
  if (word.length < 4) return null; const limit = loose ? Math.max(2, Math.floor(word.length / 3)) : word.length < 8 || /(ando|iendo|mente|cion)$/.test(word) ? 1 : 2, s = sound(word), wm = letters(word), sm = letters(s); let best = null, score = Infinity;
  for (const [text, value] of list) {
    if (Math.abs(text.length - word.length) > limit) continue; const f = faceOf(text), t = f.s, d = s === t ? 0.4 : Math.min(near(wm, f.w, limit) ? distance(word, text, limit) : 99, near(sm, f.m, limit) ? distance(s, t, limit) + 0.5 : 99); if (d > limit) continue;
    if (!loose && word.length === 4 && d >= 1 && text.length === 4 && [...word].sort().join('') !== [...text].sort().join('')) continue; // «logo» no es «lobo», pero «gaot» sí es «gato»
    const v = d + (word[0] === text[0] ? 0 : 0.6) + Math.abs(text.length - word.length) * 0.05; if (v < score) { score = v; best = { text, value, distance: d }; }
  }
  return best && score <= limit + 0.3 ? best : null;
}

const CARDINAL = { __proto__: null, un: 1, una: 1, uno: 1, unos: 0, unas: 0, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, dieciseis: 16, veinte: 20, veinticuatro: 24, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, noventa: 90, cien: 100, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, thirty: 30, sixty: 60, a: 1, an: 1 };
export const numberOf = (w) => (/^\d+([.,]\d+)?$/.test(w) ? parseFloat(w.replace(',', '.')) : w === 'a' ? undefined : CARDINAL[w]);

export const slug = (s) => plain(s).replace(/ñ/g, 'n').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'sin-nombre';
export const camel = (s) => { const p = plain(s).replace(/ñ/g, 'n').split(/[^a-z0-9]+/).filter(Boolean); return p.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('').slice(0, 40) || 'cosa'; };
export const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const listText = (a, y = 'y') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${y === 'y' && /^h?i(?!e)/.test(plain(a[a.length - 1])) ? 'e' : y} ${a[a.length - 1]}`);
