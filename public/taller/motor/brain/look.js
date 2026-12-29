// El aspecto, contado con palabras: «pelo azul de punta, piel morena, tres ojos, camiseta roja a rayas con una estrella».
// Lee trozos de frase y los convierte en opciones de los constructores (scratch.js y monster.js); y al revés, las cuenta.
import { longest } from './lexicon.js';
import { numberOf, listText } from './text.js';
import { TONOS_PIEL } from '../library/scratch.js';
import { catalog } from '../library/catalog.js';
import { BICHOS, DENIM, CUERO, mixOf } from '../library/kinds.js';
import { COLORS, shiftHex } from '../core/color.js';

/** Cómo se le cambia el aspecto: 'persona' y 'criatura' se construyen desde cero; un 'animal' solo si se le pide algo raro («un gato con tres ojos») */
export const kindOf = (id) => catalog.get(id)?.libre || (BICHOS[id] ? 'animal' : null);
export const tone = (hex, v) => (v === 'claro' ? shiftHex(hex, { light: 0.13 }) : v === 'oscuro' ? shiftHex(hex, { light: -0.14 }) : v === 'pastel' ? shiftHex(hex, { light: 0.14, chroma: 0.62 }) : shiftHex(hex, { chroma: 1.3, light: 0.03 }));

// ---------------------------------------------------------------- lo que cada parte hace con lo que se dice de ella

const PIEL = { morena: 'morena', clara: 'clara', palida: 'palida', oscura: 'oscura', negra: 'muyOscura', media: 'media' }, MUESTRAS = Object.keys(PIEL);
const has = (a, ...m) => m.some((x) => a.modos.has(x));
const segun = (a, mapa) => { for (const [v, l] of Object.entries(mapa)) if (has(a, ...l.split(' '))) return v; return null; };

const prenda = (slot, tipo) => (o, a, q) => {
  const g = o[slot] = { ...(typeof o[slot] === 'string' ? { tipo: o[slot] } : o[slot] || {}), ...(tipo ? { tipo } : {}) }; if (has(a, 'vaquero')) g.color = DENIM; else if (has(a, 'cuero')) g.color = CUERO; if (slot === 'abajo' && /^(vaqueros?|tejanos?|jeans)$/.test(a.raw) && !a.colores[0]) g.color = DENIM;
  if (a.colores[0]) { g.color = a.colores[0]; delete g.color2; if (a.colores[1]) g.color2 = a.colores[1]; if (slot === 'arriba') { delete q.color; delete q.color2; } } if (has(a, 'verticales')) g.dibujo = 'verticales'; else if (a.dibujo) g.dibujo = a.dibujo; else if (has(a, 'liso')) g.dibujo = 'liso';
  if (slot === 'arriba') { if (a.pecho) { o.pecho = a.pecho; delete o.texto; } if (a.texto) { o.pecho = 'texto'; o.texto = a.texto; } } if (slot === 'abajo' && has(a, 'largo') && g.tipo === 'falda') g.tipo = 'faldaLarga'; if (slot === 'abajo' && has(a, 'corto') && g.tipo === 'pantalon') g.tipo = 'corto';
};
const corte = (peinado) => (o, a) => { o.peinado = typeof peinado === 'function' ? peinado(a, o) : peinado; if (a.arco) o.pelo = 'arcoiris'; else if (a.colores[0]) o.pelo = a.colores[0]; };
// Un conjunto entero: pijama, chándal, uniforme… Si no se dice de qué color, lleva el suyo
const conjunto = (arriba, abajo, d, pies) => (o, a, q) => { prenda('arriba', arriba)(o, a, q); const c = o.arriba.color ||= d.color; if (!a.colores[0] && !a.dibujo && d.dibujo) o.arriba.dibujo ||= d.dibujo; o.arriba.como = d.como; o.abajo = { tipo: abajo, color: d.otro || c, ...(o.arriba.dibujo && !d.otro ? { dibujo: o.arriba.dibujo } : {}) }; if (pies && !o.pies) o.pies = { tipo: pies }; };

