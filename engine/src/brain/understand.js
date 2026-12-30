// El cerebro de Igui: de una frase a un plan de creación completo, sin conexión a nada.
import { plain, tokenize, closest, numberOf, capital, listText } from './text.js';
import { lexicon, longest, knows } from './lexicon.js';
import { readVisual, isEnglish, PLURAL } from './visual.js';
import { kindOf, readLook, lookText, unglue } from './look.js';
import { aclara, remata } from './aclara.js';
import { mixOf } from '../library/kinds.js';
import { Rng } from '../core/rng.js';
import { catalog, get, has, list, CATEGORIES } from '../library/catalog.js';
import { PLACES, PLACE_NAMES, HOURS, WEATHERS } from '../scene/places.js';
import { IMAGE_STYLES } from '../scene/image.js';
import { LAMINAS } from '../scene/lamina.js';
import { MODEL_STYLES } from '../three/models.js';
import { STYLES as SPRITE_STYLES, VIEWS } from '../sprite/sprites.js';
import { MUSIC_STYLES } from '../audio/music.js';
import { SFX_NAMES } from '../audio/sfx.js';
import { LETTERS, NOTE_NAMES } from '../audio/theory.js';
import { QUIETAS } from '../sculpt/animate.js';

export const TIPOS = { sprite: 'pixel art', modelo: 'modelo 3D', imagen: 'imagen', musica: 'música', efecto: 'efecto de sonido', pack: 'pack completo' };

// ---------------------------------------------------------------- números y nombres propios

const WORDNUM = '(\\d+(?:[.,]\\d+)?|un|una|dos|tres|cuatro|cinco|seis|ocho|diez|doce|quince|veinte|treinta|medio|half|one|two|three|four|five|six|eight|ten)', val = (w) => (w === 'medio' || w === 'half' ? 0.5 : numberOf(w) ?? 1);
function measures(text) {
  const o = {}; let t = text, low = plain(text);
  const take = (re, fn) => { for (let m; (m = re.exec(low));) { if (fn(m) === false) break; const pad = ' '.repeat(m[0].length); low = low.slice(0, m.index) + pad + low.slice(m.index + m[0].length); t = t.slice(0, m.index) + pad + t.slice(m.index + m[0].length); } };
  // plain() no cambia la longitud salvo con letras compuestas raras: se normaliza antes
  take(/(\d{1,4})\s*(?:x|×|por)\s*(\d{1,4})(?:\s*(?:px|pixeles|pixels|pixel))?/, (m) => { o.ancho = +m[1]; o.alto = +m[2]; });
  take(/(\d{1,4})\s*(?:px|pixeles|pixels|pixel)\b/, (m) => { o.px = +m[1]; });
  take(new RegExp(`\\b${WORDNUM}\\s*(?:dirr?ec+iones|directions|vistas)\\b`), (m) => { o.direcciones = val(m[1]) > 4 ? 8 : 4; }); take(/\b([48])\s*d\b/, (m) => { o.direcciones = +m[1]; });
  take(new RegExp(`\\b${WORDNUM}\\s*(?:versiones|variaciones|variantes|alternativas|opciones|versions|variations|variants|options)(?:\\s+(?:de|of))?\\b`), (m) => { o.variaciones = Math.max(1, Math.min(8, Math.round(val(m[1])))); });
  take(/\b(\d{1,2})\s*(?:fotogramas?|frames?)\b/, (m) => { o.fotogramas = +m[1]; }); take(/\b(\d{1,3})\s*(?:colores|colors)\b/, (m) => { o.colores = +m[1]; }); take(/\b(\d{1,2})\s*fps\b/, (m) => { o.ms = Math.round(1000 / Math.max(1, +m[1])); });
  take(/\b(\d{1,2}):(\d{2})\b/, (m) => { o.segundos = +m[1] * 60 + +m[2]; });
  take(/\b(?:un\s+)?minuto y medio\b/, () => { o.segundos = 90; }); take(new RegExp(`\\b${WORDNUM}\\s*(?:minutos?|minutes?|min)\\b(\\s+y\\s+medio)?`), (m) => { o.segundos = val(m[1]) * 60 + (m[2] ? 30 : 0); }); take(new RegExp(`\\b${WORDNUM}\\s*(?:segundos?|segs?|seconds?|secs?|s)\\b`), (m) => { o.segundos = (o.segundos >= 60 ? o.segundos : 0) + val(m[1]); });
  take(/\b(\d{2,3})\s*(?:bpm|ppm|pulsos|golpes por minuto)\b/, (m) => { o.bpm = +m[1]; }); take(/\b(?:semilla|seed)\s*:?\s*(\d+)/, (m) => { o.semilla = +m[1]; });
  take(/\ben (do|re|mi|fa|sol|la|si)(\s+sostenido|\s+bemol|#|b)?\s+(mayor|menor)\b/, (m) => { o.tono = (LETTERS[m[1]] + (/sost|#/.test(m[2] || '') ? 1 : m[2] ? 11 : 0)) % 12; o.modo = m[3]; }); take(/\bin (?:the key of )?([a-g])(\s*sharp|\s*flat|#|b)?\s+(major|minor)\b/, (m) => { o.tono = (LETTERS[m[1]] + (/sharp|#/.test(m[2] || '') ? 1 : m[2] ? 11 : 0)) % 12; o.modo = m[3] === 'major' ? 'mayor' : 'menor'; });
  take(/\b3\/4\b/, () => { o.vista = 'trescuartos'; });
  return [t, o];
}
// «… llamado Fuego», «titulado "La espada"»
function naming(text) {
  const m = /(?:^|\s|,)(?:que se llam[ea]|se llama(?:r[aá])?|llamad[oa]s?|titulad[oa]|con (?:el )?nombre(?: de)?|de nombre|named|called|titled)\s*:?\s+(?:"([^"]{1,60})"|«([^»]{1,60})»|“([^”]{1,60})”|'([^']{1,60})'|([\p{L}\d][\p{L}\d'-]*(?:\s+(?:de|del|la|el|los|las|the|of|y)\s+[\p{Lu}\d][\p{L}\d'-]*|\s+\p{Lu}[\p{L}\d'-]*){0,4}))/iu.exec(text);
  if (!m) return [text, null]; if (m[5]) { // «se llama Toby y es negro»: el nombre acaba donde acaban las mayúsculas
    const w = m[5].trim().split(/\s+/), alta = (x) => /^[\p{Lu}\d]/u.test(x || ''); let k = 1; while (k < w.length) { if (/^(de|del|la|el|los|las|the|of)$/i.test(w[k]) && w[k + 1]) k += /^(la|el|los|las)$/i.test(w[k + 1]) && w[k + 2] ? 3 : 2; else if (w[k] === 'y' && alta(w[k + 1])) k += 2; else if (alta(w[k])) k++; else break; } if (k < w.length) { const nombre = w.slice(0, k).join(' '), fin = m.index + m[0].lastIndexOf(m[5]) + m[5].split(/\s+/).slice(0, k).join(' ').length; return [text.slice(0, m.index) + ' , ' + text.slice(fin), nombre]; } }
  const name = (m[1] || m[2] || m[3] || m[4] || m[5]).trim(); return [text.slice(0, m.index) + ' , ' + text.slice(m.index + m[0].length), name];
}

// «… que diga "¡Hola!"», «con el texto Feliz día»: letras de verdad sobre el dibujo
const SAYS = /(?:^|\s|,)(?:(?:y )?que (?:diga|ponga|dice|pone)|diciendo|(?:con|ponle|p[oó]n|a[nñ][aá]dele|a[nñ]ade|escr[ií]bele|escribe) (?:el |un |la |una )?(?:texto|r[oó]tulo|letrero|mensaje|bocadillo|frase|palabra|t[ií]tulo)(?: (?:de|que (?:diga|ponga|dice|pone)))?|(?:that says|saying|with (?:the |a )?(?:text|caption|title)))\s*:?\s+(?:"([^"]{1,80})"|«([^»]{1,80})»|“([^”]{1,80})”|'([^']{1,80})'|([¡¿][^!?]{1,80}[!?]+|.{1,60}?(?=,|\.$|$| (?:en|sobre|con|estilo|al|de noche|in the|on a|at) )))/iu;
const UNSAY = /^\s*(?:quita|qu[ií]tale|borra|sin|elimina)\b.{0,6}\b(?:texto|r[oó]tulo|letrero|bocadillo|letras?|t[ií]tulo)\b/iu;
function lettering(text) {
  if (UNSAY.test(text)) return [text.replace(/\b(?:el |las? |los )?(?:texto|r[oó]tulo|letrero|bocadillo|letras?|t[ií]tulo)\b/iu, ' '), ''];
  const m = SAYS.exec(text); if (!m) return [text, null];
  const t = (m[1] || m[2] || m[3] || m[4] || m[5] || '').trim(); return t ? [text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length), t] : [text, null];
}

// ---------------------------------------------------------------- audio

