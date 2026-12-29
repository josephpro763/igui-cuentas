// Antes de leer palabra a palabra, Igui mira la frase entera: hay cosas que solo se entienden juntas
// («sombrero de pico», «una puerta en el tronco», «con la luna de fondo», «una hamburguesa con patas»).
// `aclara` las dice con palabras que la gramática ya sabe, y apunta los detalles que `remata` pone al final.
import { plain, tokenize } from './text.js';
import { longest } from './lexicon.js';
import { get } from '../library/catalog.js';
import { kindOf } from './look.js';

const COLOR = '(roj[oa]s?|azul(?:es)?|verdes?|amarill[oa]s?|negr[oa]s?|blanc[oa]s?|morad[oa]s?|rosas?|naranjas?|marron(?:es)?|gris(?:es)?|dorad[oa]s?|platead[oa]s?|celestes?|turquesas?|violetas?|lilas?|beiges?)';
const COLORES = '(rojos|rojas|azules|verdes|amarillos|amarillas|negros|negras|blancos|blancas|morados|moradas|rosas|naranjas|marrones|grises|dorados|doradas|plateados|plateadas|celestes|turquesas|violetas|lilas|beiges)';
const UN = '(?:un[oa]?s? |el |la |los |las |su |sus |muchos |muchas |algunos |algunas )?', CON = '(?:,? ?(?:y |con |y con |que tiene |que tenga |tiene )?)';
const ALLI = [['submarino', /^(corales?|algas|arrecifes?|peces|medusas|erizos)/, 'el fondo del mar'], ['pradera', /^(flores|florecitas|margaritas|amapolas|girasoles|tulipanes|mariposas|hierba|cesped|pasto)/, 'una pradera'], ['bosque', /^(arboles|arbustos|pinos|abetos|setas|hongos|matorrales)/, 'el bosque'], ['cielo', /^nubes/, 'el cielo'], ['ciudad', /^(edificios|rascacielos|coches|farolas)/, 'la ciudad'], ['espacio', /^(estrellas|planetas|asteroides|galaxias|cometas)/, 'el espacio'], ['cementerio', /^(tumbas|lapidas)/, 'el cementerio'], ['biblioteca', /^(libros|estanterias)/, 'la biblioteca'], ['desierto', /^(dunas|cactus)/, 'el desierto'], ['nieve', /^(nieve|hielo)/, 'la nieve'], ['cueva', /^(cristales|estalactitas)/, 'una cueva'], ['montana', /^montañas/, 'la montaña'], ['jungla', /^(palmeras|lianas)/, 'la jungla']];
const LEJOS = '(?:de fondo|al fondo|en el fondo(?! del? )|detras|por detras|a lo lejos|en el horizonte)';
const VEHICULO = /\b(coche|carro|auto|deportivo|moto|camion|furgoneta|kart|autobus|bus|taxi|jeep|descapotable|carreras|tren|car|truck)\b/, CASA = /\b(casa|casita|cabaña|cabañita|chalet|granja|mansion|casona|caseta)\b/, ARMA = /\b(espada|espadon|sable|katana|daga|cuchillo|hacha|lanza|martillo|tridente|machete)s?\b/;

