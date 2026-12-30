// El motor de Igui dentro del navegador: un hilo aparte que entiende lo que se pide y lo hace. No sale nada de este equipo.
import { Bufer } from './bufer.js';
import { create } from '../app/create.js';
import { CREAN, planDe, preparar, respuestaDe, vistazo } from '../app/pedido.js';
import { boceto, detalles, sonido } from '../app/vistazo.js';
import { baseId } from '../app/ficha.js';
import { writeZIP } from '../core/zip.js';

const letras = new TextEncoder(), justo = (d) => { const b = typeof d === 'string' ? letras.encode(d) : d; return b.byteOffset === 0 && b.byteLength === b.buffer.byteLength ? b.buffer : new Uint8Array(b).buffer; };
const falta = () => { throw new Error('Esa creación ya no está'); };

const HACER = {
  /** Un pedido de la página → el plan listo, lo que saldría, o una respuesta */
  plan({ pedido, fichas }) { const plan = planDe(pedido, (id) => fichas[id] || falta()); if (!CREAN.has(plan.tipo)) return respuestaDe(plan); if (pedido.probar) return vistazo(plan); return { ...preparar(plan, 'tú'), corregidas: plan.corregidas || [], avisos: plan.avisos || [] }; },
  crear({ plan, ficha, nombres }, cuenta) {
    const t0 = performance.now(), r = create(plan, { onProgress: cuenta }), datos = r.archivos.map((f) => justo(f.data));
    return { ficha: { version: 1, id: baseId(r.titulo, nombres), tipo: r.tipo, titulo: r.titulo, ...ficha, fecha: new Date().toISOString(), plan: r.plan, datos: r.datos, mini: r.mini, suave: r.suave, favorita: false, tardo: Math.round(performance.now() - t0), archivos: r.archivos.map(({ data, ...f }, i) => ({ ...f, bytes: datos[i].byteLength })) }, datos };
  },
  boceto(m) { const r = boceto(m); return { datos: justo(r.datos), vista: r.vista }; },
  detalles: ({ figura }) => detalles(figura),
  sonido(m) { const w = sonido(m); if (!w) throw new Error('No conozco ese sonido'); return { datos: justo(w) }; },
  zip: ({ archivos }) => ({ datos: justo(writeZIP(archivos.map((f) => ({ name: f.name, data: Bufer.from(f.data) })))) }),
};

self.onmessage = ({ data: m }) => {
  try { const r = HACER[m.hacer](m, (v) => self.postMessage({ n: m.n, avance: v })), pasa = [r?.datos].flat().filter((x) => x instanceof ArrayBuffer); self.postMessage({ n: m.n, listo: JSON.parse(JSON.stringify({ ...r, datos: undefined })), datos: r?.datos }, pasa); }
  catch (e) { self.postMessage({ n: m.n, error: e?.message || 'Algo se ha roto por dentro', lección: e?.constructor?.name === 'Lesson', pila: e?.stack }); }
};
self.postMessage({ despierto: true });
