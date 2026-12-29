// Teoría musical: escalas, acordes en números romanos y conducción de voces.

export const NOTE_NAMES = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
export const LETTERS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11, do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };

export const MODES = {
  mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], armonica: [0, 2, 3, 5, 7, 8, 11], dorico: [0, 2, 3, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10],
  lidio: [0, 2, 4, 6, 7, 9, 11], mixolidio: [0, 2, 4, 5, 7, 9, 10], arabe: [0, 1, 4, 5, 7, 8, 10], locrio: [0, 1, 3, 5, 6, 8, 10],
  pentamayor: [0, 2, 4, 7, 9], pentamenor: [0, 3, 5, 7, 10], blues: [0, 3, 5, 6, 7, 10], hirajoshi: [0, 2, 3, 7, 8], miyako: [0, 1, 5, 7, 8], tonos: [0, 2, 4, 6, 8, 10],
};
export const MODE_NAMES = { mayor: 'mayor', menor: 'menor', armonica: 'menor armónica', dorico: 'dórico', frigio: 'frigio', lidio: 'lidio', mixolidio: 'mixolidio', arabe: 'frigio dominante', locrio: 'locrio', pentamayor: 'pentatónica mayor', pentamenor: 'pentatónica menor', blues: 'blues', hirajoshi: 'hirajoshi', miyako: 'miyako-bushi', tonos: 'tonos enteros' };
export const isMinor = (mode) => MODES[mode].includes(3) && !MODES[mode].includes(4);

const mod12 = (n) => ((n % 12) + 12) % 12;
const ROMAN = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 };
const SHAPES = {
  '': [], 7: [10], maj7: [11], 9: [10, 14], maj9: [11, 14], add9: [14], 6: [9], 69: [9, 14], 11: [10, 14, 17], 13: [10, 14, 21], '7b9': [10, 13],
};

// «V7», «bVImaj7», «ii7», «viidim», «Isus4», «i5», «IV/5»… → { root, tones: semitonos sobre la tónica, bass }
export function parseChord(symbol, mode = 'mayor') {
  const m = /^([b#]?)(vii|vi|iv|v|iii|ii|i|VII|VI|IV|V|III|II|I)([a-z0-9]*)(?:\/([1357]))?$/.exec(symbol);
  if (!m) throw new Error('Acorde desconocido: ' + symbol);
  const [, acc, num, kind, slash] = m, base = isMinor(mode) ? MODES.menor : MODES.mayor;
  const root = mod12(base[ROMAN[num.toLowerCase()]] + (acc === 'b' ? -1 : acc === '#' ? 1 : 0)), minor = num === num.toLowerCase();
  let shape;
  if (kind === 'dim') shape = [0, 3, 6]; else if (kind === 'dim7') shape = [0, 3, 6, 9]; else if (kind === 'm7b5') shape = [0, 3, 6, 10]; else if (kind === 'aug') shape = [0, 4, 8]; else if (kind === '5') shape = [0, 7];
  else if (kind === 'sus4') shape = [0, 5, 7]; else if (kind === 'sus2') shape = [0, 2, 7]; else if (kind === '7sus') shape = [0, 5, 7, 10]; else if (kind === '9sus') shape = [0, 5, 7, 10, 14];
  else if (SHAPES[kind]) shape = [0, minor ? 3 : 4, 7, ...SHAPES[kind]]; else throw new Error('Acorde desconocido: ' + symbol);
  const step = { 1: 0, 3: 1, 5: 2, 7: 3 }[slash || 1];
  return { symbol, root, shape, pcs: shape.map((s) => mod12(root + s)), bass: mod12(root + (shape[step] ?? 0)) };
}

// Escala que suena bien sobre un acorde: la del modo, corregida con las notas del propio acorde
export function scaleOver(chord, mode) {
  const set = new Set(MODES[mode]);
  for (const pc of chord.pcs) if (!set.has(pc)) {
    for (const near of [mod12(pc - 1), mod12(pc + 1)]) if (set.has(near) && !chord.pcs.includes(near)) set.delete(near);
    set.add(pc);
  }
  return [...set].sort((a, b) => a - b);
}

// Todas las notas MIDI de un conjunto de alturas entre lo y hi
export function notesIn(pcs, key, lo, hi) {
  const out = []; for (let n = lo; n <= hi; n++) if (pcs.includes(mod12(n - key))) out.push(n);
  return out;
}
export const nearest = (list, n) => list.reduce((best, v) => (Math.abs(v - n) < Math.abs(best - n) ? v : best), list[0]);

// Coloca un acorde en el registro pedido moviendo cada voz lo menos posible
export function voicing(chord, key, prev, lo, size = 4) {
  let shape = [...chord.shape];
  if (shape.length > size) shape = shape.filter((s) => s !== 0); // la fundamental la pone el bajo
  if (shape.length > size) shape = shape.filter((s) => s !== 7);
  shape = shape.slice(-size);
  const pcs = [...new Set(shape.map((s) => mod12(chord.root + s)))].sort((a, b) => a - b);
  let best = null, cost = Infinity;
  for (let inv = 0; inv < pcs.length; inv++) for (const oct of [0, 12]) {
    const v = []; let n = lo + mod12(pcs[inv] + key - lo) + oct; v.push(n);
    for (let k = 1; k < pcs.length; k++) { const want = pcs[(inv + k) % pcs.length]; n += mod12(want + key - n) || 12; v.push(n); }
    const mid = v.reduce((a, b) => a + b, 0) / v.length;
    let c = Math.abs(mid - (lo + 8)) * 0.35;
    if (prev) for (let k = 0; k < v.length; k++) c += Math.min(...prev.map((p) => Math.abs(p - v[k])));
    if (v[1] - v[0] < 3 && v[0] < 55) c += 3; // en el grave las voces juntas suenan turbias
    if (c < cost) { cost = c; best = v; }
  }
  return best;
}

export const noteName = (n) => NOTE_NAMES[mod12(n)] + (Math.floor(n / 12) - 1);
