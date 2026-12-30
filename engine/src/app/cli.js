#!/usr/bin/env node
// Igui desde la terminal: node src/app/cli.js crear "un dragón rojo volando"
import path from 'node:path';
import { browse, awake } from './studio.js';

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')).map((a) => a.split('=')[0])), valueOf = (f) => args.find((a) => a.startsWith(f + '='))?.split('=')[1], [what = 'ayuda', ...rest] = args.filter((a) => !a.startsWith('--')), phrase = rest.join(' ').trim();

async function make() {
  const { Igui, Lesson } = await import('./engine.js'), { announce } = await import('./activity.js'), igui = new Igui({ autor: 'la terminal' }), note = announce(igui, 'la terminal'), tty = process.stdout.isTTY;
  try {
    const r = await igui.crear(phrase, { onProgress: tty ? (v) => process.stdout.write(`\r${'█'.repeat(Math.round(v * 24)).padEnd(24, '░')} `) : null }); if (tty) process.stdout.write('\r' + ' '.repeat(26) + '\r');
    if (r.respuesta?.tipo === 'duda') { console.error(r.respuesta.respuesta); process.exitCode = 1; } else if (r.respuesta) console.log(r.respuesta.texto); else console.log(`${r.ficha.titulo}. ${r.ficha.resumen}\n${igui.store.folder(r.ficha.id)}\n${r.ficha.archivos.filter((f) => !f.hidden).map((f) => '  ' + f.file).join('\n')}`);
  } catch (e) { console.error(e instanceof Lesson ? e.message : e.stack); process.exitCode = 1; } finally { note.cerrar(); await igui.cerrar(); }
}

async function studio() {
  const { serve } = await import('./server.js'), { PUERTO } = await import('./home.js'), url = `http://127.0.0.1:${PUERTO}/`;
  if (await awake()) { console.log(`Igui ya está despierto en ${url}`); if (flags.has('--abrir')) browse(url); return; }
  const { Igui } = await import('./engine.js'), igui = new Igui(); let s;
  try { s = await serve({ igui, ocioso: Number(valueOf('--ocioso')) || 0 }); } catch (e) { await igui.cerrar(); console.error(e.code === 'EADDRINUSE' ? `Otro programa está usando el puerto ${PUERTO}. Elige otro con la variable IGUI_PUERTO.` : e.stack); process.exitCode = 1; return; }
  console.log(`\n   Igui está despierto en ${s.url}\n   Tus creaciones se guardan en ${igui.home.creaciones}\n\n   Cierra esta ventana (o pulsa Ctrl+C) para apagarlo.\n`); if (flags.has('--abrir')) browse(s.url);
  let twice = false; const bye = () => { if (twice) process.exit(0); twice = true; s.close(); }; process.on('SIGINT', bye); process.on('SIGTERM', bye); await s.finished; await igui.cerrar(); process.exit(0);
}

async function known() { const { catalogue } = await import('./labels.js'), c = catalogue(); for (const [id, name] of Object.entries(c.categorias)) { const l = c.figuras.filter((f) => f.cat === id && (!phrase || f.nombre.includes(phrase))); if (l.length) console.log(`\n${name} (${l.length})\n  ${l.map((f) => f.nombre).join(', ')}`); } }

const HELP = `Igui, taller creativo local

  node src/app/cli.js estudio --abrir               abre el estudio en el navegador
  node src/app/cli.js crear "un gato mago"          pixel art
  node src/app/cli.js crear "un castillo voxel"     modelo 3D
  node src/app/cli.js crear "canción lofi de 30 s"  música
  node src/app/cli.js catalogo [palabra]            figuras que conoce
  node src/app/cli.js pagina [carpeta]              prepara Igui como página web
  node src/app/cli.js mcp                           conexión con Claude

Todo se guarda en la carpeta «creaciones».`;

if (what === 'mcp') await import('./mcp-stdio.js');
else if (what === 'estudio') await studio();
else if (what === 'crear' && phrase) await make();
else if (what === 'catalogo') await known();
else if (what === 'pagina') { const { makePage } = await import('./pagina.js'), r = await makePage(rest[0] ? path.resolve(rest[0]) : undefined, { tell: (m) => console.log('  ' + m) }); console.log(`Página lista en ${r.dir}: ${r.archivos.length} archivos. Funciona sola en cualquier web, sin Igui detrás.`); }
else if (what === 'arte') { const { makeArt, PARTES } = await import('./arte.js'); console.log(makeArt(rest.length ? rest : PARTES, { tell: (m) => console.log('  ' + m) })); }
else { console.log(HELP); if (!['ayuda', 'help'].includes(what) && !flags.has('--ayuda') && !flags.has('--help')) process.exitCode = 1; }
