// El idioma MCP: con esto Claude (u otro programa) le pide cosas a Igui y ve el resultado.
import { PERSONA } from '../library/scratch.js';
import { CRIATURA } from '../library/monster.js';
import fs from 'node:fs';
import path from 'node:path';
import { VERSION } from './home.js';
import { Lesson, CREAN } from './engine.js';
import { ACCIONES } from './orders.js';
import { GUIDE } from '../library/custom.js';
import { plain } from '../brain/text.js';
import { catalog, CATEGORIES } from '../library/catalog.js';
import { PLACES, PLACE_NAMES, HOURS, WEATHERS } from '../scene/places.js';
import { FORMATS } from '../scene/world.js';
import { IMAGE_STYLES } from '../scene/image.js';
import { STYLES, VIEWS } from '../sprite/sprites.js';
import { MODEL_STYLES } from '../three/models.js';
import { MUSIC_STYLES } from '../audio/music.js';
import { SFX_NAMES } from '../audio/sfx.js';
import { VOICES } from '../audio/synth.js';
import { MODES } from '../audio/theory.js';


const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], ids = (x) => (Array.isArray(x) ? x : Object.keys(x)), fail = (m) => { throw new Lesson(m); };
export const authorOf = (c) => (/claude/i.test(`${c?.name} ${c?.title}`) ? 'Claude' : String(c?.title || c?.name || 'Claude').slice(0, 30)); // quién hay al otro lado
class Rpc extends Error { constructor(code, m) { super(m); this.code = code; } }

const S = (description, o = {}) => ({ type: 'string', description, ...o }), N = (description) => ({ type: 'number', description }), I = (description) => ({ type: 'integer', description }), B = (description) => ({ type: 'boolean', description }), one = (description, x) => S(description, { enum: ids(x) });
const FIG = { description: 'En palabras («un zorro azul con bufanda») o con detalle: {"id":"zorro","color":"#4a7ad0","llevar":[{"id":"bufanda"}],"cara":"feliz","cantidad":2,"accion":"bailar"}. Si no está en el catálogo, esculpida a medida: {"nombre":…,"piezas":[…]}. Vale una lista de varias. Ver las guias «figuras» y «esculpir».', anyOf: [{ type: 'string' }, { type: 'object' }, { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'object' }] } }] };
const COMMON = { nombre: S('Título de la creación'), semilla: I('Misma semilla, mismo resultado'), variaciones: I('Cuántas versiones distintas (hasta 4; 8 en pixel art)') };
const tool = (name, title, description, properties, required = [], annotations = {}) => ({ name, title, description, inputSchema: { type: 'object', properties, required }, annotations: { title, destructiveHint: false, openWorldHint: false, ...annotations } });