const P = {
  pelo(o, a) {
    if (a.arco) o.pelo = 'arcoiris'; else if (a.colores[0]) o.pelo = a.colores[0]; const chica = o.quien === 'chica' || a.chica;
    const p = has(a, 'coletas') ? 'coletas' : has(a, 'coleta') ? 'coleta' : has(a, 'trenzas') ? 'trenzas' : has(a, 'monos') ? 'monos' : has(a, 'recogido') ? 'mono' : has(a, 'cresta') ? 'cresta' : has(a, 'afro') ? 'afro' : has(a, 'rapado') ? 'rapado' : has(a, 'punta', 'loco') ? 'picos' : has(a, 'ondulado') || (has(a, 'largo') && has(a, 'rizado')) ? 'ondulado' : has(a, 'rizado') ? 'rizado' : has(a, 'melenita') ? 'bob' : has(a, 'largo', 'suelto') ? 'largo' : has(a, 'flequillo') ? 'flequillo' : has(a, 'tupe') ? 'tupe' : has(a, 'lado') ? 'lado' : has(a, 'corto') ? 'corto' : has(a, 'liso') ? (chica ? 'largo' : 'flequillo') : null; if (p) o.peinado = p;
  },
  ojos(o, a) { if (a.colores[0]) o.ojos = a.colores[0]; const m = segun(a, { grandes: 'grande redondo abierto', felices: 'cerrado feliz', dormida: 'dormido', brillo: 'brillante' }); if (m) o.mirada = m; },
  piel(o, a) { const t = a.piel; if (t) o.piel = t; else if (a.colores[0]) o.piel = a.colores[0]; },
  boca(o, a) { const b = segun(a, { risa: 'abierto grande', triste: 'triste', enfado: 'enfadado', recta: 'serio cerrado', sorpresa: 'sorpresa', lengua: 'burla', sonrisa: 'feliz' }); if (b) o.boca = b; }, cara(o, a) { P.boca(o, a); if (has(a, 'dormido')) o.mirada = 'dormida'; },
  sonrisa(o, a) { o.boca = has(a, 'grande', 'abierto', 'ancho') ? 'risa' : 'sonrisa'; }, lengua(o) { o.boca = 'lengua'; }, colmillos(o) { o.boca = 'colmillos'; }, dientes(o, a) { o.boca = has(a, 'afilado', 'punta') ? 'colmillos' : 'risa'; }, nariz(o) { o.nariz = true; }, orejas(o, a) { if (has(a, 'punta', 'elfo', 'largo')) o.orejas = 'elfo'; }, pecas(o) { o.pecas = true; }, mofletes(o) { o.mofletes = true; }, pestanas(o) { o.pestanas = true; },
  barba(o, a) { o.barba = has(a, 'largo', 'grande', 'peludo') ? 'larga' : has(a, 'corto') ? 'corta' : o.edad === 'mayor' || a.mayor ? 'larga' : 'corta'; if (a.colores[0]) o.pelo ??= a.colores[0]; }, bigote(o, a) { o.barba = 'bigote'; if (a.colores[0]) o.pelo ??= a.colores[0]; }, perilla(o, a) { o.barba = 'perilla'; if (a.colores[0]) o.pelo ??= a.colores[0]; },
  coleta: corte((a) => (a.n >= 2 ? 'coletas' : 'coleta')), coletas: corte('coletas'), trenzas: corte('trenzas'), mono: corte((a) => (a.n >= 2 ? 'monos' : 'mono')), monos: corte('monos'), cresta: corte('cresta'), flequillo: corte('flequillo'), tupe: corte('tupe'), rizos: corte((a) => (has(a, 'largo') ? 'ondulado' : 'rizado')), afro: corte('afro'), melena: corte((a) => (has(a, 'ondulado', 'rizado') ? 'ondulado' : has(a, 'corto') ? 'bob' : 'largo')), melenita: corte('bob'), calva: corte('calvo'),
  ...Object.fromEntries(['camiseta', 'tirantes', 'camisa', 'jersey', 'sudadera', 'chaleco', 'chaqueta', 'abrigo', 'bata', 'peto', 'vestido', 'tunica', 'kimono', 'heroe', 'armadura'].map((t) => [t, prenda('arriba', t)])), traje(o, a, q) { prenda('arriba', 'traje')(o, a, q); if (/^(esmoquin|smoking|tuxedo)$/.test(a.raw) && !a.colores[0]) o.arriba.color = '#2b2a35'; if (o.arriba.color) o.abajo = { tipo: 'pantalon', color: o.arriba.color }; },
  pijama: conjunto('camisa', 'pantalon', { como: 'pijama', color: '#8fb8e8', dibujo: 'rayas' }, 'descalzo'), chandal: conjunto('sudadera', 'pantalon', { como: 'chandal', color: '#3f6fc9' }), uniforme: conjunto('camisa', 'pantalon', { como: 'uniforme', color: '#fbfbf8', otro: '#33415c' }), ropa(o, a, q) { if (a.colores[0] || a.dibujo) { prenda('arriba')(o, a, q); if (a.colores[0]) { o.abajo = { ...(typeof o.abajo === 'string' ? { tipo: o.abajo } : o.abajo || {}), color: a.colores[1] || shiftHex(a.colores[0], { light: -0.1 }) }; delete o.arriba.color2; } } },
  pantalon: prenda('abajo', 'pantalon'), corto: prenda('abajo', 'corto'), falda: prenda('abajo', 'falda'), faldaLarga: prenda('abajo', 'faldaLarga'), mallas(o, a, q) { if (!/^falda/.test(o.abajo?.tipo || '')) prenda('abajo', 'mallas')(o, a, q); }, zapatillas: prenda('pies', 'zapatillas'), botas: prenda('pies', 'botas'), zapatos: prenda('pies', 'zapatos'), sandalias: prenda('pies', 'sandalias'), descalzo: prenda('pies', 'descalzo'),
  guantes(o, a) { o.guantes = a.colores[0] || '#fbf7ef'; }, cinturon(o, a) { o.cinturon = a.colores[0] || true; },
};

