// Animales y criaturas desde cero: se elige el cuerpo, el hocico, las orejas, los cuernos, la cola, las alas…
// y se construye. Lo que no se dice, se lo inventa Igui con su semilla (`inventaCriatura`).
import { Sculpt } from '../sculpt/sculpt.js';
import { shiftHex, mixHex, hexToLch } from '../core/color.js';
import { Rng } from '../core/rng.js';
import { beast, birdBase, pointyEars, wingPair, dark, pale } from './creatures.js';
import { upright, featherWings, smile } from './animals.js';

export const CRIATURA = {
  cuerpo: { cuatro: 'A cuatro patas', pie: 'De pie', bola: 'Una bolita', ave: 'De pájaro', pez: 'De pez', serpiente: 'De serpiente', bicho: 'De bichito' },
  talla: { normal: 'Normal', gordito: 'Gordito', largo: 'Largo', alto: 'Alto' },
  piel: { liso: 'Lisa', peludo: 'Peluda', escamas: 'Con escamas' },
  dibujo: { liso: 'Sin dibujo', rayas: 'Rayas', manchas: 'Manchas', lunares: 'Lunares', degradado: 'Dos colores', estrellas: 'Estrellas' },
  hocico: { corto: 'Corto', largo: 'Largo', no: 'Sin hocico', pico: 'Pico', pato: 'Pico de pato', cerdo: 'De cerdito', trompa: 'Trompa' },
  orejas: { no: 'Sin orejas', punta: 'De punta', redondas: 'Redondas', largas: 'Largas', caidas: 'Caídas', grandes: 'Enormes', antenas: 'Antenas' },
  cuernos: { no: 'Sin cuernos', uno: 'Un cuerno', dos: 'Dos cuernos', diablo: 'Cuernecitos', ciervo: 'De ciervo', carnero: 'De carnero' },
  cuantos: { dos: 'Dos ojos', uno: 'Un ojo', tres: 'Tres ojos', cuatro: 'Cuatro ojos', cinco: 'Cinco ojos', muchos: 'Muchos ojos' },
  mirada: { normal: 'Normales', grandes: 'Grandes', gato: 'De gato', brillo: 'Que brillan', felices: 'Cerrados y felices', dormida: 'Durmiendo' },
  boca: { sonrisa: 'Sonrisa', risa: 'Risa', colmillos: 'Colmillos', dientes: 'Muchos dientes', lengua: 'Lengua fuera', seria: 'Seria', triste: 'Triste', enfado: 'Enfado' },
  cola: { no: 'Sin cola', corta: 'Corta', larga: 'Larga', peluda: 'Peluda', punta: 'Con punta', pompon: 'De pompón', rizada: 'Rizada', pez: 'De pez' },
  alas: { no: 'Sin alas', plumas: 'De plumas', murcielago: 'De murciélago', mariposa: 'De mariposa', hada: 'De hada' },
  lomo: { no: 'Nada', pinchos: 'Pinchos', cresta: 'Cresta', melena: 'Melena', caparazon: 'Caparazón', aletas: 'Aletas' },
  patas: { seis: 'Seis patas', cuatro: 'Cuatro patas', ocho: 'Ocho patas (araña)', muchas: 'Muchas patas (ciempiés)' }, // solo lo usa el cuerpo de bichito
};
const PARES = { cuatro: 2, seis: 3, ocho: 4, muchas: 7 }; // mitad de las patas del bichito

const hexOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), claro = (c) => hexToLch(c)[0] > 0.84;
const una = (t, v, def) => (typeof v === 'string' && Object.hasOwn(t, v) ? v : def);
const TRAZO = { stripes: 'rayas', spots: 'manchas', speckle: 'lunares', dots: 'lunares', starlets: 'estrellas', stars: 'estrellas', gradient: 'degradado', checker: 'manchas', scales: 'manchas', marble: 'manchas' };
const PROPIO = { cuatro: { hocico: 'corto', orejas: 'punta', cola: 'larga' }, pie: { hocico: 'no', orejas: 'redondas', cola: 'corta' }, bola: { hocico: 'no', orejas: 'punta', cola: 'no' }, ave: { hocico: 'pico', orejas: 'no', cola: 'corta' }, pez: { hocico: 'no', orejas: 'no', cola: 'pez' }, serpiente: { hocico: 'corto', orejas: 'no', cola: 'no' }, bicho: { hocico: 'no', orejas: 'antenas', cola: 'no' } };

/** Revisa lo elegido: lo que no vale se cambia por lo normal; nunca falla */
export function limpiaCriatura(q = {}) {
  const cuerpo = una(CRIATURA.cuerpo, q.cuerpo, 'cuatro'), P = PROPIO[cuerpo], t = q.tonos && typeof q.tonos === 'object' ? q.tonos : {}, o = { cuerpo };
  for (const [k, tabla] of Object.entries(CRIATURA)) if (k !== 'cuerpo') o[k] = una(tabla, k === 'dibujo' ? TRAZO[q.dibujo] || q.dibujo : q[k], P[k] || Object.keys(tabla)[0]);
  const c = (...l) => l.find(hexOk), segundo = c(q.color2) || null; o.color = c(t.piel, o.lomo === 'melena' ? null : t.pelo, q.color) || '#6fbf73';
  o.color2 = segundo || (o.dibujo === 'liso' ? null : dark(o.color, claro(o.color) ? 0.24 : 0.17));
  o.panza = c(t.panza, t.barriga, q.panza, o.dibujo === 'liso' ? segundo : null) || pale(o.color, 0.17); o.acento = c(t.cresta, t.aletas, t.caparazon, t.puas, q.acento, segundo) || shiftHex(o.color, { hue: 52, light: 0.08, chroma: 1.1 });
  o.ojos = c(q.ojos, t.ojos) || null; o.cuerno = c(q.cuerno, t.cuernos) || '#f2e2bd'; o.ala = c(q.ala, t.alas) || null; o.pico = c(q.pico, t.pico) || '#f2a63a'; o.garra = c(q.garra, t.patas, t.botas) || null; o.oreja = c(t.orejas) || null; o.melena = c(q.melena, t.melena, t.pelo) || null; o.tcola = c(t.cola) || null;
  o.brazos = q.brazos !== false; o.mofletes = q.mofletes !== false; o.nombre = typeof q.nombre === 'string' ? q.nombre : null; return o;
}

function manto(o) {
  const b = { color: o.color, rough: o.piel === 'escamas' ? 0.45 : 0.86 }, c = o.color2;
  switch (o.dibujo) {
    case 'rayas': return { ...b, color2: c, pattern: 'stripes', axis: ['serpiente', 'cuatro', 'pez', 'bicho'].includes(o.cuerpo) ? 'z' : 'y', scale: 3.7, amount: 0.36, wobble: 0.42 };
    case 'manchas': return { ...b, color2: c, pattern: 'spots', scale: 5, amount: 0.52 };
    case 'lunares': return { ...b, color2: c, pattern: 'dots', scale: 4.4, amount: 0.56 };
    case 'degradado': return { ...b, color2: c, pattern: 'gradient', axis: 'y', from: 0.25, to: 1.15 };
    case 'estrellas': return { ...b, color2: c, pattern: 'starlets', scale: 3.9, amount: 0.8 };
    default: return o.piel === 'escamas' ? { ...b, color2: dark(o.color, 0.09), pattern: 'scales', scale: 7, amount: 0.8 } : o.piel === 'peludo' ? { ...b, color2: dark(o.color, 0.08), pattern: 'fur', scale: 1.4, rough: 0.95 } : b;
  }
}

