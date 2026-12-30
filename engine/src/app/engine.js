// Igui por dentro: entiende el encargo, lo pone en la cola y se lo da a un obrero.
// Lo comparten el estudio web, el servidor MCP y la línea de órdenes.
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { Worker } from 'node:worker_threads';
import { homeAt } from './home.js';
import { Store } from './store.js';
import { CREAN, Lesson, leer, preparar, orderFrom, jobView } from './pedido.js';

export { Lesson, CREAN, jobView };
export class Cancelado extends Error { constructor() { super('Encargo cancelado'); } }

/** Obreros en hilos aparte. Por defecto uno solo: así usa un núcleo y deja el resto del equipo libre. */
class Crew {
  constructor(home, size, idle = 180000) { this.home = home; this.size = size; this.idle = idle; this.queue = []; this.workers = []; this.n = 0; }
  run(task, { onProgress = null, onStart = null, low = false } = {}) {
    const job = { n: ++this.n, task, onProgress, onStart, low }; job.promise = new Promise((ok, no) => { job.ok = ok; job.no = no; });
    if (low) this.queue.push(job); else { const i = this.queue.findIndex((q) => q.low); if (i < 0) this.queue.push(job); else this.queue.splice(i, 0, job); } this.next(); return job;
  }
  cancel(job) { const i = this.queue.indexOf(job); if (i >= 0) { this.queue.splice(i, 1); job.no(new Cancelado()); return true; } const w = this.workers.find((x) => x.job === job); if (!w) return false; w.job = null; this.drop(w); job.no(new Cancelado()); this.next(); return true; }
  drop(w) { clearTimeout(w.timer); w.gone = true; this.workers = this.workers.filter((x) => x !== w); return w.thread.terminate(); }
  hire() {
    const thread = new Worker(new URL('./worker.js', import.meta.url), { workerData: { home: this.home }, stdout: true, stderr: true }), w = { thread, job: null, timer: null, gone: false }; thread.stderr.on('data', (d) => process.stderr.write(d)); thread.stdout.resume();
    const lost = (e) => { if (w.gone) return; w.gone = true; this.workers = this.workers.filter((x) => x !== w); const j = w.job; w.job = null; j?.no(e instanceof Error ? e : new Error('El obrero se ha parado')); this.next(); };
    thread.on('message', (m) => {
      const j = w.job; if (m.despierto || !j || m.n !== j.n) return; if (m.avance !== undefined) { j.onProgress?.(m.avance); return; } w.job = null; if (m.error !== undefined) { const e = m.clase === 'Lesson' ? new Lesson(m.error) : new Error(m.error); e.pila = m.pila; j.no(e); } else j.ok(m.listo);
      w.timer = setTimeout(() => { if (!w.job) this.drop(w); }, this.idle); w.timer.unref?.(); this.next();
    });
    thread.on('error', lost); thread.on('exit', () => lost(new Error('El obrero se ha parado'))); thread.unref(); this.workers.push(w); return w;
  }
  next() { while (this.queue.length) { const w = this.workers.find((x) => !x.job) || (this.workers.length < this.size ? this.hire() : null); if (!w) return; const j = this.queue.shift(); w.job = j; clearTimeout(w.timer); w.thread.ref(); j.promise.catch(() => {}).finally(() => { if (!w.job && !w.gone) w.thread.unref(); }); j.onStart?.(); w.thread.postMessage({ n: j.n, ...j.task }); } }
  async close() { for (const j of this.queue.splice(0)) j.no(new Cancelado()); await Promise.all(this.workers.slice().map((w) => { const j = w.job; w.job = null; j?.no(new Cancelado()); return this.drop(w); })); }
}

