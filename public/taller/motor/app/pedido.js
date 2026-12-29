// De lo que se pide al plan. Lo comparten el estudio de este ordenador, el servidor MCP y la página publicada:
// aquí no hay archivos ni red, solo palabras y decisiones.
import { understand } from '../brain/understand.js';
import { Lesson } from '../brain/request.js';
import { orderFrom, adjust } from './orders.js';
import { sembrar } from '../library/compose.js';

export { Lesson, orderFrom };
export { brief, cambios, jobView } from './ficha.js';
export const CREAN = new Set(['sprite', 'modelo', 'imagen', 'musica', 'efecto', 'pack']);
const CALL = { sprite: 'pixel art de', modelo: 'modelo 3d de', imagen: 'una imagen de', musica: 'música', efecto: 'sonido de', pack: 'pack de personaje de' }, CALLED = { sprite: 'pixel art', modelo: 'un modelo 3D', imagen: 'una imagen', musica: 'música', efecto: 'un efecto de sonido', pack: 'un pack de personaje' };

/**
 * Lee una frase. Devuelve el plan, o una respuesta ya hecha (charla o duda).
 * `previo`: ficha que se retoca · `tipo`: lo que se ha elegido hacer · `opciones`: lo marcado a mano
 */
export function leer(texto, { previo = null, tipo = null, opciones = null } = {}) {
  const said = String(texto ?? '').trim(); let plan = understand(said, { previo: previo?.plan || null });
  if (tipo && CREAN.has(tipo) && plan.tipo !== tipo && (said || tipo === 'musica') && !(plan.tipo === 'charla' && said)) { const forced = understand(`${CALL[tipo]} ${said}`, { previo: previo?.plan || null }); if (forced.tipo === tipo || (tipo === 'sprite' && forced.tipo === 'imagen')) plan = { ...forced, texto: said || forced.titulo || null }; else if (tipo === 'sprite' && plan.tipo === 'imagen') plan = adjust(plan, { estilo: 'pixel' }); else if (CREAN.has(plan.tipo)) throw new Lesson(`No sé convertir «${said}» en ${CALLED[tipo]}`); }
  if (CREAN.has(plan.tipo)) { if (opciones) plan = adjust(plan, opciones); if (plan.retoque && previo) plan.padre = previo.id; } return plan;
}

const suerte = (n) => Math.floor(Math.random() * n);
/** Un pedido de la página → plan. `ficha(id)` da una creación tuya (o falla) */
export function planDe(b, ficha) {
  let plan; if (b.repetir) { const c = ficha(b.repetir), base = c.plan?.semilla ?? 1; plan = { ...c.plan, padre: c.id, resumen: c.resumen, titulo: c.titulo }; if (b.version) { plan.semilla = base + Math.max(0, Math.floor(b.version) - 1); delete plan.variaciones; } else plan.semilla = Number.isInteger(b.semilla) ? b.semilla : 2 + suerte(99998); }
  else if (b.datos) plan = orderFrom(String(b.tipo), b.datos); else plan = leer(String(b.texto ?? ''), { previo: b.previo ? ficha(b.previo) : null, tipo: b.tipo || null, opciones: b.opciones || null });
  if (CREAN.has(plan.tipo) && Number.isInteger(b.azar)) sembrar(plan.sujetos, Math.abs(b.azar) % 999983); // el mismo azar da la misma persona: lo que se ve al escribir es lo que sale
  return plan;
}
/** Lo que se contesta cuando no hay nada que crear */
export const respuestaDe = (plan) => ({ respuesta: { tipo: plan.tipo, texto: plan.respuesta || plan.texto, sugerencias: plan.sugerencias || [], desconocidas: plan.desconocidas || [], concepto: plan.concepto || null } });
/** Lo que saldría, sin crearlo */
export const vistazo = (plan) => ({ tipo: plan.tipo, resumen: plan.resumen, titulo: plan.titulo, figuras: plan.sujetos || [], lugar: plan.entorno || null, estilo: plan.estilo || null, hora: plan.hora || null, clima: plan.clima || null, animada: !!(plan.animada || (plan.tipo === 'sprite' && plan.anim)), musica: plan.musica || null, efecto: plan.efecto || null, avisos: plan.avisos || [], corregidas: plan.corregidas || [] });

/** El plan listo para el obrero: con su semilla y separado de la ficha que se guardará con la creación */
export function preparar(plan, autor) {
  if (!CREAN.has(plan.tipo)) throw new Lesson(`«${plan.tipo}» no es algo que se pueda crear`); const p = { ...plan }, padre = p.padre || null; delete p.padre;
  const aMedida = (p.sujetos || []).some((s) => s && typeof s === 'object' && (s.id === 'escultura' || s.piezas || (!s.id && s.nombre))); // figuras esculpidas a mano: no se varían, son tal cual se pidieron
  sembrar(p.sujetos); if (p.semilla === undefined && (['imagen', 'musica'].includes(p.tipo) || (['sprite', 'modelo', 'pack'].includes(p.tipo) && !aMedida))) p.semilla = 1 + suerte(99999); // cada vez, una escena, una canción o una figura nuevas
  const ficha = { titulo: p.titulo || undefined, resumen: p.resumen, texto: p.texto || null, autor, padre, ...(p.avisos ? { avisos: p.avisos } : {}) }; for (const k of Object.keys(ficha)) if (ficha[k] === undefined) delete ficha[k]; return { plan: p, ficha };
}