export const TOOLS = [
  tool('crear', 'Crear con una frase', 'Crea cualquier cosa a partir de una frase en español o inglés: pixel art, animaciones, modelos 3D, imágenes, música, efectos o un pack de personaje. Ej.: «un dragón rojo volando», «castillo voxel», «paisaje de otoño al atardecer», «canción lofi de 30 segundos».', { peticion: S('Lo que quieres crear'), semilla: COMMON.semilla }, ['peticion']),
  tool('pixel_art', 'Pixel art y animaciones', 'Sprites, animaciones (GIF, APNG y hoja con JSON) y hojas de 4 u 8 direcciones para juegos. Con «dibujo» pintas tú cada píxel.', { figura: FIG, animacion: one('Animación', ACCIONES), direcciones: { type: 'integer', enum: [4, 8], description: 'Hoja de direcciones' }, estilo: one('Estilo', STYLES), vista: one('Punto de vista', VIEWS), tamano: I('Lado en píxeles (por defecto 96)'), ancho: I('Ancho en píxeles'), alto: I('Alto en píxeles'), fondo: S('Color de fondo (por defecto, transparente)'), colores: I('Máximo de colores'), fotogramas: I('Número de fotogramas'), ms: I('Milisegundos por fotograma'), rotulo: S('Texto en un bocadillo'), dibujo: { type: 'object', description: 'Dibujo a mano. Ver guia «dibujo»' }, ...COMMON }),
  tool('modelo_3d', 'Modelo 3D', 'Modelo 3D listo para juegos o impresión (GLB animado, OBJ, STL y VOX). Con «lugar» hace un diorama.', { figura: FIG, lugar: S('Lugar del diorama'), diorama: B('Ponerlo sobre una base con su escenario'), estilo: one('Acabado', MODEL_STYLES), calidad: one('Detalle de la malla', ['baja', 'media', 'alta', 'maxima']), formatos: { type: 'array', items: { type: 'string', enum: ['glb', 'obj', 'stl', 'vox'] } }, voxeles: I('Resolución en vóxeles (8–126)'), altura: N('Altura en milímetros para el STL'), giro: B('Añadir un GIF girando'), ...COMMON }),
  tool('imagen', 'Imagen o escena', 'Ilustración con figuras, lugar, hora y clima, en pixel art o en otros acabados. Con «animada» sale en movimiento.', { figuras: FIG, lugar: S(`Lugar: ${ids(PLACES).join(', ')}`), hora: one('Hora del día', HOURS), clima: one('Clima', WEATHERS), estilo: one('Acabado', IMAGE_STYLES), formato: one('Proporción', FORMATS), ancho: I('Ancho en píxeles'), alto: I('Alto en píxeles'), camara: one('Encuadre', ['cerca', 'lejos', 'alta', 'baja']), animada: B('Imagen en movimiento'), animacion: one('Qué hacen las figuras', ACCIONES), rotulo: S('Texto sobre la imagen'), calidad: one('Calidad', ['baja', 'media', 'alta', 'maxima']), colores: I('Máximo de colores'), ...COMMON, fotogramas: I('Fotogramas si es animada') }),
  tool('musica', 'Música', 'Compone una canción original (WAV, MIDI y portada). O toca la partitura que escribas tú en «pistas».', { estilo: one('Estilo', MUSIC_STYLES), animo: one('Ánimo', ['alegre', 'triste', 'tranquila', 'intensa', 'oscura']), segundos: N('Duración (4–300)'), bpm: I('Tempo'), tono: S('Tonalidad: «La menor», «Do», «F#»'), modo: one('Escala', MODES), bucle: B('Que se repita sin corte'), instrumento: S(`Instrumento principal: ${ids(VOICES).join(', ')}`), voz: B('Que una voz cante la melodía (tipo «la-la», sin palabras)'), letra: B('Que Igui invente una letra y la cante sílaba a sílaba (voz robótica)'), bateria: { description: 'false para quitarla; con «pistas», patrones por tambor: {"bombo":"x...x..."}', anyOf: [{ type: 'boolean' }, { type: 'object' }] }, pistas: { type: 'array', items: { type: 'object' }, description: 'Partitura propia. Ver guia «partitura»' }, compas: S('Pulsos por compás de la partitura propia'), nombre: COMMON.nombre, semilla: COMMON.semilla }),
  tool('efecto_sonido', 'Efecto de sonido', 'Efecto de sonido para juegos o vídeos (WAV).', { efecto: S('Id o descripción: «láser», «puerta que chirría»…'), tono: N('Más agudo o más grave (0.25–4)'), largo: N('Más largo o más corto (0.25–4)'), ...COMMON }, ['efecto']),
  tool('pack_personaje', 'Pack de personaje', 'Todo de un personaje: lámina, sprite, animaciones, 8 direcciones, icono, escena, modelo 3D y tema musical.', { figura: FIG, lugar: S('Lugar de la escena'), hora: one('Hora de la escena', HOURS), nombre: COMMON.nombre, semilla: COMMON.semilla }, ['figura']),
  tool('retocar', 'Retocar una creación', 'Cambia algo de una creación con una frase: «ahora de noche», «ponle corona», «más rápido», «en voxel».', { cambio: S('Qué cambiar'), creacion: S('Id o título (por defecto, la última)') }, ['cambio']),

  tool('catalogo', 'Qué sabe hacer', 'Consulta las figuras, lugares, estilos de música, efectos o instrumentos que conoce Igui.', { de: one('Qué consultar', ['figuras', 'lugares', 'musica', 'efectos', 'instrumentos']), buscar: S('Palabra que buscar') }, [], { readOnlyHint: true }),
  tool('galeria', 'Galería', 'Lista las creaciones guardadas o enseña una con «ver».', { ver: S('Id, título o «última»'), buscar: S('Palabras que buscar'), tipo: one('Tipo', [...CREAN]), n: I('Cuántas (por defecto 12)') }, [], { readOnlyHint: true }),
  tool('eliminar', 'Eliminar una creación', 'Manda una creación a la papelera. Se puede recuperar desde el estudio.', { creacion: S('Id o título de la creación') }, ['creacion'], { destructiveHint: true }),
  tool('estudio', 'Abrir el estudio', 'Da la dirección del estudio web, donde se ven, se descargan, se cambian y se eliminan las creaciones. Si está dormido, lo despierta.', { abrir: B('Abrirlo también en el navegador') }),
  tool('guia', 'Guía', 'Explica los formatos detallados.', { tema: one('Tema', ['figuras', 'personas', 'esculpir', 'partitura', 'dibujo', 'video']) }, ['tema'], { readOnlyHint: true }),
];
const KIND = { pixel_art: 'sprite', modelo_3d: 'modelo', imagen: 'imagen', musica: 'musica', efecto_sonido: 'efecto', pack_personaje: 'pack' };
export const INSTRUCTIONS = 'Igui es un taller creativo local: pixel art, animaciones, modelos 3D, imágenes, música y efectos, sin internet. Para algo rápido usa «crear» con una frase; para controlar cada detalle, la herramienta concreta. Mira siempre la imagen que devuelve y corrige con «retocar». Si falta una figura, busca una parecida en «catalogo» o esculpe una a medida con «piezas» (lee antes la guia «esculpir»). Para personas a medida, guia «personas». Igui no hace vídeos: pide aquí las piezas (animaciones, fondos, música y efectos) y móntalo tú; guia «video». Los archivos quedan en la carpeta que indica cada respuesta.';

