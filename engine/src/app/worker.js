// El obrero: un hilo aparte que hace el trabajo pesado para que el servidor siempre conteste.
import fs from 'node:fs';
import path from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { Store } from './store.js';
import { create } from './create.js';

import { compose } from '../library/compose.js';
import { get } from '../library/catalog.js';
import { makeSprite } from '../sprite/sprites.js';
import { encodePNG } from '../core/png.js';
import { boceto } from './vistazo.js';

const { home } = workerData, store = new Store(home);

const JOBS = {
  crear({ plan, ficha }, tell) {
    const t0 = performance.now(), r = create(plan, { onProgress: tell }), id = store.newId(r.titulo), card = store.save(id, { tipo: r.tipo, titulo: r.titulo, ...ficha, fecha: new Date().toISOString(), plan: r.plan, datos: r.datos, mini: r.mini, suave: r.suave, favorita: false, tardo: Math.round(performance.now() - t0) }, r.archivos);
    return { ficha: card, vista: r.vista };
  },
  miniatura({ id, px = 32 }) {
    const at = path.join(home.miniaturas, `${id}-${px}.png`), s = makeSprite(compose({ id }), { size: px, view: get(id).view }), png = encodePNG(s.frames[0]); fs.mkdirSync(home.miniaturas, { recursive: true }); fs.writeFileSync(at, png); return { archivo: at };
  },
  boceto,
};

parentPort.on('message', (m) => {
  try { const r = JOBS[m.hacer](m, (v) => parentPort.postMessage({ n: m.n, avance: v })); parentPort.postMessage({ n: m.n, listo: r }); } catch (e) { parentPort.postMessage({ n: m.n, error: e.message, clase: e.constructor?.name, pila: e.stack }); }
});
parentPort.postMessage({ despierto: true });
