// Personas desde cero: nadie parte de un modelo hecho. Se dice cómo es (edad, piel, pelo, cara, ropa…) y se construye.
// Lo que no se dice, se lo inventa Igui con su semilla (`inventaPersona`), así que dos niños nunca salen iguales.
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex, hexToLch } from '../core/color.js';
import { Rng } from '../core/rng.js';
import { dark, pale } from './creatures.js';
import { attach, robe, elfEars, SKINS } from './people.js';

import { escribe } from './signs.js';
import * as items from './items.js';

const W = items.wear;

// ---------------------------------------------------------------- lo que se puede elegir (valor → nombre)

export const PERSONA = {
  quien: { chico: 'Chico', chica: 'Chica' },
  edad: { bebe: 'Bebé', nino: 'Niño o niña', joven: 'Joven', adulto: 'Persona adulta', mayor: 'Persona mayor' },
  cuerpo: { normal: 'Normal', delgado: 'Delgado', gordito: 'Gordito', fuerte: 'Fuerte' },
  estatura: { normal: 'Normal', alto: 'Alto', bajo: 'Bajito' },
  peinado: { corto: 'Corto', flequillo: 'Con flequillo', lado: 'De lado', tupe: 'Tupé', picos: 'De punta', rapado: 'Rapado', cresta: 'Cresta', rizado: 'Rizado', afro: 'Afro', bob: 'Melenita', largo: 'Largo', ondulado: 'Largo con ondas', coleta: 'Una coleta', coletas: 'Dos coletas', trenzas: 'Trenzas', mono: 'Un moño', monos: 'Dos moños', calvo: 'Sin pelo' },
  mirada: { normal: 'Normales', grandes: 'Grandes', felices: 'Cerrados y felices', dormida: 'Durmiendo', brillo: 'Que brillan' },
  boca: { sonrisa: 'Sonrisa', risa: 'Risa', recta: 'Seria', triste: 'Triste', enfado: 'Enfado', sorpresa: 'Sorpresa', lengua: 'Sacando la lengua', colmillos: 'Con colmillos' },
  barba: { no: 'Sin barba', bigote: 'Bigote', perilla: 'Perilla', corta: 'Barba corta', larga: 'Barba larga' },
  orejas: { normales: 'Normales', elfo: 'De elfo' },
  arriba: { camiseta: 'Camiseta', tirantes: 'De tirantes', camisa: 'Camisa', jersey: 'Jersey', sudadera: 'Sudadera', chaleco: 'Chaleco', chaqueta: 'Chaqueta', abrigo: 'Abrigo', traje: 'Traje', bata: 'Bata', peto: 'Peto', vestido: 'Vestido', tunica: 'Túnica', kimono: 'Kimono', heroe: 'Traje de héroe', armadura: 'Armadura' },
  abajo: { pantalon: 'Pantalón', corto: 'Pantalón corto', falda: 'Falda', faldaLarga: 'Falda larga', mallas: 'Mallas' },
  pies: { zapatillas: 'Zapatillas', botas: 'Botas', zapatos: 'Zapatos', sandalias: 'Sandalias', descalzo: 'Descalzo' },
  dibujo: { liso: 'Lisa', rayas: 'Rayas', verticales: 'Rayas de pie', cuadros: 'Cuadros', lunares: 'Lunares', manchas: 'Manchas', estrellas: 'Estrellas', degradado: 'Dos colores', arcoiris: 'Arcoíris' },
  pecho: { no: 'Nada', estrella: 'Estrella', corazon: 'Corazón', rayo: 'Rayo', flor: 'Flor', cara: 'Carita', texto: 'Letra o número' },
};
export const TONOS_PIEL = { palida: '#fbe0cc', clara: SKINS.clara, media: '#e6ab7c', morena: '#c68352', oscura: '#985b36', muyOscura: '#734226' };

const hexOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const una = (tabla, v, def) => (typeof v === 'string' && Object.hasOwn(tabla, v) ? v : def);
const TRAZO = { stripes: 'rayas', spots: 'manchas', speckle: 'lunares', dots: 'lunares', starlets: 'estrellas', checker: 'cuadros', stars: 'estrellas', gradient: 'degradado', scales: 'manchas', marble: 'manchas' };
const prenda = (v, tabla, def) => { const o = typeof v === 'string' ? { tipo: v } : v && typeof v === 'object' && !Array.isArray(v) ? v : {}, r = { tipo: una(tabla, o.tipo, def) }; for (const k of ['color', 'color2']) if (hexOk(o[k])) r[k] = o[k]; const d = una(PERSONA.dibujo, TRAZO[o.dibujo] || o.dibujo); if (d) r.dibujo = d; return r; };

/** Revisa lo elegido: lo que no vale se cambia por lo normal; nunca falla */
export function limpiaPersona(q = {}) {
  const o = { quien: una(PERSONA.quien, q.quien, 'chico'), edad: una(PERSONA.edad, q.edad, 'nino'), cuerpo: una(PERSONA.cuerpo, q.cuerpo, 'normal'), estatura: una(PERSONA.estatura, q.estatura, 'normal') }, ella = o.quien === 'chica', bebe = o.edad === 'bebe', mayor = o.edad === 'mayor';
  o.piel = hexOk(q.piel) ? q.piel : TONOS_PIEL[q.piel] || TONOS_PIEL.clara; o.arco = q.pelo === 'arcoiris'; o.pelo = hexOk(q.pelo) ? q.pelo : o.arco ? '#b06ad0' : mayor ? '#e6e2e8' : '#5a3a2a'; o.ojos = hexOk(q.ojos) ? q.ojos : null;
  o.peinado = una({ ...PERSONA.peinado, bebe: 1 }, q.peinado, bebe ? 'bebe' : mayor ? (ella ? 'mono' : 'lado') : ella ? 'coletas' : 'corto'); o.mirada = una(PERSONA.mirada, q.mirada, 'normal'); o.boca = una(PERSONA.boca, q.boca, 'sonrisa'); o.barba = una(PERSONA.barba, q.barba, 'no'); o.orejas = una(PERSONA.orejas, q.orejas, 'normales');
  o.arriba = prenda(q.arriba, PERSONA.arriba, ella && !mayor && !bebe ? 'vestido' : mayor ? 'chaleco' : 'camiseta'); o.abajo = prenda(q.abajo, PERSONA.abajo, 'pantalon'); o.pies = prenda(q.pies, PERSONA.pies, bebe ? 'descalzo' : mayor ? 'zapatos' : 'zapatillas');
  // Los atajos de un pedido corriente («un niño azul», «de rayas»): van a la ropa de arriba
  if (hexOk(q.color)) o.arriba.color = q.color; if (hexOk(q.color2)) o.arriba.color2 = q.color2; const d = una(PERSONA.dibujo, TRAZO[q.dibujo] || q.dibujo); if (d) o.arriba.dibujo = d; if (hexOk(q.pantalon)) o.abajo.color = q.pantalon;
  const t = q.tonos && typeof q.tonos === 'object' ? q.tonos : {}; if (hexOk(t.pelo)) o.pelo = t.pelo; if (hexOk(t.piel)) o.piel = t.piel; if (hexOk(t.ojos)) o.ojos = t.ojos; if (hexOk(t.ropa)) o.arriba.color = t.ropa; if (hexOk(t.pantalon)) o.abajo.color = t.pantalon; if (hexOk(t.botas)) o.pies.color = t.botas; if (hexOk(t.guantes)) o.guantes = t.guantes; else if (hexOk(q.guantes)) o.guantes = q.guantes;
  o.arriba.color ||= o.arriba.tipo === 'bata' ? '#fbfbf8' : ella ? '#ff8fb4' : '#f2a53d'; o.abajo.color ||= ['traje', 'heroe'].includes(o.arriba.tipo) ? o.arriba.color : '#4a6fb8'; o.pies.color ||= '#d8403a';
  o.pecho = una(PERSONA.pecho, q.pecho, 'no'); if (q.texto !== undefined && q.texto !== null && String(q.texto).trim()) { o.pecho = 'texto'; o.texto = String(q.texto).trim().slice(0, 4); } if (o.pecho === 'texto' && !o.texto) o.pecho = 'no';
  for (const k of ['pecas', 'mofletes', 'pestanas', 'cinturon', 'nariz']) if (typeof q[k] === 'boolean') o[k] = q[k]; else if (k === 'cinturon' && hexOk(q[k])) o[k] = q[k];
  for (const k of ['cabezon', 'narizLarga', 'rota', 'pataPalo']) if (q[k] === true) o[k] = true; o.mofletes ??= true; o.pestanas ??= ella; o.gorro = !!q.gorro; o.nombre = typeof q.nombre === 'string' ? q.nombre : null; return o;
}