/** Mira la frase entera. Devuelve { texto, extra } */
export function aclara(original) {
  let t = original.normalize('NFC'), low = plain(t); const extra = {}, opc = {}; if (low.length !== t.length) return { texto: original, extra };
  // Cambia el trozo que casa con `re` por lo que diga `fn` (texto); si devuelve null, lo deja como está
  const cambia = (re, fn) => { const r = new RegExp(re, 'g'); let n = '', k = 0, hecho = false; for (let m; (m = r.exec(low));) { if (!m[0]) { r.lastIndex++; continue; } const v = typeof fn === 'function' ? fn(m) : fn; if (v === null || v === undefined) continue; let fin = m.index + m[0].length, pon = v; const con = v === ' ' && /^,? ?(y )?con /.test(m[0]) && /^(, ?(?:y )?| y )(?=[a-zñ])(?!(con|que|en|de|sin) )/.exec(low.slice(fin)); if (con) { pon = ' con '; fin += con[0].length; } n += t.slice(k, m.index) + pon; k = fin; r.lastIndex = Math.max(fin, r.lastIndex); hecho = true; } if (hecho) { t = n + t.slice(k); low = plain(t); } return hecho; };
  const hay = (re) => re.test(low), B = '(?<![a-zñ])', E = '(?![a-zñ])', alli = (w) => ALLI.find(([, re]) => re.test(w))?.[2];
  const primero = () => { const k = tokenize(low); for (let i = 0; i < k.length; i++) { const m = k[i].sep ? null : longest(k, i, ['concept']); if (m?.types.concept) return m.types.concept; } return null; };
  const sitio = (w) => { const k = tokenize(w); let i = 0; while (k[i] && /^(un|una|unos|unas|el|la|los|las)$/.test(k[i].w)) i++; const m = k[i] && longest(k, i, ['place']); return m && i + m.n === k.length ? m.types.place : null; };

  // ---- «el pelo rojo, pecas y camiseta blanca, un niño»: primero quién es, y luego cómo
  { const m = /^((?:con |el |la |los |las |tiene )?(?:pelo|cabello|ojos|cara|piel|gafas|camiseta|vestido|barba|pecas).*?),? ?(?:y |es |para )?(una? (?:niñ[oa]|chic[oa]|hombre|mujer|señora?|personaje|persona|abuel[oa]|bebe|monstruo|criatura)[^,]*)$/.exec(low); if (m) { const k = low.length - m[2].length; t = `${t.slice(k)} con ${t.slice(0, k).replace(/^(con|tiene) /i, '').replace(/[, ]+$/, '')}`; low = plain(t); } }
  // ---- nombres que son otra cosa
  cambia(`${B}pollo (?!asado|frito|al |a la |con (?:arroz|patatas|papas|salsa|verduras))(?=con |corriendo|bailando|volando|saltando|sentado|gigante|rojo|azul|verde|amarillo)`, 'gallina '); cambia(`${B}(?:frasco|frasquito|matraz)${E}`, 'poción'); cambia(`(${B}pocion(?: ${COLOR})?) (?:en|dentro de) (?:una |un )?(?:botella|frasco|botellita)(?: de (?:cristal|vidrio))?${E}`, (m) => m[1]); cambia(`${B}guantes de boxeo${E}`, 'guantes'); cambia(`${B}gato con (?:unas |sus )?botas (?=(?:de color )?${COLOR}${E})`, 'gato que lleva botas ');
  // Igui compone el centauro solo: «mitad persona mitad caballo», «un hombre con cuerpo de caballo»…
  cambia(`${B}(?:mitad|medi[oa]) (?:persona|humano|humana|hombre|mujer|chic[oa]|niñ[oa]) (?:,? ?y )?(?:mitad|medi[oa]) caballo${E}`, 'centauro');
  cambia(`${B}(?:mitad|medi[oa]) caballo (?:,? ?y )?(?:mitad|medi[oa]) (?:persona|humano|humana|hombre|mujer|chic[oa]|niñ[oa])${E}`, 'centauro');
  cambia(`${B}(?:hombre|mujer|persona|chic[oa]|niñ[oa]) con (?:el |un )?(?:cuerpo|tren inferior|mitad|parte) (?:inferior |de abajo )?de caballo${E}`, 'centauro');
  cambia(`${B}(?:torso|medio cuerpo|parte de arriba) (?:humano |de persona |de hombre |de mujer )?(?:y |con )(?:el )?cuerpo de caballo${E}`, 'centauro');
  // La impresora 3D imprime lo que le pidas: «imprimiendo una casa» → «con una casa» (se posa en su cama)
  cambia('impresora 3d (?:que (?:esta )?imprime|imprimiendo|fabricando|que fabrica|que hace|haciendo) ', 'impresora con ');
  cambia('impresora (?:que (?:esta )?imprime|imprimiendo|fabricando|que fabrica|que hace|haciendo) ', 'impresora con ');
  if (hay(/\bperr/)) cambia(`${CON}(?:que este )?(?:sacando )?(?:la )?lengua(?: (?:fuera|afuera))?${E}`, ' '); else cambia(`${B}sacando la lengua${E}`, 'con la lengua fuera');
  if (hay(/\brobot/)) cambia(`${CON}${UN}(?:dos |tres |cuatro )?ruedas${E}`, () => { (extra.nose ||= []).push('ruedas'); return ' '; });
  cambia(`${B}en (?:el |todo el )?(?:centro|medio)${E}(?! (?:de|del|comercial))`, ' '); cambia(`${B}(caminando|corriendo|volando|andando|camino|rumbo|nadando) (?:a|al|hacia|hacia el|para) (?:el |la |su )?([a-zñ]+)${E}`, (m) => { const mov = /^(camino|rumbo)$/.test(m[1]) ? 'caminando' : m[1]; return sitio(m[2]) ? `${mov} en ${m[2]}` : /^(oficina|trabajo|tienda|camara|frente|lado|arriba|abajo|adelante|horizonte|futuro)$/.test(m[2]) ? mov : null; });
  cambia(`${B}pez payaso${E}`, 'pez naranja a rayas blancas'); cambia(`${B}peces payaso${E}`, 'peces naranjas a rayas blancas');
  cambia(`${B}(?:muñeco|muñequito|monigote)${E}(?! (?:de |amarillo de))`, 'personaje'); cambia(`${B}(ciudad|metropolis|urbe) (?:futurista|del futuro|ciberpunk|cyberpunk|de ciencia ficcion)${E}`, 'ciudad de neón');
  if (hay(/ciudad de neon/)) cambia(`${CON}${UN}(?:luces|carteles|letreros|neones)(?: de neon| brillantes)?${E}(?! de)`, ' ');
  cambia(`${B}(sombrero|gorro|sombrerito) (?:negro |morado |azul )?(?:de pico|puntiagudo|picudo|en punta|de punta|en pico)${E}`, () => (hay(/\bbruj[ao]/) ? 'sombrero de bruja' : 'sombrero de mago'));
  const quien = /\b(bruj|pirata|vaquer|mag[oa]\b|hechicer)/.exec(low)?.[1]; if (quien) cambia(`${B}sombrero${E}(?! (?:de |pirata|vaquero|mexicano))`, { bruj: 'sombrero de bruja', pirata: 'sombrero de pirata', vaquer: 'sombrero de vaquero' }[quien] || 'sombrero de mago');
  if (hay(/\b(armadura|espada|hacha|arco|escudo|lanza)\b/)) cambia(`${B}(princesa|reina|niña|chica|mujer|elfa|hada|reina|principe|niño|chico|hombre|gato|gata|perro|conejo|oso) guerrer[oa]${E}`, (m) => m[1]);
  cambia(`${B}(?:su|sus|el|la) (?:dueñ|am)([oa])${E}`, (m) => (m[1] === 'a' ? 'una mujer' : 'un hombre')); cambia(`${B}hablando por (?:el |un |su )?(?=(?:telefono|movil|celular))`, 'con un '); cambia(`${B}yendo (?=al?${E})`, 'en '); if (hay(/\b(mosquetero|gato con botas)\b/)) cambia(`${CON}${UN}sombrero (?:de|con) (?:una )?plumas?${E}`, ' '); if (hay(/\bcamion de bomberos\b/)) cambia(`${CON}${UN}escalera${E}`, ' ');
  cambia(`${B}(?:un|una) ([a-z]) (?=(?:grande |enorme )?en (?:el|la|su) (?:pecho|camiseta|traje)${E})`, (m) => `la letra ${m[1].toUpperCase()} `); cambia(`${B}uniforme (?:de|del) (?:colegio|escuela|cole|colegiala|instituto)${E}`, 'uniforme'); cambia(`${B}(?:destruyendo|atacando|arrasando|pisando|invadiendo|destrozando) (?:la |una |el |un )?(ciudad|pueblo|castillo)${E}`, (m) => `atacando en ${m[1] === 'ciudad' ? 'la' : 'el'} ${m[1]}`);
  if (hay(/\bmuñecos? de nieve\b/)) cambia(`${CON}${UN}nariz(?: (?:de|con) zanahoria| naranja)?${E}`, ' '); if (hay(CASA)) cambia(`${CON}humo(?: (?:saliendo|que sale))?(?: (?:de|por) (?:la |su )?chimenea)?${E}`, ' ');
  if (hay(/\b(un solo|un|tres|cuatro|cinco|seis|muchos) ojos?\b|\b(tentaculos|antenas|cuernos|colmillos)\b/)) cambia(`${B}(?:alien|alienigena|extraterrestre|marciano)${E}`, 'criatura');
  cambia(`${B}oxidad[oa]s?${E}`, '#a8623a'); if (hay(/\b(chef|cociner[oa])\b/)) cambia(`${B}gorro(?: alto)?${E}(?! de)`, 'gorro de chef');
  cambia(`${B}(?:levantando|alzando|levanta) (?:una |la |unas |las |muchas )?pesas?${E}`, 'sosteniendo unas pesas'); cambia(`${B}patina(?:ndo|r)? (?:sobre|en) (?:el )?hielo${E}`, 'en la nieve'); cambia(`(?:,? ?(?:con|y) )?(?:el )?sol (?:saliendo|naciente|asomando)${E}|${B}saliendo el sol${E}`, ' al amanecer '); cambia(`(?:,? ?(?:con|y) )?(?:el )?sol (?:poniendose|cayendo)${E}|${B}poniendose el sol${E}`, ' al atardecer ');
  if (hay(/\b(niñ[oa]s|chic[oa]s|amigos|hermanos|perros|gatos|personas|futbolistas|animales|familia|robots)\b/)) cambia(`${B}jugando (?:con|a) (?:un|una|el|la) (?=(?:pelota|balon))`, ', junto a una ');
  if (hay(/\bhelados?\b/)) { const S = { fresa: 'rosa', chocolate: 'marrón', vainilla: 'crema', menta: 'verde claro', limon: 'amarillo', pistacho: 'verde', mora: 'morado', frambuesa: 'rojo', nata: 'blanco', coco: 'blanco', mango: 'naranja', arandanos: 'azul' }, K = Object.keys(S).join('|'); cambia(`${B}(?:de |con )?(?:(?:dos|tres|cuatro|2|3|4) (?:bolas|sabores) )?(?:de |con )?(?:sabor (?:a )?)?(${K})((?:(?:,| y|, y) (?:de |con )?(?:${K}))+)${E}`, (m) => `${S[m[1]]} y ${S[new RegExp(K).exec(m[2])[0]]}`); cambia(`${B}de (?:dos|tres|cuatro|2|3|4) bolas${E}`, ' '); }
  if (hay(/\bcasa del arbol\b/)) cambia(`${CON}${UN}(?:escaleras?|escalerilla|luces|lucecitas)(?: de (?:madera|cuerda))?${E}`, ' '); if (hay(/^(un |el )?(sonido|ruido|efecto)/)) cambia(`${B}rapid[oa]s?${E}`, ' ');
  cambia(`${B}(?:encima(?: (?:de la|de su|del|de el) (?:caparazon|cabeza|espalda|lomo|techo|concha))?|en (?:el|la|su) (?:techo|caparazon|espalda|lomo|concha)|sobre (?:el|la|su) (?:techo|caparazon|espalda|lomo|concha))${E}(?! (?:de|del) )`, (m) => { if (/cabeza/.test(m[0]) || hay(/\b(mochila|carcaj|capa|alas)\b/)) return null; extra.encima = true; return ' '; });

  // ---- «bufanda y gorro rojos»: el color es de los dos
  cambia(`${B}([a-zñ]+)( y (?:un |una |el |la )?)([a-zñ]+[^s\\W]) ${COLORES}${E}`, (m) => `${m[1]} ${m[4]}${m[2]}${m[3]} ${m[4]}`);

  // ---- el cielo de la noche
  const luna = () => { extra.luna = true; return ' de noche '; };
  cambia(`(?:,? ?(?:con|bajo|y|delante de|enfrente de|frente a|debajo de|a la luz de|por delante de) )${UN}(?:gran )?luna (?:llena|grande|gigante|enorme|redonda)(?: (?:llena|grande|gigante|enorme|blanca|amarilla))*(?: (?:${LEJOS}|en el cielo))?${E}`, luna);
  cambia(`(?:,? ?(?:con|y) )${UN}luna (?:${LEJOS}|en el cielo)${E}`, luna); cambia(`${B}(?:delante de|enfrente de|frente a|bajo|a la luz de) la luna${E}`, luna);
  cambia(`${B}(?:aullando|aullandole|aulla|aullar|ladrando|ladrandole|cantando|cantandole|mirando|mira|contemplando) (?:a )?la luna${E}`, luna); cambia(`${B}noche de luna(?: llena)?${E}`, () => { luna(); return 'noche'; });
  cambia(`(?:,? ?(?:con|bajo|y) )${UN}(?:cielo (?:estrellado|lleno de estrellas|con estrellas)|estrellas en el cielo|noche estrellada)${E}`, ' de noche ');

  // ---- posturas
  const quieto = 'sentad[oa]s?|tumbad[oa]s?|acostad[oa]s?|recostad[oa]s?|echad[oa]s?|estirad[oa]s?|arrodillad[oa]s?|de rodillas';
  cambia(`${B}(${quieto}) (?:en|sobre|por) (?:el |la |los |las |una? )?(suelo|piso|hierba|cesped|pasto|arena|orilla|[a-zñ]+)${E}`, (m) => { const w = m[2]; if (/^(suelo|piso)$/.test(w)) return m[1]; const l = { hierba: 'una pradera', cesped: 'una pradera', pasto: 'una pradera', arena: 'la playa', luna: 'la luna' }[w]; if (l) return `${m[1]} , en ${l}`; return sitio(w) && w !== 'trono' && w !== 'casa' ? `${m[1]} , en ${/^(playa|nieve|montaña|ciudad|calle|granja|selva|jungla|cueva|cocina|habitacion|biblioteca)$/.test(w) ? 'la' : 'el'} ${w}` : /^sent/.test(m[1]) ? null : undefined; });
  cambia(`(?:,? ?(?:con|y con|y) )(?:el |un |su |la |una )?(?:brazo|mano|bracito|manita) (?:derech[oa] |izquierd[oa] )?(?:levantad[oa]|alzad[oa]|en alto|en el aire|arriba|hacia arriba|al aire)${E}|${B}(?:levantando|alzando|subiendo) (?:el|un|la|una) (?:brazo|mano)${E}`, () => { extra.quieta = true; return ' saludando '; });
  cambia(`(?:,? ?(?:con|y con|y) )(?:los |las |sus |dos )?(?:brazos|manos|bracitos) (?:levantad[oa]s|alzad[oa]s|en alto|en el aire|arriba|hacia arriba|al aire|abiert[oa]s)${E}|${B}(?:levantando|alzando|subiendo) (?:los|las|sus) (?:brazos|manos)${E}`, ' brazosarriba ');
  cambia(`${B}(?:chutando|pateando|dando patadas a|dandole patadas a|dando una patada a|disparando) (?=(?:a )?(?:un |una |el |la )?(?:balon|pelota))`, 'chutando con ');
  cambia(`${B}(?:mirando|observando|contemplando|viendo|mira) (?:a |hacia |para )?(?:al |el |la |las |los |un |una )?(tierra|estrellas|mar|oceano|atardecer|amanecer|puesta de sol|horizonte|cielo|paisaje|camara|frente|lado|lejos|arriba|abajo|infinito|vacio|planeta)${E}`, ({ 1: w }) => (/mar|oceano/.test(w) ? (hay(/\b(playa|barco|faro|puerto|isla|acantilado)\b/) ? ' ' : ' en la playa ') : /atardecer|puesta/.test(w) ? ' al atardecer ' : /amanecer/.test(w) ? ' al amanecer ' : /estrellas/.test(w) ? ' de noche ' : ' '));

  // ---- dónde: «entre corales», «rodeado de flores», «con un castillo al fondo»
  cambia(`${B}(?:entre|rodead[oa]s? (?:de|por)|en medio de) ${UN}([a-zñ]+)(?: (?:altos|altas|bonit[oa]s|de colores|gigantes|brillantes|verdes|blancas|${COLOR}))?${E}`, (m) => { const l = alli(m[1]); return l ? ` en ${l} ` : /^rodead/.test(m[0]) ? `con ${m[0].replace(/^rodead[oa]s? (?:de|por) /, '')}` : null; });
  cambia(`(?:,? ?(?:con|y) )((?:un |una |el |la |los |las |unos |unas )?[a-zñ]+(?: (?:de )?[a-zñ]+){0,3}?) ${LEJOS}${E}`, (m) => { const p = sitio(m[1]); if (p) return ` en ${m[1]} `; const l = alli(m[1].replace(/^(un|una|el|la|los|las|unos|unas) /, '')); return l ? ` en ${l} ` : /^(la |el )?(atardecer|puesta de sol)/.test(m[1]) ? ' al atardecer ' : ` , junto a ${m[1]} `; });
  if (hay(/\b(corales?|fondo del mar|bajo el (mar|agua)|submarin|arrecife|buceando|sirena|pez|peces|pulpo|tiburon|ballena|delfin|medusa)\b/)) { if (hay(/ en el fondo del mar/) || hay(/bajo el (mar|agua)/)) cambia(`${CON}${UN}burbujas?${E}`, ' '); else cambia(`,? ?(?:y |con )${UN}burbujas?${E}`, ' en el fondo del mar '); }

  // ---- «lleno de»: el cofre, abierto y con su tesoro
  if (hay(/\bcofres?\b/)) { cambia(`(?:,? ?(?:y )?(?:que esta |que este )?(?:llen[oa]|repleto|rebosante|desbordando|cargado)(?: (?:de|con) )|,? ?con )(?:muchas |muchos |unas |sus )?(?:monedas?|oro|joyas|tesoros?|gemas|riquezas|diamantes|rubies|perlas)(?: de (?:oro|plata))?(?:(?:,| y| e) (?:muchas |muchos |unas )?(?:monedas?|oro|joyas|tesoros?|gemas|riquezas|diamantes|rubies|perlas|coronas)(?: de (?:oro|plata))?)*${E}`, () => { opc.abierto = true; return ' '; }); cambia(`,? ?${B}(?:que este |que esta )?abiert[oa]s?${E}`, () => { opc.abierto = true; return ' '; }); extra.cofre = true; }
  cambia(`${B}(?:llen[oa]s?|replet[oa]s?|cargad[oa]s?|decorad[oa]s?|adornad[oa]s?) (?:de|con)${E}`, 'con');

  // ---- partes de las cosas
  if (hay(ARMA)) { const metal = (w) => ({ oro: 'dorado', plata: 'plateado', madera: 'marrón', hueso: 'beige', cuero: 'marrón', acero: 'gris', cristal: 'celeste', hielo: 'celeste', fuego: 'naranja' }[w]); for (const [re, nombre] of [['mango|empuñadura|puño', 'mangoarma'], ['hoja|filo|cuchilla', 'filoarma']]) { cambia(`${B}(?:${re}) (?:de |hecho de )(?:color )?(oro|plata|madera|hueso|cuero|acero|cristal|hielo|fuego)${E}`, (m) => `${nombre} ${metal(m[1])}`); cambia(`${B}(?:${re})(?= (?:de color |de )?${COLOR})`, nombre); cambia(`${CON}(?:el |la |un |una |su )?(?:${re})(?: (?:larg[oa]|afilad[oa]|curv[oa]|brillante|muy))*${E}(?!arma)`, (m) => (m[0].trim().split(' ').length > 1 ? ' ' : null)); } }
  if (hay(CASA)) {
    cambia(`${CON}${UN}(?:chimenea|chimeneita|ventanas?|ventanitas?|ventanal(?:es)?)(?: (?:redondas?|cuadradas?|grandes?|pequeñas?|${COLOR}|humeante|con humo|de piedra|de ladrillo|en el tejado|iluminadas?))*${E}`, (m) => (/^(chimenea|ventana)/.test(m[0].trim()) ? null : ' '));
    cambia(`${CON}${UN}(?:puerta|puertecita) (?:de color )?${COLOR}${E}`, (m) => { extra.puerta = m[1]; return ' '; });
    cambia(`${CON}${UN}(?:jardin|patio|jardincito)(?: (?:delantero|pequeño|grande|bonito|verde))*(?: ?(?:con|lleno de|de|con muchas) (?:muchas |unas )?(?:flores|florecitas|plantas|arboles)(?: de colores)?)?${E}`, (m) => (/^(jardin|patio)/.test(m[0].trim()) ? null : ' en una pradera ')); cambia(`,? ?(?:y |con )${UN}flores${E}(?! en)`, ' en una pradera ');
  }
  if (hay(VEHICULO) && hay(/\b(llamas|llamaradas|flamas)\b/)) cambia(`${B}(coche|carro|auto) (?:deportivo|de carreras)${E}`, 'coche');
  if (hay(VEHICULO)) cambia(`${CON}${UN}(?:llamas|llamaradas|fuego|flamas)(?: (?:pintad[oa]s|dibujad[oa]s|de fuego|naranjas|rojas|amarillas))*(?: (?:en|a|por) (?:los |las |ambos |sus |el |la )?(?:lados?|laterales|costados?|puertas|carroceria|capo))${E}|(?:,? ?con )${UN}(?:llamas|llamaradas|flamas)(?: pintadas| dibujadas)?${E}`, () => { (extra.adornos ||= []).push({ id: 'llamas' }); return ' '; });
  if (hay(/\b(arbol|roble|tronco|seta|champiñon|hongo|calabaza)\b/) && !hay(CASA)) { cambia(`${CON}(?:un |una |la |su )?(?:puerta|puertecita|puertita)(?: (?:pequeña|pequeñita|redonda|secreta|magica|de madera))*(?: (?:de color )?${COLOR})?(?: (?:en|sobre) (?:el |su |la )?(?:tronco|base|medio|centro))?${E}`, (m) => { (extra.adornos ||= []).push({ id: 'puerta', ...(m[1] ? { color: m[1] } : {}) }); return ' '; }); cambia(`${CON}${UN}ventan(?:as?|itas?)(?: (?:pequeñas?|redondas?|iluminadas?))*(?: en (?:el |su )?tronco)?${E}`, () => { (extra.adornos ||= []).push({ id: 'ventana' }); return ' '; }); }

  // ---- cómo es la persona
  cambia(`${CON}(?:un |una |la |su )?(?:pata|pierna) (?:de palo|de madera)${E}`, () => { opc.pataPalo = true; return ' '; }); cambia(`(${B}parche)(?: negro)? en (?:el |su |un )?ojo(?: (?:izquierdo|derecho))?${E}`, (m) => m[1]);
  cambia(`${B}(?:cabezon(?:a|cito|cita)?|cabezudo|cabezuda|chibi)${E}`, () => { opc.cabezon = true; return ' '; }); if (hay(/\b(cabeza|cabezota) (muy )?(grande|grandota|enorme|gigante)\b|\bcabezota\b/)) opc.cabezon = true;
  if (hay(/\bnariz (muy )?(larga|puntiaguda|enorme|de bruja|ganchuda|larguisima)\b|\bnarizot|\bnarigud/)) opc.narizLarga = true;
  cambia(`${CON}(?:la |el |su |toda la )?(?:ropas?|vestimenta)(?: (?:toda|muy|vieja y|toda la))? (?:rot[oa]s?|rasgad[oa]s?|desgarrad[oa]s?|remendad[oa]s?|hech[oa]s? (?:jirones|polvo)|vieja|con (?:parches|remiendos|agujeros))${E}|${B}(?:haraposo|haraposa|harapient[oa]|con harapos|en harapos)${E}`, () => { opc.rota = true; return ' '; });
  cambia(`${B}(camiseta|camisa|chaqueta|abrigo|jersey|sudadera|pantalon(?:es)?|vestido|tunica)((?: ${COLOR})?) (?:rot[oa]s?|rasgad[oa]s?|desgarrad[oa]s?|remendad[oa]s?|con (?:parches|remiendos|agujeros))${E}`, (m) => { opc.rota = true; return `${m[1]}${m[2]}`; });
  if (hay(/\bzombi/)) cambia(`${B}(zombie?s?|zombi) (verde|azul|gris|morado|celeste)${E}`, (m) => { extra.pielZombi = m[2]; return m[1]; });

  // ---- una cosa con patas, brazos o cara: «una hamburguesa con patas y ojos»
  const id = primero(), c = id && get(id); if (c && !kindOf(id) && (['comida', 'objeto', 'accesorio', 'arma', 'naturaleza'].includes(c.category) || /^(arbol|roble|pino|flor|girasol|cactus|seta|nube|roca|hoja|estrella|sol|luna|tierra|planeta|casa|castillo|torre|coche|tomate|calabaza)/.test(id)) && c.category !== 'mueble') {
    const M = 'patas|patitas|piernas|piernitas|pies|pats|brazos|bracitos|manos|manitas|ojos|ojitos|ojazos|cara|carita|boca|boquita|sonrisa|cejas|zapatos|zapatillas|guantes';
    cambia(`(?:,? ?(?:con|que tiene|que tenga|y|tiene) )${UN}(?:dos )?(?:${M})(?: (?:largas?|largos?|cortas?|grandes?|enormes?|gigantes?|pequeñas?|blancos|rojos|negros|feliz|alegre|sonriente))*(?:(?:,| y|, y| con) ${UN}(?:dos )?(?:${M})(?: (?:largas?|largos?|cortas?|grandes?|enormes?|gigantes?|pequeñas?|blancos|rojos|negros|feliz|alegre|sonriente))*)*${E}`, (m) => { const r = m[0], p = /pat|piern|pies|zapat/.test(r), b = /braz|mano|manit|guante/.test(r); if (p || b) extra.miembros = { ...(extra.miembros || {}), ...(p ? { patas: true } : {}), ...(b || (p && !b) ? { brazos: true } : {}) }; if (!p && !b && !/ojo|cara|boca|sonris/.test(r)) return null; extra.carita = true; return ' '; });
  }
  if (id && get(id).category === 'animal') cambia(`${B}(?:patas|patitas|pezuñas|garras)(?= (?:de color )?${COLOR}${E})`, 'zarpasanimal');
  if (id && kindOf(id) !== 'criatura') cambia(`${CON}(?:las |sus |unas )?patas(?: (?:muy )?(largas|cortas|finas|gordas|de [a-zñ]+))?${E}(?! (?:${COLOR}|de))`, (m) => { (extra.nose ||= []).push(`patas${m[1] ? ' ' + m[1] : ''}`); return ' '; });
  cambia(`,? ?(?:de|con) (dos|tres|cuatro|cinco|siete|muchas) cabezas${E}`, (m) => { (extra.nose ||= []).push(`${m[1]} cabezas`); return ' '; });
  cambia(`${B}despacio${E}|${B}lentamente${E}|${B}poco a poco${E}`, () => { extra.despacio = true; return ' '; });
  if (Object.keys(opc).length) extra.opc = opc; return { texto: t.replace(/ {2,}/g, ' ').replace(/ ,/g, ',').trim() || original, extra };
}