// ---------------------------------------------------------------- cuerpos. Cada uno deja apuntado dónde va lo demás:
// E = cabeza { y, z, r } · espalda = [[y, z, giro, hueso]…] · culo = [y, z] · ala = [x, y, z]

const CUERPOS = {
  cuatro(o, pelo) {
    const T = { normal: {}, gordito: { body: [0.38, 0.36, 0.46], bodyY: 0.56, legX: 0.2, legR: 0.105, neckR: 0.21 }, largo: { body: [0.27, 0.26, 0.66], headAt: [0, 0.96, 0.7], legZ: [0.44, -0.46], bodyY: 0.52 }, alto: { bodyY: 0.86, headAt: [0, 1.46, 0.5], legR: 0.085, neckR: 0.14, body: [0.28, 0.27, 0.42] } }[o.talla];
    const s = beast('criatura', { fur: pelo, belly: o.panza, legs: pelo, paw: o.garra || o.panza, res: 80, ...T }), { hy, hz, head, bodyY, body: [, by, bz] } = s.info;
    s.info = { E: { y: hy, z: hz, r: head }, espalda: [[hy + head * 0.84, hz - head * 0.42, -36, 'cabeza'], [bodyY + by * 1.0 + 0.1, bz * 0.42, -30, 'cabeza'], [bodyY + by * 1.0, bz * 0.06, -6, 'torso'], [bodyY + by * 0.94, -bz * 0.36, 12, 'torso'], [bodyY + by * 0.66, -bz * 0.74, 38, 'torso']], culo: [bodyY + by * 0.3, -bz * 0.9], ala: [o.talla === 'gordito' ? 0.28 : 0.2, bodyY + by * 0.86, bz * 0.05], centro: [bodyY, 0], tronco: s.info.body, k: 1 }; return s;
  },
  pie(o, pelo) {
    const T = { normal: {}, gordito: { body: [0.36, 0.36, 0.3], y: 0.5, headY: 1.1, arm: [[0.32, 0.68, 0], [0.48, 0.48, 0.08], [0.45, 0.28, 0.18]], legR: 0.11 }, largo: { body: [0.24, 0.38, 0.2], y: 0.56, headY: 1.24, arm: [[0.22, 0.82, 0], [0.4, 0.5, 0.06], [0.36, 0.2, 0.18]] }, alto: { y: 0.74, headY: 1.38, arm: [[0.22, 0.94, 0], [0.4, 0.7, 0.06], [0.36, 0.48, 0.18]], legR: 0.095 } }[o.talla];
    const s = upright('criatura', { fur: pelo, face: o.panza, foot: o.garra || o.panza, hand: o.garra || o.color, res: 84, ...T }), { hy, hz, head, y, body: [, by, bz] } = s.info; s.materials.panza = { color: o.panza }; s.mat('pata', o.garra || o.color).mat('garra', o.garra || o.panza);
    s.info = { E: { y: hy, z: hz, r: head }, espalda: [[hy + head * 0.92, hz - head * 0.12, -10, 'cabeza'], [hy + head * 0.42, hz - head * 0.82, 52, 'cabeza'], [y + by * 0.62, -bz * 0.84, 74, 'torso'], [y + by * 0.08, -bz * 1.0, 92, 'torso'], [y - by * 0.44, -bz * 0.88, 116, 'torso']], culo: [y - by * 0.46, -bz * 0.86], ala: [0.1, y + by * 0.7, -bz * 0.72], centro: [y, 0], tronco: s.info.body, k: 0.95 }; return s;
  },
  bola(o, pelo) {
    const [rx, ry, rz] = { normal: [0.46, 0.43, 0.42], gordito: [0.56, 0.44, 0.48], largo: [0.42, 0.4, 0.58], alto: [0.42, 0.56, 0.4] }[o.talla], y = ry + 0.12, s = new Sculpt('criatura', { rig: 'gota', res: 84 });
    s.mat('pelo', pelo).mat('panza', o.panza).mat('pata', o.garra || o.color).mat('garra', o.garra || dark(o.color, 0.08)).bone('torso', 'root', [0, y, 0]).bone('cabeza', 'torso', [0, y, 0]).soft('cuerpo', 0.06).ball([0, y, 0], [rx, ry, rz], 'pelo', { bone: 'cabeza' }).paint('ball', { at: [0, y - ry * 0.62, rz * 0.78], size: [rx * 0.62, ry * 0.5, rz * 0.5], bone: 'cabeza' }, 'panza').ball([rx * 0.44, 0.08, rz * 0.3], [0.14, 0.09, 0.2], 'garra', { mirror: true, bone: 'root', blend: 0.03 });
    if (o.brazos) s.ball([rx * 1.02, y - ry * 0.22, rz * 0.3], [0.1, 0.15, 0.1], 'pata', { rot: [0, 0, 32], mirror: true, bone: 'torso', blend: 0.04 }); s.cut('box', { at: [0, -0.5, 0], size: [3, 1, 3], bone: 'root' }, 'garra').hard(); const r = Math.min(rx / 1.08, ry / 0.94);
    s.anchor('cabeza', [0, y + ry * 0.86, 0], { bone: 'cabeza', size: r / 0.4 }).anchor('cara', [0, y + ry * 0.12, rz * 0.94], { bone: 'cabeza', size: r / 0.4 }).anchor('cuello', [0, y - ry * 0.3, 0], { bone: 'cabeza', size: rx / 0.18 }).anchor('lomo', [0, y, -rz * 0.9], { bone: 'torso', size: 1 }).anchor('mano', [rx * 1.12, y - ry * 0.4, rz * 0.5], { bone: 'torso', size: 0.8 }).anchor('mano2', [-rx * 1.12, y - ry * 0.4, rz * 0.5], { bone: 'torso', size: 0.7 });
    s.info = { E: { y: y + ry * 0.1, z: rz - r * 0.95, r, z0: rz }, espalda: [[y + ry * 0.98, 0.02, -4, 'cabeza'], [y + ry * 0.8, -rz * 0.56, 34, 'cabeza'], [y + ry * 0.36, -rz * 0.9, 66, 'cabeza'], [y - ry * 0.16, -rz * 0.98, 96, 'cabeza']], culo: [y - ry * 0.42, -rz * 0.84], ala: [rx * 0.5, y + ry * 0.36, -rz * 0.62], centro: [y, 0], tronco: [rx, ry, rz], k: 0.85, alto: y + ry }; return s;
  },
  ave(o, pelo) {
    const T = { normal: { size: [0.33, 0.35, 0.34], y: 0.52, head: { at: [0, 0.9, 0.12], r: 0.29 } }, gordito: { size: [0.44, 0.43, 0.42], y: 0.58, head: { at: [0, 0.96, 0.12], r: 0.3 } }, largo: { size: [0.28, 0.27, 0.5], y: 0.5, head: { at: [0, 0.88, 0.32], r: 0.26 } }, alto: { size: [0.3, 0.32, 0.34], y: 0.82, head: { at: [0, 1.44, 0.2], r: 0.24 } } }[o.talla], w = o.ala || dark(o.color, 0.08);
    const s = birdBase('criatura', { body: pelo, belly: o.panza, wing: w, beak: o.pico, leg: o.garra || o.pico, beakShape: 'no', tail: false, res: 80, ...T }), { hy, hz, r, y, size: [bx, by, bz] } = s.info; if (o.talla === 'alto') s.set({ group: 'cuerpo' }).limb([[0, 0.96, 0.08, 0.14], [0, 1.22, 0.16, 0.11], [0, 1.4, 0.2, 0.12]], 'pelo', { bone: 'cabeza', blend: 0.08 }).hard();
    if (o.alas !== 'no') s.parts = s.parts.filter((p) => !(p.mat === 'ala' && p.shape === 'ball')); s.mat('garra', o.garra || o.pico);
    s.info = { E: { y: hy, z: hz, r }, espalda: [[hy + r * 0.9, hz - r * 0.2, -18, 'cabeza'], [hy + r * 0.4, hz - r * 0.86, 46, 'cabeza'], [y + by * 0.9, -bz * 0.32, 24, 'torso'], [y + by * 0.56, -bz * 0.76, 52, 'torso']], culo: [y + by * 0.02, -bz * 0.92], ala: [bx * 0.6, y + by * 0.56, -bz * 0.1], centro: [y, 0], tronco: [bx, by, bz], k: 0.9 }; return s;
  },
  pez(o, pelo) {
    const [rx, ry, rz] = { normal: [0.29, 0.34, 0.44], gordito: [0.4, 0.41, 0.42], largo: [0.23, 0.25, 0.68], alto: [0.21, 0.5, 0.4] }[o.talla], y = 0.64, s = new Sculpt('criatura', { rig: 'pez', res: 84 }), a = o.ala || o.acento;
    s.mat('pelo', { ...pelo, rough: 0.35 }).mat('panza', o.panza).mat('pata', a).mat('garra', a).mat('aleta', { color: a, color2: dark(a, 0.1), pattern: 'stripes', axis: 'y', scale: 13, amount: 0.3, wobble: 0.1, rough: 0.5, sss: 0.5 }).bone('torso', 'root', [0, y, 0]).bone('cabeza', 'torso', [0, y, rz * 0.3]).bone('cola1', 'torso', [0, y, -rz * 0.7]).bone('cola2', 'cola1', [0, y, -rz * 1.18]).bones2('aleta', 'torso', [rx * 0.86, y - ry * 0.28, rz * 0.24]);
    s.soft('cuerpo', 0.12).ball([0, y, 0.04], [rx, ry, rz], 'pelo', { bone: 'torso' }).limb([[0, y, -rz * 0.5, Math.min(rx, ry) * 0.72], [0, y, -rz * 1.2, 0.07]], 'pelo', { bone: 'cola1' }).paint('ball', { at: [0, y - ry * 0.86, rz * 0.2], size: [rx * 0.86, ry * 0.66, rz * 0.9], bone: 'torso' }, 'panza').hard();
    s.leaf([rx * 0.84, y - ry * 0.26, rz * 0.26], 0.32, 0.22, 'aleta', { rot: [-60, 40, -96], bone: 'aleta.L', mirror: true, thick: 0.03 }); const r = Math.min(rx, ry);
    s.anchor('cabeza', [0, y + ry * 0.94, rz * 0.22], { bone: 'torso', size: 0.72 }).anchor('cara', [0, y + ry * 0.18, rz * 0.96], { bone: 'torso', size: 0.8 }).anchor('cuello', [0, y, rz * 0.12], { bone: 'torso', size: rx / 0.2, rot: [90, 0, 0] }).anchor('lomo', [0, y + ry * 0.9, -rz * 0.2], { bone: 'torso', size: 0.9 }).anchor('mano', [rx * 1.5, y - ry * 0.4, rz * 0.4], { bone: 'aleta.L', size: 0.7 });
    s.info = { E: { y: y + ry * 0.06, z: rz + 0.04 - r * 0.95, r, z0: rz + 0.04, lado: true }, espalda: [[y + ry * 0.94, rz * 0.34, -18, 'torso'], [y + ry * 1.0, 0.02, 0, 'torso'], [y + ry * 0.9, -rz * 0.38, 20, 'torso'], [y + ry * 0.56, -rz * 0.76, 40, 'torso']], culo: [y, -rz * 1.16], ala: [rx * 0.7, y + ry * 0.5, 0], centro: [y, 0], tronco: [rx, ry, rz], k: 0.85 }; return s;
  },
  serpiente(o, pelo) {
    const g = { normal: 1, gordito: 1.28, largo: 0.88, alto: 0.95 }[o.talla], up = { alto: 0.36, largo: 0.12 }[o.talla] || 0, s = new Sculpt('criatura', { rig: 'serpiente', res: 92 }), n = o.talla === 'largo' ? 22 : 16, coil = [], r = 0.255, Y = 1.16 + up;
    s.mat('pelo', { ...pelo, rough: 0.4 }).mat('panza', o.panza).mat('pata', o.color).mat('garra', o.garra || o.color); for (let i = 0; i <= n; i++) { const a = i * 0.62 + (16 - n) * 0.62, R = 0.46 + (n - 16) * 0.018 - i * 0.014; coil.push([Math.cos(a) * R, 0.12 * g + i * 0.022, Math.sin(a) * R * 0.9, (0.05 + Math.min(1, i / 6) * 0.07) * g]); }
    s.bone('cuello', 'root', [0, 0.44, 0]).bone('torso', 'cuello', [0, 0.6, 0]).bone('cabeza', 'cuello', [0, Y - 0.12, 0.1]).soft('cuerpo', 0.02).limb(coil, 'pelo').limb([coil.at(-1), [0.02, 0.62, -0.1, 0.135 * g], [0, 0.88 + up * 0.6, -0.03, 0.125 * g], [0, Y - 0.1, 0.06, 0.125 * g]], 'pelo', { bones: ['root', 'cuello', 'cuello'], blend: 0.08 }).ball([0, Y, 0.14], [r * 1.08, r * 0.92, r * 1.02], 'pelo', { bone: 'cabeza', blend: 0.07 }).paint('limb', { path: [[0, 0.6, 0.06, 0.1 * g], [0, 0.88 + up * 0.6, 0.11 * g, 0.09 * g], [0, Y - 0.14, 0.19, 0.09 * g]], bone: 'cuello' }, 'panza').hard();
    s.anchor('cabeza', [0, Y + r * 0.84, 0.12], { bone: 'cabeza', size: 0.7 }).anchor('cara', [0, Y + 0.03, 0.14 + r * 0.92], { bone: 'cabeza', size: 0.7 }).anchor('cuello', [0, Y - 0.24, 0.05], { bone: 'cabeza', size: 0.78 * g }).anchor('lomo', [0, 0.8, -0.16], { bone: 'cuello', size: 0.8 });
    s.info = { E: { y: Y, z: 0.14, r }, espalda: [[Y + r * 0.9, 0.06, -10, 'cabeza'], [Y + r * 0.2, 0.14 - r * 0.98, 60, 'cabeza'], [Y - 0.26, -0.06 * g - 0.03, 82, 'cuello'], [0.76, -0.1 - 0.09 * g, 84, 'cuello']], culo: null, ala: [0.06, 0.86 + up * 0.5, -0.1 * g], centro: [0.3, 0], tronco: [0.42, 0.28, 0.4], k: 0.8 }; return s;
  },
  bicho(o, pelo) {
    const [ax, ay, az] = { normal: [0.26, 0.23, 0.33], gordito: [0.36, 0.32, 0.36], largo: [0.2, 0.18, 0.5], alto: [0.24, 0.32, 0.28] }[o.talla], y = 0.36, s = new Sculpt('criatura', { rig: 'cuadrupedo', res: 82 }), p = o.garra || dark(o.color, 0.2), zA = -0.14 - az;
    s.mat('pelo', { ...pelo, rough: 0.4 }).mat('panza', o.panza).mat('pata', p).mat('garra', p).bone('torso', 'root', [0, y, 0]).bone('cabeza', 'torso', [0, y + 0.08, 0.2]).bones2('pataD', 'torso', [0.12, y - 0.04, 0.08]).bones2('pataT', 'torso', [0.12, y - 0.04, -0.08]);
    s.soft('cuerpo', 0.04).ball([0, y + 0.02, 0], [0.18, 0.16, 0.2], 'panza', { bone: 'torso' }).ball([0, y + ay * 0.42, zA], [ax, ay, az], 'pelo', { bone: 'torso' }).ball([0, y + 0.2, 0.3], [0.29, 0.255, 0.25], 'pelo', { bone: 'cabeza' }).hard();
    const pares = PARES[o.patas] || 3, zTop = az * 0.42, dz = pares > 1 ? (zTop * 2) / (pares - 1) : 0; for (let i = 0; i < pares; i++) { const z = pares > 1 ? zTop - i * dz : 0, e = 1 + (z / Math.max(0.01, zTop)) * 0.25; s.tube([[0.12, y - 0.02, z, 0.036], [0.36, y + 0.12, z * 1.9 * e, 0.032], [0.47, 0.015, z * 2.7 * e, 0.018]], 'pata', { bone: i % 2 ? 'pataT.L' : 'pataD.L', mirror: true }); }
    s.anchor('cabeza', [0, y + 0.42, 0.28], { bone: 'cabeza', size: 0.74 }).anchor('cara', [0, y + 0.23, 0.53], { bone: 'cabeza', size: 0.74 }).anchor('cuello', [0, y + 0.04, 0.12], { bone: 'cabeza', size: 0.95, rot: [50, 0, 0] }).anchor('lomo', [0, y + ay * 1.3, zA], { bone: 'torso', size: 0.9 });
    s.info = { E: { y: y + 0.2, z: 0.3, r: 0.27 }, espalda: [[y + 0.44, 0.22, -14, 'cabeza'], [y + ay * 1.34, zA + az * 0.42, -14, 'torso'], [y + ay * 1.42, zA, 0, 'torso'], [y + ay * 1.2, zA - az * 0.52, 26, 'torso']], culo: [y + ay * 0.42, zA - az * 0.9], ala: [0.07, y + 0.17, -0.04], centro: [y + ay * 0.42, zA], tronco: [ax, ay, az], k: 0.8 }; return s;
  },
};