// ---------------------------------------------------------------- telas

const claro = (c) => hexToLch(c)[0] > 0.86;
function tela({ color, color2, dibujo = 'liso' }) {
  const b = color2 || (claro(color) ? '#5b8fd8' : '#fdf6e4'), m = { color, rough: 0.88 };
  switch (dibujo) {
    case 'rayas': return { ...m, color2: b, pattern: 'stripes', axis: 'y', scale: 13, amount: 0.42, wobble: 0 };
    case 'verticales': return { ...m, color2: b, pattern: 'stripes', axis: 'x', scale: 12, amount: 0.42, wobble: 0 };
    case 'cuadros': return { ...m, color2: color2 || dark(color, claro(color) ? 0.24 : 0.13), pattern: 'checker', scale: 9.5 };
    case 'lunares': return { ...m, color2: b, pattern: 'dots', scale: 6.6, amount: 0.56 };
    case 'manchas': return { ...m, color2: color2 || dark(color, 0.16), pattern: 'spots', scale: 6, amount: 0.55 };
    case 'estrellas': return { ...m, color2: color2 || '#ffe27a', pattern: 'starlets', scale: 5.4, amount: 0.8 };
    case 'degradado': return { ...m, color2: color2 || shiftHex(color, { light: claro(color) ? -0.25 : 0.2, hue: 40 }), pattern: 'gradient', axis: 'y', from: 0.34, to: 0.74 };
    case 'arcoiris': return { base: 'arcoiris', rough: 0.88, from: 0.2, to: 0.84 };
    default: return m;
  }
}

// ---------------------------------------------------------------- pelo

const PELO = 'pelo';
function peinar(s, estilo, { gorro = false, goma = '#ff6f91' } = {}) {
  if (estilo === 'calvo') return s;
  s.soft('pelo', 0.045).set({ bone: 'cabeza' });
  const L = (path, o) => s.limb(path, PELO, o), cap = (k = 1) => s.ball([0, 1.17, -0.02], [0.36 * k, 0.33 * k, 0.345 * k], PELO).cut('ball', { at: [0, 1.0, 0.33], size: [0.31, 0.255, 0.33], blend: 0.03 }, PELO).cut('box', { at: [0, 0.72, 0.1], size: [1, 0.44, 1], round: 0.02 }, PELO), mechon = (o) => L([[-0.02, 1.38, 0.2, 0.1], [0.12, 1.24, 0.29, 0.03]], o);
  switch (estilo) {
    case 'bebe': s.ball([0, 1.2, -0.03], [0.34, 0.27, 0.325], PELO).cut('box', { at: [0, 0.98, 0.2], size: [1.2, 0.56, 1.2], round: 0.05, rot: [-24, 0, 0] }, PELO); s.hard().tube([[0, 1.43, 0.12, 0.034], [0.02, 1.53, 0.16, 0.03], [0.07, 1.53, 0.24, 0.024], [0.06, 1.46, 0.25, 0.012]], PELO, { bone: 'cabeza' }); return s;
    case 'rapado': s.ball([0, 1.15, -0.02], [0.346, 0.324, 0.322], PELO).cut('ball', { at: [0, 1.02, 0.31], size: [0.32, 0.29, 0.34], blend: 0.02 }, PELO).cut('box', { at: [0, 0.7, 0], size: [1, 0.62, 1], round: 0.02 }, PELO); break;
    case 'flequillo': cap(1.02); s.box([0, 1.3, 0.25], [0.44, 0.14, 0.14], PELO, { round: 0.05, rot: [-12, 0, 0] }); L([[0.29, 1.2, 0.08, 0.09], [0.32, 1.04, 0.07, 0.05]], { mirror: true }); break;
    case 'lado': cap(1.01); L([[0.2, 1.42, 0.1, 0.1], [-0.04, 1.4, 0.23, 0.095], [-0.25, 1.25, 0.24, 0.05]]); L([[0.2, 1.4, 0.12, 0.08], [0.3, 1.24, 0.17, 0.03]]); break;
    case 'tupe': cap(1.0); L([[-0.14, 1.4, 0.18, 0.11], [0.0, 1.5, 0.28, 0.12], [0.15, 1.53, 0.14, 0.05]]); L([[0.14, 1.4, 0.16, 0.1], [0.2, 1.5, 0.18, 0.06], [0.22, 1.5, 0.04, 0.02]]); break;
    case 'picos': cap(); for (const [a, b, d, e, f, g] of [[0, 1.42, 0.05, 0, 1.72, 0.06], [0.17, 1.38, 0, 0.36, 1.62, -0.02], [-0.17, 1.38, 0, -0.36, 1.62, -0.02], [0.27, 1.24, -0.04, 0.5, 1.36, -0.08], [-0.27, 1.24, -0.04, -0.5, 1.36, -0.08], [0, 1.34, -0.2, 0.04, 1.54, -0.42], [0.14, 1.2, -0.26, 0.28, 1.26, -0.5], [-0.14, 1.2, -0.26, -0.28, 1.26, -0.5], [-0.1, 1.36, 0.2, -0.2, 1.2, 0.34], [0.05, 1.37, 0.2, 0.1, 1.21, 0.35]]) L([[a, b, d, 0.12], [e, f, g, 0.008]]); break;
    case 'cresta': s.ball([0, 1.16, -0.03], [0.342, 0.32, 0.325], PELO).cut('ball', { at: [0, 1.02, 0.31], size: [0.32, 0.29, 0.34], blend: 0.02 }, PELO).cut('box', { at: [0, 0.7, 0], size: [1, 0.6, 1], round: 0.02 }, PELO); for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.4; L([[0, 1.15 + Math.cos(a) * 0.31, -Math.sin(a) * 0.31, 0.075], [0, 1.15 + Math.cos(a) * 0.62, -Math.sin(a) * 0.6, 0.02]]); } break;
    case 'rizado': case 'afro': { const big = estilo === 'afro', R = big ? 0.43 : 0.36, r = big ? 0.13 : 0.105, n = big ? 40 : 34; s.ball([0, big ? 1.21 : 1.15, big ? -0.04 : 0], big ? [0.42, 0.41, 0.4] : [0.34, 0.33, 0.33], PELO); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.4, z = Math.cos(a) * q; if ((z > 0.25 && y < 0.42) || y < (big ? -0.6 : -0.55)) continue; s.ball([Math.sin(a) * q * R, (big ? 1.22 : 1.18) + y * R, z * R - (big ? 0.03 : 0)], r, PELO, { blend: 0.02 }); } s.cut('ball', { at: [0, 1.02, 0.33], size: [0.29, 0.24, 0.3], blend: 0.03 }, PELO); break; }
    case 'bob': cap(1.05); L([[0.28, 1.14, 0.02, 0.11], [0.3, 0.94, 0.05, 0.1]], { mirror: true }); L([[0, 1.08, -0.18, 0.24], [0, 0.96, -0.16, 0.2]]); s.box([0, 1.31, 0.25], [0.42, 0.13, 0.14], PELO, { round: 0.05, rot: [-12, 0, 0] }); break;
    case 'largo': cap(1.02); L([[0, 1.1, -0.2, 0.24], [0, 0.72, -0.2, 0.2], [0, 0.52, -0.18, 0.09]]); L([[0.27, 1.16, 0.06, 0.1], [0.3, 0.88, 0.08, 0.08], [0.27, 0.68, 0.1, 0.03]], { mirror: true }); for (const x of [-0.14, 0.02]) L([[x, 1.38, 0.18, 0.09], [x + (x < 0 ? -0.06 : 0.12), 1.23, 0.29, 0.035]]); break;
    case 'ondulado': cap(1.03); L([[0, 1.12, -0.2, 0.25], [0, 0.84, -0.24, 0.24], [0, 0.58, -0.2, 0.13]]); L([[0.29, 1.16, 0.05, 0.1], [0.37, 1.0, 0.07, 0.085], [0.28, 0.84, 0.1, 0.085], [0.36, 0.68, 0.08, 0.06], [0.3, 0.58, 0.08, 0.02]], { mirror: true }); L([[0.12, 1.42, 0.14, 0.09], [-0.08, 1.36, 0.26, 0.07], [-0.26, 1.2, 0.22, 0.03]]); break;
    case 'coleta': cap(1.01); L([[0, 1.36, -0.26, 0.08], [0.02, 1.42, -0.43, 0.12], [0.03, 1.16, -0.56, 0.115], [0, 0.86, -0.5, 0.02]]); mechon({ mirror: true }); break;
    case 'coletas': cap(1.01); L([[0.32, 1.22, -0.06, 0.09], [0.46, 1.1, -0.06, 0.12], [0.5, 0.86, -0.02, 0.09], [0.46, 0.7, 0.02, 0.02]], { mirror: true }); mechon({ mirror: true }); break;
    case 'trenzas': cap(1.02); for (let i = 0; i < 5; i++) s.ball([0.345 + (i % 2 ? 0.018 : -0.012), 1.02 - i * 0.092, 0.05 + i * 0.012], [0.08 - i * 0.005, 0.062, 0.075 - i * 0.004], PELO, { mirror: true, blend: 0.012 }); L([[0.345, 0.56, 0.1, 0.03], [0.35, 0.47, 0.11, 0.045]], { mirror: true, blend: 0.01 }); mechon({ mirror: true }); break;
    case 'mono': cap(1.01); s.ball([0, 1.5, -0.12], [0.15, 0.14, 0.15], PELO); mechon({ mirror: true }); break;
    case 'monos': cap(1.01); s.ball([0.25, 1.45, -0.05], [0.135, 0.13, 0.135], PELO, { mirror: true, blend: 0.02 }); mechon({ mirror: true }); break;
    default: cap(); for (const [x, y] of [[-0.17, 1.3], [-0.03, 1.31], [0.12, 1.3]]) L([[x, y + 0.05, 0.2, 0.09], [x + 0.06, y - 0.07, 0.3, 0.03]]);
  }
  if (gorro) s.cut('box', { at: [0, 1.88, 0], size: [2.4, 1.02, 2.4], round: 0.01 }, PELO); // debajo de un sombrero no asoma nada por arriba
  s.hard().set({ bone: 'cabeza' });
  if (estilo === 'coleta' && !gorro) s.torus([0.01, 1.4, -0.34], 0.085, 0.03, goma, { rot: [20, 0, 0] });
  if (estilo === 'coletas') s.ball([0.36, 1.2, -0.06], 0.066, goma, { mirror: true });
  if (estilo === 'trenzas') s.torus([0.347, 0.565, 0.1], 0.036, 0.02, goma, { rot: [90, 0, 0], mirror: true });
  if (estilo === 'mono' && !gorro) s.torus([0, 1.42, -0.1], 0.115, 0.024, goma, { rot: [80, 0, 0] });
  if (estilo === 'monos' && !gorro) s.torus([0.21, 1.375, -0.035], 0.09, 0.022, goma, { rot: [80, 0, -32], mirror: true });
  return s;
}