const hexDe = (w) => { const k = tokenize(w || ''), m = k[0] && longest(k, 0, ['color']); return m?.types.color; };
/** Pone en las figuras los detalles que apuntó `aclara` */
export function remata(v, x) {
  const s = v.sujetos || []; if (!Object.keys(x).length) return v; const tocar = () => { v.cambios = (v.cambios || 0) + 1; }, set = (q, o) => { q.opciones = { ...(q.opciones || {}), ...o }; tocar(); };
  if (x.luna && v.entorno !== 'luna') { v.luna = true; v.hora ||= 'noche'; if (!v.entorno && s.some((q) => /^(escoba|nube|alfombraVoladora|pegaso|dragon)$/.test(q.sobre?.id || '') || q.accion === 'fly')) v.entorno = 'cielo'; } if (x.quieta) v.quieta = true; if (x.nose) v.ignoradas.push(...x.nose);
  const persona = s.find((q) => kindOf(q.id) === 'persona'), alguien = persona || s[0]; if (!alguien) return v;
  if (x.opc) { const { abierto, ...gente } = x.opc; if (abierto) { const q = s.find((k) => k.id === 'cofre'); if (q) set(q, { abierto: true }); } if (persona && Object.keys(gente).length) set(persona, gente); }
  if (x.pielZombi) { const q = s.find((k) => k.id === 'zombi'); if (q && hexDe(x.pielZombi)) set(q, { piel: hexDe(x.pielZombi) }); }
  if (x.encima && s[0]) { const q = s[0], dos = s.length === 2 && !s[1].sobre ? s[1] : null, b = dos || q.sostener?.at(-1); if (b && !q.sobre && !q.llevar?.includes(b)) { if (dos) s.pop(); else { q.sostener.pop(); if (!q.sostener.length) delete q.sostener; } const { cantidad, ...base } = q; s[0] = { ...b, sobre: { ...base, postura: 'encima' } }; delete s[0].cantidad; tocar(); } }
  if (x.puerta) { const q = s.find((k) => k.id === 'casa'), hex = hexDe(x.puerta); if (q && hex) set(q, { puerta: hex }); else if (hex) { s[0].adornos = [...(s[0].adornos || []), { id: 'puerta', color: hex }]; tocar(); } }
  if (x.adornos) { const l = x.adornos[0].id === 'llamas', q = s.find((k) => (l ? get(k.id).category === 'vehiculo' : ['naturaleza', 'comida'].includes(get(k.id).category))) || s[0]; q.adornos = x.adornos.map((a) => (a.color ? { ...a, color: hexDe(a.color) } : a)); tocar(); }
  if (x.miembros || x.carita) { const q = s.find((k) => !kindOf(k.id)) || s[0]; if (x.miembros) q.miembros = x.miembros; if (x.carita) q.cara ||= 'feliz'; tocar(); }
  return v;
}