const espalda = (tipo) => (o, a) => { o.lomo = tipo; if (a.colores[0]) o[tipo === 'melena' ? 'melena' : 'acento'] = a.colores[0]; };
const C = {
  ojos(o, a) { const n = a.n ?? (a.modos.has('solo') || /^(ojo|eye)$/.test(a.raw) ? 1 : null); if (n) o.cuantos = ['uno', 'dos', 'tres', 'cuatro', 'cinco'][n - 1] || 'muchos'; if (a.colores[0]) o.ojos = a.colores[0]; const m = segun(a, { gato: 'gato serpiente dragon cocodrilo dinosaurio', grandes: 'grande redondo abierto', felices: 'cerrado feliz', dormida: 'dormido', brillo: 'brillante' }); if (m) o.mirada = m; },
  cuernos(o, a) { o.cuernos = segun(a, { ciervo: 'ciervo', carnero: 'carnero rizado', diablo: 'diablo pequeno', uno: 'unicornio solo' }) || (a.n === 1 || (!a.n && a.uno) ? 'uno' : 'dos'); if (a.colores[0]) o.cuerno = a.colores[0]; },
  orejas(o, a, q) { o.orejas = segun(a, { largas: 'conejo largo', caidas: 'caido perro', redondas: 'redondo oso raton mono', grandes: 'elefante grande murcielago', punta: 'punta gato zorro lobo elfo tigre leon' }) || 'punta'; if (a.colores[0]) q.tonos = { ...(q.tonos || {}), orejas: a.colores[0] }; }, antenas(o, a) { o.orejas = 'antenas'; if (a.colores[0]) o.acento = a.colores[0]; },
  cola(o, a, q) { o.cola = segun(a, { pompon: 'pompon conejo', pez: 'pez tiburon', punta: 'diablo dragon punta', peluda: 'peludo zorro ardilla lobo', rizada: 'rizado cerdo', corta: 'corto pequeno', larga: 'largo gato raton leon tigre mono dinosaurio' }) || 'larga'; if (a.colores[0]) q.tonos = { ...(q.tonos || {}), cola: a.colores[0] }; },
  alas(o, a) { o.alas = segun(a, { murcielago: 'murcielago dragon diablo', mariposa: 'mariposa', hada: 'hada transparente', plumas: 'pluma angel pajaro aguila' }) || (o.piel === 'escamas' || o.boca === 'dientes' ? 'murcielago' : 'plumas'); if (a.colores[0]) o.ala = a.colores[0]; },
  hocico(o, a) { o.hocico = segun(a, { cerdo: 'cerdo', pato: 'pato', pico: 'pajaro aguila', trompa: 'elefante', largo: 'largo cocodrilo lobo dragon caballo zorro dinosaurio', corto: 'corto gato oso perro pequeno' }) || 'largo'; }, nariz(o, a) { o.hocico = has(a, 'cerdo') ? 'cerdo' : 'corto'; }, pico(o, a) { o.hocico = has(a, 'pato', 'ancho') ? 'pato' : 'pico'; if (a.colores[0]) o.pico = a.colores[0]; }, trompa(o) { o.hocico = 'trompa'; },
  boca(o, a) { o.boca = segun(a, { triste: 'triste', enfado: 'enfadado', seria: 'serio cerrado', risa: 'abierto grande', sonrisa: 'feliz' }) || o.boca || 'sonrisa'; }, sonrisa(o, a) { o.boca = has(a, 'grande', 'abierto', 'ancho') ? 'risa' : 'sonrisa'; }, colmillos(o) { o.boca = 'colmillos'; }, dientes(o) { o.boca = 'dientes'; }, lengua(o) { o.boca = 'lengua'; },
  pinchos: espalda('pinchos'), cresta: espalda('cresta'), melena: espalda('melena'), caparazon: espalda('caparazon'), aletas: espalda('aletas'),
  piel(o, a, q) { const t = segun(a, { escamas: 'serpiente dragon cocodrilo dinosaurio pez', peludo: 'peludo oso', liso: 'liso' }); if (t) o.piel = t; if (a.colores[0]) q.color = a.colores[0]; if (a.colores[1]) q.color2 = a.colores[1]; if (a.dibujo) o.dibujo = a.dibujo; }, pelo(o, a, q) { if (q.color && a.colores[0]) { o.lomo = 'melena'; o.melena = a.colores[0]; } else { o.piel = 'peludo'; if (a.colores[0]) q.color = a.colores[0]; } }, escamas(o, a, q) { o.piel = 'escamas'; if (a.colores[0]) { if (q.color) q.color2 = a.colores[0]; else q.color = a.colores[0]; } }, plumas(o, a, q) { o.cuerpo ??= 'ave'; if (a.colores[0]) { if (q.color) o.ala = a.colores[0]; else q.color = a.colores[0]; } },
  panza(o, a) { if (a.colores[0]) o.panza = a.colores[0]; if (has(a, 'grande', 'redondo')) o.talla = 'gordito'; }, patas(o, a) { if (a.n) { o.cuerpo = a.n === 4 ? 'cuatro' : a.n === 2 ? 'pie' : a.n > 4 ? 'bicho' : o.cuerpo; if (a.n > 4) { o.patas = a.n >= 10 ? 'muchas' : a.n >= 8 ? 'ocho' : 'seis'; if (a.n >= 10) o.talla = 'largo'; } } if (a.colores[0]) o.garra = a.colores[0]; if (has(a, 'largo')) o.talla = 'alto'; if (has(a, 'pato')) o.garra ??= '#f2a63a'; }, brazos(o) { o.brazos = true; }, mofletes(o) { o.mofletes = true; },
  cuerpo(o, a, q) { const b = a.bicho; if (b) { Object.assign(o, { cuernos: 'no' }, b.base, b.cara, b.sello); q.color ??= b.color; } if (has(a, 'redondo')) o.cuerpo = 'bola'; if (has(a, 'largo')) o.talla = 'largo'; if (a.colores[0]) q.color = a.colores[0]; if (a.dibujo) o.dibujo = a.dibujo; }, cabeza(o, a) { if (a.bicho) Object.assign(o, a.bicho.cara); else C.boca(o, a); },
};

// Cómo es entero: «gordito», «rubia», «peludo»…
const RASGO = {
  p: {
    gordito: (o) => { o.cuerpo = 'gordito'; }, delgado: (o) => { o.cuerpo = 'delgado'; }, fuerte: (o) => { o.cuerpo = 'fuerte'; }, alto: (o, q) => { o.estatura = 'alto'; q.tam = 1.15; }, bajo: (o, q) => { o.estatura = 'bajo'; q.tam = 0.88; }, calvo: (o) => { o.peinado = 'calvo'; }, pecoso: (o) => { o.pecas = true; }, barbudo: (o) => { o.barba = 'larga'; }, bigotudo: (o) => { o.barba = 'bigote'; }, rubio: (o) => { o.pelo = '#ecc765'; }, pelirrojo: (o) => { o.pelo = '#c9562c'; }, moreno: (o) => { o.pelo = '#33252a'; }, castano: (o) => { o.pelo = '#6e432b'; }, canoso: (o) => { o.pelo = '#dedae2'; },
    negro: (o) => { o.piel = 'muyOscura'; o.pelo ??= '#2b2126'; }, blanco: (o) => { o.piel = 'clara'; }, asiatico: (o) => { o.piel ??= 'clara'; o.pelo ??= '#2b2126'; }, latino: (o) => { o.piel ??= 'media'; o.pelo ??= '#3a2a26'; }, indio: (o) => { o.piel ??= 'morena'; o.pelo ??= '#2b2126'; }, nordico: (o) => { o.piel ??= 'palida'; o.pelo ??= '#ecc765'; }, descalzo: (o) => { o.pies = { tipo: 'descalzo' }; }, anciano: (o) => { o.edad = 'mayor'; }, joven: (o) => { o.edad = 'joven'; }, adulto: (o) => { o.edad = 'adulto'; }, rapado: (o) => { o.peinado = 'rapado'; }, rizoso: (o) => { o.peinado = 'rizado'; },
    elegante: (o, q, chica) => { o.arriba = chica ? { tipo: 'vestido' } : { tipo: 'traje' }; }, sorpresa: (o) => { o.boca = 'sorpresa'; }, serio: (o) => { o.boca = 'recta'; }, risa: (o) => { o.boca = 'risa'; }, burlon: (o) => { o.boca = 'lengua'; },
  },
  c: {
    bola: (o) => { o.cuerpo = 'bola'; }, gordito: (o) => { o.talla = 'gordito'; }, largo: (o) => { o.talla = 'largo'; }, alto: (o) => { o.talla = 'alto'; }, peludo: (o) => { o.piel = 'peludo'; }, escamoso: (o) => { o.piel = 'escamas'; }, liso: (o) => { o.piel = 'liso'; }, alado: (o) => { o.alas ??= 'murcielago'; }, cornudo: (o) => { o.cuernos ??= 'dos'; }, cuatro: (o) => { o.cuerpo = 'cuatro'; }, pie: (o) => { o.cuerpo = 'pie'; }, serpiente: (o) => { o.cuerpo = 'serpiente'; }, marino: (o) => { o.cuerpo = 'pez'; }, bicho: (o) => { o.cuerpo = 'bicho'; }, ave: (o) => { o.cuerpo = 'ave'; },
    fiero: (o) => { o.boca ??= 'dientes'; o.mirada ??= 'gato'; o.lomo ??= 'pinchos'; }, tierno: (o) => { o.mirada ??= 'grandes'; o.boca ??= 'sonrisa'; }, tuerto: (o) => { o.cuantos = 'uno'; }, sorpresa: (o) => { o.mirada = 'grandes'; o.boca = 'risa'; }, serio: (o) => { o.boca = 'seria'; }, risa: (o) => { o.boca = 'risa'; }, burlon: (o) => { o.boca = 'lengua'; },
  },
};