// ---------------------------------------------------------------- cara

const zCara = (x, y) => { const q = 1 - (x / 0.335) ** 2 - ((y - 1.13) / 0.315) ** 2, j = 1 - (x / 0.24) ** 2 - ((y - 1.0) / 0.16) ** 2; return Math.max(q > 0 ? 0.02 + 0.31 * Math.sqrt(q) : 0, j > 0 ? 0.09 + 0.22 * Math.sqrt(j) : 0); };
function rostro(s, o) {
  const tinta = '#2f2230', labio = shiftHex(o.piel, { light: -0.26, chroma: 1.5, hue: -12 }), z = zCara; s.set({ bone: 'cabeza' });
  if (o.mirada === 'grandes') s.eye([0.132, 1.105, 0.31], 0.082, { style: 'big', iris: o.ojos || '#4a86c8', color: tinta, dir: [0.26, 0, 1], tall: 1.32, mirror: true });
  else if (o.mirada === 'felices' || o.mirada === 'dormida') s.eye([0.13, 1.1, 0.325], 0.062, { style: 'closed', happy: o.mirada === 'felices', color: tinta, dir: [0.26, 0, 1], mirror: true });
  else if (o.mirada === 'brillo') s.eye([0.128, 1.1, 0.318], 0.056, { style: 'glow', color: o.ojos || '#7ce8ff', dir: [0.26, 0, 1], tall: 1.5, mirror: true });
  else s.eye([0.125, 1.1, 0.318], 0.056, { style: 'dot', color: tinta, iris: o.ojos, dir: [0.26, 0, 1], tall: 1.5, mirror: true });
  const M = (p, r = 0.0105) => s.line(p, r, labio, { mirror: true }), hueco = '#7a2b38';
  switch (o.boca) {
    case 'risa': s.extrude([0, 0.99, 0.316], [[-0.082, 0.012], [-0.07, -0.03], [-0.035, -0.062], [0, -0.07], [0.035, -0.062], [0.07, -0.03], [0.082, 0.012]], 0.03, hueco, { bevel: 0.006, rot: [6, 0, 0] }).ball([0, 0.94, 0.33], [0.036, 0.018, 0.012], '#f07a86'); break;
    case 'recta': M([[0, 0.968, 0.334], [0.062, 0.968, 0.327]]); break;
    case 'triste': M([[0, 0.985, 0.334], [0.045, 0.98, 0.33], [0.08, 0.957, 0.315]]); break;
    case 'enfado': M([[0, 0.978, 0.334], [0.04, 0.975, 0.331], [0.072, 0.96, 0.32]], 0.012); break;
    case 'sorpresa': s.ball([0, 0.962, 0.326], [0.03, 0.038, 0.014], hueco); break;
    case 'lengua': M([[0, 0.968, 0.333], [0.045, 0.97, 0.328], [0.078, 0.99, 0.315]]); s.ball([0.03, 0.945, 0.332], [0.03, 0.036, 0.014], '#f07a86'); break;
    case 'colmillos': M([[0, 0.97, 0.333], [0.085, 0.975, 0.315]]); s.cone([0.05, 0.968, 0.325], 0.014, 0.05, '#ffffff', { rot: [180, 0, 0], mirror: true, seg: 6 }); break;
    default: M([[0, 0.965, 0.333], [0.045, 0.967, 0.328], [0.078, 0.987, 0.315]]);
  }
  if (o.mofletes) { const k = o.edad === 'bebe' ? 1.25 : 1; s.ball([0.205, 1.0, 0.262], [0.045 * k, 0.025 * k, 0.02], shiftHex(o.piel, { light: -0.05, hue: -22, chroma: 1.5 }), { mirror: true }); }
  if (o.pecas) for (const [x, y] of [[0.13, 1.024], [0.172, 1.036], [0.214, 1.028], [0.152, 1.0], [0.194, 1.006]]) s.ball([x, y, z(x, y)], [0.0105, 0.0105, 0.006], shiftHex(o.piel, { light: -0.17, chroma: 1.35, hue: -6 }), { mirror: true });
  if (o.narizLarga) s.limb([[0, 1.06, 0.31, 0.034], [0, 1.03, 0.44, 0.03], [0, 1.0, 0.53, 0.012]], shiftHex(o.piel, { light: -0.03, chroma: 1.2, hue: -10 })); else if (o.nariz) s.ball([0, 1.035, 0.334], [0.026, 0.022, 0.024], shiftHex(o.piel, { light: -0.04, chroma: 1.25, hue: -10 }));
  if (o.pestanas && ['normal', 'grandes'].includes(o.mirada)) { const g = o.mirada === 'grandes'; for (const [x, y, d] of [[g ? 0.205 : 0.176, g ? 1.18 : 1.168, 0.03], [g ? 0.218 : 0.186, g ? 1.15 : 1.142, 0.034]]) s.line([[x, y, g ? 0.292 : 0.312], [x + d, y + 0.024, g ? 0.272 : 0.296]], 0.009, tinta, { mirror: true }); }
  if (o.edad !== 'bebe') { const c = o.edad === 'mayor' ? pale(o.pelo, 0) : dark(o.pelo, 0.02), up = o.mirada === 'grandes' ? 0.022 : 0, [a, b] = o.boca === 'enfado' ? [1.19, 1.235] : o.boca === 'triste' ? [1.232, 1.203] : o.boca === 'sorpresa' ? [1.235, 1.245] : [1.215, 1.225]; s.line([[0.07, a + up, 0.316 - up * 0.4], [0.18, b + up, 0.285 - up * 0.4]], o.quien === 'chica' ? 0.0105 : 0.0135, c, { mirror: true }); }
  if (o.edad === 'mayor') s.line([[0.1, 1.012, z(0.1, 1.012)], [0.155, 1.006, z(0.155, 1.006)]], 0.006, shiftHex(o.piel, { light: -0.1 }), { mirror: true });
  if (o.barba === 'bigote') attach(s, W.bigote({ color: o.pelo }), 'cara', { scale: 0.78 });
  if (o.barba === 'larga') attach(s, W.barba({ color: o.pelo }), 'cara', { move: [0, 0.03, 0], scale: 0.96 });
  if (o.barba === 'perilla') { s.soft('barba', 0.02).ball([0, 0.88, 0.268], [0.074, 0.08, 0.055], PELO).hard(); attach(s, W.bigote({ color: o.pelo }), 'cara', { scale: 0.62 }); }
  if (o.barba === 'corta') s.soft('barba', 0.02).ball([0, 1.02, 0.045], [0.338, 0.225, 0.3], PELO).cut('box', { at: [0, 1.29, 0], size: [1, 0.5, 1], round: 0.03 }, PELO).cut('ball', { at: [0, 1.03, 0.37], size: [0.215, 0.105, 0.2], blend: 0.02 }, PELO).hard();
  if (o.orejas === 'elfo') elfEars(s);
  return s.set({ bone: undefined });
}

