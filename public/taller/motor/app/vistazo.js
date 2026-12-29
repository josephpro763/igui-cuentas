// Lo que se enseña al momento mientras se elige: un boceto de la figura, un sonido de prueba.
import { compose, ensemble, detallar } from '../library/compose.js';
import { get } from '../library/catalog.js';
import { subjectsOf } from './orders.js';
import { makeSprite } from '../sprite/sprites.js';
import { encodePNG } from '../core/png.js';
import { makeModel } from '../three/models.js';
import { writeGLB } from '../three/glb.js';
import { writeWAV } from '../audio/synth.js';
import { makeEffect, SFX_NAMES } from '../audio/sfx.js';

/** Un dibujo pequeño, o el modelo 3D ligero, de cómo va quedando una figura */
export function boceto({ figura, px = 64, modo = 'png' }) {
  const list = subjectsOf(figura, { max: 6 }), [q] = list, spec = list.length > 1 || q.cantidad > 1 ? ensemble(list) : compose(q), v = spec.view || get(q.id).view || {};
  if (modo === 'glb') return { datos: writeGLB(makeModel(spec, { quality: 'boceto' }).mesh, { name: spec.name, animations: ['idle'] }), vista: [v.yaw ?? 24, v.pitch ?? 10] }; return { datos: encodePNG(makeSprite(spec, { size: px, view: spec.view || get(q.id).view }).frames[0]) };
}
/** Un efecto listo para tocar, o null si no existe */
export function sonido({ efecto, semilla, tono, largo }) { if (!Object.hasOwn(SFX_NAMES, efecto)) return null; const e = makeEffect(efecto, { seed: Math.max(1, parseInt(semilla, 10) || 1), pitch: Math.min(4, Math.max(0.25, +tono || 1)), length: Math.min(4, Math.max(0.25, +largo || 1)) }); return writeWAV([e.left, e.right]); }
/** Una persona o criatura, contada opción a opción (con «azar», inventada) */
export const detalles = (figura) => detallar(subjectsOf(figura, { max: 6 })[0]) || { que: null };