const tablaDe = (T) => Object.entries(T).map(([k, v]) => `  ${k}: ${Object.keys(v).join(', ')}`).join('\n');
const GUIDES = {
  esculpir: GUIDE,
  figuras: `CÓMO DESCRIBIR UNA FIGURA\nEn palabras: "un gato mago azul durmiendo sobre una nube".\nCon detalle: { id, color, color2, material, dibujo, tonos:{ojos,pelo,alas}, quitar:["cola"], llevar:[{id,color}], sostener:[{id}] (2 como mucho), sobre:{id}, cara:"feliz|dormido|enfadado|triste", cantidad, accion, tam }\n«id» es un nombre del catálogo. Los colores van como "#rrggbb" o por su nombre. accion: ${Object.values(ACCIONES).join(', ')}.\nVarias figuras: una lista, ["un caballero", {"id":"dragon","accion":"atacar"}].`,
  partitura: 'CÓMO ESCRIBIR UNA PARTITURA\nmusica { bpm:120, compas:"4", bucle:true, pistas:[{ instrumento:"piano", notas:"C4:1 E4:0.5 G4:0.5 [C4 E4 G4]:2 R:1", repetir:2, volumen:1, pan:-0.3, sala:0.2, eco:0 }], bateria:{ bombo:"x...x...", caja:"....x...", platillo:"x.x.x.x." } }\nCada nota es nombre, octava y duración en pulsos (1 = negra). Valen C D E y Do Re Mi, con # o b. [ … ] es un acorde, R un silencio y ! acentúa. En la batería cada letra es una semicorchea: x fuerte, o suave, . silencio.',
  dibujo: 'CÓMO DIBUJAR A MANO\npixel_art { dibujo:{ colores:{ a:"#e8964a", n:"negro" }, filas:["..aa..", ".anna.", "..aa.."] } }\nCada letra es un color; el punto es transparente. Para animar, «fotogramas»:[[filas…],[filas…]] y «ms». Hasta 256×256 y 64 fotogramas.',
  personas: `PERSONAS Y CRIATURAS DESDE CERO\nfigura: { id:"persona", opciones:{…} } o { id:"criatura", color, opciones:{…} }. Lo que no digas lo elige Igui, distinto cada vez; con «azar» (un número) sale siempre la misma, para repetir un personaje en varias piezas.\nPERSONA\n${tablaDe(PERSONA)}\n  «arriba», «abajo» y «pies» van como { tipo, color, color2 }; «pelo» y «piel», un color; «texto», las letras del pecho.\nCRIATURA\n${tablaDe(CRIATURA)}\n  «acento»: su segundo color.\nLos oficios del catálogo (pirata, astronauta, panadero…) aceptan las mismas opciones; con { ella:true } o { quien:"chica" }, en femenino.`,
  video: 'CÓMO MONTAR UN VÍDEO CON PIEZAS DE IGUI\nIgui no hace vídeos: hace las piezas y el vídeo lo montas tú.\n1. Fija el reparto: cada personaje con sus opciones y su «azar», para que sea el mismo en todas las escenas (guia «personas»).\n2. Animaciones: pixel_art con «animacion» (caminar, saltar, bailar…). Salen en hoja.png + hoja.json (posición y duración de cada fotograma), con fondo transparente.\n3. Fondos: imagen con «lugar», «hora» y «clima», sin figuras, del tamaño del vídeo.\n4. Sonido: musica con «segundos» igual a lo que dura la escena, y efecto_sonido para cada golpe, paso o moneda (WAV).\n5. Letras: pixel_art con la figura letras, opciones:{ texto:"HOLA" }.\n6. Monta: pinta cada fotograma en un lienzo (fondo, figuras, letras), amplía el pixel art por números enteros y sin suavizar, mezcla los WAV y codifica con lo que tengas (ffmpeg o el navegador). Mira varios fotogramas antes de darlo por bueno.',
};

