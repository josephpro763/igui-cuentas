// Gramática de lo que se ve: convierte una frase en figuras (con sus colores, ropa y objetos),
// lugar, hora, clima y estilo. Con `base`, la frase retoca un plan anterior.
import { longest, knows, isReal, COSTUME, FLAVOR } from './lexicon.js';
import { kindOf, readLook, readMix, rasgo, tone } from './look.js';
import { mixOf, BICHOS } from '../library/kinds.js';
import { numberOf, plain, singulars } from './text.js';
import { get, make } from '../library/catalog.js';
import { isWearable, PARTS } from '../library/compose.js';
import { PLACES } from '../scene/places.js';
import { COLORS } from '../core/color.js';

const TYPES = ['concept', 'color', 'shade', 'material', 'dibujo', 'size', 'mood', 'hour', 'weather', 'anim', 'view', 'style', 'imgstyle', 'modstyle', 'quality', 'format', 'camera', 'kind', 'link', 'part', 'body', 'place', 'random', 'again', 'verb', 'loop'];
const ARTICLE = new Set(['un', 'una', 'uno', 'unos', 'unas', 'el', 'la', 'los', 'las', 'a', 'an', 'the', 'mi', 'tu', 'su', 'mis', 'tus', 'sus', 'my', 'your', 'his', 'her', 'its', 'otro', 'otra', 'another', 'este', 'esta', 'ese', 'esa', 'del', 'al']);
const ENGLISH = new Set(['a', 'an', 'the', 'with', 'on', 'in', 'of', 'and', 'holding', 'riding', 'wearing', 'under', 'red', 'blue', 'green', 'yellow', 'black', 'white', 'purple', 'pink', 'brown', 'golden', 'wooden', 'small', 'big', 'cute', 'happy', 'sad', 'tiny', 'huge', 'flying', 'running', 'dancing', 'at', 'make', 'create', 'draw', 'is', 'me', 'please', 'by', 'for', 'over', 'near']);
const SPANISH = new Set(['un', 'una', 'el', 'la', 'los', 'las', 'con', 'en', 'de', 'del', 'y', 'que', 'sobre', 'para', 'por', 'al', 'bajo', 'sin', 'haz', 'hazme', 'crea', 'dibuja', 'mi', 'su']);
const BEING = new Set(['animal', 'fantasia', 'personaje']), THING = new Set(['objeto', 'arma', 'comida', 'accesorio']);
const SMALL = new Set(['flor', 'margarita', 'rosa', 'tulipan', 'girasol', 'lavanda', 'trebol', 'hoja', 'seta', 'concha', 'estrellaMar', 'maceta', 'copo', 'gota', 'rayo', 'nenufar', 'bonsai', 'helecho', 'coral', 'planeta', 'tierra', 'roca']);
const BIGPLACE = new Set(['ciudad', 'montana', 'volcan', 'copo', 'ola', 'arbolNavidad', 'ruinas', 'granero']); // como imagen, mejor el lugar entero
const COUNT = { __proto__: null, par: 2, pareja: 2, couple: 2, pair: 2, trio: 3, algunos: 3, algunas: 3, unos: 3, unas: 3, grupo: 4, group: 4, familia: 4, family: 4, equipo: 4, banda: 4, varios: 4, varias: 4, several: 4, bunch: 4, manada: 5, bandada: 5, 'rebaño': 5, muchos: 6, muchas: 6, many: 6, monton: 6, multitud: 8, crowd: 8, ejercito: 8, army: 8, docena: 12, dozen: 12 };
const METAL = { [COLORS.dorado]: 'oro', [COLORS.plateado]: 'plata' };
// Palabras que nombran a varias personas distintas de una vez
const JUNTOS = { __proto__: null, familia: ['hombre', 'mujer', 'nino', 'nina'], family: ['hombre', 'mujer', 'nino', 'nina'], pareja: ['hombre', 'mujer'], couple: ['hombre', 'mujer'], padres: ['hombre', 'mujer'], papas: ['hombre', 'mujer'], parents: ['hombre', 'mujer'], abuelos: ['abuelo', 'abuela'], grandparents: ['abuelo', 'abuela'], hermanos: ['nino', 'nina'], siblings: ['nino', 'nina'], hijos: ['nino', 'nina'], primos: ['nino', 'nina'], children: ['nino', 'nina', 'nino'], kids: ['nino', 'nina', 'nino'], amigos: ['persona', 'persona', 'persona'], friends: ['persona', 'persona', 'persona'], gente: ['persona', 'persona', 'persona', 'persona'], personas: ['persona', 'persona', 'persona'], people: ['persona', 'persona', 'persona', 'persona'] };

