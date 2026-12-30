// Prepara Igui para publicarlo como página web: la misma web, con el motor dentro. El resultado son archivos sueltos
// que valen en cualquier sitio que sirva páginas; no hace falta servidor.
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, VERSION, ESTUDIO } from './home.js';
import { catalogue } from './labels.js';

const SRC = path.join(RAIZ, 'src'), PUERTAS = ['pagina/casa.js', 'pagina/obrero.js'];
const BUSCA = 'Igui es un taller creativo que funciona entero dentro del navegador. Escribes lo que quieres, o lo montas paso a paso, y sale en dibujo, pixel art, modelo 3D, canción o efecto de sonido. Sirve para crear personajes, criaturas, objetos, lugares, sprites animados y música para juegos.';

/** Todos los módulos que necesita el motor, siguiendo los import */
export function modulos() {
  const ya = new Map(), ve = (f) => { if (ya.has(f)) return; let s = fs.readFileSync(path.join(SRC, f), 'utf8'); const aqui = path.posix.dirname(f); s = s.replace(/(from\s+)'node:zlib'/g, (_, d) => `${d}'${path.posix.relative(aqui, 'pagina/zlib.js').replace(/^(?!\.)/, './')}'`); ya.set(f, s); const node = /from\s+'node:([^']+)'/.exec(s); if (node) throw new Error(`${f} usa node:${node[1]} y eso no existe en un navegador`); for (const [, d] of s.matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) ve(path.posix.join(aqui, d)); }; PUERTAS.forEach(ve); return ya;
}

export function makePage(dir = path.join(RAIZ, 'pagina'), { tell = () => {} } = {}) {
  dir = path.resolve(dir); if (fs.existsSync(dir) && fs.readdirSync(dir).length && !fs.existsSync(path.join(dir, 'catalogo.json'))) throw new Error(`En ${dir} hay otras cosas: elige una carpeta vacía`);
  for (const f of ['js', 'arte', 'motor']) fs.rmSync(path.join(dir, f), { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); fs.cpSync(ESTUDIO, dir, { recursive: true });
  for (const [f, s] of modulos()) { const a = path.join(dir, 'motor', f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, s); }
  fs.writeFileSync(path.join(dir, 'catalogo.json'), JSON.stringify({ ...catalogue(), version: VERSION })); const at = path.join(dir, 'index.html'), h = fs.readFileSync(at, 'utf8'), n = h.replace('<html lang="es"', '<html lang="es" data-igui="pagina"').replace('</title>\n', `</title>\n  <meta name="claude:search" content="${BUSCA}">\n`); if (n.length < h.length + 100) throw new Error('La portada ha cambiado y no sé prepararla'); fs.writeFileSync(at, n);
  const l = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => { const p = path.join(e.parentPath, e.name); return { as: path.relative(dir, p).split(path.sep).join('/'), path: p, bytes: fs.statSync(p).size }; }); tell(`${l.length} archivos, ${(l.reduce((s, f) => s + f.bytes, 0) / 1e6).toFixed(1)} MB`); return { dir, archivos: l };
}
