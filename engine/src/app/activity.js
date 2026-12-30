// Quién está trabajando ahora mismo. Cada programa que usa Igui (Claude por MCP, la terminal…) deja
// una notita en datos/actividad y el estudio las lee: así se ve en directo a quien está creando.
import fs from 'node:fs';
import path from 'node:path';

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }; // la señal 0 solo pregunta

/** Publica los trabajos de este proceso. Devuelve { nombre(n), cerrar() } */
export function announce(igui, autor) {
  const dir = igui.home.actividad, at = path.join(dir, `${process.pid}.json`), since = Date.now(); let who = autor, timer = null, off = false;
  const write = () => { timer = null; if (off) return; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(at + '.tmp', JSON.stringify({ pid: process.pid, autor: who, desde: since, trabajos: igui.trabajos().filter((j) => ['cola', 'haciendo'].includes(j.estado)) })); fs.renameSync(at + '.tmp', at); } catch { /* solo es un aviso */ } };
  const soon = () => { if (!timer) timer = setTimeout(write, 200); }, cerrar = () => { off = true; clearTimeout(timer); igui.off('trabajo', soon); for (const f of [at, at + '.tmp']) try { fs.rmSync(f, { force: true }); } catch { /* da igual */ } };
  igui.on('trabajo', soon); process.on('exit', cerrar); write(); return { nombre: (n) => { who = n || who; igui.autor = who; write(); }, cerrar };
}

/** Mira quién hay: fn(lista) cada vez que cambia algo */
export function watchVisitors(home, fn) {
  let last = '', timer = null, w = null; fs.mkdirSync(home.actividad, { recursive: true });
  const look = () => {
    timer = null; const out = []; let names = []; try { names = fs.readdirSync(home.actividad); } catch { /* sin carpeta no hay nadie */ }
    for (const f of names) {
      const m = /^(\d+)\.json$/.exec(f); if (!m || +m[1] === process.pid) continue; const at = path.join(home.actividad, f);
      if (!alive(+m[1])) { try { fs.rmSync(at, { force: true }); } catch { /* otra vez será */ } continue; }
      try { const v = JSON.parse(fs.readFileSync(at, 'utf8')); out.push({ pid: v.pid, autor: String(v.autor || 'alguien').slice(0, 40), desde: v.desde, trabajos: Array.isArray(v.trabajos) ? v.trabajos : [] }); } catch { /* a medio escribir */ }
    }
    const now = JSON.stringify(out); if (now !== last) { last = now; fn(out); } return out;
  };
  const soon = () => { if (!timer) timer = setTimeout(look, 60); }; try { w = fs.watch(home.actividad, soon); w.on('error', () => {}); } catch { /* queda el repaso */ }
  const every = setInterval(look, 3000); every.unref?.(); return { look, close: () => { clearTimeout(timer); clearInterval(every); w?.close(); } };
}