// Cosas que se nombran en plural aunque sea una: «unas gafas»
export const PLURAL = /^(gafas|alas|cuernos|orejas|auriculares|antenas|astas|laureles|uvas|patatas|maracas|tijeras|bolos|cristales|ruinas|arándanos|guisantes|frijoles|lentejas|pasas|nachos|espaguetis|macarrones|raviolis|ñoquis|albóndigas|croquetas|gyozas|nuggets|costillas|tortitas|churros|bombones|gominolas|palomitas|natillas|cereales|cubiertos|palillos|fichas|bloques|canicas|alicates|muletas|guantes|manoplas|bongos|castañuelas|platillos|pesas|esquís|patines|aletas|esposas|guijarros|labios|pulmones|gemelos)( |$)/;
// Lo que se lleva de dos en dos: «unos zapatos»
const PARES = new Set(['zapatilla', 'zapatoTacon', 'botaAgua', 'calcetin', 'pantufla', 'sandalia', 'patinete']);
export const isEnglish = (toks) => {
  let e = 0, s = 0; for (const t of toks) { if (ENGLISH.has(t.w)) e++; if (SPANISH.has(t.w)) s++; } if (e || s) return e > s;
  for (let i = 0; i < toks.length; i++) { const m = toks[i].sep ? null : longest(toks, i, ['concept']); if (!m) continue; const c = get(m.types.concept), raw = toks.slice(i, i + m.n).map((t) => t.w).join(' '), es = c.es.some((n) => plain(n) === raw), en = c.english.some((n) => plain(n) === raw); e += en && !es; s += es && !en; i += m.n - 1; } return e > s;
};
// «gatos», «flores», «cats»: en plural y sin número, son varios
const suelto = (raw) => raw.split(' ').map((w) => w.replace(/e?s$/, '').replace(/e$/, '')).join(' ');
const isPlural = (raw, c) => (/s$/.test(raw) && raw.includes(' ') && ![...c.es, ...c.english].some((n) => plain(n) === raw) && [...c.es, ...c.english].some((n) => suelto(plain(n)) === suelto(raw) && plain(n) !== raw)) || /s$/.test(raw) && ![...c.es, ...c.english].some((n) => plain(n) === raw) && singulars(raw).slice(1).some((w) => [...c.es, ...c.english].some((n) => plain(n) === w));
export const materialsOf = (id) => { try { return Object.keys(make(id).materials || {}); } catch { return []; } };
const hasPart = (id, part) => { if (part === 'ojos') return true; const m = materialsOf(id); return (PARTS[part]?.[0] || []).some((x) => m.includes(x)); };

// Palabras que piden a alguien sin decir quién: «un personaje con el pelo rosa», «un enemigo»
const ALGUIEN = { personaje: 'persona', personajes: 'personas', character: 'person', characters: 'people', avatar: 'persona', protagonista: 'persona', npc: 'persona', jugador: 'persona', jugadora: 'persona', player: 'person', someone: 'person', somebody: 'person', enemigo: 'criatura', enemigos: 'criaturas', enemy: 'creature', enemies: 'creatures' };

// Palabras que casi siempre son un color, un material o una parte; solas, son la cosa: «una esmeralda», «un ojo»
const SOLA = { __proto__: null, esmeralda: 'joya verde', zafiro: 'joya azul', amatista: 'joya morada', topacio: 'joya amarilla', violeta: 'flor violeta', ojo: 'ojo flotante', bajo: 'guitarra', cera: 'cera de colores', nivel: 'nivel de burbuja', sobre: 'carta', boca: 'labios', alma: 'fantasma', sombra: 'sombra viva', cristal: 'cristales', hielo: 'cubito de hielo', cara: 'carita sonriente', rosa: 'rosa roja', arena: 'castillo de arena', nieve: 'copo de nieve', emerald: 'emerald gem', sapphire: 'sapphire gem', amethyst: 'amethyst gem', topaz: 'topaz gem', ice: 'ice cube' };

