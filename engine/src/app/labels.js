// Cómo se llama cada opción cuando la lee una persona, y la lista de todo lo que Igui conoce.
import { catalog, CATEGORIES } from '../library/catalog.js';
import { PLACE_NAMES, HOURS, WEATHERS } from '../scene/places.js';
import { FORMATS } from '../scene/world.js';
import { IMAGE_STYLES } from '../scene/image.js';
import { STYLES, VIEWS } from '../sprite/sprites.js';
import { MODEL_STYLES } from '../three/models.js';
import { MUSIC_STYLES } from '../audio/music.js';
import { SFX_NAMES } from '../audio/sfx.js';
import { VOICES } from '../audio/synth.js';
import { MODES, MODE_NAMES } from '../audio/theory.js';
import { ACCIONES } from './orders.js';
import { PERSONA, TONOS_PIEL } from '../library/scratch.js';
import { CRIATURA } from '../library/monster.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1), names = (o, f = (x) => x.name || x) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cap(f(v, k))]));
const only = (all, map) => Object.fromEntries(Object.keys(all).map((k) => [k, map[k] || cap(k)]));

export const TIPO_NOMBRE = { sprite: 'Pixel art', imagen: 'Imagen', modelo: 'Modelo 3D', musica: 'Música', efecto: 'Efecto de sonido', pack: 'Pack de personaje' };
export const VOZ_NOMBRE = { pulso: 'Consola clásica', pulso25: 'Consola aguda', pulso12: 'Consola fina', triangulo: 'Consola suave' };

export const OPCIONES = {
  sprite: { estilo: only(STYLES, { igui: 'Igui', consola: 'Consola portátil', pico: '16 colores', neon: 'Neón', otono: 'Otoño', hielo: 'Hielo', sepia: 'Sepia', grises: 'Grises', sinborde: 'Sin borde', pegatina: 'Pegatina', tramado: 'Tramado', bits8: '8 bits', bits16: '16 bits' }), vista: only(VIEWS, { frente: 'De frente', espalda: 'De espaldas', derecha: 'Hacia la derecha', izquierda: 'Hacia la izquierda', arriba: 'Desde arriba', isometrica: 'Isométrica', trescuartos: 'Tres cuartos', picado: 'En picado' }), animacion: names(ACCIONES), direcciones: { 4: '4 direcciones', 8: '8 direcciones' }, tamano: { 16: '16 px', 32: '32 px', 48: '48 px', 64: '64 px', 96: '96 px', 128: '128 px', 192: '192 px', 256: '256 px' } },
  imagen: { estilo: names(IMAGE_STYLES), lugar: names(PLACE_NAMES), hora: names(HOURS), clima: names(WEATHERS), formato: only(FORMATS, { panoramica: 'Panorámica' }), camara: { cerca: 'De cerca', lejos: 'De lejos', alta: 'Desde arriba', baja: 'Desde abajo' }, calidad: { baja: 'Rápida', media: 'Normal', alta: 'Alta' } },
  modelo: { estilo: only(MODEL_STYLES, { suave: 'Suave', lowpoly: 'Pocos polígonos', voxel: 'Vóxeles' }), calidad: { baja: 'Ligera', media: 'Normal', alta: 'Alta', maxima: 'Máxima' }, lugar: names(PLACE_NAMES) },
  musica: { estilo: names(MUSIC_STYLES), animo: { alegre: 'Alegre', triste: 'Triste', tranquila: 'Tranquila', intensa: 'Intensa', oscura: 'Oscura' }, segundos: { 15: '15 segundos', 30: '30 segundos', 60: '1 minuto', 90: '1 minuto y medio', 120: '2 minutos', 180: '3 minutos' }, instrumento: only(VOICES, VOZ_NOMBRE), modo: Object.fromEntries(Object.keys(MODES).map((k) => [k, cap(MODE_NAMES[k])])) },
  efecto: { tono: { 0.5: 'Muy grave', 0.75: 'Grave', 1.35: 'Agudo', 1.9: 'Muy agudo' }, largo: { 0.5: 'Corto', 1.6: 'Largo', 2.5: 'Muy largo' } },
  pack: { lugar: names(PLACE_NAMES), hora: names(HOURS) },
};

const card = (c) => ({ id: c.id, nombre: c.name, en: c.en, cat: c.category, g: c.gender });
/** Todo lo que se puede elegir en el estudio */
export const catalogue = () => ({ persona: PERSONA, pieles: TONOS_PIEL, criatura: CRIATURA, categorias: CATEGORIES, tipos: TIPO_NOMBRE, opciones: OPCIONES, efectos: names(SFX_NAMES), musica: OPCIONES.musica.estilo, figuras: [...catalog.values()].map(card) });