// ---------------------------------------------------------------- cara

const cz = (E, x, dy) => (E.z0 !== undefined ? 0 : E.z) + (E.z0 !== undefined ? E.z0 * Math.sqrt(Math.max(0.02, 1 - (x / (E.r * 1.08)) ** 2 - (dy / (E.r * 1.05)) ** 2)) : E.r * 0.95 * Math.sqrt(Math.max(0.02, 1 - (x / (E.r * 1.08)) ** 2 - (dy / (E.r * 0.94)) ** 2)));
function hocico(s, o, E) {
  const { y, r } = E, z = cz(E, 0, -r * 0.2) - r * 0.95 * 0.96, G = { bone: 'cabeza', group: 'cuerpo' }, H = { bone: 'cabeza' }, nariz = (ny, nz, k = 1) => s.ball([0, ny, nz], [r * 0.115 * k, r * 0.08 * k, r * 0.075 * k], '#2d1f28', H);
  switch (o.hocico) {
    case 'corto': s.ball([0, y - r * 0.3, z + r * 0.78], [r * 0.46, r * 0.33, r * 0.34], 'panza', { ...G, blend: 0.05 }).hard(); nariz(y - r * 0.15, z + r * 1.09); return { y: y - r * 0.32, z: z + r * 1.115, w: r * 0.3 };
    case 'largo': s.ball([0, y - r * 0.22, z + r * 0.86], [r * 0.5, r * 0.37, r * 0.8], o.dibujo === 'liso' ? 'pelo' : 'panza', { ...G, blend: 0.07 }).hard(); if (o.cuerpo === 'serpiente' || o.piel === 'escamas') s.ball([r * 0.17, y - r * 0.04, z + r * 1.56], [r * 0.06, r * 0.045, r * 0.045], '#2d1f28', { ...H, mirror: true }); else nariz(y - r * 0.08, z + r * 1.62, 1.1); return { y: y - r * 0.34, z: z + r * 1.63, w: r * 0.3 };
    case 'cerdo': { const m = shiftHex(mixHex(o.color, '#f59aa6', 0.78), { light: 0.02 }); s.hard().cyl([0, y - r * 0.16, z + r * 1.02], r * 0.34, r * 0.34, m, { ...H, rot: [90, 0, 0], round: r * 0.08, r2: r * 0.31 }).ball([r * 0.12, y - r * 0.15, z + r * 1.19], [r * 0.055, r * 0.085, r * 0.03], dark(m, 0.25), { ...H, mirror: true }); return { y: y - r * 0.58, z: cz(E, 0, -r * 0.58) + 0.006, w: r * 0.27 }; }
    case 'pico': s.hard().mat('pico', { color: o.pico, rough: 0.45 }).cone([0, y - r * 0.16, z + r * 0.84], r * 0.27, r * 0.66, 'pico', { ...H, rot: [96, 0, 0], seg: 10 }); return null;
    case 'pato': s.hard().mat('pico', { color: o.pico, rough: 0.45 }).soft('pico', 0.03).ball([0, y - r * 0.2, z + r * 1.08], [r * 0.4, r * 0.12, r * 0.46], 'pico', { ...H, rot: [8, 0, 0] }).ball([0, y - r * 0.33, z + r * 1.0], [r * 0.32, r * 0.08, r * 0.36], dark(o.pico, 0.06), { ...H, blend: 0.004 }).hard().ball([r * 0.12, y - r * 0.1, z + r * 1.24], [r * 0.035, r * 0.025, r * 0.03], dark(o.pico, 0.25), { ...H, mirror: true }); return null;
    case 'trompa': s.limb([[0, y - r * 0.1, z + r * 0.72, r * 0.3], [0, y - r * 0.62, z + r * 1.2, r * 0.21], [0, y - r * 1.16, z + r * 1.24, r * 0.165], [0, y - r * 1.4, z + r * 1.52, r * 0.15]], 'pelo', { ...G, blend: 0.07 }).hard(); for (const q of [0.55, 0.85, 1.12]) s.line([[-r * 0.13, y - r * q, z + r * (1.36 + (q > 0.6 ? 0.06 : 0))], [r * 0.13, y - r * q, z + r * (1.36 + (q > 0.6 ? 0.06 : 0))]], 0.008, dark(o.color, 0.14), H); return null;
    default: s.hard(); return { y: y - r * 0.32, z: cz(E, 0, -r * 0.32) + 0.008, w: r * 0.32, cara: true };
  }
}
function boca(s, o, m, E) {
  if (!m) return; const H = { bone: 'cabeza' }, tinta = dark(o.color, claro(o.color) ? 0.5 : 0.3), { y, z, w } = m, abierta = (k, h) => { const p = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; p.push([Math.cos(a) * w * k, Math.sin(a) * w * h]); } s.extrude([0, y + w * 0.12, z - 0.014], p, 0.03, '#6b2536', { ...H, bevel: 0.006, rot: [m.cara ? 12 : 4, 0, 0] }); };
  s.set(H); switch (o.boca) {
    case 'risa': abierta(1.15, 1.0); s.ball([0, y - w * 0.56, z - 0.004], [w * 0.5, w * 0.24, 0.014], '#f07a86', H); break;
    case 'dientes': abierta(1.5, 1.0); for (let i = -3; i <= 3; i++) if (i) s.cone([i * w * 0.36, y + w * 0.13, z + 0.004 - Math.abs(i) * w * 0.05], w * 0.15, w * 0.42, '#fffbe8', { ...H, rot: [180, 0, 0], seg: 5 }); break;
    case 'colmillos': smile(s, y, z, w * 1.15, tinta); s.cone([w * 0.62, y + w * 0.08, z - w * 0.14], w * 0.13, w * 0.46, '#fffbe8', { ...H, rot: [180, 0, 0], mirror: true, seg: 6 }); break;
    case 'lengua': smile(s, y, z, w, tinta); s.ball([w * 0.1, y - w * 0.3, z - 0.004], [w * 0.3, w * 0.4, 0.018], '#f07a86', { ...H, rot: [12, 0, 0] }); break;
    case 'seria': s.line([[0, y, z], [w * 0.9, y, z - w * 0.2]], 0.012, tinta, { ...H, mirror: true }); break;
    case 'triste': case 'enfado': s.line([[0, y + w * 0.04, z], [w * 0.55, y - w * 0.03, z - w * 0.08], [w * 1.02, y - w * 0.36, z - w * 0.26]], 0.0125, tinta, { ...H, mirror: true }); if (o.boca === 'enfado') s.cone([w * 0.42, y - w * 0.04, z - w * 0.06], w * 0.11, w * 0.34, '#fffbe8', { ...H, mirror: true, seg: 6 }); break;
    default: smile(s, y, z, w, tinta);
  }
  void E;
}
function ojos(s, o, E) {
  const { y, r } = E, H = { bone: 'cabeza' }, pico = ['pico', 'pato', 'trompa'].includes(o.hocico), up = r * (o.hocico === 'no' || o.hocico === 'cerdo' ? 0.12 : 0.07), iris = o.ojos || { normal: null, grandes: '#3f7fc8', gato: '#ffc93d', brillo: '#ffe27a' }[o.mirada], pon = (x, dy, k, dir, mirror) => {
    const big = o.mirada === 'grandes', K = { normal: 1, grandes: 1.42, gato: 1.3, brillo: 1.05, felices: 1.2, dormida: 1.2 }[o.mirada], st = { normal: 'dot', grandes: 'big', gato: 'slit', brillo: 'glow', felices: 'closed', dormida: 'closed' }[o.mirada];
    if (x && !E.lado && (o.boca === 'enfado' || o.boca === 'triste')) { const q = o.boca === 'enfado' ? 1 : -1, ry = k * K * 1.55, a = [x - r * 0.17, dy + r * (ry - 0.055 * q)], b = [x + r * 0.17, dy + r * (ry + 0.075 * q)]; s.line([a, b].map(([u, v]) => [u, y + v, cz(E, u, v) + r * 0.03]), 0.0145, dark(o.color, claro(o.color) ? 0.45 : 0.3), { ...H, mirror: true }); }
    s.eye([x, y + dy, cz(E, x, dy) - r * (big ? 0.06 : 0.02)], r * k * K, { ...H, style: k > 0.24 && st === 'dot' ? 'big' : st, happy: st !== 'closed' || o.mirada === 'felices', ...(st === 'glow' ? { color: iris } : { iris: iris || (k > 0.24 ? '#5a3b2c' : null) }), dir, tall: st === 'closed' ? 1 : k > 0.24 ? 1.05 : 1.3, mirror });
  };
  if (o.cuantos === 'uno') pon(0, r * (pico ? 0.32 : 0.22), 0.27, [0, 0.05, 1], false); else { if (E.lado) pon(r * 0.66, r * 0.2, 0.2, [0.85, 0.08, 0.7], true); else pon(r * 0.46, up, 0.17, [0.3, 0.04, 1], true); if (o.cuantos === 'tres') pon(0, r * 0.56, 0.155, [0, 0.4, 1], false); else if (o.cuantos !== 'dos') { pon(r * 0.24, r * 0.54, 0.118, [0.15, 0.35, 1], true); if (o.cuantos !== 'cuatro') pon(0, r * 0.8, 0.1, [0, 0.8, 0.8], false); if (o.cuantos === 'muchos') pon(r * 0.66, r * 0.44, 0.09, [0.6, 0.4, 0.8], true); } }
  if (o.mofletes && !E.lado && o.piel !== 'escamas') { const x = r * 0.72, dy = -r * 0.22; s.ball([x, y + dy, cz(E, x, dy)], [r * 0.12, r * 0.07, r * 0.06], mixHex(o.color, '#ff6f7f', 0.62), { ...H, mirror: true }); }
}

