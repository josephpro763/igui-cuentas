// Encontrar el estudio, despertarlo si duerme y abrirlo en el navegador.
import path from 'node:path';
import { spawn } from 'node:child_process';
import { PUERTO, RAIZ } from './home.js';

const away = (cmd, args) => { const c = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true }); c.on('error', () => {}); c.unref(); };
export const browse = (url) => (process.platform === 'win32' ? away('cmd', ['/c', 'start', '', url]) : away(process.platform === 'darwin' ? 'open' : 'xdg-open', [url]));

/** ¿Hay ya un estudio despierto en ese puerto? */
export async function awake(port = PUERTO) { try { const r = await fetch(`http://127.0.0.1:${port}/api/estado`, { signal: AbortSignal.timeout(1500) }), s = await r.json(); return s.nombre === 'Igui' ? s : null; } catch { return null; } }

/** Lo despierta si hace falta (se vuelve a dormir solo tras media hora sin nadie) y devuelve su dirección */
export async function wake() {
  const url = `http://127.0.0.1:${PUERTO}/`; if (await awake()) return url; away(process.execPath, [path.join(RAIZ, 'src', 'app', 'cli.js'), 'estudio', '--ocioso=30']);
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 250)); if (await awake()) return url; } return null;
}
