// Conexión MCP por entrada y salida estándar: un mensaje JSON por línea. Es lo que arranca Claude.
import readline from 'node:readline';
import { Igui } from './engine.js';
import { Session } from './mcp.js';
import { announce } from './activity.js';

console.log = console.error; // por la salida estándar solo puede ir el protocolo
const igui = new Igui({ autor: 'Claude' }), note = announce(igui, 'Claude'), send = (m) => process.stdout.write(JSON.stringify(m) + '\n'), session = new Session(igui, send, { onHello: (who) => note.nombre(who) }), pending = new Set();
readline.createInterface({ input: process.stdin, crlfDelay: Infinity }).on('line', (line) => {
  if (!line.trim()) return; let m; try { m = JSON.parse(line); } catch { send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Eso no es JSON' } }); return; }
  const p = session.handle(m).then((r) => { if (r) send(r); }).finally(() => pending.delete(p)); pending.add(p);
}).on('close', async () => { await Promise.race([Promise.allSettled([...pending]), new Promise((r) => setTimeout(r, 60000))]); note.cerrar(); await igui.cerrar(); process.stdout.write('', () => process.exit(0)); });
process.stdout.on('error', () => process.exit(0));