// ---------------------------------------------------------------- orejas, cuernos, cola, alas y lomo

function orejas(s, o, E) {
  const { y, r } = E, z = E.z0 !== undefined ? E.z0 * 0.1 : E.z, top = E.alto ? E.alto - y : r * 0.94, m = o.oreja || 'pelo', dentro = mixHex(o.panza, '#f2939c', 0.5), at = (n) => s.bones2('oreja', 'cabeza', n);
  switch (o.orejas) {
    case 'punta': { const e = s.info; s.info = { hx: 0, hy: y + (top - r * 0.94), hz: z, head: r }; pointyEars(s, { mat: m, inner: dentro, h: 0.36, w: 0.17 }); s.info = e; break; }
    case 'redondas': at([r * 0.72, y + top * 0.8, z - 0.03]).ball([r * 0.76, y + top * 0.86, z - 0.03], [r * 0.34, r * 0.35, r * 0.15], m, { bone: 'oreja.L', mirror: true }).ball([r * 0.76, y + top * 0.86, z - 0.03 + r * 0.1], [r * 0.21, r * 0.22, r * 0.09], dentro, { bone: 'oreja.L', mirror: true }); break;
    case 'largas': at([r * 0.36, y + top * 0.86, z - 0.02]).soft('orejas', 0.02).limb([[r * 0.34, y + top * 0.8, z - 0.02, r * 0.17], [r * 0.46, y + top + r * 0.55, z - 0.06, r * 0.235], [r * 0.56, y + top + r * 1.15, z - 0.1, r * 0.13]], m, { bone: 'oreja.L', mirror: true, flat: 0.55 }).paint('limb', { path: [[r * 0.4, y + top + r * 0.12, z + r * 0.12, r * 0.1], [r * 0.47, y + top + r * 0.56, z + r * 0.09, r * 0.145], [r * 0.54, y + top + r * 0.98, z + r * 0.02, r * 0.08]], bone: 'oreja.L', mirror: true }, dentro).hard(); break;
    case 'caidas': at([r * 0.66, y + top * 0.74, z]).soft('orejas', 0.03).limb([[r * 0.6, y + top * 0.72, z - 0.02, r * 0.16], [r * 1.06, y + top * 0.56, z + 0.01, r * 0.2], [r * 1.24, y - r * 0.04, z + 0.04, r * 0.21], [r * 1.2, y - r * 0.38, z + 0.05, r * 0.13]], o.oreja || dark(o.color, 0.09), { bone: 'oreja.L', mirror: true, flat: 0.7 }).hard(); break;
    case 'grandes': at([r * 0.86, y + r * 0.2, z - 0.04]).ball([r * 1.42, y + r * 0.22, z - 0.08], [r * 0.7, r * 0.78, r * 0.12], m, { bone: 'oreja.L', mirror: true, rot: [0, -22, -8] }).ball([r * 1.44, y + r * 0.2, z - 0.05], [r * 0.52, r * 0.59, r * 0.1], dentro, { bone: 'oreja.L', mirror: true, rot: [0, -22, -8] }); break;
    case 'antenas': at([r * 0.34, y + top * 0.86, z + 0.04]).tube([[r * 0.32, y + top * 0.84, z + r * 0.2, r * 0.055], [r * 0.5, y + top + r * 0.42, z + r * 0.32, r * 0.05], [r * 0.72, y + top + r * 0.72, z + r * 0.44, r * 0.045]], dark(o.color, 0.12), { bone: 'oreja.L', mirror: true, seg: 7 }).ball([r * 0.73, y + top + r * 0.76, z + r * 0.45], r * 0.13, o.acento, { bone: 'oreja.L', mirror: true }); break;
    default:
  }
}
function cuernos(s, o, E) {
  if (o.cuernos === 'no') return; const { y, r } = E, z = E.z0 !== undefined ? E.z0 * 0.1 : E.z, top = E.alto ? E.alto - y : r * 0.94, H = { bone: 'cabeza' }, c = o.cuerno, x = o.orejas === 'no' || o.orejas === 'caidas' || o.orejas === 'grandes' ? 0.44 : 0.3;
  s.mat('cuerno', { color: c, color2: dark(c, 0.15), pattern: 'stripes', axis: 'y', scale: 11, amount: 0.3, wobble: 0, rough: 0.5 });
  switch (o.cuernos) {
    case 'uno': s.cone([0, y + top * 0.82, z + r * 0.42], r * 0.15, r * 1.02, 'cuerno', { ...H, rot: [22, 0, 0], seg: 12 }); break;
    case 'dos': s.tube([[r * x, y + top * 0.82, z + r * 0.05, r * 0.16], [r * (x + 0.34), y + top + r * 0.3, z - r * 0.02, r * 0.115], [r * (x + 0.28), y + top + r * 0.78, z + r * 0.06, r * 0.015]], 'cuerno', { ...H, mirror: true }); break;
    case 'diablo': s.tube([[r * x, y + top * 0.86, z + r * 0.24, r * 0.125], [r * (x + 0.14), y + top + r * 0.2, z + r * 0.3, r * 0.085], [r * (x + 0.02), y + top + r * 0.44, z + r * 0.34, r * 0.012]], c === '#f2e2bd' ? '#c8374a' : c, { ...H, mirror: true }); break;
    case 'ciervo': { const m = c === '#f2e2bd' ? '#a87a4c' : c, X = r * x; s.tube([[X, y + top * 0.84, z, r * 0.1], [X + r * 0.3, y + top + r * 0.4, z - r * 0.12, r * 0.08], [X + r * 0.52, y + top + r * 0.86, z - r * 0.04, r * 0.062], [X + r * 0.42, y + top + r * 1.24, z + r * 0.08, r * 0.02]], m, { ...H, mirror: true }).tube([[X + r * 0.2, y + top + r * 0.24, z - r * 0.06, r * 0.06], [X + r * 0.2, y + top + r * 0.52, z + r * 0.24, r * 0.018]], m, { ...H, mirror: true }).tube([[X + r * 0.42, y + top + r * 0.62, z - r * 0.08, r * 0.055], [X + r * 0.84, y + top + r * 0.92, z - r * 0.02, r * 0.018]], m, { ...H, mirror: true }); break; }
    case 'carnero': { const p = []; for (let i = 0; i <= 12; i++) { const a = 1.9 - i * 0.44, R = r * (0.5 - i * 0.025); p.push([r * (0.82 + i * 0.026), y + r * 0.28 + Math.sin(a) * R, z - r * 0.18 + Math.cos(a) * R * -1, r * (0.185 - i * 0.0135)]); } s.tube(p, 'cuerno', { ...H, mirror: true, steps: 30 }); break; }
    default:
  }
}
function cola(s, o) {
  const c = s.info.culo; if (!c || (o.cola === 'no' && o.cuerpo !== 'pez')) return; const [y, z] = c, m = o.tcola || 'pelo', B = ['cola1', 'cola2', 'cola3', 'cola4'], hueso = (pts) => pts.forEach((p, i) => s.bone(B[i], i ? B[i - 1] : 'torso', p.slice(0, 3))), T = o.cuerpo === 'pez' ? 'pez' : o.cola;
  const limb = (path, mat = m) => { hueso(path.slice(0, -1).slice(0, 4)); s.soft('cola', 0.05).limb(path, mat, { bones: B.slice(0, path.length - 1).concat(Array(8).fill(B[Math.min(3, path.length - 2)])).slice(0, path.length - 1) }).hard(); return B[Math.min(3, path.length - 2)]; };
  const suelo = (v) => Math.max(0.09, v);
  switch (T) {
    case 'corta': if (o.cuerpo === 'ave') { hueso([[0, y, z]]); for (const a of [-20, 0, 20]) s.leaf([0, y, z + 0.04], 0.34, 0.15, o.tcola || 'ala', { rot: [-100, a, 0], bend: -10, thick: 0.03, bone: 'cola1' }); } else limb([[0, y, z + 0.06, 0.09], [0, y + 0.08, z - 0.14, 0.075], [0, y + 0.17, z - 0.22, 0.03]]); break;
    case 'larga': limb([[0, y, z + 0.08, 0.08], [0.02, y + 0.06, z - 0.2, 0.07], [0.07, y + 0.32, z - 0.34, 0.066], [0.14, y + 0.58, z - 0.26, 0.07]]); break;
    case 'peluda': { const b = limb([[0, y, z + 0.08, 0.07], [0.02, y + 0.02, z - 0.2, 0.15], [0.06, y + 0.22, z - 0.46, 0.19], [0.1, y + 0.52, z - 0.54, 0.15], [0.12, y + 0.74, z - 0.46, 0.03]]); void b; s.set({ bone: 'cola3', group: 'cola' }).paint('ball', { at: [0.11, y + 0.68, z - 0.5], size: [0.2, 0.19, 0.2], bone: 'cola4' }, 'panza').hard(); break; }
    case 'punta': { const b = limb([[0, y, z + 0.08, 0.07], [0.05, suelo(y - 0.1), z - 0.24, 0.05], [0.2, suelo(y - 0.02), z - 0.46, 0.042], [0.32, y + 0.24, z - 0.46, 0.034]]); s.extrude([0.32, y + 0.2, z - 0.46], [[-0.03, 0.02], [-0.13, -0.03], [0, 0.25], [0.13, -0.03], [0.03, 0.02], [0, 0]].reverse(), 0.05, o.acento, { bevel: 0.015, bone: b, rot: [0, 24, -14] }); break; }
    case 'pompon': hueso([[0, y, z]]); s.soft('cola', 0.04, { noise: [0.018, 12, 4] }).ball([0, y + 0.05, z - 0.06], 0.15, o.tcola || 'panza', { bone: 'cola1' }).hard(); break;
    case 'rizada': { hueso([[0, y, z]]); const p = []; for (let i = 0; i <= 14; i++) { const a = i * 0.72; p.push([Math.sin(a) * 0.075, y + 0.06 + Math.cos(a) * 0.07 + i * 0.006, z + 0.05 - i * 0.022, 0.034 - i * 0.0015]); } s.tube(p, m, { bone: 'cola1', steps: 40 }); break; }
    case 'pez': { const F = o.cuerpo === 'pez', a = o.tcola || (F ? 'aleta' : o.acento), b = F ? 'cola2' : limb([[0, y, z + 0.08, 0.13], [0.0, suelo(y - 0.06), z - 0.26, 0.09], [0, y + 0.02, z - 0.46, 0.05]]), zz = F ? z + 0.02 : z - 0.44, yy = F ? y : y + 0.02; if (F) for (const [rr, l] of [[-50, 0.5], [-90, 0.28], [-130, 0.5]]) s.leaf([0, yy, zz], l, 0.24, a, { rot: [rr, 0, 0], bone: b, thick: 0.03, fold: 0 }); else for (const d of [34, -34]) s.leaf([0, yy, zz], 0.4, 0.2, a, { rot: [-70, d, 0], bone: b, thick: 0.03 }); break; }
    default:
  }
}
function alas(s, o) {
  if (o.alas === 'no') return; const { ala: [x, y, z], k } = s.info, color = o.ala || o.acento, bone = 'torso';
  if (o.alas === 'plumas') { featherWings(s, [x, y, z], k * 0.92, o.ala || '#fbf8f0'); return; }
  if (o.alas === 'murcielago') { wingPair(s, { at: [x, y, z], span: k, bone, arm: o.ala ? dark(o.ala, 0.08) : dark(o.color, 0.06), skin: { color: o.ala || mixHex(o.color, o.acento, 0.55), rough: 0.7, sss: 0.5 }, claw: 'cuerno' }); if (!s.materials.cuerno) s.mat('cuerno', '#f2e2bd'); return; }
  s.bones2('ala', bone, [x, y, z]);
  if (o.alas === 'hada') { const m = { color: o.ala || mixHex(o.acento, '#ffffff', 0.45), glass: 0.35, rough: 0.1, emit: 0.18 }; s.leaf([x * 0.6, y, z], 0.86 * k, 0.36 * k, m, { rot: [-16, 0, -46], bone: 'ala.L', mirror: true, thick: 0.02 }).leaf([x * 0.6, y - 0.04, z], 0.62 * k, 0.28 * k, m, { rot: [-14, 0, -104], bone: 'ala.L', mirror: true, thick: 0.02 }); return; }
  const w1 = [[0.02, 0.0], [0.16, 0.34], [0.46, 0.56], [0.74, 0.52], [0.78, 0.28], [0.58, 0.02], [0.3, -0.08]], w2 = [[0.02, 0], [0.3, -0.04], [0.52, -0.14], [0.52, -0.38], [0.36, -0.52], [0.2, -0.42]], esc = (w, q = 1) => { const c = [0.38, w[1][1] > 0 ? 0.24 : -0.26]; return w.map(([a, b]) => [(c[0] + (a - c[0]) * q) * k * 1.05, (c[1] + (b - c[1]) * q) * k * 1.05]); };
  for (const [w, m] of [[w1, color], [w2, shiftHex(color, { hue: 34, light: 0.05 })]]) { s.extrude([x * 0.7, y, z], esc(w), 0.024, dark(color, 0.32), { bone: 'ala.L', rot: [0, 18, 0], mirror: true }); s.extrude([x * 0.7, y, z], esc(w, 0.78), 0.05, m, { bone: 'ala.L', rot: [0, 18, 0], mirror: true }); }
}
function lomo(s, o, E) {
  if (o.lomo === 'no') return; const { espalda: L, centro: [cy, cZ], tronco: [bx, by, bz] } = s.info, a = o.acento, k = E.r / 0.36, denso = []; // puntos intermedios: una fila sin huecos
  for (let i = 0; i < L.length; i++) { denso.push(L[i]); const n = L[i + 1]; if (n) denso.push([(L[i][0] + n[0]) / 2 + 0.012, (L[i][1] + n[1]) / 2, (L[i][2] + n[2]) / 2, n[3]]); }
  switch (o.lomo) {
    case 'pinchos': denso.forEach(([y, z, t, bone], i) => { const h = (0.2 - Math.abs(i - denso.length * 0.4) * 0.012) * Math.max(0.8, k); s.cone([0, y - 0.035, z], 0.062, h, a, { rot: [-t, 0, 0], bone, seg: 7 }); if (o.cuerpo !== 'serpiente' && i && i % 2 === 0) s.cone([bx * 0.5, y - 0.07, z], 0.05, h * 0.8, a, { rot: [-t, 0, -26], bone, mirror: true, seg: 7 }); }); break;
    case 'cresta': denso.forEach(([y, z, t, bone], i) => s.extrude([0, y - 0.03, z], [[-0.095, 0], [0.095, 0], [0.02, 0.13], [-0.075, 0.2 - i * 0.008]], 0.05, a, { bevel: 0.018, rot: [0, -90, 0], ...(t ? { rot: [0, -90, 0] } : {}), bone })); break;
    case 'aletas': denso.forEach(([y, z, t, bone], i) => { const h = 0.34 * (1 - Math.abs(i - denso.length * 0.42) / denso.length); s.leaf([0, y - 0.04, z], h, 0.2, a, { rot: [-t * 0.6 - 26, 0, 0], thick: 0.028, bone, fold: 0 }); }); break;
    case 'melena': { const m = o.melena || (o.color2 ? o.color2 : dark(o.color, 0.17)), { y, r } = E, z = E.z0 !== undefined ? 0 : E.z; s.mat('melena', { color: m, color2: dark(m, 0.1), pattern: 'fur', scale: 1.4, rough: 0.95 }).soft('melena', 0.07, { noise: [0.018, 9, 3] }).set({ bone: 'cabeza' }).ball([0, y, z - r * 0.44], [r * 1.24, r * 1.22, r * 0.56], 'melena'); for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; s.ball([Math.sin(q) * r * 1.16, y + Math.cos(q) * r * 1.14, z - r * 0.3], r * 0.34, 'melena'); } s.hard(); break; }
    case 'caparazon': { const c = a, pie = ['pie', 'bola'].includes(o.cuerpo); s.mat('concha', { color: c, color2: pale(c, 0.12), pattern: 'cobble', scale: 3.8, rough: 0.5 }).mat('borde', pale(mixHex(c, '#f2dfae', 0.6), 0.04));
      if (o.cuerpo === 'serpiente') { s.soft('concha', 0.02).ball([0, 0.34, 0], [0.56, 0.44, 0.52], 'concha', { bone: 'root' }).cut('box', { at: [0, 0.02, 0], size: [2, 0.5, 2] }, 'concha').hard().torus([0, 0.27, 0], 0.55, 0.05, 'borde', { rot: [90, 0, 0], bone: 'root' }); break; }
      if (pie) { s.soft('concha', 0.02).ball([0, cy + 0.02, -bz * 0.62], [bx * 1.12, by * 1.08, bz * 1.1], 'concha', { bone: 'torso' }).cut('box', { at: [0, cy, bz * 1.1], size: [2, 2, bz * 2.7], bone: 'torso' }, 'concha').hard().torus([0, cy + 0.02, -bz * 0.26], bx * 1.1, 0.045, 'borde', { squash: 1, bone: 'torso', rot: [0, 0, 0] }); break; }
      s.lathe([0, cy + by * 0.18, cZ], [[0, -0.04], [bx * 1.4, -0.04], [bx * 1.52, 0.02], [bx * 1.38, 0.09], [0.0, 0.09]], 'borde', { bone: 'torso', squash: (bz / bx) * 0.76 }).soft('concha', 0.02).ball([0, cy + by * 0.2, cZ], [bx * 1.32, by * 1.42, bz * 1.02], 'concha', { bone: 'torso' }).cut('box', { at: [0, cy + by * 0.2 - 0.5, cZ], size: [2, 1, 3], bone: 'torso' }, 'concha').hard(); s.anchor('lomo', [0, cy + by * 1.6, cZ], { bone: 'torso', size: 1.1 }); break; }
    default:
  }
}