const text = (t) => ({ type: 'text', text: t }), picture = (b) => ({ type: 'image', data: Buffer.from(b).toString('base64'), mimeType: 'image/png' });

/** Una conversación con un cliente. `send` manda avisos; `handle` contesta un mensaje */
export class Session {
  constructor(igui, send = () => {}, { autor = 'Claude', onHello = null, url = null } = {}) { this.igui = igui; this.send = send; this.autor = autor; this.onHello = onHello; this.url = url; this.running = new Map(); }

  async handle(m) {
    if (Array.isArray(m)) { const all = (await Promise.all(m.map((x) => this.handle(x)))).filter(Boolean); return all.length ? all : null; }
    const bad = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }); if (!m || typeof m !== 'object' || (typeof m.method !== 'string' && !('result' in m) && !('error' in m))) return bad(m?.id, -32600, 'Mensaje no válido');
    if (typeof m.method !== 'string') return null; if (m.id === undefined || m.id === null) { if (m.method === 'notifications/cancelled') this.running.get(m.params?.requestId)?.abort(); return null; }
    const stop = new AbortController(); this.running.set(m.id, stop); try { const result = await this.answer(m.method, m.params || {}, stop.signal); return stop.signal.aborted ? null : { jsonrpc: '2.0', id: m.id, result }; } catch (e) { if (stop.signal.aborted) return null; if (!(e instanceof Rpc)) process.stderr.write(`igui: ${e.stack}\n`); return bad(m.id, e.code && Number.isInteger(e.code) ? e.code : -32603, e.message); } finally { this.running.delete(m.id); }
  }
  async answer(method, p, signal) {
    switch (method) {
      case 'initialize': this.autor = authorOf(p.clientInfo); this.onHello?.(this.autor); return { protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'igui', title: 'Igui', version: VERSION }, instructions: INSTRUCTIONS };
      case 'ping': return {};
      case 'tools/list': return { tools: TOOLS };
      case 'tools/call': { const t = TOOLS.find((x) => x.name === p.name); if (!t) throw new Rpc(-32602, `No existe la herramienta «${p.name}»`); return this.call(t, p.arguments || {}, p._meta?.progressToken, signal); }
      default: throw new Rpc(-32601, `No conozco «${method}»`);
    }
  }
  async call(t, a, token, signal) {
    let last = 0; const onProgress = token === undefined ? null : (v) => { if (v >= last + 0.05) { last = v; this.send({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: token, progress: v, total: 1 } }); } };
    try {
      const known = t.inputSchema.properties; for (const k of Object.keys(a)) if (!known[k]) fail(`«${t.name}» no tiene el dato «${k}». Tiene: ${Object.keys(known).join(', ')}`); for (const k of t.inputSchema.required) if (a[k] === undefined || a[k] === '') fail(`Falta «${k}»`);
      return { content: await this[KIND[t.name] ? 'order' : t.name](a, { onProgress, signal, autor: this.autor }, KIND[t.name]) };
    } catch (e) { if (signal?.aborted) throw e; if (!(e instanceof Lesson)) process.stderr.write(`igui: ${e.pila || e.stack}\n`); return { content: [text(e instanceof Lesson ? e.message : `Algo ha fallado al hacerlo: ${e.message}`)], isError: true }; }
  }

  // ---- herramientas
  async make(plan, o) { if (!CREAN.has(plan.tipo)) { if (plan.tipo === 'duda') fail(`${plan.respuesta} Mira «catalogo» o esculpe la figura a medida (guia «esculpir»).`); return [text(plan.texto || plan.respuesta || '')]; } const r = await this.igui.encolar(plan, o).promesa; return [text(this.card(r.ficha)), picture(r.vista)]; }
  order(a, o, tipo) { return this.make(this.igui.encargo(tipo, a), o); }
  crear({ peticion, semilla }, o) { const plan = this.igui.leer(String(peticion)); if (semilla !== undefined) plan.semilla = semilla; return this.make(plan, o); }
  retocar({ cambio, creacion }, o) { const old = this.igui.store.find(creacion || 'última'); if (!old) fail(creacion ? `No encuentro la creación «${creacion}»` : 'Aún no hay ninguna creación que retocar'); const plan = this.igui.leer(String(cambio), { previo: old }); return this.make(plan, o); }
  async eliminar({ creacion }) { const c = this.igui.store.find(String(creacion)); if (!c) fail(`No encuentro la creación «${creacion}»`); this.igui.store.remove(c.id); return [text(`«${c.titulo}» (${c.id}) está en la papelera. Se puede recuperar desde el estudio.`)]; }
  async estudio({ abrir = false }) { const { wake, browse } = await import('./studio.js'), url = this.url || (await wake()) || fail('No he podido despertar el estudio'); if (abrir) browse(url); return [text(`El estudio está en ${url}`)]; }
  async catalogo({ de = 'figuras', buscar = '' }) {
    const q = plain(buscar).trim(), hit = (...t) => !q || t.flat().some((x) => plain(x || '').includes(q)), pairs = (o) => Object.entries(o).filter(([id, n]) => hit(id, String(n))).map(([id, n]) => `${id} (${n})`).join(', ') || 'Nada con ese nombre';
    if (de === 'lugares') return [text(pairs(PLACE_NAMES))]; if (de === 'musica') return [text(pairs(MUSIC_STYLES))]; if (de === 'efectos') return [text(pairs(SFX_NAMES))]; if (de === 'instrumentos') return [text(ids(VOICES).filter((v) => hit(v)).join(', '))];
    const all = [...catalog.values()].filter((c) => hit(c.id, c.name, c.es, c.english)), lines = ids(CATEGORIES).map((k) => [CATEGORIES[k], all.filter((c) => c.category === k)]).filter(([, l]) => l.length).map(([n, l]) => `${n} (${l.length}): ${l.map((c) => (q ? `${c.id} (${c.name})` : c.id)).join(', ')}`); return [text(lines.join('\n') || `No tengo ninguna figura parecida a «${buscar}». Puedes esculpirla a medida (guia «esculpir»).`)];
  }
  async galeria({ ver, buscar = '', tipo = null, n = 12 }) {
    if (!ver) { const { total, creaciones } = this.igui.store.list({ buscar, tipo, n: Math.max(1, Math.min(100, n)) }); return [text(total ? `${total} creaciones:\n${creaciones.map((c) => `${c.id} · ${c.tipo} · ${c.titulo}`).join('\n')}` : 'La galería está vacía')]; }
    const c = this.igui.store.find(ver); if (!c) fail(`No encuentro «${ver}» en la galería`); const f = [c.archivos.find((x) => x.main && x.mime === 'image/png'), ...c.archivos.filter((x) => x.mime === 'image/png' && !x.hidden), c.archivos.find((x) => x.file === c.mini)].find((x) => x && x.bytes < 1.5e6); return [text(this.card(c)), ...(f ? [picture(fs.readFileSync(this.igui.store.file(c.id, f.file)))] : [])];
  }
  async guia({ tema }) { return [text(GUIDES[tema] || fail(`No hay guía de «${tema}». Hay: ${Object.keys(GUIDES).join(', ')}`))]; }
  card(c) { const { picos, colores, pistas, secciones, triangulos, ...d } = c.datos || {}; return [`${c.titulo}. ${c.resumen || ''}`, `id: ${c.id}`, `carpeta: ${this.igui.store.folder(c.id)}`, `archivos: ${c.archivos.filter((f) => !f.hidden).map((f) => f.file).join(', ')}`, `datos: ${JSON.stringify(d)}`, ...(c.avisos?.length ? [`avisos: ${c.avisos.join(' ')}`] : [])].join('\n'); }
}