// ---------------------------------------------------------------- dos animales en uno

// «mezcla de gato y dragón», «mitad pez, mitad león», «half cat half bird»
const JUNTA = /^(mezcla|mezcladas?|mezclados?|hibrido|hibrida|cruce|cruza|fusion|combinacion|mix|hybrid|cross|mash-up|mashup)$/, MITAD = /^(mitad|medio|media|half)$/, CON_Y = /^(y|e|con|and|with|,)$/, DE = /^(de|entre|del|of|between|una?|el|la|an?|un)$/;
export function readMix(toks, i) {
  const t = toks[i]; if (!t || t.sep) return null; const animal = (k) => { const m = longest(toks, k, ['concept']); return m && BICHOS[m.types.concept] ? { id: m.types.concept, n: m.n } : null; }; let k = i, a = null, b = null;
  if (JUNTA.test(t.w)) { k++; while (toks[k] && DE.test(toks[k].w)) k++; a = animal(k); if (!a) return null; k += a.n; if (!toks[k] || !CON_Y.test(toks[k].w)) return null; k++; while (toks[k] && DE.test(toks[k].w)) k++; b = animal(k); }
  else if (MITAD.test(t.w)) { k++; while (toks[k] && DE.test(toks[k].w)) k++; a = animal(k); if (!a) return null; k += a.n; while (toks[k] && CON_Y.test(toks[k].w)) k++; if (!toks[k] || !MITAD.test(toks[k].w)) return null; k++; while (toks[k] && DE.test(toks[k].w)) k++; b = animal(k); }
  return b && b.id !== a.id ? { n: k + b.n - i, ids: [a.id, b.id] } : null;
}

// ---------------------------------------------------------------- leer un trozo de frase

const ARTICULO = /^(un|una|unos|unas|el|la|los|las|su|sus|mi|a|an|the|his|her|its|muy|bien|tan|super|very)$/, GRAPA = /^(de|del|con|que|donde|y|e|color|a|en|muy|bien|tan|super|algo|un|una|unos|unas|el|la|los|las|poco|tono|of|and|with|in|very|colou?red|o)$/, TIPO_DIBUJO = { stripes: 'rayas', spots: 'manchas', speckle: 'lunares', checker: 'cuadros', stars: 'estrellas', gradient: 'degradado', scales: 'escamas', marble: 'manchas' };
const NUM = /^(numero|number|dorsal)$/, LETRA = /^(letra|letras|letter|inicial|texto|palabra|nombre|pone|ponga|dice|diga|says)$/;
const PECHO = /^(camiseta|playera|remera|polera|camisa|sudadera|jersey|sueter|ropa|vestido|pecho|peto|chaqueta|traje|shirt|t-shirt|chest|dress|hoodie|sweater)$/;

/** Un número, una letra o un dibujo para el pecho, en la palabra k. `solo`: tiene que decir dónde va */
function emblemAt(toks, k, solo) {
  const from = k; while (toks[k] && !toks[k].sep && ARTICULO.test(toks[k].w)) k++; const t = toks[k]; if (!t || t.sep) return null; let r = null, dicho = false;
  if (NUM.test(t.w) && toks[k + 1] && numberOf(toks[k + 1].w) !== undefined) { r = { texto: String(numberOf(toks[k + 1].w)).slice(0, 4) }; k += 2; dicho = true; } else if (LETRA.test(t.w) && toks[k + 1] && !toks[k + 1].sep) { r = { texto: toks[k + 1].w.toUpperCase().slice(0, 4) }; k += 2; dicho = true; } else if (/^\d{1,3}$/.test(t.w)) { r = { texto: t.w }; k++; }
  else { const m = longest(toks, k, ['emblema']); if (!m) return null; r = { pecho: m.types.emblema }; k += m.n; for (const w of ['color', 'shade']) { const c = longest(toks, k, [w]); if (c) k += c.n; } }
  let j = k; if (toks[j] && /^(en|on|in|sobre)$/.test(toks[j].w)) { j++; while (toks[j] && ARTICULO.test(toks[j].w)) j++; if (toks[j] && PECHO.test(toks[j].w)) return { ...r, n: j + 1 - from, donde: true }; } return solo && !dicho ? null : { ...r, n: k - from };
}

/**
 * Lee, desde la palabra i, una parte con todo lo que se dice de ella («los ojos verdes y grandes»).
 * Devuelve { n, parte, aplica(sujeto) } o null si ahí no empieza nada del aspecto de esta figura.
 */