export class Igui extends EventEmitter {
  constructor({ dir, nucleos = Number(process.env.IGUI_NUCLEOS) || 1, autor = 'tú' } = {}) {
    super(); this.setMaxListeners(100); this.home = homeAt(dir); this.autor = autor; this.store = new Store(this.home); this.papelera = new Store({ creaciones: this.home.papelera }); this.crew = new Crew(this.home, Math.max(1, Math.min(8, Math.floor(nucleos)))); this.mesa = new Crew(this.home, 1, 60000); this.jobs = new Map(); this.seq = 0; // la mesa solo hace bocetos: así la vista previa contesta aunque haya un encargo a medias
  }

  /** La ficha de una creación tuya */
  ficha(id) { return this.store.read(id); }

  /**
   * Lee una frase. Devuelve el plan, o una respuesta ya hecha (charla o duda).
   * `previo`: ficha que se retoca · `tipo`: lo que se ha elegido hacer · `opciones`: lo marcado a mano
   */
  leer(texto, { previo = null, tipo = null, opciones = null } = {}) {
    return leer(texto, { previo: typeof previo === 'string' ? this.store.find(previo) : previo, tipo, opciones });
  }
  /** Igual, pero con todos los detalles ya puestos: { figura, lugar, estilo… } */
  encargo(tipo, datos) { return orderFrom(tipo, datos); }

  /** Encola un plan. Devuelve el trabajo: { n, promesa, cancelar() }; la promesa da { ficha, vista } */
  encolar(plan, { autor = this.autor, onProgress = null, signal = null } = {}) {
    const { plan: p, ficha } = preparar(plan, autor);
    const job = { n: ++this.seq, tipo: p.tipo, titulo: p.titulo || null, resumen: p.resumen || '', texto: p.texto || null, autor, estado: 'cola', avance: 0, desde: Date.now(), ficha: null, error: null }; this.jobs.set(job.n, job); const tell = () => this.emit('trabajo', jobView(job)); tell();
    const inner = this.crew.run({ hacer: 'crear', plan: p, ficha }, { onStart: () => { job.estado = 'haciendo'; tell(); }, onProgress: (v) => { job.avance = v; onProgress?.(v); tell(); } }); job.cancelar = () => this.crew.cancel(inner); if (signal) { if (signal.aborted) job.cancelar(); else signal.addEventListener('abort', job.cancelar, { once: true }); }
    job.promesa = inner.promise.then((r) => { job.estado = 'listo'; job.avance = 1; job.ficha = r.ficha.id; job.titulo = r.ficha.titulo; tell(); return { ficha: r.ficha, vista: Buffer.from(r.vista) }; }, (e) => { job.estado = e instanceof Cancelado ? 'cancelado' : 'error'; job.error = e.message; tell(); throw e; }).finally(() => { signal?.removeEventListener('abort', job.cancelar); setTimeout(() => this.jobs.delete(job.n), 60000).unref?.(); }); job.promesa.catch(() => {}); return job;
  }
  /** Todo seguido: frase o plan → creación terminada (o respuesta) */
  async crear(que, o = {}) { const plan = typeof que === 'string' ? this.leer(que, o) : que; if (!CREAN.has(plan.tipo)) return { respuesta: plan }; if (o.semilla !== undefined) plan.semilla = o.semilla; const r = await this.encolar(plan, o).promesa; return { plan, ...r }; }

  trabajos() { return [...this.jobs.values()].map(jobView); }
  cancelar(n) { const j = this.jobs.get(Number(n)); return !!j && ['cola', 'haciendo'].includes(j.estado) && j.cancelar(); }
  async miniatura(id, px = 32) { const at = path.join(this.home.miniaturas, `${id}-${px}.png`); if (fs.existsSync(at)) return at; return (await this.mesa.run({ hacer: 'miniatura', id, px }, { low: true }).promise).archivo; }
  /** Un vistazo a una figura tal como se está eligiendo: el PNG, o el modelo 3D (GLB) para darle vueltas */
  async boceto(figura, px = 64, modo = 'png') { const r = await this.mesa.run({ hacer: 'boceto', figura, px, modo }).promise; return { datos: Buffer.from(r.datos), vista: r.vista }; }
  async cerrar() { await this.crew.close(); await this.mesa.close(); this.removeAllListeners(); }
}