// ---------------------------------------------------------------- dibujos del pecho

const RAYO = [[0.02, 0.1], [-0.052, -0.012], [-0.006, -0.012], [-0.026, -0.1], [0.052, 0.022], [0.006, 0.022], [0.034, 0.1]].reverse();
function emblema(s, o, zf) {
  if (o.pecho === 'no') return s; const c = claro(o.arriba.color) ? '#e2574c' : '#fff3c4', at = [0, 0.645, zf + 0.004], b = { bone: 'torso', bevel: 0.006 };
  if (o.pecho === 'estrella') return s.extrude(at, items.star(5, 0.082, 0.5), 0.024, claro(o.arriba.color) ? '#f2b23a' : '#ffe27a', b);
  if (o.pecho === 'corazon') return s.extrude(at, items.heart(0.078), 0.024, claro(o.arriba.color) ? '#e8455a' : '#ffd1dc', b);
  if (o.pecho === 'rayo') return s.extrude(at, RAYO.map(([x, y]) => [x * 0.9, y * 0.9]), 0.024, claro(o.arriba.color) ? '#f2b23a' : '#ffe27a', b);
  if (o.pecho === 'flor') { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s.ball([Math.sin(a) * 0.042, 0.645 + Math.cos(a) * 0.042, zf + 0.006], [0.03, 0.03, 0.012], claro(o.arriba.color) ? '#ff8fb4' : '#fdf6e4', { bone: 'torso' }); } return s.ball([0, 0.645, zf + 0.012], [0.024, 0.024, 0.012], '#ffc93d', { bone: 'torso' }); }
  if (o.pecho === 'cara') return s.cyl([0, 0.645, zf + 0.002], 0.072, 0.022, '#ffd23f', { rot: [90, 0, 0], round: 0.006, bone: 'torso' }).ball([0.026, 0.662, zf + 0.014], [0.011, 0.016, 0.006], '#3a2a35', { bone: 'torso', mirror: true }).tube([[-0.036, 0.63, zf + 0.014, 0.007], [0, 0.612, zf + 0.015, 0.007], [0.036, 0.63, zf + 0.014, 0.007]], '#3a2a35', { bone: 'torso' });
  return escribe(s, o.texto, [0, 0.592, zf + 0.008], 0.108, c, { max: 0.2, grosor: 0.13, bone: 'torso' });
}

// ---------------------------------------------------------------- la persona

// Con qué proporciones se estira el cuerpo: piernas, torso, cabeza y ancho
const TALLA = { bebe: [0.52, 0.74, 1.0, 1.0], nino: [0.88, 0.94, 0.97, 0.98], joven: [1.32, 1.12, 0.88, 1.0], adulto: [1.52, 1.26, 0.84, 1.06], mayor: [1.3, 1.16, 0.88, 1.04] };