const STRONG_MUSIC = new Set(['lofi', 'lo-fi', 'synthwave', 'retrowave', 'techno', 'tecno', 'salsa', 'reggae', 'reggaeton', 'regueton', 'jazz', 'blues', 'trap', 'hip', 'rap', 'funk', 'chiptune', 'dnb', 'bossa', 'cumbia', 'bachata', 'merengue', 'vals', 'nana', 'villancico', 'villancicos', 'balada', 'fanfarria', 'ambient', 'polka', 'dembow', 'edm', 'trance', 'waltz', 'lullaby', 'orquesta', 'orquestal', 'sinfonia', 'rockera', 'mambo', 'rumba', 'outrun']);
const AUDIO = ['music', 'moodmusic', 'instrument', 'kind', 'length', 'loop', 'tempo', 'nodrums', 'mode', 'random', 'again', 'hour', 'link'];

function readMusic(toks, nums, base = null, raw = '') {
  const o = base ? { ...base.musica } : {}, votes = new Map(); let title = null, changes = 0;
  for (let i = 0; i < toks.length;) {
    if (toks[i].sep) { i++; continue; } const m = longest(toks, i, AUDIO); if (!m) { i++; continue; } const y = m.types, raw = toks.slice(i, i + m.n).map((t) => t.w).join(' '), before = toks[i - 1]?.w, first = i; i += m.n;
    const instrumental = y.instrument && (/^(con|de|para|y|solo|with|tocad[oa]|for|por)$/.test(before || '') || !y.music || /(^| )(solo|tocad[oa])( |$)/.test(toks.slice(Math.max(0, first - 3), first).map((t) => t.w).join(' ')));
    if (y.nodrums) { o.bateria = false; changes++; } else if (y.loop) { o.bucle = true; changes++; }
    else if (instrumental) { if (base || !o.instrumento) o.instrumento = y.instrument; changes++; if (y.music && !votes.size && !base) votes.set(y.music, 0.6); }
    else if (y.tempo && !/^(animada)/.test(raw)) { if (base) o.bpm = Math.round((o.bpm || base.musica?.bpmReal || 110) * (y.tempo === 'rapido' ? 1.15 : 0.87)); else o.ritmo = y.tempo; changes++; }
    else if (y.length) { if (base) o.segundos = Math.max(8, Math.min(240, (o.segundos || 40) * (y.length === 'larga' ? 1.6 : 0.6))); else o.segundos ||= y.length === 'larga' ? 90 : 18; changes++; }
    else if (y.moodmusic) { o.animo = y.moodmusic; changes++; if (y.music) votes.set(y.music, (votes.get(y.music) || 0) + 0.5); }
    else if (y.mode && /^(en|in|modo|tono)$/.test(before || '')) { o.modo = y.mode; changes++; }
    else if (y.music) { votes.set(y.music, (votes.get(y.music) || 0) + (STRONG_MUSIC.has(raw.split(' ')[0]) || y.music === raw ? 3 : 1) + m.n * 0.2 - votes.size * 0.05); changes++; }
    else if (y.kind === 'musica') title = raw;
  }
  const best = [...votes].sort((a, b) => b[1] - a[1])[0]; if (best) o.estilo = best[0];
  if (nums.segundos) { o.segundos = Math.max(4, Math.min(300, nums.segundos)); changes++; } if (nums.bpm) { o.bpm = Math.max(40, Math.min(220, nums.bpm)); changes++; } if (nums.tono !== undefined) { o.tono = nums.tono; o.modo = nums.modo; changes++; }
  if (!o.estilo) o.estilo = o.animo === 'triste' ? 'piano' : o.animo === 'tranquila' ? 'ambiental' : o.animo === 'intensa' ? 'jefe' : o.animo === 'oscura' ? 'misterio' : { piano: 'piano', koto: 'japonesa', distorsion: 'rock', nylon: 'granja', guitarra: 'granja', cajita: 'nana', organo: 'terror', acordeon: 'circo', arpa: 'fantasia', cuerdas: 'epica', metales: 'epica', coro: 'epica', solista: 'synthwave', pulso25: 'chiptune' }[o.instrumento] || 'aventura';
  const dicho = toks.map((t) => t.w).join(' '), fondo = [['tormenta', /\b(tormenta|truenos)\b/], ['lluvia', /\blluvia\b/], ['olas', /\b(olas|mar)\b/], ['viento', /\bviento\b/], ['fuego', /\b(hoguera|chimenea|fuego)\b/]].find(([, re]) => re.test(dicho) && /\b(de fondo|al fondo|detras|sonido de|sonidos de|ruido de|con (la |las |el )?(lluvia|olas|viento|tormenta|fuego|hoguera))\b/.test(dicho))?.[0]; if (fondo) { o.ambiente = fondo; changes++; } if (/\b(bateria|tambores|percusion|bombo) (muy )?(fuerte|potente|contundente|a tope|pesad[oa])\b/.test(dicho)) { o.bateria = 'fuerte'; changes++; }
  if (/\b(voz|voces|cantad[ao]s?|cantando|cantar|canta|cante|canten|cantan|cantes|a coro|con coro|coros?|vocaliz\w*|vocal(es)?)\b/.test(raw + ' ' + dicho)) { o.voz = true; changes++; }
  if (/\b(con letra|con la letra|con su letra|con palabras|que (cante|diga|tenga) (la )?letra)\b/.test(raw + ' ' + dicho)) { o.letra = true; o.voz = true; changes++; }
  if (/^himno/.test(title || '') && !best) o.estilo = 'epica'; return { musica: o, changes, votes: votes.size };
}
function readEffect(toks) {
  let id = null, score = -1, tone = null, len = null;
  for (let i = 0; i < toks.length;) { if (toks[i].sep) { i++; continue; } const m = longest(toks, i, ['sfx', 'kind', 'tone', 'length', 'size']); if (!m) { i++; continue; } i += m.n; if (m.types.tone) tone = m.types.tone; if (m.types.length) len = m.types.length; if (m.types.size && !m.types.sfx) tone ||= m.types.size < 1 ? 'agudo' : 'grave'; if (m.types.sfx) { const v = m.n * 2 + (m.types.kind ? -3 : 0) - (score < 0 ? 0 : 0.4); if (v > score) { score = v; id = m.types.sfx; } } }
  return { id, ...(tone ? { tono: tone === 'grave' ? 0.72 : 1.38 } : {}), ...(len ? { largo: len === 'larga' ? 1.6 : 0.65 } : {}) };
}

// ---------------------------------------------------------------- de la frase al plan

const EDIT = /^(en |con |sin |del? |al? |sobre |bajo |montad[oa] |subid[oa] |sentad[oa] |sosteniendo |llevando |mirando |vestid[oa] |disfrazad[oa] |que |mucho |muy |algo mas |por |at |in |on |with |without |under |and |but |holding |wearing |riding |looking |facing |y |pero |ahora|y ahora|hazl[oa]s?\b|haz que|ponl[ea]s?\b|ponlo|quita|cambia|cambial[oea]|agrega|anade|añade|sumale|sin |con |mas |menos |que (sea|este|tenga|camine|corra|salte|vuele|baile|nade|ataque|gire|lleve|parezca)|en (3d|pixel|oleo|acuarela|vertical|horizontal|bucle|comic|blanco)|de (noche|dia|lado|frente|espaldas|perfil|color)\b|al (atardecer|amanecer)|otra vez|otra version|otra|otro$|igual|lo mismo|mejor |convierte|conviert|transforma|pasal[oa]|pasa a|giral[oa]|dale |vistel[oa]|pintal[oa]|now |make it|make him|make her|make them|add |remove |change |turn |instead|but |same |more |less |without |bigger|smaller)/;
const CREATE = /^(por favor |please |oye |igui |hola )?(haz|hazme|crea|creame|genera|generame|dibuja|dibujame|quiero|quisiera|necesito|dame|diseña|modela|esculpe|compon|componme|create|generate|draw|i want|give me) (me )?(un|una|unos|unas|dos|tres|cuatro|cinco|el|la|musica|\d|a|an|the|some)\b/;

// «Miniclaude, dibuja un gato»: el nombre del principio es para llamar, no algo que dibujar
const CALL = /^(?:(?:oye|hola|hey|hi|ey|venga|vale)[,!]? )?(?:igui|mini ?claude|claude)[,:;!.…-]* (?=(?:y |por favor,? |please |me |ahora |te )?(?:haz|haces|hagas|hacer|crea|genera|dibuja|pinta|modela|esculpe|compon|toca|suena|quier|quisiera|necesito|dame|pued|podri|pon|quita|cambia|aprende|recuerda|memoriza|ensena|prepara|imagina|inventa|retoca|anade|agrega|repite|otra|gracias|que |como |quien |make|create|generate|draw|paint|please|can |could |give|i want|learn|compose|add |remove |change ))/;