export function criatura(q = {}) {
  const o = limpiaCriatura(q), s = CUERPOS[o.cuerpo](o, manto(o)); s.name = o.nombre || 'criatura'; if (o.piel === 'peludo') s.groups.cuerpo = { ...(s.groups.cuerpo || {}), noise: [0.017, 11, 5] };
  const E = { ...s.info.E, ...(s.info.alto ? { alto: s.info.alto } : {}) }; s.hard(); const m = hocico(s, o, E); s.hard(); boca(s, o, m, E); ojos(s, o, E); orejas(s, o, E); s.hard(); cuernos(s, o, E); cola(s, o); s.hard(); alas(s, o); lomo(s, o, E); s.hard(); s.set({ bone: undefined }); if (o.cuerpo === 'pez') s.view = { yaw: 56, pitch: 12 }; return s;
}

// ---------------------------------------------------------------- inventar

const CONJUNTOS = [['#6fbf73', '#fdf1c7', '#ff8a5c'], ['#5b8fd8', '#e8f3ff', '#ffc93d'], ['#ff8fa3', '#fff0e6', '#8a6fd0'], ['#8a6fd0', '#efe3ff', '#ffb347'], ['#f2a53d', '#fff3d6', '#3fa796'], ['#38b6c8', '#e4fbf6', '#ff7a5c'], ['#e2574c', '#ffe6c4', '#ffd23f'], ['#b8d86a', '#fbffe0', '#e2609a'], ['#fbf3e4', '#ffffff', '#ff9fb0'], ['#4a4f7a', '#c8d0f0', '#7ce8ff'], ['#c98a55', '#fbe7c8', '#7a4a2c'], ['#9aa6b8', '#f0f3f8', '#ff8fa3'], ['#ffd23f', '#fffbe0', '#ff7a4a'], ['#3fa796', '#e8fbe8', '#f7c12e']];
export function inventaCriatura(op = {}, semilla = 1) {
  const f = (n) => new Rng(semilla).fork('criatura').fork(n), o = { ...op }, si = (k, v) => { if (o[k] === undefined || o[k] === null) o[k] = v; }, w = (n, l) => f(n).weighted(l), t = op.tonos || {};
  si('cuerpo', w('cuerpo', [['cuatro', 6], ['pie', 3], ['bola', 3], ['ave', 1.4], ['serpiente', 0.8], ['bicho', 1], ['pez', 0.5]])); const c = o.cuerpo, [a, b, d] = f('conjunto').pick(CONJUNTOS);
  if (!op.color) { o.color = a; if (!op.color2 && (!op.dibujo || op.dibujo === 'liso')) o.panza ??= t.panza || b; } if (!op.color2) si('acento', d);
  si('talla', w('talla', [['normal', 5], ['gordito', 3], ['largo', 1], ['alto', 1.4]])); si('piel', w('piel', [['liso', 5], ['peludo', c === 'pez' || c === 'serpiente' || c === 'bicho' ? 0.01 : 4], ['escamas', c === 'pez' || c === 'serpiente' ? 4 : 1.2]]));
  si('dibujo', w('dibujo', [['liso', 6], ['manchas', 2], ['rayas', 2], ['lunares', 1.5], ['degradado', 1]])); const reptil = o.piel === 'escamas';
  si('hocico', w('hocico', { cuatro: [['corto', 5], ['largo', reptil ? 6 : 3], ['cerdo', 1], ['trompa', 0.7], ['no', 1]], pie: [['no', 4], ['corto', 4], ['largo', 1.5], ['cerdo', 1], ['pato', 0.6]], bola: [['no', 7], ['corto', 1.5], ['pico', 0.7], ['cerdo', 0.6]], ave: [['pico', 5], ['pato', 2]], pez: [['no', 1]], serpiente: [['corto', 2], ['largo', 3], ['no', 1]], bicho: [['no', 1]] }[c]));
  si('orejas', w('orejas', { cuatro: [['punta', 4], ['largas', 2], ['caidas', 2], ['redondas', 2], ['grandes', 0.8], ['no', reptil ? 8 : 0.4]], pie: [['redondas', 4], ['punta', 3], ['largas', 2], ['no', 2], ['antenas', 1]], bola: [['punta', 3], ['redondas', 2], ['largas', 2], ['antenas', 2], ['no', 1.5]], ave: [['no', 6], ['punta', 0.8]], pez: [['no', 1]], serpiente: [['no', 5], ['grandes', 0.4]], bicho: [['antenas', 1]] }[c]));
  si('cuernos', w('cuernos', [['no', 6], ['dos', reptil ? 3 : 1], ['uno', 1], ['diablo', 1], ['ciervo', c === 'cuatro' ? 0.8 : 0.1], ['carnero', c === 'cuatro' ? 0.6 : 0.1]].filter(([k]) => k === 'no' || c !== 'pez'))); si('cuantos', w('cuantos', [['dos', 9], ['uno', c === 'bola' || c === 'pie' ? 1.6 : 0.1], ['tres', c === 'bola' || c === 'pie' ? 0.9 : 0.1]]));
  si('mirada', w('mirada', [['normal', 6], ['grandes', 3], ['gato', reptil ? 3 : 0.5], ['felices', 0.7]])); si('ojos', t.ojos || f('ojos').pick(['#3f7fc8', '#4a9a5a', '#c98a2d', '#8a5fd0', '#e2609a', '#ffc93d'])); si('boca', w('boca', [['sonrisa', 5], ['risa', 2.4], ['colmillos', 2], ['lengua', 1.4], ['dientes', c === 'bola' || c === 'pie' ? 1.6 : 0.4]]));
  si('cola', w('cola', { cuatro: [['larga', 3], ['peluda', reptil ? 0.1 : 3], ['punta', 1.2], ['pompon', 1], ['corta', 1], ['rizada', 0.5]], pie: [['corta', 3], ['no', 2], ['pompon', 1.4], ['punta', 1.4], ['larga', 2]], bola: [['no', 4], ['corta', 1], ['punta', 1], ['pompon', 1]], ave: [['corta', 1]], pez: [['pez', 1]], serpiente: [['no', 1]], bicho: [['no', 1]] }[c]));
  si('alas', w('alas', [['no', 7], ['plumas', c === 'ave' ? 2 : 0.8], ['murcielago', reptil || o.cuernos !== 'no' ? 2 : 0.7], ['mariposa', c === 'bicho' ? 3 : 0.3], ['hada', c === 'bicho' ? 3 : 0.5]].filter(([k]) => k === 'no' || c !== 'pez'))); si('lomo', w('lomo', [['no', 7], ['pinchos', reptil ? 3 : 1], ['cresta', reptil ? 3 : 1], ['melena', c === 'cuatro' ? 1 : 0.1], ['caparazon', c === 'cuatro' || c === 'pie' ? 0.8 : 0.1], ['aletas', c === 'pez' ? 5 : 0.3]])); if (c === 'bicho') si('patas', w('patas', [['seis', 6], ['ocho', 3], ['cuatro', 1], ['muchas', 1]])); else si('patas', 'seis');
  return o;
}