export function persona(q = {}) {
  const o = limpiaPersona(q), { arriba: A, abajo: B, pies: P } = o, bebe = o.edad === 'bebe', T = A.tipo, entera = ['vestido', 'tunica', 'kimono'].includes(T), camisa = A.color2 || (claro(A.color) ? '#8fb8e0' : '#fdf6e4');
  const s = new Sculpt(o.nombre || NOMBRES[o.quien][o.edad], { rig: 'bipedo', res: 86 }), g = { normal: 0, delgado: -0.016, gordito: 0.066, fuerte: 0.026 }[o.cuerpo] + (bebe ? 0.03 : 0), fuerte = o.cuerpo === 'fuerte', abrigado = ['chaqueta', 'abrigo', 'traje', 'bata', 'chaleco'].includes(T);
  const cuerpo = T === 'peto' ? tela({ color: camisa, dibujo: A.dibujo }) : T === 'chaleco' ? tela({ color: camisa, dibujo: A.dibujo }) : tela(abrigado ? { color: A.color } : A), bajo = T === 'peto' ? { color: A.color } : T === 'heroe' ? { color: A.color } : bebe && !['peto', 'vestido'].includes(T) && q.abajo === undefined ? A : B;
  s.mat('piel', { color: o.piel, rough: 0.6, sss: 0.4 }).mat('pelo', o.arco ? { base: 'arcoiris', rough: 0.7, from: 0.86, to: 1.54 } : { color: o.pelo, rough: 0.7 }).mat('ropa', cuerpo).mat('ropa2', { color: ['heroe'].includes(T) ? A.color2 || '#f7c845' : dark(A.color, claro(A.color) ? 0.12 : 0.08), rough: 0.88 }).mat('pantalon', tela(bajo)).mat('bota', { color: P.tipo === 'descalzo' ? o.piel : P.color, rough: 0.6 }).mat('guante', { color: o.guantes || (T === 'heroe' ? A.color2 || '#f7c845' : T === 'armadura' ? '#8b95a5' : o.piel), rough: 0.7 });
  s.bone('torso', 'root', [0, 0.46, 0]).bone('cabeza', 'torso', [0, 0.84, 0]).bones2('brazo', 'torso', [0.19, 0.74, 0]).bones2('codo', 'brazo', [0.29, 0.6, 0.02]).bones2('pierna', 'root', [0.1, 0.42, 0]).bones2('rodilla', 'pierna', [0.11, 0.23, 0.01]);
  const sinManga = T === 'tirantes', corta = ['camiseta', 'vestido', 'peto', 'tirantes'].includes(T) && !(bebe && T === 'camiseta'), falda = B.tipo === 'falda' || B.tipo === 'faldaLarga', desnudas = T === 'vestido' || (!entera && T !== 'peto' && T !== 'heroe' && falda), cortas = !entera && !desnudas && B.tipo === 'corto' && T !== 'heroe', pierna = desnudas ? 'piel' : entera ? 'pantalon' : 'pantalon';
  // Cuerpo
  s.soft('cuerpo', 0.055).limb([[0, 0.52, 0, 0.165 + g], [0, 0.7, 0, 0.15 + g * (fuerte ? 1.3 : 0.6)]], 'ropa', { bone: 'torso', flat: 0.86 }).ball([0, 0.43, 0], [0.172 + g, 0.115, 0.15 + g], entera ? 'ropa' : 'pantalon', { bone: 'root', blend: 0.03 }).limb([[0, 0.74, 0, 0.08], [0, 0.9, 0, 0.08]], 'piel', { bone: 'cabeza', blend: 0.03 });
  const rl = (B.tipo === 'mallas' || desnudas ? 0.86 : 1) * (o.cuerpo === 'delgado' ? 0.92 : 1);
  if (cortas) s.limb([[0.1, 0.42, 0, 0.104], [0.113, 0.275, 0.008, 0.1]], 'pantalon', { bone: 'pierna.L', mirror: true, blend: 0.03 }).limb([[0.11, 0.3, 0.006, 0.07], [0.111, 0.21, 0.008, 0.07], [0.112, 0.1, 0, 0.068]], 'piel', { bones: ['pierna.L', 'rodilla.L'], mirror: true, blend: 0.012 });
  else s.limb([[0.1, 0.42, 0, 0.1 * rl], [0.11, 0.23, 0.01, 0.083 * rl], [0.112, 0.1, 0, 0.08 * rl]], pierna, { bones: ['pierna.L', 'rodilla.L'], mirror: true, blend: 0.035 });
  if (fuerte) s.ball([0.2, 0.755, 0], [0.095, 0.08, 0.09], sinManga ? 'piel' : 'ropa', { bone: 'brazo.L', mirror: true, blend: 0.04 });
  const ra = fuerte ? 1.18 : o.cuerpo === 'delgado' ? 0.9 : 1; s.limb([[0.18, 0.74, 0, 0.078 * ra], [0.285, 0.6, 0.02, 0.066 * ra]], sinManga ? 'piel' : 'ropa', { bone: 'brazo.L', mirror: true, blend: 0.04 }).limb([[0.285, 0.6, 0.02, 0.064 * ra], [0.33, 0.49, 0.1, 0.058 * ra]], corta ? 'piel' : 'ropa', { bone: 'codo.L', mirror: true, blend: 0.03 }).ball([0.345, 0.46, 0.13], 0.068, 'guante', { bone: 'codo.L', mirror: true, blend: 0.02 });
  // Pies
  const pie = [0.115, 0.065, 0.045], tam = [0.088, 0.068, 0.135], nu = desnudas || cortas;
  s.ball(pie, tam, 'bota', { bone: 'rodilla.L', mirror: true, blend: 0.025 });
  if (P.tipo === 'botas') s.limb([[0.112, nu ? 0.2 : 0.17, 0, 0.088], [0.113, 0.08, 0, 0.088]], 'bota', { bone: 'rodilla.L', mirror: true, blend: 0.02 });
  if (P.tipo === 'zapatillas') { s.paint('box', { at: [0.115, 0.0, 0.045], size: [0.4, 0.072, 0.5], bone: 'rodilla.L', mirror: true }, claro(P.color) ? '#d9d3cc' : '#fbf7ef'); if (nu) s.limb([[0.112, 0.165, 0, 0.075], [0.112, 0.11, 0, 0.077]], '#fdfaf2', { bone: 'rodilla.L', mirror: true, blend: 0.01 }); }
  if (P.tipo === 'zapatos' && nu) s.limb([[0.112, 0.18, 0, 0.074], [0.112, 0.11, 0, 0.076]], '#fdfaf2', { bone: 'rodilla.L', mirror: true, blend: 0.01 });
  if (P.tipo === 'sandalias') { s.paint('ball', { at: pie, size: tam.map((v) => v * 1.3), bone: 'rodilla.L', mirror: true }, 'piel').paint('box', { at: [0.115, 0.0, 0.045], size: [0.4, 0.06, 0.5], bone: 'rodilla.L', mirror: true }, 'bota').paint('box', { at: [0.115, 0.1, 0.1], size: [0.4, 0.2, 0.05], bone: 'rodilla.L', mirror: true }, 'bota'); }
  if (sinManga) { s.paint('box', { at: [0, 0.82, 0], size: [0.7, 0.2, 0.7], bone: 'torso' }, 'piel'); }
  s.cut('box', { at: [0, -0.5, 0], size: [3, 1, 3] }, 'bota'); if (o.pataPalo) s.cut('box', { at: [-0.12, 0.04, 0.04], size: [0.225, 0.34, 0.5] }, 'pantalon'); s.hard();
  if (o.pataPalo) s.cyl([-0.112, 0.12, 0.0], 0.034, 0.24, 'madera', { bone: 'rodilla.R', mirror: false }).torus([-0.112, 0.205, 0], 0.066, 0.018, '#5a3a2c', { rot: [90, 0, 0], bone: 'rodilla.R', mirror: false }); // la pata de palo, en su sitio
  if (sinManga) s.tube([[0.085, 0.715, 0.13, 0.024], [0.095, 0.79, 0.075, 0.026], [0.095, 0.79, -0.05, 0.026], [0.085, 0.715, -0.12, 0.024]], 'ropa', { bone: 'torso', mirror: true });
  if (P.tipo === 'zapatillas') s.line([[0.075, 0.125, 0.105], [0.155, 0.125, 0.105]], 0.009, claro(P.color) ? '#8b8f9a' : '#fbf7ef', { bone: 'rodilla.L', mirror: true });
  // Cabeza
  s.soft('cara', 0.05).ball([0, 1.13, 0.02], [0.335, 0.315, 0.31], 'piel', { bone: 'cabeza' }).ball([0, 1.0, 0.09], [0.24, 0.16, 0.22], 'piel', { bone: 'cabeza', blend: 0.1 }).ball([0.33, 1.08, 0.0], [0.05, 0.075, 0.05], 'piel', { bone: 'cabeza', mirror: true, blend: 0.02 }).hard();
  const mano = { bone: 'codo.R', size: 0.86, rot: [18, 0, 12] };
  s.anchor('cabeza', [0, 1.4, 0], { bone: 'cabeza', size: 0.93, rot: [-4, 0, 0] }).anchor('cara', [0, 1.1, 0.29], { bone: 'cabeza', size: 0.86 }).anchor('cuello', [0, 0.8, 0], { bone: 'torso', size: 0.86 }).anchor('lomo', [0, 0.76, -0.12 - g], { bone: 'torso', size: 1 }).anchor('mano', [-0.345, 0.46, 0.15], mano).anchor('mano2', [0.345, 0.47, 0.2], { bone: 'codo.L', size: 0.72 });
  vestir(s, o, g, camisa, bajo); rostro(s, o); peinar(s, o.peinado, { gorro: o.gorro, goma: A.color2 || (claro(A.color) ? '#ff6f91' : A.color) });
  const [pi, to, ca, an] = TALLA[o.edad], [k1, k2] = { normal: [1, 1], alto: [1.36, 1.16], bajo: [0.68, 0.84] }[o.estatura]; crecer(s, [pi * k1, to * k2, ca * (o.cabezon ? 1.34 : 1), an]); return s;
}
const NOMBRES = { chico: { bebe: 'bebé', nino: 'niño', joven: 'chico joven', adulto: 'hombre', mayor: 'abuelo' }, chica: { bebe: 'bebé', nino: 'niña', joven: 'chica joven', adulto: 'mujer', mayor: 'abuela' } };