// «Pinta un cuadro de un lago»: ni el pincel ni el marco salen en el dibujo; lo que se pide es una imagen pintada
const PAINT = /^((?:por favor,? |oye,? )?)(?:pinta|píntame|pintame|pintar)\s+/i, PICTURE = /(^|\s)(?:un |una |el |la |otro |otra )?(?:cuadro|pintura|lienzo)\s+(?=(?:de|del|con|sobre|donde|al|a la|estilo|en (?:acuarela|óleo|oleo|tinta|pixel|píxel|comic|cómic|blanco))\s)/i, NAMED_STYLE = /\b(acuarela|comic|cómic|pixel|píxel|render|3d|boceto|lápiz|lapiz|tinta|manga|óleo|oleo)\b/i;
const painting = (s) => s.replace(PAINT, '$1').replace(/\bpintad[oa]s?\s+(?=de\s)/gi, '').replace(PICTURE, NAMED_STYLE.test(s) ? '$1imagen ' : '$1imagen al óleo ').trim();
const SCENERY = /\b(paisaje|paisajes|panorama|landscape|scenery|fondo de pantalla|fondo de escritorio|wallpaper)\b/, OUTDOORS = ['pradera', 'bosque', 'otono', 'playa', 'montana', 'lago', 'rio', 'pueblo', 'japon', 'desierto', 'nieve', 'mar', 'isla', 'volcan', 'cielo'].filter((id) => PLACES[id]);

function talk(low, prev) {
  const say = (texto, extra) => ({ tipo: 'charla', texto, ...extra }), n = catalog.size, pick = (a) => a[Math.floor((low.length * 7 + n) % a.length)];
  if (/\b(que sabes hacer|que puedes hacer|que haces|ayuda|help|como funcionas?|what can you do|instrucciones|como te uso)\b/.test(low)) return say(`Sé esculpir ${n} cosas y combinarlas como quieras. Pídeme pixel art («un gato mago saltando»), modelos 3D («un dragón de cristal en 3D»), imágenes («un faro al atardecer, al óleo»), música («una canción lofi de un minuto») o efectos («sonido de láser»). Después puedes retocar: «ahora azul», «ponle una corona», «en 3D». Las personas y las criaturas las hago desde cero: «un niño con el pelo azul de punta y camiseta de rayas», «un monstruo peludo con tres ojos». Y si prefieres ir poco a poco, pulsa «Paso a paso».`, { ayuda: true });
  if (/\b(quien eres|que eres|como te llamas|cual es tu nombre|quien es (igui|mini ?claude|tu mascota)|que es (igui|mini ?claude)|who is (igui|mini ?claude)|who are you|what are you|what is your name)\b/.test(low)) return say('Soy Miniclaude, el bichito naranja que lleva el taller de Igui, y vivo en tu ordenador. Aquí no hay una red neuronal enorme: es un taller hecho a mano. Esculpo cada figura con piezas y luego la pinto en píxeles, la giro en 3D o la meto en una escena. La música también la compongo yo, nota a nota. Todo pasa aquí, sin internet.');
  if (/^(muchas |mil )?(gracias|thanks|thank you)\b/.test(low)) return say(pick(['¡A ti! ¿Seguimos creando?', '¡De nada! Me chifla pintar.', '¡Un placer! Tengo los pinceles calientes.']));
  if (/\b(eres (genial|la mejor|increible|una crack|muy buena)|buen trabajo|bien hecho|te quiero|me encanta|good job|i love it|well done)\b/.test(low) && !prev?.pendiente) return say(pick(['¡Me he puesto todavía más naranja! Gracias.', '¡Ay, qué alegría! ¿Hacemos otra?', '¡Gracias! Lo he hecho con mucho mimo.']));
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|hello|hi|que tal|como estas|saludos)\b[\s!.,?¿¡a-z]{0,24}$/.test(low)) return say(pick(['¡Hola! Soy Miniclaude. ¿Qué creamos hoy?', '¡Hola, hola! Dime una idea y la convierto en píxeles, en 3D o en música.', '¡Buenas! El taller está abierto. ¿Qué te apetece?']));
  if (/\b(que conoces|que conceptos|catalogo|lista de|what do you know)\b/.test(low)) return say(`Conozco ${n} conceptos: ${Object.entries(CATEGORIES).map(([id, name]) => [name, list(id).length]).filter(([, q]) => q).map(([name, q]) => `${name.toLowerCase()} (${q})`).join(', ')}. Mira el catálogo para verlos todos.`, { catalogo: true });
  return null;
}
// ¿Hay en la frase algo que dibujar, sonar o cambiar? Si no, solo está hablando
const orders = (s) => { const t = tokenize(s.replace(/\b(te quiero|te amo|buenos dias|buen dia|buenas tardes|buenas noches|good (morning|night|evening))\b/g, ' ')); return t.some((x, i) => !x.sep && longest(t, i, ['concept', 'kind', 'music', 'sfx', 'place', 'hour', 'weather', 'color', 'anim', 'material', 'verb', 'random'])); };


// Como se escribe con prisa: «qiero un dragon k escupa fuego»
const PRISA = { __proto__: null, mostro: 'monstruo', mostruo: 'monstruo', moustruo: 'monstruo', mounstro: 'monstruo', mounstruo: 'monstruo', k: 'que', q: 'que', ke: 'que', qe: 'que', xq: 'porque', pq: 'porque', x: 'por', xfa: 'por favor', xfavor: 'por favor', porfa: 'por favor', porfis: 'por favor', plis: 'por favor', qiero: 'quiero', kiero: 'quiero', quero: 'quiero', kero: 'quiero', aser: 'hacer', ase: 'hace', asme: 'hazme', azme: 'hazme', hasme: 'hazme', az: 'haz', aora: 'ahora', haora: 'ahora', camcion: 'canción', cansion: 'canción', kancion: 'canción', emocinate: 'emocionante', emosionante: 'emocionante', mui: 'muy', muxo: 'mucho', muxa: 'mucha', cn: 'con', dl: 'del', bn: 'bien', tb: 'también', tmb: 'también', dibuje: 'dibujo' };
const deprisa = (s) => s.replace(/[\p{L}]+/gu, (w, i) => (w.length === 1 && w !== w.toLowerCase() ? w : i && w === 'x' && /\d\s*$/.test(s.slice(0, i)) ? w : w.toLowerCase() === 'camcion' && (/\b(un|el|mi|otro|del|dos)\s+$/i.test(s.slice(0, i)) || /^\s+(roj|amarill|negr|blanc|gigant|grande|de (bomber|juguet|basura|carga|helad))/i.test(s.slice(i + w.length))) ? 'camión' : PRISA[w.toLowerCase()] || w)).replace(/(?:,? (?:y|con))? (estrellas|lunares|rayas|cuadros|manchas) en (?:la|el|su) (t[uú]nica|camiseta|camisa|vestido|falda|capa|jersey|ropa|piel)(?![\p{L}])/giu, ', $2 de $1');
// Personajes con dueño: no se confunden con otra palabra, y no se copian
const AJENOS = new Set('minion minions spiderman pikachu pokemon mario luigi bros sonic batman superman goku naruto luffy elsa shrek bluey peppa patrulla mickey minnie disney marvel hulk ironman deadpool barbie hello kitty kirby zelda link among fortnite roblox minecraft creeper steve herobrine bob esponja patricio homer bart simpson doraemon shinchan yoda vader grogu harry potter hogwarts gollum frodo sully wazowski woody buzz lightyear nemo dory simba stitch olaf totoro sailor messi ronaldo cristiano shakira rosalia'.split(' '));

/**
 * Entiende una frase. `previo` es el plan anterior, para poder retocarlo.
 * Devuelve { tipo, …, titulo, resumen, avisos, desconocidas, corregidas }
 */