export function readLook(toks, i, how, { english = false, link = null, near = false, sin = false, tiene = () => false } = {}) {
  const animal = how === 'animal'; if (animal) how = 'criatura'; const tipo = how === 'persona' ? 'pp' : 'cp', HACE = how === 'persona' ? P : C, a = { modos: new Set(), colores: [], n: null, dibujo: null, arco: false, piel: null, raw: '', pecho: null, texto: null, bicho: null, uno: false }; let k = i, parte = null, shade = null;
  if (how === 'persona' && !sin) { const e = emblemAt(toks, i, true); if (e) return { n: e.n, parte: 'pecho', aplica: (q) => { const o = q.opciones = { ...(q.opciones || {}) }; delete o.texto; o.pecho = e.pecho || 'texto'; if (e.texto) o.texto = e.texto; } }; }
  const color = (j) => { if (/^#[0-9a-f]{3,6}$/.test(toks[j]?.w || '')) { const w = toks[j].w; return { n: 1, hex: w.length === 4 ? '#' + [...w.slice(1)].map((c) => c + c).join('') : w }; } const m = longest(toks, j, ['color']); return m ? { n: m.n, hex: m.types.color } : null; };
  const poner = (hex) => { a.colores.push(shade ? tone(hex, shade) : hex); shade = null; };

  // ---- lo que va delante del nombre: «tres ojos», «grandes orejas», «blue spiky hair»
  for (;;) {
    const t = toks[k]; if (!t || t.sep || k - i > 6) { parte = null; break; } const m = longest(toks, k, [tipo]);
    if (m) { const c = longest(toks, k, ['concept', 'mood', 'verb', 'link', 'anim']); if (c && c.n > m.n && !(tipo === 'cp' && !animal && catalog.get(c.types.concept)?.category === 'accesorio')) return null; if (link === 'en' && (!DE_VESTIR.has(m.types[tipo]) || longest(toks, k, ['place']))) return null; parte = m.types[tipo]; a.raw = toks.slice(k, k + m.n).map((x) => x.w).join(' '); a.uno = !/s$/.test(a.raw); k += m.n; break; }
    const n = numberOf(t.w); if (n && t.w !== 'a' && t.w !== 'an') { a.n = Math.round(n); k++; continue; } if (/^(muchos|muchas|many|varios|varias|muchisimos|mil)$/.test(t.w)) { a.n = 9; k++; continue; } if (ARTICULO.test(t.w)) { k++; continue; }
    const w = longest(toks, k, ['modo']), c = english ? color(k) : null; if (c && (!w || c.n >= w.n)) { poner(c.hex); k += c.n; continue; } if (w) { a.modos.add(w.types.modo); k += w.n; continue; } if (english) { const d = longest(toks, k, ['dibujo', 'shade']); if (d?.types.dibujo) { a.dibujo = TIPO_DIBUJO[d.types.dibujo]; k += d.n; continue; } if (d) { shade = d.types.shade; k += d.n; continue; } } parte = null; break;
  }
  if (!parte) return near && !sin ? rasgo(toks, i, how, animal) : null; if (a.n && a.uno && a.n > 1) a.uno = false;
  if (sin) return SIN[tipo][parte] ? { n: k - i, parte, aplica: (q) => { const o = q.opciones = { ...(q.opciones || {}) }; SIN[tipo][parte](o, q); } } : null;

  // ---- lo que va detrás: colores, dibujos y formas, con sus «de», «y», «muy»…
  const arriba = PRENDAS_ARRIBA.has(parte), piel = parte === 'piel' && how === 'persona';
  for (let vueltas = 0; vueltas < 9; vueltas++) {
    let hecho = false;
    for (let g = 0; g <= 3 && !hecho; g++) {
      if (g && !(toks[k + g - 1] && (GRAPA.test(toks[k + g - 1].w) || (g === 1 && toks[k].w === ',')))) break; const j = k + g, t = toks[j]; if (!t || t.sep) continue; const coma = g && toks[k].w === ',', y = g && /^(y|e|and|,)$/.test(toks[k].w);
      if (longest(toks, j, [tipo]) && !longest(toks, j, ['modo'])) break; // empieza otra parte: «pelo azul y ojos verdes»
      const w = longest(toks, j, ['modo']), c = color(j), s = longest(toks, j, ['shade']), d = longest(toks, j, ['dibujo']), m = longest(toks, j, ['material']); let n = 0;
      if (english && g && nounAfter(toks, j, tipo)) break; // «a red shirt and blue pants»: ese azul es del pantalón
      if (coma && !(w || c)) break; if (coma && longest(toks, j, ['concept']) && !(c && c.n)) break;
      if (piel && w && MUESTRAS.includes(w.types.modo) && (!c || w.n >= c.n || PIEL[w.types.modo])) { a.piel = PIEL[w.types.modo]; n = w.n; }
      else if (d && TIPO_DIBUJO[d.types.dibujo] && (!c || d.n >= c.n) && (!w || d.n > w.n || w.types.modo !== 'verticales')) { a.dibujo = TIPO_DIBUJO[d.types.dibujo]; n = d.n; }
      else if (m?.types.material === 'arcoiris') { a.arco = true; a.dibujo = 'arcoiris'; n = m.n; }
      else if (c && (!w || c.n >= w.n || !vale(parte, w.types.modo))) { poner(c.hex); n = c.n; }
      else if (s && a.colores.length && (!w || !vale(parte, w.types.modo))) { a.colores[a.colores.length - 1] = tone(a.colores.at(-1), s.types.shade); n = s.n; }
      else if (w && vale(parte, w.types.modo)) { a.modos.add(w.types.modo); n = w.n; if (BICHOS[w.types.modo]) a.bicho = BICHOS[w.types.modo]; }
      else if (arriba && g) { const e = emblemAt(toks, j, false); if (e && !e.donde) { a.pecho = e.pecho || null; a.texto = e.texto || null; n = e.n; } }
      if (n) { k = j + n; hecho = true; }
    }
    if (!hecho) break;
  }
  if (animal && !rara(parte, a, tiene)) return null; // «un perro con orejas negras» sigue siendo el perro de siempre, pintado
  return { n: k - i, parte, aplica: (q) => { const o = q.opciones = { ...(q.opciones || {}) }, base = catalog.get(q.id)?.base || {}; a.chica = (o.quien || base.quien) === 'chica'; a.mayor = (o.edad || base.edad) === 'mayor'; HACE[parte]?.(o, a, q); if (!Object.keys(o).length) delete q.opciones; } };
}
const PRENDAS_ARRIBA = new Set(['camiseta', 'tirantes', 'camisa', 'jersey', 'sudadera', 'chaleco', 'chaqueta', 'abrigo', 'traje', 'bata', 'peto', 'vestido', 'tunica', 'kimono', 'heroe', 'armadura', 'pijama', 'chandal', 'uniforme', 'ropa']);
const DE_VESTIR = new Set([...PRENDAS_ARRIBA, 'pantalon', 'corto', 'falda', 'faldaLarga', 'mallas', 'zapatillas', 'botas', 'zapatos', 'sandalias', 'descalzo']);
// Lo que un animal de los de siempre no puede llevar puesto encima: hay que rehacerlo entero
const OTRO = /^(gato|dragon|diablo|angel|pajaro|aguila|mariposa|hada|murcielago|conejo|oso|raton|perro|lobo|zorro|ardilla|leon|tigre|elefante|cerdo|vaca|caballo|ciervo|carnero|unicornio|pato|serpiente|cocodrilo|dinosaurio|pez|tiburon|pompon|elfo|tortuga|mono)$/;
const rara = (parte, a, tiene) => { const ajeno = [...a.modos].some((m) => OTRO.test(m)); if (parte === 'ojos') return ajeno || (a.n ?? (/^(ojo|eye)$/.test(a.raw) || a.modos.has('solo') ? 1 : 2)) !== 2; if (parte === 'cuernos') return ajeno || a.n === 1 || a.uno; if (parte === 'patas') return !!a.n && a.n !== 4; if (['alas', 'orejas', 'cola', 'hocico', 'cuerpo', 'cabeza'].includes(parte)) return ajeno; return ['pinchos', 'caparazon', 'trompa', 'colmillos', 'dientes', 'escamas', 'antenas', 'brazos', 'pico', 'cresta', 'melena', 'aletas'].includes(parte) && (ajeno || !tiene(parte)); };
const DE_ROPA = new Set(['largo', 'corto', 'liso', 'vaquero', 'cuero', 'verticales', 'ancho', 'grande', 'pequeno', 'elegante']);
const vale = (parte, modo) => (PRENDAS_ARRIBA.has(parte) || ['pantalon', 'corto', 'falda', 'faldaLarga', 'mallas', 'zapatillas', 'botas', 'zapatos', 'sandalias', 'guantes', 'cinturon'].includes(parte) ? DE_ROPA.has(modo) : !['vaquero', 'cuero', 'verticales', 'morena', 'clara', 'palida', 'oscura', 'negra', 'media'].includes(modo));
// En inglés los adjetivos van delante: ¿después de estos viene otro nombre?
function nounAfter(toks, j, tipo) { for (let k = j, n = 0; n < 6; n++) { const t = toks[k]; if (!t || t.sep) return false; if (longest(toks, k, [tipo]) || (longest(toks, k, ['concept']) && !longest(toks, k, ['color', 'modo']))) return n > 0; const m = longest(toks, k, ['color', 'shade', 'dibujo', 'modo', 'size']); if (!m) return false; k += m.n; } return false; }

export function rasgo(toks, i, how, animal = false) {
  const tipo = how === 'persona' ? 'pr' : 'cr', m = longest(toks, i, [tipo]); if (!m) return null; const v = m.types[tipo], f = RASGO[tipo[0]][v], l = longest(toks, i, ['link', 'concept', 'hour', 'weather']); if (!f || (animal && !['gordito', 'bola', 'tuerto', 'cuatro', 'pie'].includes(v))) return null;
  if (l && (l.n > m.n || (l.types.link && /^bajo$/.test(toks[i].w) && l.n === m.n && toks[i + m.n] && !toks[i + m.n].sep))) return null; // «un niño bajo la lluvia» no es un niño bajito
  return { n: m.n, parte: 'rasgo', aplica: (q) => { const o = q.opciones = { ...(q.opciones || {}) }; f(o, q, (o.quien || catalog.get(q.id)?.base?.quien) === 'chica'); if (!Object.keys(o).length) delete q.opciones; }, vale: v };
}

// En inglés se dice de un tirón: «a blue-haired girl», «a three-eyed monster» → «a girl with blue hair»
const PEGADO = { __proto__: null, haired: 'hair', eyed: 'eyes', skinned: 'skin', eared: 'ears', tailed: 'tail', legged: 'legs', winged: 'wings', horned: 'horns', bearded: 'beard', nosed: 'nose', headed: 'head', toothed: 'teeth' };
export function unglue(toks) {
  if (!toks.some((t) => /-(haired|eyed|skinned|eared|tailed|legged|winged|horned|bearded|nosed|toothed)$/.test(t.w))) return toks; const out = [...toks], T = (w, at) => ({ w, at, sep: false });
  for (let i = 0; i < out.length; i++) {
    const m = /^(.+)-(haired|eyed|skinned|eared|tailed|legged|winged|horned|bearded|nosed|toothed)$/.exec(out[i].w); if (!m) continue; const at = out[i].at, trozo = [T('with', at), ...m[1].split('-').map((w) => T(w, at))]; let from = i; while (from && !out[from - 1].sep && longest(out, from - 1, ['shade']) && !longest(out, from - 1, ['concept'])) from--; trozo.splice(1, 0, ...out.slice(from, i)); trozo.push(T(PEGADO[m[2]], at));
    let k = i + 1, n = 0; while (out[k] && !out[k].sep && n < 4 && !longest(out, k, ['concept'])) { k++; n++; } const c = out[k] && !out[k].sep && longest(out, k, ['concept']); if (c) { k += c.n; const c2 = out[k] && !out[k].sep && longest(out, k, ['concept']); if (c2 && !longest(out, k, ['link'])) k += c2.n; out.splice(from, k - from, ...out.slice(i + 1, k), ...trozo); } else out.splice(from, i + 1 - from, ...trozo); i = from + trozo.length;
  }
  return out;
}

// «sin barba», «sin orejas», «quítale los cuernos»
const SIN = {
  pp: { pelo: (o) => { o.peinado = 'calvo'; }, melena: (o) => { o.peinado = 'corto'; }, coleta: (o) => { o.peinado = 'largo'; }, coletas: (o) => { o.peinado = 'largo'; }, trenzas: (o) => { o.peinado = 'largo'; }, cresta: (o) => { o.peinado = 'corto'; }, flequillo: (o) => { o.peinado = 'corto'; }, barba: (o) => { o.barba = 'no'; }, bigote: (o) => { o.barba = 'no'; }, perilla: (o) => { o.barba = 'no'; }, pecas: (o) => { o.pecas = false; }, mofletes: (o) => { o.mofletes = false; }, pestanas: (o) => { o.pestanas = false; }, nariz: (o) => { o.nariz = false; }, zapatos: (o) => { o.pies = { tipo: 'descalzo' }; }, zapatillas: (o) => { o.pies = { tipo: 'descalzo' }; }, botas: (o) => { o.pies = { tipo: 'descalzo' }; }, sandalias: (o) => { o.pies = { tipo: 'descalzo' }; }, guantes: (o) => { delete o.guantes; }, cinturon: (o) => { o.cinturon = false; }, sonrisa: (o) => { o.boca = 'recta'; }, colmillos: (o) => { o.boca = 'sonrisa'; } },
  cp: { cuernos: (o) => { o.cuernos = 'no'; }, orejas: (o) => { o.orejas = 'no'; }, antenas: (o) => { o.orejas = 'no'; }, cola: (o) => { o.cola = 'no'; }, alas: (o) => { o.alas = 'no'; }, hocico: (o) => { o.hocico = 'no'; }, nariz: (o) => { o.hocico = 'no'; }, pico: (o) => { o.hocico = 'no'; }, trompa: (o) => { o.hocico = 'no'; }, pinchos: (o) => { o.lomo = 'no'; }, cresta: (o) => { o.lomo = 'no'; }, melena: (o) => { o.lomo = 'no'; }, caparazon: (o) => { o.lomo = 'no'; }, aletas: (o) => { o.lomo = 'no'; }, pelo: (o) => { o.piel = 'liso'; }, escamas: (o) => { o.piel = 'liso'; }, patas: (o) => { o.cuerpo = 'serpiente'; }, brazos: (o) => { o.brazos = false; }, mofletes: (o) => { o.mofletes = false; }, dientes: (o) => { o.boca = 'sonrisa'; }, colmillos: (o) => { o.boca = 'sonrisa'; }, sonrisa: (o) => { o.boca = 'seria'; } },
};

// ---------------------------------------------------------------- contarlo: de opciones a palabras

const NATURAL = { '#5a3a2a': 'castaño', '#ecc765': 'rubio', '#c9562c': 'pelirrojo', '#33252a': 'moreno', '#6e432b': 'castaño', '#dedae2': 'canoso', '#f2cf6b': 'rubio', '#5b3829': 'castaño', '#d9622f': 'pelirrojo' };
const PEINADO = { corto: 'corto', flequillo: 'con flequillo', lado: 'peinado de lado', tupe: 'con tupé', picos: 'de punta', rapado: 'rapado', cresta: 'en cresta', rizado: 'rizado', afro: 'afro', bob: 'por los hombros', largo: 'largo', ondulado: 'largo y ondulado', coleta: 'en una coleta', coletas: 'en dos coletas', trenzas: 'en trenzas', mono: 'en un moño', monos: 'en dos moños' };
const ROPA = { camiseta: ['camiseta', 'f'], tirantes: ['camiseta de tirantes', 'f'], camisa: ['camisa', 'f'], jersey: ['jersey', 'm'], sudadera: ['sudadera', 'f'], chaleco: ['chaleco', 'm'], chaqueta: ['chaqueta', 'f'], abrigo: ['abrigo', 'm'], traje: ['traje', 'm'], bata: ['bata', 'f'], peto: ['peto', 'm'], vestido: ['vestido', 'm'], tunica: ['túnica', 'f'], kimono: ['kimono', 'm'], heroe: ['traje de héroe', 'm'], armadura: ['armadura', 'f'], pantalon: ['pantalón', 'm'], corto: ['pantalón corto', 'm'], falda: ['falda', 'f'], faldaLarga: ['falda larga', 'f'], mallas: ['mallas', 'fp'], zapatillas: ['zapatillas', 'fp'], botas: ['botas', 'fp'], zapatos: ['zapatos', 'mp'], sandalias: ['sandalias', 'fp'] };
const ESTAMPA = { rayas: 'a rayas', verticales: 'de rayas verticales', cuadros: 'a cuadros', lunares: 'de lunares', manchas: 'con manchas', estrellas: 'de estrellas', degradado: 'de dos colores', arcoiris: 'arcoíris' }, TONO = { palida: 'pálida', clara: 'clara', media: 'media', morena: 'morena', oscura: 'oscura', muyOscura: 'negra' }, EMBLEMA = { estrella: 'una estrella en el pecho', corazon: 'un corazón en el pecho', rayo: 'un rayo en el pecho', flor: 'una flor en el pecho', cara: 'una carita en el pecho' };
const DECIR = {
  cuernos: { uno: 'un cuerno', dos: 'cuernos', diablo: 'cuernecitos', ciervo: 'cuernos de ciervo', carnero: 'cuernos de carnero' }, orejas: { punta: 'orejas de punta', redondas: 'orejas redondas', largas: 'orejas largas', caidas: 'orejas caídas', grandes: 'orejas enormes', antenas: 'antenas' }, cola: { corta: 'cola corta', larga: 'cola larga', peluda: 'cola peluda', punta: 'cola con punta', pompon: 'cola de pompón', rizada: 'cola rizada', pez: 'cola de pez' }, alas: { plumas: 'alas de plumas', murcielago: 'alas de murciélago', mariposa: 'alas de mariposa', hada: 'alas de hada' }, lomo: { pinchos: 'pinchos', cresta: 'cresta', melena: 'melena', caparazon: 'caparazón', aletas: 'aletas' }, hocico: { largo: 'hocico largo', pico: 'pico', pato: 'pico de pato', cerdo: 'hocico de cerdito', trompa: 'trompa' }, boca: { risa: 'la boca abierta', colmillos: 'colmillos', dientes: 'muchos dientes', lengua: 'la lengua fuera' },
};
const NO = { cuernos: 'cuernos', orejas: 'orejas', cola: 'cola', alas: 'alas', lomo: 'nada en el lomo', barba: 'barba' };

/** Lo que se ha pedido del aspecto, en palabras: { adj: ['gordito'], con: ['pelo azul de punta', …], sin: ['barba'] }. `pinta(hex, 'fp')` da el nombre del color */
export function lookText(q, c, pinta) {
  let o = q.opciones || {}; const adj = [], con = [], sin = [], f = c.libre === 'persona' && (o.quien || c.base?.quien) ? (o.quien || c.base.quien) === 'chica' : c.gender === 'f'; if (!c.libre && !(BICHOS[q.id] && Object.keys(o).length)) return { adj, con, sin };
  if (c.libre === 'persona') {
    if (o.cuerpo && o.cuerpo !== 'normal') adj.push({ gordito: f ? 'gordita' : 'gordito', delgado: f ? 'delgada' : 'delgado', fuerte: 'fuerte' }[o.cuerpo]); if (o.estatura === 'alto') adj.push(f ? 'alta' : 'alto'); else if (o.estatura === 'bajo') adj.push(f ? 'bajita' : 'bajito'); const ropa = (v, tono) => { const g = typeof v === 'string' ? { tipo: v } : v || {}, [n, gen] = { pijama: ['pijama', 'm'], chandal: ['chándal', 'm'], uniforme: ['uniforme', 'm'] }[g.como] || ROPA[g.tipo] || [tono, 'f']; return n && (g.tipo || g.color || g.dibujo) ? [n, g.color ? pinta(g.color, gen) : '', g.color2 && !g.dibujo ? `y ${pinta(g.color2, gen)}` : '', g.dibujo && g.dibujo !== 'liso' ? ESTAMPA[g.dibujo] : ''].filter(Boolean).join(' ') : null; };
    if (o.piel) { const t = TONO[o.piel] || TONO[Object.keys(TONOS_PIEL).find((k) => TONOS_PIEL[k] === o.piel)]; con.push(`piel ${t || pinta(o.piel, 'f')}`); } if (o.peinado === 'calvo') adj.push(f ? 'calva' : 'calvo'); else if (NATURAL[o.pelo] && !o.peinado) adj.push(f ? NATURAL[o.pelo].replace(/o$/, 'a') : NATURAL[o.pelo]); else if (o.pelo || o.peinado) con.push(['pelo', o.pelo === 'arcoiris' ? 'arcoíris' : o.pelo ? NATURAL[o.pelo] || pinta(o.pelo, 'm') : '', PEINADO[o.peinado] || ''].filter(Boolean).join(' '));
    if (o.ojos || (o.mirada && o.mirada !== 'normal')) con.push(['ojos', { grandes: 'grandes', felices: 'cerrados', dormida: 'dormidos', brillo: 'brillantes' }[o.mirada] || '', o.ojos ? pinta(o.ojos, 'mp') : ''].filter(Boolean).join(' ')); if (o.pecas) con.push('pecas'); if (o.orejas === 'elfo') con.push('orejas de elfo'); if (o.barba === 'no') { if (!(o.mirada && o.boca)) sin.push('barba'); } else if (o.barba) con.push({ bigote: 'bigote', perilla: 'perilla', corta: 'barba corta', larga: 'barba larga' }[o.barba]);
    if (o.boca && o.boca !== 'sonrisa') con.push({ risa: 'una gran sonrisa', recta: 'cara seria', triste: 'cara triste', enfado: 'cara de enfado', sorpresa: 'cara de sorpresa', lengua: 'la lengua fuera', colmillos: 'colmillos' }[o.boca]); for (const v of [ropa(o.arriba, 'ropa'), o.arriba?.como || (o.arriba?.tipo === 'traje' && o.abajo?.color === o.arriba.color) ? null : ropa(o.abajo, null), o.arriba?.como ? null : ropa(o.pies, null)]) if (v) con.push(v); if ((o.pies?.tipo || o.pies) === 'descalzo' && !o.arriba?.como) adj.push(f ? 'descalza' : 'descalzo'); if (o.pecho && EMBLEMA[o.pecho]) con.push(EMBLEMA[o.pecho]); else if (o.texto) con.push(/^\d+$/.test(o.texto) ? `el número ${o.texto} en el pecho` : `«${o.texto}» en el pecho`); if (o.narizLarga) con.push('la nariz larga'); if (o.pataPalo) con.push('una pata de palo'); if (o.rota) con.push('la ropa remendada'); if (o.cabezon) adj.push(f ? 'cabezona' : 'cabezón'); if (o.guantes) con.push(`guantes ${pinta(o.guantes, 'mp')}`); if (o.cinturon) con.push('cinturón'); if (q.color) con.push(`ropa ${pinta(q.color, 'f')}`);
    return { adj, con: con.filter(Boolean), sin };
  }
  if (o.mezcla) { adj.push(`mezcla de ${listText(o.mezcla.map((id) => catalog.get(id)?.name || id))}`); const M = mixOf(...o.mezcla)?.opciones || {}; o = Object.fromEntries(Object.entries(o).filter(([k, v]) => k !== 'mezcla' && JSON.stringify(M[k]) !== JSON.stringify(v))); }
  if (o.talla && o.talla !== 'normal') adj.push({ gordito: f ? 'gordita' : 'gordito', largo: f ? 'larga' : 'largo', alto: f ? 'alta' : 'alto' }[o.talla]); if (o.piel === 'peludo') adj.push(f ? 'peluda' : 'peludo'); if (o.cuerpo) adj.push({ cuatro: 'a cuatro patas', pie: 'de pie', bola: 'en forma de bola', ave: 'con cuerpo de pájaro', pez: 'con cuerpo de pez', serpiente: 'con cuerpo de serpiente', bicho: 'con seis patas' }[o.cuerpo]); if (o.piel === 'escamas') con.push('escamas');
  if (o.cuantos || o.ojos || o.mirada) con.push([{ uno: 'un', dos: 'dos', tres: 'tres', cuatro: 'cuatro', cinco: 'cinco', muchos: 'muchos' }[o.cuantos] || '', o.cuantos === 'uno' ? 'ojo' : 'ojos', { grandes: o.cuantos === 'uno' ? 'grande' : 'grandes', gato: 'de gato', brillo: o.cuantos === 'uno' ? 'brillante' : 'brillantes', felices: 'felices', dormida: 'dormidos' }[o.mirada] || '', o.ojos ? pinta(o.ojos, o.cuantos === 'uno' ? 'm' : 'mp') : ''].filter(Boolean).join(' '));
  const color = { cuernos: ['cuerno', 'mp'], alas: ['ala', 'fp'], hocico: ['pico', 'm'] }; for (const k of ['cuernos', 'orejas', 'hocico', 'alas', 'cola', 'lomo', 'boca']) { if (!o[k]) continue; if (o[k] === 'no') { if (NO[k] && !(o.hocico && o.orejas && o.boca)) sin.push(NO[k]); continue; } const t = DECIR[k]?.[o[k]]; if (!t) continue; const h = k === 'lomo' ? (o.lomo === 'melena' ? o.melena : o.acento) : k === 'orejas' || k === 'cola' ? q.tonos?.[k] : color[k] && o[color[k][0]]; con.push(h ? `${t} ${pinta(h, k === 'lomo' ? { pinchos: 'mp', aletas: 'fp', caparazon: 'm' }[o.lomo] || 'f' : k === 'orejas' ? 'fp' : k === 'cola' ? 'f' : k === 'cuernos' && o.cuernos === 'uno' ? 'm' : color[k]?.[1] || 'm')}` : t); }
  if (o.panza) con.push(`barriga ${pinta(o.panza, 'f')}`); return { adj: adj.filter(Boolean), con, sin };
}
export { COLORS };