// Prenda abierta por delante (chaleco, chaqueta, abrigo…): deja ver la camisa; `y` es hasta dónde baja
function abierta(s, color, camisa, { y, g, lapel = pale(color, 0.06) }) {
  const t = { bone: 'torso' }, w = 0.2 + (0.5 - y) * 0.2, mid = (0.5 + y) / 2, r = (h) => 0.196 + (w - 0.196) * Math.max(0, (0.5 - h) / (0.5 - y));
  s.lathe([0, 0, 0], [[0.15, 0.8], [0.186 + g, 0.72], [0.193 + g, 0.61], [0.196 + g, 0.5], [r(mid) + g, mid], [w + g, y], [w - 0.03 + g, y], [0.17 + g, 0.5]].reverse(), { color, rough: 0.88 }, t).box([0, 0.645, 0.194 + g], [0.1, 0.25, 0.036], camisa, { round: 0.012, ...t });
  if (y < 0.4) s.box([0, (y + 0.52) / 2, r(mid) + g - 0.004], [0.026, (0.52 - y) * 0.96, 0.024], dark(color, 0.13), { round: 0.008, rot: [-Math.atan2(w - 0.196, 0.5 - y) * 57.3, 0, 0], ...t }); else s.ball([0.03, 0.535, 0.2 + g], [0.014, 0.014, 0.009], '#fdf6e4', t);
  return s.extrude([0.07, 0.665, 0.2 + g], [[-0.022, -0.125], [0.058, 0.03], [0.034, 0.12], [-0.022, 0.115]], 0.026, lapel, { rot: [0, 16, 0], mirror: true, ...t });
}
function vestir(s, o, g, camisa, bajo) {
  const A = o.arriba, B = o.abajo, T = A.tipo, zf = 0.146 + g, t = { bone: 'torso' }, cuello = (r = 0.108, k = 0.021, m = 'ropa2', y = 0.785) => s.torus([0, y, 0], r, k, m, { rot: [90, 0, 0], ...t }), puno = (m = 'ropa2') => s.torus([0.325, 0.502, 0.092], 0.053, 0.019, m, { rot: [50, 0, 40], bone: 'codo.L', mirror: true }), bajo2 = (m = 'ropa2') => s.torus([0, 0.505, 0], 0.158 + g, 0.032, m, { rot: [90, 0, 0], ...t });
  const falda = (m, perfil) => s.lathe([0, 0, 0], perfil.map(([r, y]) => [r && r + g, y]), m, t);
  if (!['vestido', 'tunica', 'kimono', 'peto', 'heroe'].includes(T)) {
    if (B.tipo === 'falda') falda('pantalon', [[0, 0.24], [0.262, 0.235], [0.283, 0.262], [0.225, 0.4], [0.17, 0.51], [0, 0.53]]);
    if (B.tipo === 'faldaLarga') falda('pantalon', [[0, 0.055], [0.3, 0.05], [0.322, 0.085], [0.25, 0.32], [0.17, 0.51], [0, 0.53]]);
  }
  switch (T) {
    case 'camiseta': cuello(); if (o.edad === 'bebe') for (const y of [0.7, 0.62, 0.54]) s.ball([0, y, zf + 0.002], [0.013, 0.013, 0.008], '#fdfaf2', t); break;
    case 'camisa': s.box([0, 0.62, zf], [0.032, 0.3, 0.018], 'ropa2', { round: 0.006, ...t }).extrude([0.055, 0.782, 0.112], [[-0.055, 0.012], [-0.012, -0.06], [0.05, -0.022], [0.052, 0.03]], 0.022, A.dibujo && A.dibujo !== 'liso' ? '#fdfaf2' : 'ropa2', { rot: [-24, 22, 0], mirror: true, ...t }); for (const y of [0.7, 0.62, 0.54]) s.ball([0, y, zf + 0.012], [0.0135, 0.0135, 0.008], claro(A.color) ? '#8b8f9a' : '#fdfaf2', t); puno(); break;
    case 'jersey': cuello(0.1, 0.038, 'ropa2', 0.79); puno(); bajo2(); break;
    case 'sudadera': s.torus([0, 0.79, -0.035], 0.135, 0.058, 'ropa', { rot: [74, 0, 0], ...t }).extrude([0, 0.565, zf + 0.004], [[-0.115, -0.055], [0.115, -0.055], [0.08, 0.05], [-0.08, 0.05]], 0.026, 'ropa2', { bevel: 0.01, ...t }).tube([[0.04, 0.755, 0.142, 0.0105], [0.045, 0.665, zf + 0.014, 0.0105]], '#fdfaf2', { mirror: true, ...t }); puno(); bajo2(); break;
    case 'chaleco': abierta(s, A.color, camisa, { y: 0.45, g }); cuello(0.108, 0.026, camisa); puno(camisa); break;
    case 'chaqueta': abierta(s, A.color, camisa, { y: 0.44, g }); puno(dark(A.color, 0.06)); break;
    case 'abrigo': abierta(s, A.color, camisa, { y: 0.2, g, lapel: dark(A.color, 0.06) }); s.torus([0, 0.505, 0], 0.19 + g, 0.024, dark(A.color, 0.12), { rot: [90, 0, 0], ...t }); break;
    case 'bata': abierta(s, A.color, camisa, { y: 0.22, g }); s.box([0.13, 0.4, 0.176 + g], [0.09, 0.07, 0.03], dark(A.color, 0.05), { round: 0.01, rot: [0, 34, 0], mirror: true, ...t }); break;
    case 'traje': abierta(s, A.color, '#fdfbf6', { y: 0.36, g, lapel: dark(A.color, 0.05) }); s.extrude([0, 0.765, 0.21 + g], [[-0.026, 0], [0.026, 0], [0.037, -0.17], [0, -0.215], [-0.037, -0.17]].reverse(), 0.02, A.color2 || '#d8403a', t).ball([0, 0.772, 0.206 + g], [0.026, 0.022, 0.018], dark(A.color2 || '#d8403a', 0.05), t); break;
    case 'peto': { const c = bajo.color; s.box([0, 0.585, zf + 0.004], [0.23, 0.24, 0.036], c, { round: 0.022, ...t }).box([0, 0.6, zf + 0.026], [0.12, 0.085, 0.014], dark(c, 0.06), { round: 0.01, ...t }).tube([[0.088, 0.69, zf + 0.008, 0.021], [0.105, 0.788, 0.075, 0.021], [0.1, 0.788, -0.05, 0.021], [0.05, 0.6, -zf, 0.021]], c, { mirror: true, ...t }).ball([0.09, 0.688, zf + 0.026], 0.015, '#ffd23f', { mirror: true, ...t }); cuello(0.108, 0.02, dark(camisa, 0.06)); break; }
    case 'vestido': falda('ropa', [[0, 0.225], [0.268, 0.222], [0.288, 0.252], [0.228, 0.4], [0.163, 0.535], [0.148, 0.62], [0, 0.63]]); cuello(0.112, 0.024, A.color2 || pale(A.color, claro(A.color) ? -0.1 : 0.14)); s.torus([0, 0.535, 0], 0.162 + g, 0.024, A.color2 || dark(A.color, 0.1), { rot: [90, 0, 0], ...t }); break;
    case 'tunica': robe(s, A.color, A.color2 || '#e9b13c'); if (A.dibujo && A.dibujo !== 'liso') s.mat('tunica', tela(A)); break;
    case 'kimono': { const faja = A.color2 || dark(A.color, 0.2); falda('ropa', [[0, 0.075], [0.215, 0.07], [0.235, 0.1], [0.215, 0.32], [0.178, 0.5], [0.165, 0.6], [0, 0.62]]); s.torus([0, 0.525, 0], 0.158 + g, 0.058, faja, { rot: [90, 0, 0], squash: 1.5, ...t }).tube([[0.1, 0.8, 0.05, 0.026], [0.03, 0.69, zf + 0.004, 0.026], [-0.06, 0.6, zf, 0.026]], '#fdfaf2', t).tube([[-0.1, 0.8, 0.05, 0.026], [-0.03, 0.7, zf, 0.026]], '#fdfaf2', t).box([0, 0.55, -0.2 - g], [0.24, 0.16, 0.07], faja, { round: 0.03, ...t }).tube([[0.31, 0.57, 0.05, 0.075], [0.342, 0.475, 0.1, 0.095]], 'ropa', { bone: 'codo.L', mirror: true, smooth: false }); break; }
    case 'heroe': bajo2(); s.box([0, 0.505, 0.17 + g], [0.08, 0.06, 0.03], '#fff3c4', { round: 0.014, ...t }); s.torus([0.318, 0.515, 0.08], 0.062, 0.026, 'ropa2', { rot: [50, 0, 40], bone: 'codo.L', mirror: true }); break;
    case 'armadura': s.mat('acero', { color: A.color2 || '#b9c3d0', metal: 1, rough: 0.28 }).lathe([0, 0, 0], [[0.15, 0.5], [0.2, 0.54], [0.215, 0.68], [0.15, 0.8], [0.1, 0.81]].map(([r, y]) => [r + g, y]), 'acero', { squash: 0.92, ...t }).ball([0.21, 0.76, 0], [0.12, 0.09, 0.115], 'acero', { bone: 'brazo.L', mirror: true }).cyl([0.112, 0.17, 0.01], 0.098, 0.16, 'acero', { bone: 'rodilla.L', mirror: true, r2: 0.105 }).extrude([0, 0.36, 0.13 + g], [[-0.1, 0.1], [0.1, 0.1], [0.12, -0.13], [0, -0.17], [-0.12, -0.13]].reverse(), 0.03, A.color, t); break;
    default:
  }
  if (o.cinturon && !['vestido', 'peto', 'heroe', 'tunica', 'kimono'].includes(T)) s.torus([0, 0.5, 0], 0.168 + g, 0.032, o.cinturon === true ? '#5a3a2c' : o.cinturon, { rot: [90, 0, 0], squash: 1.2, ...t }).box([0, 0.5, 0.168 + g], [0.09, 0.075, 0.03], 'oro', { round: 0.012, ...t });
  const frente = { traje: 0.222, bata: 0.21, abrigo: 0.21, chaqueta: 0.21, chaleco: 0.21, armadura: 0.2, tunica: 0.165, peto: 0.162 }[T], delante = frente ? frente + g : zf;
  if (o.rota) for (const [x, y, w, k] of [[0.075, 0.56, 0.075, 12], [-0.08, 0.68, 0.06, -9]]) { const z = delante - 0.004; s.box([x, y, z], [w, w * 0.9, 0.03], claro(A.color) ? dark(A.color, 0.2) : pale(A.color, 0.14), { round: 0.008, rot: [0, x * 160, k], ...t }); for (const q of [-1, 1]) s.line([[x + q * w * 0.5 - 0.012, y, z + 0.016], [x + q * w * 0.5 + 0.012, y, z + 0.014]], 0.006, '#3a2f3d', t); } // remiendos
  return emblema(s, o, delante);
}

