// Arma public/ para el servidor público:
//   - index.html = la página de login (vídeos a la izquierda, entrar a la derecha), sin «volver al taller»
//   - public/taller/ = el taller de Igui (el editor) que corre en el navegador, igual que la web estática
//   - arte, estilos, scripts y los dos vídeos
// Se regenera con `node construye.mjs`. El taller queda detrás del login (lo protege el servidor).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const STUDIO = path.resolve(AQUI, '..', 'studio');
const OUT = path.join(AQUI, 'public');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });

// 1) index.html = login. Sin «volver al taller»; el botón del editor va a /taller/; texto de hash honesto para internet.
let html = fs.readFileSync(path.join(STUDIO, 'entrar.html'), 'utf8');
html = html.replace(/\s*<p class="entrar-nota"><a href="\/">← Volver al taller<\/a><\/p>/, '');
html = html.replace('id="ir-taller" href="/"', 'id="ir-taller" href="/taller/"');
html = html.replace('Tu contraseña se guarda cifrada (hash) en este equipo. Nada sale a internet.', 'Tu contraseña se guarda cifrada (hash), nunca tal cual.');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// 2) estilos y scripts del login
fs.copyFileSync(path.join(STUDIO, 'estilo.css'), path.join(OUT, 'estilo.css'));
for (const f of ['tema.js', 'cuentas.js']) fs.copyFileSync(path.join(STUDIO, 'js', f), path.join(OUT, 'js', f));

// 3) arte y los dos vídeos (para el login)
fs.cpSync(path.join(STUDIO, 'arte'), path.join(OUT, 'arte'), { recursive: true });
fs.cpSync(path.join(STUDIO, 'video'), path.join(OUT, 'video'), { recursive: true });

// 4) el taller (editor) que funciona en el navegador, en public/taller/
const { makePage } = await import(pathToFileURL(path.resolve(AQUI, '..', 'src', 'app', 'pagina.js')).href);
const TALLER = path.join(OUT, 'taller');
makePage(TALLER, { tell: (m) => console.log('taller:', m) });
// en el taller no hacen falta: la propia página de login, ni los vídeos, ni el script del login
fs.rmSync(path.join(TALLER, 'entrar.html'), { force: true });
fs.rmSync(path.join(TALLER, 'video'), { recursive: true, force: true });
fs.rmSync(path.join(TALLER, 'js', 'cuentas.js'), { force: true });

// 5) el motor node (fuera de public/, para que el servidor sirva el MCP remoto a Claude; NO se sirve como estático)
const ENGINE = path.join(AQUI, 'engine');
fs.rmSync(ENGINE, { recursive: true, force: true });
fs.cpSync(path.resolve(AQUI, '..', 'src'), path.join(ENGINE, 'src'), { recursive: true });
fs.copyFileSync(path.resolve(AQUI, '..', 'package.json'), path.join(ENGINE, 'package.json'));
console.log('engine/ listo (motor node para el MCP remoto)');

const n = fs.readdirSync(OUT, { recursive: true }).length;
console.log(`public/ listo: ${n} entradas en ${OUT}`);