export function understand(text, { previo = null } = {}) {
  let original = String(text ?? '').normalize('NFC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1200).replace(/(^|[^\p{L}])pap(á|a(?=s?$|s?[^\p{L}]))(s?)(?![\p{L}])(?!\s+(?:noel|pitufo))/giu, (t, a, v, s, at, all) => (v === 'á' || v === 'Á' || /\b(mis?|tus?|sus?|nuestros?)$/i.test(all.slice(0, at + a.length).trim()) ? `${a}padre${s}` : t)).replace(/\b(cogid|agarrad|tomad|cog)[a-z]* de (la mano|las manos)\b|\bholding hands\b/gi, 'juntos'); const start = /^[¡¿!?\s]*/.exec(original)[0].length, call = CALL.exec(plain(original.slice(start))); if (call) original = original.slice(start + call[0].length).trim();
  const low = plain(original).replace(/^[¡¿!?\s]+/, '');
  if (!low) return { tipo: 'charla', texto: 'Escríbeme una idea y me pongo a ello.' };

  // Hablarle no es encargarle nada: «hola, Miniclaude», «¿quién eres?» (se mira antes de corregir la ortografía)
  const bare = low.replace(/\b(igui|mini ?claude|claude)\b/g, ' ').replace(/[^a-zñ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), chat = talk(low, previo) || (bare !== low ? talk(bare, previo) : null); if (chat && !orders(bare)) return chat;
  original = deprisa(original);
  // «la letra A», «el número 7», «la palabra HOLA»: las letras son la figura
  const suelta = /^(?:(?:haz|hazme|dibuja|dibújame|crea|créame|quiero|dame|pon)\s+)?(?:una?\s+|la\s+|el\s+|the\s+|a\s+)?(?:letras?|n[uú]meros?|palabra|letter|number|word)\s+["«“']?([\p{L}\d][\p{L}\d!¡?¿ ]{0,11}?)["»”']?(?=$|\s*[.,]|\s+(?:en|de|con|in|with)\s)/iu.exec(original), palabra = suelta && !previo ? suelta[1].trim() : null; if (palabra) original = `cartel con letras ${original.slice(suelta[0].length)}`.trim();
  let [rest, name] = naming(painting(original)), nums, label; [rest, label] = lettering(rest); if (palabra) label = palabra; const claro = isEnglish(tokenize(rest)) ? { texto: rest, extra: {} } : aclara(rest), hablado = rest; [rest, nums] = measures(claro.texto);

  // ---- ortografía: lo desconocido se acerca a lo conocido
  const { singles } = lexicon(), toks = unglue(tokenize(rest)), corregidas = [], desconocidas = [];
  for (const t of toks) if (!t.sep && /^[a-zñ]/.test(t.w) && t.w.length > 2 && !knows(t.w) && numberOf(t.w) === undefined) { const c = AJENOS.has(t.w) ? null : closest(t.w, singles); if (c && !(c.distance >= 2 && c.text[0] !== t.w[0])) { corregidas.push({ de: t.w, a: c.text }); t.w = c.text; } else desconocidas.push(t.w); }

  // ---- ¿audio o imagen?
  const dentro = new Set(); toks.forEach((t, i) => { const m = t.sep ? null : longest(toks, i, ['concept']); if (m && m.n > 1) for (let k = i; k < i + m.n; k++) dentro.add(k); }); // «caja de música» y «salsa de soja» son cosas, no canciones
  const spots = []; for (let i = 0; i < toks.length;) { if (dentro.has(i)) { i++; continue; } const m = toks[i].sep ? null : longest(toks, i, ['kind', 'verb']); if (m) { spots.push({ i, n: m.n, kind: m.types.verb ? null : m.types.kind, raw: toks.slice(i, i + m.n).map((t) => t.w).join(' ') }); i += m.n; } else i++; }
  const lead = toks.findIndex((t) => !t.sep && !/^(una?|el|la|oye|igui|por|favor|hazme|haz|crea|creame|quiero|dame|genera|necesito|algo|de|make|me|a|some|create|please|the)$/.test(t.w));
  const audio = spots.find((s) => (s.kind === 'musica' && (!/^(toca|track|beat|compone|instrumental|tema (para|de|del)|composicion)$/.test(s.raw) || s.i <= lead)) || (s.kind === 'efecto' && !/^(fx|suena)$/.test(s.raw))), seen = spots.filter((s) => !['musica', 'efecto'].includes(s.kind) && s.kind);
  const pack = spots.find((s) => s.kind === 'pack'), mentions = new Set(), had = new Set(allItems(previo?.sujetos || []).map((s) => s.id)); toks.forEach((t, i) => { const m = t.sep ? null : longest(toks, i, ['concept']); if (m) mentions.add(m.types.concept); });
  const quien = previo?.sujetos?.[0], aspecto = () => { const k = quien && kindOf(quien.id), i = toks.findIndex((t) => !t.sep); return !!k && i >= 0 && !!readLook(toks, i, k, { english: isEnglish(toks), near: true }); }; // «camiseta roja»: es para el niño de antes
  // ¿Es un retoque de lo anterior o un encargo nuevo?
  const anew = CREATE.test(low) || (/^(un|una|unos|unas|dos|tres|cuatro|cinco|otro|otra|a|an|two|three|another)\s/.test(low) && !/^otr[oa]s? (vez|version|variacion|distint|igual|parecid)/.test(low)), editing = previo && !anew && (EDIT.test(low) || !mentions.size || (/^(el|la|los|las|su|sus|the|his|her|its)\s/.test(low) && [...mentions].some((id) => had.has(id))) || aspecto());
  const newThing = /^(ahora |y |pero |now |and )?(un|una|unos|unas|dos|tres|a|an)\s/.test(low) && mentions.size;
  const extra = { ...(corregidas.length ? { corregidas } : {}), ...(name ? { nombre: name } : {}), ...(label !== null ? { rotulo: label } : {}), ...(nums.semilla !== undefined ? { semilla: nums.semilla } : {}), ...(nums.variaciones > 1 ? { variaciones: nums.variaciones } : {}) }, texto = original;

  const wantsVisual = seen.length && !(audio && audio.i < seen[0].i);
  if (audio && !pack && !wantsVisual) {
    if (audio.kind === 'efecto') { const e = readEffect(toks); if (claro.extra.despacio && e.id) e.largo ||= 1.6; if (e.id) return finish({ tipo: 'efecto', efecto: e, texto, ...extra }, desconocidas); return doubt(texto, toks, desconocidas, 'efecto'); }
    const { musica } = readMusic(toks, nums, editing && previo?.tipo === 'musica' ? previo : null, low); return finish({ tipo: 'musica', musica, texto, ...extra }, desconocidas);
  }
  if (editing && previo.tipo === 'musica' && !newThing) {
    const r = readMusic(toks, nums, previo, low), again = /\b(otra|otro|distint|diferente|variacion|version|again|another)/.test(low);
    if (r.changes || again) { const { titulo: _t, resumen: _r, avisos: _a, corregidas: _c, desconocidas: _d, ...old } = previo; return finish({ ...old, musica: r.musica, ...(again ? { semilla: (previo.semilla ?? 1) + 1 } : {}), texto, ...extra, retoque: true }, desconocidas); }
  }
  if (!pack && !seen.length) {
    const strong = toks.some((t, i) => STRONG_MUSIC.has(t.w) && !dentro.has(i) && !(t.w === 'rap' && i)), rock = !previo && /^(?:(?:hard|punk|indie|pop) rock|(?:heavy|death|thrash) metal|metal|rock)(?: (?:y |muy |bien |mas )?(?:triste|alegre|relajante|suave|lento|rapido|tranquilo|duro|pesado|clasico|instrumental|intenso|epico|oscuro|and roll|progresivo|psicodelico|alternativo))*$/.test(toks.map((t) => t.w).join(' ')) || !isEnglish(toks) && toks.some((t, i) => /^(rock|metal|disco|house|piano)$/.test(t.w) && !dentro.has(i) && i <= lead + 1 && !/^(una?|el|la|de|del)$/.test(toks[i - 1]?.w || '')) && /\b(rock|metal|disco|house|piano)\b.*\b(triste|alegre|relajante|suave|años|lent[oa]|rapid[oa]|tranquil[oa]|duro|pesado|clasic[oa]|instrumental)\b/.test(low);
    const notes = nums.bpm || nums.tono !== undefined || toks.some((t, i) => !t.sep && longest(toks, i, ['nodrums']));
    if ((strong || rock || notes) && !(previo && previo.tipo !== 'musica' && editing)) { const { musica } = readMusic(toks, nums, undefined, low); return finish({ tipo: 'musica', musica, texto, ...extra }, desconocidas); }
  }
  if (editing && previo.tipo === 'efecto' && !newThing) { const e = readEffect(toks), again = /\b(otra|otro|distint|diferente|variacion|version|again|another|parecid)/.test(low); if (again && !e.id) return finish({ ...previo, semilla: (previo.semilla ?? 1) + 1, texto, retoque: true }, []); if (!e.id && (e.tono || e.largo)) return finish({ ...previo, efecto: { ...previo.efecto, ...e, id: previo.efecto.id }, texto, retoque: true }, []); }

  // ---- lo que se ve
  const explicit = seen.some((s) => s.kind === 'modelo') ? 'modelo' : seen.some((s) => s.kind === 'imagen') ? 'imagen' : seen.some((s) => s.kind === 'sprite') ? 'sprite' : null, visualBase = editing && ['sprite', 'modelo', 'imagen', 'pack'].includes(previo.tipo) ? previo : null;
  const swap = visualBase && /^(?:cambia|cambiale|sustituye|reemplaza|change|replace|swap)\s+(?:el |la |los |las |su |the |his |her )?(.+?)\s+(?:por|a|with|to|for|into)\s+(.+)$/.exec(low), parte = swap && quien && kindOf(quien.id) && readLook(tokenize(swap[1]), 0, kindOf(quien.id)); let v;
  if (parte) { const otra = tokenize(swap[2]), k = otra.findIndex((t) => !/^(un|una|unos|unas|el|la|los|las|otro|otra)$/.test(t.w)); v = readVisual(tokenize(readLook(otra, Math.max(0, k), kindOf(quien.id)) ? `con ${swap[2]}` : `con ${swap[1]} ${swap[2]}`), { base: visualBase, explicit }); } // «cambia el vestido a azul», «cambia la falda por unos vaqueros»
  else if (swap) v = replaceIn(visualBase, swap[1], swap[2]) || readVisual(toks, { base: visualBase, explicit }); else v = readVisual(toks, { base: visualBase, explicit });
  // «una camiseta que pone HOLA»: el texto es para la camiseta, no un rótulo de la imagen
  if (label && /(camiseta|playera|remera|polera|sudadera|camisa|jersey|chaqueta|vestido|shirt|hoodie|sweater)[^.,;]*(pone|ponga|dice|diga|says|say|letra|texto|palabra|«|")/.test(low)) { const s = v.sujetos.find((q) => kindOf(q.id) === 'persona'); if (s) { s.opciones = { ...(s.opciones || {}), pecho: 'texto', texto: label.toUpperCase().slice(0, 4) }; delete extra.rotulo; } }
  // «un cartel que ponga HOLA»: las letras van en el cartel
  if (label) { const s = v.sujetos.find((q) => ['cartel', 'letras', 'vallaPublicitaria', 'globoTexto'].includes(q.id)); if (s && extra.rotulo) { if (s.id === 'cartel') s.id = label.length > 5 ? 'vallaPublicitaria' : 'letras'; s.opciones = { ...(s.opciones || {}), texto: label.toUpperCase().slice(0, 14) }; delete extra.rotulo; } }
  remata(v, claro.extra);
  if (chat && !v.cambios && !(v.sujetos.length && !visualBase)) return chat;
  if (v.sorpresa && !v.sujetos.length && !v.entorno) Object.assign(v, surprise(original + (previo?.semilla ?? '') + Date.now(), explicit)); // aquí el azar es lo que se pide
  if (visualBase && (v.otra || /\b(otra|variacion|variante|distint[oa]|diferente|again|another)\b/.test(low)) && !v.cambios) extra.semilla = (previo.semilla ?? 1) + 1;
  if (!v.sujetos.length && !v.entorno && !desconocidas.length && SCENERY.test(low)) { v.entorno = new Rng(original + Date.now()).pick(OUTDOORS); v.cambios = (v.cambios || 0) + 1; } // «un paisaje», sin más: elige Igui
  if (!v.sujetos.length && !v.entorno && !(v.hora || v.clima)) { if (chat) return chat; return doubt(texto, toks, desconocidas, explicit || 'sprite'); }
  return finish(plan(v, nums, { texto, explicit, pack: !!pack, previo: visualBase, extra, seen: new Set(seen.map((s) => s.kind)), low }), desconocidas, v.ignoradas);
}

// «cambia el gato por un perro», «cambia el color a verde»
function replaceIn(base, from, to) {
  const a = readVisual(tokenize(from), {}), b = readVisual(tokenize(to), {}), out = { sujetos: structuredClone(base.sujetos || []), kinds: new Set(), ignoradas: [], cambios: 1 }, target = a.sujetos[0]?.id, put = b.sujetos[0];
  if (!put) { if (!b.colorSuelto && !b.entorno && !b.hora) return null; if (b.colorSuelto) { const w = target && allItems(out.sujetos).find((x) => x.id === target); const o = w || out.sujetos[0]; if (!o) return null; o.color = b.colorSuelto; delete o.color2; } return Object.assign(out, b.entorno ? { entorno: b.entorno } : {}, b.hora ? { hora: b.hora } : {}); }
  for (const s of out.sujetos) { if (s.id === target || !target) { const { llevar, sostener, sobre, cara, accion, tam, cantidad, azar } = s; for (const k of Object.keys(s)) delete s[k]; Object.assign(s, { llevar, sostener, sobre, cara, accion, tam, cantidad, azar }, put); for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k]; return out; } for (const k of ['llevar', 'sostener']) { const i = (s[k] || []).findIndex((w) => w.id === target); if (i >= 0) { s[k][i] = put; return out; } } if (s.sobre?.id === target) { s.sobre = put; return out; } }
  return null;
}
const allItems = (list2) => list2.flatMap((s) => [s, ...(s.llevar || []), ...(s.sostener || []), ...(s.sobre ? [s.sobre] : [])]);

function surprise(seed, kind) {
  const r = new Rng(String(seed)), beings = [...list('animal'), ...list('fantasia'), ...list('personaje')], c = r.pick(beings), jobs = ['mago', 'pirata', 'astronauta', 'vikingo', 'ninja', 'chef', 'caballero', 'rey', 'bruja', 'detective', 'dj', 'vaquero', 'hada', 'explorador'], s = { id: c.id };
  if (c.category !== 'personaje' && r.chance(0.8)) { const v = readVisual(tokenize(`${c.es[0]} ${get(r.pick(jobs)).es[0]}`)); if (v.sujetos[0]) Object.assign(s, v.sujetos[0]); } if (r.chance(0.35)) s.color = r.pick(['#e8479f', '#3cc7de', '#8a49b8', '#a8d543', '#f0852d', '#4a45b0']);
  if (r.chance(0.3)) s.sobre = { id: r.pick(['patineta', 'nube', 'dragon', 'cohete', 'escoba']) }; if (s.sobre?.id === s.id) delete s.sobre;
  return { sujetos: [s], cambios: 1, ...(kind !== 'modelo' && r.chance(0.55) ? { entorno: r.pick(Object.keys(PLACES)), hora: r.pick(Object.keys(HOURS)) } : r.chance(0.5) ? { anim: r.pick(['walk', 'dance', 'jump', 'idle']) } : {}) };
}

function plan(v, nums, { texto, explicit, pack, previo, extra, seen, low }) {
  const kinds = v.kinds, scene = v.entorno || v.hora || v.clima, only = kinds.has('sprite') && /\b(sprites?|spritesheet|sprite sheet|iconos?|avatar|emoji|emoticono|2d|jugable)\b/.test(low);
  let tipo = pack ? 'pack' : kinds.has('modelo') || kinds.has('diorama') || v.estiloModelo ? 'modelo' : kinds.has('imagen') && !v.fondo ? 'imagen' : v.estiloImagen || (v.formato && !only) || v.camara ? 'imagen' : scene && !only ? 'imagen' : only || nums.direcciones || (kinds.has('sprite') && !scene) ? 'sprite' : null;
  if (previo && !tipo) tipo = previo.tipo; tipo ||= v.estilo || v.vista || v.fondo === 'transparente' || nums.px || v.talla ? 'sprite' : 'imagen'; // sin decir nada más, un dibujo if (tipo === 'pack' && previo && !pack) tipo = 'pack';
  const { titulo: _t, resumen: _r, avisos: _a, corregidas: _c, desconocidas: _d, nombre: _n, texto: _x, tipo: _k, variaciones: _v, ...old } = previo || {}, p = { ...old, tipo, texto, sujetos: v.sujetos, ...extra }; if (previo) { p.retoque = true; if (previo.nombre) p.nombre ||= previo.nombre; }
  for (const k of ['entorno', 'hora', 'clima', 'formato', 'camara', 'estiloModelo', 'calidad', 'luna']) if (v[k]) p[k] = v[k];
  const animated = kinds.has('animado') || !!v.anim || !!nums.fotogramas; if (v.anim) p.anim = v.anim; else if (kinds.has('animado')) p.anim ||= 'idle'; if (/\b(quiet[oa]|estatic[oa]|sin animar|sin animacion|sin movimiento|still|static)\b/.test(low)) delete p.anim;
  if (nums.direcciones) p.direcciones = nums.direcciones; else if (/\b(todas las direcciones|vista cenital|top.?down)\b/.test(low) && tipo === 'sprite' && !v.vista) p.direcciones = 4; if (nums.fotogramas) p.fotogramas = nums.fotogramas; if (nums.ms) p.ms = nums.ms; if (nums.colores) p.colores = nums.colores;
  if (v.vista || nums.vista) p.vista = v.vista || nums.vista; if (v.fondo) p.fondo = v.fondo;
  // estilo según lo que se vaya a hacer
  if (tipo === 'imagen') { if (v.estiloImagen) p.estilo = v.estiloImagen; else if (v.estilo && IMAGE_STYLES[mapStyle(v.estilo)]) p.estilo = mapStyle(v.estilo); else if (kinds.has('sprite')) p.estilo = 'pixel'; if (p.estilo && !IMAGE_STYLES[p.estilo]) delete p.estilo; if (kinds.has('modelo')) p.estilo = 'render'; }
  else if (tipo === 'modelo') { if (v.estiloModelo) p.estilo = v.estiloModelo; if (p.estilo && !MODEL_STYLES[p.estilo]) delete p.estilo; if (kinds.has('diorama') || (scene && v.entorno)) p.diorama = true; }
  else { if (v.estilo) p.estilo = v.estilo; if (p.estilo && !SPRITE_STYLES[p.estilo]) delete p.estilo; if (tipo === 'sprite' && !scene && previo && previo.tipo === 'imagen') { delete p.entorno; delete p.hora; delete p.clima; } }
  delete p.estiloModelo; if (previo && previo.tipo !== tipo) { delete p.tamano; delete p.ancho; delete p.alto; if (tipo !== 'sprite') { delete p.direcciones; delete p.vista; delete p.fondo; } if (tipo !== 'imagen') { delete p.formato; delete p.camara; delete p.animada; } if (tipo !== 'modelo') { delete p.diorama; delete p.giro; } }
  // medidas
  if (nums.ancho) { p.ancho = nums.ancho; p.alto = nums.alto; delete p.tamano; } else if (nums.px) { p.tamano = nums.px; delete p.ancho; delete p.alto; }
  if (v.escala && tipo === 'sprite') { const s0 = p.tamano || p.ancho || 64; p.tamano = Math.max(16, Math.min(256, Math.round(s0 * v.escala))); delete p.ancho; delete p.alto; } if (v.talla && !p.tamano && tipo === 'sprite') p.tamano = v.talla < 1 ? 32 : 128; if (p.calidad && tipo === 'sprite' && !p.tamano && !p.ancho) p.tamano = p.calidad === 'baja' ? 32 : p.calidad === 'maxima' ? 192 : 128;
  if (tipo === 'imagen') { if (kinds.has('animado') || nums.fotogramas || (v.anim && !QUIETAS.has(v.anim) && !v.quieta && !p.entorno && !p.hora && !p.clima)) p.animada = true; if (!p.anim && /\b(quiet[oa]|estatic[oa]|sin (animar|animacion|movimiento)|still|static)\b/.test(low)) delete p.animada; p.estilo ||= estiloPara(p, low, kinds.has('imagen')); if (p.animada && (p.entorno || p.hora || p.clima || !p.sujetos.length) && !(v.estiloImagen || v.estilo)) p.estilo = 'pixel'; } // los paisajes solo se animan en pixel art
  if (kinds.has('animado') && tipo === 'modelo') p.giro = true;
  if (tipo === 'imagen' && extra.nombre && !p.rotulo && /\b(poster|cartel|portada|postal|tarjeta|cover)\b/.test(low)) p.rotulo = extra.nombre; if (!p.rotulo) delete p.rotulo;
  if (tipo === 'imagen' && p.entorno && p.sujetos.length) { const i = p.sujetos.findIndex((q) => q.id === 'luciernaga' && q.cantidad > 1 && !q.llevar && !q.sostener && !q.accion && !q.tam); if (i >= 0) { p.vida = 'luciernagas'; p.sujetos.splice(i, 1); p.hora ||= 'noche'; } }
  // La impresora imprime la figura que venga detrás: se posa en su cama, no va como figura aparte
  if (p.sujetos && p.sujetos.length > 1 && p.sujetos[0].id === 'impresora3d' && !p.sujetos[0].sostener && !p.sujetos[0].llevar) { p.sujetos[0].sostener = [p.sujetos[1]]; p.sujetos = [p.sujetos[0]]; }
  if (p.variaciones > 1) p.variaciones = Math.min(tipo === 'sprite' ? 8 : 4, p.variaciones); if (!p.sujetos.length) delete p.sujetos; return p;
}
/** El acabado de una imagen cuando nadie lo dice: Igui va cambiando, y la misma frase da siempre el mismo */
export function estiloPara(p, texto = '', imagen = false) {
  if (/\b(dibuj\w*|draw\w*)\b/.test(texto)) return 'dibujo'; const r = new Rng(`acabado:${texto}`), sola = p.sujetos?.length && !p.entorno && !p.hora && !p.clima && !p.camara;
  if (sola) return p.animada ? r.weighted([['dibujo', 8], ['comic', 2], ['acuarela', 1]]) : r.weighted([['dibujo', 10], ['acuarela', 3], ['comic', 3], ['render', 3], ['lapiz', 1]]);
  if (p.animada) return 'pixel'; return r.weighted([['render', 5], ['acuarela', 4], ['dibujo', 4], ['oleo', 3], ['comic', 2], ...(imagen ? [] : [['pixel', 2]])]);
}
const mapStyle = (s) => ({ pico: 'retro', bits8: 'retro', bits16: 'pixel' }[s] || s);

// ---------------------------------------------------------------- respuestas

/** Una palabra con sus tildes, como la escribió la persona */
const comoLoDijo = (texto, w) => (String(texto || '').match(/[\p{L}\d]+/gu) || []).find((x) => plain(x) === w)?.toLowerCase() || w;

function doubt(texto, toks, unknown, kind) {
  const names = [...catalog.values()].flatMap((c) => c.es.map((n) => [plain(n), n])), near = []; for (const w of unknown.length ? unknown : toks.filter((t) => !t.sep && t.w.length > 3).map((t) => t.w)) { const c = closest(w, names, { loose: true }); if (c && c.distance <= Math.max(1, Math.floor(w.length / 4)) + 0.5 && !near.includes(c.value)) near.push(c.value); }
  const what = unknown.length ? `No conozco ${listText(unknown.slice(0, 4).map((w) => `«${comoLoDijo(texto, w)}»`), 'ni')}` : kind === 'efecto' ? 'No sé qué sonido es ese' : 'No me queda claro qué quieres que haga';
  return { tipo: 'duda', texto, desconocidas: unknown, sugerencias: near.slice(0, 4), respuesta: `${what}.${near.length ? ` ¿Quizá ${listText(near.slice(0, 3).map((n) => `«${n}»`), 'o')}?` : ''} ${kind === 'efecto' ? `Puedo hacer, por ejemplo: ${Object.values(SFX_NAMES).slice(0, 6).join(', ')}…` : 'Dímelo con otras palabras, o pulsa «Paso a paso» y lo vamos haciendo juntos.'}` };
}

const SHOW = [['#ffd23f', 'amarillo', 'amarilla'], ['#f2a53d', 'naranja', 'naranja'], ['#f4bd33', 'amarillo', 'amarilla'], ['#d63f34', 'rojo', 'roja'], ['#f0852d', 'naranja', 'naranja'], ['#f7cb45', 'amarillo', 'amarilla'], ['#46a85a', 'verde', 'verde'], ['#2db7ac', 'turquesa', 'turquesa'], ['#3a74d4', 'azul', 'azul'], ['#7cc6ef', 'celeste', 'celeste'], ['#8a49b8', 'morado', 'morada'], ['#f28cb0', 'rosa', 'rosa'], ['#8a5a3d', 'marrón', 'marrón'], ['#f3f0ea', 'blanco', 'blanca'], ['#8d93a0', 'gris', 'gris'], ['#2d2936', 'negro', 'negra'], ['#e9b13c', 'dorado', 'dorada'], ['#c2cbd6', 'plateado', 'plateada'], ['#e2caa2', 'beige', 'beige'], ['#a8d543', 'lima', 'lima'], ['#243f78', 'azul marino', 'azul marino'], ['#d13f9c', 'magenta', 'magenta'], ['#c4eac4', 'verde claro', 'verde claro'], ['#c4e2f6', 'celeste', 'celeste'], ['#f9cfdc', 'rosa claro', 'rosa claro'], ['#fbe9b0', 'crema', 'crema'], ['#dccbf2', 'lila', 'lila']];
const lab = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const colorName = (hex, f = false) => { if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return ''; const [r, g, b] = lab(hex); let best = SHOW[0], d = Infinity; for (const c of SHOW) { const [x, y, z] = lab(c[0]), e = 0.5 * (r - x) ** 2 + (g - y) ** 2 + 0.6 * (b - z) ** 2; if (e < d) { d = e; best = c; } } return best[f ? 2 : 1]; };
const MATERIAL_TEXT = { metal: 'metal', galaxia: 'galaxia', neon: 'neón', plastico: 'plástico', vinilo: 'vinilo', mate: 'arcilla', piel: 'piel' }, PRINT_TEXT = { stripes: 'a rayas', spots: 'con manchas', speckle: 'de lunares', checker: 'a cuadros', stars: 'estrellado', gradient: 'en degradado', scales: 'con escamas', marble: 'marmoleado' };
const MOOD_TEXT = { feliz: ['feliz', 'feliz'], triste: ['triste', 'triste'], enfadado: ['enfadado', 'enfadada'], dormido: ['dormido', 'dormida'] }, ANIM_TEXT = { idle: 'respirando', walk: 'caminando', run: 'corriendo', attack: 'atacando', jump: 'saltando', fly: 'volando', swim: 'nadando', dance: 'bailando', shake: 'temblando', spin: 'girando', wave: 'saludando', cheer: 'con los brazos arriba', kick: 'chutando', point: 'señalando', think: 'pensando', sit: ['sentado', 'sentada'], kneel: 'de rodillas', lie: ['tumbado', 'tumbada'] };
const HOUR_TEXT = { dia: 'de día', amanecer: 'al amanecer', atardecer: 'al atardecer', noche: 'de noche' }, WEATHER_TEXT = { despejado: 'con el cielo despejado', nublado: 'con nubes', lluvia: 'bajo la lluvia', tormenta: 'en plena tormenta', nieve: 'nevando', niebla: 'entre la niebla', viento: 'con viento' };
const PLACE_AT = { pradera: 'en una pradera', bosque: 'en un bosque', otono: 'en un bosque de otoño', jungla: 'en la jungla', playa: 'en la playa', mar: 'en alta mar', puerto: 'en el puerto', desierto: 'en el desierto', egipto: 'en Egipto', nieve: 'en la nieve', montana: 'en la montaña', lago: 'en un lago', rio: 'en un río', submarino: 'en el fondo del mar', espacio: 'en el espacio', luna: 'en la Luna', marte: 'en Marte', ciudad: 'en la ciudad', neon: 'en una ciudad de neón', pueblo: 'en un pueblo', castillo: 'en el reino del castillo', cueva: 'en una cueva de cristales', volcan: 'en un volcán', pantano: 'en un pantano', cementerio: 'en un cementerio', cielo: 'entre las nubes', granja: 'en una granja', japon: 'en un jardín japonés', parque: 'en el parque', dulce: 'en el reino de caramelo', carretera: 'en la carretera', ruinas: 'en unas ruinas antiguas', navidad: 'en un pueblo navideño', habitacion: 'en una habitación', cocina: 'en la cocina', salon: 'en un salón', taberna: 'en una taberna', biblioteca: 'en una biblioteca', laboratorio: 'en un laboratorio', mazmorra: 'en una mazmorra', trono: 'en la sala del trono', arcade: 'en un salón recreativo', aula: 'en un aula', nave: 'dentro de una nave espacial', escenario: 'en un escenario' };
const NUMBER = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const plural1 = (w) => (/[aeiouáéó]$/.test(w) ? w + 's' : /z$/.test(w) ? w.slice(0, -1) + 'ces' : /s$/.test(w) ? w : w.replace(/á(?=[ns]$)/, 'a').replace(/é(?=[ns]$)/, 'e').replace(/í(?=[ns]$)/, 'i').replace(/ó(?=[ns]$)/, 'o').replace(/ú(?=[ns]$)/, 'u') + 'es');
const TIED = new Set(['lobo', 'dinosaurio', 'láser', 'pirata', 'noel', 'hood', 'dj', 'rex']); // «hombres lobo», «barcos pirata»
const plural = (n) => { let rest = n === 'robin hood'; return n.split(' ').map((w, i) => { if (i && /^(de|del|con|en|a|al|sin|y|para|que)$/.test(w)) rest = true; return rest || (i && TIED.has(w)) ? w : plural1(w); }).join(' '); }; // «osos polares», «copos de nieve»

// Partes del cuerpo: [cómo se escribe, género y número] → «ojos rojos», «alas azules», «piel verde»
const PART_TEXT = { ojos: ['ojos', 'mp'], pelo: ['pelo', 'm'], piel: ['piel', 'f'], alas: ['alas', 'fp'], ropa: ['ropa', 'f'], pantalon: ['pantalón', 'm'], botas: ['botas', 'fp'], guantes: ['guantes', 'mp'], manos: ['guantes', 'mp'], barriga: ['barriga', 'f'], cresta: ['cresta', 'f'], cola: ['cola', 'f'], cuernos: ['cuernos', 'mp'], aletas: ['aletas', 'fp'], patas: ['botas', 'fp'], caparazon: ['caparazón', 'm'], techo: ['tejado', 'm'], paredes: ['paredes', 'fp'], hojas: ['hojas', 'fp'], pico: ['pico', 'm'], orejas: ['orejas', 'fp'], escamas: ['escamas', 'fp'], puas: ['púas', 'fp'], zarpas: ['patas', 'fp'], mango: ['mango', 'm'], filo: ['hoja', 'f'] };
const many = (w) => (!w ? w : w === 'marrón' ? 'marrones' : / /.test(w) || /s$/.test(w) && w !== 'gris' ? w : /[aeiouáéó]$/.test(w) ? w + 's' : w + 'es'), HOLDS = new Set(['animal', 'fantasia', 'personaje']);
const AN = /^(hada|hacha|águila|ancla|arpa|ala|arma|agua|alga|aula|ave)( |$)/; // «un hada», aunque sea femenino
const OWN = /^\p{Lu}/u; // los nombres propios van sin artículo: «Miniclaude con gafas»
const who = (q) => (q.nombre ? { ...get(q.id), name: q.nombre, gender: q.genero || 'm' } : get(q.id)); // lo esculpido a medida trae su propio nombre
const colored = (hex, g) => { const w = colorName(hex, g[0] === 'f'); return g[1] === 'p' ? many(w) : w; };

// Las personas hechas desde cero se llaman según quién sean: «niña pirata», «maga», «anciano»
const GENTE = { chico: { bebe: 'bebé', nino: 'niño', joven: 'chico', adulto: 'hombre', mayor: 'anciano' }, chica: { bebe: 'bebé', nino: 'niña', joven: 'chica', adulto: 'mujer', mayor: 'anciana' } }, DUENA = { rey: 'reina', heroe: 'heroína', caballero: 'caballera', santa: 'Mamá Noel', doctor: 'doctora', actor: 'actriz', sastre: 'modista', juez: 'jueza' };
const enElla = (id, n) => DUENA[id] || (/^\S*([dt]or|[aá]n|[aá]ñil|[ií]n)( |$)/.test(n) ? n.replace(/^(\S+?)( |$)/, (_, w, z) => w.replace(/[áí](?=\S{1,2}$)/, (v) => (v === 'á' ? 'a' : 'i')) + 'a' + z) : n.replace(/^(\S*?)o( |$)/, '$1a$2'));
function called(q) {
  const c = who(q), o = q.opciones || {}, B = c.base || {}; if (c.libre !== 'persona' || q.nombre) return o.ella ? { c, name: enElla(q.id, c.name), f: true } : { c, name: c.name, f: c.gender === 'f' }; const quien = o.quien || B.quien, edad = o.edad || B.edad, f = quien ? quien === 'chica' : c.gender === 'f';
  if (!c.oficio) return { c, f, name: (o.quien && o.quien !== B.quien) || (o.edad && o.edad !== B.edad) ? (quien ? GENTE[quien][edad || 'joven'] : { bebe: 'bebé', nino: 'niño', joven: 'joven', adulto: 'persona adulta', mayor: 'persona mayor' }[edad]) : c.name };
  const n = f && c.gender !== 'f' ? enElla(q.id, c.name) : c.name; return { c, f, name: !o.edad || o.edad === B.edad ? n : o.edad === 'nino' ? `${f ? 'niña' : 'niño'} ${n}` : o.edad === 'bebe' ? `bebé ${n}` : `${n} ${o.edad === 'mayor' ? (f ? 'anciana' : 'anciano') : o.edad === 'joven' ? 'joven' : f ? 'adulta' : 'adulto'}` };
}

function noun(q, article = true, act = '') {
  const { c, name, f } = called(q), n = Math.round(q.cantidad || 1), pl = n > 1 || PLURAL.test(name), g = (f ? 'f' : 'm') + (pl ? 'p' : ''), being = HOLDS.has(c.category) || !!c.peticion, s = (w) => (pl ? many(w) : w), L = lookText(q, c, (hex, k) => colored(hex, k.length > 1 ? k : k)), gente = c.libre === 'persona', suyo = q.opciones?.mezcla && mixOf(...q.opciones.mezcla)?.color === q.color;
  let t = n > 1 ? `${NUMBER[Math.min(12, n)]} ${plural(name)}` : `${article && !OWN.test(name) && !/^(dos|tres|siete) /.test(name) ? (pl ? (f ? 'unas ' : 'unos ') : f && !AN.test(name) ? 'una ' : 'un ') : ''}${name}`; if (L.adj.length) t += ' ' + listText(L.adj.map((w) => (/ /.test(w) ? w : s(w))));
  if (q.color && !q.material && !gente && !suyo) t += ' ' + colored(q.color, g); if (q.color2 && !q.dibujo && !gente) t += ` y ${colored(q.color2, g)}`; if (q.material) t += q.material === 'arcoiris' ? ' de colores' : ` de ${MATERIAL_TEXT[q.material] || q.material}${q.color ? ' ' + colorName(q.color) : ''}`; if (q.dibujo) t += ' ' + PRINT_TEXT[q.dibujo] + (q.color2 && q.dibujo !== 'stars' ? ` ${many(colorName(q.color2, /^(stripes|spots|scales)$/.test(q.dibujo)))}` : '');
  if (q.cara) t += ' ' + s(MOOD_TEXT[q.cara][f ? 1 : 0]); if (q.tam >= 1.6) t += s(' gigante'); else if (q.tam && q.tam < 0.8) t += s(f ? ' pequeña' : ' pequeño'); if (act) t += ' ' + (Array.isArray(act) ? s(act[f ? 1 : 0]) : act);
  const tones = Object.entries(q.tonos || {}).map(([k, hex]) => { const [name, gen] = k === 'patas' && hex === '#fbf7ef' ? ['guantes', 'mp'] : PART_TEXT[k] || [k, 'm']; return `${name} ${colored(hex, gen)}`; }), worn = [...L.con, ...(q.llevar || []).map((w) => noun(w))], mano = (q.sostener || []).filter((w) => !w.en), held = mano.length === 2 && mano[0].id === mano[1].id ? [noun({ ...mano[0], cantidad: 2 })] : mano.map((w) => noun(w)); for (const w of q.sostener || []) if (w.en) worn.push(`${noun(w)} en ${w.en === 'pies' ? 'los pies' : 'el hombro'}`); if (q.miembros) worn.push(q.miembros.patas && q.miembros.brazos ? 'patas y brazos' : q.miembros.patas ? 'patas' : 'brazos'); for (const a of q.adornos || []) worn.push(`${{ puerta: 'una puerta', ventana: 'ventanas', llamas: 'llamas en los lados' }[a.id]}${a.color ? ' ' + colorName(a.color, true) : ''}`); if (q.opciones?.abierto) t += f ? ' abierta y llena de tesoros' : ' abierto y lleno de tesoros'; if (q.id === 'casa' && q.opciones?.puerta) worn.push(`puerta ${colorName(q.opciones.puerta, true)}`);
  if (!being) worn.push(...held.splice(0)); if (worn.length || tones.length) t += ` con ${listText([...worn, ...tones])}`; if (held.length) t += `${worn.length || tones.length ? ',' : ''} sosteniendo ${listText(held)}`; if (q.sobre) t += `${held.length || worn.length || tones.length ? ',' : ''} sobre ${noun(q.sobre)}`; const no = [...L.sin, ...(q.quitar || []).map((x) => (x === 'chistera' ? 'sombrero' : has(x) ? get(x).name : PART_TEXT[x]?.[0] || x))]; if (no.length) t += `, sin ${listText(no, 'ni')}`; return t;
}
// Varias figuras: si alguna ya lleva comas o «y», se separan con «junto a» para que se entienda
const juntar = (l, t) => { const o = [], n = new Map(); l.forEach((s, i) => { const k = t[i]; if (n.has(k) && !/ con | sobre | sosteniendo /.test(k)) o[n.get(k)].q.push(s); else { n.set(k, o.length); o.push({ q: [s], t: k }); } }); return o.map((x) => (x.q.length < 2 ? x.t : noun({ ...x.q[0], cantidad: x.q.reduce((a, s) => a + (s.cantidad || 1), 0) }))); }; // «una persona, una persona y una persona» son «tres personas»
const group = (a) => (a.length < 2 || !a.some((x) => /,| y | con | sosteniendo /.test(x)) ? listText(a) : a.length === 2 ? `${a[0]}, junto a ${a[1]}` : `${a.slice(0, -1).join('; ')}; y ${a[a.length - 1]}`);
export const describe = (p) => {
  if (p.tipo === 'musica') { const m = p.musica; return `Música de estilo ${MUSIC_STYLES[m.estilo] || m.estilo}${m.animo ? `, ${m.animo}` : ''}${m.ritmo ? { lento: ', lenta', rapido: ', rápida' }[m.ritmo] || '' : ''}${m.instrumento ? `, con ${INSTRUMENT_TEXT[m.instrumento] || m.instrumento}` : ''}${m.segundos ? `, de ${m.segundos >= 60 ? `${Math.floor(m.segundos / 60)} min${m.segundos % 60 ? ` ${Math.round(m.segundos % 60)} s` : ''}` : `${Math.round(m.segundos)} s`}` : ''}${m.bpm ? `, a ${m.bpm} bpm` : ''}${m.tono !== undefined ? `, en ${NOTE_NAMES[m.tono]} ${m.modo || ''}`.trimEnd() : ''}${m.bucle ? ', en bucle' : ''}${m.bateria === false ? ', sin batería' : m.bateria === 'fuerte' ? ', con batería fuerte' : ''}${m.ambiente ? `, con ${{ lluvia: 'lluvia', tormenta: 'tormenta', olas: 'olas', viento: 'viento', fuego: 'una hoguera' }[m.ambiente]} de fondo` : ''}`; }
  if (p.tipo === 'efecto') return `Efecto de sonido: ${SFX_NAMES[p.efecto.id]}${p.efecto.tono && p.efecto.tono !== 1 ? (p.efecto.tono < 1 ? ', más grave' : ', más agudo') : ''}${p.efecto.largo && p.efecto.largo !== 1 ? (p.efecto.largo > 1 ? ', más largo' : ', más corto') : ''}`;
  const act = p.anim && ANIM_TEXT[p.anim] && p.sujetos?.length ? ANIM_TEXT[p.anim] : '', solo = p.sujetos?.length === 1, who = juntar(p.sujetos || [], (p.sujetos || []).map((s) => noun(s, true, solo ? act : ''))), plur = Array.isArray(act) ? act[0] + 's' : act, at = PLACE_AT[p.entorno] || '', scene = [who.length ? at : at.replace(/^en (?=(un|una|unas|el|la|lo|las|los) )/, ''), HOUR_TEXT[p.hora], WEATHER_TEXT[p.clima]].filter(Boolean).join(', ');
  const kind = p.tipo === 'modelo' ? (p.diorama ? 'Diorama 3D' : `Modelo 3D${p.estilo && p.estilo !== 'suave' ? ` ${p.estilo === 'voxel' ? 'de vóxeles' : 'low poly'}` : ''}`) : p.tipo === 'imagen' ? (p.animada ? { dibujo: 'Dibujo animado', comic: 'Cómic animado', acuarela: 'Acuarela animada', lapiz: 'Dibujo a lápiz animado', render: 'Imagen 3D animada', oleo: 'Óleo animado' }[p.estilo] || 'Pixel art animado' : { dibujo: 'Dibujo', lapiz: 'Dibujo a lápiz', acuarela: 'Acuarela', comic: 'Cómic', oleo: 'Cuadro al óleo', render: 'Imagen en 3D', pixel: 'Pixel art' }[p.estilo || 'pixel'] || `Pixel art (${IMAGE_STYLES[p.estilo].name})`) : p.tipo === 'pack' ? 'Pack completo' : p.direcciones ? `Pixel art en ${p.direcciones} direcciones` : p.anim ? 'Pixel art animado' : 'Pixel art';
  return `${kind}: ${[group(who), solo ? '' : plur, [scene, p.luna ? 'con luna llena' : ''].filter(Boolean).join(', ')].filter(Boolean).join(' ')}${p.vida === 'luciernagas' ? ', con luciérnagas' : ''}${p.variaciones > 1 ? `, en ${p.variaciones} versiones` : ''}`;
};
const INSTRUMENT_TEXT = { rhodes: 'piano eléctrico', campana: 'campanas', cajita: 'cajita de música', vibrafono: 'vibráfono', nylon: 'guitarra española', distorsion: 'guitarra eléctrica', chelo: 'violonchelo', acordeon: 'acordeón', organo: 'órgano', solista: 'sintetizador', pulso25: 'sonido de consola' };
export const titleOf = (p) => {
  if (p.nombre) return p.nombre; if (p.tipo === 'musica') return null; if (p.tipo === 'efecto') return capital(SFX_NAMES[p.efecto.id]);
  const s = p.sujetos || []; if (!s.length) return capital(PLACE_NAMES[p.entorno] || (p.hora ? `Pradera ${HOUR_TEXT[p.hora]}` : 'Paisaje')); const one = s[0], de = one.opciones || {}, as = { id: one.id, nombre: one.nombre, genero: one.genero, ...(de.ella ? { opciones: { ella: true } } : de.quien || de.edad ? { opciones: { ...(de.quien ? { quien: de.quien } : {}), ...(de.edad ? { edad: de.edad } : {}) } } : de.mezcla ? { opciones: { mezcla: de.mezcla } } : {}) }; let t = s.length > 1 && s.every((q) => q.id === s[0].id && !q.cantidad) ? capital(plural(called(s[0]).name)) : s.length > 1 ? listText(s.slice(0, 3).map((q) => (q.cantidad > 1 ? `${NUMBER[Math.min(12, q.cantidad)]} ${plural(called(q).name)}` : called(q).name))) : one.cantidad > 1 ? noun({ ...as, cantidad: one.cantidad, color: one.color }) : noun({ ...as, color: one.color, material: one.material, dibujo: one.dibujo }, false);
  if (s.length === 1 && one.llevar?.length) t += ` con ${get(one.llevar[0].id).name}`; else if (s.length === 1 && one.sostener?.length) t += ` con ${get(one.sostener[0].id).name}`; else if (s.length === 1 && !one.nombre) { const [x] = lookText(one, who(one), (hex, k) => colored(hex, k)).con; if (x && x.length < 34) t += ` con ${x}`; } if (s.length === 1 && one.sobre) t += ` en ${get(one.sobre.id).name}`; return capital(t);
};

function finish(p, unknown, ignored = []) {
  const avisos = []; ignored = [...new Set(ignored.filter((w) => !unknown.includes(w)))]; if (ignored.length) { p.ignoradas = ignored; avisos.push(`Esto no lo sé representar: ${listText(ignored.slice(0, 5).map((w) => `«${w}»`))}.`); } if (p.corregidas?.length) avisos.push(`He entendido ${listText(p.corregidas.map((c) => `«${c.a}» por «${c.de}»`))}.`); if (unknown.length) { p.desconocidas = [...new Set(unknown)]; avisos.push(`No conozco ${listText(p.desconocidas.slice(0, 5).map((w) => `«${comoLoDijo(p.texto, w)}»`), 'ni')}: lo he dejado fuera.`); }
  p.resumen = describe(p); p.titulo = titleOf(p); if (avisos.length) p.avisos = avisos; return p;
}
export { VIEWS };