// ---------------------------------------------------------------- crecer: el mismo cuerpo, con las proporciones de cada edad

function crecer(s, [pierna, torso, cabeza, ancho]) {
  const hip = 0.42, neck = 0.84, foot = 0.13, H = foot + (hip - foot) * pierna, N = H + (neck - hip) * torso;
  const Y = (y) => (y <= foot ? y : y <= hip ? foot + (y - foot) * pierna : y <= neck ? H + (y - hip) * torso : N + (y - neck)), slope = (y) => (y <= foot ? 1 : y <= hip ? pierna : y <= neck ? torso : 1);
  const head = (b) => typeof b === 'string' && /^(cabeza|oreja)/.test(b), P = (p, h) => (h ? [p[0] * cabeza, N + (p[1] - neck) * cabeza, p[2] * cabeza, ...p.slice(3).map((r) => r * cabeza)] : [p[0] * ancho, Y(p[1]), p[2], ...p.slice(3)]), K = (v) => (Array.isArray(v) ? v.map((x) => x * cabeza) : v === undefined ? v : v * cabeza);
  for (const p of s.parts) {
    const h = head(p.bone) || (p.bones || []).some(head), at = p.at;
    if (h) { if (at) p.at = P(at, true); if (p.path) p.path = p.path.map((v) => P(v, true)); for (const f of ['size', 'r', 'r2', 'h', 'tube', 'length', 'width', 'depth', 'blend', 'round', 'bevel', 'thick', 'tip']) if (p[f] !== undefined) p[f] = K(p[f]); for (const f of ['profile', 'outline']) if (p[f]) p[f] = p[f].map((v) => v.map((x) => x * cabeza)); if (p.shape === 'use') p.scale = K(p.scale ?? 1); continue; }
    if (p.path) p.path = p.path.map((v) => P(v)); if (at) p.at = P(at);
    if (p.profile && !p.rot) p.profile = p.profile.map(([r, y]) => [r * ancho, Y(at[1] + y) - Y(at[1])]);
    if (['box', 'extrude', 'cyl'].includes(p.shape) && at && at[1] > foot && Math.abs((p.rot || [0])[0]) < 45) { const k = slope(at[1]); if (p.shape === 'box' && p.op !== 'cut') p.size = [p.size[0] * ancho, p.size[1] * k, p.size[2]]; if (p.shape === 'cyl') p.h *= k; if (p.outline && Math.max(...p.outline.map((v) => Math.abs(v[1]))) > 0.12) p.outline = p.outline.map(([x, y]) => [x * ancho, y * k]); }
    if (p.shape === 'ball' && p.group && Array.isArray(p.size) && !p.op) p.size = [p.size[0] * ancho, p.size[1], p.size[2]]; if (p.shape === 'torus') p.r *= ancho;
  }
  for (const e of s.eyes) { const h = head(e.bone); e.at = P(e.at, h); if (h) e.r *= cabeza; }
  for (const l of s.lines) { const h = head(l.bone); l.path = l.path.map((v) => P(v, h)); if (h) l.r *= Math.sqrt(cabeza); }
  for (const a of Object.values(s.anchors)) { const h = head(a.bone); a.at = P(a.at, h); a.size *= h ? cabeza : a.bone === 'torso' ? Math.sqrt(torso) : 1; }
  for (const b of s.bones) if (b.parent !== null) b.at = P(b.at, head(b.name) && b.name !== 'cabeza');
  const cima = (y) => N + (y - neck) * cabeza; s.materials.pelo = estira(s.materials.pelo, cima); for (const l of s.lights) l.at = P(l.at, head(l.bone)); s.materials.ropa = estira(s.materials.ropa, Y); s.materials.pantalon = estira(s.materials.pantalon, Y); if (s.materials.tunica) s.materials.tunica = estira(s.materials.tunica, Y); return s;
}
const estira = (m, Y) => (m.from === undefined ? m : { ...m, from: Y(m.from), to: Y(m.to) });

// ---------------------------------------------------------------- inventar: lo que no se ha pedido lo pone Igui, con gusto