/** toks: palabras ya corregidas. base: plan anterior (para retoques) o null */
export function readVisual(toks, o = {}) {
  const r = leer(toks, o); if (o.base) return r; if (!r.sujetos.length && toks.length < 5) { const j = toks.findIndex((t) => SOLA[t.w]), n = j < 0 || r.kinds.size ? null : leer(toks.flatMap((t, i) => (i === j ? SOLA[t.w].split(' ').map((w) => ({ ...t, w })) : [t])), o); if (n?.sujetos.length) return n; }
  const k = toks.findIndex((t) => Object.hasOwn(ALGUIEN, t.w)); if (k < 0 || r.sujetos.some((s) => BEING.has(get(s.id).category)) || [1, 2].some((d) => /^(para|for)$/.test(toks[k - d]?.w || ''))) return r;
  return leer(toks.map((t, i) => (i === k ? { ...t, w: ALGUIEN[t.w] } : t)), o);
}
function leer(toks, { base = null, explicit = null } = {}) {
  const english = isEnglish(toks), out = { sujetos: base ? structuredClone(base.sujetos || []) : [], kinds: new Set(), ignoradas: [], cambios: 0 };
  let cur = base ? out.sujetos[0] || null : null, last = cur, link = null, mode = null, part = null, prev = null, idle = null, shade = null, lastColor = null, printing = null, article = false, waiting = null, posa = null, at = 0, antes = []; const touched = new WeakSet(); let pend = {};
  const subjects = out.sujetos, mark = () => { out.cambios++; };

  // ---- colocar cosas
  const fresh = (id) => { const { count, size, mood, anim, ...rest } = pend, e = { id, ...rest }; if (count > 1 && !PLURAL.test(get(id).name)) e.cantidad = count === 3 && PARES.has(id) ? 2 : Math.min(12, count); if (size) e.tam = size; if (mood) e.cara = mood; if (anim) e.accion = anim; if (e.color && METAL[e.color] && THING.has(get(id).category)) { e.material = METAL[e.color]; delete e.color; } pend = {}; return e; };
  const opt = (q, o) => { q.opciones = { ...(q.opciones || {}), ...o }; };
  // «una pirata», «la vikinga», «una joven»: el oficio no dice quién es, pero el artículo sí
  const sexo = (e) => {
    const c = get(e.id); if ((c.libre !== 'persona' && !c.ella) || e.id === 'persona' || english) return e; let g = null; for (let k = at - 1, n = 0; k >= 0 && n < 3 && !toks[k].sep && !g; k--, n++) g = /^(una|unas|la|las|esta|esa|otra)$/.test(toks[k].w) ? 'chica' : /^(un|unos|el|los|este|ese|otro)$/.test(toks[k].w) ? 'chico' : null;
    const w = toks[at]?.w || '', raiz = plain(c.name); if (g !== 'chica' && /(as?|[td]riz)$/.test(w) && w !== raiz && ([raiz.replace(/^(\S*?)o( |$).*/, '$1a'), raiz.split(' ')[0] + 'a'].includes(w.replace(/s$/, '')) || w === 'actriz')) g = 'chica'; if (g !== 'chica') return e; if (c.ella) opt(e, { ella: true }); else if (c.base.quien !== 'chica') opt(e, { quien: 'chica' }); return e;
  };
  const newSubject = (id) => { const e = sexo(fresh(id)); for (const k of antes.splice(0)) rasgo(toks, k, kindOf(id))?.aplica(e); subjects.push(e); cur = e; last = e; mode = null; idle = null; mark(); if (waiting) { const v = waiting; waiting = null; act(v); last = e; } return e; };
  const act = (v) => { if (v.wear) wear(cur, { id: v.wear }); if (v.ride) { cur.sobre = { id: v.ride }; mark(); } if (v.anim) { out.anim = v.anim; cur.accion = v.anim; } if (v.item && !v.link) hold(cur, { id: v.item }); };
  const wear = (host, e) => { delete e.cantidad; host.llevar = (host.llevar || []).filter((w) => w.id !== e.id); host.llevar.push(e); if (host.quitar) host.quitar = host.quitar.filter((q) => q !== e.id); last = e; mark(); };
  const hold = (host, e) => { if (host.accion === 'kick' && /^(balon|pelota)/.test(e.id)) e.en = 'pies'; const dos = e.cantidad >= 2 && BEING.has(get(host.id).category); delete e.cantidad; delete e.accion; if (dos) { host.sostener = [{ ...e }, e]; last = e; mark(); return; } host.sostener = (host.sostener || []).filter((w) => w.id !== e.id); if (host.sostener.length > 1) host.sostener.shift(); host.sostener.push(e); last = e; mark(); };
  // «niña pirata», «pirata niña», «un hombre vestido de mago»: una sola persona, con la edad de una y el oficio de otra
  const fusion = (host, id) => { const h = get(host.id), c = get(id); if (h.libre !== 'persona' || c.libre !== 'persona' || (h.oficio && c.oficio)) return false; const de = (b) => ({ ...(b.quien ? { quien: b.quien } : {}), ...(b.edad ? { edad: b.edad } : {}) }); if (c.oficio) { host.opciones = { ...de(h.base), ...(host.opciones || {}) }; if (host.opciones.edad === 'adulto') delete host.opciones.edad; host.id = id; } else opt(host, de(c.base)); last = host; mark(); return true; };
  const costume = (host, id) => { if (fusion(host, id)) return true; const q = get(id).peticion, k = COSTUME[id] || (q && get(id).category === 'personaje' && (q.llevar || q.sostener) ? { llevar: (q.llevar || []).map((w) => w.id), sostener: (q.sostener || []).map((w) => w.id) } : null); if (!k) return false; for (const w of k.llevar || []) wear(host, { id: w }); for (const h of k.sostener || []) hold(host, { id: h }); if (k.color && !host.color) host.color = k.color; if (k.material) host.material ||= k.material; if (k.cara) host.cara ||= k.cara; if (id === 'heroe') for (const w of host.llevar) if (w.id === 'capa') w.color ||= '#d63f34'; last = host; mark(); return true; };
  const flush = () => { if (idle && cur) { hold(cur, { id: idle }); last = cur; } idle = null; };

  function addConcept(id, raw = '') {
    const c = get(id); if ((/^viej[oa]s?$/.test(raw) && cur && kindOf(cur.id) !== 'persona' || /^brillantes?$/.test(raw) && cur) && !article && !link) return; if (!pend.count && isPlural(raw, c)) pend.count = 3; const being = BEING.has(c.category), thing = THING.has(c.category) || SMALL.has(id), wearable = isWearable(id), via = (base && link === 'y' && !mode ? 'con' : link) || (mode && prev === 'sep' ? mode : null), listed = (link === 'y' || (!link && prev === 'sep')) && mode;
    const known = base && !['con', 'llevar', 'sostener', 'sobre', 'sin'].includes(link) && find(id); link = null; idle = null;
    if (via === 'sin' || (listed && mode === 'sin')) { drop(id); return; }
    if (known) { last = known.item; if (known.subject) cur = known.item; if (Object.keys(pend).length) { Object.assign(last, pend.color ? { color: pend.color } : {}, pend.material ? { material: pend.material } : {}); pend = {}; } prev = 'concept'; return; }
    if (!cur) { newSubject(id); return; } if (via === 'sea') { replace(cur, id); return; }
    if (!via && !article && ['look', 'mood', 'size', 'color', 'shade'].includes(prev) && last === cur && c.oficio && fusion(cur, id)) return; // «niño rubio pirata»
    if (!via && wearable && prev !== 'concept' && kindOf(cur.id) === 'persona' && !(base && !touched.has(cur) && prev !== 'look')) { wear(cur, fresh(id)); return; } // «niño, gorra roja, mochila azul»
    if (base && !touched.has(cur) && !via && !listed && prev !== 'concept') { replace(cur, id); return; }
    if (via === 'disfraz') { if (!costume(cur, id)) wearable ? wear(cur, fresh(id)) : newSubject(id); return; }
    if (via === 'junto') { newSubject(id); return; }
    if (via === 'en' && c.category === 'lugar' && BEING.has(get(cur.id).category)) { newSubject(id); return; }
    if (via === 'sobre' || via === 'en') { if (cur.id !== id || via === 'sobre') { cur.sobre = fresh(id); delete cur.sobre.cantidad; if (posa) cur.sobre.postura = posa; posa = null; last = cur.sobre; mark(); } return; }
    if (via === 'llevar') { wearable ? wear(cur, fresh(id)) : hold(cur, fresh(id)); return; }
    if (via === 'sostener' || (listed && mode === 'sostener' && !being)) { hold(cur, fresh(id)); return; }
    if (via === 'con' || (listed && ['con', 'llevar'].includes(mode))) { if (c.category === 'arma' && pend.count === 3 && isPlural(raw, c)) pend.count = 2; const e = pend.count > 2 ? null : 1; if ((['isla', 'islaTropical', 'iceberg'].includes(cur.id) || (['tarta', 'magdalena', 'mesa'].includes(cur.id) && thing)) && !being) { hold(cur, fresh(id)); return; } if (wearable) { wear(cur, fresh(id)); return; } if (e && thing && c.category !== 'lugar' && get(cur.id).category !== 'lugar') { hold(cur, fresh(id)); return; } newSubject(id).conQuien = true; return; }
    if (via === 'de') {
      if (FLAVOR[id] && ['comida'].includes(get(cur.id).category)) { cur.color ||= FLAVOR[id]; pend = {}; mark(); return; }
      if (prev === 'kind' || cur.vacio) { newSubject(id); return; } pend = {}; return; // «la casa del gato»: solo da contexto
    }
    if (prev === 'concept' && !article && !via) { // dos nombres seguidos: «gato astronauta», «pirate cat»
      if (last === cur && fusion(cur, id)) return; if (last === cur && BICHOS[cur.id] && BICHOS[id] && cur.id !== id && !cur.opciones) { const x = mixOf(...(english ? [id, cur.id] : [cur.id, id])); cur.id = 'criatura'; cur.color ||= x.color; cur.opciones = x.opciones; mark(); return; } // «un gato dragón»
      const host = get(cur.id); if (COSTUME[cur.id] && host.category === 'personaje' && c.category !== 'personaje' && c.category !== 'lugar') { const old = cur.id; cur.id = id; costume(cur, old); return; }
      if ((being || id === 'golem') && last === cur && costume(cur, id)) return;
      if (wearable) { wear(cur, fresh(id)); return; }
    }
    newSubject(id);
  }
  const find = (id) => { for (const s of subjects) { if (s.id === id) return { item: s, subject: true }; for (const k of ['llevar', 'sostener']) for (const w of s[k] || []) if (w.id === id) return { item: w }; if (s.sobre?.id === id) return { item: s.sobre }; } return null; };
  const replace = (s, id) => { const keep = BEING.has(get(id).category) && BEING.has(get(s.id).category), otro = toks.slice(Math.max(0, at - 2), at).some((t) => /^(otr[oa]s?|another|nuev[oa]|new)$/.test(t.w)); if (s.opciones && !otro && get(s.id).libre && get(s.id).libre === get(id).libre) { const { quien, edad, mezcla, ...resto } = s.opciones; s.opciones = resto; if (!Object.keys(resto).length) delete s.opciones; } else delete s.opciones; if (otro) delete s.azar; s.id = id; delete s.color; delete s.color2; delete s.tonos; delete s.dibujo; if (!keep) { delete s.llevar; delete s.sostener; delete s.sobre; } Object.assign(s, fresh(id)); sexo(s); touched.add(s); cur = s; last = s; mark(); };
  const drop = (id) => { // «sin corona», «quítale la espada»
    const w = find(id); mark(); if (w?.subject && subjects.length > 1) { subjects.splice(subjects.indexOf(w.item), 1); cur = subjects[0]; last = cur; return; }
    for (const s of w ? subjects : [cur].filter(Boolean)) { for (const k of ['llevar', 'sostener']) if (s[k]) { s[k] = s[k].filter((x) => x.id !== id); if (!s[k].length) delete s[k]; } if (s.sobre?.id === id) delete s.sobre; if (!w && (isWearable(id) || THING.has(get(id).category))) s.quitar = [...new Set([...(s.quitar || []), id])]; }
  };
  const paint = (hex) => {
    if (shade) { hex = tone(hex, shade); shade = null; }
    if (part && cur) { cur.tonos = { ...(cur.tonos || {}), [part]: hex }; lastColor = { o: cur.tonos, k: part }; part = null; mark(); return; }
    const target = last || pend, thing = target.id && THING.has(get(target.id).category);
    if (METAL[hex] && thing && !target.color) { target.material = METAL[hex]; delete target.color2; lastColor = null; touched.add(target); mark(); return; }
    if (printing === target) { if (target.color2 && !target.color) target.color = target.color2; else if (target.color && target.color2) printing = null; target.color2 = hex; lastColor = { o: target, k: 'color2' }; } // «a rayas rojas y blancas», «con lunares azules»
    else if (target.color && (!base || touched.has(target)) && target !== pend) { target.color2 = hex; lastColor = { o: target, k: 'color2' }; }
    else { target.color = hex; if (base && !touched.has(target)) { delete target.color2; if (target.material && !['metal', 'cristal', 'neon', 'madera', 'plastico'].includes(target.material)) delete target.material; } lastColor = { o: target, k: 'color' }; }
    if (target !== pend) touched.add(target); mark();
  };

  // ---- recorrido
  for (let i = 0; i < toks.length;) {
    const t = toks[i];
    if (t.sep) { if (/[.;:\n!?]/.test(t.w)) { link = null; mode = null; flush(); } prev = 'sep'; part = null; i++; continue; }
    if (/^#/.test(t.w)) { paint(t.w.length === 4 ? '#' + [...t.w.slice(1)].map((c) => c + c).join('') : t.w); prev = 'color'; i++; continue; }
    // Dos animales en uno: «mitad gato, mitad dragón»
    const mez = readMix(toks, i); if (mez) { const x = mixOf(...mez.ids); at = i; if (cur && (link === 'sea' || (base && !touched.has(cur)))) replace(cur, 'criatura'); else if (!(cur?.id === 'criatura' && !cur.opciones)) newSubject('criatura'); cur.color ||= x.color; cur.opciones = x.opciones; i += mez.n; prev = 'concept'; last = cur; link = null; part = null; article = false; continue; }
    // «niño de 7 años»
    if (cur && kindOf(cur.id) === 'persona' && /^(años?|anos|añitos|year|years|meses|mes|months)$/.test(toks[i + 1]?.w || '') && numberOf(t.w) !== undefined) { const n = /^(mes|month)/.test(toks[i + 1].w) ? 0 : numberOf(t.w); opt(cur, { edad: n < 3 ? 'bebe' : n < 13 ? 'nino' : n < 20 ? 'joven' : n < 60 ? 'adulto' : 'mayor' }); i += toks[i + 2]?.w === 'old' ? 3 : 2; mark(); prev = 'look'; last = cur; link = null; article = false; continue; }
    // El aspecto: «con el pelo azul de punta, tres ojos y una camiseta de rayas»
    const how = cur && !['sostener', 'sobre', 'disfraz'].includes(link) ? kindOf(cur.id) : null;
    if (english) { const id = nextNoun(toks, i); if (id && id !== toks[i].w) { const k = kindOf(id), r = k && k !== 'animal' && rasgo(toks, i, k); if (r && !(get(id).oficio && ['negro', 'blanco'].includes(r.vale))) { antes.push(i); i += r.n; continue; } } }
    if (how) {
      const sin = link === 'sin' || (mode === 'sin' && (link === 'y' || (!link && prev === 'sep'))), r = link === 'en' && longest(toks, i, ['body']) ? null : readLook(toks, i, how, { english, link, sin, near: (!link || ['y', 'sea', 'de'].includes(link)) && !(last !== cur && (longest(toks, i, ['color']) ? prev !== 'sep' : prev === 'concept' && !link)), tiene: (p) => hasPart(cur.id, p) });
      if (r && !(get(cur.id).oficio && ['negro', 'blanco'].includes(r.vale))) { r.aplica(cur); touched.add(cur); i += r.n; mark(); prev = 'look'; last = cur; if (!sin && link !== 'y') mode = link === 'llevar' ? 'llevar' : 'con'; link = null; part = null; printing = null; lastColor = null; article = false; continue; }
    }
    // «una sirena pelirroja»: aunque no se construya desde cero, se le puede pintar el pelo
    if (cur && last === cur && how !== 'persona' && how !== 'animal' && !link && ['concept', 'color', 'mood', 'look'].includes(prev)) { const r = longest(toks, i, ['pr']), hex = r && { rubio: '#ecc765', pelirrojo: '#c9562c', moreno: '#33252a', castano: '#6e432b', canoso: '#dedae2' }[r.types.pr]; if (hex && get(cur.id).category !== 'animal' && hasPart(cur.id, 'pelo')) { cur.tonos = { ...(cur.tonos || {}), pelo: hex }; i += r.n; prev = 'look'; mark(); continue; } }
    // «un perro con botas rojas»: los animales llevan las botas en las patas
    if (cur && how !== 'persona' && how !== 'criatura' && !['sostener', 'sobre', 'disfraz', 'sin'].includes(link) && get(cur.id).category === 'animal') { const b = longest(toks, i, ['part']); if (b && /^(botas|guantes)$/.test(b.types.part) && hasPart(cur.id, 'patas')) { part = b.types.part === 'guantes' ? (hasPart(cur.id, 'manos') ? 'manos' : 'zarpas') : 'patas'; cur.tonos = { ...(cur.tonos || {}), [part]: pend.color || (b.types.part === 'guantes' ? '#fbf7ef' : '#b5432f') }; pend = {}; last = cur; mark(); i += b.n; prev = 'part'; mode = 'con'; link = null; article = false; continue; } }
    // «con cara de enfado»: la cara es lo que manda, no el «con cara»
    if (/^(con|with)$/.test(t.w) && toks[i + 1] && !toks[i + 1].sep) { const a = longest(toks, i, ['mood']), b = longest(toks, i + 1, ['mood']); if (a && b && b.n >= a.n) { link = 'con'; i++; continue; } if (a?.n === 2 && how && how !== 'animal' && readLook(toks, i + 1, how, { english, link: 'con' })?.n > 1) { link = 'con'; i++; continue; } }
    // «mi familia», «una pareja», «mis abuelos»: varias personas, cada una distinta (pero «una familia de osos» son osos)
    if (JUNTOS[t.w] && !pend.count && !['sostener', 'sobre', 'disfraz'].includes(link) && !(/^(de|of)$/.test(toks[i + 1]?.w || '') && longest(toks, i + 2, ['concept'])) && !(longest(toks, i, ['concept'])?.n > 1)) { pend = {}; for (const id of JUNTOS[t.w]) newSubject(id); i++; prev = 'concept'; link = null; part = null; article = false; continue; }
    const m = longest(toks, i, TYPES), num = numberOf(t.w);
    if (num && num >= 1 && (!m || m.n === 1)) { const nx = longest(toks, i + 1, TYPES); if (nx?.types.concept || nx?.types.color || nx?.types.size) { pend.count = Math.round(num); article = true; i++; if (num > 1) prev = prev === 'sep' ? 'sep' : 'num'; continue; } }
    if (!m) {
      if (COUNT[t.w]) { pend.count = COUNT[t.w]; article = true; } else if (ARTICLE.has(t.w)) article = true; else if (!/^\d/.test(t.w) && (isReal(t.w) || !knows(t.w))) out.ignoradas.push(t.w);
      i++; continue;
    }
    const y = m.types, is = (k) => y[k] !== undefined, before = i ? toks[i - 1] : null; article = article || (before && !before.sep && ARTICLE.has(before.w)); const raw = toks.slice(i, i + m.n).map((x) => x.w).join(' '); at = i; i += m.n;
    const next = longest(toks, i, TYPES)?.types || {}, nextTok = toks[i];
    // «transparent background», «blue background»: en inglés el fondo va detrás
    if (nextTok?.w === 'background' && !is('concept') && (is('color') || /^transparent$/.test(raw))) { out.fondo = y.color || 'transparente'; link = null; prev = 'kind'; last = cur; mark(); i++; continue; }
    const pick = choose(y, { is, raw, next, nextTok, before });
    if (pick === 'background') { // «fondo transparente», «fondo azul claro», «sin fondo»
      let hex = null; if (/^(transparente|transparent|liso|vacio)$/.test(nextTok?.w || '')) i++; else if (/^#/.test(nextTok?.w || '')) { hex = nextTok.w; i++; } else if (link !== 'sin') { const c = longest(toks, i, ['color']); if (c) { hex = c.types.color; i += c.n; const d = longest(toks, i, ['shade']); if (d) { hex = tone(hex, d.types.shade); i += d.n; } } }
      out.fondo = hex || 'transparente'; link = null; prev = 'kind'; last = cur; mark(); continue;
    }
    apply(pick, y[pick], raw, next); article = article && ['size', 'shade', 'color', 'mood', 'dibujo', 'material'].includes(pick) ? article : pick === 'link' && /(^| )(un|una|el|la|los|las|unos|unas|a|the)$/.test(raw);
  }
  flush();

  // Qué significa aquí una palabra con varios sentidos
  function choose(y, { is, raw, next, nextTok, before }) {
    const strong = is('concept') && raw.split(' ').length > 1, adjacent = ['concept', 'color', 'part', 'size', 'mood', 'material', 'dibujo'].includes(prev) && !article, afterDe = link === 'de';
    const nextColor = next.color !== undefined || /^#/.test(nextTok?.w || ''), colorish = next.color && !next.concept;
    if (is('dibujo') && is('concept') && cur && !article && ['con', 'de', 'y'].includes(link)) return 'dibujo'; if (is('size') && is('concept') && !article && !link && cur && last !== cur && ['concept', 'color', 'material'].includes(prev)) return 'size';
    if (is('size') && is('concept')) { const bebe = /^(bebes?|baby|babies)$/.test(raw); if (cur && !article && !link && ['concept', 'look', 'color', 'mood'].includes(prev) && last === cur && !(bebe && kindOf(cur.id) === 'persona')) return 'size'; if (english && next.concept && !link) return 'size'; } // «un gato chico», «un dragón bebé», «a baby dragon»
    if (is('verb') && (cur || !is('concept'))) return 'verb'; if (is('body') && cur && last !== cur || is('body') && last?.conQuien) return 'body'; if (is('body') && cur && last === cur && link === 'en' && subjects.length > 1 && (THING.has(get(cur.id).category) || SMALL.has(cur.id))) { last.conQuien = true; return 'body'; }
    if (is('material') && y.material === 'arcoiris' && (!is('concept') || (prev === 'concept' && !article) || (afterDe && !article))) return 'material'; if (english && is('material') && next.concept && !article) return 'material'; if (english && is('material') && next.concept && !link) return 'material';
    if (is('link') && !(is('concept') && article)) return 'link';
    if (is('kind') && y.kind === 'imagen' && /^(fondo|background)$/.test(raw) && (nextColor || link === 'sin' || /^(transparente|liso|transparent|vacio)$/.test(nextTok?.w || ''))) return 'background';
    if (is('part') && (cur || pend.color)) { const accessory = is('concept') && isWearable(y.concept); if (colorish || nextColor || (nextTok?.w === 'de' && link !== 'de') || prev === 'color') { if (!accessory || hasPart(cur?.id || 'gato', y.part)) return 'part'; } if (link === 'sin' && !accessory) return 'part'; if (link === 'sin' && accessory && cur && hasPart(cur.id, y.part) && !find(y.concept)) return 'part'; if (!is('concept') || (!article && !link)) return is('concept') && !cur ? 'concept' : 'part'; }
    if (is('weather') && link === 'sin') return 'noweather';
    if (is('weather') && !(raw === 'nieve' && ['en', 'de'].includes(link)) && (['bajo', 'con', 'en', 'de'].includes(link) || !is('concept') || cur || explicit === 'imagen')) return 'weather';
    if (is('hour')) return 'hour'; if (is('camera') && !article) return 'camera';
    if (is('place')) {
      const c = is('concept') ? get(y.concept) : null; if (!c && !(is('material') && afterDe && cur)) { if (!(is('size') || is('color')) || ['en', 'bajo'].includes(link)) return 'place'; }
      if (c && link === 'sobre' && cur && (c.category === 'lugar' || BIGPLACE.has(y.concept)) && BEING.has(get(cur.id).category)) return 'place'; // «volando sobre la ciudad»
      if (c && ['en', 'bajo', 'junto'].includes(link) && !strong && !(link === 'junto' && c.category !== 'lugar')) return 'place'; if (c && ['en', 'bajo'].includes(link) && PLACES[y.place]) return 'place';
      if (c && !article && !cur && ['de', null].includes(link) && explicit === 'imagen' && c.name !== raw) return 'place';
      if (c && !cur && explicit !== 'modelo' && explicit !== 'sprite' && BIGPLACE.has(y.concept)) return 'place'; if (c && cur && afterDe) return 'place';
    }
    if (is('material') && ((afterDe && (last || prev === 'kind')) || (!is('concept') && !(is('color') && !METAL[y.color] && !/^(neon|gold|silver)$/.test(raw))))) { if (/^(brillante|luminos[oa]|neon)$/.test(raw) && prev === 'color' && is('shade')) return 'shade'; return 'material'; }
    if (is('color') && is('concept')) { if ((adjacent || prev === 'color' || (link === 'y' && lastColor) || (afterDe && before?.w === 'color') || part || (english && next.concept && !article) || (english && next.concept && get(y.concept).name !== raw)) && link !== 'con') return 'color'; return 'concept'; }
    if (is('shade') && (prev === 'color' || next.color !== undefined) && (!is('concept') || (/^brillantes?$/.test(raw) && prev === 'color'))) return 'shade';
    if (is('style') && y.style === 'grises' && /^blanco y negro$/.test(raw) && cur && before?.w !== 'en') return 'blackwhite';
    for (const k of ['random', 'again']) if (is(k) && (next.concept || cur) && is(k) && k === 'random') continue; else if (is(k) && !is('concept')) return k;
    if (raw === 'mono' && /^(muy|tan|so)$/.test(before?.w || '')) { y.mood = 'feliz'; return 'mood'; }
    if (is('concept') && raw === 'tipo' && nextTok?.w === 'de') return 'none'; if (raw === 'can' && english) return 'none';
    for (const k of ['concept', 'color', 'dibujo', 'mood', 'size', 'anim', 'view', 'style', 'modstyle', 'imgstyle', 'quality', 'format', 'camera', 'kind', 'shade', 'material', 'place', 'loop', 'part']) if (is(k)) return k;
    return 'none';
  }

  function apply(k, v, raw, next) {
    switch (k) {
      case 'body': { // «con un loro en el hombro», «con una flor en la cabeza»
        const at = subjects.indexOf(last); if (last.conQuien && at > 0) { subjects.splice(at, 1); cur = subjects[at - 1]; delete last.conQuien; if (v === 'cabeza') wear(cur, last); else { if (/^(hombros?|shoulder)$/.test(raw)) last.en = 'hombro'; hold(cur, last); } } else if (/^(hombros?|shoulder)$/.test(raw) && cur.sostener?.includes(last)) last.en = 'hombro';
        else if (v === 'cabeza' && cur.sostener?.includes(last)) { cur.sostener = cur.sostener.filter((w) => w !== last); wear(cur, last); }
        link = null; prev = 'concept'; return; }
      case 'link': if (v === 'y') { link = 'y'; if (prev !== 'color') prev = 'link'; return; } link = v; if (v === 'en' && /^(junto|al lado|cerca|detras|delante|frente|next|near|in front)/.test(raw)) link = 'junto'; if (v === 'sobre') posa = /^sent|^sitting/.test(raw) ? 'sit' : /^(tumb|acost|recost)/.test(raw) ? 'lie' : null; if (['con', 'llevar', 'sostener', 'sobre', 'sin', 'disfraz'].includes(v)) { flush(); mode = v; part = null; } prev = 'link'; return;
      case 'concept': addConcept(v, raw); if (/ con /.test(raw)) mode = 'con'; prev = 'concept'; part = null; printing = null; return;
      case 'color': if (english && !part && (next.concept || next.part || next.color)) { const hex = shade ? tone(v, shade) : v; shade = null; if (next.part && !next.concept) { part = next.part; paint(hex); part = null; } else { pend.color = hex; lastColor = { o: pend, k: 'color' }; } } else if (link === 'con' && cur && !next.concept && last === cur && cur.color) { cur.color2 = v; mark(); } else paint(v); prev = 'color'; link = link === 'y' ? null : link === 'de' || link === 'en' ? null : link; return;
      case 'blackwhite': paint(COLORS.blanco); paint(COLORS.negro); prev = 'color'; return;
      case 'shade': if (prev === 'color' && lastColor?.o[lastColor.k]) { lastColor.o[lastColor.k] = tone(lastColor.o[lastColor.k], v); mark(); } else if (next.color !== undefined) shade = v; return;
      case 'material': { const target = last || pend; target.material = v; if (base) delete target.color; touched.add(target); mark(); link = null; prev = 'material'; return; }
      case 'dibujo': { const target = last || pend; target.dibujo = v; printing = target; mark(); if (link === 'con' || /^(con|with) /.test(raw)) mode = 'con'; if (link === 'con' || link === 'de') link = null; prev = 'dibujo'; return; }
      case 'size': if (/^(bebe|baby)$/.test(raw) && cur && !(english && next.concept)) cur.tam = 0.72; else if (base && /mas/.test(toks.map((q) => q.w).join(' '))) out.escala = v >= 1 ? 2 : 0.5; else if (prev === 'kind') out.talla = v; else if (cur && !(english && next.concept)) (last?.id && last !== cur ? last : cur).tam = v; else pend.size = v; mark(); if (!cur) prev = 'size'; return;
      case 'mood': if (cur && !(english && next.concept)) cur.cara = v; else pend.mood = v; mark(); if (link === 'con' || /^(con|with) /.test(raw)) mode = 'con'; link = null; if (prev !== 'concept') prev = 'mood'; return;
      case 'hour': out.hora = v; link = null; mark(); return;
      case 'weather': out.clima = v; link = null; mark(); return;
      case 'noweather': out.clima = 'despejado'; link = null; mark(); return;
      case 'place': out.entorno = v; link = null; mode = null; if (prev === 'link') last = null; part = null; mark(); prev = 'place'; return;
      case 'anim': if (link === 'sin') { link = null; return; } out.anim = v; if (cur) cur.accion = v; else pend.anim = v; link = null; mark(); prev = 'anim'; return;
      case 'part':
        if (link === 'sin' && cur) { cur.quitar = [...new Set([...(cur.quitar || []), v])]; if (cur.tonos) delete cur.tonos[v]; link = null; mark(); }
        else if (prev === 'color' && english && lastColor?.o === pend && cur) { cur.tonos = { ...(cur.tonos || {}), [v]: pend.color }; pend = {}; mark(); }
        else { part = v; last = cur; } link = null; prev = 'part'; return;
      case 'verb':
        flush(); if (v.place && !out.entorno) out.entorno = v.place; if (!cur) { waiting = v; link = null; return; } act(v); last = cur; if (v.link) { link = v.link; mode = v.link; idle = v.item || null; prev = 'link'; } return;
      case 'view': out.vista = v; mark(); link = null; return;
      case 'style': out.estilo = v; mark(); link = null; return;
      case 'imgstyle': out.estiloImagen = v; mark(); link = null; prev = 'kind'; return;
      case 'modstyle': out.estiloModelo = v; mark(); link = null; prev = 'kind'; return;
      case 'quality': out.calidad = v; mark(); link = null; return;
      case 'format': out.formato = v; mark(); link = null; prev = 'kind'; return;
      case 'camera': out.camara = v; mark(); link = null; return;
      case 'kind': out.kinds.add(v); mark(); link = null; if (!cur) prev = 'kind'; if (/^(estatua|estatuilla|busto)$/.test(raw)) pend.material ||= 'piedra'; return;
      case 'loop': out.kinds.add('animado'); mark(); return;
      case 'random': out.sorpresa = true; return;
      case 'again': out.otra = true; return;
      default:
    }
  }
  // Un color que quedó suelto es para quien no tenga
  if (pend.color && subjects.length) { const s = subjects.find((q) => !q.color) || subjects[0]; s.color = pend.color; } if (pend.material && subjects.length && !subjects[0].material) subjects[0].material = pend.material;
  if (pend.mood && subjects.length) subjects[0].cara ||= pend.mood; if (pend.size && subjects.length) subjects[0].tam ||= pend.size; if (pend.color && !subjects.length) out.colorSuelto = pend.color;
  if (waiting && cur) act(waiting); for (const s of subjects) { delete s.conQuien; if (s.size) { s.tam ||= s.size; delete s.size; } for (const w of [...(s.llevar || []), ...(s.sostener || []), ...(s.sobre ? [s.sobre] : [])]) { delete w.size; delete w.tam; delete w.cantidad; } if (s.llevar && !s.llevar.length) delete s.llevar; if (s.sostener && !s.sostener.length) delete s.sostener; if (s.quitar && !s.quitar.length) delete s.quitar; }
  return out;
}

// En inglés lo que se dice va delante: ¿de qué figura habla la palabra i? («a very fat old wizard»)
function nextNoun(toks, i) { for (let k = i, n = 0; n < 6 && toks[k] && !toks[k].sep; n++) { const m = longest(toks, k, ['concept', 'pr', 'cr', 'color', 'shade', 'size', 'mood', 'modo', 'dibujo', 'link', 'verb']); if (!m) return null; if (k > i && m.types.concept && !(m.types.size && longest(toks, k + m.n, ['concept']))) return m.types.concept; if (m.types.link || m.types.verb) return null; k += m.n; } return null; }

export { tone };