const CONJUNTOS = [['#f2a53d', '#4a6fb8', '#d8403a'], ['#3fa796', '#e8d3ac', '#8a5a3c'], ['#e2574c', '#3d4663', '#fbf3e4'], ['#5b8fd8', '#c9a778', '#d8703a'], ['#8a6fd0', '#35364f', '#f7c845'], ['#ffd23f', '#3f6fa8', '#fbf3e4'], ['#6fbf73', '#6a4f3c', '#f3efe4'], ['#ff8fa3', '#5a6fa8', '#fbf3e4'], ['#2f4a7a', '#c8553c', '#f3efe4'], ['#fbf3e4', '#c86f4a', '#5a3a2c'], ['#38b6c8', '#35506b', '#ff7a5c'], ['#c9573f', '#5c6b4a', '#3a2f2a'], ['#b8d86a', '#4d5670', '#ff8a5c'], ['#f7a8c4', '#7a5fb8', '#fbf3e4']];
const PELOS = ['#2b2126', '#3a2a26', '#5a3a2a', '#7a4a2c', '#a8683a', '#d9a04e', '#f0cf7a', '#b5482c'], FANTASIA = ['#ff7aa8', '#5aa9f0', '#8f6fe0', '#4fc49a'], CANAS = ['#e6e2e8', '#cfcad4', '#f3efe8', '#b9b4c0'], OJOS = ['#6a4426', '#3f7a4a', '#4a86c8', '#8a6a2e', '#6a7a8a'];
const GUSTO = {
  chico: { bebe: [['camiseta', 1]], nino: [['camiseta', 5], ['sudadera', 2], ['peto', 1.4], ['camisa', 1], ['jersey', 1]], joven: [['sudadera', 3], ['camiseta', 3], ['chaqueta', 2], ['camisa', 1]], adulto: [['camisa', 3], ['jersey', 2], ['chaqueta', 2], ['camiseta', 2], ['abrigo', 1]], mayor: [['chaleco', 3], ['jersey', 2], ['camisa', 1], ['abrigo', 1]] },
  chica: { bebe: [['camiseta', 1]], nino: [['vestido', 3], ['camiseta', 3], ['peto', 2], ['sudadera', 1.5], ['jersey', 1]], joven: [['camiseta', 3], ['sudadera', 2], ['vestido', 2], ['chaqueta', 2], ['jersey', 1]], adulto: [['vestido', 3], ['camisa', 2], ['jersey', 2], ['chaqueta', 2], ['abrigo', 1]], mayor: [['vestido', 2], ['jersey', 3], ['abrigo', 1], ['chaleco', 1]] },
};
const CORTES = {
  chico: { nino: [['corto', 4], ['picos', 2], ['lado', 2], ['rizado', 2], ['flequillo', 2], ['tupe', 1], ['afro', 1]], joven: [['tupe', 3], ['picos', 2], ['lado', 2], ['corto', 2], ['rizado', 2], ['rapado', 1], ['afro', 1], ['cresta', 0.5]], adulto: [['corto', 3], ['lado', 3], ['tupe', 1], ['rapado', 1], ['rizado', 1], ['calvo', 0.5]], mayor: [['lado', 2], ['corto', 1], ['calvo', 2]] },
  chica: { nino: [['coletas', 3], ['largo', 2], ['bob', 2], ['coleta', 2], ['trenzas', 2], ['monos', 1], ['rizado', 1], ['ondulado', 1]], joven: [['largo', 2], ['ondulado', 3], ['coleta', 2], ['bob', 2], ['afro', 1], ['monos', 1], ['rizado', 1]], adulto: [['largo', 2], ['ondulado', 3], ['bob', 2], ['mono', 2], ['coleta', 1], ['afro', 1], ['rizado', 1]], mayor: [['mono', 3], ['bob', 2], ['rizado', 1], ['corto', 1]] },
};
/** Rellena con gusto lo que falte. `op` es lo pedido (siempre manda); la misma semilla da siempre la misma persona */
export function inventaPersona(op = {}, semilla = 1) {
  const r = new Rng(semilla).fork('persona'), quien = una(PERSONA.quien, op.quien) || (r.fork('quien').chance(0.5) ? 'chica' : 'chico'), edad = una(PERSONA.edad, op.edad) || r.fork('edad').weighted([['nino', 3], ['joven', 2], ['adulto', 3], ['mayor', 1]]), t = op.tonos || {}, [a, b, c] = r.fork('conjunto').pick(CONJUNTOS), o = { ...op, quien, edad }, si = (k, v) => { if (o[k] === undefined || o[k] === null) o[k] = v; };
  const f = (n) => r.fork(n), mayor = edad === 'mayor'; si('piel', f('piel').pick(Object.values(TONOS_PIEL))); si('pelo', mayor ? f('pelo').pick(CANAS) : f('pelo').chance(0.14) ? f('pelo2').pick(FANTASIA) : f('pelo3').pick(PELOS)); si('ojos', f('ojos').pick(OJOS));
  const oscura = hexToLch(hexOk(o.piel) ? o.piel : TONOS_PIEL[o.piel] || TONOS_PIEL.clara)[0] < 0.62; if (oscura && op.pelo === undefined && !t.pelo && !mayor && !FANTASIA.includes(o.pelo)) o.pelo = f('pelo4').pick(PELOS.slice(0, 3));
  if (edad !== 'bebe') si('peinado', f('corte').weighted(CORTES[quien][edad])); si('boca', f('boca').weighted([['sonrisa', 6], ['risa', 2]])); si('pecas', edad === 'nino' && !oscura && f('pecas').chance(0.3)); si('mirada', f('mirada').weighted([['normal', 7], ['felices', 1]]));
  if (quien === 'chico' && (edad === 'adulto' || mayor)) si('barba', f('barba').weighted(mayor ? [['bigote', 3], ['corta', 2], ['larga', 1], ['no', 2]] : [['no', 5], ['corta', 2], ['bigote', 1], ['perilla', 1]]));
  const ropa = (k, def) => { const v = typeof op[k] === 'string' ? { tipo: op[k] } : { ...(op[k] || {}) }; for (const [n, x] of Object.entries(def(v))) if (v[n] === undefined || v[n] === null) v[n] = x; o[k] = v; }, liso = op.color || t.ropa;
  const sello = (op.pecho && op.pecho !== 'no') || op.texto, G = GUSTO[quien][edad], suelta = op.abajo ? G.filter(([k]) => !['vestido', 'peto', 'tunica', 'kimono', 'abrigo'].includes(k)) : G; // si se pide falda, que se vea; si se pide un número, que quepa
  ropa('arriba', (v) => { const tipo = v.tipo || f('arriba').weighted(sello ? [['camiseta', 3], ['sudadera', 1]] : suelta.length ? suelta : [['camiseta', 1]]), dibujo = v.color || op.dibujo || liso || sello || !['camiseta', 'camisa', 'vestido', 'jersey', 'peto', 'chaleco'].includes(tipo) ? undefined : f('dibujo').weighted([['liso', 5], ['rayas', 3], ['cuadros', tipo === 'camisa' ? 3 : 0.6], ['lunares', tipo === 'vestido' ? 2 : 0.6]]); return { tipo, color: op.color || t.ropa || (tipo === 'bata' ? '#fbfbf8' : tipo === 'traje' ? f('traje').pick(['#33415c', '#3a3a48', '#5a4a44']) : a), ...(dibujo ? { dibujo } : {}) }; });
  ropa('abajo', (v) => { const tipo = v.tipo || f('abajo').weighted(edad === 'bebe' ? [['pantalon', 1]] : quien === 'chica' ? [['falda', edad === 'mayor' ? 1 : 3], ['pantalon', 3], ['corto', edad === 'nino' ? 1 : 0.4], ['faldaLarga', mayor ? 3 : 0.4]] : [['pantalon', 4], ['corto', edad === 'nino' ? 3 : 0.4]]); return { tipo, color: t.pantalon || op.pantalon || b }; }); if (edad === 'bebe' && op.abajo === undefined) delete o.abajo;
  ropa('pies', (v) => ({ tipo: v.tipo || f('pies').weighted(edad === 'bebe' ? [['descalzo', 1]] : mayor ? [['zapatos', 1]] : edad === 'adulto' ? [['zapatos', 2], ['zapatillas', 2], ['botas', 2]] : [['zapatillas', 5], ['botas', 1.4], ['sandalias', 0.5]]), color: t.botas || (mayor || edad === 'adulto' ? f('piel2').pick(['#5a3a2c', '#33303e', '#7a4a30', c]) : c) }));
  if (o.pecho === undefined && o.texto === undefined && ['camiseta', 'sudadera'].includes(o.arriba.tipo) && (!o.arriba.dibujo || o.arriba.dibujo === 'liso') && edad !== 'bebe' && !op.arriba?.tipo && f('pecho').chance(0.45)) o.pecho = f('pecho2').pick(['estrella', 'corazon', 'rayo', 'flor', 'cara']); if (o.arriba.tipo === 'heroe') si('pecho', f('pecho3').pick(['estrella', 'rayo']));
  return o;
}
/** Un complemento que le sienta bien, para cuando no se pide ninguno (a veces) */
export function detalle(op, semilla) {
  const r = new Rng(semilla).fork('detalle'); if (!r.chance(0.34) || ['heroe', 'armadura'].includes(op.arriba?.tipo || op.arriba)) return []; const nino = ['nino', 'joven'].includes(op.edad || 'nino'), color = r.pick(['#d8403a', '#3f6fc9', '#f7c12e', '#3fa796', '#8a6fd0']);
  const id = r.weighted(op.edad === 'bebe' ? [['lazo', op.quien === 'chica' ? 1 : 0.01], ['gorroNavidad', 0.01]] : op.edad === 'mayor' ? [['gafas', 4], ['boina', 1], ['bufanda', 1]] : [['gorra', nino ? 3 : 1], ['gafas', 2], ['bufanda', 1.5], ['boina', 0.8], ['auriculares', nino ? 1 : 0.4], ['lazo', op.quien === 'chica' && nino ? 2 : 0.001]]); return [id === 'gafas' ? { id } : { id, color }];
}
